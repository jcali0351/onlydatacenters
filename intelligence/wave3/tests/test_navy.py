import re
from conftest import base,capture,visit
from playwright.sync_api import expect
def slider(p,key,val):
    p.locator('#'+key).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(val))
def reopen(p):
    visit(p,p.url.removeprefix(base))
def test_study_round_trips(view):
    p=view
    visit(p,'/tools/latency')
    slider(p,'hop',3.8)
    slider(p,'factor',1.85)
    original=p.locator('#rtt').inner_text()
    reopen(p)
    assert p.locator('#rtt').inner_text()==original
    assert p.input_value('#hop')=='3.8' and p.input_value('#factor')=='1.85'
    visit(p,'/tools/impact')
    slider(p,'jobs',180)
    slider(p,'build',1300)
    original=p.locator('#impact').inner_text()
    reopen(p)
    assert p.locator('#impact').inner_text()==original
    visit(p,'/tools/rack-lab')
    slider(p,'kw',32.2)
    p.select_option('#cool','air')
    reopen(p)
    assert p.input_value('#hw')=='custom' and p.input_value('#kw')=='32.2'
    assert not p.locator('#mode').count()
    expect(p.locator('#rackviz')).to_have_attribute('aria-label',re.compile('.*no rack coolant.*'))
    visit(p,'/tech/stack')
    p.click('[data-tab="1"]')
    p.click('[data-node="6"]')
    reopen(p)
    expect(p.locator('#inspect h2')).to_contain_text('45°C')
def test_theme_and_motion(view):
    p=view
    p.emulate_media(reduced_motion='reduce')
    visit(p,'/intel/globe')
    assert p.locator('.odc-brand svg').evaluate("e=>e.getBBox().width>0&&e.querySelector('path').getTotalLength()>0")
    assert p.locator('#spin').inner_text()=='Rotate'
    expect(p.locator('body')).to_have_css('background-color','rgb(7, 17, 31)')
    expect(p.locator('#spin')).to_be_disabled()
    p.emulate_media(reduced_motion='no-preference')
    p.click('#spin')
    expect(p.locator('#spin')).to_have_text('Pause')
    p.click('#spin')
    p.emulate_media(reduced_motion='reduce')
    visit(p,'/tech/hardware')
    initial=p.locator('#curve').evaluate('el=>el.toDataURL()')
    assert p.locator('button[data-motion]').inner_text()=='Play'
    p.click('[data-theme-switch]')
    assert p.locator('#curve').evaluate('el=>el.toDataURL()')!=initial
    p.click('[data-lens-value=engineer]')
    visit(p,'/tools/rack-lab')
    expect(p.locator('html')).to_have_attribute('data-theme','light')
    expect(p.locator('[data-lens-value=engineer]')).to_have_attribute('aria-pressed','true')
    capture(p,'rack-light')
    for w in (320,390,768,1024,1291,1440):
        p.set_viewport_size({'width':w,'height':850})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert p.locator('#odc-busbar').bounding_box()['height']<94
    p.click('[data-theme-switch]')
    p.set_viewport_size({'width':390,'height':844})
    p.locator('#warning').evaluate("e=>e.scrollIntoView()")
    capture(p,'rack-phone-flow')
    p.select_option('#cool','air')
    capture(p,'rack-phone-air')
    p.click('.odc-thumb [data-channel="01"]')
    expect(p.locator('#odc-bay-01')).to_be_visible()
    p.click('#odc-bay-01 a[href="/tools/compare"]')
    expect(p.locator('#comparison h2')).to_have_count(4)
    p.click('#clear')
    reopen(p)
    expect(p.locator('#copy')).to_be_disabled()
    expect(p.locator('#comparison h2')).to_have_count(0)
