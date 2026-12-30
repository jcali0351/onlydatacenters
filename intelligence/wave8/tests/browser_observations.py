"""Test private observations pages. Never send a real project or any visitor data."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

BASE='http://127.0.0.1:18809'
proof=Path('proof')
proof.mkdir(exist_ok=True)

def drive(browser,width):
    p=browser.new_page(viewport=dict(width=width,height=900 if width>450 else 844),
        reduced_motion='reduce' if width==390 else 'no-preference')
    p.set_default_timeout(8000)
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:460]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:450]))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    el=lambda id:p.locator('#'+id)
    def check():
        assert not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth')<=width,p.evaluate('document.documentElement.scrollWidth')
    def shot(name):
        p.wait_for_timeout(900)
        check()
        p.screenshot(path=proof/(name+'-'+str(width)+'.png'),full_page=True)
    def ready():
        expect(el('info')).to_have_text('')
        p.wait_for_timeout(250)
        check()
    try:
        p.goto(BASE+'/orbital/sentinel')
        expect(el('radar-result')).to_contain_text('Linear intensity')
        seen=set()
        for k in ['virginia','ohio','texas']:
            if k!='virginia':el('region').select_option(k)
            for side in ['earlier','later']:
                src=el(side).get_attribute('src')
                assert src not in seen
                seen.add(src)
                assert el(side).evaluate('async el=>{await el.decode();return el.naturalWidth>=32 && el.naturalHeight>=32}')
            a=el('passes-list').locator('a')
            assert a.count()>=2 and el('left').text_content()<el('right').text_content()
            assert all(a.nth(i).get_attribute('href').startswith('https://stac.dataspace.copernicus.eu/v1/collections/sentinel-1-grd/items/S1') for i in range(a.count()))
            if k=='virginia':
                shot('sentinel')
                el('palette-switch').click()
                expect(el('palette-switch')).to_have_attribute('aria-pressed','false')
                el('palette-switch').click()
            box=el('compare-images').bounding_box()
            p.mouse.click(box['x']+box['width']*.68,box['y']+box['height']*.3)
            expect(el('split')).to_have_value(re.compile('6[78]'))
            el('split').press('End')
            assert el('compare-images').evaluate("n=>n.style.getPropertyValue('--edge')")=='100%'
            el('split').press('Home')
            expect(el('splitVal')).to_have_text('0%')
        el('lens').click()
        el('theme').click()
        el('passes').fill('4')
        el('vv_db').fill('-8')
        expect(el('radar-result')).to_contain_text('persistent radar increase')
        el('vv_db').fill('121')
        expect(el('info')).to_contain_text('Check')
        el('vv_db').fill('-10')
        ready()
        el('theme').click()
        el('lens').click()
        p.goto(BASE+'/forensics/correlate')
        expect(p.locator('#effects .effect')).to_have_count(4)
        expect(p.locator('#net .node')).to_have_count(12)
        shot('evidence')
        assert el('net').evaluate('n=>n.scrollWidth<=n.clientWidth')
        p.locator('#net [data-jump="11"]').press('Enter')
        expect(el('state11')).to_be_focused()
        if width==390:
            el('back').click()
            expect(el('score')).to_be_focused()
        el('clear').click()
        expect(el('effects')).to_contain_text('No signals selected')
        expect(el('score')).to_contain_text('15.00%')
        assert el('age0').is_disabled()
        p.locator('#net [data-jump="0"]').click()
        expect(el('state0')).to_be_focused()
        el('state0').select_option('yes')
        expect(p.locator('#effects .effect')).to_have_count(1)
        def probability():return float(p.locator('#score .wb-number').nth(1).get_attribute('data-end'))
        fresh=probability()
        el('age0').fill('730')
        ready()
        assert fresh>probability()>15
        el('state0').select_option('no')
        ready()
        assert probability()<15 and el('age0').is_disabled()
        el('example').click()
        expect(p.locator('#effects .effect')).to_have_count(4)
        el('theme').click()
        el('lens').click()
        assert p.evaluate('document.documentElement.dataset.lens')=='engineer'
        assert p.evaluate('document.documentElement.dataset.theme')=='light'
        ready()
        print(width,'radar & evidence OK',flush=True)
    finally:
        if errors:print(errors,flush=True)
        p.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'),headless=True)
    for w in (1440,390):drive(b,w)
    api=b.new_context().request
    url=BASE+'/api/v1/twin/study/evidence'
    for kwargs,status in [({'data':dict(signals=[None]*12,claim=.5,prior=.15)},200),
        ({'data':dict(site=5)},422),({'data':dict(extra='a'*4097)},413),({'data':'text'},415)]:
        r=api.post(url,**kwargs)
        assert r.status==status,r.status
    assert api.get(BASE+'/wave8/scenes/'+'0'*64+'.png').status==404
    b.close()
