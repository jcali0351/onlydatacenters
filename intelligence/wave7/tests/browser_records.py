from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader
from io import BytesIO
import os,json

BASE='http://127.0.0.1:18809'
proof=Path('proof')
proof.mkdir(exist_ok=True)
def drive(b,w,h):
    p=b.new_page(viewport={'width':w,'height':h},accept_downloads=True)
    p.set_default_timeout(7500)
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:260]))
    p.on('requestfailed',lambda r:errors.append((r.url,r.failure)))
    writes=[]
    p.on('request',lambda r:writes.append((r.url,r.post_data)) if r.method=='POST' else None)
    el=lambda n:p.locator('#'+n)
    def clean():
        assert not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth')<=w
        assert p.locator('h1,h2,.wb-number,.chain').evaluate_all("els=>els.every(x=>getComputedStyle(x).opacity==='1')")
    def done():
        p.wait_for_timeout(450)
        p.locator('#paper:enabled').wait_for(timeout=6500)
        p.wait_for_timeout(780)
        clean()
    def capture(name):
        done()
        p.screenshot(path=proof/f'{name}-{w}.png')
        el('theme').click();el('lens').click()
        p.wait_for_timeout(150);clean()
        el('theme').click();el('lens').click()
        for paper in ['A4','Letter']:
            data=p.pdf(format=paper,print_background=True)
            pages=PdfReader(BytesIO(data)).pages
            text=' '.join(page.extract_text() for page in pages)
            assert 'Verify all figures' in text and 'https://' in text
            assert all(page.extract_text().strip() for page in pages)
            if name in ('permit','letter','filing'):assert len(pages)==1,(name,paper,len(pages))
            if name=='clauses':assert len(pages)<=4 and 'Restoration' in text
            (proof/f'{name}-{w}-{paper}.pdf').write_bytes(data)
        print(name,w,len(pages),'printed pages',flush=True)
    p.goto(BASE+'/tools/permit-physics#it_mw=120&pue=1.4')
    done()
    assert el('it_mw').input_value()=='120'
    before=el('sound').inner_text()
    el('setback').scroll_into_view_if_needed()
    box=el('setback').bounding_box()
    p.mouse.click(box['x']+box['width']*.85,box['y']+75)
    done()
    assert before!=el('sound').inner_text() and int(el('distance_ft').input_value())>1000
    original=el('air').inner_text()
    el('tier').select_option('Tier 4 Final SCR')
    done()
    assert original!=el('air').inner_text()
    capture('permit')
    p.goto(BASE+'/legal/covenants')
    done()
    assert p.locator('.clause-grid article').count()==10
    el('base').select_option('protective')
    done()
    assert el('p8').input_value()=='protective'
    p.locator('#checks input').first.check()
    assert '9 of 10' in el('gap').inner_text()
    el('p2').select_option('balanced');done()
    assert '9 of 10' in el('gap').inner_text()
    capture('clauses')
    p.goto(BASE+'/legal/dockets')
    el('filter').fill('Project Evest')
    assert el('links').locator('button').count()==1
    assert 'U-37882' in el('case-output').inner_text()
    capture('filing')
    p.locator('#case-output a.key').click()
    done()
    assert el('project').input_value().startswith('Project Evest')
    assert el('code').input_value()=='LA'
    el('letter').wait_for()
    el('code').select_option('FED')
    done()
    value='local-only-unique-97'
    el('project').fill(value)
    el('dates').fill('2025')
    el('office').fill('Sample Office')
    assert value in el('letter').inner_text() and '[[' not in el('letter').inner_text()
    with p.expect_download() as download:
        el('letterfile').click()
    assert value in download.value.path().read_text(encoding='utf8')
    assert not any(value in (data or '') for _,data in writes)
    assert all(set(json.loads(data))=={'agency','code'} for url,data in writes if url.endswith('generate'))
    capture('letter')
    p.keyboard.press('Control+k')
    el('query').fill('U-37882')
    assert el('matches').locator('a').count()==1
    clean()
    print('Passed',w,'air, sound, terms, public citations, private draft and both themes',flush=True)
    p.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'))
    drive(b,1440,900)
    drive(b,390,844)
    b.close()
