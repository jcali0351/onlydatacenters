import {readRush,price} from '../cast/rush-024.js'
import {createParcelBlueprint,createHallPieceController,STAGES,DEFAULT_PIECE_CATALOG as catalog} from './hallPieces.mjs'
import {replay,key} from './route.js'
export const bp=createParcelBlueprint({parcelId:'05B',cols:2,rows:2,cellSizeMeters:4,originWorld:{x:56,y:0,z:0}})
export const plan=[...bp.slots].sort((a,b)=>STAGES.indexOf(a.stage)-STAGES.indexOf(b.stage))
export function choices(i){
 const s=plan[i]
 if(s.stage!=='ENVELOPE')return s.allowedPieces
 if(s.edge==='N'&&!s.x)return ['door_module']
 return s.edge==='N'||s.edge==='E'?['window_panel','wall_panel']:['wall_panel','window_panel']
}
export function rotations(s,id){
 return !catalog[id].rotatable?[s.defaultRotation]:s.edge?[s.defaultRotation,(s.defaultRotation+180)%360]:[0,90,180,270]
}
export function assemble(list){
 if(!Array.isArray(list)||list.length>plan.length)throw Error('Bad lot')
 const funds=replay(15).getState().wallets
 const c=createHallPieceController({blueprint:bp,walletAdapter:{canAfford:v=>funds.siteCash>=v,debit:({amount})=>{if(funds.siteCash<amount)return {ok:false};funds.siteCash-=amount;return {ok:true}},credit:()=>({ok:false})}})
 for(const [i,v] of list.entries()){
  const s=plan[i]
  if(!Array.isArray(v)||v.length!==2||!choices(i).includes(v[0])||!rotations(s,v[0]).includes(v[1]))throw Error('Invalid slot')
  const r=c.beginPreview({slotId:s.slotId,pieceId:v[0],rotation:v[1]})
  if(!r.valid)throw Error(r.code+' '+s.slotId)
  const a=c.confirmPreview();if(!a.ok)throw Error(a.code)
 }
 return funds
}
export function lot(raw){
 const a=JSON.parse(raw)
 if((a.story!==undefined&&![1,2,3].includes(a.story))||a.n!==15||a.v!==1||raw!==JSON.stringify({v:1,n:15,psu:a.psu,board:a.board,optics:a.optics,annex:a.annex,lot05B:a.lot05B,hardware:a.hardware,story:a.story,supply:a.supply,rush:a.rush,stock:a.stock,rackB:a.rackB,grid:a.grid,backup:a.backup,distribution:a.distribution,upgrade:a.upgrade,dispatch:a.dispatch,fabric:a.fabric}))throw Error('Locked')
 const list=a.lot05B===undefined?[]:a.lot05B
 const funds=assemble(list)
 const hw=a.hardware===undefined?[0,false]:a.hardware
 if(!Array.isArray(hw)||hw.length!==2||!Number.isInteger(hw[0])||hw[0]<0||hw[0]>4||typeof hw[1]!=='boolean'||hw[0]&&list.length!==41)throw Error('Invalid fit')
 const [installed,paid]=hw
 if(paid){
  const c=replay(15),prev=c.getState().wallets
  if(!c.collectRevenueTick({tickId:'05B-cycle-2'}).ok)throw Error('Contract unavailable')
  for(const k of ['siteCash','componentCredits'])funds[k]+=c.getState().wallets[k]-prev[k]
 }
 const supply=a.supply??0
 if(a.supply!==undefined&&(!Number.isInteger(supply)||supply<1||supply>15||((supply&8)&&!paid)))throw Error('Bad supply')
 for(let i=0;i<4;i++)if(i<installed||(supply&(1<<i)))funds.componentCredits-=parts[i][1]
 if(a.story===3&&!paid)throw Error('Invalid settlement')
 if(a.story>=2)funds.componentCredits+=900
 if(a.story===3)funds.componentCredits+=1750
 const rush=readRush(a.rush)
 funds.componentCredits-=price*rush.count
 if(funds.componentCredits<0)throw Error('Insufficient credits')
 const b=a.rackB
 if(b!==undefined&&(!Array.isArray(b)||b.length!==3||b[0]!==1||!Number.isInteger(b[1])||b[1]<1||b[1]>4||typeof b[2]!=='boolean'||b[2]&&b[1]!==4||list.length!==41))throw Error('Invalid Rack B')
 const bCount=b?.[1]??0
 // v1 optional flags: feed, cooling, historical B settlement. Live state is derived.
 const grid=a.grid===undefined?0:a.grid
 if(a.grid!==undefined&&(![1,3,4,5,7].includes(grid)||((grid&3)&&list.length!==41)||((grid&4)&&!paid)))throw Error('Invalid services')
 if(grid&4)funds.siteCash+=commissionBonus
 const audit=capacity(installed,bCount,grid)
 const online=Boolean((grid&4)&&audit.ready&&b?.[2])
 funds.siteCash=remainingCash(funds.siteCash,bCount)
 if(a.fabric!==undefined&&(a.fabric!==1||!online))throw Error('Incompatible fabric')
 const linked=a.fabric===1
 const clusterGPUs=linked?[installed,bCount].reduce((sum,count)=>sum+(count>=2?8:0),0):0
 if(a.dispatch!==undefined&&(a.dispatch!==1||!(grid&4)))throw Error('Invalid handover')
 // Optional flags: installed manifold and historical Storm completion.
 const upgrade=a.upgrade===undefined?0:a.upgrade
 if(a.upgrade!==undefined&&(![1,2,3].includes(upgrade)||!(grid&4)||((upgrade&1)&&(list.length!==41||grid!==7))))throw Error('Invalid manifold')
 const manifold=!!(upgrade&1),stormDone=!!(upgrade&2),cityDone=a.dispatch===1
 if(manifold){
  funds.siteCash=afterManifold(funds.siteCash)
  audit.cooling+=2 // game-only redistribution using the commissioned pod
 }
 // The 90-unit feed is unchanged. A commissioned secondary route
 // unlocks a four-unit site reserve only while both racks pass validation.
 const bits=a.distribution===undefined?0:a.distribution
 if(a.distribution!==undefined&&(![1,2,3].includes(bits)||!(grid&4)||((bits&1)&&(list.length!==41||grid!==7))))throw Error('Invalid distribution')
 const strip=!!(bits&1),auroraDone=!!(bits&2)
 if(strip)funds.siteCash=afterStrip(funds.siteCash)
 const reservePower=strip&&online?4:0
 const workloadScore=(cityDone?100:0)+(stormDone?150:0)+(auroraDone?200:0)
 // Only pending kits. On installation the ordinary fitted-prefix debit replaces the hold.
 const stock=a.stock??0
 if(a.stock!==undefined&&(!Number.isInteger(stock)||stock<1||stock>30||stock%2||list.length!==41))throw Error('Invalid stock')
 for(const side of [0,1])for(const i of [1,2]){
  if(!(stock & kitBit(side,i)))continue
  if((side?bCount:installed)>i||(!side&&(supply&(1<<i))))throw Error('Duplicate kit')
  if(side)funds.siteCash-=sitePrices[i]
  else funds.componentCredits-=parts[i][1]
 }
 if(funds.siteCash<0||funds.componentCredits<0)throw Error('Insufficient balance')
 const backup=a.backup===undefined?0:a.backup
 if(a.backup!==undefined&&(![1,2,3].includes(backup)||!(grid&4)||((backup&1)&&(list.length!==41||grid!==7))))throw Error('Invalid battery')
 const battery=!!(backup&1),resilience=backup&2?125:0
 if(battery)funds.siteCash=afterBattery(funds.siteCash)
 // Optional fitted inventory, one bit per chassis. Unset keeps the old encoding.
 const optics=a.optics===undefined?0:a.optics
 if(a.optics!==undefined&&(![1,2,3].includes(optics)||(optics&1&&installed!==4)||(optics&2&&bCount!==4)))throw Error('Missing switch')
 funds.siteCash-=opticPrice*(optics===3?2:optics?1:0)
 const board=a.board===undefined?0:a.board
 if(a.board!==undefined&&(![1,2,3].includes(board)||(board&1&&!installed)||(board&2&&!bCount)))throw Error('Invalid board fit')
 funds.siteCash-=boardPrice*(board===3?2:board?1:0)
 const psu=a.psu===undefined?0:a.psu
 if(a.psu!==undefined&&(![1,2,3].includes(psu)||(psu&1&&!installed)||(psu&2&&!bCount)))throw Error('Invalid PSU fit')
 funds.siteCash-=psuPrice*(psu===3?2:psu?1:0)
 if(funds.siteCash<0)throw Error('Insufficient site cash')
 const annex=a.annex===undefined?0:a.annex
 if(a.annex!==undefined&&(!(grid&4)||!Number.isInteger(annex)||annex<1||annex>phases.length))throw Error('Invalid parcel')
 for(const [,cost] of phases.slice(0,annex))funds.siteCash-=cost
 if(funds.siteCash<0)throw Error('Insufficient parcel funds')
 return {annex,optics,board,psu,battery,resilience,strip,auroraDone,reservePower,stock,manifold,stormDone,cityDone,workloadScore,linked,clusterGPUs,grid,audit,online,list,funds,installed,paid,supply,rush:a.rush,bCount,checked:b?.[2]??false}
}
export function write(storage,raw,item){
 const {list,installed,paid,bCount,manifold,strip,stock,battery}=lot(raw);if(installed||bCount||manifold||strip||stock||battery)throw Error('Remove hardware first')
 if(item===null){if(!list.length)throw Error('Nothing to undo');list.pop()}else list.push(item)
 const next=JSON.stringify({v:1,n:15,psu:JSON.parse(raw).psu,board:JSON.parse(raw).board,optics:JSON.parse(raw).optics,annex:JSON.parse(raw).annex,lot05B:list,hardware:paid?[0,true]:undefined,story:JSON.parse(raw).story,supply:JSON.parse(raw).supply,rush:JSON.parse(raw).rush,rackB:JSON.parse(raw).rackB,grid:(JSON.parse(raw).grid&4)||undefined,backup:JSON.parse(raw).backup,distribution:JSON.parse(raw).distribution,upgrade:JSON.parse(raw).upgrade,dispatch:JSON.parse(raw).dispatch})
 const state=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next);return {...state,raw:next}
}
export {catalog}

import {FICTIONAL_COMPONENT_CATALOG as prices} from './src/gameplay/babylonStagesMachine.js'
export const parts=[
 ['4U chassis',4200],
 ['GPU sled · 8 cards',prices['SKU-GPU-TENSOR-X8'].componentCreditCost],
 ['DDR5 · 16 modules',prices['SKU-DIMM-DDR5-KIT'].componentCreditCost],
 ['1U fabric switch',prices['SKU-SWITCH-FABRIC-400G'].componentCreditCost]
]
export function fit(storage,raw,action){
 const {list,installed,paid}=lot(raw)
 if(list.length!==41||storage.getItem(key)!==raw)throw Error('Stale or incomplete')
 let n=installed,p=paid
 if(action==='cycle'&&!paid&&n===3)p=true
 else if(action==='undo'&&n>0)n--
 else if(action===n&&n<4&&(n!==3||paid))n++
 else throw Error('Invalid action')
 const story=JSON.parse(raw).story
 const next=JSON.stringify({v:1,n:15,psu:JSON.parse(raw).psu,board:JSON.parse(raw).board,optics:JSON.parse(raw).optics,annex:JSON.parse(raw).annex,lot05B:list,hardware:[n,p],story:story===2&&n===4?3:story,supply:JSON.parse(raw).supply,rush:JSON.parse(raw).rush,stock:consume(raw,0,action),rackB:JSON.parse(raw).rackB,grid:JSON.parse(raw).grid,backup:JSON.parse(raw).backup,distribution:JSON.parse(raw).distribution,upgrade:JSON.parse(raw).upgrade,dispatch:JSON.parse(raw).dispatch})
 const state=lot(next)
 storage.setItem(key,next);return {...state,raw:next}
}

export function reserve(storage,raw,i){
 const {installed,supply,paid}=lot(raw)
 if(i!==installed||i>=4||(supply&(1<<i))||(i===3&&!paid))throw Error('Unavailable')
 const {rush,stock,rackB,grid,backup,distribution,upgrade,dispatch,fabric,...base}=JSON.parse(raw);const next=JSON.stringify({...base,supply:supply|(1<<i),rush,stock,rackB,grid,backup,distribution,upgrade,dispatch,fabric})
 lot(next)
 if(storage.getItem(key)!==raw)throw Error('Refresh')
 storage.setItem(key,next)
 return next
}

// Fixed v1 site-cash quotes. Independent from supplier reservations and contract credits.
// Replay the installed prefix, never add refunds or bonuses to a stored balance.
export const sitePrices=Object.freeze([4200,3400,650,1100])
export function remainingCash(cash,count){
 if(!Number.isSafeInteger(cash)||!Number.isInteger(count)||count<0||count>4)throw Error('Bad quote')
 const left=cash-sitePrices.slice(0,count).reduce((sum,cost)=>sum+cost,0)
 if(left<0)throw Error('Insufficient site cash')
 return left
}
export function fitB(storage,raw,action){
 const {list,bCount,checked}=lot(raw)
 if(list.length!==41||storage.getItem(key)!==raw)throw Error('Stale or incomplete')
 let n=bCount,verified=false
 if(action==='undo'&&n)n--
 else if(action===n&&n<4)n++
 else if(action==='validate'&&n===4&&!checked)verified=true
 else throw Error('Invalid Rack B operation')
 const {stock,rackB,grid,backup,distribution,upgrade,dispatch,fabric,...data}=JSON.parse(raw);const next=JSON.stringify({...data,stock:consume(raw,1,action),rackB:n?[1,n,verified]:undefined,grid,backup,distribution,upgrade,dispatch})
 const state=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...state,raw:next}
}

// Sim units only. The utility pod includes both services in its build cost.
export const commissionBonus=2500
export function capacity(a,b,grid){
 const feed=prices['SKU-PDU-FEED-90U'],air=prices['SKU-COOL-AIR-75U']
 const line=['RACK-STD-42U','GPU-TENSOR-X8','DIMM-DDR5-KIT','SWITCH-FABRIC-400G'].map(k=>prices['SKU-'+k])
 const loads=[...line.slice(0,a),...line.slice(0,b)]
 if(grid&1)loads.push(feed)
 if(grid&2)loads.push(air)
 const power=loads.reduce((n,m)=>n+m.simPowerDrawUnits,0)
 const heat=loads.reduce((n,m)=>n+m.simHeatLoadUnits,0)
 const supply=grid&1?feed.simPowerCapacityUnits:0,cooling=grid&2?air.simCoolingCapacityUnits:0
 return {power,heat,supply,cooling,ready:a===4&&b===4&&power<=supply&&heat<=cooling}
}
export function activate(storage,raw,action){
 const {list,installed,checked,grid,audit}=lot(raw)
 if(!checked||installed!==4||!list.some(([id])=>id==='utility_pod')||storage.getItem(key)!==raw)throw Error('Not ready')
 const step=!(grid&1)?'feed':!(grid&2)?'cool':audit.ready&&!(grid&4)?'commission':null
 if(!step||step!==action)throw Error('Unavailable')
 const next=JSON.stringify({...JSON.parse(raw),grid:grid|({feed:1,cool:2,commission:4})[step]})
 const state=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...state,raw:next}
}

// A and B undo rebuild the canonical record without fabric. Restoring hardware
// never reconnects the switches without another explicit player action.
export function linkRacks(storage,raw,connect){
 const {online,linked}=lot(raw)
 if(!online||typeof connect!=='boolean'||linked===connect||storage.getItem(key)!==raw)throw Error('Link unavailable')
 const next=JSON.stringify({...JSON.parse(raw),fabric:connect?1:undefined})
 const state=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...state,raw:next}
}

// Optional, one-shot simulation. Tickets use spare game units above the
// installed baseline. Storm also requires the manifold.
export function workloads(state){
 const {power,heat,supply,cooling}=state.audit
 const free=[state.clusterGPUs,Math.max(0,supply+state.reservePower-power),Math.max(0,cooling-heat)]
 const online=state.online&&state.linked
 const tickets=[['City render',16,6,2],['Storm model',16,8,5],['Aurora',16,12,5]].map(([name,...need],i)=>{
  const fits=online&&need.every((x,j)=>x<=free[j])
  const done=i===0?state.cityDone:i===1?state.stormDone:state.auroraDone
  return {name,need,done,eligible:(i!==2||state.strip)&&(i===0||state.manifold)&&fits&&!done}
 })
 return {free,tickets}
}
export function handover(storage,raw,id){
 const state=lot(raw)
 if(![0,1,2].includes(id)||!workloads(state).tickets[id].eligible||storage.getItem(key)!==raw)throw Error('Unavailable ticket')
 const {distribution,upgrade,dispatch,fabric,...data}=JSON.parse(raw)
 const next=JSON.stringify({...data,distribution:id===2?3:distribution,upgrade:id===1?3:upgrade,dispatch:id===0?1:dispatch,fabric})
 const result=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...result,raw:next}
}

export const manifoldPrice=1800
export function afterManifold(cash){
 if(!Number.isSafeInteger(cash)||cash<manifoldPrice)throw Error('Insufficient site cash')
 return cash-manifoldPrice
}
export function mountManifold(storage,raw,install){
 const {online,manifold}=lot(raw)
 if(typeof install!=='boolean'||install===manifold||(install&&!online)||storage.getItem(key)!==raw)throw Error('Unavailable')
 const {upgrade,dispatch,fabric,...data}=JSON.parse(raw)
 const next=JSON.stringify({...data,upgrade:((upgrade&2)|(install?1:0))||undefined,dispatch,fabric})
 const state=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...state,raw:next}
}

export function kitBit(side,i){return 1<<(i+2*side)}
function consume(raw,side,i){
 const stock=JSON.parse(raw).stock
 return [1,2].includes(i)?(stock & ~kitBit(side,i))||undefined:stock
}
export function transfer(storage,raw,side,i,take){
 const state=lot(raw)
 if(![0,1].includes(side)||![1,2].includes(i)||typeof take!=='boolean'||state.list.length!==41)throw Error('Invalid order')
 const bit=kitBit(side,i)
 if(Boolean(state.stock&bit)===take)throw Error('Stale order')
 const {rackB,grid,backup,distribution,upgrade,dispatch,fabric,...data}=JSON.parse(raw)
 const next=JSON.stringify({...data,stock:(state.stock^bit)||undefined,rackB,grid,backup,distribution,upgrade,dispatch,fabric})
 const updated=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale inventory')
 storage.setItem(key,next)
 return {...updated,raw:next}
}

export const stripPrice=2100
export function afterStrip(cash){
 if(!Number.isSafeInteger(cash)||cash<stripPrice)throw Error('Insufficient site cash')
 return cash-stripPrice
}
export function mountStrip(storage,raw,install){
 const {online,strip}=lot(raw)
 if(typeof install!=='boolean'||install===strip||(install&&!online)||storage.getItem(key)!==raw)throw Error('Unavailable')
 const {distribution,upgrade,dispatch,fabric,...data}=JSON.parse(raw)
 const next=JSON.stringify({...data,distribution:((distribution&2)|(install?1:0))||undefined,upgrade,dispatch,fabric})
 const updated=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...updated,raw:next}
}

// Only ownership and the one-time result persist. No timer or utility change survives exit.
export const batteryPrice=2600
export function afterBattery(cash){
 if(!Number.isSafeInteger(cash)||cash<batteryPrice)throw Error('Insufficient site cash')
 return cash-batteryPrice
}
export function drill(state){
 const {power,heat,cooling}=state.audit
 const {need}=workloads(state).tickets[0]
 const load=power+need[1]
 const duration=Math.min(6000,Math.floor(540000/load))
 const ready=state.online&&state.linked&&state.battery&&!state.resilience&&
  state.clusterGPUs>=need[0]&&heat+need[2]<=cooling&&load<=90&&duration>2000
 return {load,duration,ready}
}
function saveBattery(storage,raw,value){
 const {distribution,upgrade,dispatch,fabric,...data}=JSON.parse(raw)
 const next=JSON.stringify({...data,backup:value||undefined,distribution,upgrade,dispatch,fabric})
 const updated=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...updated,raw:next}
}
export function mountBattery(storage,raw,install){
 const {online,battery,resilience}=lot(raw)
 if(typeof install!=='boolean'||install===battery||(install&&!online))throw Error('Unavailable')
 return saveBattery(storage,raw,(resilience?2:0)|(install?1:0))
}
export function finishDrill(storage,raw,when){
 const {ready,duration}=drill(lot(raw))
 if(!ready||!Number.isFinite(when)||when<2000||when>=duration)throw Error('Invalid handoff')
 return saveBattery(storage,raw,3)
}

export const psuPrice=850
export function fitPsu(storage,raw,side,install){
 const state=lot(raw),bit=1<<side
 if(![0,1].includes(side)||typeof install!=='boolean'||!(side?state.bCount:state.installed)||
    Boolean(state.psu&bit)===install||storage.getItem(key)!==raw)throw Error('Unavailable PSU operation')
 const {v,n,psu,...rest}=JSON.parse(raw)
 const next=JSON.stringify({v,n,psu:(state.psu^bit)||undefined,...rest})
 const result=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...result,raw:next}
}
export const boardPrice=1200
export function fitBoard(storage,raw,side,install){
 const state=lot(raw),bit=1<<side
 if(![0,1].includes(side)||typeof install!=='boolean'||!(side?state.bCount:state.installed)||
    Boolean(state.board&bit)===install||storage.getItem(key)!==raw)throw Error('Unavailable board operation')
 const {v,n,psu,board,...rest}=JSON.parse(raw)
 const next=JSON.stringify({v,n,psu,board:(state.board^bit)||undefined,...rest})
 const result=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...result,raw:next}
}
export const opticPrice=600
export function fitOptic(storage,raw,side,install){
 const state=lot(raw),bit=1<<side
 if(![0,1].includes(side)||typeof install!=='boolean'||(side?state.bCount:state.installed)!==4||
    Boolean(state.optics&bit)===install||storage.getItem(key)!==raw)throw Error('Unavailable optic operation')
 const {v,n,psu,board,optics,...rest}=JSON.parse(raw)
 const next=JSON.stringify({v,n,psu,board,optics:(state.optics^bit)||undefined,...rest})
 const result=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return {...result,raw:next}
}

// Cedar Valley 06C. The land premium is a game price. All modules use the 05B catalog.
const cost=id=>catalog[id].cost
export const phases=[
 ['Acquire 06C',6000],['Clear staging debris',cost('parcel_clear_op')],
 ...['Entry','East','Northwest','Northeast'].map(n=>[n+' slab',cost('foundation_tile')]),
 ['Eight posts + beams',8*(cost('frame_column')+cost('frame_beam'))],
 ['Glazing, walls + door',cost('door_module')+3*cost('window_panel')+4*cost('wall_panel')],
 ['Four roof sections',4*cost('roof_section')],
 ['Service floor',cost('floor_panel')],['Empty 42U frame',cost('server_rack_bay')],
 ...['4U chassis','8 GPU cards','16 DDR5 modules','1U switch'].map((name,i)=>[name,sitePrices[i]]),
 ['Site feed + UPS',batteryPrice],['Cooling station',manifoldPrice],['Commission Bay 01',0],
 ['Link campus optic',opticPrice],['Cedar Atlas',0]
]
// One rack on its own simulated feed. Backup never increases supply.
export function annexAudit(phase){
 const count=Math.max(0,Math.min(4,phase-11))
 const load=capacity(count,0,phase>=17?3:phase>=16?1:0)
 const ready=phase>=17&&count===4&&load.power<=load.supply&&load.heat<=load.cooling
 return {...load,ready,online:phase>=18&&ready}
}
// One-shot simulated split render. Headroom cannot be borrowed across halls.
// The installed optic persists when 05B goes down. Never replay the award.
export function campus(state){
 const a=annexAudit(state.annex)
 const available=state.online&&state.linked&&a.online
 const linked=available&&state.annex>=19
 const sites=[
  {id:'05B',free:workloads(state).free,need:[16,6,2]},
  {id:'06C',free:[a.online?8:0,a.supply-a.power,a.cooling-a.heat],need:[8,9,5]}
 ]
 const points=state.annex===20?300:0
 const ready=linked&&!points&&sites.every(s=>s.need.every((v,i)=>v<=s.free[i]))
 return {available,linked,sites,points,ready}
}
export function buildAnnex(storage,raw,phase){
 const state=lot(raw)
 if(phase===18&&!campus(state).available||phase===19&&!campus(state).ready)throw Error('Campus offline or settled')
 if(phase===17&&!annexAudit(state.annex).ready)throw Error('Check utilities')
 if(phase!==state.annex||!phases[phase]||!phase&&!state.linked||storage.getItem(key)!==raw)throw Error('Unavailable')
 const {v,n,psu,board,optics,annex,...rest}=JSON.parse(raw)
 const next=JSON.stringify({v,n,psu,board,optics,annex:phase+1,...rest})
 lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next)
 return next
}
