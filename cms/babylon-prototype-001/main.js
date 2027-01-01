import {Color3,DirectionalLight,DynamicTexture,HemisphericLight,Mesh,MeshBuilder,PBRMaterial,PhysicsAggregate,PhysicsShapeType,PointLight,SpotLight,StandardMaterial,Texture,TransformNode,Vector3} from '@babylonjs/core';
import * as B from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import Havok from '@babylonjs/havok';
import {buildBenchmarkScene} from './hall';
const $=id=>document.getElementById(id),V=B.Vector3,canvas=$('world');
async function boot(){
 const hk=await Havok({locateFile:()=>new URL('HavokPhysics.wasm',document.baseURI).href});
 const engine=new B.Engine(canvas,true,{stencil:true}),scene=new B.Scene(engine);
 const gravity=new V(0,-9.81,0),down=new V(0,-1,0);
 scene.enablePhysics(gravity,new B.HavokPlugin(true,hk));
 const cam=new B.FreeCamera('Walk',new V(0,2,-18),scene);cam.minZ=.04;cam.fov=1.04;cam.inputs.clear();
 const {addBox,sunLight}=buildBenchmarkScene({BABYLON:{Color3,DirectionalLight,DynamicTexture,HemisphericLight,Mesh,MeshBuilder,PBRMaterial,PhysicsAggregate,PhysicsShapeType,PointLight,SpotLight,StandardMaterial,Texture,TransformNode,Vector3},scene});
 const actor=new B.TransformNode('Engineer',scene);
 async function load(n){
  const g=await B.SceneLoader.ImportMeshAsync('', '../cast/',n+'.glb',scene);
  const root=g.meshes[0];root.name=n;
  g.meshes.forEach(m=>{m.isPickable=false;m.receiveShadows=true});
  return {root,g}
 }
 const [hero,aisle,frame,rack,unit]=await Promise.all(['hero-john','hall-aisle','kit-rack-orv3','kit-rack-eia','kit-chassis-4u-eia'].map(load));
 hero.root.parent=actor;
 const bounds=hero.root.getHierarchyBoundingVectors(true);
 const scale=1.8/(bounds.max.y-bounds.min.y);hero.root.scaling.scaleInPlace(scale);hero.root.position.y=-bounds.min.y*scale;
 hero.g.animationGroups.forEach(a=>a.stop());
 const walk=hero.g.animationGroups.find(a=>a.name==='Walking');walk.start(true);walk.pause();
 function bank(x,z,yaw){
  const group=new B.TransformNode('ORv3',scene);group.position.set(x,.75,z);group.rotation.y=yaw;
  for(const r of [aisle.root,frame.root])r.clone('row',group).parent=group;
 }
 for(const sign of [-1,1]){
  for(let row=0;row<2;row++){
   for(let i=0;i<10;i++)bank(sign*(2.3+row*4),10+i*.61,sign*Math.PI/2);
   addBox('row boundary',{w:1.08,h:2.286,d:6.1,x:sign*(2.3+row*4),y:1.893,z:12.745,visible:false});
  }
 }
 aisle.root.setEnabled(false);frame.root.setEnabled(false);
 rack.root.position.set(0,.75,17.5);
 for(let i=1;i<=37;i+=4){
  const a=rack.g.transformNodes.find(t=>t.name==='snap_u'+String(i).padStart(2,'0'));
  a.computeWorldMatrix(true);unit.root.clone('4U').position.copyFrom(a.getAbsolutePosition());
 }
 unit.root.setEnabled(false);
 addBox('42U boundary',{w:.6,h:2,d:1.2,x:0,y:1.75,z:17.5,visible:false});
 const start=new V(0,.96,-15),body=new B.PhysicsCharacterController(start.clone(),{capsuleHeight:1.8,capsuleRadius:.32},scene);
 body.keepDistance=.025;
 let yaw=0,pitch=-.085,third=true,stickX=0,stickZ=0,keys=new Set(),drag=null,moving=false,last=0;
 function view(){third=!third;actor.setEnabled(third);$('view').textContent=third?'First person':'Third person'}
 function stop(){keys.clear();drag=null;stickX=stickZ=0;$('stick').firstElementChild.style.transform=''}
 $('view').onclick=view;
 $('reset').onclick=()=>{stop();body.setPosition(start.clone());body.setVelocity(V.Zero());yaw=0;pitch=-.085};
 onblur=stop;onresize=()=>engine.resize();
 onkeydown=e=>{keys.add(e.code);if(e.code==='KeyV'&&!e.repeat)view()};
 onkeyup=e=>keys.delete(e.code);
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
 canvas.onpointermove=e=>{if(drag?.pointerId!==e.pointerId)return;yaw+=(e.clientX-drag.clientX)*.005;pitch=Math.max(-1,Math.min(.85,pitch-(e.clientY-drag.clientY)*.005));drag=e};
 canvas.onlostpointercapture=()=>drag=null;
 const pad=$('stick');
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
 pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;let r=pad.getBoundingClientRect(),x=e.clientX-r.left-55,z=55-e.clientY+r.top,d=Math.max(36,Math.hypot(x,z));stickX=x/d;stickZ=z/d;pad.firstElementChild.style.transform='translate('+stickX*32+'px,'+(-stickZ*32)+'px)'};
 pad.onlostpointercapture=()=>{stickX=stickZ=0;pad.firstElementChild.style.transform=''};
 const key=(k,a)=>Number(keys.has('Key'+k)||keys.has('Arrow'+a));
 scene.onBeforePhysicsObservable.add(()=>{
  const dt=Math.max(.001,Math.min(.05,engine.getDeltaTime()/1000)),sup=body.checkSupport(dt,down);
  let x=stickX+key('D','Right')-key('A','Left'),z=stickZ+key('W','Up')-key('S','Down'),speed=3.1/Math.max(1,Math.hypot(x,z));
  let v=new V(x*Math.cos(yaw)+z*Math.sin(yaw),0,z*Math.cos(yaw)-x*Math.sin(yaw)).scale(speed);
  if(sup.supportedState===B.CharacterSupportedState.SUPPORTED)v.y=-(v.x*sup.averageSurfaceNormal.x+v.z*sup.averageSurfaceNormal.z)/Math.max(.55,sup.averageSurfaceNormal.y);
  else v.y=body.getVelocity().y-9.81*dt;
  body.setVelocity(v);body.integrate(dt,sup,gravity);
 });
 scene.onBeforeRenderObservable.add(()=>{
  const p=body.getPosition(),run=V.DistanceSquared(actor.position,new V(p.x,p.y-.925,p.z))>.00001;
  actor.position.set(p.x,p.y-.925,p.z);actor.rotation.y=yaw;
  if(run!==moving){moving=run;if(run)walk.play(true);else walk.pause()}
  const eye=new V(p.x,p.y+.69,p.z),dir=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  cam.position.copyFrom(eye);
  if(third){
   const back=dir.scale(-3.2);back.y+=.45;
   const hit=scene.pickWithRay(new B.Ray(eye,back.normalizeToNew(),back.length()),m=>m.isPickable&&m.isVisible&&m.name!=='skyDome');
   cam.position.addInPlace(back.scale(hit?.hit?Math.max(.01,(hit.distance-.16)/back.length()):1));
  }
  cam.setTarget(eye.add(dir.scale(4)));
  if(performance.now()-last>200){
   last=performance.now();document.body.dataset.pos=JSON.stringify(p.asArray().map(v=>+v.toFixed(3)));const i=p.z< -3?0:p.z<5.5?1:p.z<15?2:3;
   $('zone').textContent=['01 / CAMPUS','02 / OPERATIONS','03 / ORv3 AISLE','04 / EIA-310'][i];
   $('title').textContent=['Enter Hall 04','Cross the operations room','Follow the center aisle','Inspect the 42U rack'][i];
   $('hint').textContent=['Walk up the steps through the glass doors','Continue through the central opening','Look across the 48OU rows','Ten 4U chassis · separate EIA frame'][i];
   $('fps').textContent='HAVOK  /  '+Math.round(engine.getFps())+' FPS';
  }
 });
 document.body.dataset.ready='yes';engine.runRenderLoop(()=>scene.render());
}
boot().catch(e=>{console.error(e);$('title').textContent='Walkthrough unavailable';$('hint').textContent='Check WebAssembly and reload.'});
