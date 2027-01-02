import * as B from '@babylonjs/core'
import {lot,phases,buildAnnex} from './lot.js'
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
 const files=[[],[],['foundation'],['foundation'],['foundation'],['foundation'],['column'],['wall','window','door'],['roof','overhead']]
 let built=0,loading=false,fault=false,near=false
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
  for(const mesh of node.getChildMeshes())mesh.isPickable=false
 }
 function apply(i){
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
  if(i===8)for(const [x,z] of tiles){mount('roof',x,z);mount('overhead',x,z)}
 }
 let occupied=false
 async function fetchKit(ids){
  await Promise.all([...new Set(ids)].filter(id=>!assets.has(id)).map(async id=>{
   const suffix=lite&&id!=='foundation'?'-lod1':''
   const data=await B.SceneLoader.LoadAssetContainerAsync('./','arch6-'+id+suffix+'.glb',scene)
   if(!data.meshes.some(m=>m.getTotalVertices()))throw Error('Missing module')
   assets.set(id,data)
  }))
 }
 async function prepare(to){
  if(loading||fault||occupied)return
  loading=true
  try{
   await fetchKit(files.slice(0,to).flat())
   if(occupied)return
   while(built<to){apply(built);built++}
   await fetchKit(files[to]||[])
  }catch{fault=true}
  finally{loading=false;update()}
 }
 const prompt=document.createElement('button'),panel=document.createElement('dialog')
 prompt.id='parcel06';prompt.hidden=true
 prompt.style.cssText='position:fixed;bottom:19%;left:50%;transform:translateX(-50%);color:#031923;background:#86ebff;white-space:nowrap'
 panel.id='confirm06';panel.style.cssText='position:fixed;inset:auto auto 9vh 50%;transform:translateX(-50%);margin:0;background:#041b29f5;color:white;border:1px solid #5de4ff;border-radius:14px;width:min(410px,92vw);padding:18px'
 panel.innerHTML='<small>06C / EAST ANNEX</small><h2></h2><p></p><button>Cancel</button> <button id="place06">Confirm</button>'
 document.body.append(prompt,panel)
 let cached,st,expected
 function update(){
  const raw=current()
  if(cached!==raw){cached=raw;try{st=lot(raw)}catch{st=null}}
  const i=st?.annex||0
  prompt.hidden=!near||i===phases.length||panel.open
  prompt.disabled=fault||loading||!i&&!st?.linked
  const text=fault?'06C · Reload to retry':loading?'06C · Loading kit…':!i&&!st?.linked?'06C · Link both 05B racks first':phases[i]?'06C · '+phases[i][0]+' · $'+phases[i][1]:''
  if(prompt.textContent!==text)prompt.textContent=text
 }
 const confirm=panel.lastElementChild
 prompt.onclick=()=>{
  if(!near||built!==st?.annex||prompt.disabled||document.querySelector('dialog[open]'))return
  stop();flush();update()
  if(!st||current()!==localStorage.getItem(key)){fault=true;update();return}
  expected=current()
  const [name,price]=phases[st.annex]
  panel.querySelector('h2').textContent=name
  panel.querySelector('p').textContent='Site cash $'+st.funds.siteCash+' → $'+(st.funds.siteCash-price)+' · Step '+(st.annex+1)+' of 9 · No refunds. Land and shell total $11,100. Equipment excluded.'
  confirm.disabled=st.funds.siteCash<price
  confirm.textContent=confirm.disabled?'Insufficient site cash':'Confirm $'+price
  panel.showModal();update()
 }
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclose=()=>{stop();update()}
 confirm.onclick=()=>{
  if(!panel.open||!near||loading||fault||confirm.disabled)return
  confirm.disabled=true
  try{
   const next=buildAnnex(localStorage,expected,built)
   commit(next);panel.close();prepare(built+1)
  }catch{panel.querySelector('p').textContent='Site record changed. Reload before continuing.'}
 }
 return p=>{
  const d=Math.hypot(p.x-78,p.z-4)
  occupied=p.x>73.15&&p.x<82.85&&p.z>-.95&&p.z<8.85
  near=p.x>69&&p.x<83&&p.z< -1.2&&p.z> -8.5
  update()
  if(d<48&&built<(st?.annex||0))prepare(st.annex)
  if(d<13){
   document.getElementById('title').textContent='06C · East Annex'
   document.getElementById('hint').textContent=fault?'Kit unavailable · Reload':occupied&&built<st?.annex?'Step outside to restore the shell':loading?'Loading construction kit…':built===9?'Shell complete · Open entrance':built+'/9 · Approach from the street to build'
  }
 }
}
