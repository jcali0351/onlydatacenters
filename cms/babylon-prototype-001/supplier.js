import {offer as rushOffer} from '../cast/rush-024.js'
import {createVictorTrade,SAFE_BRIEFINGS} from './victorTrade.mjs'
import {lot,parts,reserve} from './lot.js'
import {key,replay} from './route.js'
const $=id=>document.getElementById(id)
export function supplier(scene,load,current,update,wear){
 const d=document.createElement('dialog'),button=document.createElement('button')
 d.id='supply';button.id='meet';button.hidden=true;button.textContent='Victor · Trade [J]'
 d.innerHTML='<small>CEDAR VALLEY  /  SUPPLIER</small><h2>Victor Wang</h2><small>With Phillip Tong, Mei Ying and Sammy Ying</small><div id="balance"></div><p id="offer" role="status"></p><button id="order"></button><button id="cancelBuy">Cancel</button><hr><small>BRIEFINGS ONLY</small><button id="cold">Cold Manifest</button><button id="safe">Safe Passage</button><button id="leave">Return to street</button>'
 document.body.append(d,button)
 let assets,loading=false,available=false,tx=null,seq=0
 const state=()=>{try{return lot(current())}catch{return null}}
 const catalog=parts.map(([label,price],i)=>({sku:'rack'+i,componentId:'05B-A-'+i,category:'Rack A',label,price,stock:1}))
 const trade=createVictorTrade({catalog,waypoints:[-59,-56].map(x=>({x,y:0,z:-22,id:String(x),dwellMs:2600})),walkSpeedMps:.87,
  getCredits:()=>state()?.funds.componentCredits??0,
  debitCredits:({sku})=>{try{update(reserve(localStorage,current(),Number(sku.slice(-1))));return true}catch{return false}},
  // reserve commits inventory and debit in one validated write
  grantInventory(){},onCampaignEvent:detail=>window.dispatchEvent(new CustomEvent('odc:babylon:supplier',{detail}))
 })
 const shelf=document.createElement('div')
 $('cancelBuy').after(shelf)
 function render(){
  const st=state(),i=st?.installed,paid=st&&((st.supply|(st.stock&6))&(1<<i))
  const locked=!st?'Unlock 05B first.':i===4?'Rack A is complete.':paid?parts[i][0]+' reserved. Install at Rack A for no extra charge.':i===3&&!st.paid?'Collect the second regional cycle at Rack A first.':''
  shelf.replaceChildren()
  if(st&&!tx){
   const prev=current(),credits=st.funds.componentCredits
   let reserve=parts.reduce((sum,part,j)=>sum+(j>=i&&!((st.supply|(st.stock&6))&(1<<j))&&(j<3||st.paid)?part[1]:0),0)
   if(!st.paid){
    const cycle=replay(15),before=cycle.getState().wallets.componentCredits
    const incoming=cycle.collectRevenueTick({tickId:'05B-cycle-2'}).ok?cycle.getState().wallets.componentCredits-before:0
    reserve+=Math.max(0,parts[3][1]-incoming)
   }
   rushOffer(shelf,st.rush,credits,credits-reserve,'Component cr',rush=>{
    if(!d.open||!available||tx||current()!==prev||localStorage.getItem(key)!==prev)throw Error()
    const a=JSON.parse(prev),next=JSON.stringify({v:1,n:15,psu:a.psu,board:a.board,optics:a.optics,annex:a.annex,lot05B:a.lot05B??[],hardware:a.hardware,story:a.story,supply:a.supply,rush,stock:a.stock,rackB:a.rackB,grid:a.grid,backup:a.backup,distribution:a.distribution,upgrade:a.upgrade,dispatch:a.dispatch,fabric:a.fabric})
    lot(next);localStorage.setItem(key,next);update(next);render()
   })
  }
  $('balance').textContent=st?st.funds.componentCredits.toLocaleString('en-US')+' cr · Rack A':'Hall 04A contract required'
  $('offer').textContent=locked||(tx?'Confirm reservation for 05B · ':'Next kit · ')+parts[i][0]+' · '+parts[i][1]+' cr'
  $('order').hidden=!!locked;$('order').textContent=tx?'Confirm purchase':'Review purchase';$('cancelBuy').hidden=!tx
 }
 $('order').onclick=()=>{
  if(current()!==localStorage.getItem(key))return fail()
  if(tx){
   const result=trade.confirmOrder(tx);tx=null
   if(!result.ok)return fail()
  }else{
   const sku='rack'+state().installed
   tx='order'+(++seq)
   if(!trade.stageOrder({txId:tx,sku}).ok)return fail()
  }
  render()
 }
 function fail(){tx=null;trade.cancelOrder();$('offer').textContent='Order unavailable. Reload to refresh.';$('order').hidden=$('cancelBuy').hidden=true}
 $('cancelBuy').onclick=()=>{tx=null;trade.cancelOrder();render()}
 for(const [id,k] of [['cold','cold_manifest'],['safe','safe_passage']])$(id).onclick=()=>{
  trade.cancelOrder();tx=null;trade.openBriefing(k);render();shelf.replaceChildren();$('order').hidden=true;$('offer').textContent=SAFE_BRIEFINGS[k].summary+' Briefing only.'; $('cancelBuy').hidden=false
 }
 button.onclick=()=>{if(!available||document.querySelector('dialog[open]'))return;trade.openPopup();render();d.showModal()}
 $('leave').onclick=()=>d.close()
 d.onclose=()=>{trade.closePopup();tx=null}
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyJ'&&!button.hidden)button.click()})
 let gait=0,previous=-59
 async function init(){
  loading=true
  assets=await Promise.all(['victor','companion-tang-lod1','companion-evening-lod1'].map(async(n,i)=>{
   try{
    const {root,g}=await load(n);root.setEnabled(false)
    const b=root.getHierarchyBoundingVectors(true)
    for(const clip of g.animationGroups)clip.stop()
    if(i===1)wear(g,'companion-tang')
    return {root,g,base:-b.min.y,morph:g.meshes.find(m=>m.morphTargetManager)?.morphTargetManager}
   }catch{return null}
  }))
 }
 scene.onBeforeRenderObservable.add(()=>{
  if(!assets?.[0])return
  const dt=Math.min(.05,scene.getEngine().getDeltaTime()/1000),s=trade.stepStreet(available?0:dt*1000)
  const dx=s.position.x-previous;previous=s.position.x;gait=(gait+Math.abs(dx)/1.04)%1
  for(const [i,a] of assets.entries()){
   if(!a)continue
   const x=previous+(i===0?0:i===1?-1.44:1.44)
   a.root.setEnabled(true);a.root.position.set(x,a.base+.008,-22-(i?.94:0))
   if(!a.parent){
    const parent=scene.getMeshByName('world')
    a.baseYaw=a.root.rotationQuaternion.clone();a.parent=true
   }
   const target=dx?Math.sign(dx)*Math.PI/2:0
   a.yaw=(a.yaw??0)+(target-(a.yaw??0))*Math.min(1,dt*10)
   const rot=a.baseYaw.clone();rot.copyFromFloats(0,Math.sin(a.yaw/2),0,Math.cos(a.yaw/2));a.root.rotationQuaternion.copyFrom(rot.multiply(a.baseYaw))
   if(i){
    const name=dx?'Walk':'Idle'
    if(a.clip!==name){for(const c of a.g.animationGroups)c.stop();a.g.animationGroups.find(c=>c.name===name)?.start(true,dx?.78:1);a.clip=name}
   }else if(a.morph)for(let j=0;j<2;j++){
    const k=(gait+j*.5)%1,t=k*2-1
    a.morph.getTarget(j*2).influence=dx?(k<.5?.26-k*1.04:-.26+.52*t*t*(3-2*t)):0
    a.morph.getTarget(j*2+1).influence=dx&&k>.5?Math.sin(Math.PI*t):0
   }
  }
 })
 return p=>{
  const dist=Math.hypot(p.x-previous,p.z+22)
  if(dist<24&&!loading)init()
  available=!!assets?.[0]&&dist<6
  button.hidden=!available||d.open
  if(d.open&&!available)d.close()
  return assets
 }
}
