"""Exercise a local Careers snapshot with real, read-only, same-origin resources."""
from pathlib import Path
from urllib.parse import urlsplit
import hashlib
import json
import re
import sys

from playwright.sync_api import sync_playwright, expect


ROOT = Path(__file__).resolve().parents[2]
ORIGIN = 'https://odcmatrix.com'
URL = ORIGIN + '/careers.html'
FILMS = ('/static/careers/technician.mp4', '/brand/films/aisle.mp4?v=af7ca945a0')
SIZES = {1440: 900, 768: 1024, 390: 844, 320: 740}
ASSETS = {
    '/static/careers/roles.js': 'application/javascript',
    '/static/careers/roles.css': 'text/css',
    '/static/svg/odc-career-role-diagrams.svg': 'image/svg+xml',
}


def frames(page, screen, play, path):
    screen.evaluate('el=>el.scrollIntoView({block:"center",behavior:"instant"})')
    page.wait_for_timeout(650)
    expect(play).to_be_visible()
    if screen.evaluate('el=>el.paused'):
        play.click()
    expect(play).to_have_attribute('aria-label', re.compile('Pause.*'))
    t = screen.evaluate('el=>el.currentTime')
    page.wait_for_timeout(270)
    assert screen.evaluate('el=>el.currentTime') != t and screen.evaluate('el=>el.muted')
    assert screen.evaluate('el=>el.currentSrc') == ORIGIN + path
    play.click()
    expect(play).to_have_attribute('aria-label', re.compile('Play.*'))
    assert screen.evaluate('el=>el.paused')
    play.click()
    expect(play).to_have_attribute('aria-label', re.compile('Pause.*'))
    play.click()


def metrics(page):
    return page.evaluate("""() => {
      const $$ = s=>[...document.querySelectorAll(s)];
      const shown = el=>el.getClientRects().length;
      const rect = el=>el.getBoundingClientRect();
      const buttons = $$('#odc-career-explorer :is(.role-filter,.role-jobs-link)').filter(shown);
      const cards = $$('.role-card').filter(shown);
      const collision = (a,b) => a.left < b.right-1 && a.right > b.left+1 && a.top < b.bottom-1 && a.bottom > b.top+1;
      const items = [...buttons,...cards].map(rect);
      // Compare visible glyphs to the next row. Font descenders can extend beyond
      // a heading's line box even when there is no clipping or overlap.
      const cardCollision = cards.some(card=>{
        const blocks=[...card.children].map(el=>{
          if(!el.matches('h3,p'))return rect(el);
          const rng=document.createRange();
          rng.selectNodeContents(el);return rng.getBoundingClientRect();
        });
        return blocks.some((a,i)=>blocks.slice(i+1).some(b=>collision(a,b)));
      });
      const overflow = $$('#odc-career-explorer :is(h3,p,.role-card,.role-filters,.role-jobs-link,button)').filter(shown)
          .filter(el=>el.scrollWidth>el.clientWidth+1 || (getComputedStyle(el).overflowY!=="visible" && el.scrollHeight>el.clientHeight+1));
      return {overflow:document.documentElement.scrollWidth-innerWidth,innerOverflow:overflow.map(x=>[x.tagName,x.className,x.clientWidth,x.scrollWidth,x.clientHeight,x.scrollHeight,getComputedStyle(x).overflow,getComputedStyle(x,":after").content]),
        collision:cardCollision || items.some((a,i)=>items.slice(i+1).some(b=>collision(a,b))),
        count:cards.length,columns:new Set(cards.map(el=>Math.round(rect(el).x))).size,
        targets:buttons.map(el=>Math.round(rect(el).height)),
        svgs:cards.map(el=>{const use=el.querySelector('use');return [use.getAttribute('href'),rect(use).width,rect(use).height]}),
        paths:$$('#odc-career-explorer .path').length, bls:$$('#odc-career-explorer a[href^="https://www.bls.gov/"]').map(a=>a.href)};
    }""")


def run(browser, review, width, mode):
    old, basic, light = mode == 'before', mode == 'nojs', mode == 'light'
    label = f'{mode}-{width}'
    doc = (review / ('before.html' if old else 'candidate.html')).read_bytes()
    ctx = browser.new_context(viewport={'width':width, 'height':SIZES[width]},
        is_mobile=width <= 390, has_touch=width <= 768, device_scale_factor=2 if width == 1440 and mode in ('before','after') else 1,
        java_script_enabled=not basic, reduced_motion='reduce' if light else 'no-preference', service_workers='block')
    result = dict(width=width, mode=mode, errors=[], bad=[], film_checks=[], sha256=hashlib.sha256(doc).hexdigest())
    if light:
        ctx.add_init_script("localStorage.setItem('odcTheme','light');localStorage.setItem('odcMotion','off')")

    def route(r):
        q=r.request
        path=urlsplit(q.url).path
        if not q.url.startswith(ORIGIN+'/') or q.method != 'GET':
            return r.fulfill(status=200,content_type='application/javascript',body='')
        if q.url==URL:
            return r.fulfill(status=200,content_type='text/html; charset=utf-8',body=doc,
                             headers=json.loads((review/'policy.json').read_bytes()))
        if path in ASSETS and not old:
            return r.fulfill(status=200,content_type=ASSETS[path],body=(ROOT/path[1:]).read_bytes())
        if path.startswith('/api/') and path!='/api/v1/intelligence/pulse':
            return r.fulfill(status=200,json={})
        r.continue_()

    ctx.route('**/*',route)
    p=ctx.new_page()
    p.set_default_timeout(9000)
    p.on('pageerror',lambda err:result['errors'].append(str(err)[:210]))
    p.on('console',lambda msg:result['errors'].append(msg.text[:210]) if msg.type=='error' else None)
    p.on('response',lambda r:result['bad'].append([r.status,r.url]) if r.status>=400 else None)
    try:
        p.goto(URL,wait_until='domcontentloaded',timeout=30000)
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(1150)
        p.screenshot(path=review/(label+'-hero.png'),caret='initial',scale='css')
        assert p.locator('#odc-busbar').count()==p.locator('footer.odc-premium-footer').count()==1
        assert p.locator('main video').count()==2
        assert p.locator('#careers-hero .careers-links a').evaluate_all('a=>a.map(el=>el.getAttribute("href"))')==['/jobs/','#career-roles']
        if mode in ('before','after'):
            for selector,button,path in zip(('#careers-hero video','.odc-film video'),('#careers-hero button','.odc-film .of-play'),FILMS):
                frames(p,p.locator(selector),p.locator(button),path)
                result['film_checks'].append(path)
        if light:
            assert p.evaluate('document.documentElement.dataset.theme==="light" && document.documentElement.dataset.motion==="off"')
            assert p.locator('main video').evaluate_all('videos=>videos.every(v=>v.paused)')
        if not basic:
            p.locator('.careers-links a[href="#career-roles"]').click()
            expect(p).to_have_url(URL+'#career-roles')
            p.mouse.move(1,1)
        else:
            p.locator('#career-roles').evaluate('el=>el.scrollIntoView({block:"start",behavior:"instant"})')
        p.wait_for_timeout(390)
        p.screenshot(path=review/(label+'-roles.png'),scale='css',caret='initial')
        p.screenshot(path=review/(label+'-full.png'),scale='css',full_page=True,caret='initial')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if not basic:
            result['buttonOverlaps'] = p.evaluate("""() => {
              const dot = document.querySelector('odc-dot')?.getBoundingClientRect();
              const controls = [...document.querySelectorAll('.role-filter,.role-jobs-link,.careers-links a')];
              return controls.filter(el=>{
                const r = el.getBoundingClientRect();
                return dot && dot.width && r.left < dot.right && r.right > dot.left &&
                  r.top < dot.bottom && r.bottom > dot.top;
              }).map(el=>el.textContent);
            }""")
            assert not result['buttonOverlaps']
            if not old:
                result['dot_clearance'] = p.evaluate("""() => {
                  const dot = document.querySelector('odc-dot')?.getBoundingClientRect();
                  const roles = document.querySelector('#odc-career-explorer').getBoundingClientRect();
                  return dot && dot.width ? dot.left - roles.right : null;
                }""")
                assert result['dot_clearance'] is not None and result['dot_clearance'] >= 4
        if old:
            assert p.locator('.dc-jobs article').count()==8
        else:
            result['layout']=layout=metrics(p)
            assert layout['count']==layout['paths']==8 and len(layout['bls'])==4
            assert layout['columns']==(3 if width==1440 else 2 if width==768 else 1)
            assert not layout['collision'] and not layout['innerOverflow']
            assert min(layout['targets'])>=44
            assert len(set(s[0] for s in layout['svgs']))==8 and min(s[1] for s in layout['svgs'])>70
            assert p.locator('#odc-career-explorer .role-jobs-link').get_attribute('href')=='/jobs/'
            if basic:
                expect(p.locator('.role-controls')).to_be_hidden()
            else:
                controls=p.locator('.role-filter')
                assert controls.count()==4 and len(layout['targets'])==5
                if mode=='after' and width==1440:
                    for i,art in enumerate(p.locator('.role-illustration').all(),1):
                        art.evaluate('el=>el.scrollIntoView({block:"center",behavior:"instant"})')
                        p.wait_for_timeout(255)
                        art.screenshot(path=review/f'diagram-{i}-2x.png',caret='initial')
                if light:
                    assert p.locator('.role-card').first.evaluate("el=>parseFloat(getComputedStyle(el).transitionDuration)===0")
                for i,n in [(1,3),(2,3),(3,2),(0,8)]:
                    b=controls.nth(i)
                    b.focus()
                    b.press('Enter')
                    expect(b).to_be_focused()
                    expect(b).to_have_attribute('aria-pressed','true')
                    expect(p.locator('.role-status')).to_have_text(f'{n} of 8 roles')
                    assert p.locator('.role-filter[aria-pressed=true]').count()==1
                    assert metrics(p)['count']==n
                controls.first.press('Tab')
                expect(controls.nth(1)).to_be_focused()
                assert controls.nth(1).evaluate("el=>parseFloat(getComputedStyle(el).outlineWidth)>=2")
                controls.nth(1).press('Space')
                assert metrics(p)['count']==3
                controls.first.press('Space')
                assert metrics(p)['count']==8
                if width<=768:
                    controls.nth(3).tap()
                    assert metrics(p)['count']==2
                    controls.first.tap()
                    assert metrics(p)['count']==8
        assert not result['errors'] and not result['bad'], (result['errors'],result['bad'])
        result['ok']=True
    except Exception:
        import traceback
        result['failure']=traceback.format_exc()[-850:]
        p.screenshot(path=review/(label+'-failed.png'),caret='initial',scale='css')
    finally:
        (review/(label+'.json')).write_text(json.dumps(result,indent=2),encoding='utf8')
        print(label, result.get('ok',False),result.get('failure','')[-420:],result['errors'][:2],result['bad'][:2],flush=True)
        ctx.close()
    return result.get('ok',False)


if __name__=='__main__':
    review=Path(sys.argv[1]).resolve()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-background-networking'])
        results=[run(browser,review,int(w),name) for name,w in (x.split(':') for x in sys.argv[2:])]
        browser.close()
    sys.exit(0 if all(results) else 1)
