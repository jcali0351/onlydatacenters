"""Headless Edge visual glossary proof on exact public HTML + CSS, isolated loopback.

Only reads the existing public glossary and its stylesheet assets. No auth, API or
production writes. Existing shell JS is excluded from this isolated glossary test;
native release verification must confirm full-page interaction on the real site.
"""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, urljoin
from urllib.request import Request, urlopen
from html import unescape
import os, re, subprocess, tempfile, threading, sys
from .glossary_page import enhance_glossary, PAIR, ASSETS
ROOT = Path(__file__).resolve().parents[2]
URL = "https://odcmatrix.com/glossary.html"
TEST = r"""<script>
let failures=[];addEventListener('error',e=>{if(e.message)failures.push(e.message)});
addEventListener('unhandledrejection',e=>failures.push(String(e.reason)));
const wait=ms=>new Promise(r=>setTimeout(r,ms)); const q=(s)=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];let checks=0;
const check=(condition,why)=>{if(!condition)throw Error(why);checks++};
async function until(fn,why){for(let i=0;i<100;i++){if(fn())return;await wait(30)}throw Error(why)}
addEventListener('DOMContentLoaded',async()=>{
 const report=document.createElement('p');report.id='og-test-result';document.body.append(report);
 try{
  const cards=all('.odc-glossary-card'), figures=all('.odc-glossary-figure');
  const query=q('#odc-glossary-query'), motion=q('#odc-glossary-motion');
  check(cards.length===48 && figures.length===48,'48 cards and figures');
  check(Object.keys(window.ODCGlossaryArt).length===48,'48 art dictionary keys');
  check(new Set(cards.map(c=>c.dataset.term)).size===48,'unique terms');
  check(all('.odc-glossary-definition').every(d=>d.textContent.trim().length>10),'all readable definitions');
  check(document.querySelector('#odc-busbar, header') && document.querySelector('footer'),'native shell exists');
  check(!q('.odc-glossary-controls').hidden,'controls available');
  check(q('#odc-glossary-status').textContent==='48 terms','count initial');
  check(all('.odc-glossary-grid dt[id]').length===all('.ai-gloss-nav a').length,'authored anchors retained');
  check(q('.odc-glossary-empty').hidden,'initial empty state hidden');
  for (const fig of figures) {
    fig.scrollIntoView({block:'center',behavior:'instant'});
    // Headless virtual time may coalesce synthetic scroll events. Reconcile the actual viewport.
    window.dispatchEvent(new Event('scroll'));
    await until(()=>!!fig.querySelector('svg'),'missing real art '+fig.closest('.odc-glossary-card').dataset.term+' viewport '+JSON.stringify(fig.getBoundingClientRect())+' scroll '+scrollY);
    const svg=fig.querySelector('svg'), box=fig.getBoundingClientRect(), ink=svg.getBoundingClientRect();
    check(box.width>100 && box.height>50 && ink.width<=box.width+1 && ink.height<=box.height+1,
          'clipped/scaled figure '+fig.closest('.odc-glossary-card').dataset.term);
  }
  check(all('.odc-glossary-figure svg').length===48,'all 48 actual mounted SVGs');
  check(new Set(all('.odc-glossary-figure svg').map(s=>s.outerHTML)).size===48,'48 distinct SVG renders');
  check(all('.odc-glossary-figure svg').every(s=>s.viewBox.baseVal.width===300 && s.viewBox.baseVal.height===180),'consistent views');
  check(all('.odc-glossary-figure.is-active').length<15,'offscreen animations gated');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   check(motion.disabled && motion.textContent.includes('Reduced motion'),'reduced motion indicated');
   check(all('.odc-glossary-figure.is-active').length===0,'reduced mode no active artwork');
  }else{
   const last=figures.at(-1);
   await until(()=>last.classList.contains('is-active'),'viewport activates art');
   const animated=[...last.querySelectorAll('svg *')].find(el=>getComputedStyle(el).animationName!=='none');
   check(animated && getComputedStyle(animated).animationPlayState==='running','real running animation');
   motion.click();check(!all('.odc-glossary-figure.is-active').length,'pause all');
   check(getComputedStyle(animated).animationPlayState==='paused','actual CSS animation paused');
   check(motion.getAttribute('aria-pressed')==='true','pause state');
   motion.click();check(motion.getAttribute('aria-pressed')==='false','resume state');
   document.documentElement.dataset.motion='off';document.dispatchEvent(new Event('odc:motion'));
   check(motion.disabled && !all('.odc-glossary-figure.is-active').length,'global site motion off');
   check(getComputedStyle(animated).animationPlayState==='paused','global preference pauses CSS');
   document.documentElement.dataset.motion='on';document.dispatchEvent(new Event('odc:motion'));
   check(!motion.disabled && last.classList.contains('is-active'),'global site motion resume');
  }
  query.value='cold plate';query.dispatchEvent(new Event('input'));
  check(cards.filter(c=>!c.hidden).length===1 && !cards.find(c=>c.dataset.term==='Cold plate').hidden,'precise search');
  check(q('#odc-glossary-status').textContent==='1 term of 48','singular count');
  q('#odc-glossary-clear').click();
  check(cards.filter(c=>!c.hidden).length===48 && query.value==='','clear all');
  q('[data-topic="3"].odc-glossary-filter').click();
  check(cards.filter(c=>!c.hidden).length===7,'cooling category filter');
  query.value='no-such-glossary-item';query.dispatchEvent(new Event('input'));
  check(!q('.odc-glossary-empty').hidden && cards.every(c=>c.hidden),'empty search state');
  q('.ai-gloss-nav a[href="#g-A"]').click();
  check(cards.filter(c=>!c.hidden).length===48,'alphabet click resets filters');
  check(q('#g-A') && location.hash==='#g-A','alphabet navigation');
  check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow');
  check(!failures.length,'console errors: '+failures.join(';'));
  scrollTo(0,0);
  report.textContent='GLOSSARY-001 PASS '+innerWidth+'x'+innerHeight+' '+checks+' checks';
 }catch(e){report.textContent='GLOSSARY-001 FAIL '+e.message}
});
</script>"""
VISUAL = r"""<script>
addEventListener('DOMContentLoaded',()=>{
 const labels=location.search.includes('mobile')?
    ['Cold plate','GPU','UPS']:
    ['Accelerator','Cold plate','Cooling tower','GPU','Liquid cooling','Neural network','Rack','Substation','UPS'];
 const cards=[...document.querySelectorAll('.odc-glossary-card')];
 for(const card of cards) {
  if(!labels.includes(card.dataset.term)){card.hidden=true;continue}
  const f=card.querySelector('.odc-glossary-figure');
  if(!f.dataset.rendered){f.innerHTML=window.ODCGlossaryArt[card.dataset.term];f.dataset.rendered='true'}
 }
 document.querySelector('#odc-glossary-status').textContent=labels.length+' representative diagrams · QA view';
 scrollTo(0,0);
});
</script>"""
def fetch(url):
    req=Request(url,headers={"User-Agent":"Mozilla/5.0 ODC Glossary read-only QA"})
    with urlopen(req,timeout=15) as response:return response.read()

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        path=urlsplit(self.path).path
        if path=="/glossary.html":
            payload=self.server.page; kind="text/html"
            if "visual" in urlsplit(self.path).query:
                payload=payload.replace(TEST.encode(),VISUAL.encode())
        elif path in self.server.styles:
            payload=self.server.styles[path];kind="text/css"
        elif path.startswith("/static/") and "odc-glossary" in path:
            file=(ROOT/path.lstrip("/")).resolve()
            if not file.is_relative_to((ROOT/"static").resolve()) or not file.is_file():
                self.send_error(404);return
            payload=file.read_bytes();kind="text/css" if file.suffix==".css" else "application/javascript"
        else:
            payload=b"";kind="text/plain"
        self.send_response(200);self.send_header("Content-Type",kind+"; charset=utf-8")
        self.send_header("Content-Length",str(len(payload))); self.end_headers();self.wfile.write(payload)

def main():
    edge=Path(os.environ.get("ProgramFiles(x86)","C:/Program Files (x86)"))/"Microsoft/Edge/Application/msedge.exe"
    source=fetch(URL).decode("utf8")
    page=enhance_glossary(source)
    pairs=PAIR.findall(source)
    assert len(pairs)==48
    for dt, term, _, definition in pairs:
        assert dt+term+"</dt>" in page and '<p class="odc-glossary-definition">'+definition+"</p>" in page
    shell=re.search(r'<body\b.*?<main\b',source,re.S)
    assert shell and shell[0] in page,"native header changed"
    shell=re.search(r'</main>.*?</body>',source,re.S)
    assert shell and shell[0] in page,"native footer changed"
    # Production CSS preserved byte-for-byte. Strip pre-existing scripts only from the
    # test projection, so the page can never reach unrelated service/API from the fixture.
    styles={}
    for href in re.findall(r'<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"',source):
        u=urljoin(URL,unescape(href))
        assert urlsplit(u).netloc=="odcmatrix.com"
        styles[urlsplit(u).path]=fetch(u)
    page=re.sub(r"<script\b[^>]*>.*?</script>","",page,flags=re.S|re.I)
    page=page.replace("</head>",TEST+"\n"+"\n".join(ASSETS[1:])+"</head>",1)
    server=ThreadingHTTPServer(("127.0.0.1",0),Handler);server.page=page.encode();server.styles=styles
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        for width,height,reduce in [(1440,950,False),(390,844,True)]:
            with tempfile.TemporaryDirectory(prefix=".dot-GLOSSARY-001-browser-",dir=ROOT,ignore_cleanup_errors=True) as profile:
                cmd=[str(edge),"--headless=new","--disable-gpu","--disable-background-networking","--disable-component-update",
                     "--disable-sync","--disable-extensions","--no-first-run","--disable-default-browser-apps",
                     "--no-default-browser-check","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
                     "--window-size="+str(width)+","+str(height),"--user-data-dir="+profile,
                     "--virtual-time-budget=26000","--dump-dom"]
                if reduce:cmd.append("--force-prefers-reduced-motion")
                cmd.append("http://127.0.0.1:"+str(server.server_port)+"/glossary.html")
                result=subprocess.run(cmd,cwd=ROOT,capture_output=True,encoding="utf8",errors="replace",timeout=65)
                m=re.search(r'<p id="og-test-result">([^<]*)</p>',result.stdout)
                status=unescape(m[1]) if m else "GLOSSARY-001 FAIL no browser output"
                print(status,flush=True)
                if " PASS " not in status:raise SystemExit(1)
        if "--shots" in sys.argv:
            out=ROOT/".dot-GLOSSARY-001-visual";out.mkdir(exist_ok=True)
            for label,width,height in [("desktop",1440,2150),("mobile",492,2250)]:
                with tempfile.TemporaryDirectory(prefix=".dot-GLOSSARY-001-browser-",dir=ROOT,ignore_cleanup_errors=True) as profile:
                    target=out/(label+".png")
                    cmd=[str(edge),"--headless=new","--disable-gpu","--disable-background-networking","--disable-component-update",
                         "--disable-sync","--disable-extensions","--no-first-run","--no-default-browser-check",
                         "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1","--force-prefers-reduced-motion",
                         "--window-size="+str(width)+","+str(height),"--user-data-dir="+profile,"--virtual-time-budget=5000",
                         "--screenshot="+str(target),"http://127.0.0.1:"+str(server.server_port)+"/glossary.html?visual="+label]
                    result=subprocess.run(cmd,cwd=ROOT,capture_output=True,encoding="utf8",errors="replace",timeout=50)
                    assert target.is_file(),result.stderr
                    print("QA screenshot "+str(target),flush=True)
    finally:
        server.shutdown();server.server_close()
if __name__=="__main__":main()
