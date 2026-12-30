"""Interactive atlas tests. No stress-test data leaves this browser."""
from pathlib import Path
import json,os,re,sys
from playwright.sync_api import sync_playwright

BASE='https://odcmatrix.com/twin' if '--live' in sys.argv else os.getenv('ODC_TEST_ORIGIN','http://127.0.0.1:18809').rstrip('/')+'/twin'
proof=Path('proof-public' if '--live' in sys.argv else 'proof')
proof.mkdir(exist_ok=True)
def drive(browser,width,low):
    p=browser.new_page(viewport=dict(width=width,height={1440:900,1280:712,390:844}[width]))
    p.set_default_timeout(6500)
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:460]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:450]))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p.on('requestfailed',lambda r:errors.append((r.failure,r.url)))
    p.add_init_script("""window.mapDraws=0;
    for(const [type,fn] of [[WebGL2RenderingContext,'drawArraysInstanced'],[CanvasRenderingContext2D,'clearRect'],[CanvasRenderingContext2D,'fillRect']]){
      const orig=type.prototype[fn];
      type.prototype[fn]=function(...args){if(this.canvas.id==='world')window.mapDraws++;return orig.apply(this,args)};
    }""")
    p.goto(BASE+('?mode=2d' if low else ''))
    e=lambda x:p.locator('#'+x)
    p.wait_for_timeout(1600)
    print(width,low,e('engine').inner_text(),e('basis').inner_text(),e('hint').inner_text(),errors,flush=True)
    assert not errors
    def wait_year(year):
        for _ in range(55):
            if e('date').text_content()==str(year) and not e('hint').text_content():break
            p.wait_for_timeout(150)
        p.wait_for_timeout(750)
        assert e('date').text_content()==str(year) and not errors,(e('hint').text_content(),errors)
    wait_year(2026)
    mode=e('engine').text_content()
    assert mode==('Canvas 2D' if low else 'WebGL 2'),mode
    assert e('known').text_content()=='100' and e('total').text_content()=='3,647'
    assert p.evaluate('document.documentElement.scrollWidth')<=width
    name=('cpu' if low else 'gpu')+'-'+str(width)
    p.screenshot(path=proof/(name+'.png'))
    start=p.evaluate('window.mapDraws')
    p.wait_for_timeout(900)
    assert start>0 and p.evaluate('window.mapDraws')==start
    e('only').check()
    assert e('matching').inner_text().startswith('100 ')
    e('query').fill('Ashburn')
    assert 'No matching' in e('rows').inner_text()
    e('query').fill('Abilene')
    assert 'Abilene' in e('rows').inner_text()
    assert 0<p.locator('#rows button').count()<=16
    p.locator('#rows button').first.click()
    p.wait_for_timeout(1000)
    title=e('focus').locator('h3').inner_text()
    assert 'MW' in e('focus').inner_text()
    e('focus').get_by_text('Clear',exact=True).click()
    e('world').scroll_into_view_if_needed()
    p.wait_for_timeout(250)
    rect=e('world').bounding_box()
    p.mouse.click(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
    p.wait_for_timeout(250)
    assert 'MW' in e('focus').inner_text(),(e('focus').inner_text(),title)
    e('map').click()
    p.wait_for_timeout(850)
    assert e('map').get_attribute('aria-pressed')=='true'
    e('query').fill('')
    e('only').uncheck()
    e('home').click()
    p.wait_for_timeout(750)
    e('world').focus()
    for key in ['2','7','0','8']:
        p.keyboard.press(key)
        assert p.locator('#layers [aria-pressed=true]').count()==2
        p.keyboard.press(key)
    p.keyboard.press('h')
    assert not p.locator('aside').is_visible()
    p.keyboard.press('h')
    assert p.locator('aside').is_visible()
    for key in ['3','4','9']:p.keyboard.press(key)
    assert p.locator('#layers [aria-pressed=true]').count()==4
    e('map').click()
    p.wait_for_timeout(780)
    p.screenshot(path=proof/('map-'+name+'.png'))
    e('year').press('Home')
    wait_year(2020)
    assert e('active').text_content()=='—' and e('plan').text_content()=='—'
    p.locator('.ticks button',has_text='2029').click()
    wait_year(2029)
    assert e('basis').text_content()=='projection'
    e('share').click()
    p.wait_for_timeout(120)
    assert '#lat=' in p.url and 'y=2029' in p.url
    p.reload()
    wait_year(2029)
    assert p.locator('#layers [aria-pressed=true]').count()==4
    assert not errors,errors
    print(name,'passed picking, synchronized filters, layers, no idle draws, projections, sharing',flush=True)
    p.close()

def bench(browser):
    p=browser.new_page(viewport={'width':1440,'height':900})
    p.goto(BASE)
    p.wait_for_timeout(1200)
    p.wait_for_timeout(1200)
    client=browser.new_browser_cdp_session()
    def renderer():
        return {v['id']:v['cpuTime'] for v in client.send('SystemInfo.getProcessInfo')['processInfo'] if v['type']=='renderer'}
    from time import perf_counter
    start=renderer()
    clock=perf_counter()
    p.wait_for_timeout(4000)
    end=renderer()
    seconds=perf_counter()-clock
    assert start and set(start)==set(end)
    idle=sum(end[k]-start[k] for k in end)/seconds*100
    result=p.evaluate("""async()=>{
        const c=document.createElement('canvas');
        c.width=1080;c.height=540;c.style.cssText='width:1080px;height:540px;position:fixed;inset:0;z-index:20';
        document.body.appendChild(c);
        const api=window.ODCViewport.make(c,false),buf=new ArrayBuffer(3200000),v=new DataView(buf);
        let seed=3741;
        const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        for(let i=0;i<100000;i++){
           v.setFloat32(i*32,rand()*150-75,true);
           v.setFloat32(i*32+4,rand()*360-180,true);
           v.setUint32(i*32+28,i+1,true);
        }
        api.batch(1,buf);
        const times=[],cam={lat:20,lon:-30,z:1,mix:0,on:new Set([1]),only:false,selected:0};
        let before=0;
        for(let j=0;j<85;j++){
           const t=await new Promise(requestAnimationFrame);
           if(j>9)times.push(t-before);
           before=t;
           cam.lon+=.21;
           if(j%8===0)api.batch(1,buf);
           api.draw(cam);
        }
        const gl=c.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
        return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):api.mode,nodes:100000,
          frames:times.length,fps:Math.round(10000*times.length/times.reduce((x,y)=>x+y,0))/10,
          p95_ms:Math.round(times.sort((x,y)=>x-y)[71]*10)/10};
    }""")
    result.update(idle_renderer_cpu_pct=round(idle,3),idle_s=round(seconds,2))
    print(result,flush=True)
    (proof/'benchmark.json').write_text(json.dumps(result,indent=2))
    p.close()
    assert result['fps']>=55 and idle<1,result

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'),headless=True)
    for low in [False,True]:
        for width in (1440,1280,390):drive(browser,width,low)
    bench(browser)
    browser.close()
