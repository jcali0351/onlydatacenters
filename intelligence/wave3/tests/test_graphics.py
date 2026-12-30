from conftest import visit, capture, base, home
from playwright.sync_api import expect
from urllib.parse import parse_qs, urlsplit
import json, math, pytest, re

def num(text):
    return float(text.split()[0].replace(',',''))

def test_globe_layers(view,points):
    p=view
    visit(p,'/intel/globe')
    targets=p.locator('#globeStats strong')
    assert num(targets.first.inner_text())==len(points)
    p.click('[data-layer=rated]')
    expect(p.locator('#globeStats .rolling').first).to_be_visible()
    rated=[x['capacity'] for x in points if x.get('capacity')]
    for key, reading in zip(['operating_mw','buildout_mw'],targets.all_inner_texts()):
        assert math.isclose(sum(c[key] for c in rated)/1000,num(reading),abs_tol=.00501)
    assert 'layer=rated' in p.url
    capture(p,'capacity-atlas')
    p.click('[data-layer=building]')
    building=[x for x in points if 'under construction' in x['status'].lower()]
    assert len(building)>0
    assert list(map(num,targets.all_inner_texts()))==[len(building),len(set(x['cc'] for x in building))]
    visit(p,p.url.removeprefix(base))
    expect(p.locator('[data-layer=building]')).to_have_attribute('aria-pressed','true')
    p.click('[data-layer=all]')
    assert 'layer=' not in p.url
    p.set_viewport_size({'width':390,'height':844})
    p.click('[data-layer=rated]')
    capture(p,'capacity-atlas-mobile')

def test_glossary_trace(view):
    p=view
    visit(p,'/tech/catalog')
    rows=json.loads((home/'wave3/seed.json').read_text(encoding='utf8'))['topics']
    assert len(rows)==p.locator('.entry .blueprint').count()
    assert p.locator('.blueprint').evaluate_all("els=>new Set(els.map(e=>e.dataset.diagram)).size")==14
    assert p.locator('.entry').evaluate_all("els=>els.every(e=>e.querySelector('.tracer').getTotalLength()>0)")
    assert len(set(r[1] for r in rows))==p.locator('.catalogCount').count()
    for name in sorted(set(r[1] for r in rows)):
        btn=p.locator(f'[data-section="{name}"]')
        btn.click()
        n=sum(r[1]==name for r in rows)
        assert n==p.locator('.entry').count()==num(btn.locator('strong').inner_text())==num(p.locator('#termCount').inner_text())
        assert p.locator('.entry[open] .blueprint').is_visible()
    p.locator('[data-section=Cooling]').click()
    p.fill('#filter','microchannel cold plate')
    p.locator('.entry[open] a').last.click()
    expect(p.locator('#inspect h2')).to_have_text('Cold plate')
    expect(p.locator('#inspect .blueprint')).to_have_attribute('data-diagram','plate')
    p.click('[data-node="3"]')
    expect(p.locator('#inspect .blueprint')).to_have_attribute('data-diagram','exchanger')
    p.locator('#inspect a').first.click()
    expect(p.locator('.entry[open] summary')).to_contain_text('Coolant distribution unit')
    p.fill('#filter','not a glossary entry')
    assert num(p.locator('#termCount').inner_text())==0
    assert not p.locator('.blueprint').count()

def test_gallery_histograms(view):
    p=view
    visit(p,'/spotter')
    shapes=set()
    for i in range(6):
        p.locator('.gallery button').nth(i).click()
        p.wait_for_selector('#levels .histogram.inView')
        assert p.locator('#plate').evaluate("e=>e.complete&&e.naturalWidth>0")
        assert p.locator('#frame').inner_text()==f'{i+1} / 6'
        heights=p.locator('.histogram rect').evaluate_all("els=>els.map(e=>e.height.baseVal.value)")
        assert len(heights)==64 and max(heights)==46 and min(heights)>=0
        assert 0<float(p.locator('#levels strong').inner_text().strip('%'))<100
        shapes.add(tuple(heights))
    assert len(shapes)==6
    p.locator('.lightbox').press('ArrowRight')
    expect(p.locator('#frame')).to_have_text('1 / 6')
    p.locator('.lightbox').press('ArrowLeft')
    expect(p.locator('#frame')).to_have_text('6 / 6')

def test_delay_budget(view):
    p=view
    visit(p,'/tools/latency?a=hub-Tokyo&b=hub-New+York&factor=1.6&hop=2.3')
    delay=list(map(num,p.locator('.routeKey strong').all_inner_texts()))
    assert len(delay)==3
    assert delay[1]==pytest.approx(.6*delay[0],abs=.001)
    assert delay[2]==2.3
    total=num(p.locator('#rtt strong').nth(2).inner_text())
    assert total==pytest.approx(sum(delay),abs=.002)
    assert p.locator('.routeStrip i').evaluate_all("nodes=>nodes.reduce((s,n)=>s+parseFloat(n.style.width),0)")==pytest.approx(100,abs=.001)
    p.click('#swapRoute')
    assert parse_qs(urlsplit(p.url).query)['a']==['hub-New York']
    assert list(map(num,p.locator('.routeKey strong').all_inner_texts()))==delay
    p.click('[data-motion]')
    image=p.locator('#arc').evaluate('e=>e.toDataURL()')
    p.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok))))')
    assert p.locator('#arc').evaluate('e=>e.toDataURL()')==image
    capture(p,'latency-pacific')
    visit(p,'/tools/latency?a=hub-London&b=hub-London&hop=0')
    assert num(p.locator('#rtt strong').nth(2).inner_text())==0
    assert all(num(t)==0 for t in p.locator('.routeKey strong').all_inner_texts())
    assert 'NaN' not in p.locator('.routeStrip').inner_html()
