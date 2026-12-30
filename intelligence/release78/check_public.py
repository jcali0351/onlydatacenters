from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, time
base='https://odcmatrix.com'
holds=['/legal/tariffs','/sim/grid-cascade','/legal/dockets','/legal/foia','/api/v1/stream?channel=forum:radar']
redirects={'/vendor':'/tech/vendors','/vendors':'/tech/vendors','/rack':'/tools/bom-studio','/gear':'/tech/hardware','/hardware':'/tech/hardware'}
class SkipRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):return None
def check(path):
    method = build_opener(SkipRedirect).open if path in redirects else urlopen
    post=path=='/api/v1/foundry/check'
    payload=b'{"items":[{"sku_id":"ubiquiti-usp-pdu-pro","quantity":2}]}' if post else None
    req=Request(base+path,data=payload,headers={'Content-Type':'application/json'} if post else {})
    start=time.perf_counter()
    try:r=method(req,timeout=25)
    except HTTPError as error:r=error
    with r:
        if path in redirects:
            dest=r.headers.get('Location','')
            assert r.status==301 and dest in [redirects[path],base+redirects[path]],(path,r.status,dest)
            return path,r.status,dest
        if path in holds:
            assert r.status in (403,404,410),(path,r.status)
            return path,r.status
        assert r.status==200,(path,r.status)
        data=r.read(350 if path.startswith('/api/v1/stream') else 10000000)
        assert data,path
        info=''
        if path=='/health':
            assert json.loads(data)['ok']
            info=json.loads(data)
        if path=='/api/v1/twin/pack.bin':
            assert data[:4]==b'ODC8'
            info=(len(data),'bytes',round(1000*(time.perf_counter()-start)),'ms')
        if path.startswith('/api/v1/stream'):
            assert b'event: readings' in data, data[:80]
        if post:
            assert b'"low_cents":55800' in data
            info='$558'
        if path.endswith('/points'):
            keys=set()
            def inspect(v):
                if isinstance(v,list):
                    for val in v:inspect(val)
                elif isinstance(v,dict):
                    keys.update(v.keys())
                    for val in v.values():inspect(val)
            obj=json.loads(data)
            inspect(obj)
            assert not keys.intersection({'pdb','nets','ix'}),(path,'forbidden key')
            info=(len(data),'bytes',len(keys),'keys checked')
        if path=='/tools.html':
            expected='85299a5271fea83ece24c0af6ec51dda94b96b8653018e66f5fa5613a34ff38d'
            asset='/brand/tools/tools.js?v='+expected[:10]
            assert asset[1:].encode() in data,'stale tools shell'
            with urlopen(base+asset,timeout=20) as js:
                assert hashlib.sha256(js.read()).hexdigest()==expected,'stale tools script'
        if path in ('/jobs','/forum','/tools.html','/twin','/tech/hardware','/tech/vendors','/tools/bom-studio'):
            assert data.count(b'id="odc-busbar"')==1 and b'@@BUSBAR@@' not in data,path
            assert data.count(b'class="odc-switchboard odc-ui"')==5,path
        return path,r.status,info
paths=['/health','/api/v1/twin/pack.bin','/api/v1/stream','/jobs','/forum','/mcp','/api/v1/intelligence/globe/points','/api/v1/foundry/check','/tools.html','/api/v1/twin/observations','/twin','/tech/hardware','/tech/vendors','/tools/bom-studio'] + holds + list(redirects)
with ThreadPoolExecutor(4) as pool:
    futures=[pool.submit(check,p) for p in paths]
    issues=0
    for p,f in zip(paths,futures):
        try:print(*f.result(),flush=True)
        except Exception as e:print(p,repr(e)[:120]);issues+=1
    print(len(paths)-issues,'out of',len(paths))
    assert not issues
