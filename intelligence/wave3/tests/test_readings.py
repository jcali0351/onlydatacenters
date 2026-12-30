import json,math
from conftest import visit,capture,base
from playwright.sync_api import expect

def test_zero_and_finish(view):
    p=view
    p.add_init_script("""
      document.addEventListener('DOMContentLoaded',()=>{
       window.readingLog=[];
       function observe(ms){
         for(const el of document.querySelectorAll('#impact .metric strong .odcNumber')){
           const draw=el.querySelector('[aria-hidden]'),running=el.classList.contains('rolling');
           if(!draw||el.getBoundingClientRect().top>=innerHeight)continue;
           window.readingLog.push({value:el.dataset.reading,shown:running?draw.dataset.shown:el.innerText,running,time:ms});
         }
         if(window.readingLog.length<1500)requestAnimationFrame(observe)
       }
       requestAnimationFrame(observe)
      })
    """)
    visit(p,'/tools/impact?mw=300&util=80')
    p.wait_for_function("window.readingLog.some(x=>!x.running)&&document.querySelectorAll('#impact .rolling').length===0")
    log=p.evaluate("window.readingLog")
    key=p.locator('#impact strong .odcNumber').first.get_attribute('data-reading')
    seq=[item for item in log if item['value']==key]
    assert seq and seq[0]['running'] and float(seq[0]['shown'])==0,seq[:3]
    assert seq[-1]['shown']==key and not seq[-1]['running']
    a=[float(t['shown'].replace(',','')) for t in seq]
    assert len(set(a))>=4 and a==sorted(a)
    assert a[-1]==round(300*.8*1.18*8760*1000/10791)
    print('Counted from',a[0],'to',key,'with',len(set(a)),'distinct frames')
    assert p.locator('#impact strong').first.text_content()==key
    p.select_option('#type','dry')
    expect(p.locator('#impact strong .odcNumber').first).to_have_class('odcNumber rolling')
    p.wait_for_function("!document.querySelector('#impact .rolling')")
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
