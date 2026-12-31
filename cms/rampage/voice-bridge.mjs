import "./voice-cast.js";
import inventory from "./voice-data.mjs";
const caption=document.createElement("div");caption.id="odc-voice-caption";caption.setAttribute("role","status");caption.setAttribute("aria-live","polite");caption.hidden=true;
Object.assign(caption.style,{position:"fixed",zIndex:"30",bottom:"18%",left:"50%",transform:"translateX(-50%)",maxWidth:"min(80vw,560px)",padding:"8px 12px",borderRadius:"8px",background:"#06141eeb",color:"#eaf9ff",textAlign:"center",font:"600 14px system-ui",pointerEvents:"none"});
document.body.append(caption);
const welcome={id:"jh-j007",asset:"voice/jh-j007.wav",subtitle:"Welcome to Total Demolition."};
let greeted=false;
const control=globalThis.ODCVoiceCast.create({inventory:[...inventory,welcome],audioFactory:()=>new Audio(),baseUrl:new URL("cast/",location.href).href,onCaption:c=>{caption.hidden=!c;caption.textContent=c?c.subtitle+(c.zh?" · "+c.zh:""):"";}});
let options={opted:false,running:false,volume:0},elapsed=0,cursor=0;
export function voiceSync(s){options={...options,...s};control.settings({...options,visible:!document.hidden});
 if(!greeted && s.running===true && options.opted && options.volume>0 && !document.hidden){
  greeted=true;
  void control.offer(welcome.id,"john-h");
 }
}
export function voiceStop(){voiceSync({running:false});}
document.addEventListener("visibilitychange",()=>voiceSync({}));
window.addEventListener("pagehide",()=>voiceStop());
export function voiceAmbient(dt,people,me){if(!options.running||!options.opted||!options.volume||document.hidden)return;elapsed+=dt;if(elapsed<2||!people.length)return;elapsed=0;
 for(let j=0;j<people.length;j++){const p=people[(cursor+j)%people.length];if(p.st!=="idle"||Math.hypot(p.x-me.x,p.z-me.z)>12)continue;const id=control.folk(p.role,p.i);if(!id)continue;cursor=(cursor+j+1)%people.length;void control.offer(id,"folk-"+p.role+"-"+(p.i+1));break;}
}
// Explicit fictional presentation cue only; not connected to behavior or inferred identity.
export function voicePresentation(role,speaker){const id=control.roleCue(role);return id?control.offer(id,speaker):Promise.resolve(false);}
