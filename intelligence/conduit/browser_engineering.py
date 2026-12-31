"""Exercise the rendered page in isolated, offline headless Edge profiles."""
import ast, json
from base64 import b64encode
from pathlib import Path
from urllib.parse import quote, urlsplit
from playwright.sync_api import sync_playwright
from . import engine
from .engineering_page import render
ROOT=Path(__file__).resolve().parents[2]
STATIC=ROOT/'static'
TEST=r"""<script>
const enErrors=[];
addEventListener('error',e=>{if(e.message)enErrors.push(e.message)});
addEventListener('unhandledrejection',e=>enErrors.push(String(e.reason)));
const E=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),check=(b,s)=>{if(!b)throw Error(s)};
const set=(id,value)=>{const e=E(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));};
async function until(fn){for(let i=0;i<80;i++){if(fn())return;await wait(25)}throw Error('timeout');}
const file=(name,data)=>{const dt=new DataTransfer();dt.items.add(new File([data],name,{type:'application/json'}));E('en-import').files=dt.files;E('en-import').dispatchEvent(new Event('change',{bubbles:true}));};
addEventListener('DOMContentLoaded',async()=>{await wait(70);
 const report=document.createElement('p');report.id='en-proof';document.body.append(report);
 try{
  window.confirm=()=>true;
  const campusSummary=()=>{
   check(!E('en-campus-study').hidden,'campus snapshot visible');
   const text=E('en-campus-summary').textContent.replace(/\s+/g,' ');
   for(const value of ['150 MW','183 MW','1.22','90 MW','788,400 MWh','8.331 Mgal','10,238','149.9867 MW','103.4038 MW']){
    check(text.includes(value),'campus and rack comparison missing '+value);
   }
   check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'campus comparison overflow');
  };
  if(location.search==='?restore'){
   check(E('en-name').value==='Test portable brief','restore saved name');
   check(E('en-racks').value==='1','restore applied one rack');check(E('en-rack').value==='14.65','restore peak');check(!E('en-rack-study').hidden,'restore captured Rack Studio study');
   check(E('en-notes').value==='Local only','restore notes');
   check(document.querySelector('[data-step="rack"]').checked,'restore checklist');
   check(!E('en-context').hidden,'restore snapshot');
   campusSummary();
   E('en-reset').click();
   check(E('en-campus-study').hidden&&E('en-campus-preview').hidden,'campus snapshot and preview reset');
   check(localStorage.getItem('odc_engineering_brief_v1')===null,'own key reset');
   check(localStorage.getItem('odc_workbench_v1')!==null,'native workbench untouched by reset');check(localStorage.getItem('odc.rack-studio.v1')==='synthetic studio sentinel','native rack save untouched by reset');check(E('en-rack-study').hidden,'rack snapshot reset');
   check(E('en-name').value==='Example engineering brief','reset to illustrative defaults');
  }else{
   check(E('en-installed').textContent==='5.76','installed IT');
   check(E('en-running').textContent==='4.608','operating IT');
   check(E('en-facility').textContent==='5.5296','facility draw');
   check(E('en-energy').textContent==='48,439.296','annual energy');
   check(E('en-flow').textContent==='6,604.873','water flow');
   set('en-pue','0.9');check(!E('en-error').hidden&&E('en-running').textContent==='—','invalid inputs suppress results');
   E('en-save').click();check(localStorage.getItem('odc_engineering_brief_v1')===null,'invalid never saved');
   set('en-pue','1.2');check(E('en-error').hidden,'recovered valid inputs');
   E('en-capture').click();check(E('en-context').hidden,'empty native workbench');
   check(typeof window.odcWorkbench?.pin==='function','actual shared Workbench API present');
   const scenario={target_mw:3,pue:1.3,cooling_mode:'dlc',racks:32,rack_kw:100,utilization:80};
   window.odcWorkbench.pin('scenario',scenario);
   check(E('en-context').hidden,'no automatic snapshot');
   E('en-capture').click();check(!E('en-context').hidden&&E('en-context').textContent.includes('Pinned target: 3 MW IT'),'explicit snapshot');
   E('en-apply').click();check(E('en-racks').value==='32'&&E('en-rack').value==='100'&&E('en-pue').value==='1.3','compatible handoff');
   check(E('en-running').textContent==='2.56'&&E('en-context').textContent.includes('Derived operating IT: 2.56 MW'),'target/derived separation');
   const native=localStorage.getItem('odc_workbench_v1');

   localStorage.setItem('odc.rack-studio.v1','synthetic studio sentinel');
   const rack={v:1,name:'Synthetic rack',units:42,items:[['gpu',1],['server',9],['storage',11],['switch',15],['cdu',16],['patch',20],['ups',21],['pdu',24],['blank',26]],load:65,limit:30,air:15,water:24,supply:21,buffer:500,threshold:45,power:{secret:'excluded'},fault:'pump'};
   const token=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(rack)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
   const share='https://odcmatrix.com/studio/rack.html#rack='+token+'&tab=thermal';
   set('en-rack-url',share.replace('odcmatrix.com','example.com'));E('en-rack-preview-btn').click();check(E('en-rack-preview').hidden&&E('en-rack-study').hidden,'foreign URL rejected');
   set('en-rack-url',share);E('en-rack-preview-btn').click();check(!E('en-rack-preview').hidden&&E('en-rack-url').value==='','local sanitized preview clears raw token');
   check(E('en-rack-preview-summary').textContent.includes('26/42 U')&&E('en-rack-preview-summary').textContent.includes('14.65 kW')&&E('en-rack-preview-summary').textContent.includes('10.1 kW')&&E('en-rack-preview-summary').textContent.includes('39 kW'),'actual v1 modeled figures');
   check(E('en-racks').value==='32'&&E('en-rack-study').hidden,'preview no calculation change');
   E('en-rack-cancel').click();check(E('en-rack-preview').hidden&&E('en-rack-study').hidden,'cancel preserves prior draft');
   set('en-rack-url',token);E('en-rack-preview-btn').click();E('en-rack-confirm').click();check(!E('en-rack-study').hidden&&E('en-racks').value==='32','explicit snapshot only');
   check(E('en-rack-summary').textContent.includes('21°C sink')&&E('en-rack-summary').textContent.includes('500 kJ/K'),'cooling assumption display');
   const prevPue=E('en-pue').value,prevDelta=E('en-delta').value;
   E('en-rack-apply').click();check(E('en-racks').value==='1'&&E('en-rack').value==='14.65','apply one validated modeled rack');
   check(E('en-pue').value===prevPue&&E('en-delta').value===prevDelta,'PUE and water delta retained');
   check(E('en-running').textContent==='0.0101'&&E('en-rack-summary').textContent.includes('10.1 kW'),'modeled IT exact across kW and MW');
   check(localStorage.getItem('odc_workbench_v1')===native&&localStorage.getItem('odc.rack-studio.v1')==='synthetic studio sentinel','no native saved data modified');

   const blocks=[['hall',0,100,0,'dry','dry'],['hall',1,50,0,'air','dry'],['grid',5,200,9,'dry','dry']];
   const campusURL=rows=>'https://odcmatrix.com/tools/campus-builder?layout='+encodeURIComponent(btoa(JSON.stringify(['ashburn',60,'none',rows])));
   const layout=window.nativeLayout,preview=url=>{set('en-campus-url',url);E('en-campus-preview-btn').click();};
   const inputs=()=>['racks','rack','util','pue','delta','running'].map(k=>E('en-'+k).value??E('en-'+k).textContent).join('|');
   const prior=inputs();
   for(const bad of [layout.replace('odcmatrix.com','example.invalid'),layout+'#query',layout+'&layout=x',layout+'!',campusURL([blocks[0],blocks[0]])]){
    preview(bad);check(E('en-campus-preview').hidden&&E('en-campus-study').hidden,'invalid campus link rejected');
   }
   preview(layout);check(!E('en-campus-preview').hidden&&E('en-campus-url').value===''&&E('en-campus-study').hidden,'campus preview only');
   check(E('en-campus-preview-summary').textContent.includes('183 MW')&&inputs()===prior,'full-load preview leaves inputs unchanged');
   E('en-campus-cancel').click();check(E('en-campus-preview').hidden&&E('en-campus-study').hidden,'campus preview cancelled');
   preview(layout);E('en-campus-confirm').click();campusSummary();
   check(inputs()===prior&&!E('en-context').hidden&&!E('en-rack-study').hidden,'campus preserves rack inputs, PUE, delta and pins');
   check(localStorage.getItem('odc_engineering_brief_v1')===null,'campus confirm does not save');
   preview(campusURL([]));E('en-campus-cancel').click();campusSummary();

   set('en-name','Test portable brief');set('en-notes','Local only');
   const cb=document.querySelector('[data-step="rack"]');cb.click();check(E('en-progress').textContent==='1 of 6 reviewed','checklist actual');
   E('en-save').click();const saved=localStorage.getItem('odc_engineering_brief_v1');
   check(JSON.parse(saved).inputs.racks===1&&JSON.parse(saved).notes==='Local only'&&JSON.parse(saved).rackStudy.items.length===9,'explicit local save');
   let blob=null,download='';
   const blobOrig=URL.createObjectURL,clickOrig=HTMLAnchorElement.prototype.click;
   URL.createObjectURL=b=>{blob=b;return 'blob:local-test';};HTMLAnchorElement.prototype.click=function(){download=this.download;};
   E('en-export').click();URL.createObjectURL=blobOrig;HTMLAnchorElement.prototype.click=clickOrig;
   check(download==='odc-engineering-brief.json'&&blob,'actual export');
   const exported=await blob.text();check(JSON.parse(exported).format==='odc-matrix-engineering-brief','portable format');check(JSON.parse(exported).rackStudy.items.length===9&&!exported.includes(token)&&!exported.includes('excluded'),'sanitized snapshot export only');
   const study=JSON.parse(exported).campusStudy;
   check(study.source==='campus-builder'&&study.market==='ashburn'&&study.utilization===60&&study.silicon==='none'&&JSON.stringify(study.blocks)===JSON.stringify(blocks),'portable campus study');
   check(!exported.includes('layout=')&&!exported.includes(decodeURIComponent(layout.split('=')[1])),'raw campus share omitted');
   E('en-campus-remove').click();
   check(E('en-campus-study').hidden&&!E('en-rack-study').hidden&&!E('en-context').hidden&&inputs()===prior,'remove only campus snapshot');
   file('bad.json','{');await until(()=>E('en-file-status').textContent.includes('rejected'));check(E('en-name').value==='Test portable brief','failed import preserves draft');
   file('studio.json',JSON.stringify({version:2,design:{}}));await until(()=>E('en-file-status').textContent.includes('version 1'));
   const imported={...JSON.parse(exported),name:'New draft',notes:'<script>alert(1)<\/script>'};
   file('new.json',JSON.stringify(imported));await until(()=>!E('en-preview').hidden);E('en-cancel').click();check(E('en-name').value==='Test portable brief','cancel preserves draft');
   file('new.json',JSON.stringify(imported));await until(()=>!E('en-preview').hidden);E('en-confirm').click();
   check(E('en-name').value==='New draft'&&E('en-notes').value.includes('<script>'),'validated draft not HTML injection');
   campusSummary();
   delete imported.campusStudy;
   file('legacy.json',JSON.stringify(imported));await until(()=>!E('en-preview').hidden);E('en-confirm').click();
   check(E('en-campus-study').hidden&&!E('en-rack-study').hidden&&!E('en-context').hidden&&inputs()===prior,'legacy brief preserved');
   check(localStorage.getItem('odc_engineering_brief_v1')===saved,'import does not overwrite saved project');
   E('en-remove').click();check(E('en-context').hidden&&localStorage.getItem('odc_workbench_v1')===native,'remove snapshot not native pins');E('en-rack-remove').click();check(E('en-rack-study').hidden&&localStorage.getItem('odc.rack-studio.v1')==='synthetic studio sentinel','remove rack snapshot only');
  }
  check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow '+document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth);
  check(document.querySelector('main footer.odc-premium-footer'),'genuine premium footer');
  const link=document.querySelector('.en-steps a[href="/studio/rack.html"]');check(link&&link.getBoundingClientRect().width>0&&link.target==='_blank','real Rack Studio link');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)check(getComputedStyle(document.querySelector('.en-flow-path')).animationName==='none','reduced motion');
  check(!enErrors.length,'browser errors '+enErrors.join(';'));
  report.textContent='ENGINEER-003 PASS '+innerWidth+'x'+innerHeight+(location.search==='?restore'?' restored and reset':' calculations, dock, rack and campus snapshots, import/export, storage and navigation');
 }catch(err){report.textContent='ENGINEER-003 FAIL '+err.message;}
});
</script>"""
ORIGIN='https://odcmatrix.com'
CAMPUS='/tools/campus-builder'
WAVE4=ROOT/'intelligence/wave4/wave4'
LAYOUT=['ashburn',60,'none',[['hall',0,100,0,'dry','dry'],['hall',1,50,0,'air','dry'],['grid',5,200,9,'dry','dry']]]

def campus_page():
    # Real UI with the offline market seed. No server, database or clipboard.
    seed=ast.parse((WAVE4/'seed.py').read_text(encoding='utf8'))
    markets=next(ast.literal_eval(n.value) for n in seed.body if isinstance(n,ast.Assign) and n.targets[0].id=='METROS')
    data=dict(page=CAMPUS,metros=[dict(slug=row[0],name=row[1],avg_grid_wait_months=row[3]) for row in markets])
    page=(WAVE4/'template.html').read_text(encoding='utf8')
    return engine(page.replace('@@TITLE@@','Campus builder').replace('@@DATA@@',json.dumps(data)),CAMPUS)

def serve(route):
    url=urlsplit(route.request.url)
    assert route.request.method=='GET'
    path=url.path
    if url.netloc!='odcmatrix.com':
        # All outbound traffic stays disabled, including tracking and shared media.
        return route.fulfill(status=200,body='{}' if path.endswith('.json') else '')
    if path==CAMPUS:
        return route.fulfill(content_type='text/html; charset=utf-8',body=campus_page())
    if path=='/engineering.html':
        page=render().decode('utf8').replace('</head>',TEST+'</head>',1)
        return route.fulfill(content_type='text/html; charset=utf-8',body=page)
    for prefix,folder in [('/static/',STATIC),('/wave4/',WAVE4/'static'),('/wave3/',ROOT/'intelligence/wave3/wave3')]:
        if path.startswith(prefix):
            file=(folder/path[len(prefix):]).resolve()
            if file.is_relative_to(folder.resolve()) and file.is_file():
                return route.fulfill(path=file)
    if path=='/api/v1/intelligence/pulse':
        return route.fulfill(json=dict(facilities=3630,rated=102,skus=40,jobs=3))
    route.fulfill(json={})

def exercise(browser,width,height,reduced):
    ctx=browser.new_context(viewport=dict(width=width,height=height),is_mobile=width<900,has_touch=width<900,
        reduced_motion='reduce' if reduced else 'no-preference',offline=True,service_workers='block',locale='en-US')
    ctx.route('**/*',serve)
    ctx.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}})""")
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    try:
        # The native Copy layout link action must reproduce the exact URL on reopen.
        link=ORIGIN+CAMPUS+'?layout='+quote(b64encode(json.dumps(LAYOUT,separators=(',',':')).encode()).decode(),safe='')
        for _ in range(2):
            page.goto(link)
            button=page.locator('#share')
            if width<900:button.tap(timeout=5000)
            else:button.click(timeout=5000)
            assert page.evaluate('window.copied')==link
            assert page.locator('#util').input_value()=='60'
            assert page.locator('#numbers [data-end="183"]').count()==1
            link=page.evaluate('window.copied')
        page.add_init_script('window.nativeLayout='+json.dumps(link))
        for phase in ('','?restore'):
            page.goto(ORIGIN+'/engineering.html'+phase)
            page.wait_for_function("document.getElementById('en-proof')?.textContent",timeout=10000)
            status=page.locator('#en-proof').text_content()
            print(status,flush=True)
            assert ' PASS ' in status and not errors,errors
    finally:
        ctx.close()

def main():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'])
        try:
            for size in [(1440,900,False),(390,844,True),(768,900,False)]:
                exercise(browser,*size)
        finally:browser.close()
if __name__=='__main__':main()
