"""Rebuild an isolated, read-only search file from the public Careers snapshot."""
from datetime import datetime,timezone,timedelta,date
from contextlib import closing
from pathlib import Path
from tempfile import NamedTemporaryFile
import json,sqlite3,re,sys
from .ats_jobs_ingestor import link_ok

FEEDS=json.loads((Path(__file__).resolve().parents[1]/'data/approved-employers.json').read_bytes())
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

def record(row):
    title,emp,where,family,url=[row[k] for k in ('title','employer','location','group','url')]
    for item,n in zip((title,emp,where,url),(240,120,320,1400)):
        if type(item) is not str or not 0<len(item.strip())<=n or re.search(r'[\x00-\x1f<>\\@]',item):
            raise ValueError('Invalid opening')
    if family not in FAMILIES or not any(emp==name and link_ok(url,provider,token)
                  for _,name,_,provider,token,_ in FEEDS):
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
            db.executemany('INSERT INTO roles VALUES(?,?,?,?,?,?,?,?,?)',map(record,data['jobs']))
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
