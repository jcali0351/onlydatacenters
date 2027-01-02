import * as B from '@babylonjs/core'
import {campus,annexAudit,lot,phases,buildAnnex} from './lot.js'
import {key} from './route.js'

// East apron between 05B and the avenue at x=88. Four 4 m bays.
export function parcel(scene,mat,addBox,label,stop,current,commit,flush){
 const lite=matchMedia('(pointer:coarse),(max-width:700px)').matches
 const sign='06C   /   EAST ANNEX'
 label(sign,71.5,1.94,-1,4.35,.62,0)
 const box=(name,x,y,z,w,h,d,material,collide=false)=>addBox('06C '+name,{x,y,z,w,h,d,mat:mat(material),collide,castShadow:false})
 for(const x of [69.6,73.4])box('marker',x,.84,-1,.09,1.7,.09,'BrushedSteel',true)
 const line=new B.StandardMaterial('06C perimeter',scene)
 line.emissiveColor=B.Color3.FromHexString('#ffbd52')
 for(const x of [73.6,82.4])box('edge',x,.004,4,.052,.008,8.85,'Concrete').material=line
 for(const z of [-.4,8.4])box('edge',78,.004,z,8.85,.008,.052,'Concrete').material=line
 const debris=[]
 for(let i=0;i<9;i++){
  const m=box('offcut',75+i%3*2.65,.082+Math.floor(i/3)*.17,2+i%3*1.6,1.65,.16,.46,i%2?'BrushedSteel':'Concrete')
  m.rotation.y=.12*i
  debris.push(m)
 }
 const assets=new Map(),tiles=[[76,2],[80,2],[76,6],[80,6]]
 const edges=[[76,0,180,'door'],[80,0,180,'window'],[74,2,270,'window'],[74,6,270,'wall'],[82,2,90,'window'],[82,6,90,'wall'],[76,8,0,'wall'],[80,8,0,'wall']]
 const files=[[],[],['foundation'],['foundation'],['foundation'],['foundation'],['column'],['wall','window','door'],['roof','overhead'],[],[],[],['kit2-gpu-fhfl'],['kit2-dimm-ddr5'],['hall-switch'],['hall-ups'],['hall-cdu'],[],['optic-041'],[]]
 let built=0,loading=false,fault=false,near=false
 // Reserved upper layer bit keeps these fixtures off the town and other halls.
 const bayMask=0x10000000
 const tint=B.Color3.FromHexString
 function illuminate(){
  for(const [x,y,z,color,strength] of [[79.23,2.83,4.38,'#ffedd6',22],[80.66,2.87,6.93,'#4bcaff',10]]){
   const lamp=new B.PointLight('06C task',new B.Vector3(x,y,z),scene)
   lamp.includeOnlyWithLayerMask=bayMask
   lamp.renderPriority=2
   lamp.diffuse=tint(color);lamp.specular=lamp.diffuse
   lamp.range=4.7;lamp.radius=.34;lamp.intensity=strength
  }
 }
 let contact
 function ground(i){
  // One cached contact layer per deck. Redraw only as each footprint is installed.
  const n=lite?256:512
  if(!contact){
   const plane=B.MeshBuilder.CreateGround('06C occlusion',{width:3.68,height:3.68},scene)
   plane.position.set(80,.085,6);plane.isPickable=false
   const shade=new B.StandardMaterial('06C contact',scene)
   contact=new B.DynamicTexture('06C footprints',n,scene,true)
   contact.hasAlpha=true;shade.diffuseTexture=contact;shade.useAlphaFromDiffuseTexture=true
   shade.disableLighting=true;shade.emissiveColor=tint('#080f18');plane.material=shade
  }
  const ctx=contact.getContext(),k=n/3.68
  ctx.clearRect(0,0,n,n)
  function print(x,w,d){
   for(const [blur,alpha,dz] of [[.34,.74,.075],[.067,.95,0]]){
    ctx.shadowColor='rgba(0,0,0,'+alpha+')';ctx.shadowBlur=k*blur
    ctx.fillStyle='rgba(0,0,0,.74)';ctx.fillRect(n/2+(x-w/2)*k,n/2-(d/2+dz)*k,w*k,d*k)
   }
  }
  for(const side of [-1,1])print(.274*side,.059,1.19)
  if(i>=15)print(-1.06,.99,1)
  if(i>=16)print(1.06,.99,1)
  contact.update()
 }
 function mount(id,x,z,angle=0){
  const node=new B.TransformNode('06C '+id,scene)
  node.position.set(x,id==='foundation'?-.707:['roof','overhead'].includes(id)?3.744:.048,z)
  node.rotation.y=angle*Math.PI/180
  if(id==='foundation')node.scaling.set(.993,1,.993)
  if(['wall','column','window'].includes(id))node.scaling.y=.76
  for(const root of assets.get(id).instantiateModelsToScene(n=>'06C '+n,false).rootNodes)root.parent=node
  if(id==='door')for(const [side,sign] of [['l',-1],['r',1]]){
   const leaf=node.getDescendants().find(m=>m.name.endsWith('door_leaf_'+side))
   leaf.rotationQuaternion=null;leaf.rotation.y=sign*Math.PI/2
  }
  for(const mesh of node.getChildMeshes()){
   mesh.isPickable=false
   const m=mesh.material
   if(!m)continue
   // These materials belong to this parcel's asset containers only.
   if(m.name==='arch_liner'){m.albedoColor=tint('#394e60').toLinearSpace();m.roughness=.55}
   if(m.name==='arch_deck')m.albedoColor=tint('#637a8d').toLinearSpace()
   mesh.layerMask|=bayMask
  }
 }
 const tray=new B.TransformNode('06C tray',scene)
 const anchor=(source,name)=>source.getDescendants().find(n=>n.name===name).position
 const rack=scene.getMeshByName('kit-rack-eia'),unit=scene.getMeshByName('kit-chassis-4u-eia')
 const pin=anchor(rack,'snap_u25'),top=anchor(rack,'snap_u37')
 const h=.084+pin.y,z=6-pin.z
 const prepared=new Map()
 function install(i){
  const parts=[]
  function part(src,x,y,d,scale=[1,1,-1]){
   const node=src.clone('06C '+src.name,null)
   if(i<14)node.parent=tray
   node.rotationQuaternion=null;node.rotation.set(0,0,0)
   node.scaling.set(...scale);node.position.set(x,y,d);node.setEnabled(true)
   for(const m of node.getChildMeshes()){m.isVisible=!m.name.includes('part_cover');m.isPickable=false;m.layerMask|=bayMask}
   node.setEnabled(false);parts.push(node)
   return node
  }
  if(i===11)part(unit,80,h,z)
  if(i===12)for(let k=1;k<=8;k++){
   const t=anchor(unit,'snap_gpu'+k)
   part(assets.get('kit2-gpu-fhfl'),80+t.x,h+t.y,z-t.z)
  }
  if(i===13)for(let k=0;k<16;k++)
   part(assets.get('kit2-dimm-ddr5'),80+(k-7.5)*.0075,h+.016,z+.3545).rotation.y=Math.PI/2
  if(i===14)part(assets.get('hall-switch'),80,.084+top.y+.022,6-top.z+.106,[.232,.185,-.21])
  if(i===15||i===16){
   const kit=utilities[i-15]
   part(assets.get(kit.id),kit.x,.23+kit.bottom,6,[.49,.49,-.49])
  }
  if(i===18)part(assets.get('optic-041'),80.126,.084+top.y+.023,6-top.z-.023,[.018,.018,-.018]).rotation.y=-Math.PI/2
  prepared.set(i,parts)
 }
 const utilities=[
  {id:'hall-ups',x:78.94,bottom:.454*.49,height:.45,title:'FEED  /  UPS'},
  {id:'hall-cdu',x:81.06,bottom:.646*.49,height:.64,title:'COOLING'}
 ]
 function summary(i){
  const a=annexAudit(i)
  return 'Sim load · Power '+a.power+'/'+a.supply+' · Cooling '+a.heat+'/'+a.cooling+
   (a.ready?' · Spare '+(a.supply-a.power)+' power / '+(a.cooling-a.heat)+' cooling':'')
 }
 function apply(i){
  if(i===19)return // Service completion changes status only.
  if(i===8)illuminate()
  if(i===10||i===15||i===16)ground(i)
  if(i===17){
   const led=new B.StandardMaterial('06C online',scene)
   led.emissiveColor=B.Color3.FromHexString('#4ee4a6')
   for(const x of [78.94,81.06])box('status',x,.17,5.498,.45,.018,.008,'Concrete').material=led
   label('ONLINE',80,2.046,5.395,.34,.075,0)
   return
  }
  if(i===15||i===16){
   const {x,height,title}=utilities[i-15]
   box('service base',x,.157,6,.99,.146,1,'BrushedSteel')
   addBox('06C '+title,{x,y:.157+height/2,z:6,w:.99,h:.146+height,d:1,visible:false,castShadow:false})
   label(title,x,.32+height,6.04,.94,.17,0)
  }
  if(i>=11){
   if(!prepared.has(i))install(i)
   for(const part of prepared.get(i))part.setEnabled(true)
   return
  }
  if(i===0)line.emissiveColor=B.Color3.FromHexString('#4ceeff')
  if(i===1)debris.forEach(m=>m.dispose())
  if(i>=2&&i<6){
   const [x,z]=tiles[i-2]
   mount('foundation',x,z)
   addBox('06C pad',{x,y:-.011,z,w:4,h:.118,d:4,visible:false,castShadow:false})
  }
  if(i===6){
   for(const x of [74,78,82])for(const z of [0,4,8])if(x!==78||z!==4){
    mount('column',x,z)
    addBox('06C post',{x,y:1.86,z,w:.22,h:3.72,d:.22,visible:false,castShadow:false})
   }
   for(const [x,z,a] of edges)box('lintel',x,3.57,z,a%180?.23:4,.24,a%180?4:.23,'BrushedSteel')
  }
  if(i===7){
   for(const [x,z,a,id] of edges){
    mount(id,x,z,a)
    const solid=(x,z,w,d)=>addBox('06C facade',{x,y:1.78,z,w,h:3.56,d,visible:false,castShadow:false})
    if(id==='door')for(const sign of [-1,1])solid(x+sign*1.54,z,1.12,.2)
    else solid(x,z,a%180?.2:4,a%180?4:.2)
   }
   label('06C    /    EAST ANNEX',76,3.51,-.31,3.1,.34,0)
  }
  if(i===9){
   // Flush service deck with a continuous walking surface and recessed seams.
   box('deck',80,.062,6,3.68,.028,3.68,'BrushedSteel',true)
   const marked=new B.StandardMaterial('06C inlay',scene)
   marked.disableLighting=true;marked.emissiveColor=tint('#58b3c7')
   const tile=new B.PBRMaterial('06C raised steel tile',scene)
   const finish=mat('DcFloor')
   tile.albedoTexture=finish.albedoTexture;tile.bumpTexture=finish.bumpTexture
   tile.albedoColor=tint('#abc1d7');tile.roughness=.35;tile.metallic=.15
   for(let u=-1.5;u<=1.5;u++)for(let v=-1.5;v<=1.5;v++)
   {
    const plate=box('panel',80+u*.92,.08,6+v*.92,.909,.008,.909,'DcFloor')
    plate.material=tile;plate.layerMask|=bayMask
   }
   for(const side of [-1,1]){
    box('guide',80+side*.39,.086,6,.014,.004,1.4,'Concrete').material=marked
    box('stop',80,.086,6+side*.7,.795,.004,.014,'Concrete').material=marked
   }
   label('06C    /    BAY 01',80,2.48,7.82,2.22,.35,0)
  }
  if(i===10){
   // The town's display hardware is separate from its bare rack root.
   const frame=scene.getMeshByName('kit-rack-eia').clone('06C frame',null)
   frame.position.set(80,.084,6)
   frame.setEnabled(true)
   const enamel=new B.PBRMaterial('06C graphite',scene)
   enamel.albedoColor=tint('#829eb6');enamel.metallic=.42;enamel.roughness=.33
   for(const m of frame.getChildMeshes()){
    m.layerMask|=bayMask
    if(m.material?.name==='kit_matte')m.material=enamel
   }
   addBox('06C cabinet',{x:80,y:1.084,z:6,w:.6,h:2,d:1.2,visible:false,castShadow:false})
  }
  if(i===8)for(const [x,z] of tiles){mount('roof',x,z);mount('overhead',x,z)}
 }
 let occupied=false,inBay=false
 const unsafe=to=>built<9&&occupied||built<11&&to>10&&inBay
 async function fetchKit(ids){
  await Promise.all([...new Set(ids)].filter(id=>!assets.has(id)).map(async id=>{
   if(id==='optic-041'||id.startsWith('hall-')||id.startsWith('kit2-')){
    const data=await B.SceneLoader.ImportMeshAsync('',id==='optic-041'?'./':'../cast/',id+'.glb',scene)
    const root=data.meshes[0];root.setEnabled(false);root.name=id
    if(!root.getChildMeshes().some(m=>m.getTotalVertices()))throw Error('Missing part')
    assets.set(id,root);return
   }
   const suffix=lite&&id!=='foundation'?'-lod1':''
   const data=await B.SceneLoader.LoadAssetContainerAsync('./','arch6-'+id+suffix+'.glb',scene)
   if(!data.meshes.some(m=>m.getTotalVertices()))throw Error('Missing module')
   assets.set(id,data)
  }))
 }
 async function prepare(to){
  if(loading||fault||unsafe(to))return
  loading=true
  try{
   await fetchKit(files.slice(0,to).flat())
   if(unsafe(to))return
   while(built<to){apply(built);built++}
   await fetchKit(files[to]||[])
   if((to>=11&&to<17||to===18)&&!prepared.has(to))install(to)
  }catch(e){console.warn('06C unavailable',String(e));fault=true}
  finally{loading=false;update()}
 }
 const prompt=document.createElement('button'),panel=document.createElement('dialog')
 prompt.id='parcel06';prompt.hidden=true
 prompt.style.cssText='position:fixed;bottom:19%;left:50%;transform:translateX(-50%);color:#031923;background:#86ebff;white-space:nowrap'
 panel.id='confirm06';panel.style.cssText='position:fixed;inset:auto auto 9vh 50%;transform:translateX(-50%);margin:0;background:#041b29f5;color:white;border:1px solid #5de4ff;border-radius:14px;width:min(410px,92vw);padding:18px'
 panel.innerHTML='<small>06C / EAST ANNEX</small><h2></h2><p></p><button>Cancel</button> <button id="place06">Confirm</button>'
 document.body.append(prompt,panel)
 let cached,st,expected,service
 function capacityText(){
  return 'Simulated · GPUs / spare power / spare cooling\n'+service.sites.map(s=>s.id+'   '+s.free.join(' / ')+' free   ·   '+s.need.join(' / ')+' needed').join('\n')
 }
 panel.querySelector('p').style.whiteSpace='pre-line'
 function update(){
  const raw=current()
  if(cached!==raw){cached=raw;try{st=lot(raw);service=campus(st)}catch{st=null;service=null}}
  const i=st?.annex||0
  inspect.hidden=!near||built<12||panel.open||sheet.open
  prompt.hidden=sheet.open||!near||i===phases.length||panel.open
  prompt.disabled=i===18&&!service.available||i===19&&!service.ready||fault||loading||built!==i||i===10&&inBay||i===17&&!annexAudit(i).ready||!i&&!st?.linked
  const text=i>=18&&!service.available?'Reconnect racks in 05B':i===19&&!service.ready?'Check 05B capacity':i===19?'Cedar Atlas · 300 pts':i===10&&inBay?'Step off the rack outline':fault?'06C · Reload to retry':loading?'06C · Loading kit…':!i&&!st?.linked?'06C · Link both 05B racks first':phases[i]?'06C · '+phases[i][0]+' · $'+phases[i][1]:''
  if(prompt.textContent!==text)prompt.textContent=text
 }
 const inspect=document.createElement('button')
 inspect.id='inspect06';inspect.hidden=true;inspect.textContent='Inspect tray'
 inspect.style.cssText=prompt.style.cssText+';bottom:28%'
 const sheet=document.createElement('dialog')
 sheet.style.cssText=panel.style.cssText+';bottom:2vh;padding:10px;text-align:center'
 sheet.innerHTML='<small>06C / BAY 01 · OFFLINE</small><div></div><button>Close tray</button>'
 document.body.append(inspect,sheet)
 const port=document.createElement('button')
 port.id='port06'
 sheet.append(port)
 let cameraHook,restoreActor,endpoint=false
 function togglePort(on){
  endpoint=on
  tray.position.z=on?0:-.97
  port.textContent=on?'Tray':'Campus optic'
  port.hidden=built<19
  sheet.querySelector('small').textContent=on?'05B ↔ 06C · '+(service.linked?'LINKED':'DISCONNECTED'):'06C / BAY 01 · '+(annexAudit(built).online?'ONLINE':'OFFLINE')
  sheet.querySelector('div').style.whiteSpace='pre-line'
  sheet.querySelector('div').textContent=on?capacityText()+'\nCedar Atlas · '+service.points+' campus points':phases.slice(11,Math.min(15,built)).map(p=>p[0]).join(' · ')+(built>=15?' · '+summary(built):'')
 }
 port.onclick=()=>togglePort(!endpoint)
 inspect.onclick=()=>{
  if(inspect.hidden||document.querySelector('dialog[open]'))return
  stop()
  togglePort(false)
  sheet.showModal()
  const actor=scene.getTransformNodeByName('Engineer')
  restoreActor=actor?.isEnabled()?actor:null
  restoreActor?.setEnabled(false)
  cameraHook=scene.onBeforeRenderObservable.add(()=>{
   const cam=scene.activeCamera
   if(endpoint){
    cam.position.set(80.10,1.815,lite?5.13:5.27)
    cam.setTarget(new B.Vector3(80.118,1.758,5.48))
    return
   }
   cam.position.set(80,h+(lite?1.08:.78),z-.78)
   cam.setTarget(new B.Vector3(80,h+.07,z-.49))
  })
  update()
 }
 sheet.querySelector('button').onclick=()=>sheet.close()
 sheet.onclose=()=>{
  scene.onBeforeRenderObservable.remove(cameraHook)
  restoreActor?.setEnabled(true);restoreActor=null
  tray.position.z=0;update()
 }
 const confirm=panel.lastElementChild
 prompt.onclick=()=>{
  if(!near||built!==st?.annex||prompt.disabled||document.querySelector('dialog[open]'))return
  stop();flush();update()
  if(!st||current()!==localStorage.getItem(key)){fault=true;update();return}
  expected=current()
  const [name,price]=phases[st.annex]
  panel.querySelector('h2').textContent=name
  panel.querySelector('p').textContent='Site cash $'+st.funds.siteCash+' → $'+(st.funds.siteCash-price)+' · No refunds. '+(built<9?'Shell step '+(built+1)+' of 9 · Land and shell $11,100. Floor + frame $630. Hardware $9,350 extra.':'Bay 01 · '+(built===9?'Floor first, then $500 for the frame.':built===10?'Empty frame. Hardware sold separately.':'Step '+(built-10)+' of 4 · Offline until utilities and commissioning.'))
  if(built>=15)panel.querySelector('p').textContent=summary(built)+' · '+(built===17?'Checks passed. Bring this rack online. No payout.':'Site cash $'+st.funds.siteCash+' → $'+(st.funds.siteCash-price)+' · No refunds. '+(built===15?'Site feed supplies power. UPS is backup only.':'Dedicated cooling for this rack.'))
  if(built>=18)panel.querySelector('p').textContent=capacityText()+'\n'+(built===18?'06C switch → 05B cluster · No added capacity.\nSite cash $'+st.funds.siteCash+' → $'+(st.funds.siteCash-price)+' · No refund.':'Linked · Deliver split render once for 300 campus points. No cash charge.')
  confirm.disabled=st.funds.siteCash<price
  confirm.textContent=confirm.disabled?'Insufficient site cash':built===17?'Bring online':built===19?'Deliver render':'Confirm $'+price
  panel.showModal();update()
 }
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclose=()=>{stop();update()}
 confirm.onclick=()=>{
  if(!panel.open||!near||loading||fault||confirm.disabled||unsafe(built+1))return
  confirm.disabled=true
  try{
   const next=buildAnnex(localStorage,expected,built)
   commit(next);panel.close();prepare(built+1)
  }catch{panel.querySelector('p').textContent='Site record changed. Reload before continuing.'}
 }
 return p=>{
  const d=Math.hypot(p.x-78,p.z-4)
  occupied=p.x>73.15&&p.x<82.85&&p.z>-.95&&p.z<8.85
  inBay=Math.abs(p.x-80)<.95&&Math.abs(p.z-6)<1.22
  near=built>=11?Math.abs(p.x-80)<1.85&&p.z>1.65&&p.z<5.2:built>=9?p.x>74.55&&p.x<81.45&&p.z>.85&&p.z<7.35&&Math.hypot(p.x-80,p.z-6)<5.8
   :p.x>69&&p.x<83&&p.z< -1.2&&p.z> -8.5
  update()
  if(d<48&&built<(st?.annex||0))prepare(st.annex)
  if(d<13){
   document.getElementById('title').textContent='06C · East Annex'
   document.getElementById('hint').textContent=fault?'Kit unavailable · Reload':built<9&&occupied&&built<st?.annex?'Step outside to restore the shell':loading?'Loading construction kit…':built>=19?'Online · '+(service?.linked?'Campus linked':'Campus disconnected')+(built===20?' · Atlas 300 pts':' · Atlas pending'):built>=15?(built===18?'Online':built===17?'Offline · Ready':built===16?'Offline · Needs cooling':'Offline · Needs feed')+' · '+(near?summary(built):'Approach Bay 01'):built>=11?'Bay 01 · '+(built-11)+'/4 · Offline'+(near?'':' · Stand in front'):built===10?'Floor fitted · Approach Bay 01':built===9?'Shell complete · Enter for Bay 01':built+'/9 · Approach from the street to build'
  }
 }
}
