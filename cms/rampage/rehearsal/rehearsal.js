// GAME-013/014, public from GAME-015: an optional fictional boss fight that runs on top of the unchanged game.
// It uses only the game's existing test hook (window.__demo). The ordinary page never loads this file.
import * as THREE from "../vendor/three.module.min.js";
import {factory} from "../cast/loader.js";
import {robotRig} from "../cast/robot-rig.js";
import {createEffects} from "./impact-lab-effects.js";
import {fall as labFall} from "./impact-lab-model.js";
import {createProgression,E} from "./progression-lab.js";
import {FINISHES,finishMaterial,setFinish} from "./finishes.js";
import {vaultPanel} from "./vault.js";
const $=id=>document.getElementById(id),game=window.__demo,scene=game.cam.parent,Q=new URLSearchParams(location.search);
const TOUCH=matchMedia("(pointer:coarse)").matches||location.hash==="#touch",REDUCED=Q.has("reduced")||matchMedia("(prefers-reduced-motion: reduce)").matches,LITE=REDUCED||TOUCH;
const clamp=THREE.MathUtils.clamp,SIZE=5.6;
function dice(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const lab={ready:false,on:false,failed:[],fixed:null,phase:0,t:0,log:[],reduced:REDUCED};
let random=dice(2027),R=(a,b)=>a+random()*(b-a),fx=null,xp=null,giant=null,swarm=null,boss=null,minis=[],boxes=[],known=new Map(),surgeT=-1,last=0,shown="",held=[];

// ---------------------------------------------------------------- panel
const css=document.createElement("link");css.rel="stylesheet";css.href=new URL("./rehearsal.css",import.meta.url).href;document.head.append(css);
document.body.insertAdjacentHTML("beforeend",`<section id="lab" hidden aria-label="Boss fight progress"><p class="lab-tag">The Colossus</p><div class="lab-row"><b id="labLevel">Level 1</b><span id="labXp"></span></div><i class="lab-bar"><u id="labBar"></u></i><div class="lab-row lab-res"><span id="labCells"></span><span id="labScrap"></span></div><button id="labSurge" type="button"></button><ul id="labLoot" aria-live="polite"></ul></section>`);
const mode=document.createElement("button");mode.id="labStart";mode.type="button";mode.disabled=true;mode.innerHTML="<b>The Colossus</b><span>Boss fight, on foot. One giant spider, its swarm, loot, levels and Sky Surge.</span><em>Loading</em>";$("modes").append(mode);
const SEED=+Q.get("seed")||2027,newProfile=()=>createProgression({seed:SEED,fresh:Q.has("fresh")});
const kit=vaultPanel({E,get:()=>xp,changed(r){if(r&&lab.on){paint();shown=""}draw()},restart(){xp=newProfile();shown="";paint();draw()}});kit.hidden=true;$("modes").before(kit);
function draw(){
  const s=xp.state(),k=xp.raw().turn+JSON.stringify(s)+lab.on+(surgeT>=0);if(k===shown)return;shown=k;
  $("labLevel").textContent="Level "+s.level;$("labXp").textContent=s.next?s.xp+" / "+s.next+" XP":s.xp+" XP";$("labBar").style.width=s.percent.toFixed(1)+"%";$("labCells").textContent="Energy "+s.energy+"/"+E.MAX;$("labScrap").textContent="Vault "+s.vault+"/"+E.CAP;
  const b=$("labSurge"),k2=xp.sky();b.disabled=!k2.ready||surgeT>=0;b.textContent=surgeT>=0?"Sky Surge inbound":k2.locked?"Sky Surge at level 5":k2.wait?"Radio charging: "+k2.wait+(k2.wait===1?" pickup":" pickups"):k2.short?"Sky Surge needs 4 energy":"Sky Surge"+(TOUCH?"":"  [G]");
  kit.draw();
}
function toast(t,big){const e=document.createElement("li");e.textContent=t;if(big)e.className="big";$("labLoot").prepend(e);while($("labLoot").children.length>4)$("labLoot").lastChild.remove();e.dataset.until=lab.t+(big?4:2.8)}
function award(kind,at){const r=xp.award(kind);if(!r.xp)return;lab.log.push([+lab.t.toFixed(2),kind,r.xp,r.levels,r.loot.map(l=>l.id).join("+")]);const items=r.loot.filter(l=>l.item);if(kind!=="spider"||items.length||r.levels)toast("+"+r.xp+" XP"+(items.length?"":r.loot[0]?", "+r.loot[0].text:""));for(const l of items.slice(-2))toast(l.text+" added to vault",l.tier==="apex");if(items.length&&xp.state().vault>=E.CAP)toast("Vault full. Recycle some from the pause menu.");if(r.levels){const n=xp.state().level;toast("Level "+n+(n===5?": Sky Surge unlocked":""),true);if(at)fx.cue("plasma",{x:at.x,y:1.6,z:at.z,size:.55,share:.5})}draw()}
// The finish is a pattern on the gun in your hands. Its materials are copied first, so nobody else's gun changes.
function paint(){const f=xp.state().finish;for(const h of held)setFinish(h.m,f)}
function holdGuns(){if(held.length)return;for(const g of game.cam.children){g.updateWorldMatrix(true,true);const root=g.matrixWorld.clone().invert();g.traverse(o=>{if(!o.isMesh||o.userData.skin)return;const list=[].concat(o.material).map(m=>{if(!m.isMeshStandardMaterial)return m;const c=finishMaterial(THREE,m,root.clone().multiply(o.matrixWorld));held.push({m:c,o,old:o.material});return c});o.material=Array.isArray(o.material)?list:list[0]})}}
function dropGuns(){for(const h of held){h.o.material=h.old;h.m.dispose()}held=[]}

// ---------------------------------------------------------------- fight
function outlines(){ // ground outline of each building, so the little ones walk around houses
  boxes=[];for(const s of game.S){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const i of s.ids){const k=game.C[i];if(!k.alive||k.y>2.5)continue;a=Math.min(a,k.x-k.hx);b=Math.max(b,k.x+k.hx);c=Math.min(c,k.z-k.hz);d=Math.max(d,k.z+k.hz)}if(b>a)boxes.push([a-.35,b+.35,c-.35,d+.35])}
}
function crush(x,z,r,low,high,most){let n=0;for(let i=0;i<game.C.length&&n<most;i++){const k=game.C[i];if(!k.alive||k.y<low||k.y>high)continue;if(Math.max(0,Math.abs(k.x-x)-k.hx)**2+Math.max(0,Math.abs(k.z-z)-k.hz)**2>r*r)continue;game.breakChunk(i,R(-3,3),R(1,4),R(-3,3),false);n++}return n}
function release(n){const free=minis.filter(m=>!m.on).slice(0,n);free.forEach((m,i)=>{const a=i/free.length*6.283;Object.assign(m,{on:true,x:boss.x+Math.cos(a)*1.4,z:boss.z+Math.sin(a)*1.4,ry:Math.PI/2-a,v:3.4,think:.5+i*.02,gx:boss.x+Math.cos(a)*9,gz:boss.z+Math.sin(a)*9,pop:0});});fx.cue("swarm",{x:boss.x,y:.9,z:boss.z,size:2.6});lab.wake=1;fx.cue("spider",{...at(.95,.2),size:2.4,quiet:true})}
export function begin(){
  end();lab.on=true;lab.t=0;lab.phase=0;lab.log=[];surgeT=-1;random=dice(SEED);lab.wake=0;known.clear();shown="";$("labLoot").replaceChildren();
  game.start("free");game.getOut(true);game.swapGun(0);Object.assign(game.man,{x:0,y:0,z:26,yaw:0,pitch:.08,hp:100});Object.assign(game.dozer,{x:-1.5,z:39,ry:Math.PI/2});document.body.classList.add("lab-on");outlines();
  boss=game.spawn("boss",0,-12);boss.k=3.1;for(const k in boss.limb)boss.limb[k]=1e9;boss.body.visible=false;lab.limbs=boss.p;boss.p=null;boss.cd=4.2;boss.ry=0;lab.full=boss.hp;lab.fell=null;lab.boom=lab.heat=lab.chew=0;lab.charging=false;lab.wake=0;lab.swarming=false;lab.rise=0;lab.px=boss.x;lab.pz=boss.z;lab.burst=boss.burst;known.set(boss,true);
  giant.place(0,{x:boss.x,z:boss.z,ry:0,size:SIZE,fold:1,roll:0,y:0});giant.all[0].ready=false;giant.group.visible=true;
  holdGuns();paint();$("lab").hidden=false;kit.hidden=false;game.say("The Colossus wakes");draw();
}
// The Colossus borrows the game's one boss slot. Hand it back exactly as it was.
function giveBack(){boss.body.visible=true;boss.p=lab.limbs;boss=null;$("bossname").textContent="Overlord"}
export function end(){
  if(!lab.on)return;lab.on=false;if(boss){boss.on=boss.node.visible=false;giveBack()}for(const m of minis)m.on=false;giant.group.visible=swarm.group.visible=false;fx.clear();dropGuns();$("lab").hidden=true;kit.hidden=true;$("bossname").textContent="Overlord";document.body.classList.remove("lab-on");
}
export function surge(){if(!lab.on||surgeT>=0||!game.state.run||!xp.sky().ready||!xp.useSurge())return false;surgeT=0;fx.cue("flyover",{x:game.man.x,y:9,z:game.man.z-24,size:2.4});game.say("Sky Surge inbound");draw();return true}
const at=(up,fwd,side=0)=>{const s=giant.all[0],f=1-.6*(s.fold||0);return{x:s.x+Math.sin(s.ry)*fwd*SIZE+Math.cos(s.ry)*side*SIZE,y:up*SIZE*f,z:s.z+Math.cos(s.ry)*fwd*SIZE-Math.sin(s.ry)*side*SIZE}};
function tick(dt){
  lab.t+=dt;const me=game.state.driving?game.dozer:game.man;
  // Rewards: anything of the game's that has just gone down
  for(const f of game.foes){const up=f.on&&!f.dead;if(up)known.set(f,true);else if(known.get(f)){known.set(f,false);if(f.dead){award(f.type,f);if(f.type!=="boss"&&!f.human)fx.cue("collapse",{x:f.x,y:(f.y||0)+1,z:f.z,size:f.type==="robot"?1.7:1.1});if(f.human)fx.cue("impact",{x:f.x,y:.5,z:f.z,size:.5,share:.2,quiet:true});if(f.type==="robot")fx.cue("impact",{x:f.x,y:.6,z:f.z,size:1.3,share:.5})}}}
  if(boss&&boss.on){
    const dead=boss.dead>0,s=giant.all[0];boss.crawl=false;
    if(!dead){
      if(lab.rise<1){lab.rise=Math.min(1,lab.rise+dt/2.6);boss.x=lab.px;boss.z=lab.pz;boss.cd=Math.max(boss.cd,1.2)}
      const d=Math.hypot(boss.x-me.x,boss.z-me.z),was=Math.hypot(lab.px-me.x,lab.pz-me.z);if(d<10&&d<was){boss.x=lab.px;boss.z=lab.pz} // keep it off your head
      const hp=boss.hp/lab.full;if(lab.phase===0&&lab.rise>=1){lab.phase=1;release(LITE?1:3)}
      if(lab.phase===1&&hp<.66){lab.phase=2;award("phase",boss);release(LITE?2:4);game.spawn("robot",boss.x-7,boss.z+3);game.spawn("robot",boss.x+7,boss.z+3);game.say("It calls for help")}
      if(lab.phase===2&&hp<.33){lab.phase=3;award("phase",boss);release(8);for(const x of[-5,0,5])game.spawn("stalker",boss.x+x,boss.z+5);game.say("The Colossus is overheating")}
      if(boss.burst!==lab.burst){lab.burst=boss.burst;boss.cd+=.45;fx.cue("flux",{...at(1.42,.30,boss.burst%2?.12:-.12),size:1.25,share:.6,floor:0});lab.kick=1}
      if(boss.cd<.45&&!lab.charging){lab.charging=true;fx.cue("flux",{...at(.94,.76),size:.8,share:.4})}if(boss.cd>.5)lab.charging=false;
      lab.heat=(lab.heat||0)-dt;if(lab.phase===3&&lab.heat<0){lab.heat=REDUCED?2.2:1.1;fx.cue("thermal",{...at(1.0,-.1),size:1.7,share:.55,quiet:lab.t%4>2.2})}
      lab.chew=(lab.chew||0)-dt;if(lab.rise>=1&&lab.chew<0){lab.chew=.22;if(crush(boss.x,boss.z,1.9,2.9,8.6,LITE?3:7))fx.cue("facade",{...at(.75,.2),size:1.7,share:.3})}
    }else if(lab.fell===null){lab.fell=0;lab.blast=0;fx.cue("collapse",{...at(.9,0),size:3.4});for(const m of minis)if(m.on)m.pop=.3+R(0,2.4);game.say("The Colossus is down")}
    if(dead){lab.fell+=dt;lab.boom=(lab.boom||0)-dt;if(lab.fell<3.4&&lab.boom<0){const k=lab.blast=(lab.blast||0)+1;lab.boom=REDUCED?.9:.42;const p=at(R(.4,1.1),R(-.5,.6),R(-.4,.4));fx.cue(k%2?"thermal":"impact",{...p,size:R(1.6,2.4),share:.7});if(k===3)fx.cue("facade",{...p,size:1.8,share:.5})}}
    lab.px=boss.x;lab.pz=boss.z;lab.wake=Math.max(0,lab.wake-dt*.46);lab.kick=Math.max(0,(lab.kick||0)-dt*3);
    // Impact Lab: rear up on waking (fades at its .46 a second), and its fall with a damped bounce when beaten
    const f=dead?labFall(lab.fell):{drop:0,settle:0},calm=REDUCED?.3:1,rise=lab.rise*lab.rise*(3-2*lab.rise);
    giant.place(0,{x:boss.x,z:boss.z,ry:boss.ry,y:-Math.max(0,(boss.dead||0)-8.5)*1.4,fold:dead?Math.min(1,f.drop*(1-.10*calm*Math.abs(f.settle))):1-rise,roll:f.drop*.16+f.settle*.06*calm,tilt:f.drop*.10-(Math.sin(Math.PI*Math.min(1,lab.wake))*.16+lab.kick*.05)*calm*(dead?0:rise),aim:dead?.5:Math.sin(lab.t*.7)*.12});
    for(const e of giant.step(dt)){fx.cue("impact",{x:e.x,y:.25,z:e.z,size:.75,share:.16,quiet:true});if(!dead&&lab.rise>=1&&crush(e.x,e.z,1,.4,4.6,LITE?4:9))fx.cue("facade",{x:e.x,y:2.6,z:e.z,size:1.3,share:.25})}
    if($("bossname"))$("bossname").textContent="The Colossus";
  }else if(boss&&!boss.on){giant.remove(0);giant.step(0);giveBack()}
  // The swarm is scenery: it runs around, scatters from you and pops. It cannot hurt or block anyone.
  let n=0;minis.forEach((m,i)=>{
    if(!m.on){swarm.remove(i);return}n++;
    if(m.pop>0&&(m.pop-=dt)<=0||Math.hypot(m.x-me.x,m.z-me.z)<.85){m.on=false;m.pop=0;swarm.remove(i);fx.cue("collapse",{x:m.x,y:.35,z:m.z,size:.8});award("spider");return}
    m.think-=dt;if(m.think<0){m.think=R(.7,2);const c=boss?.on&&!boss.dead?boss:me,a=R(0,6.283),r=R(3,13);m.gx=clamp(c.x+Math.cos(a)*r,-90,90);m.gz=clamp(c.z+Math.sin(a)*r,-90,90);m.pace=R(1.6,4.2)}
    let dx=m.gx-m.x,dz=m.gz-m.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;const ax=m.x-me.x,az=m.z-me.z,q=ax*ax+az*az;if(q<12){dx+=ax/q*3;dz+=az/q*3}
    for(let j=i%2;j<minis.length;j+=2){const o=minis[j];if(o===m||!o.on)continue;const u=m.x-o.x,v=m.z-o.z,w=u*u+v*v;if(w<.8&&w>1e-4){dx+=u/w*.3;dz+=v/w*.3}}
    const want=Math.atan2(dx,dz),e=Math.atan2(Math.sin(want-m.ry),Math.cos(want-m.ry));m.ry+=clamp(e,-dt*6,dt*6);m.v+=((d<.5?0:m.pace*Math.max(.1,Math.cos(e)))-m.v)*(1-Math.exp(-dt*5));m.x+=Math.sin(m.ry)*m.v*dt;m.z+=Math.cos(m.ry)*m.v*dt;
    for(const b of boxes)if(m.x>b[0]&&m.x<b[1]&&m.z>b[2]&&m.z<b[3]){const g=[m.x-b[0],b[1]-m.x,m.z-b[2],b[3]-m.z],k=g.indexOf(Math.min(...g));if(k===0)m.x=b[0];else if(k===1)m.x=b[1];else if(k===2)m.z=b[2];else m.z=b[3]}
    swarm.place(i,{x:m.x,z:m.z,ry:m.ry,size:m.size});
  });swarm.group.visible=n>0||lab.swarming;lab.swarming=n>0;if(swarm.group.visible)swarm.step(dt);
  if(surgeT>=0){const was=surgeT;surgeT+=dt;[1.35,1.75,2.15].forEach((t,i)=>{if(was<t&&surgeT>=t){const c=boss?.on&&!boss.dead?boss:me;fx.cue("plasma",{x:c.x+[0,-6,6][i],y:[2.6,1.8,1.8][i],z:c.z+[0,4,2][i],size:[1.5,1,1][i],share:[1,.5,.5][i]});if(i===0){for(const f of game.foes)if(f.on&&!f.dead)game.hurtFoe(f,f===boss?150:140,0,0,null,false);for(const m of minis)if(m.on&&!m.pop)m.pop=R(.05,1)}}});if(surgeT>2.9){surgeT=-1;draw()}}
  for(const e of[...$("labLoot").children])if(+e.dataset.until<lab.t)e.remove();
  fx.step(dt);
}
// Run just before the game's own picture, on the game's own clock. A fault here stops the rehearsal, never the game.
function hook(){
  const paintGame=game.renderer.render.bind(game.renderer);
  game.renderer.render=(s,c)=>{
    if(s===scene&&lab.on&&!game.renderer.getRenderTarget()){
      const now=performance.now(),dt=lab.fixed??Math.min(.05,(now-last)/1000);last=now;
      if(game.state.mode!=="free")end();else if(game.state.run&&dt>0)try{tick(dt)}catch(e){lab.failed.push(String(e.message||e));console.error(e);end();game.say("The Colossus has left. Carry on.")}
      if(lab.dry)return; // tests advance many frames without drawing them
    }paintGame(s,c);
  };
}
addEventListener("keydown",e=>{if(e.code==="KeyG"&&!e.repeat)surge()});$("labSurge").onclick=surge;mode.onclick=begin;
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",end,true);
(async()=>{
  if(!document.body.dataset.ready)await new Promise(res=>new MutationObserver((_,o)=>{if(document.body.dataset.ready){o.disconnect();res()}}).observe(document.body,{attributes:true,attributeFilter:["data-ready"]}));
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
  if(game.ensureCombat)await game.ensureCombat();
  const {GLTFLoader}=factory(THREE),L=new GLTFLoader(),load=game.loadGLB||(u=>L.loadAsync(new URL("../"+u,import.meta.url).href)),rig=robotRig(THREE,{still:REDUCED});xp=newProfile();fx=createEffects({THREE,scene,camera:game.cam,reduced:LITE});
  const big=TOUCH?["bot-spider-mid","_mid"]:["bot-spider",""],[a,b]=await Promise.all([big[0],"bot-spider-mini"].map(n=>load("cast/"+n+".glb")));
  giant=rig.spiders(a,1,{detail:big[1],shadow:!TOUCH});const n=fx.caps.swarm;swarm=rig.spiders(b,n,{detail:"_mid",shadow:!LITE});minis=Array.from({length:n},(_,i)=>({on:false,size:.52+(i*7%5)*.045,ry:0,x:0,z:0,v:0,pace:2,think:0,pop:0}));giant.group.visible=swarm.group.visible=false;scene.add(giant.group,swarm.group);
  hook();lab.ready=true;mode.disabled=false;mode.querySelector("em").textContent=REDUCED?"Reduced motion":"";
})().catch(e=>{lab.failed.push(String(e.message||e));mode.querySelector("em").textContent="Not available. The other modes still work.";console.warn("Rehearsal unavailable:",e.message)});
window.__lab={lab,finish:id=>{for(const h of held)setFinish(h.m,id)},begin,end,surge,award,get xp(){return xp},get fx(){return fx},get boss(){return boss},get minis(){return minis},hash:()=>JSON.stringify([lab.phase,+lab.t.toFixed(3),lab.log,xp?.state(),fx?.stats(),boss&&[boss.x,boss.z,boss.hp,boss.dead],minis.map(m=>[m.on,m.x,m.z,m.ry])])};
