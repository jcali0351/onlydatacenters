"""Passkey-backed public replies. Dedicated store, one assertion per reply, private moderation."""
from contextlib import contextmanager
from pathlib import Path
from hashlib import sha256
from base64 import urlsafe_b64encode
import json,os,re,secrets,sqlite3,time,hmac
from fastapi import HTTPException

def enabled():return bool(os.getenv('ODC_FORUM_DB'))

def identity():
    # The production origin is fixed. No dependency on Host or forwarded headers.
    if os.getenv('ODC_FORUM_TEST')=='1' and os.getenv('ODC_PREVIEW')=='1':
        return 'localhost','http://localhost:18819'
    return 'odcmatrix.com','https://odcmatrix.com'

@contextmanager
def database(write=False):
    path=Path(os.environ['ODC_FORUM_DB']).resolve()
    if path.name!='members.sqlite3':raise RuntimeError('Use the dedicated member store')
    db=sqlite3.connect(path.as_uri()+('?mode=rw' if write else '?mode=ro'),uri=True,timeout=3)
    try:
        db.execute('PRAGMA foreign_keys=ON')
        db.row_factory=sqlite3.Row
        with db:
            if write:db.execute('BEGIN IMMEDIATE')
            yield db
    finally:db.close()

def initialize(path):
    if path.name!='members.sqlite3' or path.exists():raise ValueError('Expected a new forum store')
    path.parent.mkdir(mode=0o700,exist_ok=True,parents=True)
    with sqlite3.connect(path) as db:
        db.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE members(id TEXT PRIMARY KEY, credential BLOB UNIQUE NOT NULL,
          pub BLOB NOT NULL, counter INTEGER NOT NULL, created INTEGER NOT NULL);
        CREATE TABLE moderator(slot INTEGER PRIMARY KEY CHECK(slot=1), member TEXT UNIQUE REFERENCES members(id));
        CREATE TABLE challenges(token TEXT PRIMARY KEY, value BLOB NOT NULL,
          mode TEXT NOT NULL, binding TEXT NOT NULL, expires INTEGER NOT NULL);
        CREATE INDEX expiry ON challenges(expires);
        CREATE TABLE replies(id INTEGER PRIMARY KEY, topic TEXT NOT NULL, member TEXT REFERENCES members(id),
          body TEXT NOT NULL, digest TEXT NOT NULL, created INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','rejected','withdrawn')),
          UNIQUE(member,digest));
        CREATE INDEX by_member ON replies(member,created);
        CREATE INDEX by_topic ON replies(topic,status,created);
        CREATE TABLE decisions(reply INTEGER REFERENCES replies(id), decision TEXT NOT NULL, stamp INTEGER NOT NULL);
        CREATE VIRTUAL TABLE published USING fts5(body);
        """)
    path.chmod(0o600)

def binding(data):
    from ..routers.wave8_forum import THREADS
    from .entities import contact_text
    topic=data.get('topic')
    body=data.get('body')
    if topic not in [t[0] for t in THREADS] or not isinstance(body,str) or not 12<=len(body.strip())<=2500:
        raise HTTPException(422,'Choose a topic and write 12 to 2,500 characters.')
    if any(not c.isprintable() and c!='\n' for c in body) or re.search(
            r'[<>@]|\b(?:dm me|seeking clients|we are hiring|wholesale mw|whatsapp|telegram)\b',body,re.I) or re.search(
            r'(?:\d[ ().+-]*){10}',contact_text(body)):
        raise HTTPException(422,'Use plain text. Remove personal details, markup and solicitations.')
    return sha256((topic+'\n'+body.strip()).encode()).hexdigest()

def issue(data):
    from webauthn import generate_registration_options,generate_authentication_options,options_to_json
    from webauthn.helpers.structs import AuthenticatorSelectionCriteria,ResidentKeyRequirement,UserVerificationRequirement
    rp,_=identity()
    mode=data.get('mode')
    token=secrets.token_hex(16)
    verified=UserVerificationRequirement.REQUIRED
    if mode=='register':
        key=''
        opt=generate_registration_options(rp_id=rp,rp_name='ODC Matrix',user_id=token.encode(),
            user_name='Tenshi' if data.get('owner') is True else 'Reader '+token[:10],timeout=90000,
            authenticator_selection=AuthenticatorSelectionCriteria(
                resident_key=ResidentKeyRequirement.REQUIRED,require_resident_key=True,user_verification=verified))
    elif mode in ('reply','moderate'):
        key=binding(data) if mode=='reply' else moderation_binding(data)
        opt=generate_authentication_options(rp_id=rp,timeout=90000,user_verification=verified)
    else:raise HTTPException(422,'Unknown action')
    now=int(time.time())
    with database(True) as db:
        db.execute('DELETE FROM challenges WHERE expires<=?',(now,))
        if db.execute('SELECT COUNT(*) FROM challenges').fetchone()[0]>=3000:raise HTTPException(429)
        db.execute('INSERT INTO challenges VALUES(?,?,?,?,?)',(token,opt.challenge,mode,key,now+240))
    return dict(token=token,options=json.loads(options_to_json(opt)))

def challenge(data,mode):
    token=data.get('token')
    if type(token) is not str:raise HTTPException(403,'Request a new challenge.')
    with database(True) as db:
        row=db.execute('SELECT * FROM challenges WHERE token=? AND mode=? AND expires>?',
            (token,mode,int(time.time()))).fetchone()
        if not row:raise HTTPException(403,'Request a new challenge.')
        db.execute('DELETE FROM challenges WHERE token=?',(token,))
    return row

def check_work(value,nonce):
    # Standard verification of a bounded client work token. The server performs one hash.
    prefix=urlsafe_b64encode(value).rstrip(b'=')
    return type(nonce) is int and 0<=nonce<2**24 and sha256(prefix+str(nonce).encode()).digest()[:2]==bytes(2)

def verify(data,mode):
    from webauthn import verify_registration_response,verify_authentication_response
    from webauthn.helpers import base64url_to_bytes
    row=challenge(data,mode)
    credential=data.get('credential')
    rp,origin=identity()
    if not isinstance(credential,dict):raise HTTPException(403,'Missing passkey.')
    opts=dict(credential=credential,expected_rp_id=rp,expected_origin=origin,
              expected_challenge=row['value'],require_user_verification=True)
    now=int(time.time())
    if mode=='register':
        try:reg=verify_registration_response(**opts)
        except Exception:raise HTTPException(403,'Passkey verification failed.')
        with database(True) as db:
            db.execute('INSERT INTO members VALUES(?,?,?,?,?)',
                (row['token'],reg.credential_id,reg.credential_public_key,reg.sign_count,now))
            if 'invitation' in data:
                invite=data['invitation']
                expected=Path(os.environ['ODC_OWNER_HASH']).read_text().strip()
                if not isinstance(invite,str) or not hmac.compare_digest(sha256(invite.encode()).hexdigest(),expected):
                    raise HTTPException(403,'This moderator invitation is invalid.')
                db.execute('INSERT INTO moderator VALUES(1,?)',(row['token'],))
        return dict(member='Tenshi' if 'invitation' in data else 'Reader '+row['token'][:10],moderator='invitation' in data)
    if mode=='moderate' and row['binding']!=moderation_binding(data):raise HTTPException(403,'Decision changed.')
    if mode=='reply' and not check_work(row['value'],data.get('nonce')):raise HTTPException(403,'Invalid work token.')
    if mode=='reply' and row['binding']!=binding(data):raise HTTPException(403,'The draft changed. Sign once more.')
    try:ident=base64url_to_bytes(credential['id'])
    except Exception:raise HTTPException(403,'Missing passkey.')
    with database() as db:
        member=db.execute('SELECT * FROM members WHERE credential=?',(ident,)).fetchone()
    if not member:raise HTTPException(403,'Use the passkey registered here.')
    try:
        auth=verify_authentication_response(**opts,credential_public_key=member['pub'],
            credential_current_sign_count=member['counter'])
        if auth.credential_id!=ident or base64url_to_bytes(credential['response']['userHandle'])!=member['id'].encode():
            raise ValueError()
    except Exception:raise HTTPException(403,'Passkey verification failed.')
    with database(True) as db:
        if db.execute('UPDATE members SET counter=? WHERE id=? AND counter=?',
            (auth.new_sign_count,member['id'],member['counter'])).rowcount!=1:raise HTTPException(409)
        if mode=='moderate':
            if not db.execute('SELECT 1 FROM moderator WHERE member=?',(member['id'],)).fetchone():
                raise HTTPException(403,'This passkey belongs to a reader.')
            cmd=data.get('action')
            if cmd=='queue':
                return dict(queue=[dict(r) for r in db.execute("""SELECT id,topic,body,status,datetime(created,'unixepoch') posted
                  FROM replies WHERE status IN ('pending','published') ORDER BY status,id DESC LIMIT 100""")])
            if cmd not in ('published','withdrawn','rejected') or type(data.get('reply')) is not int:
                raise HTTPException(400,'Invalid decision.')
            decide_on(db,data['reply'],cmd)
            return dict(status=cmd)
        if db.execute('SELECT count(*) FROM replies WHERE member=? AND created>?',(member['id'],now-3600)).fetchone()[0]>=5:
            raise HTTPException(429,'Five replies per hour. Try later.')
        db.execute('INSERT INTO replies(topic,member,body,digest,created) VALUES(?,?,?,?,?)',
            (data['topic'],member['id'],data['body'].strip(),row['binding'],now))
    return dict(status='pending',receipt=row['binding'])

def visible(topic,query=''):
    if not enabled():return []
    words=re.findall(r'\w+',query[:96])[:10]
    clause=' AND id IN (SELECT rowid FROM published WHERE published MATCH ?)' if words else ''
    params=[topic]+([' AND '.join('"'+w+'"*' for w in words)] if words else [])
    with database() as db:
        return [dict(row) for row in db.execute("""SELECT id,CASE WHEN member=(SELECT member FROM moderator WHERE slot=1)
            THEN 'Tenshi · Moderator' ELSE 'Reader '||substr(member,1,10) END AS handle,body,digest,
            datetime(created,'unixepoch') AS posted FROM replies WHERE status='published'
            AND topic=?"""+clause+' ORDER BY id DESC LIMIT 50',params)]

def decide(number,decision):
    with database(True) as db:decide_on(db,number,decision)

def decide_on(db,number,decision):
        if decision not in ('published','rejected','withdrawn'):raise ValueError('Unknown action')
        current='published' if decision=='withdrawn' else 'pending'
        row=db.execute('SELECT body FROM replies WHERE id=? AND status=?',(number,current)).fetchone()
        if not row:raise ValueError('Unexpected review state')
        db.execute('UPDATE replies SET status=? WHERE id=?',(decision,number))
        if decision=='published':db.execute('INSERT INTO published(rowid,body) VALUES(?,?)',(number,row[0]))
        if decision=='withdrawn':db.execute('DELETE FROM published WHERE rowid=?',(number,))
        db.execute('INSERT INTO decisions VALUES(?,?,?)',(number,decision,int(time.time())))

def moderation_binding(data):
    action=data.get('action')
    num=data.get('reply')
    if action not in ('queue','published','withdrawn','rejected') or (action!='queue' and
            (type(num) is not int or not 0<num<2**62)):raise HTTPException(422)
    return action+':'+str(num if action!='queue' else 0)
