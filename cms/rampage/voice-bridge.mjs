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
const control=globalThis.ODCVoiceCast.create({inventory:[...inventory,welcome,...radio],audioFactory:()=>new Audio(),baseUrl:new URL("cast/",location.href).href,onCaption:c=>{caption.hidden=!c;caption.textContent=c?c.subtitle+(c.zh?" · "+c.zh:""):"";}});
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
