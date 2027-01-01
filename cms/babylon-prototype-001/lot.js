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
 if(a.n!==15||a.v!==1||raw!==JSON.stringify({v:1,n:15,lot05B:a.lot05B}))throw Error('Locked')
 const list=a.lot05B===undefined?[]:a.lot05B
 return {list,funds:assemble(list)}
}
export function write(storage,raw,item){
 const {list}=lot(raw)
 if(item===null){if(!list.length)throw Error('Nothing to undo');list.pop()}else list.push(item)
 const next=JSON.stringify({v:1,n:15,lot05B:list})
 const state=lot(next)
 if(storage.getItem(key)!==raw)throw Error('Stale')
 storage.setItem(key,next);return {...state,raw:next}
}
export {catalog}

