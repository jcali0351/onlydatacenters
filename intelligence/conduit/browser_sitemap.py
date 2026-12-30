"""Headless Edge proof of production renderer, native nav and XML interactions.
Local loopback only; no public writes, no service credentials, no paid APIs.
"""
from html import escape, unescape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import contextlib
import json
import os
import re
import subprocess
import tempfile
import threading
from urllib.parse import urlsplit, parse_qs
from .sitemap_page import render, MAPS

ROOT=Path(__file__).resolve().parents[2]
STATIC=ROOT/'static'
NS='http://www.sitemaps.org/schemas/sitemap/0.9'
TEST=r"""<script>
let smErrors=[];
addEventListener('error',e=>{if(e.message)smErrors.push(e.message)});
addEventListener('unhandledrejection',e=>smErrors.push(String(e.reason)));
const check=(ok,why)=>{if(!ok)throw Error(why)};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const $=id=>document.getElementById(id);
async function until(fn){for(let i=0;i<220;i++){if(fn())return;await wait(35)}throw Error('timeout')}
addEventListener('DOMContentLoaded',async()=>{
 const report=document.createElement('p');report.id='sm-test-result';document.body.append(report);
 try {
  const fail=location.search.includes('fail=1');
  await until(()=>$('sm-loaded').textContent===(fail?'4/5':'5/5'));
  const totalText=$('sm-total').textContent.replace(/[^0-9]/g,'');
  check(Number(totalText)===(fail?412:4412),'unique count '+totalText);
  check(document.querySelectorAll('#sm-results li').length===48,'initial bounded rows');
  const iconRows=()=>[...document.querySelectorAll('#sm-results a')];
  const verifyIcons=(count)=>{
   const rows=iconRows();check(rows.length===count,'icon row count');
   check(rows.every(a=>a.querySelector(':scope > .sm-ico[aria-hidden="true"] svg')&&a.querySelector('strong')&&a.querySelector('.sm-result-url')&&a.tabIndex===0&&a.querySelectorAll('button,a,input').length===0),'decorative icon, anchor focus, and unchanged result content');
   check(new Set(rows.map(a=>a.querySelector('.sm-ico').dataset.smIcon)).size===count,'unique rendered fingerprints');
   check(rows.every(a=>a.querySelector('.sm-ico svg').getBoundingClientRect().width>0),'visible schematic');
  };
  verifyIcons(48);
  check(document.querySelectorAll('.sm-branches .sm-node .sm-ico').length===5,'five branch symbols');
  check([...document.querySelectorAll('.sm-core-bank a,.sm-sources a')].every(a=>a.querySelector(':scope > .sm-ico')),'all direct core and XML source links decorated');
  check(document.querySelector('.sm-icon-disclosure').textContent.includes('illustrative'),'symbolic art disclosure');
  const firstIcon=iconRows()[0];firstIcon.focus();
  check(document.activeElement===firstIcon&&firstIcon.href.startsWith(location.origin),'keyboard focus and same-origin destination');
  check(firstIcon.querySelector('.sm-ico svg').getAttribute('focusable')==='false','decorative SVG not independently focusable');
  check(document.querySelectorAll('#odc-bay-05 .odc-bank a[href="/sitemap.html"]').length===1,'nav link duplicate or missing');
  check(document.querySelectorAll('.sm-footer a[href="/sitemap.html"]').length===1,'footer link duplicate or missing');
  const mobile=innerWidth<=920;
  const nav=document.querySelector(mobile?'.odc-thumb [data-channel="05"]':'#odc-busbar .odc-channels [data-channel="05"]');
  check(nav.getBoundingClientRect().width>0,'main nav visible');
  nav.click();await until(()=>document.querySelector('#odc-bay-05').matches(':popover-open'));
  const navLink=document.querySelector('#odc-bay-05 .odc-bank a[href="/sitemap.html"]');
  check(navLink.getBoundingClientRect().width>0 && navLink.getBoundingClientRect().height>0,'site map main menu link visible');
  document.querySelector('#odc-bay-05').hidePopover();
  if(fail){
   check(!$('sm-alert').hidden,'failure disclosure visible');
   check($('sm-alert-text').textContent.includes('Facilities'),'named failed source');
   $('sm-retry').click();await until(()=>$('sm-loaded').textContent==='5/5');
   check($('sm-total').textContent.replace(/[^0-9]/g,'')==='4412','retry restored full index');
   check($('sm-alert').hidden,'partial alert cleared');
  }
  document.querySelector('[data-map="sites"]').click();
  check($('sm-filter').value==='sites','topology selects branch');
  check(document.querySelector('[data-map="sites"]').getAttribute('aria-pressed')==='true','selected state');
  const activeNode=document.querySelector('[data-map="sites"]');
  const signal=activeNode.querySelector('.sm-ico .i-flow');
  window.odcPreferences?.set('motion','off');
  check(getComputedStyle(signal).animationName==='none','site motion off suppresses all signal animations');
  check(getComputedStyle(activeNode.querySelector('.sm-ico')).transitionDuration==='0s','site motion off suppresses transitions');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   window.odcPreferences?.set('motion','on');
   check(getComputedStyle(signal).animationName.includes('sm-icon-flow'),'selected branch animates with motion on');
  }else{
   check(getComputedStyle(signal).animationName==='none','system reduced motion honored');
  }
  window.odcPreferences?.set('motion','off');
  verifyIcons(48);
  check(iconRows().every(a=>a.querySelector('.sm-ico').dataset.iconFamily==='facility'),'facility branch semantic icons');
  check($('sm-query')===document.activeElement,'focus after selection');
  check($('sm-status').textContent.includes('4,000 matching'),'facility count');
  $('sm-more').click();check(document.querySelectorAll('#sm-results li').length===96,'show more bounded');verifyIcons(96);
  $('sm-query').value='datahall 3999';$('sm-query').dispatchEvent(new Event('input'));
  check(document.querySelectorAll('#sm-results li').length===1,'precise search');
  check(document.querySelector('#sm-results a').pathname==='/data-center-datahall-3999.html','canonical destination');verifyIcons(1);
  $('sm-clear').click();check($('sm-filter').value==='all' && $('sm-query').value==='','clear resets');
  $('sm-query').value='washington';$('sm-query').dispatchEvent(new Event('input'));
  check(document.querySelectorAll('#sm-results li').length===1,'keyword search');
  $('sm-query').value='nonexistentxyz';$('sm-query').dispatchEvent(new Event('input'));
  check(document.querySelectorAll('#sm-results li').length===0 && $('sm-visible').textContent.includes('No matching'),'no results');check(document.querySelectorAll('#sm-results .sm-ico').length===0,'no stale icons');
  $('sm-clear').click();
  $('sm-sort').value='za';$('sm-sort').dispatchEvent(new Event('change'));
  check(document.querySelector('#sm-results strong').textContent==='Washington County','sort descending');
  document.querySelector('[data-core="close"]').click();
  check([...document.querySelectorAll('.sm-core-card')].every(d=>!d.open),'collapse all');
  document.querySelector('[data-core="open"]').click();
  check([...document.querySelectorAll('.sm-core-card')].every(d=>d.open),'expand all');
  check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow '+document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth);
  check(!smErrors.length,'console errors: '+smErrors.join(';'));
  report.textContent='SITEMAP-001 PASS '+innerWidth+'x'+innerHeight+' '+(mobile?'mobile':'desktop')+' '+(fail?'partial, retry, and full':'full')+' sitemap + icon assertions';
 }catch(e){report.textContent='SITEMAP-001 FAIL '+e.message}
});
</script>"""
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        url=urlsplit(self.path); path=url.path; origin='http://127.0.0.1:'+str(self.server.server_port)
        if path=='/sitemap.html':
            page=render().decode('utf8')
            # Exercise older shell bridge on mobile fixture by removing only its nav/footer link.
            if 'legacy=1' in url.query:
                page=re.sub(r'<a href="/sitemap.html"(?: aria-current="page")? data-preview-mode=.*?</a>', '',page,count=1,flags=re.S)
                page=page.replace('<a href="/sitemap.html" aria-current="page">Site map</a>','',1)
            self.server.fail_next = "fail=1" in url.query
            payload=page.replace('</head>',TEST+'</head>',1).encode(); kind='text/html'
        elif path=='/sitemap-index.xml':
            payload=('<?xml version="1.0"?><sitemapindex xmlns="'+NS+'">'+''.join('<sitemap><loc>'+origin+row[2]+'</loc></sitemap>' for row in MAPS)+'</sitemapindex>').encode();kind='application/xml'
        elif path in {row[2] for row in MAPS}:
            if path=='/sitemap-sites.xml' and self.server.fail_next:
                self.server.fail_next=False;self.send_error(503);return
            sets={
                '/sitemap-pages.xml':['/','/careers.html','/sitemap.html']+['/guide-'+str(n)+'.html' for n in range(47)],
                '/sitemap-intelligence.xml':['/tools/rack-lab']+['/tools/lab-'+str(n) for n in range(39)],
                '/sitemap-companies.xml':['/operator-'+str(n)+'-data-centers.html' for n in range(150)],
                '/sitemap-places.xml':['/data-centers-in-washington-county.html']+['/data-centers-in-region-'+str(n)+'.html' for n in range(171)],
                '/sitemap-sites.xml':['/data-center-datahall-'+str(n)+'.html' for n in range(4000)]
            }
            # Duplicate same-origin and foreign records must not increase counts.
            locs=[origin+p for p in sets[path]]+[origin+sets[path][0],'https://example.invalid/not-odc']
            payload=('<urlset xmlns="'+NS+'">'+''.join('<url><loc>'+escape(u)+'</loc></url>' for u in locs)+'</urlset>').encode();kind='application/xml'
        elif path.startswith('/static/'):
            f=(ROOT/path.lstrip('/')).resolve()
            if not f.is_relative_to(STATIC.resolve()) or not f.is_file():self.send_error(404);return
            types={'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'}
            payload=f.read_bytes();kind=types.get(f.suffix,'application/octet-stream')
        elif path=='/api/v1/intelligence/pulse':
            payload=b'{"facilities":3630,"rated":102,"skus":40,"jobs":3}';kind='application/json'
        else:
            # Nonessential existing shared-library fixtures; no external network.
            payload=b'{}';kind='application/json'
        self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)

def main():
    edge=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe'
    if not edge.is_file():raise SystemExit('Edge missing')
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        for width,height,query in [(1440,900,''),(390,844,'?legacy=1'),(768,900,'?fail=1')]:
            with tempfile.TemporaryDirectory(prefix='.dot-SITEMAP-001-test-',dir=ROOT,ignore_cleanup_errors=True) as profile:
                cmd=[str(edge),'--headless=new','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--no-first-run','--disable-default-apps','--no-default-browser-check',*(['--force-prefers-reduced-motion'] if width<900 else []),'--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--window-size='+str(width)+','+str(height),'--user-data-dir='+profile,'--virtual-time-budget=18000','--dump-dom','http://127.0.0.1:'+str(server.server_port)+'/sitemap.html'+query]
                result=subprocess.run(cmd,cwd=ROOT,capture_output=True,encoding='utf8',errors='replace',timeout=50)
                match=re.search(r'<p id="sm-test-result">([^<]*)</p>',result.stdout)
                status=unescape(match[1]) if match else 'SITEMAP-001 FAIL no browser test output'
                print(status,flush=True)
                if ' PASS ' not in status:raise SystemExit(1)
    finally:
        server.shutdown();server.server_close()
if __name__=='__main__':main()
