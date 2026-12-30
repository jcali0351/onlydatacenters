"""Read-only Rack Studio UI verification via Edge. No account, post or remote mutations.
Run with the Playwright Python interpreter, add 'live' to verify odcmatrix.com.
"""
import csv
import io
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

if sys.argv[1:] not in ([],['live']):
    raise SystemExit('Usage: e2e.py [live]')
LIVE = len(sys.argv)>1
BASE = ('https://odcmatrix.com' if LIVE else 'http://127.0.0.1:18919')+'/studio/rack.html'
HOST = urlsplit(BASE).netloc
PROJECT_KEY = 'odc.rack-studio.v1'
PULSE = '/api/v1/intelligence/pulse'
errors=[]
allowed=[]
blocked=[]

def session(browser,mobile):
    c=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1440,'height':900},
                          has_touch=mobile,is_mobile=mobile,locale='en-US',service_workers='block',
                          reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
    def guard(route):
        r=route.request
        if r.method in ('GET','HEAD'):
            return route.continue_()
        blocked.append((r.method,urlsplit(r.url).netloc,urlsplit(r.url).path))
        if urlsplit(r.url).netloc==HOST:
            errors.append('Unexpected app write attempt '+r.method+' '+urlsplit(r.url).path)
        return route.abort()
    c.route('**/*',guard)
    def response(r):
        if r.status<400:return
        loc=urlsplit(r.url)
        record=(r.status,loc.netloc,loc.path)
        if not LIVE and r.status==404 and loc.netloc==HOST and loc.path==PULSE:
            allowed.append(record)
        else:errors.append(record)
    c.on('response',response)
    p=c.new_page()
    p.set_default_timeout(9000)
    p.on('pageerror',lambda exc:errors.append(('page',str(exc.stack or exc)[:500])))
    def console(m):
        if m.type!='error':return
        uri=urlsplit(m.location.get('url',''))
        if not LIVE and uri.path==PULSE and '404' in m.text:return
        if uri.netloc!=HOST and any(k[1]==uri.netloc for k in blocked):return
        errors.append(('console',uri.path,m.text[:220]))
    p.on('console',console)
    return p

def devices(p,mobile):
    def log(*parts):print('mobile' if mobile else 'desktop',*parts,flush=True)
    def click(selector):
        el=p.locator(selector)
        el.scroll_into_view_if_needed()
        el.evaluate("el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
        if mobile:el.tap()
        else:el.click()
    def action(key):click('#rs [data-act="'+key+'"]')
    def tab(key):
        click('#rs [data-tab="'+key+'"]')
        expect(p.locator('#rs-'+key)).to_be_visible()
        fits(key)
    def close():
        action('close')
        expect(p.locator('#rs-dialog')).to_be_hidden()
    def project():click('#rs .rs-actions [data-act=project]')
    def store():return p.evaluate('key=>localStorage.getItem(key)',PROJECT_KEY)
    def saved():return json.loads(store())
    def fits(label):
        sizes=p.evaluate('''()=> {
          const r=document.documentElement,box=document.querySelector('#rs-dialog[open]');
          return [r.scrollWidth-r.clientWidth,box?(box.scrollWidth-box.clientWidth):0]
        }''')
        assert max(sizes)<=1,(label,sizes)
    def visit(url=BASE):
        if p.url!='about:blank':p.goto('about:blank')
        r=p.goto(url,wait_until='domcontentloaded',timeout=30000)
        assert r.status==200,(urlsplit(url).path,r.status)
        expect(p.locator('#rs-parts [data-pick]')).to_have_count(9)
        p.evaluate('document.fonts.ready')
        fits('startup')
    def download(k):
        with p.expect_download() as down:action(k)
        return Path(down.value.path()).read_bytes()
    def select(what,value):
        p.locator(what).select_option(value)
    def exact(selector,value):expect(p.locator(selector)).to_have_text(value)
    return log,click,action,tab,close,project,store,saved,fits,visit,download,select,exact

def exercise(browser,mobile):
    p=session(browser,mobile)
    log,click,action,tab,close,project,store,saved,fits,visit,download,select,exact=devices(p,mobile)
    try:
        visit()
        initial=saved()
        assert initial['units']==42 and len(initial['items'])>=8
        expect(p.locator('#rs-rail [data-u]')).to_have_count(42)
        p.wait_for_function('''()=>document.querySelector('#rs-canvas').width>300||
            document.querySelector('#rs-plan').hidden===false''',timeout=18000)
        assert p.locator('#rs-canvas').is_visible(),p.locator('#rs-tip').text_content()
        for name in ('front','rear','angle'):
            click('#rs [data-view="'+name+'"]')
            expect(p.locator('[data-view="'+name+'"]')).to_have_attribute('aria-pressed','true')
        log('3D initialized, front / rear / angle available')

        action('xray')
        expect(p.locator('#rs .xr-tag')).to_have_count(4)
        fits('exploded view')
        for n in range(4):
            button='.xr-tag[data-part="'+str(n)+'"]'
            click(button)
            expect(p.locator(button)).to_have_attribute('aria-pressed','true')
            expect(p.locator('.xr-level.xr-on')).to_have_attribute('data-part',str(n))
            assert len(p.locator('.xr-description p').inner_text())>50
        slider=p.locator('.xr-controls input')
        slider.press('Home')
        exact('.xr-controls output','0%')
        click('.xr-reset')
        exact('.xr-controls output','100%')
        click('.xr-next')
        expect(p.locator('.xr-level.xr-on')).to_have_attribute('data-part','1')
        close()
        log('X-ray 4/4 layers, slider, reset and step verified')

        click('#rs [data-pick=server]')
        expect(p.locator('#rs-plan')).to_be_visible()
        click('#rs-plan [data-u="30"]')
        assert saved()==initial,'overlap moved or replaced an existing accelerator'
        expect(p.locator('#rs-tip')).to_contain_text('consecutive')
        click('#rs-plan [data-u="3"]')
        placed=saved()
        assert len(placed['items'])==len(initial['items'])+1
        assert any(i['u']==3 and i['type']=='server' for i in placed['items'])
        action('undo')
        assert saved()==initial
        action('redo')
        assert saved()==placed
        click('#rs-plan [data-u="3"]')
        action('xray')
        expect(p.locator('.xr-name')).to_contain_text('host server')
        close()
        log('U30 collision rejected, U3–4 installed, undo/redo preserved inventory')

        tab('power')
        exact('#rs-power .rp-badge','Grid supply')
        click('#rs-power [data-command=feedA]')
        click('#rs-power [data-command=feedB]')
        exact('#rs-power [data-metric=served]','0 kW')
        click('#rs-power [data-command=restore]')
        assert p.locator('#rs-power [data-metric=served]').inner_text()!='0 kW'
        click('#rs-power [data-command=outage]')
        exact('#rs-power .rp-badge','On battery')
        click('#rs-power [data-command=event]')
        exact('#rs-power .rp-badge','On generator')
        click('#rs-power [data-command=restore]')
        exact('#rs-power .rp-badge','Grid supply')
        log('power branches isolated, battery bridge, generator transfer and return verified')

        tab('thermal')
        select('#rt-fault','utility')
        expect(p.locator('#rt-time')).to_contain_text('battery')
        p.locator('#rt-scrub').press('End')
        expect(p.locator('#rt-time')).to_contain_text('generator')
        select('#rt-fault','transfer')
        expect(p.locator('#rt-title')).to_have_text('Generator fails to start')
        expect(p.locator('#rt-time')).to_contain_text('battery')
        p.locator('#rt-scrub').press('End')
        expect(p.locator('#rt-time')).to_contain_text('10:00')
        exact('#rt-kw','0 kW')
        report=p.locator('#rt-verdict').inner_text()
        assert '10:00' in report and re.search(r'[\d.]+ kWh of demand goes unserved over [1-9]\d* seconds',report),report
        assert not any(ch in report for ch in ('Â','â','�')),report
        with p.expect_download() as csv_file:click('#rt-export')
        thermal_csv=list(csv.reader(io.StringIO(Path(csv_file.value.path()).read_text(encoding='utf-8-sig'))))
        assert len(thermal_csv)==602,(len(thermal_csv),thermal_csv[:2])
        assert [int(r[0]) for r in thermal_csv[1:]]==list(range(601))
        assert thermal_csv[1][1]=='battery' and thermal_csv[-1][1]=='none'
        assert float(thermal_csv[1][2])>0 and float(thermal_csv[-1][2])==0
        off_seconds=sum(float(r[2])==0 for r in thermal_csv[1:-1])
        assert f'over {off_seconds} seconds' in report,report
        shortfall=off_seconds*float(thermal_csv[1][2])/3600
        assert abs(float(re.search(r'([\d.]+) kWh',report).group(1))-shortfall)<=.006
        log('transfer fault and 601 samples verified',report.replace('\n',' '))
        click('#rt-return')
        expect(p.locator('#rs-meta')).to_contain_text('600')
        expect(p.locator('#rs [data-mode=heat]')).to_have_attribute('aria-pressed','true')
        tab('thermal')
        assert p.locator('#rt-fault').input_value()=='transfer'
        action('share')
        link=p.locator('#rs-link').input_value()
        assert link.startswith(BASE+'#rack=') and link.endswith('&tab=thermal')
        expect(p.locator('#rs-body a[href="/forum/grid-silicon"]')).to_have_count(1)
        close()
        project()
        raw=download('json')
        exported=json.loads(raw.decode())
        assert exported==saved() and exported['fault']=='transfer'
        csv_rows=list(csv.reader(io.StringIO(download('csv').decode('utf-8-sig'))))
        assert len(csv_rows)==1+len(exported['items']) and any(r[:2]==['CPU server','3'] for r in csv_rows)
        close()
        log('JSON, CSV, forum link and share URL verified')
        receiver=session(browser,mobile)
        try:
            _,click2,act2,tab2,close2,project2,store2,saved2,fits2,visit2,down2,_,_=devices(receiver,mobile)
            visit2()
            project2()
            click2('#rs [data-preset=edge]')
            expect(receiver.locator('#rs-dialog')).to_be_hidden()
            prior=store2()
            assert saved2()['name']=='Edge site'
            visit2(link)
            expect(receiver.locator('#rs-thermal')).to_be_visible()
            assert receiver.locator('#rt-fault').input_value()=='transfer'
            assert store2()==prior
            expect(receiver.locator('#rs-save')).to_contain_text('Shared copy')
            assert receiver.locator('#rt-verdict').inner_text()==report
            tab2('build')
            expect(receiver.locator('#rs-rail [data-u="3"]')).to_have_attribute('title',re.compile('CPU server'))
            act2('delete')
            assert store2()==prior
            visit2()
            expect(receiver.locator('#rs-name')).to_contain_text('Edge site')
            assert saved2()==json.loads(prior),(saved2(),json.loads(prior))
            project2()
            with receiver.expect_file_chooser() as fc:act2('file')
            fc.value.set_files({'name':'rack.json','mimeType':'application/json','buffer':raw})
            expect(receiver.locator('#rs-dialog')).to_be_hidden()
            imported=saved2()
            project2()
            before=store2()
            with receiver.expect_file_chooser() as fc:act2('file')
            fc.value.set_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"v":-1}'})
            expect(receiver.locator('#rs-error')).to_contain_text('not a valid')
            assert store2()==before
            def canonical(doc):
                return {**doc,'items':[(e['type'],e['u']) for e in doc['items']]}
            assert canonical(imported)==canonical(exported)
            log('independent share, prior save preservation, JSON import and invalid-file rejection verified')
        finally:receiver.context.close()
    finally:p.context.close()

if __name__=='__main__':
    print('Verifying',BASE,flush=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader','--mute-audio'])
        try:
            for mobile in (False,True):exercise(browser,mobile)
        finally:
            browser.close()
            print('Browser errors',errors[:6],'allowed local pulse 404s',len(allowed),'blocked non-read requests',blocked[:3],flush=True)
    assert not errors,errors
    print('PASS Rack Studio desktop and touch-emulated mobile')
