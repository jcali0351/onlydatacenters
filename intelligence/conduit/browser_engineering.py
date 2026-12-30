"""Exercise the rendered page in isolated, offline headless Edge profiles."""
from html import unescape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, re, subprocess, tempfile, threading
from urllib.parse import urlsplit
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
  if(location.search==='?restore'){
   check(E('en-name').value==='Test portable brief','restore saved name');
   check(E('en-racks').value==='32','restore saved rack count');
   check(E('en-notes').value==='Local only','restore notes');
   check(document.querySelector('[data-step="rack"]').checked,'restore checklist');
   check(!E('en-context').hidden,'restore snapshot');
   E('en-reset').click();
   check(localStorage.getItem('odc_engineering_brief_v1')===null,'own key reset');
   check(localStorage.getItem('odc_workbench_v1')!==null,'native workbench untouched by reset');
   check(E('en-name').value==='Example engineering brief','reset to illustrative defaults');
  }else{
   check(E('en-installed').textContent==='5.76','installed IT');
   check(E('en-running').textContent==='4.608','operating IT');
   check(E('en-facility').textContent==='5.53','facility draw');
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
   set('en-name','Test portable brief');set('en-notes','Local only');
   const cb=document.querySelector('[data-step="rack"]');cb.click();check(E('en-progress').textContent==='1 of 6 reviewed','checklist actual');
   E('en-save').click();const saved=localStorage.getItem('odc_engineering_brief_v1');
   check(JSON.parse(saved).inputs.racks===32&&JSON.parse(saved).notes==='Local only','explicit local save');
   let blob=null,download='';
   const blobOrig=URL.createObjectURL,clickOrig=HTMLAnchorElement.prototype.click;
   URL.createObjectURL=b=>{blob=b;return 'blob:local-test';};HTMLAnchorElement.prototype.click=function(){download=this.download;};
   E('en-export').click();URL.createObjectURL=blobOrig;HTMLAnchorElement.prototype.click=clickOrig;
   check(download==='odc-engineering-brief.json'&&blob,'actual export');
   const exported=await blob.text();check(JSON.parse(exported).format==='odc-matrix-engineering-brief','portable format');
   file('bad.json','{');await until(()=>E('en-file-status').textContent.includes('rejected'));check(E('en-name').value==='Test portable brief','failed import preserves draft');
   file('studio.json',JSON.stringify({version:2,design:{}}));await until(()=>E('en-file-status').textContent.includes('version 1'));
   const imported={...JSON.parse(exported),name:'New draft',notes:'<script>alert(1)<\/script>'};
   file('new.json',JSON.stringify(imported));await until(()=>!E('en-preview').hidden);E('en-cancel').click();check(E('en-name').value==='Test portable brief','cancel preserves draft');
   file('new.json',JSON.stringify(imported));await until(()=>!E('en-preview').hidden);E('en-confirm').click();
   check(E('en-name').value==='New draft'&&E('en-notes').value.includes('<script>'),'validated draft not HTML injection');
   check(localStorage.getItem('odc_engineering_brief_v1')===saved,'import does not overwrite saved project');
   E('en-remove').click();check(E('en-context').hidden&&localStorage.getItem('odc_workbench_v1')===native,'remove snapshot not native pins');
  }
  check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow '+document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth);
  check(document.querySelector('main footer.odc-premium-footer'),'genuine premium footer');
  const link=document.querySelector('.en-steps a[href="/studio/rack.html"]');check(link&&link.getBoundingClientRect().width>0&&link.target==='_blank','real Rack Studio link');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)check(getComputedStyle(document.querySelector('.en-flow-path')).animationName==='none','reduced motion');
  check(!enErrors.length,'browser errors '+enErrors.join(';'));
  report.textContent='ENGINEER-001 PASS '+innerWidth+'x'+innerHeight+(location.search==='?restore'?' restored and reset':' calculations, dock transfer, import/export, storage and navigation');
 }catch(err){report.textContent='ENGINEER-001 FAIL '+err.message;}
});
</script>"""
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
    path=urlsplit(self.path).path
    if path=='/engineering.html':
        page=render().decode('utf8');data=page.replace('</head>',TEST+'</head>',1).encode();kind='text/html'
    elif path.startswith('/static/'):
        f=(ROOT/path.lstrip('/')).resolve()
        if not f.is_relative_to(STATIC.resolve()) or not f.is_file():data=b'';kind='text/plain'
        else: data=f.read_bytes();kind={'.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.json':'application/json'}.get(f.suffix,'application/octet-stream')
    elif path=='/api/v1/intelligence/pulse':data=b'{"facilities":3630,"rated":102,"skus":40,"jobs":3}';kind='application/json'
    else:data=b'{}';kind='application/json'
    self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_POST(self):self.send_error(405)
def main():
 edge=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe'
 if not edge.is_file():raise SystemExit('Edge missing')
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
    for w,h,reduce in [(1440,900,False),(390,844,True),(768,900,False)]:
        with tempfile.TemporaryDirectory(prefix='.dot-ENGINEER-001-browser-',dir=ROOT,ignore_cleanup_errors=True) as d:
            args=[str(edge),'--headless=new','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--no-first-run','--disable-default-apps','--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--window-size='+str(w)+','+str(h),'--user-data-dir='+d,'--virtual-time-budget=12000','--dump-dom']
            if reduce:args+=['--force-prefers-reduced-motion']
            for phase in ('','?restore'):
                url='http://127.0.0.1:'+str(server.server_port)+'/engineering.html'+phase
                result=subprocess.run(args+[url],cwd=ROOT,capture_output=True,encoding='utf8',errors='replace',timeout=65)
                m=re.search(r'<p id="en-proof">([^<]+)</p>',result.stdout)
                status=unescape(m[1]) if m else 'ENGINEER-001 FAIL no proof'
                print(status,flush=True)
                if ' PASS ' not in status:
                    print('exit', result.returncode, 'stderr', result.stderr[-2000:], 'stdout', result.stdout[-3000:], flush=True);raise SystemExit(1)
 finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
