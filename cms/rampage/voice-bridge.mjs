import "./voice-cast.js";
import radio from "./voice-radio.mjs";
import inventory from "./voice-data.mjs";
const caption=document.createElement("div");caption.id="odc-voice-caption";caption.setAttribute("role","status");caption.setAttribute("aria-live","polite");caption.hidden=true;
Object.assign(caption.style,{position:"fixed",zIndex:"30",bottom:"18%",left:"50%",transform:"translateX(-50%)",maxWidth:"min(80vw,560px)",padding:"8px 12px",borderRadius:"8px",background:"#06141eeb",color:"#eaf9ff",textAlign:"center",font:"600 14px system-ui",pointerEvents:"none"});
document.body.append(caption);
function fitCaption(){
 const mobile=innerWidth<640||innerHeight<520;
 caption.style.bottom=mobile?"39%":"18%";
 caption.style.width=mobile?"min(78vw,420px)":"auto";
}
fitCaption();
addEventListener("resize",fitCaption);
const welcome={id:"jh-j007",asset:"voice/jh-j007.wav",subtitle:"Welcome to Total Demolition."};
let greeted=false;
const community=[
 {
  "id": "community-01",
  "asset": "voice/community-01.wav",
  "subtitle": "We need more transparency!",
  "sha256": "bd7188d340525e1c19e05e6eba277a52d690ee84a6ea112ca5b584802c5f8971",
  "language": "zh-CN",
  "zh": "我们需要更多的透明度！"
 },
 {
  "id": "community-02",
  "asset": "voice/community-02.wav",
  "subtitle": "How much electricity will this data center use?",
  "sha256": "65ae7248e67176c9a22005b87b67eebe96cb24fd046ae828af6ece6e0ab176e1",
  "language": "zh-CN",
  "zh": "这个数据中心到底要用多少电？"
 },
 {
  "id": "community-03",
  "asset": "voice/community-03.wav",
  "subtitle": "Listen to the community!",
  "sha256": "65d5f97efa98930d1f4ea62316bd9582059eddeee7fc0a5eb441a5c4e87ef830",
  "language": "zh-CN",
  "zh": "请听听社区居民的声音！"
 },
 {
  "id": "community-04",
  "asset": "voice/community-04.wav",
  "subtitle": "People before technology!",
  "sha256": "892639c007de8e9cbfb27ee2accabe220f71b4cdc09183f05c6ed392b768400a",
  "language": "zh-CN",
  "zh": "我们应该把人放在技术之前！"
 },
 {
  "id": "community-05",
  "asset": "voice/community-05.wav",
  "subtitle": "AI is taking our jobs!",
  "sha256": "de80c3362369cef67e8a86748365242cfc2d945777cd6d726be44e25d6f2b60e"
 },
 {
  "id": "community-06",
  "asset": "voice/community-06.wav",
  "subtitle": "We don’t want another data center!",
  "sha256": "20a6db7ac3ba121adf9a78d908dab4c28901334c9e975314b226d121875a9d87"
 },
 {
  "id": "community-07",
  "asset": "voice/community-07.wav",
  "subtitle": "People before processors!",
  "sha256": "b96b8bd9c6139d6f41fccc915c7b0727536541b0a4e9f1af60da2be066fc981b"
 },
 {
  "id": "community-08",
  "asset": "voice/community-08.wav",
  "subtitle": "Our town isn’t your server farm!",
  "sha256": "f1f68c22cb25053f70676126df28bde292522dab2daeec37e3c420fd1f35a260"
 },
 {
  "id": "community-09",
  "asset": "voice/community-09.wav",
  "subtitle": "Oh great, more blinking lights.",
  "sha256": "14d99c7e2f627b556fc9b7bc0fd83818c85ed547ffeec65e21e0ba43fee5219e"
 },
 {
  "id": "community-10",
  "asset": "voice/community-10.wav",
  "subtitle": "Can your fancy AI pay my electric bill?",
  "sha256": "5f10674c323ed91cbb64809c92646c8b84b855c385a58d6cb6db8a5764c9833d"
 },
 {
  "id": "community-11",
  "asset": "voice/community-11.wav",
  "subtitle": "Another server hall? You’ve got to be kidding me.",
  "sha256": "19eee479e3eeb038933a312f7eb1780e02c551d7f7606bfca9bb0751c4b623a0"
 },
 {
  "id": "community-12",
  "asset": "voice/community-12.wav",
  "subtitle": "I liked this neighborhood before everything needed a GPU.",
  "sha256": "1cffe0e50575ebb4d037570de8a2cb8822688b626d60b20a90d80becbf177d8c"
 },
 {
  "id": "community-13",
  "asset": "voice/community-13.wav",
  "subtitle": "Where’s all that water coming from?",
  "sha256": "5f4d9289fb667c41ce31c6b4259a184c21182a2a3220a1ba6c957c6cc254c7e5"
 },
 {
  "id": "community-14",
  "asset": "voice/community-14.wav",
  "subtitle": "Who pays for the power?",
  "sha256": "ef626cf138c5ef6fcb03ac6c5e7ad2b8446c6962f945fd07e8a841ef61f13d44"
 },
 {
  "id": "community-15",
  "asset": "voice/community-15.wav",
  "subtitle": "Save our town, not your machines!",
  "sha256": "b412154847770b14c4d51c6b7f0ff06fce6db1a2f2f8ce66094800949d594066"
 },
 {
  "id": "community-16",
  "asset": "voice/community-16.wav",
  "subtitle": "Show us what this thing actually consumes!",
  "sha256": "ce968ce17e2a12748e83d4b791cb04dbdc4eba123b7c2e53823fdd520950f7d1"
 },
 {
  "id": "community-17",
  "asset": "voice/community-17.wav",
  "subtitle": "No more AI! No more AI!",
  "sha256": "9d8a357cc81bf92c72dd394bdf6d178ec59810c02dfa6f1d18f889d4e4316269"
 },
 {
  "id": "community-18",
  "asset": "voice/community-18.wav",
  "subtitle": "People first! People first!",
  "sha256": "de977e3e5690c9fca2f603f07347c85a8e4c9b558d0233bcb5c56402ad8e3eb5"
 },
 {
  "id": "community-19",
  "asset": "voice/community-19.wav",
  "subtitle": "Power to the people, not the processors!",
  "sha256": "3bc4aedda689f0c633268b31ba8df65a9b8f6c2ea35b98055c95ccfe132f33d8"
 },
 {
  "id": "community-20",
  "asset": "voice/community-20.wav",
  "subtitle": "I hate artificial intelligence.",
  "sha256": "902a96db1c6bf1431d8bc6ea7714780d549cd7c4f594f276320e8972c7a6f7f0"
 }
];
// Interleave the four voices. Keep the controller's 30 s per-speaker limit.
const order=[19,0,8,12,4,1,9,13,5,2,10,14,6,3,11,15,7,16,17,18];
let communityIndex=0,communityNext=0;
const control=globalThis.ODCVoiceCast.create({inventory:[...inventory,welcome,...radio,...community],audioFactory:()=>new Audio(),baseUrl:new URL("cast/",location.href).href,onCaption:c=>{caption.hidden=!c;caption.textContent=c?c.subtitle+(c.zh?" · "+c.zh:""):"";}});
const greeting={id:"victor-greeting",asset:"voice/victor-greeting.wav",subtitle:"Hey, you want to buy some GPUs?"};
const vendor=globalThis.ODCVoiceCast.create({inventory:[greeting],audioFactory:()=>new Audio(),baseUrl:new URL("cast/",location.href).href});
let nextGreeting=0;
export function tradeVoice(dialog){
 if(!dialog){vendor.stop();return}
 const now=performance.now();
 if(now<nextGreeting)return;
 const line=document.createElement("div");
 line.setAttribute("role","status");line.style.cssText="color:#abeafe;font:14px system-ui";
 line.textContent=greeting.subtitle;
 dialog.querySelector("h2")?.after(line);
 if(!enabled())return;
 nextGreeting=now+30000;
 control.stop();
 void vendor.offer(greeting.id,"victor");
}
let options={opted:false,running:false,volume:0},elapsed=0,cursor=0;
export function voiceSync(s){options={...options,...s};if(s.running===true)closeRadio();if(!enabled()){clearLines();if(document.hidden||!options.opted||!options.volume)silence()}vendor.settings({...options,visible:!document.hidden});control.settings({...options,visible:!document.hidden});
 if(!greeted && s.running===true && options.opted && options.volume>0 && !document.hidden){
  greeted=true;nextLine=performance.now()+4650;
  void control.offer(welcome.id,"john-h");
 }
}
export function voiceStop(){voiceSync({running:false});}
document.addEventListener("visibilitychange",()=>voiceSync({}));
window.addEventListener("pagehide",()=>{silence();voiceStop()});
export function voiceAmbient(dt,people,me,campaign){if(!options.running||!options.opted||!options.volume||document.hidden)return;if(vendor.playing||campaignRadio(campaign))return;elapsed+=dt;if(elapsed<2||!people.length)return;elapsed=0;
 const now=performance.now();
 if(document.querySelector("#victor[open]")||control.playing||now<nextLine)return;
 if(now>=communityNext){
  for(let j=0;j<people.length;j++){
   const p=people[(cursor+j)%people.length];
   if(!p.pro||p.st!=="idle"||Math.hypot(p.x-me.x,p.z-me.z)>10)continue;
   const clip=community[order[communityIndex]];
   cursor=(cursor+j+1)%people.length;
   communityNext=now+12000;
   void control.offer(clip.id,"folk-"+p.role+"-"+(p.i+1)).then(ok=>{
    if(ok)communityIndex=(communityIndex+1)%order.length;
    else communityNext=performance.now()+1800;
   });
   return;
  }
 }
 for(let j=0;j<people.length;j++){const p=people[(cursor+j)%people.length];if(p.st!=="idle"||Math.hypot(p.x-me.x,p.z-me.z)>12)continue;const id=control.folk(p.role,p.i);if(!id)continue;cursor=(cursor+j+1)%people.length;nextLine=Math.max(nextLine,performance.now()+4650);void control.offer(id,"folk-"+p.role+"-"+(p.i+1));break;}
}
// Explicit fictional presentation cue only; not connected to behavior or inferred identity.
export function voicePresentation(role,speaker){if(vendor.playing||lines.length)return Promise.resolve(false);const id=control.roleCue(role);if(id&&!control.playing)nextLine=performance.now()+4650;return id?control.offer(id,speaker):Promise.resolve(false);}

const menu=document.getElementById("menu");
const sound=document.getElementById("oSound"),volume=document.getElementById("oVol");
const button=document.createElement("button");
button.type="button";
button.id="campaign-radio";
button.textContent="Campaign Radio";
button.setAttribute("aria-controls","radio-panel");
button.setAttribute("aria-expanded","false");
const box=document.createElement("section");
box.id="radio-panel";
box.setAttribute("aria-label","Campaign Radio");
box.hidden=true;
box.style.cssText="padding:14px;border:1px solid #507186;background:#071729f5;border-radius:8px;max-width:100%;box-sizing:border-box";
const label=document.createElement("div");
label.style.cssText="font:700 12px/1.4 system-ui;letter-spacing:1.4px;color:#77dcff";
const text=document.createElement("p");
text.style.cssText="font:600 16px/1.45 system-ui;margin:6px 0 12px;max-width:60ch;color:white";
text.setAttribute("role","status");
const actions=document.createElement("div");
actions.style.cssText="display:flex;flex-wrap:wrap;gap:6px";
const status=document.createElement("span");
status.setAttribute("role","status");
status.style.cssText="display:block;font:14px/1.5 system-ui;color:#b4d5e9;margin-top:6px";
box.append(label,text,actions,status);
const buttons=[button];
function key(title,fn){
 const el=document.createElement("button");
 el.type="button";el.textContent=title;el.onclick=fn;actions.append(el);buttons.push(el);return el;
}
let selected=0,player=null;
function show(){
 const line=radio[selected].subtitle,at=line.indexOf(": ");
 label.textContent="CAMPAIGN RADIO   /   "+(selected+1)+" of "+radio.length+"   /   "+line.slice(0,at);
 text.textContent=line.slice(at+2);
}
function silence(){
 const old=player;player=null;
 if(old){old.onended=old.onerror=null;old.pause();old.removeAttribute("src");old.load()}
 play.textContent="Play";all.textContent="Play all";status.textContent="";
}
function playable(){
 return !document.hidden&&!menu.hidden&&!box.hidden&&sound.checked&&Number(volume.value)>0;
}
function playLine(series){
 silence();show();
 if(!playable()){status.textContent="Turn on Sound and raise Volume to listen.";return}
 const a=player=new Audio();
 const fail=()=>{if(player===a){silence();status.textContent="Clip unavailable. Try again or choose Next."}};
 a.volume=Number(volume.value)/100;
 a.onended=()=>{
  if(a!==player)return;
  silence();
  if(series&&selected+1<radio.length&&playable()){selected++;playLine(true)}
 };
 a.onerror=fail;
 a.src=new URL("cast/"+radio[selected].asset,location.href).href;
 (series?all:play).textContent="Stop";
 status.textContent=series?"Playing the campaign story":"Playing this line";
 a.play().catch(fail);
}
function change(n){silence();selected=(selected+n+radio.length)%radio.length;show()}
key("Previous",()=>change(-1));
const play=key("Play",()=>play.textContent==="Stop"?silence():playLine(false));
key("Next",()=>change(1));
const all=key("Play all",()=>{if(all.textContent==="Stop")silence();else{selected=0;playLine(true)}});
function closeRadio(){silence();box.hidden=true;button.setAttribute("aria-expanded","false")}
key("Close",()=>{closeRadio();button.focus()});
for(const b of buttons)b.style.cssText="font:600 15px system-ui;border:1px solid #577b91;color:#f5fcff;background:#142e42;padding:8px 12px;min-height:44px;border-radius:6px;touch-action:manipulation";
play.style.background="#096083";
button.onclick=()=>{
 if(!box.hidden){closeRadio();return}
 show();box.hidden=false;button.setAttribute("aria-expanded","true");play.focus();box.scrollIntoView({block:"nearest"});
};
box.addEventListener("keydown",e=>{if(e.key==="Escape"){closeRadio();button.focus()}});
menu.querySelector(".opts").append(button);
menu.querySelector(".opts").after(box);
menu.addEventListener("click",e=>{if(!box.hidden&&e.target.closest("button")&&!buttons.includes(e.target.closest("button")))closeRadio()},true);
volume.addEventListener("input",()=>{if(player){if(playable())player.volume=Number(volume.value)/100;else silence()}});
sound.addEventListener("change",()=>{if(!sound.checked)silence()});

// Story beats are ephemeral. Never carry a call across pause, hide, or a new session.
const lines=[],heard=new Set();
let nextLine=0,site=null,raid=false,fault=false,warn=false;
function clearLines(){lines.length=0;site=null}
function enabled(){return options.running&&options.opted&&options.volume>0&&!document.hidden}
function queue(...codes){
 if(!enabled())return;
 for(const code of codes){
  if(heard.has(code)||lines.some(q=>q.code===code))continue;
  if(lines.length<4)lines.push({code,until:performance.now()+20000});
 }
}
export function voiceScene(event,detail){
 switch(event){
  case "opening": queue("j038","o001","d007");break;
  case "M01": queue("j026");break;
  case "M01-done": queue("j019");break;
  case "M02": queue("d006");break;
  case "cartridge": queue("d004");break;
  case "M02-done": if(detail==="engineer")queue("e005");queue("j024");break;
  case "denied":queue("j028");break;
  case "fixed":queue("j032");break;
  case "build":queue("c004");break;
  case "contract":
   if(detail===1)queue("r001");
   if(detail===2)queue("r007","r010");
   break;
 }
}
function campaignRadio(s){
 if(!s)return false;
 const bad=s.served+0.05<s.load,soon=s.nextRaid<=20;
 if(site===s){
  if(!warn&&soon)queue("s006");
  if(!raid&&s.raid)queue("s004");
  if(!fault&&bad)queue(s.raid?"s007":"j015");
 }
 site=s;raid=!!s.raid;fault=bad;warn=soon;
 if(!lines.length)return false;
 const now=performance.now();
 if(control.playing||now<nextLine)return true;
 const {code,until}=lines.shift();
 if(now>until)return !!lines.length;
 nextLine=now+4650;
 void control.offer("jh-"+code,"radio-"+code).then(ok=>{if(ok)heard.add(code)});
 return true;
}
