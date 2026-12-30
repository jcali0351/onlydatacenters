"""Count announcements and withdrawals at one public RIS collector. No peers or prefixes retained."""
from datetime import datetime,timezone
from hashlib import sha256
from pathlib import Path
from time import monotonic,sleep
from urllib.request import Request,build_opener
import argparse,json,math
from .pack_twin_binary import atomic
from .swpc_hazard_sync import Direct,st

SOURCE='https://ris-live.ripe.net/manual/'
URL='https://ris-live.ripe.net/v1/stream/?format=json&client=ODCMatrix'
HOST='rrc21'

def count(raw,now):
    msg=json.loads(raw)
    if msg.get('type')!='ris_message':return
    row=msg['data']
    if row.get('type')!='UPDATE' or row.get('host') not in (HOST,HOST+'.ripe.net'):return
    t=row['timestamp']
    if type(t) not in (float,int) or not math.isfinite(t) or not -5<=now-t<=120:return
    a=row.get('announcements',[])
    w=row.get('withdrawals',[])
    if not isinstance(a,list) or not isinstance(w,list):raise ValueError('Invalid update')
    total=0
    for group in a:
        if not isinstance(group.get('prefixes'),list):raise ValueError('Incomplete announcement')
        total+=len(group['prefixes'])
    return total,len(w)

def capture(source,seconds,clock=monotonic,now=lambda:datetime.now(timezone.utc)):
    if not 5<=seconds<=300:raise ValueError('Use a 5–300 second sample')
    start=None
    bins=[dict(announced=0,withdrawn=0,updates=0) for _ in range(seconds)]
    while True:
        raw=source.readline(262145)
        if not raw or len(raw)>262144 or not raw.endswith(b'\n'):raise ValueError('Interrupted feed')
        if start is None:start=clock()
        bucket=int(clock()-start)
        if bucket>=seconds:break
        if not raw.strip():continue
        totals=count(raw,now().timestamp())
        if totals:
            b=bins[bucket]
            b['announced']+=totals[0]
            b['withdrawn']+=totals[1]
            b['updates']+=1
    if not any(b['updates'] for b in bins):raise ValueError('No matching updates')
    return dict(host=HOST,source=SOURCE,stamp=st(now()),items=bins)

def sample(path,seconds=15):
    if path.suffix!='.routing':raise ValueError('Use a separate .routing file')
    req=Request(URL,headers={'X-RIS-Subscribe':json.dumps({'host':HOST,'type':'UPDATE','includeRaw':False}),
                             'User-Agent':'ODCMatrix/1.0 (+https://odcmatrix.com)'})
    with build_opener(Direct()).open(req,timeout=18) as stream:
        if stream.status!=200 or stream.url!=URL:raise ValueError('Unexpected feed')
        result=capture(stream,seconds)
    raw=json.dumps(result,allow_nan=False,separators=(',',':')).encode()
    atomic(path,raw)
    return result

def attach(data,path,now):
    if not path:return
    try:
        raw=Path(path).read_bytes()
        if len(raw)>50000:return
        item=json.loads(raw)
        if item['host']!=HOST or item['source']!=SOURCE or not 5<=len(item['items'])<=300:return
        if any(set(b)!={'announced','withdrawn','updates'} or
           any(type(v)!=int or v<0 for v in b.values()) for b in item['items']):return
        age=(now-datetime.fromisoformat(item['stamp'])).total_seconds()
        if age< -5:return
        data['streams']['routing']=dict(source=SOURCE,stamp=item['stamp'],items=item['items'],host=HOST,
                                      status='recent' if age<=300 else 'historical')
        data['batch']=sha256(data['batch'].encode()+raw).hexdigest()[:20]
    except (OSError,ValueError,KeyError,TypeError,AttributeError):return

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('output',type=Path)
    arg.add_argument('--seconds',type=int,default=15)
    arg.add_argument('--repeat',action='store_true')
    opts=arg.parse_args()
    while True:
        try:
            data=sample(opts.output,opts.seconds)
            print(data['stamp'],sum(b['updates'] for b in data['items']),'updates reviewed',flush=True)
        except (OSError,KeyError,ValueError,TypeError,AttributeError) as err:
            if not opts.repeat:raise
            print('Feed unavailable',type(err).__name__,flush=True)
        if not opts.repeat:break
        sleep(285)
