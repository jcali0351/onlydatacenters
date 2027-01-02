import {BabylonStagesController as Controller,FICTIONAL_COMPONENT_CATALOG as catalog,BABYLON_STAGES_SAVE_KEY as key} from './src/gameplay/babylonStagesMachine.js'
export {key}
const sku=['RACK-STD-42U','GPU-TENSOR-X8','DIMM-DDR5-KIT','NVME-ARRAY-64T','SWITCH-FABRIC-400G','PDU-FEED-90U','COOL-AIR-75U'].map(x=>'SKU-'+x)
export const steps=['Claim lot 04A · $15,000','Clear lot · $8,500','Pour pad · $24,000','Enclose hall · $36,000',...['42U frame','GPU sled','DDR5 kit','Flash drawer','Fabric switch','Power feed','Air cooling'].map((x,i)=>x+' · '+catalog[sku[i]].componentCreditCost+' cr'),'Commission cluster','Accept regional contract','Collect $6,500 + 600 cr','Unlock lot 05B']
export function replay(n){
 if(!Number.isInteger(n)||n<0||n>steps.length)throw Error('Invalid stage')
 const c=new Controller(),parcelId='LOT-ODC-04A'
 function ok(r){if(!r.ok)throw Error(r.code)}
 for(let i=0;i<n;i++){
  if(i<4)ok(c[['claimParcel','clearParcel','buildFoundation','erectEnclosedHallShell'][i]]({parcelId}))
  else if(i<11){
   if(i===4)ok(c.setPlayerZone({zone:'INDOOR'}))
   const skuId=sku[i-4],slotId='SLOT-INDOOR-'+(i===9?'INFRA-P1':i===10?'INFRA-C1':'RACK-W1')
   ok(c.purchaseStockroomItem({skuId}))
   ok(c[i===4||i>=9?'placeSlotUnit':'installRackComponent']({slotId,skuId}))
  }else if(i===11)ok(c.commissionCluster())
  else if(i===12)ok(c.activateContract({contractId:'CONTRACT-ODC-REGIONAL-BATCH'}))
  else if(i===13)ok(c.collectRevenueTick({tickId:'first'}))
  else ok(c.unlockNextParcel())
 }
 return c
}
export function read(raw){
 if(raw===null)return 0
 const a=JSON.parse(raw)
 if((a.story!==undefined&&(a.story!==1||a.n<12))||raw!==JSON.stringify({v:1,n:a.n,story:a.story}))throw Error('Incompatible save')
 replay(a.n);return a.n
}
export function commit(storage,raw,n,to){
 if(read(raw)!==n||storage.getItem(key)!==raw||!(to===n+1||to===n-1&&[1,3,5,6,7,8,9,10,11].includes(n)))throw Error('Refresh before continuing')
 const c=replay(to),next=JSON.stringify({v:1,n:to,story:JSON.parse(raw)?.story})
 storage.setItem(key,next);return [c,next]
}
