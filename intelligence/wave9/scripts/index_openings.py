"""Rebuild an isolated, read-only search file from the public Careers snapshot."""
from datetime import datetime,timezone,timedelta,date
from contextlib import closing
from pathlib import Path
from tempfile import NamedTemporaryFile
import json,sqlite3,re,sys

FEEDS=json.loads((Path(__file__).resolve().parents[1]/'data/approved-employers.json').read_bytes())
EMPLOYERS={row[1]:(row[3],row[4]) for row in FEEDS}
FAMILIES=('Commissioning','Construction','Cooling','Networks','Operations','Power')
BUCKETS=(0,100000,150000,200000,250000,10000001)
SCHEMA="""
CREATE TABLE snapshot(checked TEXT NOT NULL);
CREATE TABLE roles(title TEXT,employer TEXT,location TEXT,family TEXT,url TEXT UNIQUE,
                  published TEXT,low REAL,high REAL,band INTEGER);
CREATE VIRTUAL TABLE terms USING fts5(title,employer,location,family,tokenize='unicode61');
"""

def age(stamp,now):
    ts=datetime.fromisoformat(stamp.replace('Z','+00:00'))
    if ts.tzinfo is None or not timedelta(0)<=now-ts<=timedelta(hours=72):
        raise ValueError('Refresh required')

def public_link(emp,url):
    provider,token=EMPLOYERS.get(emp,(None,None))
    if not token:
        return False
    if provider=='lever_us':
        return bool(re.fullmatch(r'https://jobs\.lever\.co/'+re.escape(token)+
                    r'/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/apply',url))
    if provider=='workable':
        return bool(re.fullmatch(r'https://apply\.workable\.com/j/[A-Z0-9]{6,24}/apply',url))
    if provider!='greenhouse':
        return False
    if token in ('coreweave','coreweaveu') and re.fullmatch(
            r'https://coreweave\.com/careers/job\?([0-9]+)&board='+token+r'&gh_jid=\1',url):
        return True
    if token=='nebius' and re.fullmatch(r'https://careers\.nebius\.com/\?gh_jid=[0-9]+',url):
        return True
    return bool(re.fullmatch(r'https://(?:job-boards(?:\.eu)?|boards)\.greenhouse\.io/'+
                re.escape(token)+r'/jobs/([0-9]+)(?:\?gh_jid=\1)?',url))

def record(row):
    title,emp,where,family,url=[row[k] for k in ('title','employer','location','group','url')]
    for item,n in zip((title,emp,where,url),(240,120,320,1400)):
        if type(item) is not str or not 0<len(item.strip())<=n or re.search(r'[\x00-\x1f<>\\@]',item):
            raise ValueError('Invalid opening')
    if family not in FAMILIES or not public_link(emp,url):
        raise ValueError('Unexpected source')
    published=row.get('date')
    if published:published=date.fromisoformat(published).isoformat()
    else:published=None
    low=high=band=None
    if 'usd' in row:
        low,high=row['usd']
        if not all(type(x) in (float,int) and 0<x<=1e7 for x in (low,high)) or low>high:
            raise ValueError('Invalid pay range')
        band=next(i for i,k in enumerate(BUCKETS[1:]) if (low+high)/2<k)
    return title,emp,where,family,url,published,low,high,band

def current(data,now):
    """Both readers consume only the checked public snapshot, never ATS staging tables."""
    age(data['checked'],now)
    if not 1<=len(data['jobs'])<=8000:
        raise ValueError('Missing or oversized batch')
    active={}
    for job in data['jobs']:
        checked=data.get('checks',{}).get(job['employer'])
        if not checked or not timedelta(0)<=now-datetime.fromisoformat(checked)<=timedelta(hours=48):
            continue
        if job.get('closes') and datetime.fromisoformat(job['closes'])<=now:
            continue
        row=record(job)
        if row[5] and row[5]>now.date().isoformat():
            continue
        if any(re.search(r'\b(?:pdb|nets|ix|peeringdb)\b',v,re.I) for v in row[:5]):
            continue
        active.setdefault(row[4],row)
    if not active:
        raise ValueError('Refresh required')
    return sorted(active.values(),key=lambda row:(row[5] or '',row[4]),reverse=True)

def search_snapshot(path,now,query='',paid=False,page=0):
    """No database, application form, network request or second board is involved."""
    if type(query)!=str or len(query)>80 or type(paid)!=bool or type(page)!=int or not 0<=page<=700:
        raise ValueError('Invalid filter')
    with Path(path).open('rb') as stream:
        data=stream.read(8000001)
    if len(data)>8000000:
        raise ValueError('Oversized snapshot')
    payload=json.loads(data)
    terms=query.casefold().split()
    matches=[row for row in current(payload,now) if (not paid or row[6] is not None)
             and all(term in ' '.join(row[:4]).casefold() for term in terms)]
    fields=('title','employer','location','family','url','published','low','high')
    return dict(checked=payload['checked'],source='https://odcmatrix.com/api/v1/jobs',
                board='https://odcmatrix.com/jobs/',total=len(matches),page=page,
                pay_basis='Annual USD salary where disclosed. Missing pay is unknown.',
                rows=[dict(zip(fields,row)) for row in matches[page*12:page*12+12]])

def rebuild(data,destination,now):
    stamp=data['checked']
    age(stamp,now)
    if not 1<=len(data['jobs'])<=8000:raise ValueError('Missing or oversized batch')
    target=Path(destination)
    with NamedTemporaryFile(dir=target.parent,delete=False) as f:tmp=Path(f.name)
    try:
        with closing(sqlite3.connect(tmp)) as db, db:
            db.executescript(SCHEMA)
            db.execute('INSERT INTO snapshot VALUES(?)',(stamp,))
            db.executemany('INSERT INTO roles VALUES(?,?,?,?,?,?,?,?,?)',current(data,now))
            db.execute('INSERT INTO terms(rowid,title,employer,location,family) SELECT rowid,title,employer,location,family FROM roles')
            db.execute("INSERT INTO terms(terms) VALUES('integrity-check')")
        tmp.replace(target)
    finally:
        tmp.unlink(missing_ok=True)

def search(path,now,q='',family='',employer='',paid=False,band=-1,page=0):
    if len(q)>80 or len(employer)>120 or (family and family not in FAMILIES) or not -1<=band<=4 or not 0<=page<=700:
        raise ValueError('Invalid filter')
    cond=[]
    params=[]
    words=re.findall(r'[^\W_]+',q,flags=re.UNICODE)
    if q.strip() and not words:raise ValueError('Type a word or number')
    if words:
        cond.append('rowid IN (SELECT rowid FROM terms WHERE terms MATCH ?)')
        params.append(' AND '.join('"'+word+'"*' for word in words))
    for key,value in [('family',family),('employer',employer),('band',None if band<0 else band)]:
        if value is not None and value!='':
            cond.append(key+'=?')
            params.append(value)
    if paid:cond.append('low IS NOT NULL')
    where=' WHERE '+' AND '.join(cond) if cond else ''
    with closing(sqlite3.connect(Path(path).resolve(strict=True).as_uri()+'?mode=ro',uri=True)) as db:
        db.row_factory=sqlite3.Row
        stamp=db.execute('SELECT checked FROM snapshot').fetchone()[0]
        age(stamp,now)
        counts=dict(db.execute('SELECT family,count(*) FROM roles'+where+' GROUP BY family',params))
        pay=dict(db.execute('SELECT band,count(*) FROM roles'+where+' GROUP BY band',params))
        bands=[pay.get(i,0) for i in range(5)]
        employers=[r[0] for r in db.execute('SELECT DISTINCT employer FROM roles ORDER BY employer')]
        total=sum(counts.values())
        scope=db.execute('SELECT count(distinct employer) FROM roles'+where,params).fetchone()[0]
        rank=' ORDER BY published DESC,employer,title,url LIMIT 12 OFFSET ?'
        rows=db.execute('SELECT * FROM roles'+where+rank,params+[page*12])
        return dict(checked=stamp,total=total,paid=sum(bands),bands=bands,employers=employers,companies=scope,
                    counts={k:counts.get(k,0) for k in FAMILIES},rows=[dict(r) for r in rows])

if __name__=='__main__':
    source,target=map(Path,sys.argv[1:])
    now=datetime.now(timezone.utc)
    if source.resolve()==target.resolve() or target.suffix!='.search':raise ValueError('Use an isolated .search destination')
    rebuild(json.loads(source.read_bytes()),target,now)
    r=search(target,now)
    print(r['total'],r['paid'],r['bands'],r['companies'])
