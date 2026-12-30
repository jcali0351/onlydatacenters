"""Browser proof using read-only public HTML/CSS/brand snapshots, local loopback.

No public POST, credentials, live app interactions, or production filesystem writes.
Only the fixture removes scripts; source contract tests verify exact non-footer bytes.
"""
from collections import Counter
from html import unescape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import re
import subprocess
import tempfile
import threading
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
from .footer_page import A, CSS, FOOTER, enhance

ROOT=Path(__file__).resolve().parents[2]
ORIGIN='https://odcmatrix.com'
PAGES=('/', '/glossary.html', '/contact.html', '/sitemap.html', '/tools/rack-lab', '/tech/hardware')
TEST='''<script>
addEventListener("DOMContentLoaded",()=> {
const output=document.createElement('p');output.id='footer-proof';document.body.append(output);
try {
 const chk=(v,m)=>{if(!v)throw Error(m)};
 const f=document.querySelector('footer.odc-premium-footer');
 chk(f,'signature footer missing');
 const a=[...f.querySelectorAll('.odc-f-actions>a')];chk(a.length===2,'two action links')
 chk(a[0].href.endsWith('/sitemap.html')&&a[1].href.endsWith('/contact.html'),'actual CTA destinations')
 chk(a.every(x=>x.getBoundingClientRect().height>=44),'tap target under 44')
 chk(f.querySelector('img')?.alt==='ODC Matrix','brand alt')
 chk(f.querySelector('img').getBoundingClientRect().width>0,'brand dimension')
 const links=[...f.querySelectorAll('a')];chk(links.every(x=>x.getBoundingClientRect().width>0),'hidden link')
 chk(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow '+document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth)
 const style=getComputedStyle(f);chk(style.color==='rgb(241, 247, 255)','footer foreground')
 chk(style.backgroundImage.includes('gradient'),'signature background')
 const mobile=innerWidth<=640;const cols=f.querySelector('.odc-f-directory .tc-cols')
 if(cols) {
   chk(cols.querySelectorAll('.tc-col').length===4,'four preserved navigation columns')
   const box=getComputedStyle(cols).gridTemplateColumns.split(' ');
   chk(box.length===(innerWidth<=340?1:mobile?2:4),'responsive column layout '+box.length);
   if(mobile) chk([...cols.querySelectorAll('li a')].every(x=>x.getBoundingClientRect().height>=44),'mobile nav tap targets')
 }
 chk(getComputedStyle(f.querySelector('.odc-f-signal')).animationName==='none','reduced motion')
 a[0].focus();chk(document.activeElement===a[0],'focus')
 chk(getComputedStyle(a[0]).outlineStyle!=='none','visible keyboard focus')
 chk(document.querySelector('#odc-busbar'),'existing nav')
 output.textContent='FOOTER PASS '+innerWidth+'x'+innerHeight+' '+links.length+' links '+location.pathname;
}catch(e){output.textContent='FOOTER FAIL '+e.message}
});
</script>'''
def fetch(path):
    req=Request(ORIGIN+path, headers={'User-Agent':'Mozilla/5.0 ODC-Matrix-ReadOnly-QA'})
    with urlopen(req,timeout=15) as f:
        return f.read(), f.headers.get_content_type()

def main():
    pages={}; assets={}
    for path in PAGES:
        raw,_=fetch(path); html=raw.decode('utf8'); new=enhance(html)
        if new==html:raise RuntimeError('No recognised footer: '+path)
        old=list(FOOTER.finditer(html)); now=list(FOOTER.finditer(new))
        assert len(old)==len(now)==1
        assert not(Counter(a["href"] for a in A.finditer(old[0][0]))-Counter(a["href"] for a in A.finditer(now[0][0])))
        assert new.replace(CSS,'').replace(now[0][0],old[0][0])==html
        assert enhance(new)==new
        # Actual public styles and brand are cached; disable page JS to avoid remote actions.
        fixture=re.sub(r'<script\b[^>]*>.*?</script\s*>','',new,flags=re.I|re.S)
        fixture=fixture.replace('</head>',TEST+'</head>',1)
        pages[path]=(fixture.encode('utf8'),'text/html')
        for t in re.finditer(r'<link\b[^>]*\bhref=["\']([^"\']+)["\'][^>]*>',new,re.I):
            href=t[1]; u=urlsplit(href)
            if 'stylesheet' not in t[0].lower() or (u.netloc and u.netloc!='odcmatrix.com'):continue
            if not u.path.endswith('.css'):continue
            key='/' + u.path.lstrip('/')
            if key=='/static/css/odc-footer.css':continue
            if key not in assets:
                try:assets[key]=fetch(key)
                except Exception:pass
    assets['/static/css/odc-footer.css']=((ROOT/'static/css/odc-footer.css').read_bytes(),'text/css')
    assets['/brand/logo.svg']=fetch('/brand/logo.svg')
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            path=urlsplit(self.path).path
            val=pages.get(path) or assets.get(path)
            if not val:
                self.send_error(404);return
            b,kind=val;self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    edge=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe'
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        for path,width,height in [('/',1440,900),('/',390,844),('/glossary.html',768,900),('/contact.html',390,844),('/sitemap.html',1440,900),('/tools/rack-lab',1440,900),('/tech/hardware',390,844)]:
            with tempfile.TemporaryDirectory(prefix='.dot-FOOTER-001-browser-',dir=ROOT,ignore_cleanup_errors=True) as profile:
                args=[str(edge),'--headless=new','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--no-first-run','--disable-default-apps','--no-default-browser-check','--force-prefers-reduced-motion','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--window-size='+str(width)+','+str(height),'--user-data-dir='+profile,'--virtual-time-budget=12000','--dump-dom','http://127.0.0.1:'+str(server.server_port)+path]
                done=subprocess.run(args,cwd=ROOT,capture_output=True,encoding='utf8',errors='replace',timeout=50)
                m=re.search(r'<p id="footer-proof">([^<]+)</p>',done.stdout)
                status=unescape(m[1]) if m else 'FOOTER FAIL no browser proof'
                print(status,flush=True)
                if ' PASS ' not in status:raise SystemExit(1)
    finally:
        server.shutdown();server.server_close()

if __name__=='__main__':main()

