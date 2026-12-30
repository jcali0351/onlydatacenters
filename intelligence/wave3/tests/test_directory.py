import os,pytest
from conftest import base,capture,data,routes
from urllib.parse import urlsplit
from playwright.sync_api import expect

@pytest.mark.skipif(os.getenv('ODC_LIBRARY')!='1',reason="Run only with the CMS tools library connected")
@pytest.mark.parametrize('width',[390,1440])
def test_directory(view,width):
    p=view
    p.set_viewport_size(dict(width=width,height=900))
    p.goto(base+'/tools.html#library')
    expect(p.locator('.tl-card')).to_have_count(66)
    assert p.locator('.tl-graph').count()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.click('[data-filter=Labs]')
    expect(p.locator('.tl-card')).to_have_count(6)
    for i in range(6):
        p.locator('.tl-card').nth(i).click()
        expect(p.locator('#out')).to_be_visible()
    p.click('[data-filter=Calculators]')
    expect(p.locator('.tl-card')).to_have_count(11)
    for i in range(11):
        p.locator('.tl-card').nth(i).click()
        expect(p.locator('#quick[open]')).to_be_visible()
        p.keyboard.press('Escape')
    p.click('[data-filter=Explorers]')
    expect(p.locator('.tl-card')).to_have_count(49)
    assert p.locator('svg.odc-trace').count()==40
    assert len(set(p.locator('svg.odc-trace path:first-child').evaluate_all("els=>els.map(el=>el.getAttribute('d'))")))==40
    if width==1440:
        p.locator('#library').evaluate('e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-125,behavior:"instant"})')
        capture(p,'directory')
    for path in routes:
        p.locator('.tl-card[href="'+path+'"]').click()
        p.wait_for_selector('#odc-busbar [data-reading=facilities]',state='attached')
        p.wait_for_selector('main h1')
        assert urlsplit(p.url).path==path
        p.locator('footer [href="/tools.html#library"]').click()
        expect(p.locator('.tl-card')).to_have_count(66)

def test_catalog_links():
    records=data('catalog')
    terms={c['slug'] for c in records}
    assert all(c['related'] in terms and c['source'].startswith('https://') for c in records)
    systems=data('hardware')
    assert len(set(h['slug'] for h in systems))==len(systems)
    assert all(h['source'].startswith('https://') and h['rack_kw']>0 and h['fabric'] for h in systems)
