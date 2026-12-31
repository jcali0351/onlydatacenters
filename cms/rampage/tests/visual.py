"""Offline game visual regression. Run visual.py before or visual.py after via the Playwright Python environment."""
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit
from hashlib import sha256
import argparse, ast, html as markup, json, re, statistics, subprocess
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'.dot-GAME-002-review/screens'
BASE='7963e131500d49cd1f4ddff56dad3d6b2df3f034'
ORIGIN='https://game.invalid'
VIEWS={1363:936,1440:900,390:844}
ANGLES={'facade':[6,2.4,4.5,18,3,-5], 'homes':[5,2.4,2.5,13.6,2.9,10.0], 'hall':[-4,4.6,-48,-22,4,-60]}
TYPES={'js':'application/javascript','css':'text/css','html':'text/html; charset=utf-8',
       'jpg':'image/jpeg','hdr':'application/octet-stream','glb':'model/gltf-binary'}
def blob(name):return subprocess.check_output(['git','show',BASE+':'+str(name)],cwd=ROOT)
def digest(data):return sha256(data).hexdigest()

def assets(label):
    js=blob('cms/rampage/rampage.js')
    css=blob('cms/rampage/rampage.css')
    assert digest(js)=='f532fb412009a7a8a9db2b1650baf57cd883e4cd755bcf46bf789fbb66e237eb'
    assert digest(css)=='c1ef4766c43e3278677ee0e48798bcf26013dadeac165db13a9b56f69055236c'
    vendor=blob('vendor/three.module.min.js')
    assert digest(vendor)=='3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6'
    # Publisher reads the cast as raw bytes from the original Windows checkout.
    loader=blob('cms/cast/loader.js').decode().replace('\n','\r\n')
    old='typeof createImageBitmap>"u"||i||n&&r<98?this.textureLoader=new Ft(this.options.manager):this.textureLoader=new ht(this.options.manager)'
    assert loader.count(old)==1
    loader=loader.replace(old,'this.textureLoader=new Ft(this.options.manager)').encode()
    assert digest(loader)=='0141ce4a363b5ac2cbc69d22de280703a2fcd27a24b464e02c580c06aef8344a'
    files={'vendor/three.module.min.js':vendor,'cast/loader.js':loader}
    def read(p):
        return ((ROOT/p).read_bytes() if label=='after' and p.suffix in ['.css','.js'] else blob(p)).decode().replace('\r\n','\n')
    # Invoke just the immutable page function and the game's own three publisher statements.
    source=blob('cms/midnight/studio.py').decode()
    scope=dict(files=files,re=re,markup=markup,json=json,read=read,PurePosixPath=PurePosixPath,
               ramp=PurePosixPath('cms/rampage'),digest=digest)
    for node in ast.parse(source).body:
        if isinstance(node,ast.FunctionDef) and node.name in ('one','put','page'):
            exec(ast.get_source_segment(source,node),scope)
    files['brand/logo.svg']=b''  # Publisher computes its unused digest even on pages with no logo.
    exec(source[source.index('put("rampage.js"'):source.index('class Links(')],scope)
    if label=='before':
        assert digest(files['rampage.html'])=='f9e2d9eb90ea75513f2e32ac1746a766d265870b49ca2c405bcebeb50def6440'
    if label=='after':
        for f in (ROOT/'cms/cast').glob('town-*.glb'): files['cast/'+f.name]=f.read_bytes()
    return files

SAMPLE="""async n=>{
 const {renderer:r,cam}=__demo, frames=[], calls=[], triangles=[];
 const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 for(let i=0;i<6;i++)await raf();
 let t=performance.now();
 while(frames.length<n){
   await raf();
   const now=performance.now(); frames.push(now-t);t=now;
   calls.push(r.info.render.calls);triangles.push(r.info.render.triangles);
 }
 const gl=r.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
 return {frames,calls,triangles,position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),
  gl:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unavailable',lost:gl.isContextLost(),
  memory:{...r.info.memory},playing:__demo.state.run, width:innerWidth,height:innerHeight,
  pixels:[gl.drawingBufferWidth,gl.drawingBufferHeight],
  overflow:document.documentElement.scrollWidth>innerWidth+1};
}"""

def controls(p,touch):
    # Native camera, game state and events only. No calling internal mode or simulation functions.
    p.evaluate('()=>{ const c=__demo.cam;if(c.originalLook)c.lookAt=c.originalLook }')
    def click(sel):
        node=p.locator(sel)
        if touch:node.tap()
        else:node.click()
    def pause():
        if touch:click('#pause')
        else:p.keyboard.press('p')
        p.locator('#resume').wait_for(state='visible')
        assert not p.evaluate('__demo.state.run')
    def playing(mode,vehicle=True):
        p.wait_for_function('([m,d])=>__demo.state.mode===m && __demo.state.run && __demo.state.driving===d',arg=[mode,vehicle])
        assert p.locator('#hud').is_visible()
    playing('demo')
    pause()
    t=p.evaluate('__demo.state.time')
    p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
    assert p.evaluate('__demo.state.time')==t
    click('#resume');playing('demo')
    p.wait_for_function('t=>__demo.state.time<t',arg=t)
    pause();click('[data-mode="free"]');playing('free')
    if touch:
        stick=p.locator('#stick').bounding_box()
        session=p.context.new_cdp_session(p)
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[
            {'x':stick['x']+stick['width']*.5,'y':stick['y']+stick['height']*.15}]})
    else:p.keyboard.down('w')
    try:
        p.wait_for_function('()=>__demo.dozer.x>.08',timeout=4000)
    finally:
        if touch:
            session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            session.detach()
        else:p.keyboard.up('w')
    for vehicle in (False,True):
        if touch:click('#tSwap')
        else:p.keyboard.press('v')
        playing('free',vehicle)
    assert p.evaluate('__demo.state.time')==180
    pause();click('[data-mode="guard"]');playing('guard',False)
    pause()
    return {'input':'touch' if touch else 'keyboard','demo_pause_resume':True,
            'free_drive_exit_reenter':True,'guard_start_and_pause':True}

def capture(browser,files,label,w,frames,extra):
    h=VIEWS[w];touch=w==390;seen={};errors=[]
    tag='extra-' if extra else ''
    context=browser.new_context(viewport={'width':w,'height':h},offline=True,is_mobile=touch,
        has_touch=touch,service_workers='block',locale='en-US',device_scale_factor=1)
    def route(r):
        url=urlsplit(r.request.url)
        key=url.path.removeprefix('/studio/')
        if (r.request.method!='GET' or not r.request.url.startswith(ORIGIN+'/studio/') or '..' in key):
            errors.append('Unexpected URL '+url.path);return r.abort()
        if key.startswith('cast/') and key not in files and re.fullmatch(r'cast/[\w.-]+\.(glb|jpg|hdr)',key):
            files[key]=blob('cms/'+key)
        if key=='favicon.svg':return r.fulfill(status=204,body='')
        if key not in files:errors.append('Unknown asset '+key);return r.abort()
        seen[key]=digest(files[key])
        headers={}
        if key.endswith('.html'):
            headers['Content-Security-Policy']="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'"
        return r.fulfill(body=files[key],content_type=TYPES[key.split('.')[-1]],headers=headers)
    context.route('**/*',route)
    p=context.new_page()
    p.on('requestfailed',lambda req:errors.append('Request failed '+urlsplit(req.url).path))
    p.on('response',lambda res:errors.append('HTTP '+str(res.status)) if not res.ok else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg: errors.append(msg.text[:400]) if msg.type=='error' else None)
    try:
        p.goto(ORIGIN+'/studio/rampage.html')
        p.wait_for_function('()=>document.body.dataset.ready==="1" && __demo.cam.parent.environment && __demo.renderer.info.render.triangles>1000')
        assert sum(k.endswith('.glb') and not k.startswith('cast/town-') for k in seen)==18,seen.keys()
        # Digest the actual static hit volumes and structure memberships, excluding render properties.
        world=p.evaluate("""async ()=>{
            const {C,S}=__demo;
            const geometry=C.map(c=>[c.x,c.y,c.z,c.sx,c.sy,c.sz,c.rx,c.rz,c.hx,c.hy,c.hz,c.kind,c.hp0,c.s,c.val,c.boom,c.hang]);
            const bytes=new TextEncoder().encode(JSON.stringify([S.map(s=>[s.type,s.x,s.z,s.ids]),geometry]));
            const hash=await crypto.subtle.digest('SHA-256',bytes);
            return {structures:S.length,chunks:C.length,sha256:Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')};
        }""")
        for sel in ['#oBlood','#oSound','[data-mode="demo"]']:
            el=p.locator(sel)
            if touch:el.tap()
            else:el.click()
        p.wait_for_function('()=>__demo.state.run && __demo.state.time<179.94')
        report={'assets':seen,'errors':errors,'world':world}
        for key in (['homes','hall'] if extra else ['drive','facade']):
            if key in ANGLES:
                # Test-only camera override after the normal game camera is calculated.
                p.evaluate("""([x,y,z,ax,ay,az])=>{
                  const c=__demo.cam, look=c.originalLook || (c.originalLook=c.lookAt.bind(c));
                  c.lookAt=()=>{c.position.set(x,y,z);return look(ax,ay,az)};
                }""",ANGLES[key])
            record=p.evaluate(SAMPLE,frames)
            assert not record['overflow'] and not record['lost'] and record['playing'],record
            assert min(record['triangles'])>1000
            for name in ['frames','calls','triangles']:
                record[name+'_median']=round(statistics.median(record[name]),2)
            record['p95_ms']=round(sorted(record['frames'])[int(.95*len(record['frames']))],2)
            if label=='after':
                ref=json.loads((OUT/f'before-{tag}{w}.json').read_text())[key]
                for field in ['position','quaternion','pixels']:
                    assert max(abs(x-y) for x,y in zip(record[field],ref[field]))<1e-5,(key,field)
                record['delta_ms']=round(record['frames_median']-ref['frames_median'],2)
                record['delta_calls']=record['calls_median']-ref['calls_median']
                record['delta_triangles']=record['triangles_median']-ref['triangles_median']
            name=f'{label}-{w}x{h}-{key}'
            p.screenshot(path=OUT/(name+'.png'))
            report[key]=record
            print(name,record['frames_median'],record['p95_ms'],record['calls_median'],record['triangles_median'],record['position'],flush=True)
        if not extra:report['controls']=controls(p,touch)
        if label=='before':assert not any(k.startswith('cast/town-') for k in seen)
        else:
            assert 'cast/town-facades.glb' in seen,seen.keys()
            assert world==json.loads((OUT/f'before-{tag}{w}.json').read_text())['world'],world
            for k,v in json.loads((OUT/f'before-{tag}{w}.json').read_text())['assets'].items():
                if not k.startswith('rampage.'):assert seen[k]==v,k
        (OUT/f'{label}-{tag}{w}.json').write_text(json.dumps(report,indent=2))
        assert not errors,errors
    except Exception:
        print('Capture errors:',errors[:5],flush=True);raise
    finally:context.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('stage',choices=['before','after'])
    parser.add_argument('--widths',nargs='+',type=int,default=list(VIEWS))
    parser.add_argument('--extra',action='store_true',help='Frame nearby houses and a campus hall instead')
    parser.add_argument('--frames',type=int,default=24)
    args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    files=assets(args.stage)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True,args=['--mute-audio',
            '--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'])
        try:
            for w in args.widths:capture(browser,files,args.stage,w,args.frames,args.extra)
        finally:browser.close()
