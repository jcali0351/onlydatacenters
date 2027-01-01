import assert from 'node:assert/strict'
import {read,replay,commit,key} from '../route.js'
import {createIsolatedBabylonSaveAdapter as adapter} from '../src/gameplay/babylonStagesMachine.js'
for(const k of ['td-view','odc.total-demolition.slot.1','odc_babylon_proto_001_test_save_v1'])assert.throws(()=>adapter({key:k}))
for(const bad of ['null','{}','{"v":2,"n":3}','{"v":1,"n":16}','{"v":1,"n":3.4}'])assert.throws(()=>read(bad))
let value=null
const db={getItem:k=>value,setItem:(k,v)=>{assert.equal(k,key);value=v}}
for(let i=0;i<15;i++){
 const prev=value
 const [c]=commit(db,value,i,i+1)
 assert.deepEqual(replay(read(value)).getState().wallets,c.getState().wallets)
 assert.throws(()=>commit(db,prev,i,i+1))
}
assert.deepEqual(replay(15).getState().wallets,{siteCash:43000,componentCredits:8950})
assert.throws(()=>commit(db,value,15,14))
const c=replay(4),prior=c.getState()
assert.equal(c.purchaseStockroomItem({skuId:'SKU-DIMM-DDR5-KIT',quantity:-1}).ok,false)
assert.deepEqual(c.getState(),prior)
assert.equal(replay(14).collectRevenueTick({tickId:'first'}).ok,false)
console.log('Route, stale, duplicate, invalid, namespace and balance checks passed')
