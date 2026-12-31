// Xbox and PlayStation controllers, through the browser's Gamepad API. Everything here only presses the game's own controls,
// so the keyboard, mouse and touch keep working exactly as before and whichever you touched last decides the hints on screen.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const STORE="odc.total-demolition.controller.v1";
// action: standard button number, name in the settings, what it does in a vehicle when that differs
export const ACTIONS={fire:[7,"Fire, or gas in a car"],aim:[6,"Aim, or brake in a car"],jump:[0,"Jump, helicopter up, handbrake"],down:[1,"Use in a mission, helicopter down"],reload:[2,"Reload, or turn what you build"],enter:[3,"Get in or out"],prev:[4,"Previous weapon or tool"],next:[5,"Next weapon or tool"],sprint:[10,"Run, or drive faster"],view:[11,"First or third person, cockpit"],role:[12,"Engineer or Security"],jet:[13,"Call the jet"],surge:[14,"Surge in The Colossus"],character:[8,"Character"],pause:[9,"Pause"]};
export const DEFAULTS={v:1,dead:.15,look:10,invert:false,glyphs:"auto",rumble:true,help:true,map:Object.fromEntries(Object.entries(ACTIONS).map(([k,a])=>[k,a[0]]))};
const XBOX=["A","B","X","Y","LB","RB","LT","RT","View","Menu","L3","R3","↑","↓","←","→"],PS=["✕","○","□","△","L1","R1","L2","R2","Create","Options","L3","R3","↑","↓","←","→"];
const SAY={xbox:["A","B","X","Y","left bumper","right bumper","left trigger","right trigger","View","Menu","left stick press","right stick press","D-pad up","D-pad down","D-pad left","D-pad right"],ps:["Cross","Circle","Square","Triangle","L1","R1","L2","R2","Create","Options","L3, left stick press","R3, right stick press","D-pad up","D-pad down","D-pad left","D-pad right"]};
export const family=id=>/054c|dualshock|dualsense|playstation|wireless controller/i.test(id||"")&&!/xbox/i.test(id||"")?"ps":"xbox";

// A round dead zone: nothing inside it, full travel outside it, no jump at the edge and no snapping to the axes.
export function stickOf(x,y,dead,outer=.95){const l=Math.hypot(x,y);if(!Number.isFinite(l)||l<=dead)return{x:0,y:0,l:0};const k=clamp((l-dead)/(outer-dead),0,1);return{x:x/l*k,y:y/l*k,l:k}}
export const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),1.8);
// Settings that came from storage are checked one by one: a bad value falls back, it never breaks the pad.
export function settings(raw){let q=null;try{q=typeof raw==="string"?JSON.parse(raw):raw}catch{}const s=structuredClone(DEFAULTS);if(!q||typeof q!=="object"||q.v!==1)return s;
  if(Number.isFinite(q.dead))s.dead=clamp(q.dead,.05,.4);if(Number.isFinite(q.look))s.look=clamp(q.look,3,20);for(const k of["invert","rumble","help"])if(typeof q[k]==="boolean")s[k]=q[k];if(["auto","xbox","ps"].includes(q.glyphs))s.glyphs=q.glyphs;
  if(q.map&&typeof q.map==="object"){const m={...s.map};for(const k in ACTIONS)if(Number.isInteger(q.map[k])&&q.map[k]>=0&&q.map[k]<16)m[k]=q.map[k];if(new Set(Object.values(m)).size===Object.keys(m).length)s.map=m}return s}
// Give an action a button. If another action had it, the two trade places, so nothing is ever left without one.
export function bind(map,action,button){const m={...map},other=Object.keys(m).find(k=>m[k]===button&&k!==action);if(other)m[other]=m[action];m[action]=button;return m}
// The nearest thing in that direction. Boxes are {x,y,w,h}; returns an index, or -1 to stay put.
export function toward(boxes,at,dir){const c=boxes[at];if(!c)return boxes.length?0:-1;const[dx,dy]={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];let best=-1,low=1e9;boxes.forEach((b,i)=>{if(i===at)return;const gap=dx>0?b.x-(c.x+c.w):dx<0?c.x-(b.x+b.w):dy>0?b.y-(c.y+c.h):c.y-(b.y+b.h);if(gap<-6)return;const off=dx?Math.max(0,b.y-(c.y+c.h),c.y-(b.y+b.h)):Math.max(0,b.x-(c.x+c.w),c.x-(b.x+b.w)),mid=dx?Math.abs(b.y+b.h/2-c.y-c.h/2):Math.abs(b.x+b.w/2-c.x-c.w/2),s=Math.max(0,gap)+off*4+mid*.35;if(s<low){low=s;best=i}});return best}

export function createPad(g){ // g: hooks into the game, see rampage.js
  const{$,keys,act,look,ride,running,screen}=g;let s=settings(read()),active=false,pad=null,was=[],aimed=false,fired=false,latch=false,away=null,rep=0,repDir="",grab=null,shook=0,known="";
  const move={x:0,y:0};function read(){try{return localStorage.getItem(STORE)}catch{return null}}function keep(){try{localStorage.setItem(STORE,JSON.stringify(s))}catch{}}
  const fam=()=>s.glyphs==="auto"?family(pad?.id||known):s.glyphs,name=b=>(fam()==="ps"?PS:XBOX)[b],say=b=>SAY[fam()][b]+" button";
  function glyph(b){const k=document.createElement("kbd");k.className="pg";k.dataset.b=b;k.textContent=name(b);k.setAttribute("role","img");k.setAttribute("aria-label",say(b));return k}
  // [[action or "left"/"right" for a stick, what it does], …] drawn as buttons and words
  function hint(el,list){el.replaceChildren(...list.map(([a,t])=>{const o=document.createElement("span");o.className="ph";if(a==="left"||a==="right"){const k=document.createElement("kbd");k.className="pg stick";k.textContent=a==="left"?"L":"R";k.setAttribute("role","img");k.setAttribute("aria-label",a+" stick");o.append(k)}else o.append(glyph(s.map[a]));o.append(" "+t);return o}))}
  function wake(on){if(active===on)return;active=on;document.body.classList.toggle("padded",on);if(!on)away=null;g.changed(on)}
  for(const e of["keydown","mousedown","touchstart"])addEventListener(e,q=>{if(q.isTrusted)wake(false)},{passive:true,capture:true});let mx=0;addEventListener("mousemove",e=>{if(e.isTrusted&&(mx+=Math.abs(e.movementX)+Math.abs(e.movementY))>40){mx=0;wake(false)}},{passive:true});
  addEventListener("gamepadconnected",e=>{known=e.gamepad.id;state(true);paint()});addEventListener("gamepaddisconnected",e=>{if(pad&&e.gamepad.index!==pad.index)return;letGo();was=[];pad=null;state(false);paint();if(active&&running()){g.say("Controller disconnected");act("pause")}wake(false)});
  function letGo(){move.x=move.y=0;for(const k of["Space","ShiftLeft","tUp","tDown","tUse"])if(held.has(k))keys[k]=false;held.clear();if(fired)g.fire(false);if(aimed)g.aim(false);fired=aimed=latch=false}
  const held=new Set(),press=(k,on)=>{if(on&&!held.has(k)){held.add(k);keys[k]=true}else if(!on&&held.has(k)){held.delete(k);keys[k]=false}};
  function find(){const list=[...(navigator.getGamepads?.()||[])].filter(p=>p&&p.connected&&p.buttons.length>=12);if(!list.length)return null;if(pad){const same=list.find(p=>p.index===pad.index);if(same&&!list.some(p=>p!==same&&p.buttons.some(b=>b.pressed)))return same}return list.find(p=>p.buttons.some(b=>b.pressed))||list[0]}
  const val=(p,b)=>{const q=p.buttons[b];return q?Math.max(q.value||0,q.pressed?1:0):0};
  function poll(dt){const p=find();if(!p){if(pad){pad=null;letGo();was=[]}return}if(!pad||pad.index!==p.index)was=p.buttons.map(b=>b.pressed);pad=p;known=p.id;
    const now=p.buttons.map((b,i)=>b.pressed||b.value>.35),hit=b=>now[b]&&!was[b],a=k=>val(p,s.map[k]),L=stickOf(p.axes[0]||0,p.axes[1]||0,s.dead),R=stickOf(p.axes[2]||0,p.axes[3]||0,s.dead);if(now.some((b,i)=>b&&!was[i])||L.l>.2||R.l>.2)wake(true);
    if(grab){for(let b=0;b<16;b++)if(hit(b)){s.map=bind(s.map,grab,b);grab=null;keep();paint();g.changed(active);break}was=now;return}
    if(!running()){letGo();if(active)menuing(dt,p,now,hit,L,R);was=now;return}
    const kind=ride();move.x=L.x;move.y=-L.y;
    if(kind==="car"){const gas=a("fire")-a("aim");if(Math.abs(gas)>.05)move.y=clamp(gas,-1,1)}
    // running stays on until you let go of the stick
    if(hit(s.map.sprint))latch=!latch;if(L.l<.3)latch=false;press("ShiftLeft",latch&&kind!=="heli");press("Space",now[s.map.jump]&&kind!=="dozer");press("tDown",now[s.map.down]&&kind==="heli");press("tUse",now[s.map.down]&&!kind);
    const slow=(s.help&&!kind&&g.onTarget()?.55:1)*(aimed?.62:1),rate=s.look*28;if(R.l)look(curve(R.x)*rate*4.2*dt*slow,curve(R.y)*rate*2.9*dt*slow*(s.invert?-1:1));
    const f=kind!=="car"&&a("fire")>.3,m=!kind&&a("aim")>.3;if(f!==fired){fired=f;g.fire(f)}if(m!==aimed){aimed=m;g.aim(m)}
    for(const k of["reload","enter","prev","next","view","role","jet","surge","character","pause"])if(hit(s.map[k]))act(k);
    const sh=g.shake();if(sh>shook+.09)rumble(sh,Math.min(420,90+sh*420));shook=sh;was=now}
  function rumble(n,ms){if(!s.rumble||!active||matchMedia("(prefers-reduced-motion:reduce)").matches)return;pad?.vibrationActuator?.playEffect?.("dual-rumble",{duration:ms,strongMagnitude:clamp(n,0,1),weakMagnitude:clamp(n*.7,0,1)})?.catch?.(()=>{})}
  // ------------------------------------------------------------ menus: the stick or D-pad moves the focus, the bottom button presses, the right one goes back
  const FOCUS="button:not(:disabled),a[href],input:not(:disabled):not([type=file]),select:not(:disabled),[tabindex='0']";
  const stops=root=>[...root.querySelectorAll(FOCUS)].filter(e=>e.offsetParent&&!e.hidden&&getComputedStyle(e).visibility!=="hidden");
  function menuing(dt,p,now,hit,L,R){const root=!sheet.hidden?sheet:screen();if(!root)return;const list=stops(root);if(!list.length)return;let i=list.indexOf(document.activeElement);if(i<0){i=Math.max(0,list.findIndex(e=>e.id==="resume"||e.getAttribute("aria-selected")==="true"));to(list[i])}
    const e=list[i],dir=now[12]||L.y<-.55?"up":now[13]||L.y>.55?"down":now[14]||L.x<-.55?"left":now[15]||L.x>.55?"right":"";rep-=dt;if(!dir){repDir="";rep=0}else if(dir!==repDir||rep<=0){rep=dir!==repDir?.38:.11;repDir=dir;
      if((dir==="left"||dir==="right")&&(e.type==="range"||e.tagName==="SELECT")){const d=dir==="right"?1:-1;if(e.type==="range")d>0?e.stepUp(Math.max(1,Math.round((e.max-e.min)/20/(+e.step||1)))):e.stepDown(Math.max(1,Math.round((e.max-e.min)/20/(+e.step||1))));else e.selectedIndex=clamp(e.selectedIndex+d,0,e.options.length-1);for(const t of["input","change"])e.dispatchEvent(new Event(t,{bubbles:true}))}
      else{const n=toward(list.map(q=>{const r=q.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}),i,dir);if(n>=0)to(list[n])}}
    if(R.l){let q=document.activeElement;while(q&&q!==document.body&&!(q.scrollHeight>q.clientHeight+4&&/auto|scroll/.test(getComputedStyle(q).overflowY)))q=q.parentElement;(q||document.scrollingElement)?.scrollBy(0,R.y*900*dt)}
    if(hit(0))document.activeElement?.click();else if(hit(1)||hit(9)&&sheet.hidden){if(!sheet.hidden)shut();else g.back()}
    else if((hit(4)||hit(5))&&sheet.hidden){const tabs=stops(root).filter(q=>q.getAttribute("role")==="tab");if(tabs.length){const k=tabs.findIndex(q=>q.getAttribute("aria-selected")==="true"),n=tabs[(k+(hit(5)?1:-1)+tabs.length)%tabs.length];n.click();setTimeout(()=>to(stops(screen()||root).find(q=>q.getAttribute("role")==="tab"&&q.getAttribute("aria-selected")==="true")),0)}}}
  function to(e){if(!e)return;e.focus({preventScroll:true});e.scrollIntoView({block:"nearest"})}
  // ------------------------------------------------------------ the settings sheet
  const h=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a)n.startsWith("on")?e.addEventListener(n.slice(2),a[n]):a[n]===true?e.setAttribute(n,""):a[n]!==false&&a[n]!=null&&e.setAttribute(n,a[n]);e.append(...k.flat().filter(q=>q!=null));return e};
  const sheet=h("section",{id:"padset",role:"dialog","aria-modal":"true","aria-labelledby":"padh",hidden:true}),live=h("p",{class:"padlive",role:"status"});document.body.append(sheet);let from=null;
  const state=on=>{live.textContent=on?(family(known)==="ps"?"PlayStation":"Xbox")+" controller connected":"No controller found. Connect one and press any button on it."};
  function row(k){const b=h("button",{type:"button","data-act":k,class:grab===k?"grab":"",onclick(){grab=grab===k?null:k;paint(k)}},grab===k?"Press a button…":glyph(s.map[k]));b.setAttribute("aria-label",ACTIONS[k][1]+": "+(grab===k?"press a button on the controller":say(s.map[k])+". Change it"));return h("li",{},h("span",{},ACTIONS[k][1]),b)}
  function paint(focus){if(sheet.hidden)return;const keepId=focus||document.activeElement?.dataset?.act||document.activeElement?.id,range=(id,label,min,max,step,key,show)=>{const o=h("output",{},show(s[key]));return h("label",{},label+" ",h("input",{id,type:"range",min,max,step,value:s[key],oninput(e){s[key]=+e.target.value;o.textContent=show(s[key]);keep()}}),o)},tick=(id,label,key)=>h("label",{},h("input",{id,type:"checkbox",checked:s[key],onchange(e){s[key]=e.target.checked;keep()}})," "+label);
    sheet.replaceChildren(h("div",{class:"padin"},h("h2",{id:"padh"},"Controller"),live,h("div",{class:"padopts"},range("pLook","Look speed",3,20,1,"look",v=>v),range("pDead","Stick dead zone",.05,.4,.01,"dead",v=>Math.round(v*100)+"%"),tick("pInv","Invert up and down","invert"),tick("pHelp","Slow the aim over enemies","help"),tick("pRum","Vibration","rumble"),h("label",{},"Button names ",h("select",{id:"pGly",onchange(e){s.glyphs=e.target.value;keep();paint("pGly");g.changed(active)}},["auto","xbox","ps"].map(v=>h("option",{value:v,selected:s.glyphs===v},{auto:"Match my controller",xbox:"Xbox",ps:"PlayStation"}[v]))))),
      h("h3",{},"Buttons"),h("p",{class:"dim"},"Pick one, then press the button you want. If it is taken, the two trade places. The left stick moves and the right stick looks."),h("ul",{},Object.keys(ACTIONS).map(row)),h("div",{class:"paddo"},h("button",{type:"button",id:"pReset",onclick(){s=structuredClone(DEFAULTS);grab=null;keep();paint("pReset");g.changed(active)}},"Reset everything"),h("button",{type:"button",id:"pDone",class:"main",onclick:shut},"Done"))));
    const e=keepId&&(sheet.querySelector(`[data-act="${keepId}"]`)||sheet.querySelector("#"+keepId));to(e||sheet.querySelector("input"))}
  function open(){from=document.activeElement;sheet.hidden=false;state(!!find()||!!pad);paint("pLook")}function shut(){grab=null;sheet.hidden=true;from?.focus?.()}
  sheet.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();grab?(grab=null,paint()):shut()}if(e.key==="Tab"){const f=stops(sheet);if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}}});
  return{poll,move,hint,glyph,open,shut,letGo,rumble,get active(){return active},get settings(){return s},get sheet(){return sheet}};
}
