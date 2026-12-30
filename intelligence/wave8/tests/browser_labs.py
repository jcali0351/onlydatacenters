"""Interactive engineering checks for the loopback preview only."""
import json,os,sys,io
from pathlib import Path
from pypdf import PdfReader
from playwright.sync_api import sync_playwright,expect
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from services import labs

base='http://127.0.0.1:18809'
proof=Path('proof')
proof.mkdir(exist_ok=True)
def drive(b,width,k):
    p=b.new_page(viewport=dict(width=width,height=900 if width>450 else 844),
        reduced_motion='reduce' if width==390 else 'no-preference')
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:450]))
    p.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    e=lambda x:p.locator('#'+x)
    def ready():
        expect(e('plot')).to_have_attribute('aria-busy','false')
        expect(e('status')).to_have_text('')
        expect(p.locator('#summary [data-end]')).to_have_count(4)
        assert p.locator('#plot svg').count()>=1
        assert not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth')<=width,p.evaluate('document.documentElement.scrollWidth')
        assert p.evaluate('''()=>Array.from(document.querySelectorAll('#plot svg text')).every(el=>{
            const b=el.getBoundingClientRect(),s=el.ownerSVGElement.getBoundingClientRect();
            return b.right<=s.right+1&&b.left>=s.left-1})'''),'clipped chart label'
    def data():return p.locator('#summary [data-end]').evaluate_all('items=>items.map(i=>Number(i.dataset.end))')
    try:
        p.goto(base+'/sim/'+k)
        ready()
        start=data()
        p.wait_for_timeout(1000)
        p.screenshot(path=proof/(k+'-'+str(width)+'.png'),full_page=True)
        if width>450:
            for fmt in ['A4','Letter']:
                pdf=p.pdf(format=fmt,print_background=True)
                (proof/(k+'-'+fmt+'.pdf')).write_bytes(pdf)
                doc=PdfReader(io.BytesIO(pdf))
                assert len(doc.pages)==1,(fmt,len(doc.pages))
                assert 'Educational model' in doc.pages[0].extract_text()
        if k in ['grid-cascade','800v-sst']:
            e('cursor').press('End')
            expect(e('cursorVal')).to_contain_text('6.000' if k=='grid-cascade' else '30.0')
            assert len(e('reading').inner_text())>15
        if k=='grid-cascade':
            assert abs(start[0]+start[1]-4069)<1e-8
            e('preset1').click()
            ready()
            assert data()[0]==data()[1]==0
            e('reset').click()
            ready()
            e('preset2').click()
            ready()
            assert data()[0]>0 and data()[1]==0
        if k=='scale-across':
            expect(e('measure')).to_be_enabled()
            expect(e('distance')).to_contain_text('3,647')
            for key,name in [('from','Ashburn'),('to','Columbus')]:
                e(key).fill(name)
                val=p.locator('#'+key+'-list option').first.get_attribute('value')
                e(key).fill(val)
            e('measure').click()
            ready()
            assert 'direct' in e('distance').inner_text(),e('distance').inner_text()
            assert data()[0]>start[0]
        if k=='800v-sst':
            e('preset1').click()
            ready()
            assert data()[3]<start[3]
            expect(e('headline')).to_contain_text('stays below')
        if k=='frontier-arbitrage':
            e('preset1').click()
            ready()
            assert data()[0]<start[0]
        e('reset').click()
        ready()
        assert data()==start
        first=next(iter(labs.FIELDS[k]))
        e(first).fill('')
        expect(e('paper')).to_be_disabled()
        expect(e('headline')).to_contain_text('Check')
        e(first).fill(str(labs.defaults(k)[first]))
        ready()
        e('lens').click()
        e('theme').click()
        assert p.evaluate('document.documentElement.dataset.theme')=='light'
        assert p.evaluate('document.documentElement.dataset.lens')=='engineer'
        ready()
        e('find').click()
        e('query').fill('Optical')
        expect(p.locator('#matches a')).to_have_count(1)
        e('query').press('Escape')
        assert not errors,errors
        print(width,k,'OK',flush=True)
    finally:
        if errors:print(errors,flush=True)
        p.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'),headless=True)
    api=b.new_context().request
    for k in sys.argv[1:] or labs.FIELDS:
        endpoint=base+'/api/v1/twin/lab/'+k
        r=api.post(endpoint,data=labs.defaults(k))
        assert r.status==200,(r.status,k)
        assert api.post(endpoint,data={'extra':1}).status==422
        assert api.post(endpoint,data={'text':'x'*3000}).status==413
        assert api.post(endpoint,data='text').status==415
        for w in (1440,390):drive(b,w,k)
    b.close()
