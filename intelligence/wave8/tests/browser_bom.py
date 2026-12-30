"""Headless validation of the catalog, handoffs, documents and print layouts."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,sys,os

BASE='https://odcmatrix.com' if '--live' in sys.argv else os.getenv('ODC_TEST_ORIGIN','http://127.0.0.1:18809').rstrip('/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h in ((1280,712),(390,844),(1440,900)):
        p=browser.new_page(viewport=dict(width=w,height=h))
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.saved=v,readText:async()=>window.saved}})")
        p.set_default_timeout(13000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:240]))
        p.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
        p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        def check(tag):
            p.locator('#workshop').wait_for()
            p.wait_for_timeout(500)
            assert not errors,(tag,errors)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(tag,w)
            p.locator('img').evaluate_all('imgs=>Promise.all(imgs.map(img=>img.decode()))')
            p.screenshot(path=f'hw-{tag}-{w}.png')
        def fetch_file(selector):
            with p.expect_download() as dl:p.locator(selector).click()
            return Path(dl.value.path()).read_text(encoding='utf8')
        p.goto(BASE+'/tech/hardware/ubiquiti-usp-pdu-pro')
        check('offers')
        expect(p.locator('.offers8 tbody tr')).to_have_count(1)
        for value in ['OEM direct','$279','per unit','Unconfirmed']:
            expect(p.locator('.offers8')).to_contain_text(value)
        p.goto(BASE+'/tech/hardware')
        assert not errors,errors
        expect(p.locator('#rows8 article')).to_have_count(24)
        check('list')
        p.locator('#layout8').click()
        expect(p.locator('#rows8')).to_have_class('table8')
        check('table')
        p.locator('#lookup8').fill('USP-PDU-Pro')
        expect(p.locator('#rows8 article')).to_have_count(1)
        expect(p.locator('#rows8')).to_contain_text('OEM direct')
        p.locator('[data-add]').click()
        p.locator('[data-pin]').click()
        p.locator('#lookup8').fill('XDU 1350')
        expect(p.locator('[data-add=vertiv-xdu-1350]')).to_be_visible()
        p.locator('[data-add]').click()
        p.locator('[data-pin]').click()
        p.locator('.product8').click()
        check('detail')
        assert fetch_file('#dxf8').count('LINE')==12
        assert '900×2069' in fetch_file('#svg8')
        assert json.loads(fetch_file('#json8'))['sku']['weight_kg']==650
        p.locator('#duel8').click()
        expect(p.locator('#workshop article')).to_have_count(2)
        check('compare')
        p.locator('#basket8').click()
        expect(p.locator('#result8')).to_contain_text('Partial subtotal')
        p.locator('[data-qty=ubiquiti-usp-pdu-pro]').fill('2')
        p.locator('#length8').focus()
        expect(p.locator('.cost8')).to_have_text('$558.00')
        check('bom')
        assert '558' in fetch_file('#csv8')
        report=json.loads(fetch_file('#rfp8'))
        assert report['low_cents']==55800 and not report['complete_price']
        p.locator('#share8').click()
        expect(p.locator('#copied8')).to_have_text('Link copied')
        link=p.evaluate('navigator.clipboard.readText()')
        assert link.startswith(BASE+'/tools/bom-studio?bom=')
        p.evaluate('localStorage.clear()')
        p.goto(link)
        expect(p.locator('.cost8')).to_have_text('$558.00')
        for fmt in ('A4','Letter'):assert len(p.pdf(format=fmt))>6000
        p.goto(BASE+'/tech/hardware/cisco-n9k-c93180yc-ex')
        check('photo')
        p.locator('#lens8').hover()
        p.locator('#lens8.zoom8').wait_for()
        p.locator('[data-port="1"]').click()
        expect(p.locator('#port8')).to_contain_text('40 / 100')
        p.goto(BASE+'/tech/vendors')
        p.locator('#supplier8').fill('vertiv')
        p.locator('.list8 a').click()
        check('vendor')
        p.goto(BASE+'/tools/rack-lab?hw=gb200')
        p.get_by_text('Send preset to BOM',exact=True).click()
        expect(p.locator('[data-qty=gb200]')).to_be_visible()
        assert not errors,errors
        print(w,'list, table, search, file contents, partial totals, pins, sharing, loupe, ports, vendor, rack and print passed',flush=True)
        p.close()
    browser.close()
