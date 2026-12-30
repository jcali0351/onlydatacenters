"""Read-only public shells, exact then-current loader staged in memory.
All browser traffic confined to the local fixture; no production writes, API requests
or remote form requests; real header/popover interactions only.
"""
from .contact_nav import patch,reverse
from urllib.request import Request,urlopen
from urllib.parse import urlsplit,urljoin
from pathlib import Path
from hashlib import sha256
from html import unescape
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import os,re,subprocess,tempfile,threading

ROOT=Path(__file__).resolve().parents[2]
ORIGIN="https://odcmatrix.com"
PAGES=("/tech/hardware","/tools/rack-lab","/forum","/")
BUS="/static/js/odc-busbar.js?v=kinetic-1"
PREF="/static/js/odc-preferences.js?v=kinetic-1"
TEST=r"""<script>
window.fetch=async()=>new Response('{}',{status:200,headers:{'Content-Type':'application/json'}});
addEventListener('DOMContentLoaded',async()=>{
 const p=document.createElement('p');p.id='contact-nav-proof';document.body.append(p);
 const chk=(v,m)=>{if(!v)throw Error(m)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 try {
  const list=[...document.querySelectorAll('#odc-bay-05 .odc-bank a[href="/contact.html"]')];
  chk(list.length===1,'exactly one Contact Us menu link '+list.length);
  const link=list[0],bank=link.closest('.odc-bank'),map=bank.querySelector('a[href="/sitemap.html"]');
  chk(map&&[...bank.querySelectorAll('a')].indexOf(link)<[...bank.querySelectorAll('a')].indexOf(map),'Contact Us before Site Map');
  chk(link.querySelector('span').textContent==='Contact Us','clear label');
  chk(link.dataset.previewMode==='optics','native preview mode');
  chk(link.origin===location.origin&&link.pathname==='/contact.html','real same-origin Contact route');
  chk(link.querySelector('i').getAttribute('aria-hidden')==='true','decorative arrow hidden');
  const mobile=matchMedia('(max-width:920px)').matches;
  const nav=document.querySelector(mobile?'.odc-thumb [data-channel="05"]':'#odc-busbar .odc-channels [data-channel="05"]');
  chk(nav&&nav.getBoundingClientRect().width>0,'main nav entry visible');
  nav.click();
  for(let i=0;i<35&&!document.querySelector('#odc-bay-05').matches(':popover-open');i++)await wait(40);
  chk(document.querySelector('#odc-bay-05').matches(':popover-open'),'actual primary nav interaction opens menu');
  chk(link.getBoundingClientRect().width>0&&link.getBoundingClientRect().height>0,'Contact menu link visible');
  chk(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow');
  const expected=location.pathname==='/'||location.pathname==='/tech/hardware'||location.pathname==='/tools/rack-lab';
  if(expected)chk(document.querySelector('footer a[href$="contact.html"]'),'existing footer preserved');
  p.textContent='CONTACT-NAV PASS '+innerWidth+' '+location.pathname;
 }catch(e){p.textContent='CONTACT-NAV FAIL '+e.message}
});
</script>"""
def get(path):
    u=urljoin(ORIGIN,path)
    assert urlsplit(u).netloc=="odcmatrix.com"
    req=Request(u,headers={"User-Agent":"Mozilla/5.0 ODC contact navigation read-only QA"})
    with urlopen(req,timeout=14) as f:return f.read(),f.headers.get_content_type()

def main():
    baseline,_=get(BUS)
    live=patch(baseline)
    assert reverse(live)==baseline, "byte-exact reversal"
    print("live loader baseline",len(baseline),sha256(baseline).hexdigest(),flush=True)
    print("candidate loader",len(live),sha256(live).hexdigest(),flush=True)
    assets={urlsplit(BUS).path:(live,"application/javascript"),urlsplit(PREF).path:get(PREF)}
    pages={}
    for path in PAGES:
        raw,_=get(path);html=raw.decode("utf8")
        for link in re.finditer(r'<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"',html,re.I):
            u=urljoin(ORIGIN+path,unescape(link[1]));key=urlsplit(u).path
            if urlsplit(u).netloc!="odcmatrix.com" or not key.endswith(".css"):continue
            if key not in assets:
                try:assets[key]=get(u)
                except Exception:pass
        # Fixture strips unrelated scripts; the exact busbar is exercised.
        html=re.sub(r'<script\b[^>]*>.*?</script\s*>','',html,flags=re.I|re.S)
        html=html.replace('</head>',TEST+'<script src="'+PREF+'"></script><script defer src="'+BUS+'"></script></head>',1)
        pages[path]=(html.encode(),"text/html")
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            path=urlsplit(self.path).path
            data,kind=pages.get(path,assets.get(path,(b'','text/plain')))
            self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        def do_POST(self):self.send_error(405)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    edge=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe'
    try:
        for path in PAGES:
            for w,h in [(1440,900),(390,844)]:
                with tempfile.TemporaryDirectory(prefix='.dot-CONTACT-002-browser-',dir=ROOT,ignore_cleanup_errors=True) as d:
                    args=[str(edge),'--headless=new','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--no-first-run','--disable-default-apps','--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--window-size='+str(w)+','+str(h),'--user-data-dir='+d,'--virtual-time-budget=16000','--dump-dom','http://127.0.0.1:'+str(server.server_port)+path]
                    result=subprocess.run(args,cwd=ROOT,capture_output=True,encoding='utf8',errors='replace',timeout=60)
                    m=re.search(r'<p id="contact-nav-proof">([^<]+)</p>',result.stdout)
                    status=unescape(m[1]) if m else 'CONTACT-NAV FAIL no proof'
                    print(status,flush=True)
                    if ' PASS ' not in status:raise SystemExit(1)
    finally:server.shutdown();server.server_close()

if __name__=="__main__":main()
