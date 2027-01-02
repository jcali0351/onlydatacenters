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
 if((a.story!==undefined&&![1,2,3].includes(a.story))||a.n!==15||a.v!==1||raw!==JSON.stringify({v:1,n:15,lot05B:a.lot05B,hardware:a.hardware,story:a.story,supply:a.supply,rush:a.rush}))throw Error('Locked')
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
 return {list,funds,installed,paid,supply,rush:a.rush}
}
export function write(storage,raw,item){
 const {list,installed,paid}=lot(raw);if(installed)throw Error('Remove hardware first')
 if(item===null){if(!list.length)throw Error('Nothing to undo');list.pop()}else list.push(item)
 const next=JSON.stringify({v:1,n:15,lot05B:list,hardware:paid?[0,true]:undefined,story:JSON.parse(raw).story,supply:JSON.parse(raw).supply,rush:JSON.parse(raw).rush})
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
 const next=JSON.stringify({v:1,n:15,lot05B:list,hardware:[n,p],story:story===2&&n===4?3:story,supply:JSON.parse(raw).supply,rush:JSON.parse(raw).rush})
 const state=lot(next)
 storage.setItem(key,next);return {...state,raw:next}
}

export function reserve(storage,raw,i){
 const {installed,supply,paid}=lot(raw)
 if(i!==installed||i>=4||(supply&(1<<i))||(i===3&&!paid))throw Error('Unavailable')
 const {rush,...base}=JSON.parse(raw);const next=JSON.stringify({...base,supply:supply|(1<<i),rush})
 lot(next)
 if(storage.getItem(key)!==raw)throw Error('Refresh')
 storage.setItem(key,next)
 return next
}
