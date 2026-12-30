"""Run against the private staging route through loopback port 18809."""
from pathlib import Path
from io import BytesIO
from urllib.request import urlopen,Request
from urllib.error import HTTPError
import json,os,sys
from pypdf import PdfReader
from playwright.sync_api import sync_playwright

BASE='http://127.0.0.1:18809'
proof=Path('proof')
proof.mkdir(exist_ok=True)
with urlopen(BASE+'/api/v1/legal/tariffs') as r:
    content=json.load(r)
    assert content['study'] and len(content['items'])==18 and content['notice']
for path in ('/api/v1/legal/tariffs/simulate','/api/v1/legal/fiscal-ledger'):
    for body,status in [(b'{}',200),(b'{"it_mw":false}',422),(b'{"secret":5}',422),(b' '*8300,413)]:
        try:
            with urlopen(Request(BASE+path,body,headers={'Content-Type':'application/json'})) as r:
                assert status==r.status and json.load(r)['notice']
        except HTTPError as e:assert status==e.code
def drive(p,w):
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:390]))
    p.on('requestfailed',lambda r:errors.append(r.url))
    el=lambda x:p.locator('#'+x)
    def clean():
        assert not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth')<=w
        assert p.locator('h1,h2,th,tr,.strip,.wb-number').evaluate_all("els=>els.every(e=>getComputedStyle(e).opacity==='1')")
    def settle():
        p.wait_for_timeout(300)
        p.get_by_text('Calculated',exact=True).first.wait_for(timeout=5000)
        p.wait_for_timeout(840)
        clean()
    def shot(name):
        p.screenshot(path=proof/f'{name}-{w}.png')
    p.goto(BASE+'/legal/tariffs')
    p.wait_for_timeout(1100)
    shot('rates')
    clean()
    assert '125.0 MW' in el('numbers').inner_text()
    p.keyboard.press('/')
    assert el('query').is_visible()
    el('query').fill('Kentucky')
    assert el('matches').locator('a').count()==1
    p.keyboard.press('Escape')
    el('lens').click()
    el('theme').click()
    p.wait_for_timeout(130)
    assert p.evaluate("document.documentElement.dataset.theme==='light'")
    clean()
    el('theme').click()
    el('lens').click()
    el('utility').select_option('ky')
    settle()
    el('it_mw').fill('38')
    settle()
    assert 'Outside terms' in el('numbers').inner_text()
    el('it_mw').fill('38.1')
    settle()
    assert 'Outside terms' not in el('numbers').inner_text()
    el('reset').click()
    settle()
    el('early_exit').check()
    settle()
    assert '0.00' in p.locator('#years tbody tr').nth(5).text_content()
    assert float(p.locator('#years tbody tr').nth(4).locator('td').nth(2).text_content().replace(',',''))>0
    before=el('numbers').inner_text()
    p.reload()
    settle()
    assert el('early_exit').is_checked() and el('numbers').inner_text()==before
    el('year').press('End')
    assert el('yearVal').inner_text()=='20'
    el('pipe').click()
    settle()
    assert '/tools/fiscal-ledger' in p.url and el('early_exit').is_checked()
    shot('tax')
    val=el('numbers').inner_text()
    el('refresh_pause').check()
    settle()
    assert val!=el('numbers').inner_text()
    for kind in ['tax','rates']:
        if kind=='rates':
            el('pipe').click()
            settle()
        for paper in ['A4','Letter']:
            pdf=p.pdf(format=paper,print_background=True)
            pages=PdfReader(BytesIO(pdf)).pages
            text=' '.join(q.extract_text() for q in pages)
            print(kind,w,paper,len(pages),'pages',flush=True)
            (proof/f'{kind}-{w}-{paper}.pdf').write_bytes(pdf)
            assert 'Case inputs' in text and 'Verify all figures' in text and 'https://' in text
            assert len(pages)==2,(kind,paper,len(pages))
        clean()
    print('Passed',w,'MVA, early exit, persistence, refresh, links and print',flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'))
    for w,h in [(1440,900),(390,844)]:
        p=browser.new_page(viewport=dict(width=w,height=h))
        p.set_default_timeout(6500)
        drive(p,w)
        p.close()
    browser.close()
