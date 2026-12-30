"""Exercise the isolated hiring dashboard with the approved employer snapshot."""
from pathlib import Path
import io,os
from pypdf import PdfReader
from playwright.sync_api import sync_playwright,expect

base='http://127.0.0.1:18809'
proof=Path('proof')
proof.mkdir(exist_ok=True)
def drive(b,w):
    errors=[]
    p=b.new_page(viewport=dict(width=w,height=900 if w>450 else 844),
        reduced_motion='no-preference' if w==1440 else 'reduce')
    p.set_default_timeout(8000)
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:400]))
    p.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    e=lambda x:p.locator('#'+x)
    def ready(n=None):
        expect(e('jobs-panel')).to_have_attribute('aria-busy','false')
        expect(e('jobs-panel')).to_be_visible()
        expect(e('jobnote')).to_contain_text('snapshot')
        assert p.evaluate('document.documentElement.scrollWidth')<=w
        if n is not None:expect(p.locator('#roles article')).to_have_count(n)
        assert not errors,errors
        return p.locator('#totals [data-end]').evaluate_all('items=>items.map(i=>Number(i.dataset.end))')
    try:
        p.goto(base+'/jobs/radar')
        data=ready(12)
        total,companies,paid,coverage=data
        assert total>paid>0 and companies>1 and abs(paid/total*100-coverage)<1e-7
        assert p.locator('#roles h3 a').evaluate_all("links=>links.every(x=>x.protocol==='https:'&&x.rel==='noopener')")
        p.wait_for_timeout(950)
        p.screenshot(path=proof/('jobs-radar-'+str(w)+'.png'))
        if w==1440:
            for paper in ['A4','Letter']:
                pdf=p.pdf(format=paper,print_background=True)
                (proof/('jobs-radar-'+paper+'.pdf')).write_bytes(pdf)
                n=len(PdfReader(io.BytesIO(pdf)).pages)
                assert n==1,(paper,n)
        e('next').click()
        ready(12)
        expect(e('results')).to_contain_text('13')
        e('prev').click()
        ready(12)
        e('salary').select_option('paid')
        a=ready()
        assert a[0]==paid and a[3]==100
        p.locator('#salary-bars button:enabled').last.click()
        a=ready()
        assert a[0]<=paid and a[3]==100
        e('clear').click()
        ready(12)
        p.locator('#families button').filter(has_text='Networks').click()
        a=ready()
        assert 0<a[0]<total and '/sim/scale-across' in p.locator('#roles .learn').first.get_attribute('href')
        e('clear').click()
        ready(12)
        e('keywords').fill('noresultforqa7789')
        ready(0)
        e('keywords').fill('elec')
        assert ready()[0]>0
        e('clear').click()
        assert ready()==data
        e('employer').select_option(index=1)
        assert ready()[1]==1
        e('find').click()
        e('query').fill('Job explorer')
        expect(p.locator('#matches a')).to_have_count(1)
        e('query').press('Escape')
        e('theme').click()
        e('lens').click()
        ready()
        p.locator('#roles .learn').first.click()
        p.wait_for_load_state()
        if '/sim/' in p.url:
            expect(e('plot')).to_have_attribute('aria-busy','false')
        assert not errors,errors
        print(w,total,companies,paid,'passed',flush=True)
    finally:
        if errors:print(errors)
        p.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'),headless=True)
    for w in (1440,390,320):drive(b,w)
    b.close()
