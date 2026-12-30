"""Administrative issuance only. Public requests cannot create keys or set tiers."""
from datetime import datetime,timezone
import hashlib
import hmac
import secrets

def digest(salt,raw):
    return hashlib.sha256(bytes.fromhex(salt)+raw.encode('ascii')).hexdigest()

def issue(db,tier,limit):
    if tier not in ('pro_export','intel_api') or type(limit)!=int or not 1<=limit<=1000000:
        raise ValueError('Invalid tier or limit')
    prefix=secrets.token_hex(8)
    raw=prefix+'.'+secrets.token_urlsafe(32)
    salt=secrets.token_hex(16)
    with db:
        db.execute('INSERT INTO api_keys(key_prefix,key_hash,salt,tier,daily_limit,created_utc) VALUES(?,?,?,?,?,?)',
          (prefix,digest(salt,raw),salt,tier,limit,datetime.now(timezone.utc).isoformat()))
    return raw

def charge(db,raw,tier):
    if not raw or not raw.isascii() or len(raw)>200:
        return False
    day=datetime.now(timezone.utc).date().isoformat()
    with db:
        item=db.execute('SELECT id,key_hash,salt,daily_limit FROM api_keys WHERE key_prefix=? AND tier=? AND revoked_utc IS NULL',
                        (raw.partition('.')[0],tier)).fetchone()
        if not item or not hmac.compare_digest(digest(item[2],raw),item[1]):
            return False
        return db.execute("""INSERT INTO w4_api_usage(key_id,day,calls) VALUES(?,?,1)
               ON CONFLICT(key_id,day) DO UPDATE SET calls=calls+1 WHERE calls<?""",(item[0],day,item[3])).rowcount==1
