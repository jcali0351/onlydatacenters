import os,json,sys,hashlib,io,math,re,time
from pathlib import Path
from urllib.request import urlopen
import pytest
from playwright.sync_api import sync_playwright

home=Path(__file__).resolve().parents[1]
base=os.getenv('ODC_URL','http://127.0.0.1:18799').rstrip('/')
proof=home/'proof'
proof.mkdir(exist_ok=True)
routes=['/intel/globe','/tech/hardware','/tools/rack-lab','/tech/stack','/tech/catalog','/tools/compare','/tools/latency','/tools/impact','/spotter']
api='/api/v1/intelligence/'
def read(url):
    with urlopen(base+url,timeout=25) as resp:
        assert resp.status==200
        return resp.read()
def data(key):return json.loads(read(api+key))
@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as pw:
        run=pw.chromium.launch(channel='msedge' if sys.platform=='win32' else None,headless=True,args=['--disable-background-networking'])
        yield run
        run.close()
@pytest.fixture(scope='session')
def points():return data('globe/points')
@pytest.fixture
def view(browser):
    ctx=browser.new_context(viewport={'width':1440,'height':900},locale='en-US',accept_downloads=True)
    ctx.route('https://www.googletagmanager.com/**',lambda r:r.fulfill(body='',content_type='text/javascript'))
    pg=ctx.new_page()
    pg.set_default_timeout(10000)
    errors=[]
    pg.on('console',lambda m:errors.append(m.text[:220]) if m.type=='error' else None)
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    pg.on('requestfailed',lambda r:errors.append((r.failure,r.url)) if r.failure!='net::ERR_ABORTED' else None)
    pg.on('dialog',lambda d:d.dismiss())
    if os.getenv('ODC_OVERLAY')=='1':
        for name in ('app.js','style.css'):
            pg.route('**/wave3/'+name+'*',lambda route,name=name:route.fulfill(path=str(home/'wave3'/name)))
    yield pg
    ctx.close()
    assert not errors,errors[:10]
def visit(p,path):
    resp=p.goto(base+path,wait_until='load',timeout=30000)
    assert resp.status==200
    p.wait_for_selector('#odc-busbar [data-reading=facilities]',state='attached')
    p.wait_for_selector('main h1')
    p.wait_for_load_state('networkidle',timeout=30000)
def capture(p,label):
    # Capture the settled instruments, including those below the initial fold.
    p.wait_for_function("""() => [...document.querySelectorAll('.rolling,canvas[data-entering]')].every(el=>{
        const r=el.getBoundingClientRect()
        return !r.width || !r.height || r.bottom<=0 || r.top>=innerHeight || r.right<=0 || r.left>=innerWidth
    })""")
    p.screenshot(path=str(proof/(label+'.png')),animations='disabled')
def audit(p,paths,width,height):
    p.set_viewport_size(dict(width=width,height=height))
    results=[]
    for path in paths:
        t=time.perf_counter()
        visit(p,path)
        ms=round((time.perf_counter()-t)*1000)
        assert p.locator("main h1").count()==1
        assert not re.search(r'\b(NaN|undefined|Infinity(?! Fabric))\b',p.locator('main').inner_text()),path
        overflow=p.evaluate("document.documentElement.scrollWidth-innerWidth")
        capture(p,path.split('/')[-1]+'-'+str(width))
        if overflow>0:
            print(path,overflow,p.evaluate("[...document.querySelectorAll('main *,header *')].filter(e=>e.getBoundingClientRect().right>innerWidth).slice(0,6).map(e=>e.tagName+' '+e.id+' '+e.className)"))
        results.append((path,ms,overflow))
        print(width,path,ms,overflow,flush=True)
    (proof/(paths[0].split('/')[-1]+'-'+str(width)+'.json')).write_text(json.dumps(results))
    assert not [r for r in results if r[2]>0]
