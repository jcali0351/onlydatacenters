"""FORUM-001: actual forum JS/CSS in isolated loopback Edge; no accounts or posts.
Fixture mirrors wave8_forum.py's rendered structure and stable topic slugs. A synthetic
accepted blockquote is solely for testing display metadata; it never enters a database.
No external calls or installed Python dependencies. Temporary profile stays in checkout.
"""
import html
import os
import re
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[3]
FORUM = ROOT / 'intelligence/forum'
CHANNELS = {'field-intel':'Field intel','grid-silicon':'Grid & silicon','law-civic':'Law & civic','careers-trades':'Careers & trades'}
TOPICS = [
 ('radar','field-intel','Sentinel-1','How would you verify a new building from orbit?'),
 ('shake','field-intel','USGS','Did a nearby earthquake affect a campus?'),
 ('sag','grid-silicon','Power quality','Can a longer buffer prevent a transfer?'),
 ('thermal','grid-silicon','Rack cooling','What buys a rack more time after a pump trip?'),
 ('cost','law-civic','FERC','Who carries the cost of unused capacity?'),
 ('minutes','law-civic','Public records','Which records would settle a zoning dispute?'),
 ('shift','careers-trades','Operations','How do you compare two shift offers?'),
 ('training','careers-trades','Apprenticeships','What skills bridge a trade and a commissioning role?')]
TEST = r"""
<script>
window.fixtureErrors=[];
window.addEventListener('error',e=>fixtureErrors.push(e.message));
window.addEventListener('unhandledrejection',e=>fixtureErrors.push(String(e.reason)));
document.documentElement.dataset.motion='off';
window.addEventListener('DOMContentLoaded',async()=>{
 const result=document.querySelector('#result');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const $=s=>document.querySelector(s);
 const rows=[...document.querySelectorAll('article.topic')];
 const path=location.pathname,q=new URLSearchParams(location.search).get('q');
 const stable=rows.length;
 try{
  check(document.body.classList.contains('forum-signal-deck'),'enhanced theme active');
  check($('.bar b').textContent===String(stable),'server count remains accurate immediately');
  check($('#forum-topic-feed').tabIndex===-1&&$('.forum-skip').getAttribute('href')==='#forum-topic-feed','keyboard skip target');
  check($('.forum-hero-actions .join')&&$('.forum-browse'),'join and browse above topics');
  const join=$('.join').getBoundingClientRect(),kicker=$('.lead small').getBoundingClientRect();
  check(join.top>=kicker.bottom,'join must not overlap eyebrow');
  check(document.documentElement.scrollWidth<=innerWidth,'no horizontal overflow '+innerWidth+' / '+document.documentElement.scrollWidth);
  check($('.forum-feed-status').textContent.includes(stable+' '+(stable===1?'topic':'topics')),'truthful result status');
  for(const row of rows){
   const published=row.querySelectorAll('.thread > blockquote').length;
   check(row.querySelector('.forum-reply-count').textContent.startsWith(published+' published'),'fictional replies excluded');
   check(row.querySelector('.forum-permalink').href.endsWith('/forum/'+[...row.classList].find(c=>c!=='topic')+'#'+row.id),'unfiltered channel permalink');
   check(row.querySelector('.forum-evidence a')&&row.querySelector('.forum-evidence-label'),'source rail preserved');
   check(row.querySelector('.sample summary').textContent.includes('fictional profiles'),'sample explicitly labeled');
   const rect=row.querySelector('.discussion > summary').getBoundingClientRect();
   check(rect.height<=118,'compact topic height '+rect.height);
   if(!row.querySelector('.discussion').open)check(row.getBoundingClientRect().height<=120,'shared kinetic CSS must not inflate topic padding');
   check(getComputedStyle(row.querySelector('.discussion > summary')).transitionDuration==='0s','motion-off summary transitions');
   if(row.id==='sag'){
    check(row.querySelector('.forum-reply-date')?.dateTime==='2026-12-30T14:45:00.000Z','accepted reply last activity UTC');
   }else check(!row.querySelector('.forum-reply-date'),'no false activity');
  }
  if(!q&&path==='/forum'){
   check(rows.length===8&&document.querySelectorAll('.forum-channel-count').length===5,'unfiltered channel counts');
   const count=[...document.querySelectorAll('.forum-channel-count')].map(x=>x.textContent).join(',');
   check(count==='8,2,2,2,2','actual channel tally '+count);
   const row=$('#sag');row.querySelector('.discussion').open=true;
   const draft=row.querySelector('textarea');draft.value='Fixture only draft';draft.dispatchEvent(new Event('input'));
   row.querySelector('[data-save]').click();
   check(localStorage.getItem('odc.forum.draft.sag')==='Fixture only draft','draft remains browser local');
   check(row.querySelector('output').textContent.includes('this browser only'),'local draft status');
   localStorage.removeItem('odc.forum.draft.sag');
  }else check(!$('.forum-channel-count'),'filtered results do not imply global counts');
  if(path.endsWith('/grid-silicon')&&!q){
   check(rows.length===2&&$('#sag .discussion').open,'direct stable hash opens matching topic');
  }
  if(q==='pump')check(rows.length===1&&rows[0].id==='thermal','search fixture result');
  if(q==='empty')check(rows.length===0&&$('.feed>section').textContent.includes('No topics matched'),'empty state preserved');
  await new Promise(r=>setTimeout(r,620));
  check($('.bar b').textContent===String(stable),'count does not animate through false results');
  check(fixtureErrors.length===0,'runtime errors: '+fixtureErrors.join('; '));
  result.textContent='FORUM-001 PASS '+innerWidth+'x'+innerHeight+' '+path+(q?'?q='+q:'')+' topics='+stable;
 }catch(e){result.textContent='FORUM-001 FAIL '+innerWidth+'x'+innerHeight+': '+e.message+' | '+fixtureErrors.join('; ')}
});
</script>"""

def card(row):
    slug,channel,anchor,question=row
    published='''<blockquote><small>Fixture Reader · 2026-12-30 14:45:00 UTC</small><p>Isolated accepted example only.</p><div class="stamp">SHA-256 sample</div></blockquote>''' if slug=='sag' else ''
    return f'''<article id="{slug}" class="topic {channel}"><details class="discussion"><summary><span class="identity"><svg aria-hidden="true"><path d="M1 1L10 10"/></svg></span><span class="subject"><small>{CHANNELS[channel]} <i></i> {anchor}</small><strong>{question}</strong></span><span class="view">{'1 reply' if published else 'Open topic'}</span><svg class="expand" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="thread"><p>Study prompt for the fixture.</p><footer><a href="/evidence">Fixture source ↗</a><a href="/study">Fixture ODC study →</a></footer><details class="sample"><summary>Sample conversation · fictional profiles</summary><div class="exchange"><span class="avatar">F</span><div><strong>Fictional Profile</strong><small>Example</small><p>Not a published reply.</p></div></div></details>{published}<details><summary>Write a response</summary><label>Draft · 12 to 2,500 characters<textarea maxlength="2500" rows="5"></textarea></label><button type="button" data-save>Save on device</button><button type="button" data-clear>Clear</button><button type="button" data-post>Verify &amp; submit for review</button><output aria-live="polite"></output></details></div></details></article>'''

def page(path, query):
    channel=path.removeprefix('/forum').strip('/')
    rows=[r for r in TOPICS if not channel or r[1]==channel]
    if query=='pump': rows=[r for r in rows if r[0]=='thermal']
    elif query=='empty': rows=[]
    links=''.join(f'<a href="/forum{"/"+c if c else ""}"'+(' aria-current="page"' if c==channel else '')+f'>{label}</a>' for c,label in {'':'All topics',**CHANNELS}.items())
    cards=''.join(card(row) for row in rows) or '<p>No topics matched. Try a shorter phrase or <a href="/forum">clear the filters</a>.</p>'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Forum fixture</title><link rel="stylesheet" href="/forum-assets/forum.css"><link rel="stylesheet" href="/static/css/odc-busbar.css"><link rel="stylesheet" href="/static/css/odc-kinetic.css"><link rel="stylesheet" href="/static/css/odc-heroes.css"><script defer src="/forum-assets/forum.js"></script>{TEST}</head><body><main><div class="lead odc-forum-film"><video muted loop playsinline preload="none" aria-hidden="true"></video><button class="odc-play">Pause</button><div class="width"><a class="join" href="#join-guide">Join the forum</a><small>ODC Matrix / Community</small><h1>Data center forum</h1><p>Discuss site plans, power, cooling and careers.</p></div></div><div class="width layout"><div class="side"><nav aria-label="Channels"><h2>Channels</h2>{links}</nav><aside id="join-guide"><h2>Join the conversation</h2><p>Read freely. Create a passkey to reply under a public screen name. Tenshi reviews submissions before publication.</p><button id="join">Create a passkey</button><output id="member"></output><details><summary>Posting rules and privacy</summary><p>Cite sources.</p></details><a class="modlink" href="#moderation">Moderator access</a></aside></div><div class="feed"><div class="bar"><h2>{CHANNELS.get(channel,'All topics')} <b>{len(rows)}</b></h2><form role="search"><input name="q" type="search" aria-label="Search this channel" value="{html.escape(query)}"><button aria-label="Search">Search</button></form></div><section>{cards}</section><div class="endbar"><p>Opening questions by ODC Matrix. Sample conversations use fictional profiles.</p><button id="print">Print archive</button></div></div></div><div class="width"><details id="moderation"><summary>Moderator access</summary><button id="review">Open review queue</button><details id="setup"><summary>First-time setup</summary><input id="invite" type="file"><button id="enroll">Create passkey</button></details><output id="review-note"></output><div id="queue"></div></details></div><p id="result">FORUM-001 RUNNING</p></main></body></html>'''

ASSETS={'/forum-assets/forum.js':('application/javascript',FORUM/'static/forum.js'),
 '/forum-assets/forum.css':('text/css',FORUM/'static/forum.css'),
 '/static/css/odc-busbar.css':('text/css',ROOT/'static/css/odc-busbar.css'),
 '/static/css/odc-kinetic.css':('text/css',ROOT/'static/css/odc-kinetic.css'),
 '/static/css/odc-heroes.css':('text/css',ROOT/'static/css/odc-heroes.css')}
class Handler(BaseHTTPRequestHandler):
    posts=0
    def log_message(self,*_): pass
    def do_POST(self):
        type(self).posts+=1
        self.send_error(403)
    def do_GET(self):
        url=urlsplit(self.path)
        if url.path in ASSETS:
            kind,file=ASSETS[url.path];payload=file.read_bytes()
        elif url.path in ['/forum','/forum/grid-silicon']:
            kind='text/html';payload=page(url.path,parse_qs(url.query).get('q',[''])[0]).encode()
        else:
            self.send_error(404);return
        self.send_response(200)
        self.send_header('Content-Type',kind+'; charset=utf-8')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'; object-src 'none'; connect-src 'self'; img-src 'self' data:; font-src 'self'")
        self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)

# Use the installed Node runtime's built-in WebSocket for precise CDP viewports;
# headless window sizing alone is clamped by Chromium's minimum window width.
CDP = r"""
(async()=>{
 const [port,base]=process.argv.slice(1);
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const target=pages.find(p=>p.type==='page');
 if(!target)throw Error('No isolated preview page');
 const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map();let seq=0;
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);const job=pending.get(msg.id);if(job){pending.delete(msg.id);msg.error?job.reject(Error(msg.error.message)):job.resolve(msg.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 await call('Page.enable');
 const cases=[[390,844,'/forum'],[768,1024,'/forum'],[1440,900,'/forum'],[390,844,'/forum/grid-silicon#sag'],[768,1024,'/forum?q=pump'],[390,844,'/forum?q=empty']];
 try{
  for(const [width,height,route] of cases){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=768,screenWidth:width,screenHeight:height});
   await call('Page.navigate',{url:base+route});
   let value;
   for(let i=0;i<120;i++){
    const result=await call('Runtime.evaluate',{expression:'({url:location.href,width:innerWidth,height:innerHeight,result:document.querySelector("#result")?.textContent})',returnByValue:true});
    value=result.result?.value;
    if(value?.url===base+route&&/FORUM-001 (PASS|FAIL)/.test(value.result||''))break;
    await sleep(100);
   }
   console.log('Requested '+width+'x'+height+': '+(value?.result||'No result'));
   if(value?.width!==width||value?.height!==height||!value?.result?.startsWith('FORUM-001 PASS'))throw Error('Fixture/viewport assertion: '+JSON.stringify(value));
  }
 }finally{ws.send(JSON.stringify({id:++seq,method:'Browser.close'}));ws.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
"""

def main():
    import time
    edge=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe'
    if not edge.is_file(): raise SystemExit('Installed Edge unavailable')
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with tempfile.TemporaryDirectory(prefix='.dot-FORUM-001-test-',dir=ROOT) as profile:
            cmd=[str(edge),'--headless=new','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--no-first-run','--disable-default-apps','--no-default-browser-check','--disable-domain-reliability','--disable-features=OptimizationHints,MediaRouter,Translate','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank']
            browser=subprocess.Popen(cmd,cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            try:
                portfile=Path(profile)/'DevToolsActivePort'
                for _ in range(100):
                    if portfile.is_file():break
                    if browser.poll() is not None:raise RuntimeError('Isolated Edge exited')
                    time.sleep(.1)
                port=portfile.read_text().splitlines()[0]
                proc=subprocess.run(['node','-e',CDP,port,'http://127.0.0.1:'+str(server.server_port)],cwd=ROOT,timeout=50)
                if proc.returncode:raise SystemExit(proc.returncode)
            finally:
                try:browser.wait(timeout=8)
                except subprocess.TimeoutExpired:
                    browser.terminate();browser.wait(timeout=8)
        assert Handler.posts==0,'Unexpected POST request'
        print('PASS all six isolated fixture cases at exact CSS viewports; zero POST requests',flush=True)
    finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
