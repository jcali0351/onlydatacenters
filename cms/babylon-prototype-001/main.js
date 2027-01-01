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
 const walk=hero.g.animationGroups.find(a=>a.name==='Walking');walk.start(true);walk.goToFrame(walk.from+(walk.to-walk.from)*.02);walk.pause();
 function bank(x,z,yaw){
  const group=new B.TransformNode('ORv3',scene);group.position.set(x,.75,z);group.rotation.y=yaw;
  for(const r of [aisle.root,frame.root])r.clone('row',group).parent=group;
 }
 for(const sign of [-1,1]){
  for(let row=0;row<2;row++){
   for(let i=0;i<10;i++)bank(sign*(2.3+row*4),10+i*.61,-sign*Math.PI/2);
   addBox('row boundary',{w:1.08,h:2.286,d:6.1,x:sign*(2.3+row*4),y:1.893,z:12.745,visible:false});
  }
 }
 aisle.root.setEnabled(false);frame.root.setEnabled(false);
 const [four,duct,cdu]=await Promise.all(['hall-four','env-duct','hall-cdu'].map(load));
 rack.root.position.set(0,.75,17.5);
 for(let i=1;i<=37;i+=4){
  const a=rack.g.transformNodes.find(t=>t.name==='snap_u'+String(i).padStart(2,'0'));
  a.computeWorldMatrix(true);const q=a.getAbsolutePosition();
  if(i===1||i===5)unit.root.clone('4U').position.copyFrom(q);
  else {const m=four.root.clone('GPU');m.scaling.set(.293,.248,-.32);m.rotationQuaternion=null;m.rotation.y=0;m.position.set(0,q.y+.088,17.21)}
 }
 unit.root.setEnabled(false);
 addBox('42U boundary',{w:.6,h:2,d:1.2,x:0,y:1.75,z:17.5,visible:false});
 four.root.setEnabled(false);duct.root.setEnabled(false);cdu.root.setEnabled(false);
 const C=B.Color3.FromHexString,mat=n=>scene.getMaterialByName('mat'+n);
 function finish(name,type,u,v,color,rough,metal){
  const m=mat(name);
  for(const [field,id] of [['albedoTexture','c'],['bumpTexture','n']]){
   const t=new B.Texture('../cast/surf-'+type+'-'+id+'.jpg',scene);
   t.uScale=u;t.vScale=v;t.anisotropicFilteringLevel=8;m[field]=t
  }
  m.bumpTexture.level=.48;m.albedoColor=C(color);m.roughness=rough;m.metallic=metal
 }
 finish('Concrete','concrete',4,1,'#babfc3',.73,.05);
 finish('InteriorWall','concrete',7,2,'#879599',.7,.06);
 finish('Asphalt','asphalt',9,5,'#989898',.83,0);
 finish('FacadeWall','metal',2,1,'#4d6578',.42,.42);
 finish('NocFloor','concrete',9,3,'#aebabb',.29,.1);
 finish('DcFloor','concrete',8,5,'#c9d6e0',.52,.15);
 mat('WindowGlass').alpha=.34;
 scene.getLightByName('hemiFill').intensity=.44;
 sunLight.intensity=1.35;
 scene.getLightByName('hallColdLight').position.set(0,3.45,14.8);
 scene.getLightByName('hallColdLight').intensity=18;
 scene.getLightByName('nocCeilingLight').diffuse=C('#ffdba8');
 scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.012;scene.fogColor=C('#88a0b1');
 function solid(hex,light=false){const m=new B.StandardMaterial(hex,scene);m.diffuseColor=C(hex);m.specularColor=C('#000000');m.disableLighting=true;m.emissiveColor=C(hex).scale(.25);if(light){m.disableLighting=true;m.emissiveColor=C(hex)}return m}
 const trim=solid('#172129'),warm=solid('#fff3db',true),ice=solid('#50e3fb',true),green=solid('#88efae',true),gold=solid('#ffb751',true);
 const groups=new Map();
 function bar(m,x,y,z,w,h,d){
  const a=B.MeshBuilder.CreateBox('trim',{width:w,height:h,depth:d},scene);a.position.set(x,y,z);a.material=m;
  if(!groups.has(m))groups.set(m,[]);groups.get(m).push(a)
 }
 function label(text,x,y,z,w,h,rev=false){
  const t=new B.DynamicTexture('wayfinding',{width:1024,height:192},scene,true),c=t.getContext();
  c.fillStyle='#0b1821';c.fillRect(0,0,1024,192);c.fillStyle='#08cee9';c.fillRect(0,0,18,192);c.fillStyle='#f2f7fb';c.font='bold 102px Arial';c.textBaseline='middle';c.fillText(text,55,101,920);t.update();
  const m=new B.StandardMaterial('ink',scene);m.disableLighting=true;m.emissiveTexture=t;
  const plane=B.MeshBuilder.CreatePlane('directory',{width:w,height:h},scene);plane.position.set(x,y,z);plane.rotation.y=rev?Math.PI:0;plane.material=m;plane.isPickable=false
 }
 label('04   /   DATA HALL',0,4.54,-3.25,5.25,.93);
 label('04     COMPUTE',0,3.81,5.27,3.8,.65);
 label('EIA    /    42U',0,2.83,16.91,.73,.14);
 label('04   /   OPERATIONS',0,3.77,5.72,4,.68,true);
 label('ODC MATRIX    /    04',0,5,23.01,7,1.22);
 for(let i=-23;i<=23;i++)bar(trim,i*.57,5.86,-3.22,.039,2.44,.105);
 for(const s of [-1,1]){
  for(let j=0;j<9;j++)bar(trim,s*(1.72+j*.15),2.26,-3.25,.048,3,.15);
  bar(warm,s*1.65,2.26,-3.34,.045,2.97,.045);
  bar(ice,s*2.95,2.26,-3.34,.022,2.96,.045);
  for(let j=0;j<5;j++)bar(warm,s*1.5,.15*(j+1)-.055,-7.507+j*.42,1.8,.016,.025);
  for(let i=0;i<5;i++){
   const a=duct.root.clone('duct');a.rotationQuaternion=null;a.rotation.y=Math.PI/2;a.position.set(s*2.47,4.21,7.7+i*3)
  }
  if(s===1)for(const z of [9.5,14.5]){
   const a=cdu.root.clone('cooling');a.rotationQuaternion=null;a.rotation.y=Math.PI/2;a.scaling.set(1,1.22,-.6);a.position.set(12.8,1.54,z)
  }
  for(const x of [1.46,3.18,5.48]){
   bar(trim,s*x,3.31,12.745,.16,.16,6.24);bar(warm,s*x,3.222,12.745,.085,.02,6.18);
   for(let i=0;i<6;i++)bar(trim,s*x,5.26,9.78+i*1.19,.022,3.82,.022)
  }
  for(let j=0;j<2;j++){
   const x=s*(2.3+j*4);
   label((s<0?'A':'B')+'0'+(j+1)+'   ORv3',x,2.82,9.665,.96,.18);
   bar(trim,x,1.885,9.684,1.06,2.26,.04);
   for(let k=0;k<30;k++)bar(mat('BrushedSteel'),x,1.16+k*.048,9.645,.79,.013,.05);
   bar(ice,x-.46,1.9,9.65,.018,2.18,.04);
   for(let i=0;i<10;i++){
    const z=10+i*.61;
    bar(trim,x-s*.545,1.88,z-.293,.048,2.26,.025);
    for(let k=0;k<19;k++)bar((k+3*i)%13===0?gold:k%3?green:ice,x-s*.568,1+k*.101,z-.24,.015,.009,.026)
   }
  }
  bar(ice,s*1.45,.754,12.75,.014,.005,6.3);
  bar(trim,s*.28,1.75,16.906,.038,2,.042);
  for(let i=0;i<10;i++)bar(i===7?gold:green,s*.278,.96+i*.178,16.878,.016,.01,.013);
  for(let i=0;i<14;i++)bar(trim,s*(i+.5),4.95,23.12,.035,4.3,.16);
  for(let i=0;i<8;i++)bar(warm,s*4.5,6.48,-1+i*3.25,6.4,.038,.105)
 }
 for(const a of groups.values()){const m=B.Mesh.MergeMeshes(a,true,true);m.isPickable=false}
 for(const m of scene.meshes)if(/^eastFacilityCrah|^eastCrahStrip/.test(m.name))m.isVisible=false;
 const sh=new B.DynamicTexture('contact',256,scene,false),ctx=sh.getContext();
 for(let i=0;i<42;i++){ctx.fillStyle='rgba(0,7,14,.028)';ctx.fillRect(i,i,256-i*2,256-i*2)}sh.update();sh.hasAlpha=true;
 const sm=solid('#000000');sm.diffuseTexture=sh;sm.useAlphaFromDiffuseTexture=true;sm.disableLighting=true;
 function ao(x,z,w,d,y=.757){const o=B.MeshBuilder.CreateGround('ambient',{width:w,height:d},scene);o.position.set(x,y,z);o.material=sm;o.isPickable=false}
 for(const x of [-6.3,-2.3,2.3,6.3])ao(x,12.745,2,7.8);
 ao(0,17.5,1.34,2.32);
 ao(0,-4,6.8,3.18);
 for(let i=0;i<5;i++)ao(0,-7.29+i*.42,6,.39,.15*(i+1)+.003)

 for(let i=0;i<15;i++)barFloor(0,6+i*1.2,27,.009);
 for(let i=-11;i<=11;i++)barFloor(i*1.2,14.6,.009,17.8);
 function barFloor(x,z,w,d){const a=B.MeshBuilder.CreateBox('joint',{width:w,height:.001,depth:d},scene);a.position.set(x,.751,z);a.material=trim;a.isPickable=false}
 const contact=B.MeshBuilder.CreateGround('footprint',{width:1.08,height:.94},scene);
 contact.isPickable=false;contact.material=sm;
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
  actor.position.set(p.x,p.y-.925,p.z);actor.rotation.y=yaw;contact.position.set(p.x,p.z< -7.5?.004:p.z< -5.4?.15*(1+Math.floor((p.z+7.5)/.42))+.009:.758,p.z);contact.isVisible=third&&Math.abs(actor.position.y-contact.position.y)<.09;
  if(run!==moving){moving=run;if(run)walk.play(true);else {walk.goToFrame(walk.from+(walk.to-walk.from)*.02);walk.pause()}}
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
