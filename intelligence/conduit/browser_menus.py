"""Read-only browser checks. Stage local navigation files by default, or use --live."""
import argparse
import json
import runpy
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
STATIC = HERE.parents[1] / 'static'
import os
ORIGIN = os.environ.get('ODC_KINETIC_BASE', 'https://odcmatrix.com').rstrip('/')
if ORIGIN != 'https://odcmatrix.com' and urlsplit(ORIGIN).hostname not in ('localhost','127.0.0.1','::1'):
    raise ValueError('Use the public site or a loopback preview')
ROUTES = ('/', '/tech/hardware', '/manufacturing.html', '/tools/bom-studio', '/forum', '/studio/engineer.html')
DESTINATIONS = runpy.run_path(str(HERE / 'registry.py'))['ROUTES']
OPEN = '.odc-switchboard:popover-open'
TOP = '#odc-busbar .odc-channels'
LOCAL = {f'/static/{f}': STATIC / f for f in (
    'css/odc-busbar.css', 'js/odc-busbar.js', 'js/odc-tour-player.js', 'js/odc-preferences.js',
    'css/odc-heroes.css','js/odc-heroes.js')}


def poll(page, expr, arg=None, timeout=7000):
    import time
    deadline=time.monotonic()+timeout/1000
    if '=>' not in expr:expr='()=>'+expr
    while not page.evaluate(expr,arg):
        if time.monotonic()>deadline:raise AssertionError('Timeout in '+expr[:70]+' '+str(arg)[:70])
        page.wait_for_timeout(50)

def check(condition, message):
    if not condition:
        raise AssertionError(message)


def channel(i, mobile=False):
    return ('.odc-thumb' if mobile else TOP) + f' [data-channel="{i:02d}"]'


def board(i):
    return f'#odc-bay-{i:02d}'


def state(page, i, timeout=1900):
    target = board(i)[1:] if i else ''
    poll(page,"""id => {
      const open=[...document.querySelectorAll('.odc-switchboard:popover-open')];
      if(!id) return !open.length;
      return open.length===1 && open[0].id===id &&
        [...document.querySelectorAll('.odc-channel[aria-controls="'+id+'"]')].every(
          trigger=>trigger.getAttribute('aria-expanded')==='true');
    }""", arg=target, timeout=timeout)


def frame(page, i, result):
    menu = page.locator(board(i))
    menu.evaluate("""async node => {
      await Promise.allSettled(node.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished))
    }""")
    bounds = menu.evaluate("""el => {
      const r=el.getBoundingClientRect(),links=[...el.querySelectorAll('.odc-bank a')];
      const bar=document.getElementById('odc-busbar').getBoundingClientRect();
      const thumb=document.querySelector('.odc-thumb').getBoundingClientRect();
      const bottom=thumb.height?thumb.top:innerHeight;
      const over=Math.max(el.scrollWidth-el.clientWidth,-r.left,r.right-innerWidth,bar.bottom-r.top,r.bottom-bottom,
        ...links.map(a=>a.scrollWidth-a.clientWidth));
      return {bay:el.id,width:Math.round(r.width),height:Math.round(r.height),overflow:Math.ceil(over),
        clipped:links.filter(a=>{const b=a.getBoundingClientRect();return b.left<r.left-1||b.right>r.right+1||!b.width}).length,
        links:links.length,icons:el.querySelectorAll('.odc-bank a svg').length,
        running:el.getAnimations({subtree:true}).length}
    }""")
    result['panels'].append(bounds)
    check(bounds['overflow'] <= 1 and not bounds['clipped'], f"Clipped menu {bounds}")
    check(bounds['icons'] == bounds['links'] > 0, f"Missing menu icons {bounds}")


def preview(page, i, link):
    name = link.locator('span').first.inner_text().strip()
    mode = link.get_attribute('data-preview-mode')
    poll(page,"""([id,name,mode])=>{
      const panel=document.querySelector(id+':popover-open');
      if(!panel)return false;
      const scope=panel.querySelector('.odc-scope');
      return panel.querySelector('.odc-preview strong')?.textContent.trim()===name &&
        !!panel.querySelector('.odc-preview p')?.textContent.trim() &&
        scope?.dataset.mode===mode && !!scope.querySelector('svg');
    }""", arg=[board(i), name, mode], timeout=5500)


def desktop(page, result, width, height, reduced):
    # Record actual pointer and popover timings in the page clock, independent of driver delays.
    page.evaluate("""()=>{
      window.__navProof={start:{},dwell:{},events:[]};
      const proof=window.__navProof;
      for(const button of document.querySelectorAll('#odc-busbar .odc-channels [data-channel]')){
        button.addEventListener('pointerenter',()=>proof.start[button.dataset.channel]=performance.now());
      }
      for(const panel of document.querySelectorAll('.odc-switchboard')){
        panel.addEventListener('beforetoggle',e=>{
          const k=panel.dataset.channel;
          proof.events.push([k,e.newState]);
          if(e.newState==='open' && proof.start[k])proof.dwell[k]=Math.round(performance.now()-proof.start[k])
        });
      }
    }""")
    check(page.evaluate("matchMedia('(hover:hover) and (pointer:fine)').matches"), 'No mouse pointer')
    page.mouse.move(3, height-3)
    for i in range(1, 6):
        result['step'] = f'hover {i}'
        trigger = page.locator(channel(i))
        trigger.hover()
        state(page, i)
        dwell = page.evaluate('k=>window.__navProof.dwell[k]', f'{i:02d}')
        result['dwell_ms'].append(dwell)
        check(dwell is not None and 65 <= dwell <= 1000, f'Expected about 90 ms hover dwell, got {dwell}')
        frame(page, i, result)
        if reduced:
            check(result['panels'][-1]['running'] == 0, 'Motion running in reduced mode')
        result['step'] = f'cross controls and preview {i}'
        t, b = trigger.bounding_box(), page.locator(board(i)).bounding_box()
        x = t['x'] + t['width']/2
        mark = page.evaluate('window.__navProof.events.length')
        page.mouse.move(x, b['y']-3, steps=4)
        page.wait_for_timeout(45)
        page.mouse.move(x, b['y']+12, steps=3)
        link = (page.locator(board(i)+' .odc-bank a[href="/manufacturing.html"]') if i == 2
                else page.locator(board(i)+' .odc-bank a').nth(1))
        link.hover()
        preview(page, i, link)
        page.wait_for_timeout(320)
        state(page, i)
        check(page.evaluate('window.__navProof.events.length') == mark, 'Popover blinked while crossing controls')
    result['step'] = 'mouse leave'
    page.mouse.move(2, height-2)
    state(page, 0)
    result['step'] = 'pin with click after hover'
    page.locator(channel(2)).hover()
    state(page, 2)
    page.locator(channel(2)).click()
    page.mouse.move(width-2, height-2)
    page.wait_for_timeout(720)
    state(page, 2)
    page.keyboard.press('Escape')
    state(page, 0)
    result['step'] = 'keyboard Enter, Tab and Escape'
    trigger = page.locator(channel(3))
    trigger.focus()
    page.keyboard.press('Enter')
    state(page, 3)
    page.wait_for_selector(board(3)+' .odc-bank a:focus')
    first = page.locator(board(3)+' .odc-bank a:focus').get_attribute('href')
    page.keyboard.press('Tab')
    focused = page.locator(board(3)+' .odc-bank a:focus')
    check(focused.count() and focused.get_attribute('href') != first, 'Tab did not advance through links')
    preview(page, 3, focused)
    page.keyboard.press('Escape')
    state(page, 0)
    check(trigger.evaluate('b=>document.activeElement===b'), 'Escape lost the opener')
    result['step'] = 'M shortcut'
    active = int(page.locator('#odc-busbar').get_attribute('data-bus'))
    page.keyboard.press('m')
    state(page, active)
    page.wait_for_selector(board(active)+' .odc-bank a:focus')
    page.keyboard.press('Escape')
    state(page, 0)


def mobile(page, result):
    for i in range(1, 6):
        result['step'] = f'tap {i}'
        page.locator(channel(i, True)).tap()
        state(page, i)
        frame(page, i, result)
        panel = page.locator(board(i))
        last = panel.locator('.odc-bank a').last
        last.scroll_into_view_if_needed()
        check(last.evaluate("""a=>{const b=a.getBoundingClientRect();
          return a.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}"""), 'Last link hidden')
        panel.locator('.odc-board-head button').tap()
        state(page, 0)


def film(page, result, path, reduced):
    result['step'] = 'film'
    sel = {'/':'.mx-film video', '/forum':'.odc-forum-film video',
           '/tech/hardware':'.odc-video video','/tools/bom-studio':'.odc-video video'}.get(path)
    if not sel:
        return
    video = page.locator(sel).first
    video.wait_for(state='attached')
    video.scroll_into_view_if_needed()
    if not reduced:
        poll(page,"""s=>{const v=document.querySelector(s);
          return v?.error||(!v.paused&&v.readyState>=2&&v.currentTime>0)}""", arg=sel, timeout=12000)
    info = video.evaluate("""v=>{const r=v.getBoundingClientRect();return {
      src:v.currentSrc||v.src,poster:v.poster,paused:v.paused,muted:v.muted,error:v.error?.code,
      w:Math.round(r.width),h:Math.round(r.height),overflow:Math.ceil(Math.max(0,-r.left,r.right-innerWidth))
    }}""")
    result['film'] = info
    check(not info.get('error') and info['paused']==reduced and info['muted'], 'Video playback policy or decode failed')
    check(info['w']>90 and info['h']>65 and info['overflow']<=1 and info['poster'], 'Film frame or poster missing')
    if path=='/' and not reduced:
        toggle = page.locator('.mx-tour .mx-play')
        toggle.click()
        poll(page,"document.querySelector('.mx-film video').paused")
        toggle.click()
        poll(page,"!document.querySelector('.mx-film video').paused")


def case(browser, args, path, width, height, reduced=False):
    touch = width <= 920
    result = dict(path=path, size=[width,height], reduced=reduced, live=args.live,
                  panels=[], dwell_ms=[], console=[], response_errors=[], blocked=[], step='load')
    page = browser.new_page(viewport=dict(width=width,height=height), has_touch=touch, is_mobile=touch,
                            reduced_motion='reduce' if reduced else 'no-preference', service_workers='block')
    page.set_default_timeout(8500)
    page.on('console', lambda m: result['console'].append(m.text[:180]) if m.type=='error' else None)
    page.on('pageerror', lambda e: result['console'].append(str(e)[:180]))
    page.on('response', lambda r: result['response_errors'].append([r.status,urlsplit(r.url).path]) if r.status>=400 else None)
    def route(r):
        u = urlsplit(r.request.url)
        if r.request.method not in ('GET','HEAD','OPTIONS'):
            result['blocked'].append([r.request.method,u.path])
            return r.fulfill(status=204)
        if u.hostname=='www.googletagmanager.com':
            return r.fulfill(body='',content_type='application/javascript')
        if not args.live and u.hostname=='odcmatrix.com' and u.path.startswith('/static/media/heroes/'):
            return r.fulfill(path=STATIC/'media/heroes'/Path(u.path).name)
        if not args.live and u.hostname=='odcmatrix.com' and u.path in LOCAL:
            return r.fulfill(path=LOCAL[u.path],content_type='text/css' if u.path.endswith('.css') else 'application/javascript')
        return r.continue_()
    page.route('**/*',route)
    try:
        page.goto(ORIGIN+path,wait_until='domcontentloaded',timeout=30000)
        page.locator('#odc-busbar').wait_for()
        poll(page,"n=>document.querySelectorAll('.odc-bank a svg').length>=n",len(DESTINATIONS),timeout=3800)
        result['icons'] = page.locator('.odc-bank a svg').count()
        result['links'] = page.locator('.odc-bank a').count()
        check(result['icons']==result['links']==len(DESTINATIONS), 'Expected one icon per registered destination')
        atlas = DESTINATIONS['/manufacturing.html']
        link = page.locator(board(2)+' .odc-bank a[href="/tech/vendors"] + a[href="/manufacturing.html"]')
        check(link.count()==1 and link.locator('span').text_content()==atlas.name, 'Check Foundry atlas link')
        for key,value in (('preview-mode',atlas.mode),('population',atlas.population),
                          ('public',atlas.summary),('engineer',atlas.detail)):
            check(link.get_attribute('data-'+key)==value, 'Atlas menu differs from registry for '+key)
        if path==atlas.path:
            check(link.get_attribute('aria-current')=='page','Atlas link should be current')
            check(not page.locator('script[src*="odc-heroes.js"]').count(), 'Atlas should open directly on the map')
        if touch:
            mobile(page,result)
        else:
            desktop(page,result,width,height,reduced)
        if not args.no_film:
            film(page,result,path,reduced)
        result['step']='complete'
    except Exception as ex:
        result['failure']=str(ex)[:420]
        if args.shots:
            target=Path.cwd()/('nav-'+(path.strip('/').replace('/','-') or 'home')+f'-{width}-'+('reduced' if reduced else 'standard')+'.png')
            page.screenshot(path=target,timeout=5000)
    finally:
        page.close()
    result['passed']=not any(result.get(k) for k in ('failure','console','response_errors'))
    print(json.dumps(result,ensure_ascii=True),flush=True)
    return result['passed']


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true',help='Use published site assets without local overrides')
    parser.add_argument('--path',action='append',choices=('/', *DESTINATIONS),help='Repeat to select routes')
    parser.add_argument('--no-film',action='store_true',help='Run the navigation checks only')
    parser.add_argument('--shots',action='store_true',help='Save local failure screenshots')
    parser.add_argument('--profile',choices=['desktop','mobile','reduced','laptop'],action='append')
    args=parser.parse_args()
    profiles={'desktop':(1440,900,False),'mobile':(390,844,False),'reduced':(1440,900,True),'laptop':(1280,712,False)}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        outcomes=[case(browser,args,path,*profiles[key]) for path in (args.path or ROUTES)
                  for key in (args.profile or ['desktop','mobile','reduced'])]
        browser.close()
    print(f'Passed {sum(outcomes)}/{len(outcomes)} cases.')
    raise SystemExit(0 if all(outcomes) else 1)
