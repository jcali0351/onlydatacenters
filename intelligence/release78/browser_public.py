"""Check the allowlisted release behind the private tunnel or on the actual public host."""
from pathlib import Path
from urllib.parse import urlsplit
import sys, json, os
from playwright.sync_api import sync_playwright

public='https://odcmatrix.com'
stage=os.getenv('ODC_TEST_ORIGIN','').rstrip('/')
host=public if '--live' in sys.argv else stage or 'http://127.0.0.1:18810'
out=Path('hyperion-public' if host==public else 'hyperion-local')
out.mkdir(exist_ok=True)
routes=json.loads(Path(__file__).with_name('public-routes.json').read_text())
paths=routes['pages']+['/tech/hardware/ubiquiti-usp-pdu-pro','/tech/vendors/cisco']
if '--spotter' in sys.argv:paths=['/spotter']
elif host==public or stage:paths+=['/tools.html','/forum','/jobs/','/intel/globe']
checks={
 '/twin':'#rows button','/tech/hardware':'#rows8 article','/tech/vendors':'#workshop a',
 '/tech/hardware/ubiquiti-usp-pdu-pro':'.offers8 tbody tr','/tools/bom-studio':'#workshop h1',
 '/forensics/correlate':'#net [data-jump]','/orbital/sentinel':'#region','/live/nerve':'#kp svg',
 '/forum':'#radar','/intel/globe':'canvas','/tools/fiscal-ledger':'#inputs input',
 '/tools/permit-physics':'#inputs input','/legal/global-compliance':'#inputs input',
 '/legal/covenants':'#inputs select'
}
failed=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge',headless=True)
    for width,height in [(1440,900),(1280,712),(390,844)]:
        ctx=b.new_context(viewport=dict(width=width,height=height),reduced_motion='reduce')
        if host!=public and not stage:
            # Preserve existing shared public resources. They live outside this release.
            def existing(route):
                path=urlsplit(route.request.url).path
                if path.startswith(('/wave3/','/wave4/','/fonts/','/brand/','/favicon')) or path in ('/api/v1/intelligence/globe/points','/api/v1/intelligence/hardware','/api/v1/intelligence/catalog'):
                    route.fulfill(response=route.fetch(url=public+path,timeout=18000))
                else:route.continue_()
            ctx.route('**/*',existing)
        for target in paths:
            page=ctx.new_page()
            page.set_default_timeout(10000)
            bad=[]
            page.on('console',lambda m:bad.append(m.text[:125]) if m.type=='error' else None)
            page.on('pageerror',lambda e:bad.append(str(e)[:150]))
            page.on('response',lambda r:bad.append((r.status,urlsplit(r.url).path)) if r.status>=400 else None)
            try:
                resp=page.goto(host+target,wait_until='domcontentloaded',timeout=30000)
                assert resp.status==200,resp.status
                if target=='/tech/teardown':
                    page.locator('#layer6').wait_for()
                    for position in (0,72,100):
                        page.locator('#explode').fill(str(position))
                        page.locator('#machine').scroll_into_view_if_needed()
                        size,clipped=page.locator('#machine').evaluate("""svg=>{
                            const a=svg.getBoundingClientRect()
                            return [a.height,[...svg.querySelectorAll('.wb-layer')].filter(el=>{
                                const b=el.getBoundingClientRect()
                                return b.x<a.x||b.y<a.y||b.bottom>a.bottom||b.right>a.right
                            }).map(el=>el.id)]
                        }""")
                        assert size<=height*.7+1 and not clipped,(position,size,clipped)
                if target=='/spotter':
                    page.locator('#plate').evaluate('img=>img.decode()')
                    rect=page.locator('#plate').bounding_box()
                    assert rect['height']>150 and abs(rect['width']/rect['height']-1.6)<.035,rect
                if target in checks:page.locator(checks[target]).first.wait_for(state='attached')
                if target.startswith('/sim/'):page.locator('#plot svg').first.wait_for()
                page.evaluate('document.fonts.ready')
                page.wait_for_timeout(700)
                if target=='/live/nerve':assert page.locator('#connection').inner_text().lower().startswith('listening')
                if target=='/twin':assert page.locator('#total').inner_text().strip()=='3,647'
                if target=='/forensics/correlate':
                    assert '%' not in page.locator('#score').inner_text()
                    assert page.locator('#score [data-end]').evaluate_all('els=>els.map(e=>+e.dataset.end)')[:2]==[4,3]
                if target=='/tools.html':assert page.locator('a[href="/twin"]').count()
                if target.startswith('/sim/') or target.startswith('/legal/') or target in routes['pages']:
                    assert not page.locator('a[href^="/sim/grid-cascade"], a[href^="/legal/tariffs"],a[href^="/legal/dockets"],a[href^="/jobs/radar"]').count()
                    assert page.locator('h1').count()>=1
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    page.locator('img').evaluate_all("""imgs=>Promise.all(imgs.filter(img=>img.getBoundingClientRect().height && img.getBoundingClientRect().top<innerHeight).map(img=>img.decode()))""")
                if width==1440 and target in routes['pages']:
                    for size in ('A4','Letter'):
                        assert len(page.pdf(format=size))>5500
                if target in ['/twin','/live/nerve','/tech/hardware','/tools/bom-studio','/forensics/correlate','/tools.html','/legal/covenants','/tools/fiscal-ledger']:
                    page.screenshot(path=out/(target.strip('/').replace('/','-')+'-'+str(width)+'.png'))
            except Exception as e:bad.append(repr(e)[:160])
            finally:page.close()
            if bad:
                failed.append((width,target,bad[:4]))
                print(failed[-1],flush=True)
        print(width,len(paths),'routes checked',len(failed),'issues so far',flush=True)
        ctx.close()
    b.close()
if failed:raise AssertionError(len(failed))
