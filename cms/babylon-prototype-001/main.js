import {tablet} from './tablet.js'
import {roomTone} from '../cast/s22-mix.js'
import {record,brief} from './campaign.mjs'
import {district} from './district.js'
import {encounter} from './security.js'
import {buildLot} from './assembly.js';import {lot as expansionData} from './lot.js';
import originalIdle from './relaxed.json';
import {key as saveKey,read,commit,replay,steps} from './route.js';
import {Color3,DirectionalLight,DynamicTexture,HemisphericLight,Mesh,MeshBuilder,PBRMaterial,PhysicsAggregate,PhysicsShapeType,PointLight,SpotLight,StandardMaterial,Texture,TransformNode,Vector3} from '@babylonjs/core';
import * as B from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import Havok from '@babylonjs/havok';
import {buildBenchmarkScene} from './hall';
const $=id=>document.getElementById(id),V=B.Vector3,canvas=$('world');
async function boot(){
 const campaign=new URLSearchParams(location.search).get('mode')==='build'
 const hk=await Havok({locateFile:()=>new URL('HavokPhysics.wasm',document.baseURI).href});
 const engine=new B.Engine(canvas,true,{stencil:true}),scene=new B.Scene(engine);
 const gravity=new V(0,-9.81,0),down=new V(0,-1,0);
 scene.enablePhysics(gravity,new B.HavokPlugin(true,hk));
 const cam=new B.FreeCamera('Walk',new V(0,2,-18),scene);cam.minZ=.04;cam.fov=1.04;cam.inputs.clear();
 const {addBox,sunLight}=buildBenchmarkScene({town:!campaign,BABYLON:{Color3,DirectionalLight,DynamicTexture,HemisphericLight,Mesh,MeshBuilder,PBRMaterial,PhysicsAggregate,PhysicsShapeType,PointLight,SpotLight,StandardMaterial,Texture,TransformNode,Vector3},scene});
 const actor=new B.TransformNode('Engineer',scene);
 async function load(n){
  const g=await B.SceneLoader.ImportMeshAsync('', '../cast/',n+'.glb',scene);
  const root=g.meshes[0];root.name=n;
  g.meshes.forEach(m=>{m.isPickable=false;m.receiveShadows=true});
  return {root,g}
 }
 async function avatar(){
  // Validate both versioned files before touching the scene.
  let kit
  try{
   async function verified(file,expected){
    const res=await fetch('./'+file)
    if(!res.ok)throw Error(file)
    const bytes=await res.arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==expected)throw Error(file)
    return new Uint8Array(bytes)
   }
   const [glb,pose]=await Promise.all([
    verified('hero-john-v007b.glb','136e3030b9976390b2e878b93e6e789f4e98950b8fbd3bc3507b34cdb8fd680b'),
    verified('relaxed-v007b.json','12b661a1bdbce49f5b57874600b7d977342bc3da26da1acbcc3bef89d08bf627')
   ])
   const relaxed=JSON.parse(new TextDecoder().decode(pose))
   kit=await B.LoadAssetContainerAsync(glb,scene,{pluginExtension:'.glb'})
   if(!['Walking','Running'].every(n=>kit.animationGroups.some(g=>g.name===n)))throw Error('clips')
   kit.meshes.forEach(m=>{m.isPickable=false;m.receiveShadows=true})
   const root=kit.meshes[0];root.name='hero-john'
   kit.addAllToScene()
   return {hero:{root,g:kit},relaxed}
  }catch{
   kit?.dispose()
   return {hero:await load('hero-john'),relaxed:originalIdle}
  }
 }
 const [{hero,relaxed},aisle,frame,rack,unit]=await Promise.all([avatar(),...['hall-aisle','kit-rack-orv3','kit-rack-eia','kit-chassis-4u-eia'].map(load)]);
 hero.root.parent=actor;
 const bounds=hero.root.getHierarchyBoundingVectors(true);
 const scale=1.8/(bounds.max.y-bounds.min.y);hero.root.scaling.scaleInPlace(scale);hero.root.position.y=-bounds.min.y*scale;
 hero.g.animationGroups.forEach(a=>a.stop());
 const walk=hero.g.animationGroups.find(a=>a.name==='Walking'),jog=hero.g.animationGroups.find(a=>a.name==='Running');
 // Quaternius via KinemIQ CC0 Idle_relaxed, retargeted using Babylon AnimatorAvatar.
 // Upper body deltas on native mean pose. Fixed rest hips and legs avoid root drift.
 const idle=new B.AnimationGroup('Relaxed',scene)
 for(const {target,animation:a} of walk.targetedAnimations){
  const prop=a.targetProperty,clip=a.clone(),keys=relaxed[target.name];
  const rest=target[prop].clone()
  clip.setKeys(keys&&prop==='rotationQuaternion'?keys.map(([frame,...q])=>({frame,value:B.Quaternion.FromArray(q)})):[{frame:0,value:rest},{frame:150,value:rest}])
  idle.addTargetedAnimation(clip,target)
 }
 for(const g of [idle,walk,jog]){g.start(true);g.weight=g===idle?1:0}
 idle.goToFrame(0);
 const lastP=new V(0,.96,-15)
 let pace=0,blend=0,fast=0
 function drive(p){
  const dt=Math.max(.001,Math.min(.08,engine.getDeltaTime()/1000)),dx=p.x-lastP.x,dz=p.z-lastP.z,dist=Math.hypot(dx,dz)
  lastP.copyFrom(p)
  if(dist>1){actor.rotation.y=yaw;pace=blend=fast=0}
  const speed=dist>.45?0:Math.min(3.1,dist/dt)
  const smooth=1-Math.exp(-dt*15)
  pace+=(speed-pace)*smooth
  const target=speed>.1?Math.atan2(dx,dz):yaw
  const delta=target-actor.rotation.y
  actor.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*12))
  blend+=((speed>.08?1:0)-blend)*smooth
  fast+=(Math.min(1,Math.max(0,(pace-1.65)/1.1))-fast)*smooth
  idle.weight=1-blend;walk.weight=blend*(1-fast);jog.weight=blend*fast
  walk.speedRatio=Math.max(.38,Math.min(1.35,pace/1.56));jog.speedRatio=Math.max(.42,pace/5.4)
 }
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
 if(!campaign)for(let i=1;i<=37;i+=4){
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
  if(!campaign)bar(trim,s*.28,1.75,16.906,.038,2,.042);
  if(!campaign)for(let i=0;i<10;i++)bar(i===7?gold:green,s*.278,.96+i*.178,16.878,.016,.01,.013);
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
 const expansion=campaign&&new URLSearchParams(location.search).get('lot')==='05B'
 let site
 const security=campaign&&!expansion&&new URLSearchParams(location.search).get('mission')==='security'
 const start=expansion?new V(58,.96,-4):new V(0,.96,-15),body=new B.PhysicsCharacterController(start.clone(),{capsuleHeight:1.8,capsuleRadius:.32},scene);

 let audioRoom=null,context=null,enabled=false,previous=null,travel=0,bedAt=0
 if(!security){
   const toggle=document.createElement('button')
   toggle.id='foley';toggle.textContent='Audio';toggle.title='Ambient sound and footsteps'
   toggle.setAttribute('aria-pressed','false')
   $('view').before(toggle)
   toggle.onclick=()=>{
     try{
       context??=new AudioContext()
       audioRoom??=roomTone(context,context.destination,'../cast/',campaign,expansion)
       enabled=!enabled
       if(enabled)context.resume().catch(()=>{})
       audioRoom.gate(enabled)
       toggle.setAttribute('aria-pressed',String(enabled))
       toggle.textContent=enabled?'Mute':'Audio'
     }catch{toggle.textContent='N/A';toggle.disabled=true}
   }
   document.addEventListener('click',e=>{if(e.target!==toggle&&e.target.closest?.('button'))audioRoom?.play('click',.065)})
 }
 function listen(p){
   if(!enabled||document.hidden)return
   const inside=expansion?site?.surface(p):stage>=4&&Math.abs(p.x)<15&&p.z>-5&&p.z<23
   if(performance.now()>bedAt){bedAt=performance.now()+120;audioRoom.mix(inside?1:0);if(expansion)audioRoom.cooling(inside&&site?.cooling)}
   if(previous){
     const d=Math.hypot(p.x-previous.x,p.z-previous.z)
     if(expansion&&(!site?.walking||d>=1))travel=0;else if(d>.001&&d<1)travel+=d
     if(travel>1.65){travel=0;audioRoom.play(inside?'heavy':'road',.14)}
   }
   previous={x:p.x,z:p.z}
 }
 let stage=15,update=()=>{}
 if(campaign&&!expansion&&!security){
 const panel=$('job');panel.hidden=false;document.querySelector('aside').hidden=true;
 $('mode').textContent='Free walk';$('mode').href='./index.html'
 $('reset').textContent='Street';$('fps').parentElement.lastChild.textContent='Build mode'
 let raw,ctrl
 try{raw=localStorage.getItem(saveKey);stage=JSON.parse(raw)?.lot05B!==undefined?(expansionData(raw),15):read(raw);ctrl=replay(stage)}
 catch{panel.textContent='Save unavailable or newer version. Progress protected. Choose Free walk.';return}
 const shell=scene.meshes.filter(m=>m.isVisible&&!m.isDescendantOf(actor)&&!/^skyDome|street|crosswalk|laneDash|lamp|footprint|southSidewalk/.test(m.name))
 const boxes=(name,x,y,z,w,h,d,m)=>{let a=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);a.position.set(x,y,z);a.material=m;a.isPickable=false;return a}
 const lot=[boxes('parcel',0,.011,10,28,.02,27,mat('Concrete'))],debris=[],lines=[]
 for(let i=0;i<12;i++)debris.push(boxes('packing',Math.sin(i*11)*9,.29,Math.cos(i*7)*5+3,.94,.56,.84,mat('FacadeWall')))
 for(let x of [-14,14])lines.push(boxes('outline',x,.032,10,.08,.02,27,ice))
 lines.push(boxes('edge',0,.032,-3.46,28,.02,.08,ice))
 for(let i=-3;i<=3;i++)lot.push(boxes('fence',i*4,.48,-8.3,3.9,.14,.12,trim),boxes('post',i*4,.39,-8.3,.12,.78,.12,solid('#edac43')))
 const pad=boxes('pad',0,.379,10,28,.75,27,mat('Concrete'))
 const [memory,sw]=await Promise.all(['kit2-dimm-ddr5-lod1','hall-switch'].map(load))
 const installed=[[rack.root],[],[],[],[],[],[]]
 const stock=[]
 addBox('stock stop',{w:1.1,h:1.85,d:.90,x:1.38,y:1.675,z:17.39,visible:false})
 for(const x of [.86,1.90])stock.push(boxes('post',x,1.68,17.39,.045,1.85,.90,trim))
 for(const y of [.79,1.17,1.55,1.93,2.31,2.59])stock.push(boxes('bin',1.38,y,17.39,1.08,.035,.90,mat('BrushedSteel')))
 label('PARTS   /   W1',1.38,2.52,17,1,.16);stock.push(scene.meshes.at(-1))
 stock.push(boxes('W1 reserved bay',0,.794,17.5,.61,.088,1.2,trim),boxes('W1 guide',0,.84,16.92,.59,.012,.034,ice))
 const parts=[]
 function item(src,i,x,y,z,scale,home){
  const a=src.clone('kit');a.setEnabled(true)
  if(!scale&&src===unit.root){a.rotationQuaternion=null;a.rotation.y=0}if(scale){a.rotationQuaternion=null;a.rotation.y=0;a.scaling.set(...scale)}
  const dest=new V(x,y,z);a.position.copyFrom(dest);parts.push({a,i,dest,home:new V(...home)});stock.push(a)
 }
 item(four.root,1,0,2.12,17.21,[.293,.248,-.32],[1.38,1.66,17.33])
 item(unit.root,2,0,1.84,16.955,null,[1.38,1.96,16.96])
 for(let j=0;j<16;j++)item(memory.root,2,(j%2-.5)*.158,2.02,16.99+Math.floor(j/2)*.036,null,[1.38+(j%2-.5)*.158,2.16,17.15+Math.floor(j/2)*.036])
 item(unit.root,3,0,1.57,16.955,null,[1.38,.82,16.96])
 item(sw.root,4,0,2.32,17.056,[.23,.19,-.19],[1.38,1.24,17.33])
 memory.root.setEnabled(false);sw.root.setEnabled(false)
 for(const s of [-1,1]){
  const i=s<0?5:6
  installed[i].push(boxes('feed',s*.235,1.74,16.92,.016,1.8,.022,s<0?gold:ice),boxes('bus',s*6.2,3.16,17.51,12.38,.035,.035,s<0?gold:ice),boxes('drop',s*.245,2.88,17.51,.03,.55,.03,s<0?gold:ice))
 }
 const active=boxes('online',0,2.67,16.89,.48,.016,.024,green)
 let pending=false,near=false,prior='',started=-1000,lastStep=0,allowed=false
 function sync(){
  for(const a of shell)a.isVisible=stage>=4
  for(const a of lot)a.isVisible=stage<4
  for(const a of lines)a.isVisible=stage===1||stage===2
  for(const a of debris)a.isVisible=stage<2
  pad.isVisible=stage===3
  for(const a of stock)a.setEnabled(stage>=4)
  for(const [i,list] of installed.entries())for(const a of list)a.setEnabled(stage>=5+i)
  active.setEnabled(stage>=12)
 }
 sync()
 function draw(){
  const w=stage===15?expansionData(raw).funds:ctrl.getState().wallets,r=ctrl.getClusterEvaluation()
  $('phase').textContent=(stage<2?'01   /   PARCEL':stage<4?'02   /   CONSTRUCTION':stage<11?'03   /   STOCKROOM':stage===11?'04   /   COMMISSION':'05   /   CONTRACT')+'    ·    04A'
  $('fund').textContent='$'+w.siteCash.toLocaleString('en-US')+' site   ·   '+w.componentCredits.toLocaleString('en-US')+' cr'
  $('desc').textContent=stage===15?'05B unlocked · Continue construction':!near?'Enter Hall 04 and approach the center rack bay.':pending?steps[stage]:stage<4?['Vacant lot · West campus','Remove packing debris','Prepare the foundation','Build Hall 04 and its shared aisles'][stage]:stage<9?'Buy and mount at bay W1':stage<11?'Connect shared utilities':stage===11?'Ready · Commission for +$12,000':stage===12?'Regional batch · +$18,000 / 2,500 cr':stage===13?'First cycle complete':'Expand for $25,000'
  $('sim').textContent=stage<5?'':('Sim power '+r.simPowerDrawUnits+'/'+r.simPowerCapacityUnits+' · Heat '+r.simHeatLoadUnits+'/'+r.simCoolingCapacityUnits+' · Score '+r.simComputeScore)
  $('next').hidden=stage!==15;$('secure').hidden=stage<12
  const path=brief(raw)
  $('routeText').textContent=path.title
  $('secure').textContent=path.story?'Replay defense':'Security drill'
  $('next').textContent=path.story===1?'Travel to 05B →':'Build 05B →'
  $('next').href=path.story===1?'?town=1':'?mode=build&lot=05B'
  $('act').hidden=!near||stage===15;$('act').textContent=pending?'Confirm':steps[stage]||''
  $('back').hidden=!pending&&(!near||![1,3,5,6,7,8,9,10,11].includes(stage));$('back').textContent=pending?'Cancel':'Undo'
 }
 function advance(to){
  try{[ctrl,raw]=commit(localStorage,raw,stage,to);const cue=to>stage&&({2:'drop',5:'latch',6:'gpu',8:'tray',9:'latch',10:'power',12:'fan'})[to];stage=to;if(cue)audioRoom?.play(cue,.15);started=performance.now();lastStep=to;pending=false;sync();draw()}
  catch{panel.textContent='Save unavailable or changed. Reload to continue.';allowed=false}
 }
 function atBay(){const p=body.getPosition();return stage<4||p.z>13.3&&p.z<16.95&&Math.abs(p.x)<1.4}
 $('act').onclick=()=>{if(!allowed||!atBay()||stage>=15)return;if(pending)advance(stage+1);else{pending=true;draw()}}
 $('back').onclick=()=>{if(!allowed)return;if(pending){pending=false;draw()}else if(atBay())advance(stage-1)}
 panel.onkeydown=e=>{if(e.repeat)e.preventDefault();if(e.key==='Escape'){pending=false;draw()}}
 update=()=>{
  const here=atBay()
  if(prior!==here||!allowed&&prior===''){near=here;prior=here;pending=false;allowed=true;draw()}
  const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-started)/480)
  for(const {a,i,home,dest} of parts){
   const f=stage<5+i?0:lastStep===5+i?t:1
   V.LerpToRef(home,dest,f,a.position);a.position.z-=Math.sin(f*Math.PI)*.85
  }
 }
 }
 body.keepDistance=.025;
 let yaw=!campaign&&location.search.includes('town=1')?-2.04:0,pitch=-.085,third=true,stickX=0,stickZ=0,keys=new Set(),drag=null,last=0;
 function view(){third=!third;actor.setEnabled(third);$('view').textContent=third?'First person':'Third person'}
 function stop(){keys.clear();drag=null;stickX=stickZ=0;$('stick').firstElementChild.style.transform=''}
 $('view').onclick=view;
 $('reset').onclick=()=>{stop();body.setPosition(start.clone());body.setVelocity(V.Zero());yaw=0;pitch=-.085};
 if(security){
  let progress=0,initial
  try{const raw=initial=localStorage.getItem(saveKey);progress=JSON.parse(raw)?.lot05B!==undefined?(expansionData(raw),15):read(raw);replay(progress)}catch{progress=0}
  if(progress<12){location.replace('?mode=build');return}
  site=await encounter(scene,cam,actor,contact,load,()=>{
   try{
    initial=record(localStorage,initial,'secured')
    const next=brief(initial),exit=document.querySelector('header a')
    if(next.stage===15){exit.href='?town=1';exit.textContent='Town map'}
    return 'Defense logged · '+next.title
   }catch{return 'Run complete · Save changed or unavailable. Reload.'}
  })
 }
 if(expansion){
  try{
  const models=await Promise.all(['kit2-gpu-fhfl','kit2-dimm-ddr5','hall-switch'].map(n=>load(n).catch(()=>null)))
  site=buildLot({cue:k=>audioRoom?.play(k,k==='ding'?.085:.13),hardware:models.map(m=>m?.root),cdu:cdu.root,scene,body,actor,cam,contact,rack:rack.root,four:four.root,unit:unit.root,mat,trim,ice,warm,gold,label,reset:()=>{$('reset').click();stop()}})}
  catch(e){console.error(e);$('job').textContent='Complete 04A first. If your save is unavailable, reload.';return}
 }
 const city=campaign?null:district(scene,mat,addBox,load,(x,z,r)=>{stop();body.setPosition(new V(x,.97,z));body.setVelocity(V.Zero());yaw=r;pitch=-.085},stop)
 const padUI=!security&&(!campaign||expansion)?tablet({scene,cam,load,stop,site,expansion,campaign}):null
 onblur=stop;onresize=()=>engine.resize();
 onkeydown=e=>{if(security||document.querySelector('dialog[open]'))return;keys.add(e.code);if(e.code==='KeyV'&&!e.repeat)view()};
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
  let x=stickX+key('D','Right')-key('A','Left'),z=stickZ+key('W','Up')-key('S','Down'),speed=(city?.rate(dt)??1)*(keys.has("ShiftLeft")||keys.has("ShiftRight")?1.48:3.1)/Math.max(1,Math.hypot(x,z));
  let v=new V(x*Math.cos(yaw)+z*Math.sin(yaw),0,z*Math.cos(yaw)-x*Math.sin(yaw)).scale(speed);
  if(sup.supportedState===B.CharacterSupportedState.SUPPORTED)v.y=-(v.x*sup.averageSurfaceNormal.x+v.z*sup.averageSurfaceNormal.z)/Math.max(.55,sup.averageSurfaceNormal.y);
  else v.y=body.getVelocity().y-9.81*dt;
  if(stage<4&&v.z>0)v.z=Math.min(v.z,Math.max(0,(-8.75-body.getPosition().z)/dt));
  if(document.querySelector('dialog[open]')||site&&!site.walking)v.x=v.z=0;body.setVelocity(v);body.integrate(dt,sup,gravity);
 });
 scene.onBeforeRenderObservable.add(()=>{
  update();const p=body.getPosition();listen(p);
  actor.position.set(p.x,p.y-.925,p.z);drive(p);contact.position.set(p.x,p.z< -7.5?.004:p.z< -5.4?.15*(1+Math.floor((p.z+7.5)/.42))+.009:.758,p.z);contact.isVisible=third&&Math.abs(actor.position.y-contact.position.y)<.09;
  const eye=new V(p.x,p.y+.69,p.z),dir=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  cam.position.copyFrom(eye);
  if(third){
   const back=dir.scale(-3.2);back.y+=.45;
   const hit=scene.pickWithRay(new B.Ray(eye,back.normalizeToNew(),back.length()),m=>m.isPickable&&m.isVisible&&m.name!=='skyDome');
   cam.position.addInPlace(back.scale(hit?.hit?Math.max(.01,(hit.distance-.16)/back.length()):1));
  }
  cam.setTarget(eye.add(dir.scale(4)).addInPlaceFromFloats(0,third?-.55:0,0));
  site?.tick(third);padUI?.()
  if(city&&(Math.abs(p.x)>17||p.z>24))contact.position.y=0;
  if(performance.now()-last>200){
   last=performance.now();document.body.dataset.pos=JSON.stringify(p.asArray().map(v=>+v.toFixed(3)));const i=p.z< -3?0:p.z<5.5?1:p.z<15?2:3;
   $('zone').textContent=['01 / CAMPUS','02 / OPERATIONS','03 / ORv3 AISLE','04 / EIA-310'][i];
   $('title').textContent=['Enter Hall 04','Cross the operations room','Follow the center aisle','Inspect the 42U rack'][i];
   $('hint').textContent=['Walk up the steps through the glass doors','Continue through the central opening','Look across the 48OU rows','Ten 4U chassis · separate EIA frame'][i];
   city?.(p,yaw);
   $('fps').textContent='HAVOK  /  '+Math.round(engine.getFps())+' FPS';
  }
 });
 document.body.dataset.ready='yes';engine.runRenderLoop(()=>scene.render());
}
boot().catch(e=>{console.error(e);$('title').textContent='Walkthrough unavailable';$('hint').textContent='Check WebAssembly and reload.'});



