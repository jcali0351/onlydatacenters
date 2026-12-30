"""Offline browser checks. Use a disposable public schema and intercept every request."""
from contextlib import closing
from pathlib import Path
import json
import os
import sys
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from wave11.test_wave11_seed import live_catalog
from wave11.load_foundry import load_reviewed
from wave8.routers.foundry import dataset
from wave8.services.hardware_compat import evaluate, report_text, search

BASE = 'https://foundry.invalid'


def sweep(browser, db, width, height):
    p=browser.new_page(viewport={'width':width,'height':height},service_workers='block')
    errors=[]
    requests=[]
    p.set_default_timeout(5000)
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    inventory=json.dumps(dataset(db),ensure_ascii=False).replace('<','\\u003c')
    assets={
        '/wave3/inter.woff2':ROOT/'wave3/wave3/inter.woff2',
        '/shell.css':ROOT/'wave3/wave3/style.css',
        '/workshop.css':ROOT/'wave8/static/workshop.css',
        '/workshop.js':ROOT/'wave8/static/workshop.js',
        '/dock.js':ROOT.parent/'static/js/odc-workbench.js'
    }
    def respond(route):
        req=route.request
        url=urlsplit(req.url)
        path=url.path
        requests.append(path)
        if url.netloc!='foundry.invalid':
            return route.fulfill(status=403)
        if path in assets:
            return route.fulfill(path=assets[path])
        if path=='/api/v1/foundry/search':
            args=parse_qs(url.query)
            return route.fulfill(json=search(db,args.get('q',[''])[0],args.get('category',[''])[0],
                                             limit=24,offset=int(args['offset'][0])))
        if path=='/api/v1/foundry/check':
            return route.fulfill(content_type='application/json',body=report_text(evaluate(db,**req.post_data_json)))
        if req.resource_type!='document':
            return route.fulfill(status=404)
        body='''<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/shell.css">
          <link rel="stylesheet" href="/workshop.css"><main><div class="intro"><p></p></div></main>
          <div id="odc-dock"></div><div class="odc-status"></div><script src="/dock.js"></script>'''
        if path!='/verify':
            body+='<script type="application/json" id="inventory">'+inventory+'</script><script src="/workshop.js"></script>'
        return route.fulfill(content_type='text/html; charset=utf-8',body=body)
    p.route('**/*',respond)
    def check():
        p.evaluate('document.fonts.ready')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(p.url,width)
        assert p.locator('.tools8 button').evaluate_all('nodes=>nodes.every(b=>b.scrollWidth<=b.clientWidth+1)'),p.url
        assert not errors,errors

    p.goto(BASE+'/tech/vendors')
    p.locator('#type8').select_option('PUBLIC_CONTRACT')
    expect(p.locator('.list8 a')).to_have_count(5)
    expect(p.locator('a[href="/tech/vendors/ingram-technologies"]')).to_be_visible()
    p.locator('a[href="/tech/vendors/gsa-advantage"]').click()
    expect(p.locator('#workshop')).to_contain_text('No individual equipment')
    check()
    p.goto(BASE+'/tech/hardware?category=transformer_substation')
    expect(p.locator('#bidBars11 i')).to_have_count(12)
    expect(p.locator('#bidRange11')).to_contain_text('$25,714.00 – $87,600.00 per MVA')
    p.locator('#bidBasis11').select_option('unit')
    expect(p.locator('#bidRange11')).to_contain_text('$64,285.00 – $219,000.00 per transformer')
    p.locator('#bidStudy11 summary').click()
    check()
    p.locator('#category8').select_option('network_optics')
    expect(p.locator('#bidStudy11')).to_be_hidden()
    p.goto(BASE+'/tech/hardware/schneider-electric-ar3100b2')
    expect(p.locator('.offers8')).to_contain_text('Verified APC reseller')
    expect(p.locator('.offers8')).to_contain_text('Item Backordered')
    check()
    p.goto(BASE+'/tech/hardware/arista-qdd-400g-zr-ee')
    for label in ('Texas DIR-CPO-6121','Eligible buyers only','$40,295.97','excluded from subtotal'):
        expect(p.locator('.offers8')).to_contain_text(label)
    expect(p.locator('.offers8')).to_contain_text('$33,996.60')
    check()
    p.goto(BASE+'/tools/bom-studio?bom=arista-qdd-400g-zr-ee:1,schneider-electric-gvsups50kgs:1')
    expect(p.locator('.cost8')).to_have_text('Awaiting quotes')
    for key,price in (('dir-6121','$40,295.97'),('ny-ogs-21040','$33,996.60'),('apc-list','$43,775.00')):
        p.locator('#basis8').select_option(key)
        expect(p.locator('.cost8')).to_have_text(price)
        expect(p.locator('#result8')).to_contain_text('Partial subtotal')
        expect(p.locator('#result8')).to_contain_text('Confirm eligibility')
        with p.expect_download() as download:
            p.locator('#rfp8').click()
        packet=json.loads(Path(download.value.path()).read_bytes())
        assert packet['price_scenario']==key and not packet['complete_price']
        row=next(line for line in packet['lines'] if line['offer'])
        assert row['offer']['scenario_only'] and row['offer']['contract_ref']
        with p.expect_download() as csv:
            p.locator('#csv8').click()
        assert row['offer']['contract_ref'] in Path(csv.value.path()).read_text(encoding='utf-8')
        check()
    check()
    p.goto(BASE+'/tech/vendors')
    p.locator('#line8').select_option('power_800v_ups')
    expect(p.locator('a[href="/tech/vendors/vertiv"]')).to_be_visible()
    p.goto(BASE+'/tech/hardware?q=CHx2000')
    expect(p.locator('[data-add=coolit-chx2000]')).to_be_visible()
    check()
    p.evaluate("""localStorage.setItem('odc.pins',JSON.stringify([
        'bloom-energy-server-6-5','munters-oasis-400','caterpillar-3516e-3000ekw','vertiv-xdu-1350']))""")
    p.goto(BASE+'/tech/hardware/compare')
    expect(p.locator('.elevation11 rect')).to_have_count(4)
    assert p.locator('.elevation11').evaluate_all("""nodes=>new Set(nodes.map(s=>s.getAttribute('viewBox'))).size===1 &&
        nodes.every(s=>{const b=s.querySelector('rect').getBBox(),v=s.viewBox.baseVal;
          return b.x>=0&&b.y>=0&&b.x+b.width<v.width&&b.y+b.height<v.height})""")
    expect(p.locator('#plot11')).to_contain_text('Frontier')
    p.locator('#x11').select_option('cost')
    expect(p.locator('#plot11')).to_contain_text('0 of 4')
    p.locator('#x11').select_option('depth')
    check()
    p.goto(BASE+'/tools/bom-studio?bom=ubiquiti-usp-pdu-pro:1,vertiv-xdu-1350:1,rack:2')
    expect(p.locator('.cost8')).to_have_text('$279.00')
    expect(p.locator('#result8')).to_contain_text('Partial subtotal')
    expect(p.locator('.lead11:not(.shares11)')).to_contain_text('8 wk')
    expect(p.locator('.coverage11')).to_contain_text('1 of 3 lines priced')
    expect(p.locator('.shares11')).to_contain_text('1 unpriced')
    expect(p.locator('.shares11 i')).to_have_count(1)
    assert [x.get_attribute('href') for x in p.locator('[data-study11]').all()]==[
        '/tools/fiscal-ledger#it_mw=0.4','/tools/permit-physics#it_mw=0.4','/sim/800v-sst?kw=200']
    with p.expect_download() as download:
        p.locator('#rfp8').click()
    raw=Path(download.value.path()).read_bytes()
    expected=json.loads(raw)['sha256']
    check()
    p.emulate_media(media='print')
    assert len(p.pdf(format='A4'))>6000
    p.emulate_media(media='screen')
    p.locator('.stamp11').click()
    expect(p.locator('#odc-bom-check code')).to_have_text(expected)
    check()
    sent=len(requests)
    for content,status in [(raw,'Match.'),(raw.replace(b'27900',b'27901'),'No match.')]:
        p.locator('#odc-bom-check input').set_input_files(
            dict(name='equipment.json',mimeType='application/json',buffer=content))
        expect(p.locator('#odc-bom-check [role=status]')).to_contain_text(status)
    assert sent==len(requests)
    check()
    p.close()
    print(width,height,'directory, FTS, comparison, Gantt, subtotal, handoffs, print, local file integrity passed')


if __name__=='__main__':
    with closing(live_catalog()) as db, sync_playwright() as pw:
        load_reviewed(db)
        # A duration solely for this test of the schedule bar.
        db.execute("UPDATE hardware_vendor_listings SET est_lead_time_weeks=8 WHERE sku_id='ubiquiti-usp-pdu-pro'")
        browser=pw.chromium.launch(channel=os.environ.get('ODC_BROWSER_CHANNEL','msedge'))
        for size in ((1440,900),(1280,712),(390,844)):
            sweep(browser,db,*size)
        browser.close()
