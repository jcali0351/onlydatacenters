// Robot Bay: a private look at the robot models in the game's own light. Not linked from the game or the site.
import * as THREE from "./vendor/three.module.min.js";
import {factory} from "./cast/loader.js";
import {robotRig} from "./cast/robot-rig.js";
const {GLTFLoader,RGBELoader}=factory(THREE),$=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const TOUCH=matchMedia("(pointer:coarse)").matches||location.hash.includes("touch"),STILL=matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer=new THREE.WebGLRenderer({canvas:$("view"),antialias:!TOUCH,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,TOUCH?1.25:1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.01;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(48,1,.05,520);scene.background=new THREE.Color(0x9fbfd8);scene.fog=new THREE.Fog(0xabbac3,45,190);
const sun=new THREE.DirectionalLight(0xffdfb4,3.42);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.position.set(-29,25,24);scene.add(sun,sun.target,new THREE.HemisphereLight(0xbfd9f2,0x5d5a48,.63));
const size=()=>{renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener("resize",size);size();
const L=new GLTFLoader(),load=n=>L.loadAsync("cast/"+n+".glb"),rig=robotRig(THREE,{still:STILL});
const VIEWS={
  giant:["Spider boss","Nine metres tall, four legs, each foot planted before the next one lifts.",{r:19,y:4.4,h:4.4,a:.55}],
  swarm:["Spider swarm","The same model at half a metre, dozens at a time, each walking on its own.",{r:7.5,y:2.1,h:.35,a:.9}],
  spider:["Spider, close","The full-detail version, for a boss.",{r:3.3,y:1.25,h:.72,a:.6}],
  rack:["Rack robot","Built from servers. Status lights and optics glow.",{r:4.6,y:1.7,h:1.2,a:.35}],
  overlord:["Overlord","Already in the game as the final boss.",{r:7,y:2.4,h:1.9,a:.4}]};
let mode="giant",T=0,az=.55,tilt=0,zoom=1,drag=null,idle=9;const bay={},spots={};
function show(m){mode=m;az=VIEWS[m][2].a;tilt=0;zoom=1;$("name").textContent=VIEWS[m][0];$("line").textContent=VIEWS[m][1];for(const b of $("nav").children)b.setAttribute("aria-pressed",b.dataset.m===m);for(const k in spots)spots[k].forEach(o=>o.visible=k===m);const w=m==="giant"?20:m==="swarm"?11:4;Object.assign(sun.shadow.camera,{left:-w,right:w,top:w,bottom:-w,near:5,far:90});sun.shadow.camera.updateProjectionMatrix()}
for(const m in VIEWS){const b=document.createElement("button");b.textContent=VIEWS[m][0];b.dataset.m=m;b.onclick=()=>{show(m);history.replaceState(null,"","#"+m)};$("nav").append(b)}
addEventListener("pointerdown",e=>{if(e.target===$("view"))drag=[e.clientX,e.clientY]});addEventListener("pointermove",e=>{if(!drag)return;az-=(e.clientX-drag[0])*.007;tilt=THREE.MathUtils.clamp(tilt+(e.clientY-drag[1])*.004,-.35,.9);drag=[e.clientX,e.clientY];idle=0});addEventListener("pointerup",()=>drag=null);
addEventListener("wheel",e=>{zoom=THREE.MathUtils.clamp(zoom*Math.exp(e.deltaY*.0012),.35,2.2)},{passive:true});
addEventListener("keydown",e=>{if(e.key==="ArrowLeft")az-=.12;if(e.key==="ArrowRight")az+=.12;idle=0});
// Swarm: each spider steers toward a wandering point and away from its neighbours.
const minis=[];
function moveSwarm(dt){
  for(const s of minis){
    s.think-=dt;if(s.think<0){s.think=.8+Math.random()*2.2;const a=Math.random()*6.283,r=1+Math.random()*4.6;s.gx=Math.cos(a)*r;s.gz=Math.sin(a)*r;s.pace=Math.random()<.18?0:.7+Math.random()*1.5}
    let dx=s.gx-s.x,dz=s.gz-s.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;for(const o of minis)if(o!==s){const ax=s.x-o.x,az=s.z-o.z,q=ax*ax+az*az;if(q<.55&&q>1e-4){dx+=ax/q*.28;dz+=az/q*.28}}
    const want=Math.atan2(dx,dz),e=Math.atan2(Math.sin(want-s.ry),Math.cos(want-s.ry));s.ry+=THREE.MathUtils.clamp(e,-dt*4.5,dt*4.5);const v=d<.4?0:s.pace*Math.max(0,Math.cos(e));s.v+=(v-s.v)*(1-Math.exp(-dt*6));s.x+=Math.sin(s.ry)*s.v*dt;s.z+=Math.cos(s.ry)*s.v*dt;
    bay.swarm.place(s.i,{x:s.x,z:s.z,ry:s.ry,size:s.size});
  }
}
function walk(p,k,ph,mv,still){ // two-legged walk: hips swing, the trailing knee folds, arms counter-swing
  const s=Math.sin(ph),c=Math.cos(ph),q=(a,x)=>a.rotation.x=x;q(p.legL,-.42*s*mv);q(p.legR,.42*s*mv);q(p.shinL,(.12+.62*Math.max(0,c))*mv);q(p.shinR,(.12+.62*Math.max(0,-c))*mv);q(p.armL,.34*s*mv);q(p.armR,-.34*s*mv);q(p.foreL,-.28*mv-.1);q(p.foreR,-.28*mv-.1);
  p.torso.rotation.y=.07*s*mv;p.torso.rotation.z=.025*c*mv;p.head.rotation.y=-.07*s*mv+(still?0:Math.sin(T*.6)*.3*(1-mv));
}
function step(dt,draw=true){
  T+=dt;idle+=dt;if(!STILL&&!drag&&idle>3)az+=dt*.07;const[,,v]=VIEWS[mode],focus=V(0,v.h,0);
  if(mode==="giant"){const a=T*.16+.6,R=9,s=bay.giant.all[0];bay.giant.place(0,{x:Math.cos(a)*R,z:-Math.sin(a)*R,ry:Math.atan2(-Math.sin(a),-Math.cos(a)),size:6,aim:Math.sin(T*.5)*.5});bay.giant.step(dt);focus.x=s.x*.62;focus.z=s.z*.62}
  if(mode==="spider"){bay.close.place(0,{x:0,z:0,ry:.15+Math.sin(T*.35)*.45,size:1});bay.close.step(dt)}
  if(mode==="swarm"){moveSwarm(dt);bay.swarm.step(dt)}
  if(mode==="rack"){const w=(Math.sin(T*.4)+1)/2>.35?1:0;bay.mv=(bay.mv||0)+(w-(bay.mv||0))*(1-Math.exp(-dt*4));bay.ph=(bay.ph||0)+dt*4.6*bay.mv;walk(bay.rack.p,1,bay.ph,bay.mv,STILL);bay.rack.root.position.y=.035*Math.abs(Math.cos(bay.ph))*bay.mv}
  if(mode==="overlord")walk(bay.over.p,1,T*2.6,.75,STILL);
  const r=v.r*zoom*(innerWidth<innerHeight?1.75:1),y=Math.max(.15,v.y+tilt*v.r);cam.position.set(focus.x+Math.sin(az)*r,y,focus.z+Math.cos(az)*r);cam.lookAt(focus);sun.target.position.set(focus.x,0,focus.z);sun.position.set(focus.x-29,25,focus.z+24);
  if(draw)renderer.render(scene,cam);
}
(async()=>{
  const ground=new THREE.Mesh(new THREE.CircleGeometry(170,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xd6d6d2,roughness:.93}));ground.receiveShadow=true;scene.add(ground);
  new THREE.TextureLoader().load("cast/asphalt_02_Diffuse.jpg",t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(70,70);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;ground.material.map=t;ground.material.needsUpdate=true});
  new RGBELoader().loadAsync("cast/kloofendal_48d_partly_cloudy_puresky_hdri.hdr").then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;scene.background=t;scene.backgroundIntensity=.71;scene.environment=new THREE.PMREMGenerator(renderer).fromEquirectangular(t).texture;ground.material.envMapIntensity=.48});
  const[sp,mini,rk,ov,van,truck]=await Promise.all(["bot-spider","bot-spider-mini","bot-rack","overlord","van-graffiti","truck-dump"].map(load));
  bay.giant=rig.spiders(sp,1);bay.close=rig.spiders(sp,1);bay.swarm=rig.spiders(mini,TOUCH?24:48,{detail:"_mid"});scene.add(bay.giant.group,bay.close.group,bay.swarm.group);
  for(let i=0;i<bay.swarm.all.length;i++){const a=i*2.4,r=.8+Math.sqrt(i)*.72;minis.push({i,x:Math.cos(a)*r,z:Math.sin(a)*r,ry:a,v:0,pace:1,think:0,gx:0,gz:0,size:.30+(i*7%5)*.025})}
  bay.rack=rig.rack(rk);scene.add(bay.rack.root);
  const o=ov.scene;o.scale.setScalar(1.75);const p={};o.traverse(x=>{if(x.isMesh)x.castShadow=x.receiveShadow=true;if(x.name)p[x.name]=x});const seen=new Set();o.traverse(x=>{if(x.isMesh&&x.material.map&&!seen.has(x.material))x.material=rig.glow(x.material)});bay.over={p};scene.add(o);
  // A van and a truck for scale.
  const props=[[van,5.5,-1.6,.2,.35],[truck,6.3,1.9,-.3,1.9]].map(([g,long,x,z,ry])=>{const b=new THREE.Box3().setFromObject(g.scene),k=long/(b.max.x-b.min.x),h=new THREE.Group();g.scene.scale.multiplyScalar(k);g.scene.position.y=-b.min.y*k;g.scene.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});h.add(g.scene);h.position.set(x,0,z);h.rotation.y=ry;scene.add(h);return h});
  spots.giant=[bay.giant.group,...props];spots.spider=[bay.close.group];spots.swarm=[bay.swarm.group];spots.rack=[bay.rack.root];spots.overlord=[o];
  $("load").remove();const h=location.hash.slice(1).split("-")[0];show(VIEWS[h]?h:"giant");document.body.dataset.ready="1";
  let last=performance.now();const frame=now=>{requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;step(dt)};requestAnimationFrame(frame);
})().catch(e=>{$("load").textContent="The robots didn't load. Reload the page to try again.";console.error(e)});
window.__bay={step,show,bay,renderer,cam,set az(v){az=v;idle=0},set zoom(v){zoom=v},set tilt(v){tilt=v}};
