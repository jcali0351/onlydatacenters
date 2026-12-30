"""DOT-007: real widget in an isolated loopback Edge browser using repository data.
No external calls, provider credentials, deployment, installed packages, or active browser sessions.
The temporary profile is created and removed inside the approved checkout.
"""
import csv
import html
import io
import json
import os
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import subprocess
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "data/site"
points = json.loads((SITE / "points.json").read_text(encoding="utf-8"))
pages = json.loads((SITE / "pages.json").read_text(encoding="utf-8"))
summary = json.loads((SITE / "summary.json").read_text(encoding="utf-8"))
ai = json.loads((SITE / "ai.json").read_text(encoding="utf-8"))
features = []
for row in points["rows"]:
    x = dict(zip(points["cols"], row))
    features.append({"type":"Feature","geometry":{"type":"Point","coordinates":[x["lon"],x["lat"]]},
        "properties":{"id":x["id"],"name":x["name"],"state":x["state"],"county":x["county"],
            "country_code":x["cc"],"country":summary["country_names"].get(x["cc"],x["cc"]),
            "nearest_town":x["town"],"status":x["status"],"power_mw":x["power_mw"],
            "page":"https://odcmatrix.com/"+pages["site"].get(x["id"],"site.html?id="+x["id"])}})
geo = json.dumps({"type":"FeatureCollection","updated":summary["updated"],"features":features}).encode()
cols = ["name","owner","country","address","status","power_mw_today","power_mw_planned","it_power_mw","chips","page"]
csvout = io.StringIO()
writer = csv.DictWriter(csvout, fieldnames=cols)
writer.writeheader()
for x in ai:
    writer.writerow(dict(name=x["name"],owner="; ".join(y["name"] for y in x.get("owner",[])),country=x.get("country"),
        address=x.get("address"),status=x.get("status"),power_mw_today=x.get("power_mw"),
        power_mw_planned=x.get("power_mw_planned"),it_power_mw=x.get("it_power_mw"),
        chips="; ".join(x.get("chips_all") or []),page="https://odcmatrix.com/"+pages["site"].get(x["slug"],"ai.html")))
ai_csv = csvout.getvalue().encode()
inventory = {"skus":[{"vendor_name":"Fixture","sku_name":"GB200","category_slug":"compute_rack",
    "lifecycle_status":"planning_scenario","power_kw":120,"cooling_method":"liquid",
    "specs_json":"{}","datasheet_url":None}]}
PAGE = r"""<!doctype html><meta charset="utf-8"><title>ODC DOT-008 isolated preview</title>
<p id="result">DOT-008 RUNNING</p><a data-public="Explore the atlas" href="/map.html"><span>Data center map</span></a>
<script>
document.documentElement.dataset.motion='off';
let calls=[],failGeo=false,browserModel=false,slowModel=false,errors=[];
window.addEventListener('error',e=>errors.push(e.message));
window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
Object.defineProperty(globalThis,'LanguageModel',{configurable:true,value:{
 availability:async()=>browserModel?'available':'unavailable',
 create:async()=>({destroy(){},async *promptStreaming(){yield 'Fixture ';if(slowModel)await new Promise(resolve=>setTimeout(resolve,220));yield 'browser model streamed.'}})
}});

// Speech APIs are mocked, never contact a live provider or capture real audio.
const unsupported=location.search.includes('unsupported=1');
let voices=[],spoken=[],utteranceActive=null,speechCancels=0,speechListeners=[];
let micStarts=0,micStops=0,micAborts=0,micActive=null;
const local={name:'Fixture Local',lang:'en-US',localService:true,default:false};
const remote={name:'Fixture Provider',lang:'en-US',localService:false,default:true};
function voiceList(list){voices=list;for(const fn of speechListeners)fn()}
class FixtureUtterance{constructor(text){this.text=text;this.voice=null}}
const synthMock={
 getVoices:()=>voices,
 addEventListener(event,fn){if(event==='voiceschanged')speechListeners.push(fn)},
 speak(u){utteranceActive=u;spoken.push({text:u.text,voice:u.voice?.name||'browser default'});u.onstart?.()},
 cancel(){speechCancels++;const u=utteranceActive;utteranceActive=null;u?.onerror?.({error:'canceled'})}
};
class FixtureRecognition{
 start(){micStarts++;micActive=this;this.onstart?.()}
 stop(){micStops++;micActive=null;this.onend?.()}
 abort(){micAborts++;micActive=null;this.onend?.()}
 emit(text){this.onresult?.({resultIndex:0,results:[[{transcript:text}]]})}
 fail(error){this.onerror?.({error})}
}
Object.defineProperty(globalThis,'speechSynthesis',{configurable:true,value:unsupported?undefined:synthMock});
Object.defineProperty(globalThis,'SpeechSynthesisUtterance',{configurable:true,value:unsupported?undefined:FixtureUtterance});
Object.defineProperty(globalThis,'SpeechRecognition',{configurable:true,value:unsupported?undefined:FixtureRecognition});
Object.defineProperty(globalThis,'webkitSpeechRecognition',{configurable:true,value:undefined});

const realFetch=window.fetch.bind(window);
window.fetch=(url,opt)=>{calls.push(String(url));if(failGeo&&String(url).includes('data-centers.geojson'))return new Promise(resolve=>setTimeout(()=>resolve(new Response('',{status:503})),250));return realFetch(url,opt)};
</script>
<script src="/static/dot/odc-dot.js?v=008"></script>
<script>
(async()=>{
 const result=document.querySelector('#result'),host=document.querySelector('odc-dot'),r=host?.shadowRoot;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const wait=async (fn,label='wait')=>{for(let i=0;i<180;i++){if(fn())return;await new Promise(r=>setTimeout(r,25))}throw Error('fixture wait timed out '+label+' state='+host.dataset.dotState+' phase='+$('#identity small').textContent+' play hidden='+$('#play').hidden)};
 const $=sel=>r.querySelector(sel);
 const say=async q=>{
   const before=$('#thread').querySelectorAll('.assistant').length;
   $('#prompt').value=q;$('#prompt').dispatchEvent(new Event('input',{bubbles:true}));
   $('form').dispatchEvent(new Event('submit',{cancelable:true}));
   await wait(()=>$('#thread').querySelectorAll('.assistant').length>before&&$('form button').getAttribute('aria-label')==='Submit');
   return [...$('#thread').querySelectorAll('.assistant')].at(-1).textContent
 };
 const has=(s,regex,msg)=>check(regex.test(s),msg+': '+s);
 try{
  check(!!r,'widget shadow DOM');$('#launch').click();await wait(()=>$('#tag').textContent==='Guided chat');
  check($('dialog').open,'launch opens real widget');check($('#play').hidden,'reduced-motion hides animation control');
  if(unsupported){
   check($('#voice').disabled&&$('#mic').disabled,'both speech controls disabled on unsupported browser');
   has($('#voiceStatus').textContent,/unavailable/i,'explicit output unsupported');
   has($('#micStatus').textContent,/unavailable/i,'explicit mic unsupported');
   check(spoken.length===0&&micStarts===0,'unsupported browser has no speech activity');
   result.textContent='DOT-008 PASS: unsupported browser speech controls and explicit typed fallback';return
  }
  check(spoken.length===0&&micStarts===0,'opening never speaks or records');
  has($('#micPrivacy').textContent,/browser.*speech provider/i,'microphone provider disclosure');
  has($('#voiceStatus').textContent,/may send reply text/i,'browser voice provider disclosure');
  $('#voice').click();
  check($('#voice').getAttribute('aria-pressed')==='true'&&!$('#voice').disabled&&spoken.length===0,'opt-in enabled even before voices load; no historical replay');

  const initial=calls.length;
  has(await say('48×120 kW'),/5\.76 MW/,'rack arithmetic');
  check(spoken.length===0&&/Waiting for a local/.test($('#voiceStatus').textContent),'async local voice pending');
  voiceList([remote]);check(spoken.length===0,'local-only never sends reply to provider voice');
  voiceList([remote,local]);await wait(()=>spoken.length===1,'late local voice');
  has(spoken[0].text,/5\.76 MW/,'speak only verified current answer');
  check(spoken[0].voice==='Fixture Local'&&host.dataset.dotState==='voice','local voice and speaking animation');
  let cancelled=speechCancels;$('#stopVoice').click();check(speechCancels===cancelled+1&&$('#voice').getAttribute('aria-pressed')==='true','stop reading cancels but preserves opt-in');

  has(await say('what about 96 racks?'),/11\.52 MW/,'contextual arithmetic');
  await wait(()=>spoken.length===2,'second reply');
  has(spoken[1].text,/11\.52 MW/,'exactly one contextual reply spoken');
  cancelled=speechCancels;

  has(await say('with PUE 1.2?'),/13\.824 MW/,'facility PUE arithmetic');
  await wait(()=>spoken.length===3,'third reply');
  check(speechCancels===cancelled+1&&spoken[2].voice==='Fixture Local','new request cancels previous speech');
  has(spoken[2].text,/13\.824 MW/,'new answer spoken once');
  $('#voice').click();check($('#voice').getAttribute('aria-pressed')==='false'&&!utteranceActive,'mute cancels speech');

  check(calls.length===initial,'math performs no fetch');
  document.documentElement.dataset.motion='on';await wait(()=>!$('#play').hidden,'motion on');
  $('#prompt').value='draft';$('#prompt').dispatchEvent(new Event('input',{bubbles:true}));await wait(()=>host.dataset.dotState==='composing','composing');
  failGeo=true;const pending= (say('How many data centers in Loudoun County?'));await wait(()=>host.dataset.dotState==='retrieving','retrieving');has(await pending,/unavailable right now/,'failed source stays honest');await wait(()=>host.dataset.dotState==='error','error');
  document.documentElement.dataset.motion='off';await wait(()=>$('#play').hidden,'motion off');
  failGeo=false;has(await say('How many data centers in Loudoun County?'),/103 mapped data center sites/,'county actual fixture');
  check([...$('#thread').querySelectorAll('a')].some(a=>a.getAttribute('href').includes('data-centers-in-loudoun-county-virginia.html')),'county record link');
  let campus=await say('How much power does Google Pryor North campus use?');has(campus,/facility power estimate: 442 MW/,'facility metric');has(campus,/IT\/computing power estimate: 368 MW/,'IT metric');
  has(await say('and its IT load?'),/368 MW/,'facility context');
  has(await say('How many data centers in Unknown County?'),/could not identify/,'unknown location no stale vendor');
  await say('Compare GB200 racks');has($('#thread').textContent,/Fixture GB200/,'hardware record');
  let county=await say('How many data centers in Loudoun County?');has(county,/103 mapped/,'atlas wins after hardware');check(!county.includes('GB200'),'no stale hardware');
  has(await say('Where do golden mountains float?'),/verified answer/,'unsupported query truthful');
  const priorSpeech=spoken.length;
  voiceList([remote]);$('#voiceSource').value='browser';$('#voiceSource').dispatchEvent(new Event('change',{bubbles:true}));$('#voice').click();
  check(spoken.length===priorSpeech,'browser-default selection does not replay old answer');
  has(await say('48×120 kW'),/5\.76 MW/,'browser voice answer');
  await wait(()=>spoken.length===priorSpeech+1,'provider voice opt-in');
  check(spoken.at(-1).voice==='Fixture Provider','explicit provider voice fallback');
  const failedVoice=utteranceActive;utteranceActive=null;failedVoice?.onerror?.({error:'fixture-error'});has($('#voiceStatus').textContent,/could not be played/,'speech error visible');
  voiceList([]);const fallbackCount=spoken.length;
  has(await say('48x120 kW'),/5\.76 MW/,'explicit fallback with empty voice list');
  await wait(()=>spoken.length===fallbackCount+1,'browser default empty voice list');
  check(spoken.at(-1).voice==='browser default','browser default remains usable while voice list is empty');
  $('#voice').click();$('#voiceSource').value='local';$('#voiceSource').dispatchEvent(new Event('change',{bubbles:true}));voiceList([]);

  // Dictation: real widget behavior with a fake browser recognition object, never mic hardware.
  const previousUsers=$('#thread').querySelectorAll('.user').length;
  $('#prompt').value='';$('#mic').click();check(micStarts===1&&$('#mic').getAttribute('aria-pressed')==='true'&&host.dataset.dotState==='listening','push-to-talk starts only by click and reacts');
  let rec=micActive;rec.emit('48 racks at 120 kW');check($('#prompt').value==='48 racks at 120 kW'&&$('#thread').querySelectorAll('.user').length===previousUsers,'transcript enters composer and is not submitted');
  $('#mic').click();check(micStops===1&&$('#mic').getAttribute('aria-pressed')==='false'&&/Transcript ready/.test($('#micStatus').textContent),'explicit finish and transcript retained');
  $('#prompt').value='';$('#mic').click();rec=micActive;rec.fail('not-allowed');check($('#mic').getAttribute('aria-pressed')==='false'&&/permission was denied/.test($('#micStatus').textContent),'permission error explicit');
  $('#mic').click();rec=micActive;rec.fail('no-speech');has($('#micStatus').textContent,/No speech/,'no speech error');
  $('#mic').click();rec=micActive;rec.fail('network');has($('#micStatus').textContent,/network error/,'network error');
  $('#mic').click();rec=micActive;const beforeAbort=micAborts;$('#design').click();check(micAborts===beforeAbort+1&&!micActive,'switching tab aborts microphone');
  const oldPrompt=$('#prompt').value;rec.emit('late transcript');check($('#prompt').value===oldPrompt,'late recognition result ignored after tab switch');
  $('#chat').click();$('#prompt').value='';$('#mic').click();rec=micActive;
  const hiddenAbort=micAborts;Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));
  check(micAborts===hiddenAbort+1&&!micActive,'hidden page immediately aborts microphone');
  Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));
  $('#mic').click();rec=micActive;rec.emit('48×120 kW');
  const beforeSubmitAbort=micAborts;has(await say($('#prompt').value),/5\.76 MW/,'user explicitly submits dictation');check(micAborts===beforeSubmitAbort+1&&!micActive,'submit aborts active microphone');

  $('#design').click();$('#prompt').value='64 racks in 8 rows at 20 kW per rack';$('form').dispatchEvent(new Event('submit',{cancelable:true}));has($('#it').textContent,/1,280 kW/,'Hall Studio preserved');
  $('#labs').click();check($('#labBody').querySelectorAll('.experiment').length>=7,'labs menu works');[...$('#labBody').querySelectorAll('.experiment')].find(b=>b.textContent.startsWith('Thermal')).click();check(!!$('#outage'),'thermal lab loaded');$('#outage').click();check(!!$('#balance').textContent,'lab responds');
  $('#find').click();$('#prompt').value='atlas';$('#prompt').dispatchEvent(new Event('input',{bubbles:true}));has($('#results').textContent,/Data center map/,'research tab works');
  $('#chat').click();browserModel=true;$('#chat').click();await wait(()=>$('#tag').textContent==='On-device AI');
  has(await say('Explain a fictional thought experiment'),/Fixture browser model streamed/,'local model streaming preserved');
  voiceList([local]);$('#voice').click();slowModel=true;const stoppedCount=spoken.length;
  const interrupted=say('Explain another fictional thought experiment');await wait(()=>host.dataset.dotState==='streaming','streaming before stop');
  $('form').dispatchEvent(new Event('submit',{cancelable:true}));has(await interrupted,/Stopped/,'stop response interrupts streaming');
  check(spoken.length===stoppedCount&&!utteranceActive,'stopped response cannot be spoken');
  slowModel=false;$('#voice').click();voiceList([]);

  // Turning voice on while waiting for local voices must not speak old turns after clearing.
  $('#voice').click();const staleCount=spoken.length;
  has(await say('48×120 kW'),/5\.76 MW/,'answer while local speech pending');
  $('#clear').click();voiceList([local]);check(spoken.length===staleCount,'clear cancels queued speech; late voice load does not replay');
  check($('#thread').querySelectorAll('.user').length===0,'clear chat');
  $('#mic').click();let closingRecognition=micActive;const closeAbort=micAborts;
  $('#close').click();check(!$('dialog').open&&!micActive&&micAborts===closeAbort+1,'close instantly aborts microphone');
  const closedText=$('#prompt').value;closingRecognition.emit('late closed transcript');check($('#prompt').value===closedText,'late microphone result ignored after close');
  check(!utteranceActive,'closed widget has no speech activity');

  check(errors.length===0,'runtime errors: '+errors.join('; '));
  result.textContent='DOT-008 PASS: original 21 widget checks plus opt-in voice, delayed local voices, provider gating, single final reply, interruption, speech error, dictation transcript, no auto-send, permission/no-speech/network, tab/submit/clear/close cleanup and listening/speaking states, browser-default-without-voices, hidden-page and stopped-response cleanup';
 }catch(e){result.textContent='DOT-008 FAIL: '+e.message+' | errors: '+errors.join('; ')}
})()
</script>"""
ASSETS = {"/static/dot/odc-dot.js":("application/javascript",ROOT/"static/dot/odc-dot.js"),
          "/static/dot/odc-dot.css":("text/css",ROOT/"static/dot/odc-dot.css")}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        path=self.path.split("?")[0]
        if path in ASSETS:
            content_type,p=ASSETS[path];payload=p.read_bytes()
        elif path=="/downloads/data-centers.geojson": content_type,payload="application/json",geo
        elif path=="/downloads/ai-campuses.csv": content_type,payload="text/csv",ai_csv
        elif path=="/tech/hardware": content_type,payload="text/html",("<script id='inventory' type='application/json'>"+json.dumps(inventory)+"</script>").replace("id='inventory' type='application/json'",'id="inventory" type="application/json"').encode()
        elif path=="/fixture": content_type,payload="text/html",PAGE.encode()
        else:
            self.send_error(404);return
        self.send_response(200);self.send_header("Content-Type",content_type+"; charset=utf-8")
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; font-src 'self'; object-src 'none'")
        self.send_header("Content-Length",str(len(payload)));self.end_headers();self.wfile.write(payload)

def main():
    edge=Path(os.environ.get("ProgramFiles(x86)","C:/Program Files (x86)"))/"Microsoft/Edge/Application/msedge.exe"
    if not edge.is_file(): raise SystemExit("Local Edge unavailable; use an installed browser harness")
    server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with tempfile.TemporaryDirectory(prefix=".dot-DOT-008-test-",dir=ROOT) as profile:
            cmd=[str(edge),"--headless=new","--disable-gpu","--disable-background-networking",
                 "--disable-component-update","--disable-sync","--disable-extensions","--no-first-run",
                 "--disable-default-apps","--no-default-browser-check","--disable-domain-reliability",
                 "--disable-features=OptimizationHints,MediaRouter,Translate","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
                 "--window-size=1280,900","--user-data-dir="+profile,"--virtual-time-budget=35000","--dump-dom",
                 "http://127.0.0.1:"+str(server.server_port)+"/fixture"]
            proc=subprocess.run(cmd,cwd=ROOT,capture_output=True,encoding="utf-8",errors="replace",timeout=70)
            import re
            match=re.search(r'<p id="result">([^<]*)</p>',proc.stdout)
            result=html.unescape(match.group(1)) if match else "DOT-008 FAIL: no result from headless browser"
            print(result)
            if "PASS" not in result:
                if proc.returncode: print("Browser exit:",proc.returncode)
                raise SystemExit(1)
            second=subprocess.run(cmd[:-1]+[cmd[-1]+"?unsupported=1"],cwd=ROOT,capture_output=True,encoding="utf-8",errors="replace",timeout=70)
            match=re.search(r'<p id="result">([^<]*)</p>',second.stdout)
            result=html.unescape(match.group(1)) if match else "DOT-008 FAIL: no unsupported-browser result"
            print(result)
            if "PASS: unsupported browser" not in result: raise SystemExit(1)
    finally:
        server.shutdown();server.server_close()
if __name__=="__main__":main()
