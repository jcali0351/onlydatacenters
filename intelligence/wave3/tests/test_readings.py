import json,math
from conftest import visit,capture,base
from playwright.sync_api import expect

def test_final_values_on_first_paint(view):
    p=view
    p.add_init_script('''window.readingLog=[];
      function observe(){
        const el=document.querySelector('#impact .metric strong');
        if(el){
          window.readingLog.push([el.innerText, getComputedStyle(el).opacity, !el.querySelector('.rolling')]);
        }
        if(window.readingLog.length<24)requestAnimationFrame(observe)
      }
      requestAnimationFrame(observe)''')
    visit(p,'/tools/impact?mw=300&util=80')
    p.wait_for_function("window.readingLog.length===24")
    key=f'{round(300*.8*1.18*8760*1000/10791):,}'
    assert all(value==key and opacity=='1' and settled for value,opacity,settled in p.evaluate('window.readingLog'))
    assert p.locator('#impact strong').first.text_content()==key
    p.select_option('#type','dry')
    assert not p.locator('#impact .rolling').count()
    assert p.locator('#impact strong').first.inner_text()==f'{round(300*.8*1.12*8760*1000/10791):,}'
    with p.expect_download() as info:p.click('#impactCsv')
    import csv
    from io import StringIO
    row=next(csv.DictReader(StringIO(info.value.path().read_text(encoding='utf-8-sig'))))
    assert round(float(row['energy_mwh_year'])*1000/10791)==int(p.locator('#impact strong').first.inner_text().replace(',',''))
    p.emulate_media(reduced_motion='reduce')
    p.select_option('#type','wet')
    assert not p.locator('.rolling').count()
    assert p.locator('#impact strong').first.inner_text()==key
    running=p.evaluate("document.getAnimations().filter(a=>a.playState==='running').map(a=>[a.animationName,a.transitionProperty,a.effect.target.outerHTML.slice(0,150)])")
    assert not running,running
def test_grid_scope(points):
    supported=set("DE IL IN KY MD MI NJ NC OH PA TN VA WV DC".split())
    assert all(x['grid']!='DEFAULT' for x in points)
    assert all(x['state'] in supported for x in points if x['grid']=='PJM')
    assert all(x['state'] in ('NSW','New South Wales','Australian Capital Territory') for x in points if x['grid']=='NSW1')
    for x in points:
        if x['id']=='colossus-2':
            assert x['city']=='Memphis' and x['grid'] is None
