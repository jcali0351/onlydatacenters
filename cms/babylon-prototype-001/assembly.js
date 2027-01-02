import {brief} from './campaign.mjs'
import * as B from '@babylonjs/core'
import {capacity,fitOptic,opticPrice,fitBoard,boardPrice,fitPsu,psuPrice,mountBattery,batteryPrice,drill,finishDrill,mountStrip,stripPrice,transfer,kitBit,mountManifold,manifoldPrice,workloads,handover,linkRacks,activate,commissionBonus,fitB,sitePrices,fit,parts,plan,choices,rotations,catalog,lot,write} from './lot.js'
import {key} from './route.js'
const V=B.Vector3,$=id=>document.getElementById(id)
export function buildLot({cue,hardware,cdu,scene,body,actor,cam,contact,rack,four,unit,mat,trim,ice,warm,gold,label,reset}){
 const panel=$('job');panel.hidden=false;document.querySelector('aside').hidden=true
 $('mode').href='?mode=build';$('mode').textContent='Hall 04'
 document.querySelector('header small').textContent='05B · ASSEMBLY'
 let raw=localStorage.getItem(key),state=lot(raw)
 for(const m of scene.meshes)if(!m.isDescendantOf(actor)&&m!==contact&&m.name!=='skyDome')m.isVisible=false
 const compact=matchMedia('(max-width:700px), (pointer:coarse) and (max-height:550px)')
 const fold=document.createElement('button'),style=document.createElement('style')
 fold.id='fold05';fold.type='button';fold.setAttribute('aria-controls','job')
 panel.before(fold);panel.setAttribute('aria-label','Hall 05B construction and inspection')
 style.textContent=[
  '#fold05{position:fixed;right:10px;bottom:max(14px,env(safe-area-inset-bottom));min-height:46px;z-index:3;background:#092439;color:#9cecff;border:1px solid #5198b2}',
  '#fold05:focus-visible{outline:3px solid white}',
  '@media '+compact.media+'{',
  'footer>div:last-child,footer>span{display:none}',
  '#job{top:64px;left:8px;padding:8px;line-height:1.35;max-height:min(33dvh,calc(100dvh - 195px));overscroll-behavior:contain;touch-action:pan-y;scroll-padding:6px}',
  '#job button{min-height:44px;max-width:100%;margin-top:4px}',
  '#mode{right:10px;top:auto;bottom:78px}',
  '}'
 ].join('')
 document.head.append(style)
 function collapse(hidden){
  panel.hidden=hidden;fold.setAttribute('aria-expanded',String(!hidden))
  fold.textContent=hidden?'Show controls':'Hide controls'
 }
 function resizePanel(){fold.hidden=!compact.matches;collapse(false)}
 compact.addEventListener('change',resizePanel);resizePanel()
 fold.onclick=()=>collapse(!panel.hidden)
 fold.onkeydown=e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()}
 const ghost=new B.StandardMaterial('snap',scene)
 ghost.disableLighting=true;ghost.emissiveColor=B.Color3.FromHexString('#12cfff');ghost.alpha=.52
 const records=[]
 // Only fitted hall surfaces see the aisle lights. No change to snap or body transforms.
 const aisleMask=0x10000000,C=B.Color3.FromHexString
 const aisle=[58.48,61.52].map((x,i)=>{
  const lamp=new B.PointLight('05B aisle',new V(x,2.96,4.51),scene)
  lamp.includeOnlyWithLayerMask=aisleMask;lamp.renderPriority=2
  lamp.diffuse=C(i?'#b7e5ff':'#fff0dd');lamp.specular=lamp.diffuse
  lamp.range=5.6;lamp.radius=.34;lamp.intensity=0
  return lamp
 })
 const tile=new B.PBRMaterial('05B anti-static deck',scene)
 tile.albedoTexture=mat('DcFloor').albedoTexture;tile.bumpTexture=mat('DcFloor').bumpTexture
 tile.albedoColor=C('#abc1d7');tile.metallic=.15;tile.roughness=.36
 const enamel=new B.PBRMaterial('05B graphite',scene)
 enamel.albedoColor=C('#829eb6');enamel.metallic=.42;enamel.roughness=.33
 function finish(mesh){
  mesh.isPickable=false;mesh.layerMask|=aisleMask
  const m=mesh.material
  if(m?.name==='arch_liner'){m.albedoColor=C('#394e60').toLinearSpace();m.roughness=.55}
  if(m?.name==='arch_deck')m.albedoColor=C('#637a8d').toLinearSpace()
 }
 // Cache three static floor decals. Each is parented to the corresponding placement.
 const decals=new Map()
 function mark(root,id){
  const rear=id==='UPS'
  if(!decals.has(id)){
   const n=matchMedia('(pointer:coarse),(max-width:700px)').matches?256:512
   const t=new B.DynamicTexture('05B '+id,n,scene,true)
   const c=t.getContext('2d');c.scale(n/512,n/512)
   c.save()
   c.shadowColor='rgba(0,0,0,.85)'
   for(const blur of [52,12]){
    c.shadowBlur=blur*n/512;c.fillStyle='rgba(0,0,0,.74)'
    if(rear){c.fillStyle='rgba(0,0,0,.29)';c.fillRect(132,161,248,200)}
    else for(const x of [189,311])c.fillRect(x,119,12,274)
   }
   c.restore()
   if(!rear){
    c.strokeStyle='#73c9d4';c.lineWidth=3;c.strokeRect(160,104,192,305)
    c.fillStyle='#18313b';c.fillRect(160,410,192,46)
    c.fillStyle='#bceefa';c.font='bold 29px Arial';c.textAlign='center'
    c.fillText('05B   /   '+id,256,443)
   }
   t.hasAlpha=true;t.update()
   const m=new B.StandardMaterial('05B floor ink',scene)
   m.disableLighting=true;m.emissiveColor=C('#ffffff');m.diffuseTexture=t;m.useAlphaFromDiffuseTexture=true
   decals.set(id,m)
  }
  const plane=B.MeshBuilder.CreateGround('05B footprint',{width:2.24,height:2.24},scene)
  plane.parent=root;plane.position.y=rear?-.002:.083;plane.material=decals.get(id);plane.isPickable=false
  return plane
 }
 // The roof underside matches the existing 3.70 collider. Keep the snap pair together.
 let roofKit
 function clad(g){
  const suffix=matchMedia('(pointer:coarse), (max-width: 700px)').matches?'-lod1':''
  const proxy=g.root.getChildMeshes()
  roofKit??=Promise.all(['roof','overhead'].map(id=>
   B.SceneLoader.LoadAssetContainerAsync('./','arch6-'+id+suffix+'.glb',scene)
  )).catch(()=>null)
  roofKit.then(kit=>{
   if(!kit||g.root.isDisposed())return
   const mount=new B.TransformNode('05B ceiling',scene)
   mount.parent=g.root;mount.position.y=3.744
   try{
    for(const src of kit){
     const copy=src.instantiateModelsToScene(n=>'05B '+n,false)
     for(const root of copy.rootNodes)root.parent=mount
    }
    for(const mesh of mount.getChildMeshes())finish(mesh)
    for(const m of proxy)m.isVisible=false
   }catch{mount.dispose()}
  })
 }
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
   for(const m of node.getChildMeshes()){m.isVisible=true;m.isPickable=false;if(preview)m.material=ghost;else m.layerMask|=aisleMask}
   return node
  }
  return {box,glb,root,dispose(){bodies.forEach(b=>b.dispose());root.dispose()}}
 }
 // Poly Haven CC0 industrial_storage_cart / cardboard_box_01 from the original hall.
 const props=new Map()
 function furnish(g){
  for(const file of ['service-cart','stock-carton']){
   if(!props.has(file))props.set(file,B.SceneLoader.LoadAssetContainerAsync('../cast/',file+'.glb',scene).catch(()=>null))
   props.get(file).then(src=>{
    if(!src||g.root.isDisposed())return
    const cart=file==='service-cart'
    for(const h of cart?[.084]:[.796,1.276]){
     const node=src.instantiateModelsToScene(n=>'05B '+n,false).rootNodes[0]
     node.parent=g.root;node.rotationQuaternion=null;node.rotation.set(0,0,0)
     const scale=cart?.535:.93
     node.scaling.set(scale,scale,-scale)
     node.position.set(cart?-1.36:-.42,h,cart?0:-.09)
     for(const m of node.getChildMeshes())m.isPickable=false
     if(cart)g.box(trim,-1.36,.455,0,.858,.74,.59,true).isVisible=false
    }
   })
  }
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
 // Preserve commissioned layout and physics. Replace only visible proxy surfaces.
 const shells=new Map()
 function model(kind){
  if(!shells.has(kind)){
   const lite=kind!=='foundation'&&matchMedia('(pointer:coarse), (max-width:700px)').matches
   const file='arch6-'+kind+(lite?'-lod1':'')+'.glb'
   shells.set(kind,B.SceneLoader.LoadAssetContainerAsync('./',file,scene).catch(()=>null))
  }
  return shells.get(kind)
 }
 function facade(g,id,s){
  const mid=id==='frame_beam'&&('NS'.includes(s.edge)?!s.x:!s.z)
  const kind=mid?'column':({foundation_tile:'foundation',frame_column:'column',door_module:'door',window_panel:'window',wall_panel:'wall'})[id]
  if(!kind)return
  const old=g.root.getChildMeshes()
  const panel=['door','window','wall'].includes(kind)
  Promise.all([model(kind),panel?model('column'):true]).then(([src,support])=>{
   if(!src||!support||g.root.isDisposed())return
   const mount=new B.TransformNode('05B '+kind,scene)
   mount.parent=g.root
   mount.position.y=.048
   if(kind==='foundation'){
    mount.position.y=-.707
    mount.scaling.set(.993,1,.993)
   }else if(kind==='column'){
    // Four end posts plus one shared joint on each elevation, tied to its first beam.
    const x=mid?('NS'.includes(s.edge)?60:g.root.position.x):s.x?64:56
    const z=mid?('NS'.includes(s.edge)?g.root.position.z:4):s.z?8:0
    g.root.computeWorldMatrix(true)
    mount.position.copyFrom(V.TransformCoordinates(new V(x,.048,z),B.Matrix.Invert(g.root.getWorldMatrix())))
    mount.scaling.y=.76
   }else{
    if(kind!=='door')mount.scaling.y=.76
    if(s.edge==='N'||s.edge==='S')mount.rotation.y=Math.PI
   }
   try{
    const copy=src.instantiateModelsToScene(n=>'05B '+kind+' '+n,false)
    for(const root of copy.rootNodes)root.parent=mount
    if(kind==='door'){
     for(const [side,sign] of [['l',-1],['r',1]]){
      const leaf=mount.getDescendants().find(n=>n.name.endsWith('door_leaf_'+side))
      leaf.rotationQuaternion=null;leaf.rotation.y=sign*Math.PI/2
     }
    }
    for(const mesh of mount.getChildMeshes())finish(mesh)
    if(!mid)for(const mesh of old)mesh.isVisible=false
   }catch{mount.dispose()}
  })
 }
 function visitorNote(){
  try{
   const a=JSON.parse(localStorage.getItem('odc.story.gala.mei.v1'))
   const notes={public:'Mei Ying · Public terrace',declined:'Mei Ying · Access declined',reported:'Mei Ying · Report logged at site desk'}
   if(a?.v===1&&a.points===150&&Object.keys(a).length===3&&typeof a.node==='string'&&Object.hasOwn(notes,a.node))return notes[a.node]
  }catch{}
  return ''
 }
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
   case 'floor_panel':b(tile,0,.065,0,3.986,.034,3.986,true).layerMask|=aisleMask;b(steel,0,.084,-1.92,3.9,.002,.03);break
   case 'light_fixture':for(const a of [-1,1]){b(trim,a*.8,3.56,0,.24,.25,3);b(warm,a*.8,3.42,0,.18,.04,2.94)}break
   case 'utility_pod':
    g.root.position.x-=1.36
    g.original=g.glb(cdu,0,.36,0,[.44,.43,-.47])
    if(!preview)g.status=[1,2].map((_,i)=>b(trim,0,.69+i*.04,0,.17,.02,.17))
    b(wall,0,.365,0,.84,.565,.84,true).isVisible=false
    break
   case 'stockroom_bay':
    if(!preview){
     supply.length=0;furnish(g)
     for(const h of [.8,1.28]){
      b(steel,.4,h,-.18,.72,.02,.48)
      b(ice,.4,h-.021,-.426,.58,.011,.008)
     }
     b(warm,0,1.966,-.36,1.6,.021,.05)
    }
    b(wall,0,1.03,.43,1.8,1.9,.08,true)
    for(const a of [-1,1])b(steel,a*.87,1.03,0,.06,1.9,.9,true)
    for(let j=0;j<4;j++){
     b(steel,0,.28+j*.48,0,1.76,.06,.9,true)
     b(wall,0,.28+j*.48,-.456,1.73,.052,.013)
     b(j===1?gold:ice,.68,.28+j*.48,-.465,.19,.012,.007)
     if(j===0)g.glb(four,-.4,.4+j*.48,0,[.3,.25,-.34])
     if(!preview&&hardware.every(Boolean)){
      if(j===0)supply.push([0,g.glb(unit,.4,.31,-.406,[1,1,-1])])
      if(j===1)for(let k=0;k<8;k++)supply.push([1,g.glb(gpu,.17+k*.065,.816,-.13,[1,1,-1])])
      if(j===2)for(let k=0;k<16;k++)supply.push([2,g.glb(ram,.25+(k%2)*.29,1.291,-.38+Math.floor(k/2)*.038,[1,1,-1])])
      if(j===3)supply.push([3,g.glb(sw,.4,1.774,0,[.232,.185,-.21])])
     }
    }break
   case 'server_rack_bay':
    const frame=g.glb(rack,0,.085,0)
    if(!preview){
     for(const m of frame.getChildMeshes())if(m.material?.name==='kit_matte')m.material=enamel
     mark(g.root,i===39?'A':'B')
    }
    const boundary=b(trim,0,1.05,0,.59,1.94,1.12,true)
    boundary.isVisible=false
    b(ice,0,2.12,-.48,.54,.025,.03);break
  }
  if(!preview&&id==="roof_section")clad(g)
  if(!preview)facade(g,id,s)
  return g
 }
 let pending=null,preview=null,walk=false,near=false
 const count=()=>state.list.length
 function sync(){
  debris.root.setEnabled(!count())
  while(records.length>count())records.pop().dispose()
  while(records.length<count())records.push(piece(records.length,state.list[records.length],false))
  for(const [i,l] of aisle.entries())l.intensity=count()>34+2*i?22:0
  hardwareSync();lamp.intensity=count()>=35?14:5
 }
 const button=(id,text)=>{const a=document.createElement('button');a.id=id;a.textContent=text;panel.append(a);return a}
 const rotate=button('rotate','Rotate'),variant=button('variant','Wall / glass'),visit=button('visit','Enter site')
 const action=$('act'),back=$('back')
 const [gpu,ram,sw]=hardware
 const service=button('service','Rack A'),buy=button('buy',''),remove=button('remove','Undo part'),angle=button('angle','')
 const second=button('serviceB','Rack B')
 const fabric=button('fabric','Fabric'),toggle=button('toggleLink','')
 // 05B utility pod, same 840 mm footprint. Local decode of static/models/glb/liquid_cooling.glb.
 const inspectPod=button('inspectPod','Thermal check'),closeup=button('podView',''),forecast=button('heatPlan','')
 let thermal=false,zoom=false,ticket=-1,podAsset,podError=false
 const pod=()=>records[37]
 const nearby=()=>{const p=body.getPosition();return Math.hypot(p.x-56.64,p.z-2)<2.25}
 function loadPod(){
  const g=pod()
  if(!g?.original||g.cabinet||g.loading||podError)return
  g.loading=true
  podAsset??=B.SceneLoader.LoadAssetContainerAsync('./','liquid-042.glb',scene)
  podAsset.then(src=>{
   if(g.root.isDisposed()||g!==pod())return
   if(src.meshes.length!==17)throw Error('Unexpected CDU')
   const mount=new B.TransformNode('05B thermal pod',scene)
   mount.parent=g.root;mount.position.y=.085;mount.scaling.setAll(.65)
   mount.rotation.y=Math.PI/2-g.root.rotation.y
   try{
    const copy=src.instantiateModelsToScene(n=>'05B cooling '+n,false)
    for(const root of copy.rootNodes)root.parent=mount
    for(const mesh of mount.getChildMeshes())finish(mesh)
    g.cabinet=mount;g.original.setEnabled(false)
    for(const m of g.status)m.isVisible=false
   }catch(e){mount.dispose();throw e}
  }).catch(()=>{podError=true}).finally(()=>{if(thermal&&!scene.isDisposed)draw()})
 }
 inspectPod.onclick=()=>{
  if(focus||!walk||!ready()||!nearby()||count()!==41)return
  thermal=focus=true;detail=zoom=false;ticket=-1;loadPod();draw()
 }
 closeup.onclick=()=>{if(thermal){zoom=!zoom;draw()}}
 forecast.onclick=()=>{if(thermal){ticket=ticket===2?-1:ticket+1;draw()}}
 function thermalPanel(){
  for(const el of [visit,second,buy,remove,angle,$('view'),$('reset')])el.hidden=true
  $('stick').style.visibility='hidden'
  service.hidden=closeup.hidden=forecast.hidden=false;service.textContent='Return'
  closeup.textContent=zoom?'Full cabinet':'Close-up'
  const {heat,cooling}=state.audit,a=capacity(state.installed,0,0).heat,b=capacity(0,state.bCount,0).heat
  const {tickets}=workloads(state),job=tickets[ticket],extra=job?.need[2]??0
  const spare=cooling-heat-extra,on=!!(state.grid&2)
  forecast.textContent=ticket===2?'Base load':'Preview '+tickets[ticket+1].name
  $('phase').textContent='05B / Thermal check · '+(podError?'Standard pod':pod()?.cabinet?'CDU':'Loading CDU…')
  $('desc').textContent='Sim heat · A '+a+' + B '+b+' + utilities '+(heat-a-b)+' · Manifold '+(state.manifold?'fitted':'absent')
  $('sim').textContent=(job?job.name+' forecast +'+extra:'Base load')+' · '+(heat+extra)+' / '+cooling+' cooling · '+(!on?'Cooling offline':spare<0?'Short by '+(-spare):spare+' spare')+(job?' · Thermal only':'')
 }
 const cool=button('coolBay','Cooling'),swap=button('swapLoop',''),storm=button('storm','Run Storm model · 150 pts')
 let bay=false,review=false,loopModel=null,loading=false,unavailable=false
 // Original Blender manifold, local X ±.466, Y .021..2.674, Z -.249..645.
 // At .84 scale the west bay clears the floor, wall, pod and doorway.
 const clearBay=()=>{
  const p=body.getPosition()
  return Math.abs(p.x-56.63)>.94||Math.abs(p.z-3.37)>.94
 }
 function loopReady(){return !!loopModel?.mesh.isEnabled()&&loopModel.mesh.getChildMeshes().some(m=>m.getTotalVertices()>0&&m.isVisible)}
 function syncLoop(){
  if(!loopModel)return
  loopModel.mesh.setEnabled(bay||state.manifold)
  loopModel.lamp.isVisible=state.manifold&&!!(state.grid&2)
  if(state.manifold&&!loopModel.solid){
   loopModel.solid=loopModel.box(trim,0,1.115,-.166,.784,2.23,.754)
   loopModel.solid.computeWorldMatrix(true)
   loopModel.collider=new B.PhysicsAggregate(loopModel.solid,B.PhysicsShapeType.BOX,{mass:0},scene)
   loopModel.solid.isVisible=false
  }else if(!state.manifold&&loopModel.solid){

   loopModel.collider.dispose();loopModel.solid.dispose();loopModel.solid=null
  }
 }
 async function loadLoop(){
  if(loopModel||loading||unavailable)return
  loading=true
  try{
   const src=await B.SceneLoader.LoadAssetContainerAsync('./','cooling_manifold.glb',scene)
   if(src.meshes.length!==11)throw Error('Unexpected manifold')
   const g=group('05B manifold',56.46,.085,3.37,-90)
   const copy=src.instantiateModelsToScene(n=>'manifold '+n,false)
   const mesh=copy.rootNodes[0]
   mesh.parent=g.root;mesh.rotationQuaternion=null;mesh.rotation.set(0,0,0)
   mesh.scaling.set(.84,.84,-.84);mesh.position.y=-.01764
   mesh.getChildMeshes().forEach(m=>m.isPickable=false)
   loopModel={...g,mesh,lamp:g.box(ice,0,2.24,-.08,.08,.009,.018)}
   syncLoop()
  }catch{unavailable=true}
  loading=false
  if(bay||overview)draw()
 }
 cool.onclick=()=>{
  if(focus||!walk||!ready()||!(state.online||state.manifold))return
  bay=focus=true;detail=false;review=false;syncLoop();loadLoop();draw()
 }
 swap.onclick=()=>{
  if(!bay||!ready()||(!state.manifold&&(!loopReady()||!clearBay()||!fitted(0)||!fitted(1))))return
  if(!review){review=true;draw();return}
  try{
   state=mountManifold(localStorage,raw,!state.manifold);raw=state.raw
   review=false;syncLoop();cue('latch');draw()
  }catch{panel.textContent='Site changed. Reload before continuing.'}
 }
 const powerBay=button('powerBay','Distribution'),swapPower=button('swapPower',''),aurora=button('aurora','Run Aurora · 200 pts')
 let powerView=false,stripMesh,fetching=false,failed=false
 const stripReady=()=>!!stripMesh?.isEnabled()&&stripMesh.getChildMeshes().some(m=>m.isVisible&&m.getTotalVertices()>0)
 function syncStrip(){stripMesh?.setEnabled(powerView||state.strip)}
 async function loadStrip(){
  if(fetching||stripMesh||failed)return
  fetching=true
  try{
   const src=await B.SceneLoader.LoadAssetContainerAsync('./','power_distribution.glb',scene)
   if(src.meshes.length!==14)throw Error('Unexpected distribution model')
   // Conduit original, unpacked locally. 482 mm across ears, 81 mm high.
   // The rear lead remains within the cabinet's existing collision volume.
   const pin=anchors(rack,'snap_u15')
   const mesh=src.instantiateModelsToScene(n=>'05B distribution '+n,false).rootNodes[0]
   mesh.parent=records[39].root;mesh.rotationQuaternion=null;mesh.rotation.set(0,0,0)
   mesh.scaling.set(.1445,.1445,-.1445)
   mesh.position.set(0,.085+pin.y+.004,-pin.z+.064)
   for(const m of mesh.getChildMeshes())finish(m)
   stripMesh=mesh;syncStrip()
  }catch{failed=true}
  fetching=false
  if(powerView||overview)draw()
 }
 powerBay.onclick=()=>{
  if(focus||!walk||!ready()||!(state.online||state.strip))return
  focus=powerView=true;detail=false;review=false;syncStrip();loadStrip();draw()
 }
 swapPower.onclick=()=>{
  if(!powerView||!ready()||(!state.strip&&(!stripReady()||!fitted(0)||!fitted(1))))return
  if(!review){review=true;draw();return}
  try{
   state=mountStrip(localStorage,raw,!state.strip);raw=state.raw
   review=false;syncStrip();cue('latch');draw()
  }catch{panel.textContent='Site changed. Reload before continuing.'}
 }
 // The original cabinet sits beyond the rack aisle, in front of the rear column.
 const backupBay=button('backupBay','Battery'),mount=button('mountBattery',''),start=button('rideThrough','')
 const timer=document.createElement('progress')
 timer.max=6000;timer.setAttribute('aria-label','Simulated backup time left')
 timer.style.cssText='width:100%;accent-color:#ffbf62';panel.append(timer)
 let storageView=false,cabinet,batteryMesh,assetError=false,trial=null,notice=''
 const available=()=>batteryMesh?.isEnabled()&&batteryMesh.getChildMeshes().some(m=>m.isVisible&&m.getTotalVertices()>0)
 const clearRear=()=>{
  const p=body.getPosition()
  return Math.abs(p.x-60)>1.08||Math.abs(p.z-7.2)>.98
 }
 function syncBattery(){
  if(!cabinet){
   cabinet=group('05B rear reserve',60,.085,7.20,0)
   B.SceneLoader.LoadAssetContainerAsync('./','battery_storage.glb',scene).then(src=>{
    if(src.meshes.length!==17)throw Error('Unexpected battery cabinet')
    const mesh=src.instantiateModelsToScene(n=>'05B reserve '+n,false).rootNodes[0]
    mesh.parent=cabinet.root;mesh.rotationQuaternion=null;mesh.rotation.set(0,0,0)
    mesh.scaling.set(1,1,-1);mesh.position.set(0,0,0)
    mesh.getChildMeshes().forEach(finish)
    cabinet.shade=mark(cabinet.root,'UPS')
    batteryMesh=mesh;syncBattery()
   }).catch(()=>{assetError=true}).finally(()=>{if(storageView)draw()})
  }
  cabinet.shade?.setEnabled(state.battery)
  batteryMesh?.setEnabled(storageView||state.battery)
  if(state.battery&&!cabinet.solid){
   const m=cabinet.box(trim,0,1.03,-.016,1.09,2.06,.88)
   m.isVisible=false;m.computeWorldMatrix(true)
   cabinet.solid=m;cabinet.collider=new B.PhysicsAggregate(m,B.PhysicsShapeType.BOX,{mass:0},scene)
  }else if(!state.battery&&cabinet.solid){
   cabinet.collider.dispose();cabinet.solid.dispose();cabinet.solid=null
  }
 }
 backupBay.onclick=()=>{
  if(focus||!walk||!ready()||!(state.online||state.battery))return
  storageView=focus=true;detail=review=false;notice='';syncBattery();draw()
 }
 mount.onclick=()=>{
  if(!storageView||trial||!ready()||(!state.battery&&(!available()||!clearRear()||!fitted(0)||!fitted(1))))return
  if(!review){review=true;notice='';draw();return}
  try{
   state=mountBattery(localStorage,raw,!state.battery);raw=state.raw;review=false
   syncBattery();cue('latch');draw()
  }catch{panel.textContent='Site changed. Reload before continuing.'}
 }
 function canTest(){
  return storageView&&ready()&&available()&&fitted(0)&&fitted(1)&&drill(state).ready
 }
 start.onclick=()=>{
  if(review||document.hidden||!canTest())return
  if(!trial){
   trial={ms:0,window:false,returnAt:null,recovery:0,...drill(state)}
   notice='';draw()
  }else if(trial.window&&trial.ms<trial.duration&&trial.returnAt===null){
   trial.returnAt=trial.ms;draw()
  }
 }
 function tickBattery(){
  if(!trial||document.hidden)return
  const dt=Math.min(100,scene.getEngine().getDeltaTime())
  if(trial.returnAt!==null){
   trial.recovery+=dt
   if(trial.recovery<1200)return
   try{
    if(!canTest())throw Error('Not ready')
    state=finishDrill(localStorage,raw,trial.returnAt);raw=state.raw;cue('ding')
   }catch{notice='Site changed · Reload to verify the result'}
   trial=null;draw();return
  }
  trial.ms+=dt
  if(trial.ms>=trial.duration){
   trial=null;notice='Time expired · Utility restored · No points lost';draw();return
  }
  if(!trial.window&&trial.ms>=2000){trial.window=true;draw()}
  timer.value=trial.duration-trial.ms
  const text='Battery · '+trial.load+' sim load · '+(timer.value/1000).toFixed(1)+' s left'
  if($('sim').textContent!==text)$('sim').textContent=text
 }
 function batteryUI(){
  for(const el of [visit,second,buy,remove,angle,$('view'),$('reset')])el.hidden=true
  service.hidden=false;service.textContent=review||trial?'Cancel':'Return'
  $('stick').style.visibility='hidden'
  $('phase').textContent='05B / Rear bay · Battery reserve'
  const installed=state.battery
  $('desc').textContent=trial?(trial.returnAt!==null?'Utility restored · Checking cluster':trial.window?'Restore utility before time runs out':'Simulated outage · Hold for 2 seconds'):
   (installed?'Installed':'Preview')+' · Battery cabinet'+(state.resilience?' · 125 resilience pts':'')
  $('sim').textContent=trial?'Simulated handoff · No changes to site power':notice||
   (assetError?'Model unavailable · Reload to retry':!available()?'Loading cabinet…':
   !installed&&!clearRear()?'Step away from the rear bay first':!installed?'Refundable · No increase in power capacity':
   state.resilience?'Ride-through complete · Utility online':!canTest()?'Commission and link both racks first':
   '6 s simulation · Restore utility after 2 s for 125 pts')
  mount.hidden=!!trial
  mount.disabled=!installed&&(!available()||!clearRear()||state.funds.siteCash<batteryPrice)
  mount.textContent=(review?'Confirm ':'')+(installed?'Refund ':'Install ')+'$'+batteryPrice.toLocaleString('en-US')
  start.hidden=review||!installed||!!state.resilience
  start.disabled=!canTest()||!!trial&&(!trial.window||trial.returnAt!==null)
  start.textContent=trial?'Restore utility':'Start ride-through'
  timer.hidden=!trial||trial.returnAt!==null
  if(trial)timer.value=trial.duration-trial.ms
 }
 const showJobs=button('showJobs','Workloads')
 showJobs.setAttribute('aria-controls','workloads')
 let expanded=false
 showJobs.onclick=()=>{if(overview&&elapsed===null){expanded=!expanded;draw()}}
 const board=document.createElement('section')
 board.id='workloads'
 board.style.cssText='border-top:1px solid #34647a;margin-top:9px;padding-top:7px;font-size:13px'
 panel.append(board)
 const table=document.createElement('div'),result=document.createElement('div')
 table.style.cssText='display:grid;grid-template-columns:1fr auto auto auto;gap:2px 12px;font-variant-numeric:tabular-nums'
 result.setAttribute('role','status')
 result.style.cssText='color:#ffda9b;margin:5px 0;font-size:12px'
 const runJob=button('runJob',''),meter=document.createElement('progress')
 meter.max=3000;meter.setAttribute('aria-label','Simulated render progress')
 meter.style.cssText='width:100%;accent-color:#46dce3'
 board.append(table,result,meter,runJob,storm,aurora)
 let task=0,elapsed=null
 function drawWork(){
  const {free,tickets}=workloads(state)
  showJobs.hidden=elapsed!==null
  showJobs.textContent=expanded?'Hide tickets':'Workloads'
  showJobs.setAttribute('aria-expanded',String(expanded))
  if(!expanded)return
  board.hidden=false
  table.replaceChildren()
  const row=(values,color)=>{
   values.forEach((v,i)=>{
    const cell=document.createElement('span')
    cell.textContent=v;cell.style.color=color
    cell.style.textAlign=i?'right':'left';table.append(cell)
   })
  }
  row(['Sim units','GPU','Power','Cooling'],'#aac5d2')
  row(['Available',...free],'#6ef3ff')
  for(const t of tickets)row([t.name,...t.need],'#f1f8ff')
  const running=elapsed!==null
  const short=tickets[1].need[2]-free[2]
  result.textContent=!state.linked?'Connect both switches to run a ticket.':
   short>0?'Storm model needs '+short+' more cooling units. Return → Cooling to fit the manifold.':
   !loopReady()?'Manifold unavailable · Reload to retry':'Manifold active · +2 cooling · No extra power'
  if(state.linked&&!state.auroraDone)result.textContent+=!state.strip?' · Aurora needs Distribution (+4 reserve)':!stripReady()?' · Distribution unavailable':' · Reserve routed +4'
  meter.hidden=!running;meter.value=elapsed??0
  for(const [i,btn] of [runJob,storm,aurora].entries()){
   btn.hidden=!state.linked||tickets[i].done||running&&task!==i
   btn.disabled=!tickets[i].eligible||i>=1&&!loopReady()||i===2&&!stripReady()
   btn.textContent=running?'Cancel job':'Run '+tickets[i].name+' · '+[100,150,200][i]+' pts'
  }
  toggle.hidden=running
  if(running)$('sim').textContent='Simulating '+tickets[task].name+' · 3 seconds'
  else if(state.workloadScore)$('sim').textContent=[state.cityDone?'City render':'',state.stormDone?'Storm model':'',state.auroraDone?'Aurora':''].filter(Boolean).join(' + ')+' delivered · '+state.workloadScore+' workload points'
 }
 for(const [i,btn] of [runJob,storm,aurora].entries())btn.onclick=()=>{
  if(!overview||!ready()||!fitted(0)||!fitted(1)||!workloads(state).tickets[i].eligible||i>=1&&!loopReady()||i===2&&!stripReady())return
  task=i;elapsed=elapsed===null?0:null
  draw()
 }
 function advanceWork(){
  if(elapsed===null||document.hidden)return
  elapsed+=Math.min(80,scene.getEngine().getDeltaTime())
  meter.value=elapsed
  if(elapsed<3000)return
  elapsed=null
  if(!overview||!ready()||!fitted(0)||!fitted(1)){draw();return}
  try{
   if(task>=1&&!loopReady()||task===2&&!stripReady()){draw();return}
   state=handover(localStorage,raw,task);raw=state.raw;draw()
  }catch{panel.textContent='Progress changed or unavailable. Reload to check delivery.'}
 }
 // Lenses are batched in local panel coordinates. No light sources or new textures.
 const motion=matchMedia('(prefers-reduced-motion: reduce), (update: slow)')
 const low=scene.getEngine().getCaps().maxTextureSize<8192||navigator.deviceMemory<=2
 const face=new B.ShaderMaterial('05B panel lamps',scene,{
  vertexSource:`
   precision highp float;
   attribute vec3 position;
   attribute vec2 uv,uv2;
   uniform mat4 worldViewProjection;
   uniform float clockSeconds,stage;
   varying vec2 lens;
   varying vec3 tint;
   void main(){
    gl_Position=worldViewProjection*vec4(position,1.);
    // Retain a small optical footprint beyond inspection distance.
    float spread=clamp((gl_Position.w-.95)*.55,0.,2.45);
    gl_Position+=worldViewProjection*vec4(uv*.007*spread,0.,0.);
    lens=uv;
    float id=uv2.x;
    bool network=uv2.y>0.5;
    bool warning=stage==1.||stage==2.;
    bool live=stage>=4.;
    float t=clockSeconds;
    float wave=.5+.5*sin(id*11.3+t*(2.1+fract(id*.493)*2.8)+sin(t*1.6+id));
    float pulse=smoothstep(.48,.95,wave);
    vec3 green=vec3(.19,1.,.53),blue=vec3(.12,.71,1.);
    tint=green;
    if(stage==6.)tint=vec3(1.,.52,.09)*(.58+.36*pulse);
    else if(stage==7.)tint=vec3(.15,.83,1.)*.85;
    else if(warning)tint=mod(id,4.)<1.?vec3(1.,.53,.09):green*.19;
    else if(network&&!live)tint=mod(id,12.)<1.?vec3(1.,.49,.06):blue*.075;
    else if(live){
     tint=mix(green,blue,step(2.,mod(id,5.)));
     tint*=stage>4.?(.48+.62*pulse):(.27+.68*pulse);
    }else tint*=.54;
   }`,
  fragmentSource:`
   precision highp float;
   varying vec2 lens;
   varying vec3 tint;
   void main(){
    float r=length(lens);
    float core=1.-smoothstep(.19,.34,r);
    float soft=1.-smoothstep(.17,1.,r);
    gl_FragColor=vec4(tint*(.86*core+.23*soft*soft),1.);
   }`
 },{attributes:['position','uv','uv2'],uniforms:['worldViewProjection','clockSeconds','stage'],needAlphaBlending:true})
 face.alphaMode=B.Engine.ALPHA_ONEONE;face.disableDepthWrite=true;face.backFaceCulling=false
 function panelLights(parent,i,network){
  const data=new B.VertexData(),positions=[],indices=[],uv=[],uvs2=[]
  function lamp(x,h,d,r){
   const k=positions.length/3
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    positions.push(x+a*r,h+b*r,d);uv.push(a,b);uvs2.push(i*60+k/4,network?1:0)
   }
   indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  if(network){
   // The switch is scaled to 442 mm wide. Its face extends 111.54 mm towards the aisle.
   const p=parent.switchNode.position
   for(let j=0;j<24;j++)for(const row of [-1,1])lamp(p.x-.129+j*.01145,p.y+row*.014,p.z-.1125,.0068)
  }else{
   // Eight drive carriers and the grille crossbar, at the measured 8 and 2 mm faces.
   for(const x of [-.196,-.091,.014,.119])for(const h of [.024,.054]){
    lamp(x,y+h,z-.009,.009);lamp(x+.011,y+h,z-.009,.008)
   }
   for(let j=0;j<12;j++)lamp(-.185+.033*j,y+.108,z-.004,.008)
  }
  const m=new B.Mesh(network?'Switch activity':'Chassis activity',scene)
  data.positions=positions;data.indices=indices;data.uvs=uv;data.uvs2=uvs2;data.applyToMesh(m)
  m.parent=parent.root;m.material=face;m.isPickable=false
  return m
 }
 const readout=document.createElement('div')
 readout.id='rackStatus';readout.setAttribute('role','status')
 readout.style.cssText='font-size:12px;letter-spacing:.02em;font-weight:600'
 $('sim').after(readout)
 function status(){
  if(trial)return trial.returnAt===null?[6,'Simulation · Backup active']:[7,'Simulation · Recovering']
  if(!(state.grid&1))return [0,'Offline · No power']
  if(!(state.grid&2))return [1,'Powered · Cooling offline']
  if(!state.online)return [2,state.audit.ready&&state.checked?'Powered · Awaiting commission':'Powered · Check rack fit']
  if(!state.linked)return [3,'Commissioned · Link offline']
  return elapsed===null?[4,'Commissioned · Linked']:[5,'Linked · Workload running']
 }
 let stage=0
 function displayStatus(){
  const [level,message]=status()
  stage=level
  readout.hidden=count()!==41||!walk||!near||shopping||!(state.installed||state.bCount)
  readout.textContent=message
  readout.style.color=level===0?'#cedae5':level<4||level===6?'#ffce84':'#8efbc2'
  face.setFloat('stage',stage)
 }
 const walkFov=cam.fov
 let side=0,kits=[],overview=false,cable
 function drawCable(){
  if(!state.linked||!fitted(0)||!fitted(1))return
  // Switch face is 0.112 m forward of the mount. Follow the rotated
  // cabinet edge and cross below the lower lip of the overhead tray.
  const tails=kits.map((k,i)=>{
   const matrix=k.root.computeWorldMatrix(true),sw=k.switchNode.position
   const local=(x,h,d)=>V.TransformCoordinates(new V(x,h,d),matrix)
   const hand=i?-1:1
   const path=[local(hand*.126,sw.y+(k.optic?.isEnabled()?.006:0),sw.z-(k.optic?.isEnabled()?.154:.109)),local(hand*.126,sw.y,-.57),
    local(hand*.17,sw.y-.024,-.64),local(hand*.283,sw.y,-.65),
    local(hand*.318,sw.y+.05,-.65),local(hand*.318,2.31,-.65),
    local(hand*.318,2.39,-.608)]
   const end=path.at(-1)
   path.push(new V(end.x,2.5,end.z),new V(end.x,2.59,5.73),
    new V(end.x+hand*.1,2.61,5.73))
   return path
  })
  cable=B.MeshBuilder.CreateTube('05B · A ↔ B',{path:[...tails[0],...tails[1].reverse()],radiusFunction:j=>(j===0&&kits[0].optic?.isEnabled()||j===tails[0].length+tails[1].length-1&&kits[1].optic?.isEnabled())?.002:.006,tessellation:8},scene)
  cable.material=ice;cable.isPickable=false
 }
 let focus=false,confirm=null,detail=true,kit=null
 const anchors=(src,n)=>{const a=src.getDescendants().find(m=>m.name===n);if(!a)throw Error('Missing '+n);return a.position}
 const u=anchors(rack,'snap_u25'),top=anchors(rack,'snap_u37')
 const y=.085+u.y,z=-u.z
 const keyLight=new B.PointLight('bench',new V(58,1.85,5.68),scene);keyLight.intensity=0;keyLight.priority=20;keyLight.range=1.8
 const opticTab=button('opticTab','Switch optic'),swapOptic=button('swapOptic','')
 let opticView=false,opticReview=false,opticSource,opticLoading=false,opticFailed=false
 function loadOptic(){
  if(opticLoading||opticSource||opticFailed)return
  opticLoading=true
  B.SceneLoader.ImportMeshAsync('','./','optic-041.glb',scene).then(g=>{
   const root=g.meshes[0];root.setEnabled(false)
   if(!root.getChildMeshes().some(m=>m.getTotalVertices()>0))throw Error('Empty optic')
   opticSource=root
  }).catch(()=>{opticFailed=true}).finally(()=>{
   opticLoading=false
   if(!scene.isDisposed){syncOptic();if(opticView)draw()}
  })
 }
 function opticPanel(){
  for(const b of [buy,remove,angle,visit,second,$('view'),$('reset')])b.hidden=true
  $('stick').style.visibility='hidden'
  const owned=!!(state.optics&(1<<side)),short=!owned&&state.funds.siteCash<opticPrice
  service.hidden=false;service.textContent=opticReview?'Cancel':'Back to tray'
  $('phase').textContent='05B / Rack '+(side?'B':'A')+' · Switch optic'
  $('desc').textContent=owned?'Optic fitted · Refund restores standard':'Optional optic · Inspect fit'
  $('sim').textContent=opticFailed||opticSource&&!kit?.optic?'Model unavailable · Reload to retry':!opticSource?'Loading optic…':short?'Insufficient site cash':opticReview?'Site cash $'+state.funds.siteCash+' → $'+(state.funds.siteCash+(owned?opticPrice:-opticPrice)):''+(owned?'Fitted':'Preview')+' · Standard link retained · No capacity change'
  validateOptic.hidden=!owned||opticReview||!kit?.optic
  swapOptic.hidden=false;swapOptic.disabled=!owned&&(!kit?.optic||short)
  swapOptic.textContent=(opticReview?'Confirm ':'')+(owned?'Refund':'Install')+' $'+opticPrice
 }
 opticTab.onclick=()=>{
  if(opticTab.hidden||!ready())return
  opticView=true;detail=false;opticReview=false;loadOptic();syncOptic();draw()
 }
 swapOptic.onclick=()=>{
  if(!opticView||swapOptic.disabled||!ready())return
  if(!opticReview){opticReview=true;draw();return}
  try{
   state=fitOptic(localStorage,raw,side,!(state.optics&(1<<side)));raw=state.raw
   opticReview=false;opticView=false;syncOptic();draw();cue('latch')
  }catch{opticReview=false;swapOptic.disabled=true;$('sim').textContent='Save changed · Reload before continuing'}
 }


 const validateOptic=button('testOptic','Check pair')
 validateOptic.onclick=()=>{
  if(!opticView||validateOptic.hidden||localStorage.getItem(key)!==raw)return
  $('sim').textContent=state.optics!==3?'Fit optics on both switches':!state.linked?'Pair fitted · Fabric offline':
   fitted(0)&&fitted(1)&&kits.every(k=>k.optic?.isEnabled())?'Sim check passed · A ↔ B linked':'Check both switch mounts'
 }
 // Blender GLB export of static/models/glb/network_optics.glb (28d614f8516d).
 // Long axis points into switch. Route the existing tail to the exposed connector.
 function syncOptic(){
  kits.forEach((k,i)=>{
   if(!k.switchNode)return
   const on=!!(state.optics&(1<<i))||opticView&&side===i
   if(on&&opticSource&&!k.optic){
    const p=k.switchNode.position
    k.optic=k.glb(opticSource,i?-.126:.126,p.y+.001,p.z-.129,[.018,.018,-.018])
    k.optic.rotation.y=-Math.PI/2
   }
   k.optic?.setEnabled(on)
  })
  cable?.dispose();cable=null;drawCable()
 }
 const boardTab=button('boardTab','Mainboard'),swapBoard=button('swapBoard','')
 let boardView=false,boardReview=false,boardSource,boardLoading=false,boardFailed=false
 function loadBoard(){
  if(boardLoading||boardSource||boardFailed)return
  boardLoading=true
  B.SceneLoader.ImportMeshAsync('','../cast/','mainboard.glb',scene).then(g=>{
   const root=g.meshes[0];root.setEnabled(false)
   if(!root.getChildMeshes().some(m=>m.getTotalVertices()>0))throw Error('Empty supply')
   boardSource=root
  }).catch(()=>{boardFailed=true}).finally(()=>{
   boardLoading=false
   if(!scene.isDisposed){syncBoard();if(boardView)draw()}
  })
 }
 function boardPanel(){
  for(const b of [buy,remove,angle,visit,second,$('view'),$('reset')])b.hidden=true
  $('stick').style.visibility='hidden'
  const owned=!!(state.board&(1<<side)),short=!owned&&state.funds.siteCash<boardPrice
  service.hidden=false;service.textContent=boardReview?'Cancel':'Back to tray'
  $('phase').textContent='05B / Rack '+(side?'B':'A')+' · Mainboard'
  $('desc').textContent=owned?'Modular board fitted · Refund restores standard':'Optional modular board · Inspect fit'
  $('sim').textContent=boardFailed||boardSource&&!kit?.board?'Model unavailable · Reload to retry':!boardSource?'Loading board…':short?'Insufficient site cash':boardReview?'Site cash $'+state.funds.siteCash+' → $'+(state.funds.siteCash+(owned?boardPrice:-boardPrice)):''+(owned?'Fitted':'Preview')+' · Standard board retained · No stat change'
  swapBoard.hidden=false;swapBoard.disabled=!owned&&(!kit?.board||short)
  swapBoard.textContent=(boardReview?'Confirm ':'')+(owned?'Refund':'Install')+' $'+boardPrice
 }
 boardTab.onclick=()=>{
  if(boardTab.hidden||!ready())return
  boardView=true;detail=true;boardReview=false;loadBoard();syncBoard();draw()
 }
 swapBoard.onclick=()=>{
  if(!boardView||swapBoard.disabled||!ready())return
  if(!boardReview){boardReview=true;draw();return}
  try{
   state=fitBoard(localStorage,raw,side,!(state.board&(1<<side)));raw=state.raw
   boardReview=false;boardView=false;syncBoard();draw();cue('latch')
  }catch{boardReview=false;swapBoard.disabled=true;$('sim').textContent='Save changed · Reload before continuing'}
 }

 // Only the measured EIA chassis. Strip the two baked insert groups on private copies.
 function syncBoard(){
  if(!boardSource)return
  kits.forEach((k,i)=>{
   if(!k.chassis)return
   const on=!!(state.board&(1<<i))||boardView&&side===i
   if(on&&!k.board){
    const cuts=[]
    for(const m of k.chassis.getChildMeshes()){
     const src=m.sourceMesh||m
     if(src.getTotalVertices()!==4048)continue
     const pos=src.getVerticesData('position'),idx=src.getIndices(),keep=[]
     const inside=v=>Math.abs(pos[v*3])<.205&&pos[v*3+1]>=.011&&pos[v*3+2]>=-.481&&pos[v*3+2]<=-.229
     for(let j=0;j<idx.length;j+=3){
      if(!inside(idx[j])||!inside(idx[j+1])||!inside(idx[j+2]))keep.push(idx[j],idx[j+1],idx[j+2])
     }
     if((idx.length===4608&&keep.length===3852)||(idx.length===1728&&keep.length===1224))cuts.push({m,src,keep})
    }
    if(cuts.length!==2)return
    for(const item of cuts){
     const {m,src,keep}=item
     const copy=item.copy=src.clone('05B open chassis',m.parent,true)
     copy.makeGeometryUnique();copy.setIndices(keep)
     copy.position.copyFrom(m.position);copy.scaling.copyFrom(m.scaling)
     copy.rotationQuaternion=m.rotationQuaternion?.clone()??null;copy.rotation.copyFrom(m.rotation)
     copy.setEnabled(true)
    }
    k.cuts=cuts
    k.board=k.glb(boardSource,0,y+.009,z+.3545,[.735,.735,-.735])
    k.baseplate=k.box(trim,0,y+.006,z+.3545,.305,.006,.235)
    if(k.memory.length)k.socket=k.box(trim,0,y+.041,z+.3545,.126,.006,.134)
   }
   if(!k.board)return
   for(const {m,copy} of k.cuts){m.isVisible=!on;copy.isVisible=on}
   k.board.setEnabled(on);k.baseplate.isVisible=on
   if(k.socket)k.socket.isVisible=on
   for(const node of k.memory)node.position.y=y+(on?.044:.016)
  })
 }
 const psuTab=button('psuTab','Reserve PSU'),checkPsu=button('checkPsu','Simulate primary loss'),swapPsu=button('swapPsu','')
 let psuView=false,psuReview=false,psuSource,psuLoading=false,psuFailed=false
 function loadPsu(){
  if(psuLoading||psuSource||psuFailed)return
  psuLoading=true
  B.SceneLoader.ImportMeshAsync('','../cast/','psu.glb',scene).then(g=>{
   const root=g.meshes[0];root.setEnabled(false)
   if(!root.getChildMeshes().some(m=>m.getTotalVertices()>0))throw Error('Empty supply')
   psuSource=root
  }).catch(()=>{psuFailed=true}).finally(()=>{
   psuLoading=false
   if(!scene.isDisposed){syncPsu();if(psuView)draw()}
  })
 }
 function syncPsu(){
  if(!psuSource)return
  kits.forEach((k,i)=>{
   if(!(i?state.bCount:state.installed))return
   const on=!!(state.psu&(1<<i))||psuView&&side===i
   if(on&&!k.reserve){
    // Measured free channel above the board, clear of the fixed rear blocks and GPU 8.
    k.support=k.box(trim,.173,y+.081,z+.415,.090,.008,.38)
    k.reserve=k.glb(psuSource,.167,y+.085,z+.415,[1,1,-1])
    k.reserve.name='05B reserve PSU '+(i?'B':'A')
    k.indicator=k.box(ice,.167,y+.09,z+.226,.029,.004,.004)
   }
   if(k.reserve){
    k.reserve.setEnabled(on);k.support.isVisible=on
    k.indicator.isVisible=!!(state.psu&(1<<i))&&!!(state.grid&1)
   }
  })
 }
 function psuPanel(){
  for(const b of [buy,remove,angle,visit,second,$('view'),$('reset')])b.hidden=true
  $('stick').style.visibility='hidden'
  const owned=!!(state.psu&(1<<side)),short=!owned&&state.funds.siteCash<psuPrice
  service.hidden=false;service.textContent=psuReview?'Cancel':'Back to tray'
  $('phase').textContent='05B / Rack '+(side?'B':'A')+' · Reserve PSU'
  $('desc').textContent=owned?(state.grid&1?state.online?'Redundancy ready · Powered':'Reserve fitted · Commission both racks':'Reserve fitted · No power'):'Preview · Optional second supply'
  $('sim').textContent=psuFailed?'Model unavailable · Reload to retry':!psuSource?'Loading supply…':short?'Insufficient site cash':psuReview?'Site cash $'+state.funds.siteCash+' → $'+(state.funds.siteCash+(owned?psuPrice:-psuPrice)):'Local redundancy only · No extra capacity or score'
  checkPsu.hidden=psuReview||!owned||!psuSource||!state.online
  swapPsu.hidden=false;swapPsu.disabled=!owned&&(!psuSource||short)
  swapPsu.textContent=(psuReview?'Confirm ':'')+(owned?'Refund':'Install')+' $'+psuPrice
 }
 checkPsu.onclick=()=>{
  if(checkPsu.hidden||!psuView||localStorage.getItem(key)!==raw)return
  const supported=state.online&&!!(state.psu&(1<<side))&&kit.reserve?.isEnabled()&&fitted(side)
  $('sim').textContent=supported?'Simulated primary loss · Reserve carried rack · Primary restored':'Check the fitted supply'
 }
 psuTab.onclick=()=>{
  if(psuTab.hidden||!ready())return
  psuView=true;detail=true;psuReview=false;loadPsu();syncPsu();draw()
 }
 swapPsu.onclick=()=>{
  if(!psuView||swapPsu.disabled||!ready())return
  if(!psuReview){psuReview=true;draw();return}
  try{
   state=fitPsu(localStorage,raw,side,!(state.psu&(1<<side)));raw=state.raw
   psuReview=false;psuView=false;syncPsu();draw();cue('latch')
  }catch{psuReview=false;swapPsu.disabled=true;$('sim').textContent='Save changed · Reload before continuing'}
 }
 function hardwareSync(){
  for(const g of records)g.status?.forEach((m,i)=>m.material=(state.grid&(1<<i))?ice:trim)
  cable?.dispose();cable=null
  kits.forEach(k=>k.dispose());kits=[];kit=null
  for(const [,m] of supply)if(!m.isDisposed())m.setEnabled(true)
  if(count()!==41||!hardware.every(Boolean))return
  for(let i=0;i<2;i++){
  const a=records[39+i].root
  const kit=group(i?'B-fit':'A-fit',a.position.x,0,a.position.z,a.rotation.y*180/Math.PI,false)
  kits.push(kit)
  kit.parts=[]
  const n=i?state.bCount:state.installed
  function part(src,x,h,d,scale=[1,1,-1]){
   const node=kit.glb(src,x,h,d,scale)
   node.getChildMeshes().forEach(m=>{if(m.name.includes('part_cover'))m.isVisible=false})
   kit.parts.push(node)
   return node
  }
  kit.memory=[]
  if(state.board&(1<<i))loadBoard()
  if(n>=1)kit.chassis=part(unit,0,y,z)
  if(state.psu&(1<<i))loadPsu()
  if(n>=2)for(let k=1;k<=8;k++){
   const t=anchors(unit,'snap_gpu'+k)
   part(gpu,t.x,y+t.y,z-t.z)
  }
  if(n>=3)for(let k=0;k<16;k++){const dimm=part(ram,(k-7.5)*.0075,y+.016,z+.3545);dimm.rotation.y=Math.PI/2;kit.memory.push(dimm)}
  if(n>=4)kit.switchNode=part(sw,0,.085+top.y+.022,-top.z+.106,[.232,.185,-.21])
  if(n)kit.panel=panelLights(kit,i,false)
  if(state.optics&(1<<i))loadOptic()
  if(n===4)kit.ports=panelLights(kit,i,true)
  }
  syncBoard();syncPsu();syncOptic()
  kit=kits[side]
  for(const [idx,m] of supply)m.setEnabled(state.installed<=idx&&!pendingKit(0,idx))
 }
 const supply=[]
 const shelf=button('shelf','Stockroom'),target=button('targetRack',''),pick=[null,button('pickGpu',''),button('pickRam','')]
 let shopping=false,dest=0,order=0
 const pendingKit=(r,i)=>[1,2].includes(i)&&!!(state.stock&kitBit(r,i))
 function stockUI(){
  service.hidden=false;service.textContent=order?'Cancel':'Return'
  for(const el of [visit,second,buy,remove,angle,$('view'),$('reset')])el.hidden=true
  $('stick').style.visibility='hidden'
  target.hidden=!!order;target.textContent=dest?'View A':'View B'
  $('phase').textContent='05B / Stockroom   ·   Rack '+(dest?'B':'A')
  $('desc').textContent=order?parts[order][0]:'GPU × 8 cards   /   DDR5 × 16 modules'
  $('sim').textContent=order?'Confirm transfer · Full refund on return':'Pickup prepays the kit. Install at the selected rack.'
  for(const i of [1,2]){
   const held=pendingKit(dest,i),installed=(dest?state.bCount:state.installed)>i
   const reserved=!dest&&(state.supply&(1<<i)),cost=dest?sitePrices[i]:parts[i][1]
   const price=dest?'$'+cost.toLocaleString('en-US'):cost.toLocaleString('en-US')+' cr'
   const short=(dest?state.funds.siteCash:state.funds.componentCredits)<cost&&!held
   const el=pick[i]
   el.hidden=!!order&&order!==i
   el.disabled=!!(installed||reserved||short)
   el.textContent=(i===1?'GPU':'DDR5')+' · '+(installed?'Installed':reserved?'Victor prepaid':short?'Need '+price:(order?'Confirm ':'')+(held?'Return ':'Take ')+price)
   for(const [idx,m] of supply)if(idx===i)m.setEnabled(!installed&&!held)
  }
 }
 shelf.onclick=()=>{if(!focus&&walk&&ready()&&count()===41){shopping=focus=true;dest=0;order=0;draw()}}
 target.onclick=()=>{if(shopping&&!order){dest=1-dest;draw()}}
 for(const i of [1,2])pick[i].onclick=()=>{
  if(!shopping||!ready()||pick[i].disabled)return
  if(!order){order=i;draw();return}
  if(order!==i)return
  try{
   state=transfer(localStorage,raw,dest,i,!pendingKit(dest,i));raw=state.raw
   order=0;cue('latch');draw()
  }catch{panel.textContent='Stock changed. Reload to refresh.'}
 }
 function fitted(i=1){
  const nodes=kits[i]?.parts
  return state.bCount===4&&nodes?.length===26&&new Set(nodes).size===26&&nodes.every(node=>
   !node.isDisposed()&&node.parent===kits[i].root&&node.getChildMeshes().some(m=>m.isVisible&&m.getTotalVertices()>0))
 }
 function serviceUI(){
  forecast.hidden=closeup.hidden=inspectPod.hidden=true
  opticTab.hidden=validateOptic.hidden=swapOptic.hidden=boardTab.hidden=swapBoard.hidden=psuTab.hidden=checkPsu.hidden=swapPsu.hidden=true
  const n=side?state.bCount:state.installed,active=count()===41&&walk&&near
  shelf.hidden=!active||focus||!hardware.every(Boolean)
  target.hidden=pick[1].hidden=pick[2].hidden=true
  if(state.stock)back.hidden=true
  backupBay.hidden=mount.hidden=start.hidden=timer.hidden=powerBay.hidden=swapPower.hidden=swap.hidden=cool.hidden=showJobs.hidden=board.hidden=fabric.hidden=toggle.hidden=true
  if(!hardware.every(Boolean)){second.hidden=service.hidden=buy.hidden=remove.hidden=angle.hidden=true;if(state.installed||state.bCount)back.hidden=true;if(count()===41)$('desc').textContent='Parts offline · Reload to inspect hardware';return}
  inspectPod.hidden=!active||focus||!nearby()
  if(thermal){thermalPanel();return}
  if(shopping){stockUI();return}
  const eligible=state.online&&fitted(0)&&fitted(1)
  cool.hidden=!active||focus||!(eligible||state.manifold)
  powerBay.hidden=!active||focus||!(eligible||state.strip)
  backupBay.hidden=!active||focus||!(eligible||state.battery)
  if(state.manifold||state.strip||state.battery)back.hidden=true
  if(storageView){batteryUI();return}
  if(powerView){
   for(const el of [visit,second,buy,remove,angle,$('view'),$('reset')])el.hidden=true
   service.hidden=false;service.textContent=review?'Cancel':'Return'
   $('stick').style.visibility='hidden'
   $('phase').textContent='05B / A · U15–16 · Distribution'
   $('desc').textContent=(state.strip?'Installed':'Preview')+' · Metered distribution strip'
   $('sim').textContent=failed?'Preview unavailable · Reload to retry':fetching?'Loading strip…':
    !state.online?'Reserve offline · Restore both racks':state.strip?'Sim power spare 12 · +4 site reserve · Full refund':'Route site reserve · Sim power spare 8 → 12 · Refundable'
   swapPower.hidden=false
   swapPower.disabled=!state.strip&&(!stripReady()||state.funds.siteCash<stripPrice)
   swapPower.textContent=(review?'Confirm ':'')+(state.strip?'Refund ':'Fit & commission ')+'$'+stripPrice.toLocaleString('en-US')
   return
  }
  if(bay){
   for(const el of [visit,second,buy,remove,angle,$('view'),$('reset')])el.hidden=true
   service.hidden=false;service.textContent=review?'Cancel':'Return'
   $('stick').style.visibility='hidden'
   const fittedNow=state.manifold
   const cost='$'+manifoldPrice.toLocaleString('en-US')
   $('phase').textContent='05B / West utility bay'
   $('desc').textContent=(fittedNow?'Installed':'Preview')+' · Cooling manifold'
   $('sim').textContent=unavailable?'Model unavailable · Reload to retry':loading?'Loading manifold…':
    !fittedNow&&!clearBay()?'Step away from the west bay first':fittedNow?'Capacity 77 → 75 on removal · Full refund':'Capacity 75 → 77 · Existing pump · Fully refundable'
   swap.hidden=false
   swap.disabled=!fittedNow&&(!loopReady()||!clearBay()||state.funds.siteCash<manifoldPrice)
   swap.textContent=(review?'Confirm ':'')+(fittedNow?'Refund ':'Install ')+cost
   return
  }
  fabric.hidden=!eligible||!active||focus
  fabric.textContent=state.linked?'Workloads · Linked':'Link racks'
  if(overview){
   service.hidden=false;service.textContent='Return'
   for(const el of [visit,second,buy,remove,angle,$('view'),$('reset')])el.hidden=true
   $('stick').style.visibility='hidden'
   $('phase').textContent='05B / Network fabric · A ↔ B'
   $('desc').textContent=(state.linked?'Linked':'Disconnected')+' · '+state.clusterGPUs+' GPUs in cluster'
   $('sim').textContent='A 8 GPUs + B 8 GPUs · No charge or bonus'
   toggle.hidden=!eligible
   toggle.textContent=state.linked?'Disconnect':'Connect A + B'
   if(eligible)drawWork()
   return
  }
  if(opticView){opticPanel();return}
  if(boardView){boardPanel();return}
  if(psuView){psuPanel();return}
  second.hidden=!active||focus
  second.textContent='Rack B · '+state.bCount+'/4'
  buy.disabled=false
  service.hidden=!active;service.textContent=focus?'Return':'Rack A'
  buy.hidden=!focus||n===4&&confirm===null;remove.hidden=!focus||!n;angle.hidden=!focus||!n||confirm!==null
  if(!focus){
   if((state.installed||state.bCount)&&count()===41){back.hidden=true;$('desc').textContent='Rack A · '+state.installed+'/4   /   Rack B · '+state.bCount+'/4'+(state.online?' · Fit verified · Online':state.checked?' · Fit verified':'');$('sim').textContent='Enter the hall to inspect or undo parts'}
   if(count()===41)$('sim').textContent=eligible&&near&&walk?(state.linked?'Cluster · 16 GPUs linked':'Fabric offline · Link both switches'):!walk?'Enter site → walk inside → select Rack A or B':!near?'Walk inside to access both racks':'A · component credits / B · site cash. Install chassis → Open tray'
   return
  }
  visit.hidden=true;$('view').hidden=true;$('reset').hidden=true;$('stick').style.visibility='hidden'
  if(side){
   const full=n===4,undo=confirm==='undo',quote=pendingKit(1,n)?0:sitePrices[n]
   const amount=v=>'$'+v.toLocaleString('en-US')
   $('phase').textContent='05B / Rack B · EIA 42U · '+n+'/4'
   $('desc').textContent=undo?'Return '+parts[n-1][0]:full?(state.checked?'Rack B · Fit verified':'Check all four installed kits'):parts[n][0]
   angle.textContent=detail?'Front':'Open tray'
   buy.hidden=state.checked&&confirm===null
   buy.disabled=confirm===null&&(full?!fitted():state.funds.siteCash<quote)
   buy.textContent=confirm!==null?'Confirm':full?'Validate fit':pendingKit(1,n)?'Fit from stock':'Install · '+amount(quote)
   remove.hidden=!n&&confirm===null
   remove.textContent=confirm!==null?'Cancel':'Return part'
   $('sim').textContent=undo&&state.linked?'Disconnect fabric and refund '+amount(sitePrices[n-1])+'?':undo?'Refund '+amount(sitePrices[n-1])+' to site cash. Fit check resets.':
    full?(!fitted()?'Models unavailable · Reload':detail?'Tray view · Switch hidden':'8 GPUs · 16 DIMMs · 1 switch'):
    pendingKit(1,n)?'Kit in stock · No extra charge':buy.disabled?'Insufficient site cash':confirm!==null?'Site cash '+amount(state.funds.siteCash)+' → '+amount(state.funds.siteCash-quote):
    'Site order · '+amount(quote)+' · Return for full refund'
   const {power,heat,supply,cooling,ready}=state.audit
   const label='Sim · Power '+power+'/'+supply+(state.reservePower?' +4 reserve':'')+' · Cooling '+heat+'/'+cooling
   if(confirm===null&&!detail)$('sim').textContent+=' · '+label
   if(state.checked&&!undo){
    const step=nextStep()
    const both=fitted(0)&&fitted()
    buy.hidden=state.online||!both||step==='commission'&&!ready
    const payout=amount(commissionBonus)
    buy.textContent=confirm?'Confirm':step==='feed'?'Enable power':step==='cool'?'Start cooling':'Commission · +'+payout
    $('desc').textContent=state.online?'Rack B · Fit verified · Both racks online':!both?'Finish Rack A first':step==='commission'?'Fit verified · One-time site bonus '+payout:'Fit verified · Utility pod included'
    $('sim').textContent=label+(detail?' · Tray view':'')+(state.grid&4?' · Bonus paid':'')
   }
   return
  }
  $('phase').textContent='05B   /   A    ·    EIA 42U    /    '+n+' of 4'
  $('desc').textContent=n===4?'Hardware installed':n===3&&!state.paid?'Regional contract · cycle 2':parts[n][0]
  $('sim').textContent=confirm!==null?'Confirm this transaction':n===4?detail?'Tray view · Switch hidden':'U25–28 · Compute   /   U37 · Switch':n===3&&!state.paid?'Earn $6,500 and 600 cr once':n===3?'Stockroom → U37':'Stockroom → U25–28'
  buy.textContent=confirm!==null?'Confirm':n===3&&!state.paid?'Collect':pendingKit(0,n)?'Fit from stock':n<4&&(state.supply&(1<<n))?'Install · prepaid':n<4?'Install · '+parts[n][1]+' cr':''
  remove.textContent=confirm!==null?'Cancel':'Undo part';remove.hidden=!n&&confirm===null
  if(state.linked&&confirm==='undo')$('sim').textContent='Removing this switch disconnects the fabric'
  if(n&&!detail&&confirm===null)$('sim').textContent+=' · Open tray for a top view'
  angle.textContent=detail?'Front':'Open tray'
 }
 fabric.onclick=()=>{
  if(focus||!walk||!ready()||!state.online||!fitted(0)||!fitted(1))return
  focus=overview=true;detail=false;draw()
 }
 toggle.onclick=()=>{
  if(elapsed!==null||!overview||!ready()||!fitted(0)||!fitted(1))return
  try{
   state=linkRacks(localStorage,raw,!state.linked);raw=state.raw
   if(state.linked)cue('ding')
   cable?.dispose();cable=null;drawCable();draw()
   toggle.disabled=true;setTimeout(()=>{toggle.disabled=false},500)
  }catch{panel.textContent='Progress changed. Reload to inspect fabric.'}
 }
 function leave(){
  thermal=zoom=false;ticket=-1
  opticView=opticReview=false;syncOptic();boardView=boardReview=false;syncBoard();psuView=psuReview=false;syncPsu();shopping=false;order=0
  for(const [i,m] of supply)if(!m.isDisposed())m.setEnabled(state.installed<=i&&!pendingKit(0,i))
  storageView=false;trial=null;if(cabinet)syncBattery()
  powerView=bay=review=false;syncStrip();syncLoop();elapsed=null;expanded=false;cam.fov=walkFov;overview=false;focus=false;side=0;kit=kits[0];confirm=null;draw()}
 function select(i){
  if(!walk||!ready()||!kits[i]||focus)return
  side=i;kit=kits[i];focus=true;detail=false;draw()
 }
 service.onclick=()=>{if(opticView){if(opticReview)opticReview=false;else opticView=false;syncOptic();draw();return}if(boardView){if(boardReview)boardReview=false;else boardView=false;syncBoard();draw();return}if(psuView){if(psuReview)psuReview=false;else psuView=false;syncPsu();draw();return}if(shopping&&order){order=0;draw()}else if((bay||powerView||storageView)&&review){review=false;draw()}else if(focus)leave();else select(0)}
 second.onclick=()=>select(1)
 angle.onclick=()=>{detail=!detail;draw();cue(detail?'tray':'latch')}
 function nextStep(){return !(state.grid&1)?'feed':!(state.grid&2)?'cool':'commission'}
 function transact(op){
  if(!focus||!ready())return
  if(confirm===null){confirm=op;draw();return}
  if(op==='undo'){confirm=null;draw();return}
  if(side&&confirm==='validate'&&!fitted()){confirm=null;draw();return}
  const utility=side&&state.checked&&confirm!=='undo'
  if(utility&&(!fitted(0)||!fitted())){confirm=null;draw();return}
  try{state=(utility?activate:side?fitB:fit)(localStorage,raw,confirm);raw=state.raw;confirm=null;detail=false;hardwareSync();draw()}
  catch{panel.textContent='Progress changed. Reload before continuing.'}
 }
 buy.onclick=()=>transact(side?(state.checked?nextStep():state.bCount===4?'validate':state.bCount):state.installed===3&&!state.paid?'cycle':state.installed)
 remove.onclick=()=>transact('undo')
 function inspect(){
  actor.setEnabled(false);contact.isVisible=false
  if(thermal){
   const narrow=scene.getEngine().getAspectRatio(cam)<.8
   const full=!!pod()?.cabinet,high=full?1.3:.47
   cam.fov=narrow?1.18:.88
   cam.position.set(zoom?(narrow?58.25:57.88):narrow?58.98:59.01,zoom?high+.12:1.23,zoom?1.84:1.48)
   cam.setTarget(new V(56.81,(zoom?high:full?.85:.42)+(narrow?(zoom?.27:.56):0),2))
   keyLight.position.set(57.85,1.55,1.9);keyLight.intensity=zoom?.48:.72;return
  }
  if(powerView){
   const matrix=records[39].root.computeWorldMatrix(true)
   const point=(x,y,z)=>V.TransformCoordinates(new V(x,y,z),matrix)
   const narrow=scene.getEngine().getAspectRatio(cam)<.8
   cam.fov=narrow?1.14:.69
   cam.position.copyFrom(point(narrow?0:-.102,narrow?.96:.91,narrow?-1.48:-.995))
   cam.setTarget(point(0,narrow?.94:.817,-.50))
   keyLight.position.copyFrom(point(-.17,1.01,-.89));keyLight.intensity=.21;return
  }
  if(shopping){
   const matrix=records.find(g=>g.root.metadata.asset==='stockroom_bay').root.computeWorldMatrix(true)
   const point=(x,y,z)=>V.TransformCoordinates(new V(x,y,z),matrix)
   const slim=scene.getEngine().getAspectRatio(cam)<.8
   cam.fov=slim?1.22:1.2
   cam.position.copyFrom(point(slim?.05:-.82,1.46,-1.73))
   cam.setTarget(point(slim?.31:-.32,slim?1.45:1.06,-.19))
   keyLight.position.copyFrom(point(.12,1.53,-.78));keyLight.intensity=.65;return
  }
  if(storageView&&!trial){
   const narrow=scene.getEngine().getAspectRatio(cam)<.8
   cam.position.set(narrow?60:59.46,1.52,narrow?3.05:4.03)
   cam.setTarget(new V(60,narrow?1.72:1.15,6.95))
   keyLight.position.set(59.63,1.73,6.08);keyLight.intensity=.53;return
  }
  if(overview||trial){
   const narrow=scene.getEngine().getAspectRatio(cam)<.8
   cam.fov=narrow?Math.max(walkFov,2*Math.atan(.54/scene.getEngine().getAspectRatio(cam))):walkFov
   cam.position.set(60,narrow?1.15:1.8,narrow?.45:1.45)
   cam.setTarget(new V(60,narrow?2.25:1.67,6))
   keyLight.intensity=0;return
  }
  if(bay){
   const slim=scene.getEngine().getAspectRatio(cam)<.8
   cam.position.set(slim?60.1:59.1,1.56,slim?4.35:4.6)
   cam.setTarget(new V(56.55,slim?1.76:1.19,3.11))
   keyLight.position.set(57.55,1.85,3.55);keyLight.intensity=.55;return
  }
  kit.root.computeWorldMatrix(true)
  const point=(x,h,d)=>V.TransformCoordinates(new V(x,h,d),kit.root.getWorldMatrix())
  const portrait=scene.getEngine().getAspectRatio(cam)<.8
  if(opticView){
   const p=kit.switchNode.position,x=side?-.126:.126,h=side?-1:1
   cam.position.copyFrom(point(x-h*(portrait?.103:.067),p.y+(portrait?.075:.041),p.z-(portrait?.23:.182)))
   cam.setTarget(point(x,p.y+(portrait?.026:.002),p.z-.14))
   keyLight.position.copyFrom(point(x-h*.05,p.y+.06,p.z-.20));keyLight.intensity=.009;return
  }
  if(boardView){
   cam.position.copyFrom(point(.025,y+(portrait?.82:.43),z+.29))
   cam.setTarget(point(0,y+.03,z+(portrait?.45:.3545)))
   keyLight.position.copyFrom(point(.04,y+.36,z+.32));keyLight.intensity=.20;return
  }
  if(psuView){
   cam.position.copyFrom(point(.158,y+(portrait?.69:.52),z+.337))
   cam.setTarget(point(.167,y+.103,z+(portrait?.49:.415)))
   keyLight.position.copyFrom(point(.125,y+.36,z+.32));keyLight.intensity=.24
   return
  }
  cam.position.copyFrom(detail?(portrait?point(.015,2.015,-.18):point(.08,2.045,-.32)):(portrait?point(0,1.62,-1.94):point(.02,1.60,-1.27)))
  cam.setTarget(detail?point(0,1.26,portrait?.035:-.11):point(0,portrait?1.64:1.5,-.45))
  keyLight.position.copyFrom(detail?point(.12,1.81,-.24):point(-.24,1.77,-.95));keyLight.intensity=detail?.44:.27
 }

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
  serviceUI();displayStatus()
  if(!angle.hidden){
   const installed=!!(state.psu&(1<<side))
   const upgraded=!!(state.board&(1<<side))
   if((side?state.bCount:state.installed)===4){
    const present=!!(state.optics&(1<<side))
    opticTab.hidden=false;opticTab.textContent=present?'Optic · Fitted':'Switch optic'
    if(present){remove.hidden=true;$('sim').textContent='Refund optic before returning switch'}
   }
   boardTab.hidden=false;boardTab.textContent=upgraded?'Mainboard · Fitted':'Mainboard'
   psuTab.hidden=false;psuTab.textContent=installed?'Reserve PSU · Fitted':'Add reserve PSU'
   if((installed||upgraded)&&(side?state.bCount:state.installed)===1){
    remove.hidden=true;$('sim').textContent='Refund optional kits before removing this chassis'
   }
  }
  const route=$('routeText'),note=visitorNote()
  route.textContent=brief(raw).title
  if(note){
   const line=document.createElement('div');line.textContent=note
   line.style.cssText='color:#8de8f7;font-size:12px;margin-bottom:3px'
   route.prepend(line)
  }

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
 panel.onkeydown=e=>{if(e.repeat)e.preventDefault();if(e.key==='Escape'){pending=null;leave()}}
 window.addEventListener('keydown',e=>{if(focus&&e.key==='Escape'){leave();e.preventDefault()}})
 sync();draw()
 if(state.manifold)loadLoop()
 if(state.strip)loadStrip()
 if(state.battery)syncBattery()
 return {get busy(){return focus||!!pending},get walking(){return walk&&!focus},
  get cooling(){return walk&&!!(state.grid&2)},
  surface(p){
   if(!walk||p.x<=56||p.x>=64||p.z<=0||p.z>=8)return false
   return state.list.some(([id],i)=>id==='floor_panel'&&plan[i].x===Math.floor((p.x-56)/4)&&plan[i].z===Math.floor(p.z/4))
  },tick(third){
  face.setFloat('clockSeconds',stage>=4&&!motion.matches&&!low?performance.now()*.001:0)
  for(const k of kits){
   const show=walk&&stage>0&&!(focus&&detail&&k===kit)
   if(k.panel)k.panel.isVisible=show
   if(k.ports)k.ports.isVisible=show
   if(k.optic)k.optic.setEnabled(!(focus&&detail&&k===kit)&&(!!(state.optics&(k===kits[0]?1:2))||opticView&&k===kit))
  }
  if(cable)cable.isVisible=!(focus&&detail)
  for(const k of kits)k.switchNode?.setEnabled(!(focus&&detail&&k===kit));if(focus){advanceWork();tickBattery();inspect();return}
  keyLight.intensity=0
  if(walk){
   actor.setEnabled(third);contact.isVisible=false
   if(near&&count()===41){
    const show=nearby()
    if(show&&!pod()?.cabinet&&!podError)loadPod()
    if(inspectPod.hidden===show)inspectPod.hidden=!show
   }
   if(near!==ready()){near=!near;pending=null;draw()}
  }else{
   actor.setEnabled(false);contact.isVisible=false
   const portrait=scene.getEngine().getAspectRatio(cam)<.75
   if(portrait){cam.position.set(68,15,-15);cam.setTarget(new V(60,3.8,4))}else{cam.position.set(65,11,-7);cam.setTarget(new V(59,1,4))}
  }
 }}
}

