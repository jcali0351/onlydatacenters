import * as B from '@babylonjs/core'
import {plan,choices,rotations,catalog,lot,write} from './lot.js'
import {key} from './route.js'
const V=B.Vector3,$=id=>document.getElementById(id)
export function buildLot({scene,body,actor,cam,contact,rack,four,unit,mat,trim,ice,warm,gold,label,reset}){
 const panel=$('job');panel.hidden=false;document.querySelector('aside').hidden=true
 $('mode').href='?mode=build';$('mode').textContent='Hall 04'
 document.querySelector('header small').textContent='05B · ASSEMBLY'
 let raw=localStorage.getItem(key),state=lot(raw)
 for(const m of scene.meshes)if(!m.isDescendantOf(actor)&&m!==contact&&m.name!=='skyDome')m.isVisible=false
 const ghost=new B.StandardMaterial('snap',scene)
 ghost.disableLighting=true;ghost.emissiveColor=B.Color3.FromHexString('#12cfff');ghost.alpha=.52
 const records=[]
 function group(name,x,y,z,rot,preview=false){
  const root=new B.TransformNode(name,scene),bodies=[]
  root.position.set(x,y,z);root.rotation.y=rot*Math.PI/180
  function box(m,a,b,c,w,h,d,solid=false){
   const mesh=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene)
   mesh.parent=root;mesh.position.set(a,b,c);mesh.material=preview?ghost:m;mesh.isPickable=!preview;mesh.computeWorldMatrix(true)
   if(solid&&!preview)bodies.push(new B.PhysicsAggregate(mesh,B.PhysicsShapeType.BOX,{mass:0},scene))
   return mesh
  }
  function glb(src,a,b,c,scale){
   const node=src.clone(name,root);node.parent=root;node.position.set(a,b,c);node.setEnabled(true)
   if(scale){node.rotationQuaternion=null;node.rotation.y=0;node.scaling.set(...scale)}
   for(const m of node.getChildMeshes()){m.isVisible=true;m.isPickable=false;if(preview)m.material=ghost}
  }
  return {box,glb,root,dispose(){bodies.forEach(b=>b.dispose());root.dispose()}}
 }
 const yard=group('site',60,0,4,0),Y=yard.box
 Y(mat('Asphalt'),0,-.22,0,30,.3,30,true)
 for(const s of [-1,1]){
  Y(trim,s*12,1,0,.2,2,24,true);Y(trim,0,1,s*12,24,2,.2,true)
  Y(ice,s*4.15,-.06,0,.035,.012,8.3);Y(ice,0,-.06,s*4.15,8.3,.012,.035)
  Y(gold,-2+s*1.22,-.06,-7,.046,.014,5.6)
  for(let j=0;j<13;j++){Y(mat('FacadeWall'),s*11.85,1,j*1.85-11,.2,2,1.82);Y(trim,j*1.85-11,1,s*11.85,.08,2.3,.25)}
 }
 label('05B   /   EXPANSION',60,1.35,15.7,6,1)
 const debris=group('clearing',60,0,4,0)
 for(let i=0;i<9;i++)debris.box(mat('BrushedSteel'),(i%3-1)*2,.18,Math.floor(i/3)*2-2,1.7,.5,.72)
 for(let j=0;j<6;j++){Y(trim,5,1.9,-2+j*1.5,.13,3.9,.13);Y(warm,5,3.85,-2+j*1.5,.35,.085,.35)}
 const lamp=new B.PointLight('worklight',new V(60,3,4),scene);lamp.intensity=5;lamp.diffuse=B.Color3.FromHexString('#ffedd9')
 function piece(i,[id,rot],preview){
  const s=plan[i],x=58+s.x*4,z=2+s.z*4
  const g=group(s.slotId,x+(s.edge==='W'?-2:s.edge==='E'?2:0),0,z+(s.edge==='N'?-2:s.edge==='S'?2:0),rot,preview)
  g.root.metadata={slot:s.slotId,asset:id}
  const b=g.box,steel=mat('BrushedSteel'),wall=mat('FacadeWall')
  switch(id){
   case 'parcel_clear_op':b(ice,2,.6,2,7.8,.08,7.8);if(!preview)g.root.setEnabled(false);break
   case 'foundation_tile':b(mat('Concrete'),0,-.011,0,3.999,.118,3.999,true);break
   case 'frame_column':{
    const a=(s.x?1:-1)*1.89,c=(s.z?1:-1)*1.89
    g.root.position.addInPlaceFromFloats(a,0,c)
    b(trim,0,1.84,0,.22,3.58,.22,true);b(steel,0,.26,0,.32,.42,.32);b(gold,0,1.38,-.115,.15,.09,.014);break}
   case 'frame_beam':b(trim,0,3.56,0,4,.24,.25,true);b(steel,0,3.58,-.13,3.76,.064,.02);break
   case 'door_module':
    for(const a of [-1,1]){b(wall,a*1.49,1.76,0,1.02,3.42,.18,true);b(trim,a*.97,1.38,0,.09,2.68,.27);b(ice,a*.97,1.38,-.15,.026,2.65,.018)}
    b(wall,0,3.09,0,2,.76,.19,true);b(warm,0,2.72,0,1.98,.04,.38);break
   case 'window_panel':
    b(wall,0,.48,0,4,.86,.18,true);b(wall,0,3.18,0,4,.53,.18,true)
    b(mat('WindowGlass'),0,1.91,0,4,2.01,.03,true)
    for(let j=-2;j<=2;j++)b(trim,j*.975,1.9,0,.05,2.04,.17)
    b(steel,0,.91,0,4,.06,.27);break
   case 'wall_panel':
    b(wall,0,1.75,0,4,3.4,.18,true)
    for(let j=-4;j<=4;j++)b(trim,j*.44,1.78,0,.026,3.34,.215)
    b(steel,0,.24,0,3.8,.13,.23);break
   case 'roof_section':b(wall,0,3.8,0,3.995,.2,3.995,true);for(let j=-3;j<=3;j++)b(trim,j*.54,3.91,0,.04,.04,3.96);break
   case 'floor_panel':b(mat('DcFloor'),0,.065,0,3.986,.034,3.986,true);b(steel,0,.084,-1.92,3.9,.002,.03);break
   case 'light_fixture':for(const a of [-1,1]){b(trim,a*.8,3.56,0,.24,.25,3);b(warm,a*.8,3.42,0,.18,.04,2.94)}break
   case 'utility_pod':
    g.root.position.x-=1.36;b(wall,0,1.1,0,.84,2.04,.84,true)
    for(let j=0;j<15;j++)b(steel,0,.45+j*.065,-.43,.67,.018,.035)
    b(ice,0,1.8,-.43,.5,.04,.02);break
   case 'stockroom_bay':
    b(trim,0,1.03,.43,1.8,1.9,.08,true)
    for(const a of [-1,1])b(steel,a*.87,1.03,0,.06,1.9,.9,true)
    for(let j=0;j<4;j++){
     b(trim,0,.28+j*.48,0,1.76,.06,.9,true)
     if(j<3)for(const a of [-1,1])g.glb(four,a*.4,.4+j*.48,0,[.3,.25,-.34])
    }break
   case 'server_rack_bay':
    g.glb(rack,0,.085,0);const boundary=b(trim,0,1.05,0,.59,1.94,1.12,true)
    boundary.isVisible=false
    b(ice,0,2.12,-.48,.54,.025,.03);break
  }
  return g
 }
 let pending=null,preview=null,walk=false,near=false
 const count=()=>state.list.length
 function sync(){
  debris.root.setEnabled(!count())
  while(records.length>count())records.pop().dispose()
  while(records.length<count())records.push(piece(records.length,state.list[records.length],false))
  lamp.intensity=count()>=35?14:5
 }
 const button=(id,text)=>{const a=document.createElement('button');a.id=id;a.textContent=text;panel.append(a);return a}
 const rotate=button('rotate','Rotate'),variant=button('variant','Wall / glass'),visit=button('visit','Enter site')
 const action=$('act'),back=$('back')
 function ready(){const p=body.getPosition();return p.x>56.4&&p.x<63.6&&p.z>.5&&p.z<7.6}
 function draw(){
  preview?.dispose();preview=null
  const i=count(),s=plan[i],item=pending||s&&[choices(i)[0],s.defaultRotation]
  if(pending)preview=piece(i,pending,true)
  $('phase').textContent='05B   /   '+(s?s.stage.replaceAll('_',' '):'COMPLETE')+'   ·   '+i+'/41'
  $('fund').textContent='$'+state.funds.siteCash.toLocaleString('en-US')+' site · '+state.funds.componentCredits.toLocaleString('en-US')+' cr'
  $('desc').textContent=!s?'Hall 05B complete · 2 empty racks':walk&&!near?'Walk through the lit doorway':!walk&&i>=39?'Enter the building to mount racks':item[0].replaceAll('_',' ')+' · $'+catalog[item[0]].cost
  $('sim').textContent=pending?'Snap '+s.slotId.split(':')[2]+' · '+pending[1]+'°':walk?'Inspection · Return to plan to undo':'Guided placement · one piece per confirmation'
  action.hidden=!s||(walk?i<39||!near:i>=39)
  action.textContent=pending?'Confirm':'Preview'
  back.hidden=!pending&&(walk||!i);back.textContent=pending?'Cancel':'Undo'
  rotate.hidden=!pending||rotations(s,item[0]).length===1
  variant.hidden=!pending||choices(i).length===1
  visit.hidden=!!pending||i<29;visit.textContent=walk?'Plan view':'Enter site'
  $('view').hidden=!walk;$('reset').hidden=!walk;$('stick').style.visibility=walk?'':'hidden'
  for(const r of records)if(r.root.metadata.asset==='roof_section')r.root.setEnabled(walk||i<=29)
 }
 function save(value){
  try{state=write(localStorage,raw,value);raw=state.raw;pending=null;sync();draw()}
  catch{panel.textContent='Progress changed or unavailable. Reload to continue.'}
 }
 action.onclick=()=>{
  const i=count();if(!plan[i]||i>=39&&(!walk||!ready()))return
  if(!pending){pending=[choices(i)[0],plan[i].defaultRotation];draw();return}
  if(i>=39){const p=body.getPosition();if(Math.hypot(p.x-(i===39?58:62),p.z-6)<1.25){$('desc').textContent='Step away from the rack footprint';return}}
  save(pending)
 }
 back.onclick=()=>{if(pending){pending=null;draw()}else if(!walk&&count())save(null)}
 rotate.onclick=()=>{const a=rotations(plan[count()],pending[0]);pending[1]=a[(a.indexOf(pending[1])+1)%a.length];draw()}
 variant.onclick=()=>{pending[0]=choices(count()).find(x=>x!==pending[0]);draw()}
 visit.onclick=()=>{walk=!walk;reset();near=false;draw()}
 panel.onkeydown=e=>{if(e.repeat)e.preventDefault();if(e.key==='Escape'){pending=null;draw()}}
 sync();draw()
 return {get walking(){return walk},tick(third){
  if(walk){
   actor.setEnabled(third);contact.isVisible=false
   if(near!==ready()){near=!near;pending=null;draw()}
  }else{
   actor.setEnabled(false);contact.isVisible=false
   const portrait=scene.getEngine().getAspectRatio(cam)<.75
   if(portrait){cam.position.set(68,15,-15);cam.setTarget(new V(60,3.8,4))}else{cam.position.set(65,11,-7);cam.setTarget(new V(59,1,4))}
  }
 }}
}
