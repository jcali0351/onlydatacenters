import * as T from "./vendor/three.module.min.js";
import {factory} from "./cast/loader.js";
import {robotRig} from "./cast/robot-rig.js";
const $=id=>document.getElementById(id),canvas=$("view"),info=$("info");
const models={"bot-spider":"Spider","bot-rack":"Rack","bot-spider-mini":"Mini",overlord:"Overlord","bot-riot":"Riot","bot-scrap":"Scrap",stalker:"Stalker"};
const mobile=matchMedia("(pointer:coarse)").matches||innerWidth<650;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const {GLTFLoader}=factory(T),loader=new GLTFLoader(),rig=robotRig(T,{still:true});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.01,60);
const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.6));
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
scene.add(new T.HemisphereLight(0xe8f6ff,0x8da7c0,1.6));
function light(x,y,z,color,k){const l=new T.DirectionalLight(color,k);l.position.set(x,y,z);scene.add(l)}
light(3,6,4,0xffe8cd,3.1);light(-3,2,-4,0x62dfff,4);light(-4,1,3,0xb7daff,1.2);
const stand=new T.Group();scene.add(stand);
for(const [r,w,c] of [[1.18,.012,0x56dfff],[1.23,.003,0x87b9d0],[.91,.003,0x589db8]]){
 const ring=new T.Mesh(new T.RingGeometry(r-w,r,128),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;stand.add(ring)
}
const base=new T.Mesh(new T.CylinderGeometry(1.24,1.26,.075,96),new T.MeshStandardMaterial({color:0x172939,roughness:.7}));base.position.y=-.041;stand.add(base);
let obj,serial=0,angle=.54,pitch=.18,zoom=1,drag,last=0,raf=0,spin=false;
function draw(){
 const a=cam.aspect,d=1.05/(Math.sin(Math.atan(Math.tan(Math.PI/9)*Math.min(a,1)))*zoom);
 cam.position.setFromSphericalCoords(d,Math.PI/2-pitch,angle);cam.lookAt(0,0,0);renderer.render(scene,cam)
}
function size(){cam.aspect=canvas.clientWidth/canvas.clientHeight;cam.updateProjectionMatrix();renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}
new ResizeObserver(size).observe(canvas);size();
function frame(now){if(!spin||document.hidden)return;if(now-last>=32){angle+=Math.min(60,now-last)*.00032;last=now;draw()}raf=requestAnimationFrame(frame)}
function rotate(on){cancelAnimationFrame(raf);spin=on;$("spin").setAttribute("aria-pressed",String(on));if(on&&!document.hidden)raf=requestAnimationFrame(frame)}
document.addEventListener("visibilitychange",()=>rotate(spin));reduced.onchange=()=>rotate(false);
function reset(){angle=.54;pitch=.18;zoom=1;draw()}
function adjust(x,y,k=1){rotate(false);angle+=x;pitch=T.MathUtils.clamp(pitch+y,.02,1.21);zoom=T.MathUtils.clamp(zoom*k,.7,2.4);draw()}
$("spin").onclick=()=>rotate(!spin);$("reset").onclick=()=>{rotate(false);reset()};
$("more").onclick=()=>adjust(0,0,1.18);$("less").onclick=()=>adjust(0,0,1/1.18);
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e;rotate(false)};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{if(drag&&drag.pointerId===e.pointerId){adjust((drag.clientX-e.clientX)*.009,(e.clientY-drag.clientY)*.007);drag=e}};
canvas.onkeydown=e=>{const v={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,.1],ArrowDown:[0,-.1],"+":[0,0,1.18],"-":[0,0,1/1.18]}[e.key];if(Array.isArray(v)){e.preventDefault();adjust(...v)}};
function dispose(root,keepMaps=false){
 root.traverse(o=>{if(!o.isMesh)return;o.dispose?.();o.geometry.dispose();for(const mat of [].concat(o.material)){if(!keepMaps)for(const v of Object.values(mat))if(v?.isTexture)v.dispose();mat.dispose()}})
}
async function show(id){
 const seq=++serial;rotate(false);delete document.body.dataset.model;
 info.textContent="Loading "+models[id]+"…";
 for(const b of $("nav").children)b.setAttribute("aria-pressed",String(b.dataset.id===id));
 if(obj){scene.remove(obj);dispose(obj);obj=null;draw()}
 try{
  const g=await loader.loadAsync("cast/"+id+".glb");
  if(seq!==serial){dispose(g.scene);return}
  let root=g.scene;
  if(id.startsWith("bot-spider")){
   const sp=rig.spiders(g,1,{detail:id.endsWith("mini")?"_mid":"",shadow:false});
   sp.place(0,{x:0,z:0,ry:0,size:1});sp.step(.016);root=sp.group;
  }else if(id==="bot-rack")root=rig.rack(g,{shadow:false}).root;
  if(root!==g.scene)dispose(g.scene,true);
  const box=new T.Box3().setFromObject(root),v=box.getSize(new T.Vector3());
  if(!Number.isFinite(v.length())||!v.length())throw Error("Empty geometry");
  const scale=2/Math.max(v.y,Math.hypot(v.x,v.z));
  const holder=new T.Group();holder.add(root);root.position.sub(box.getCenter(new T.Vector3()));holder.scale.setScalar(scale);
  stand.position.y=-v.y*scale*.5-.01;scene.add(holder);obj=holder;
  reset();canvas.setAttribute("aria-label",models[id]+" robot, interactive 3D view");
  info.textContent=models[id].toUpperCase()+"  /  "+renderer.info.render.triangles.toLocaleString("en-US")+" scene triangles";
  document.body.dataset.model=id;
  rotate(!reduced.matches&&!mobile);
 }catch{if(seq===serial)info.textContent="Unable to display "+models[id]+". Select a model to retry."}
}
for(const [id,label] of Object.entries(models)){
 const b=document.createElement("button");b.textContent=label;b.dataset.id=id;b.onclick=()=>show(id);$("nav").append(b)
}
show(mobile?"bot-spider-mini":"bot-spider");
