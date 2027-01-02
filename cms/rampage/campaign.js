// The open campaign: build and run a data center, and hold it when raiders come.
// Two loadouts, one key. Engineer carries tools: repair, build, sell. Security carries the guns.
// Nothing ends the game. Capacity earns money, faults and raids cost you, and the site is saved in this browser.
import {campus} from "./campus-plot.js";
export const TOOLS=[
  {id:"fix",name:"Repair torch",note:"Hold on a fault or a damaged hall"},
  {id:"pod",name:"Server pod",cost:40000,note:"Construction · H"},
  {id:"cool",name:"Cooling unit",cost:25000,note:"Cools 4 MW"},
  {id:"power",name:"Generator",cost:30000,note:"Powers 4 MW"},
  {id:"sentry",name:"Sentry gun",cost:35000,note:"Fires on raiders by itself"},
  {id:"wall",name:"Barrier",cost:6000,note:"Stops people and robots"},
  {id:"sell",name:"Remove",note:"Get half the price back"}];
const COST=Object.fromEntries(TOOLS.map(t=>[t.id,t.cost||0])),HP={pod:34,cool:26,power:30,sentry:30,wall:40},R0={pod:1.9,cool:1.5,power:2.1,sentry:1.3,wall:1.7};
const FAULTS={pod:["Rack overheated","Breaker tripped","Switch failed"],cool:["Pump stopped","Coolant leak","Fan failed"],power:["Fuel filter blocked","Generator tripped"],sentry:["Gun jammed"]};
const START=[["pod",-18,-52],["pod",-12,-52],["cool",-24,-52],["power",-30,-52]],RATE=360; // dollars a second for each MW served
export function startingSite(){
  return {v:1,cash:60000,raids:0,contract:0,nextRaid:150,units:START.map(([kind,x,z])=>[kind,x,z,0,HP[kind]])};
}
export const CONTRACTS=[
  {text:"Bring 10 MW online",done:s=>s.served>=9.95,pay:60000},
  {text:"Keep uptime above 95% for a minute",done:s=>s.steady>=60,pay:50000},
  {text:"Drive off a raid",done:s=>s.raids>=1,pay:80000},
  {text:"Set up two sentry guns",done:s=>s.count("sentry")>=2,pay:50000},
  {text:"Bring 16 MW online",done:s=>s.served>=15.95,pay:140000},
  {text:"Drive off three raids",done:s=>s.raids>=3,pay:150000},
  {text:"Bring 30 MW online",done:s=>s.served>=29.95,pay:300000}];
const contract=i=>CONTRACTS[i]||{text:"Bring "+(30+(i-CONTRACTS.length+1)*10)+" MW online",done:s=>s.served>=30+(i-CONTRACTS.length+1)*10-.05,pay:200000+i*40000};

const ROADS=[-44,0,44]; // the streets that lead up to the site
const SITE_CORE_KEYS=new Set(["v","cash","raids","contract","nextRaid","race","mission_ext","tech_race_ext","units"]);
const FORBIDDEN_KEYS=new Set(["__proto__","constructor","prototype"]);
const EXTRA_KEY_RE=/^[A-Za-z0-9_$-]{1,64}$/;
function cloneExtra(v,depth=0){
  if(depth>8)return undefined;
  if(v===null||typeof v==="boolean")return v;
  if(typeof v==="number")return Number.isFinite(v)?v:undefined;
  if(typeof v==="string")return v.length<=32768?v:undefined;
  if(Array.isArray(v)){
    if(v.length>256)return undefined;
    const out=[];
    for(const item of v){const c=cloneExtra(item,depth+1);if(c===undefined)return undefined;out.push(c)}
    return out;
  }
  if(typeof v==="object"){
    const proto=Object.getPrototypeOf(v);
    if(proto!==Object.prototype&&proto!==null)return undefined;
    const keys=Object.keys(v);
    if(keys.length>64)return undefined;
    const out={};
    for(const k of keys){
      if(FORBIDDEN_KEYS.has(k)||!EXTRA_KEY_RE.test(k))return undefined;
      const c=cloneExtra(v[k],depth+1);
      if(c===undefined)return undefined;
      out[k]=c;
    }
    return out;
  }
  return undefined;
}
function keepExtras(q){
  if(!q||typeof q!=="object"||Array.isArray(q))return null;
  const out={};let count=0;
  for(const k of Object.keys(q)){
    if(SITE_CORE_KEYS.has(k)||FORBIDDEN_KEYS.has(k)||!EXTRA_KEY_RE.test(k))continue;
    const c=cloneExtra(q[k],0);
    if(c===undefined)continue;
    out[k]=c;count++;
    if(count>32)break;
  }
  if(!count)return null;
  try{if(JSON.stringify(out).length>65536)return null}catch{return null}
  return out;
}

export function createCampaign(g){
  const {squads,crowd,THREE,scene,cam,hand,touch,$,man,C,S,foes,place,solid,spawn,hurtFoe,BLOW,explode,puff,sparks,dust,sound,say,label,cue=()=>{},money,trace,col,rayChunks,load,gear,saves,xp=()=>{},bonus,reward=()=>{},rivals:makeRivals,convoy,riding=()=>false,crewOf=t=>t}=g,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
  const s={on:false,role:"engineer",tool:0,cash:0,units:[],served:0,load:0,power:0,cooling:0,uptime:100,steady:0,raids:0,contract:0,raid:null,nextRaid:150,fault:30,spin:0,work:null,save:8,count:k=>s.units.filter(u=>u.kind===k).length};
  // What the character's gear and talents change here
  const B=()=>bonus(),has=k=>B().special.has(k),price=t=>Math.round((t.cost||0)*(t.id==="cool"&&perk("blueprint_chiller_mk1")?.8:1)*(1-B().build/100)*(has("bulk")&&(t.id==="sentry"||t.id==="wall")?.5:1)/100)*100,full=k=>HP[k]*(1+B().unit/100)*(k==="wall"?1+B().wall/100:1),note=(k,n)=>gear.note(k,n),pay=n=>{n*=1+B().cash/100;s.cash+=n;note("earned",n);return n};let mins=0;
  let race=null,story=null,kept,techRace=null,keptTech,keptExtra=null;const perk=u=>!!story?.has(u);
  const halls=S.filter(x=>x.type==="hall"),kits={},group=new THREE.Group();group.name="Site";scene.add(group);let ghost=null,ready=null,screenT=0,hint="",aimUnit=null,spot=null,holding=false;

  race=makeRivals?.({pay,income:mw=>pay(mw*RATE)})||null;
  // ------------------------------------------------------------ what each thing looks like
  const paint=(c,m=.3,r=.55)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r}),M={pad:paint(0xa7a79f,0,.92),frame:paint(0x2b343c,.6,.45),roof:paint(0xdfe5e8,.2,.5),dark:paint(0x20262b,.4,.6),grill:paint(0x3a434a,.7,.4),wall:paint(0xc4c3bb,0,.9)};
  const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=!touch;b.receiveShadow=true;return b},rod=(r,h,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,14),m);b.position.set(x,y,z);b.castShadow=!touch;return b};
  const lampOn=new THREE.MeshBasicMaterial({color:0x4dffa0}),lampBad=new THREE.MeshBasicMaterial({color:0xff5a28});
  function model(kind){const o=new THREE.Group(),put=(n,x,z,ry=0,k=1)=>{const c=kits[n]?.clone(true);if(!c)return;c.position.set(x,.16,z);c.rotation.y=ry;c.scale.setScalar(k);o.add(c)};
    if(kind!=="wall")o.add(box(kind==="sentry"?2:kind==="cool"?2.6:3.6,.16,kind==="sentry"?2:2.2,M.pad,0,.08,0));
    if(kind==="pod"){for(const x of[-1.2,-.4,.4,1.2])put("site-rack",x,0);for(const x of[-1.68,1.68])for(const z of[-.92,.92])o.add(box(.09,2.6,.09,M.frame,x,1.4,z));o.add(box(3.7,.1,2.3,M.roof,0,2.74,0),box(3.7,.16,.06,M.frame,0,2.62,1.12))}
    if(kind==="cool"){put("site-cdu",-.62,0);put("site-cdu",.18,0);o.add(box(.5,1.5,1.1,M.roof,.95,.91,0));const f=o.fan=new THREE.Group();for(let i=0;i<5;i++){const b=box(.13,.36,.02,M.roof,0,.21,0),h=new THREE.Group();b.rotation.y=.5;h.rotation.z=i/5*6.283;h.add(b);f.add(h)}f.position.set(.95,1.15,.57);{const ring=new THREE.Mesh(new THREE.TorusGeometry(.45,.035,8,32),M.frame);ring.position.set(.95,1.15,.58);o.add(ring)}o.add(rod(.44,.02,M.dark,.95,1.15,.553));o.children.at(-1).rotation.x=Math.PI/2;o.add(f)}
    if(kind==="power"){const c=kits["site-generator"]?.clone(true);if(c){c.scale.setScalar(1.55);c.position.y=.16+.84*1.55;o.add(c)}o.stack=V(1.32,2.78,0)}
    if(kind==="sentry"){const c=kits["site-sentry"]?.clone(true);if(c){c.scale.setScalar(.95);c.rotation.y=Math.PI/2;c.position.y=.16+.34*.95;const t=o.head=new THREE.Group();t.add(c);o.add(t)}for(const x of[-.9,.9])o.add(box(.24,.6,1.9,M.wall,x,.4,0))}
    if(kind==="wall")for(const x of[-.81,.81]){const c=kits["site-barrier"]?.clone(true);if(c){c.scale.setScalar(.85);c.position.set(x,.53*.85,0);o.add(c)}}
    if(kind!=="wall"){const l=o.lamp=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),lampOn);l.position.set(kind==="pod"?1.68:kind==="cool"?1.1:kind==="sentry"?.9:-1.25,kind==="pod"?2.86:kind==="sentry"?.78:kind==="power"?2.32:1.96,kind==="sentry"?.8:kind==="power"?.3:.7);o.add(l)}return o}
  // a warning sign that floats over anything that needs you
  const mark=new THREE.CanvasTexture((()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.beginPath();x.moveTo(64,12);x.lineTo(120,112);x.lineTo(8,112);x.closePath();x.lineJoin="round";x.lineWidth=12;x.strokeStyle="#ffb52b";x.stroke();x.fillStyle="#ffb52b";x.fill();x.fillStyle="#1a1205";x.font="900 74px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText("!",64,74);return c})());mark.colorSpace=THREE.SRGBColorSpace;
  const signMat=new THREE.SpriteMaterial({map:mark,depthTest:false,transparent:true,sizeAttenuation:true});
  const model3=()=>load("cast/tool-tablet.glb").then(m=>{m.scene.traverse(o=>{if(!o.isMesh)return;if(o.name==="screen"||o.parent?.name==="screen"||o.material.name==="screen")o.visible=false;else{o.frustumCulled=false;o.material.envMapIntensity=1.1}});for(const o of plain)o.visible=false;tablet.children.find(o=>o.geometry?.type==="PlaneGeometry").position.z=.0062;tablet.add(m.scene)}).catch(()=>console.warn("The tablet model did not load"));
  const prepare=()=>ready??=Promise.all([model3(),...["site-rack","site-cdu","site-sentry","site-generator","site-barrier"].map(n=>load("cast/"+n+".glb").then(m=>{m.scene.traverse(o=>{if(o.isMesh){o.castShadow=!touch;o.receiveShadow=true;if(o.material)o.material.envMapIntensity=.9}});kits[n]=m.scene}).catch(()=>console.warn(n+" did not load")))]);

  function add(kind,x,z,ry=0,hp=full(kind),born=true){const u={kind,x,z,ry,hp,name:TOOLS.find(t=>t.id===kind).name,down:false,fault:null,w:1.2,cd:R(1),node:model(kind),rise:born?0:1,unit:true};u.node.position.set(x,born?-2.4:0,z);u.node.rotation.y=ry;u.sign=new THREE.Sprite(signMat);u.sign.position.y=3.1;u.sign.scale.setScalar(.8);u.sign.visible=false;u.sign.renderOrder=9;u.node.add(u.sign);group.add(u.node);s.units.push(u);return u}
  function drop(u,bang){u.down=true;group.remove(u.node);s.units.splice(s.units.indexOf(u),1);if(bang){for(const f of foes)if(f.goal===u)f.goal=null;explode(u.x,1.2,u.z,u.kind==="power"?5:3.4,"foe");say(u.name+" destroyed")}}
  const plots=campus({THREE,group,s,man,solid,story:()=>story,tech:()=>techRace?techRace.save():keptTech,store,utility});
  function utility(kind,origin){
    const tool=TOOLS.find(t=>t.id===kind),cost=price(tool);
    if(s.units.length>=90)return {reason:"Site full. Free space before installing plant."};
    if(s.units.some(u=>u.kind===kind&&(u.fault||u.rise<1)))return {reason:"Resume and finish or repair existing equipment first."};
    if(!(s.cash>=cost))return {reason:"Resume to earn $"+cost.toLocaleString("en-US")+" for "+tool.name+"."};
    for(const offset of [8,-8,13,-13,18,-18,23,-23,28,-28])
      for(const z of [-53,-48,-43,-57]){
        const x=origin.x+offset;
        if(free(kind,x,z))return {label:tool.name+" at "+x+" / "+z+" · $"+cost.toLocaleString("en-US"),cost,x,z,
          install(){const u=add(kind,x,z,0,full(kind),false);u.paid=cost;return ()=>drop(u)}};
      }
    return {reason:"No clear pad nearby. Build the utility manually and return."};
  }
  const free=(k,x,z)=>!plots.blocks(x,z,R0[k],true)&&Math.hypot(man.x-x,man.z-z)>R0[k]+.5&&Math.abs(x)<74&&z>-59&&z<-35.5-(k==="wall"||k==="sentry"?0:4)&&(!story||story.clearOf(x,z))&&!solid(x,z,0,R0[k]*.8,2.4,.4)&&s.units.every(u=>Math.hypot(u.x-x,u.z-z)>(R0[k]+R0[u.kind])*.94);

  // ------------------------------------------------------------ running the site
  const broken=h=>h.ids.filter(i=>!C[i].alive),whole=h=>1-h.gone/h.value;
  function tally(){const fitted=plots.load();let load=fitted,power=4,cooling=4;for(const h of halls)load+=2;const plant=4*(1+B().plant/100),pod=2*(1+B().dense/100)*(has("over")?1.25:1);for(const h of halls){const k=whole(h);power-=2*(1-k);cooling-=2*(1-k)}for(const u of s.units){if(u.kind==="pod")load+=pod;if(u.fault||u.rise<1)continue;if(u.kind==="cool")cooling+=plant;if(u.kind==="power")power+=plant}
    let up=fitted;for(const h of halls)up+=2*Math.max(0,(whole(h)-.45)/.55);for(const u of s.units)if(u.kind==="pod"&&!u.fault&&u.rise>=1)up+=pod;Object.assign(s,{load,power,cooling,served:Math.max(0,Math.min(up,power,cooling)),limit:up<=Math.min(power,cooling)?"":power<cooling?"power":"cooling"})}
  function operate(dt){
    tally();pay(s.served*RATE*dt);gear.state.record.peak=Math.max(gear.state.record.peak,Math.round(s.served*10)/10);if((mins+=dt)>60){mins-=60;note("time");xp(12)}if(has("auto"))for(const u of s.units)if(u.fault&&(u.self=(u.self||0)+dt)>20){u.self=0;u.fault=null;u.hp=Math.max(u.hp,full(u.kind)*.6);say(u.name+" fixed itself");cue("fixed")}s.uptime+=(100*s.served/Math.max(.1,s.load)-s.uptime)*Math.min(1,dt*.5);s.steady=s.uptime>95?s.steady+dt:0;
    if((s.fault-=dt)<0){s.fault=R(26,48)*Math.max(.55,1-s.units.length*.012);const ok=s.units.filter(u=>FAULTS[u.kind]&&!u.fault&&u.rise>=1);if(ok.length&&!s.raid){const u=pick(ok);u.fault=pick(FAULTS[u.kind]);u.need=1.7;say(u.name+": "+u.fault.toLowerCase());sound("alarm");sparks(u.x,1.6,u.z,10)}}
    const job=contract(s.contract);if(job.done(s)){s.contract++;const got=pay(job.pay*(1+B().pay/100));note("jobs");xp(150+40*s.contract);say("Contract done: +"+money(got));cue("contract");s.steady=0;s.save=0}
    if((s.save-=dt)<0){s.save=8;store()}}
  function raid(dt){
    if(!s.raid){const was=s.nextRaid;s.nextRaid-=dt;if(was>20&&s.nextRaid<=20){say("Raid in 20 seconds. "+(touch?"Switch to Security":"Press Q for Security"));sound("alarm")}
      if(s.nextRaid<=0){const n=s.raids+1,size=Math.min(touch?16:34,touch?3+n*2:4+n*3),from=race?.sender()||null,q=from?Array.from({length:size},(_,i)=>i<3&&n<3?crewOf(from.v.id===1?"scrap":"raider"):crewOf(pick(from.v.crew))):squads(Math.min(6,n),size);if(n%4===0)q.push("boss");if(n%4===2&&n>2)q.push("tank");s.raid={q,t:0,n,from};say(from?from.v.short+" is raiding your site":"Raid "+n+". Hold the site");sound("alarm")}return}
    const r=s.raid;if(r.q.length&&(r.t-=dt)<0){r.t=.8;if(foes.filter(f=>f.on&&!f.dead&&!f.home).length>=crowd)return;const big=q=>q==="boss"||q==="tank",sky=q=>q==="drone"||q==="bomber";
      // a rival's people come in cars; its aircraft fly the whole way; the giants walk in from the edge of town
      if(r.from&&!big(r.q[0])&&!sky(r.q[0])){const n=Math.min(touch?3:5,r.q.findIndex(t=>big(t)||sky(t))+1||99,r.q.length),load=r.q.slice(0,Math.max(1,r.q.findIndex(t=>big(t)||sky(t))<0?n:Math.min(n,r.q.findIndex(t=>big(t)||sky(t)))));if(convoy(r.from,load)){r.q.splice(0,load.length);r.t=2.6}else r.t=1.5;return}
      const x=r.from&&sky(r.q[0])?r.from.v.x:pick(ROADS)+R(-3,3),z=r.from&&sky(r.q[0])?r.from.v.z-20:R(-26,-8);if(!solid(x,z,0,1)||sky(r.q[0])){const f=spawn(r.q[0],x,z);if(f){r.q.shift();f.goal=aimFor()}else r.q.push(r.q.shift())}}
    // anyone boxed in by houses finds another street
    for(const f of foes)if(f.on&&!f.dead&&!f.fly&&!f.home&&!f.mount&&f.z<60){if(Math.hypot(f.x-(f.wasX??1e9),f.z-(f.wasZ??1e9))>1.2){f.wasX=f.x;f.wasZ=f.z;f.idle=0}else if((f.idle=(f.idle||0)+dt)>(f.z>-33?7:16)){const x=pick(ROADS)+R(-3,3),z=R(-34,-28);if(!solid(x,z,0,.8)){f.x=x;f.z=z;f.idle=0}}}
    if(!r.q.length&&!riding()&&!foes.some(f=>f.on&&!f.dead&&!f.home)){s.raid=null;s.raids++;s.nextRaid=R(125,165)*(1+B().warn/100);const got=pay(30000+r.n*15000);note("raids");xp(100+30*r.n);reward(man.x+R(-1,1),Math.min(-36,man.z+3),gear.crate());say("Raid beaten: +"+money(got));s.save=0}}
  const aimFor=()=>{const t=targets();return Math.random()<.7&&t.length?pick(t):null},targets=()=>[...s.units.filter(u=>u.kind!=="wall"),...halls.filter(h=>whole(h)>.5)];
  function harm(t,n){if(t.unit){t.hp-=n*2.2;if(Math.random()<.5)sparks(t.x+R(-1,1),R(.6,2),t.z+R(-1,1),3);if(t.hp<=0&&!t.down)drop(t,true);else if(t.hp<full(t.kind)*.5&&!t.fault&&FAULTS[t.kind]){t.fault="Damaged";t.need=2.4}}}
  // Any blast hurts what you built, yours included. One explosion cannot level the whole site.
  let bursting=false;function blast(x,z,r){if(!s.on||bursting)return;bursting=true;for(const u of[...s.units]){const d=Math.hypot(u.x-x,u.z-z);if(d>r+.8)continue;u.hp-=(u.kind==="wall"?24:19)*(1-d/(r+1.4));if(u.hp<=0)drop(u,u.kind!=="wall");else if(u.hp<full(u.kind)*.5&&!u.fault&&FAULTS[u.kind]){u.fault="Damaged";u.need=2.4}}bursting=false}
  function sentries(dt){for(const u of s.units){if(u.kind!=="sentry"||u.fault||u.rise<1||!u.node.head)continue;u.cd-=dt;let best=null,d0=36*(1+B().srange/100);for(const f of foes)if(f.on&&!f.dead){const d=Math.hypot(f.x-u.x,f.z-u.z);if(d<d0){d0=d;best=f}}if(!best)continue;
      const want=Math.atan2(best.x-u.x,best.z-u.z)-u.ry,h=u.node.head.rotation,e=Math.atan2(Math.sin(want-h.y),Math.cos(want-h.y));h.y+=Math.max(-dt*4,Math.min(dt*4,e));if(Math.abs(e)>.14||u.cd>0)continue;u.cd=.17/(1+B().srate/100);
      const y=(best.y||0)+1.15*(best.k||1),a=V(u.x,1.0,u.z),b=V(best.x+R(-.25,.25),y+R(-.2,.2),best.z+R(-.25,.25)),d=b.clone().sub(a),L=d.length();d.divideScalar(L);if(rayChunks(a,d,L-.8).i>=0){u.cd=.4;continue}a.addScaledVector(d,1.2);trace(a,b);puff(a.x,a.y,a.z,d.x*3,d.y*3,d.z*3,.4,1,.06,0xffc870,.9,1);sound("rifle",u.x,u.z);if(Math.random()<.75){BLOW.push=4;BLOW.cut=.8;hurtFoe(best,6*(has("twinb")?2:1)*(1+B().sentry/100)*(1+(gear.state.level-1)*.018),d.x,d.z,null,false,{x:b.x,y:b.y,z:b.z})}}}

  // ------------------------------------------------------------ the engineer's tablet: a live screen in your hand
  const tab=document.createElement("canvas");tab.width=512;tab.height=336;const tc=tab.getContext("2d"),tex=new THREE.CanvasTexture(tab);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const tablet=new THREE.Group();{const shape=new THREE.Shape(),w=.2,h=.138,r=.016;shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);const body=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:true,bevelSize:.006,bevelThickness:.005,bevelSegments:3}),paint(0x23292e,.25,.6));body.position.z=-.021;const scr=new THREE.Mesh(new THREE.PlaneGeometry(.366,.24),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));scr.position.z=.0012;tablet.add(body,scr);for(const[x,y]of[[-.2,.138],[.2,.138],[-.2,-.138],[.2,-.138]]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.031,18).rotateX(Math.PI/2),paint(0xb8480a,.05,.8));c.position.set(x*.97,y*.96,-.012);tablet.add(c)}tablet.position.set(-.015,.035,-.1);tablet.rotation.set(-.3,-.16,.025);tablet.scale.setScalar(.8)}tablet.visible=false;hand.add(tablet);
  // The modelled tablet takes over from the plain one once it has loaded; the live screen stays.
  const plain=tablet.children.filter(o=>o.geometry?.type!=="PlaneGeometry"),logo=new Image();logo.src="cast/odc-logo.jpg";
  // The display follows elapsed play time. No independent timers or input gates.
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const bootLength=3.6;
  let bootAge=-1,lastDisplay=0;
  function bootFrame(){
    const c=tc,still=reduced.matches,t=still?2.9:bootAge;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const unfold=ease((t-.62)/.86),progress=still?1:Math.min(1,t/3.25);
    c.save();
    if(t>3.25){draw();c.globalAlpha=1-ease((t-3.25)/.35)}
    const bg=c.createRadialGradient(256,152,10,256,152,280);
    bg.addColorStop(0,"#15455a");bg.addColorStop(1,"#04121e");
    c.fillStyle=bg;c.fillRect(0,0,512,336);
    c.fillStyle="#22556a";
    for(let x=16;x<512;x+=24)for(let y=18;y<336;y+=24)c.fillRect(x,y,2,2);
    c.fillStyle="#8deaff";c.textBaseline="middle";c.font="bold 17px monospace";c.textAlign="left";
    c.fillText("MATRIX   /   FIELD OS",24,29);
    for(let i=0;i<5;i++){
      c.fillStyle=i<=progress*5?"#36dcff":"#215769";c.fillRect(423+i*13,34-i*3,8,6+i*3);
    }
    const w=168-82*unfold,x=256-w/2-165*unfold,y=144-w*.385;
    if(logo.complete&&logo.naturalWidth){
      c.save();
      c.shadowColor="#00c7f6";c.shadowBlur=16-8*unfold;
      c.drawImage(logo,0,0,164,126,x,y,w,w*.77);
      c.restore();
      if(unfold>0)c.drawImage(logo,164,0,652*unfold,126,x+w,y,330*unfold,w*.77);
    }else{
      c.textAlign="center";c.font="900 44px Arial";c.fillStyle="#eefcff";c.fillText("ODC MATRIX",256,144);
    }
    if(!still&&t<2.3){
      const sx=512*ease((t-.83)/1.45);
      const sheen=c.createLinearGradient(sx-44,0,sx+30,0);
      sheen.addColorStop(0,"#91f5ff00");sheen.addColorStop(.65,"#b0f8ff40");sheen.addColorStop(1,"#91f5ff00");
      c.fillStyle=sheen;c.fillRect(42,110,428,68);
    }
    c.fillStyle="#174459";c.fillRect(24,253,464,6);
    c.fillStyle="#00c7f6";c.fillRect(24,253,464*progress,6);
    c.textAlign="left";c.font="bold 20px Arial";c.fillStyle="#effcff";
    c.fillText(still?"Opening site dashboard":["Starting display","Reading site balance","Loading utility meters","Preparing tool panel","Dashboard ready"][Math.floor(progress*4)],24,292);
    if(!still){c.textAlign="right";c.fillStyle="#6deaff";c.font="bold 22px monospace";c.fillText(Math.floor(progress*100)+"%",488,292)}
    c.restore();tex.needsUpdate=true;
  }
  function displayStep(dt){
    const now=performance.now();
    if(bootAge<0){bootAge=0;screenT=0;lastDisplay=now}
    const elapsed=lastDisplay?(now-lastDisplay)/1000:0;
    lastDisplay=now;
    const before=bootAge;
    bootAge=Math.min(bootLength,bootAge+elapsed);
    if(before<bootLength&&bootAge===bootLength)screenT=0;
    if((screenT-=bootAge<bootLength?elapsed:dt)>0)return;
    if(bootAge<bootLength){bootFrame();screenT=reduced.matches?.25:1/30}
    else{draw();screenT=.25}
  }
  function draw(){const c=tc,t=TOOLS[s.tool];c.fillStyle="#07131e";c.fillRect(0,0,512,336);c.fillStyle="#0f2536";c.fillRect(0,0,512,52);c.textBaseline="middle";c.textAlign="left";c.font="700 25px Inter,Arial";c.fillStyle="#9fe8ff";if(logo.complete&&logo.naturalWidth)c.drawImage(logo,14,8,233,36);else c.fillText("ODC Matrix",18,27);c.textAlign="right";c.fillStyle="#ffd166";c.fillText(money(s.cash),494,27);
    const bar=(y,n,v,m,k)=>{c.textAlign="left";c.font="600 21px Inter,Arial";c.fillStyle="#cfe0ea";c.fillText(n,18,y);c.fillStyle="#1b3345";c.fillRect(132,y-10,250,20);c.fillStyle=k;c.fillRect(132,y-10,250*Math.max(0,Math.min(1,v/m)),20);c.textAlign="right";c.fillStyle="#fff";c.fillText(v.toFixed(1)+" MW",494,y)},top=Math.max(8,s.load,s.power,s.cooling);
    bar(80,"Serving",s.served,top,s.served>=s.load-.05?"#4dffa0":"#ffb52b");bar(112,"Power",s.power,top,"#ffd166");bar(144,"Cooling",s.cooling,top,"#4cc9f0");
    c.textAlign="left";c.fillStyle="#0f2536";c.fillRect(0,170,512,92);const bad=s.units.filter(u=>u.fault),hurt=halls.filter(h=>broken(h).length),rows=[...bad.map(u=>u.name+": "+u.fault),...hurt.map(h=>h.name+": "+Math.round(whole(h)*100)+"% standing")];if(s.limit)rows.unshift("Short of "+s.limit);c.font="600 21px Inter,Arial";(rows.length?rows.slice(0,3):["All systems normal"]).forEach((r,i)=>{c.fillStyle=rows.length?"#ffb52b":"#4dffa0";c.fillText(r,18,186+i*28)});
    c.font="700 24px Inter,Arial";c.fillStyle="#fff";c.fillText(t.name+(t.cost?"  "+money(price(t)):""),18,284);c.font="500 19px Inter,Arial";c.fillStyle=price(t)>s.cash?"#ff8a6a":"#a9bfcc";c.fillText(price(t)>s.cash?"Not enough money yet":t.note,18,314);tex.needsUpdate=true}

  // ------------------------------------------------------------ using a tool
  const d=V(),o=V();function look(){cam.getWorldDirection(d);o.copy(cam.position);aimUnit=null;const far=1+B().reach/100;let best=6.5*far;for(const u of s.units){const x=u.x-o.x,z=u.z-o.z,y=1.1-o.y,t=x*d.x+y*d.y+z*d.z;if(t<0||t>best)continue;if(Math.sqrt(x*x+y*y+z*z-t*t)<R0[u.kind]*.85){best=t;aimUnit=u}}
    spot=d.y<-.02?V(o.x+d.x*Math.min(9*far,-o.y/d.y),0,o.z+d.z*Math.min(9*far,-o.y/d.y)):V(o.x+d.x*7*far,0,o.z+d.z*7*far)}
  function ghostly(kind,ok){if(!ghost||ghost.kind!==kind){if(ghost)scene.remove(ghost.o);const g2=model(kind),m=new THREE.MeshBasicMaterial({color:0x55ffb0,transparent:true,opacity:.42,depthWrite:false});g2.traverse(q=>{if(q.isMesh){q.material=m;q.castShadow=q.receiveShadow=false}});scene.add(g2);ghost={kind,o:g2,m}}ghost.o.visible=true;ghost.o.position.set(spot.x,.02,spot.z);ghost.o.rotation.y=s.spin;ghost.m.color.set(ok?0x55ffb0:0xff5a3a)}
  function weld(x,y,z){for(let i=0;i<2;i++)puff(x+R(-.1,.1),y+R(-.1,.1),z+R(-.1,.1),R(-3,3),R(0,4),R(-3,3),R(.02,.05),0,R(.2,.5),pick([0xbfe9ff,0xfff0c8,0xffc266]),1,1,12);puff(x,y,z,0,0,0,.34,0,.05,0xaee4ff,.8,1);sound("weld",x,z)}
  function useTool(dt,down,press){
    look();const t=TOOLS[s.tool];hint="";if(t.id==="pod"){if(ghost)ghost.o.visible=false;hint="Construction · H to build a hall";return}const build=t.cost;if(!build&&ghost)ghost.o.visible=false;
    if(build){const x=Math.round(spot.x*2)/2,z=Math.round(spot.z*2)/2;spot.set(x,0,z);const ok=free(t.id,x,z),cost=price(t),rich=s.cash>=cost;ghostly(t.id,ok&&rich);hint=!rich?"Need "+money(cost)+" for a "+t.name.toLowerCase():ok?(touch?"Fire":"Click")+" to build, "+money(cost)+(touch?"":" · R turns it"):z>-39.5||z<-59?"Build inside the site, in front of the halls":"No room here";if(press&&ok&&rich){s.cash-=cost;add(t.id,x,z,s.spin).paid=cost;note("built");xp(25);store();dust(x,.2,z,10,1.4);cue("build");say(t.name+" going up")}else if(press)cue("denied");return}
    if(t.id==="sell"){if(aimUnit){hint=(touch?"Fire":"Click")+" to remove this "+aimUnit.name.toLowerCase()+", +"+money((aimUnit.paid??price(TOOLS.find(q=>q.id===aimUnit.kind)))/2);if(press){s.cash+=(aimUnit.paid??price(TOOLS.find(q=>q.id===aimUnit.kind)))/2;dust(aimUnit.x,.4,aimUnit.z,12,1.5);drop(aimUnit)}}else hint="Point at something you built";return}
    // repair: a unit first, then whatever is missing from a hall
    if(aimUnit&&(aimUnit.fault||aimUnit.hp<full(aimUnit.kind))){const u=aimUnit,q=(1+B().repair/100)*(perk("tool_phase_wrench_or_pulse_baton")&&story.ledger.state.role_choices.M01==="engineer"?1.2:1);hint="Hold to fix: "+(u.fault||"damage").toLowerCase();if(down){weld(u.x+Math.sin(u.ry)*.9+R(-.4,.4),1.3,u.z+Math.cos(u.ry)*.9);u.hp=Math.min(full(u.kind),u.hp+dt*14*q);if(u.fault&&(u.need-=dt*q)<=0){u.fault=null;u.self=0;s.cash+=2000;note("fixed");xp(30);label("+$2K",u.x,2.6,u.z,"hit");say(u.name+" back online");cue("fixed")}}return}
    let near=null,dn=9;const p=V(o.x+d.x*4.5,Math.max(.4,o.y+d.y*4.5),o.z+d.z*4.5);for(const h of halls){if(Math.hypot(h.x-p.x,h.z-p.z)>30)continue;for(const i of broken(h)){const c=C[i],q=Math.hypot(c.x-p.x,(c.y-p.y)*.7,c.z-p.z)+c.y*.12;if(q<dn){dn=q;near=[h,i]}}}
    if(near){const[h,i]=near,c=C[i];hint="Hold to rebuild "+h.name;if(down){weld(c.x,c.y,c.z);s.work=(s.work||0)+dt*(1+B().repair/100)*(perk("tool_phase_wrench_or_pulse_baton")&&story.ledger.state.role_choices.M01==="engineer"?1.2:1);if(s.work>.1){s.work=0;const cost=250;if(s.cash<cost){hint="Out of money";return}s.cash-=cost;note("panels");xp(2);c.alive=true;c.hp=c.hp0;place(i);g.dirty();h.gone=Math.max(0,h.gone-c.val);if(h.gone<h.value*.5)h.down=false}}}
    else hint=s.units.some(u=>u.fault)?"Find the warning sign":"Nothing to repair here"}
  function role(r){leaveBuild();if(!s.on||r===s.role)return;s.role=r;const e=r==="engineer";tablet.visible=e;bootAge=-1;if(ghost)ghost.o.visible=false;g.roleChanged(e);chips();say(e?"Engineer: tools out":"Security: weapons hot");sound("reload")}
  function pickTool(i){s.tool=(i+TOOLS.length)%TOOLS.length;screenT=0;cue("tool")}

  // ------------------------------------------------------------ on screen
  const bar=document.createElement("div");bar.id="role";bar.hidden=true;bar.setAttribute("role","group");bar.setAttribute("aria-label","Loadout");bar.innerHTML='<button type="button" data-r="engineer">Engineer</button><button type="button" data-r="security">Security</button><kbd>Q</kbd><button type="button" data-r="construction" title="Construction (H / D-pad left)">Construction</button><kbd>H</kbd><button type="button" id="trBenchBtn" data-tr="workbench" title="Open Hardware Assembly Workbench (U)">Workbench</button><kbd>U</kbd>';for(const b of bar.querySelectorAll("button"))b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();if(b.dataset.tr==="workbench")openWorkbench();else if(b.dataset.r==="construction")buildMode();else role(b.dataset.r)});$("hud").append(bar);
  const tip=document.createElement("p");tip.id="job";tip.hidden=true;$("hud").append(tip);
  function leaveBuild(){if(plots.building){plots.leave();chips()}}
  function buildMode(){
    if(!s.on||g.driving()||$("hud").hidden||trOverlay||trOpening)return;
    if(plots.building)return leaveBuild();
    role("engineer");plots.open(true);chips();
  }
  bar.addEventListener("click",e=>{if(e.detail===0&&e.target.matches("button"))e.target.dispatchEvent(new Event("pointerdown"))});
  function chips(){for(const b of bar.querySelectorAll("button[data-r]"))b.setAttribute("aria-pressed",b.dataset.r===(plots.building?"construction":s.role))}
  let trOverlay=null,trOpening=null;
  async function openWorkbench(){
    leaveBuild();
    if(!s.on)return null;
    if(trOverlay)return trOverlay;
    if(trOpening)return trOpening;
    trOpening=import("./tech-race-adapter.js").then(m=>m.openCampaignWorkbenchOverlay({campaign:api,THREE,onClose:()=>{trOverlay=null}})).then(ov=>{trOverlay=ov;trOpening=null;return ov}).catch(err=>{trOpening=null;console.warn("Tech Race workbench unavailable:",err);return null});
    return trOpening;
  }
  function closeWorkbench(){
    if(trOverlay){try{trOverlay.close()}catch{}trOverlay=null}
  }
  if(typeof window!=="undefined"&&typeof window.addEventListener==="function"){
    window.addEventListener("keydown",e=>{if(!s.on||e.repeat||e.code!=="KeyU"||trOverlay)return;if(/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||""))return;const p=$("panel");if(p&&!p.hidden)return;const menu=$("menu");if(menu&&!menu.hidden&&!$("resume"))return;e.preventDefault();e.stopImmediatePropagation();openWorkbench()});
  }
  function hud(){const n=s.nextRaid;$("score").textContent=money(s.cash);$("sub").textContent="+"+money(s.served*RATE*60).replace("$0K","$0")+" a minute";$("combo").textContent="";$("clock").textContent=s.served.toFixed(1).replace(".0","")+" MW";$("goal").textContent=s.raid?(s.raid.from?s.raid.from.v.short+" raid: ":"Raid "+s.raid.n+": ")+(s.raid.q.length+foes.filter(f=>f.on&&!f.dead&&!f.home).length)+" left":n<=20?"Raid in "+Math.ceil(n)+"s":contract(s.contract).text;$("up").style.width=s.uptime+"%";bar.classList.toggle("alert",!!s.raid||n<=20);{const h=race?.hint()||(s.role==="engineer"?hint:"");tip.hidden=!h||g.driving();tip.textContent=h}if(s.role==="engineer"&&!g.driving()){const t=TOOLS[s.tool];$("gun").textContent=t.name;$("ammo").textContent=t.cost?money(price(t)):t.id==="fix"?"Hold to use":"Click to use"}}
  function map(c,k){for(const u of s.units){c.fillStyle=u.fault?"#ffb52b":u.kind==="sentry"?"#7dffb8":u.kind==="wall"?"#9aa7b1":"#38c7ff";c.fillRect(u.x*k-2.4,u.z*k-2.4,4.8,4.8)}race?.map(c,k)}

  // ------------------------------------------------------------ saving. A browser that refuses storage just starts fresh.
  function store(){
    if(!s.on)return false;
    const tech=techRace?techRace.save():keptTech;
    const extra=keptExtra?cloneExtra(keptExtra,0):null;
    const site={...(extra||{}),...(plots.save()!==undefined?{campus_plot:plots.save()}:{}),v:1,cash:Math.round(s.cash),raids:s.raids,contract:s.contract,nextRaid:s.raid?40:Math.max(40,s.nextRaid),race:race?.save(),mission_ext:story?story.save():kept,...(tech!==undefined?{tech_race_ext:tech}:{}),units:s.units.map(u=>[u.kind,u.x,u.z,+u.ry.toFixed(3),Math.round(u.hp)])};
    const ok=saves.checkpoint(site,gear.state);if(ok){plots.refresh(tech);tally()}return ok;
  }
  function recall(){try{const q=saves.site();if(q?.v!==1||!Array.isArray(q.units)||!Number.isFinite(q.cash))return null;q.units=q.units.filter(u=>HP[u[0]]&&[u[1],u[2],u[3],u[4]].every(Number.isFinite)&&Math.abs(u[1])<80&&Math.abs(u[2])<80).slice(0,90);return q}catch{return null}}
  function clear(){plots.clear();for(const u of s.units)group.remove(u.node);s.units.length=0;if(ghost)ghost.o.visible=false;s.raid=null;hint=""}
  function stop(){if(!s.on)return;closeWorkbench();store();s.on=false;story?.stop();race?.stop();raceEl.hidden=true;clear();bar.hidden=tip.hidden=true;tablet.visible=false;bootAge=-1}
  function begin(){clear();mins=0;const q=recall();Object.assign(s,{on:true,role:"engineer",tool:0,cash:60000,raids:0,contract:0,nextRaid:150,fault:28,steady:0,uptime:100,spin:0,save:8});if(q){Object.assign(s,{cash:Math.max(0,q.cash),raids:Math.max(0,q.raids|0),contract:Math.max(0,q.contract|0),nextRaid:Math.max(40,+q.nextRaid||120)});for(const u of q.units)add(u[0],u[1],u[2],u[3],Math.min(full(u[0]),Math.max(4,u[4])),false)}else for(const[k,x,z]of START)add(k,x,z,0,full(k),false);bootAge=-1;tablet.visible=true;bar.hidden=false;chips();tally();race?.begin(q?.race);kept=q?.mission_ext;story?.begin(kept);keptTech=q&&Object.prototype.hasOwnProperty.call(q,"tech_race_ext")?q.tech_race_ext:undefined;keptExtra=q?keepExtras(q):null;if(techRace){try{techRace.begin?.(keptTech)}catch{techRace=null}}plots.begin(q?.campus_plot);tally();board();return!!q}
  let wasDown=false,clock=0,boardT=0;
  // the race, always in the corner of your eye
  const raceEl=document.createElement("ol");raceEl.id="race";raceEl.hidden=true;raceEl.setAttribute("aria-label","Race to AGI");$("hud").append(raceEl);
  function board(){if(!race)return;raceEl.hidden=!s.on;raceEl.replaceChildren(...race.standing().map(q=>{const li=document.createElement("li"),a=document.createElement("b"),b=document.createElement("span"),i=document.createElement("i"),u=document.createElement("u");li.style.setProperty("--c",q.color);if(q.you)li.className="you";a.textContent=q.name;b.textContent=q.state||q.agi.toFixed(1)+"%";u.style.width=q.agi+"%";i.append(u);li.append(a,b,i);return li}))}
  function step(dt,down){if(!s.on)return;clock+=dt;operate(dt);raid(dt);sentries(dt);race?.step(dt,s.served);if((boardT-=dt)<0){boardT=.5;board()}
    for(const u of s.units){if(u.rise<1){u.rise=Math.min(1,u.rise+dt/1.1*(1+B().rise/100));const e=1-Math.pow(1-u.rise,3);u.node.position.y=-2.4*(1-e);if(Math.random()<dt*16)dust(u.x+R(-1.4,1.4),.1,u.z+R(-1,1),1,.6)}if(u.node.fan&&!u.fault)u.node.fan.rotation.z+=dt*11;const l=u.node.lamp;if(l)l.material=u.fault?(clock*3%1<.5?lampBad:M.dark):lampOn;u.sign.visible=!!u.fault;if(u.fault){u.sign.position.y=(u.kind==="pod"?3.35:2.65)+Math.sin(clock*3)*.08;if(Math.random()<dt*3)puff(u.x+R(-.8,.8),1.8,u.z,R(-.2,.2),1.3,R(-.2,.2),.25,.8,1.3,u.kind==="cool"?0xdff4ff:0x3a3633,.35)}else if(u.node.stack&&Math.random()<dt*5){const p=u.node.stack.clone().applyAxisAngle(V(0,1,0),u.ry);puff(u.x+p.x,p.y,u.z+p.z,R(-.1,.1)+.2,1.3,R(-.1,.1),.12,.5,1.1,0x5a5652,.25)}}
    if(g.driving())leaveBuild();
    if(s.role==="engineer"&&!g.driving()){
      if(plots.building){plots.update(dt);hint="";if(ghost)ghost.o.visible=false}
      else useTool(dt,down,down&&!wasDown);
      displayStep(dt)}else{bootAge=-1;hint="";if(ghost)ghost.o.visible=false}wasDown=down}
  // units are solid to walk into
  const blocks=(x,z,r)=>s.on&&(plots.blocks(x,z,r)||s.units.some(u=>{const c=Math.cos(u.ry),q=Math.sin(u.ry),a=x-u.x,b=z-u.z,lx=a*c-b*q,lz=a*q+b*c,w=u.kind==="sentry"?.9:u.kind==="cool"?1.3:u.kind==="wall"?1.6:1.8,h=u.kind==="wall"?.4:u.kind==="sentry"?.9:1.1;return Math.abs(lx)<w+r&&Math.abs(lz)<h+r}));
  const api={get rush(){return keptExtra?.rush024},
    orderRush(a,prev,next,rush){
      if(!s.on||techRace!==a||(!keptExtra?.rush024&&Object.keys(keptExtra||{}).length>=32))return false
      const old=keptExtra
      try{
        a.begin(next)
        keptExtra={...old,rush024:rush}
        if(!store())throw Error()
        return true
      }catch{keptExtra=old;a.begin(prev);return false}
    },buildMode,advanceBuild:plots.advance,get building(){return plots.building},suspendDisplay(){leaveBuild();lastDisplay=0},openPlot:plots.open,set story(v){story=v},set techRace(v){if(v&&s.on&&keptTech!==undefined)v.begin?.(keptTech);techRace=v},get techRace(){return techRace},openWorkbench,closeWorkbench,state:s,get rivals(){return race},trespass:()=>!!race?.trespass(),aimFor,prepare,begin,stop,step,role,pickTool,hud,map,harm,blast,blocks,add,store,recall,turn(){s.spin=(s.spin+Math.PI/4)%(Math.PI*2)},flip(){role(s.role==="engineer"?"security":"engineer")},wipe(){if(!saves.resetSite(gear.state))return false;closeWorkbench();kept=undefined;keptTech=undefined;keptExtra=null;techRace?.reset?.();this.drop();return true},hit(){s.cash=Math.max(0,s.cash-5000);say("Patched up at the security office: -$5K")},earn(n){pay(n)},drop(){closeWorkbench();kept=undefined;keptTech=undefined;keptExtra=null;story?.stop();race?.stop();raceEl.hidden=true;clear();s.on=false;bar.hidden=tip.hidden=true;tablet.visible=false;bootAge=-1},price:t=>price(t),site:()=>({served:s.served,uptime:s.uptime,units:s.units.length}),get engineer(){return s.on&&s.role==="engineer"},get hint(){return hint}};
  return api;
}
