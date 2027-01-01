import {lot,write,plan,choices,rotations} from './lot.js'
import assert from 'node:assert/strict'
import {replay,key} from './route.js'
let raw=JSON.stringify({v:1,n:15})
const db={getItem:k=>raw,setItem:(k,v)=>{assert.equal(k,key);raw=v}}
assert.ok(replay(15).getState().progression.stage5Completed)
for(const invalid of ['{"v":1,"n":14}','{"v":1,"n":15,"lot05B":null}','{"v":1,"n":15,"lot05B":[["server_rack_bay",0]]}'])assert.throws(()=>lot(invalid))
for(const [i,s] of plan.entries()){
 const prev=raw,piece=choices(i)[0],r=rotations(s,piece)
 assert.throws(()=>write(db,raw,[piece,45]))
 write(db,raw,[piece,r[0]])
 assert.throws(()=>write(db,prev,[piece,r[0]]))
 const next=raw
 write(db,raw,null)
 assert.deepEqual(lot(prev),lot(raw))
 write(db,raw,[piece,r[0]])
 assert.equal(raw,next)
}
assert.deepEqual(lot(raw).funds,{siteCash:35750,componentCredits:8950})
assert.throws(()=>write(db,raw,['server_rack_bay',0]))
console.log('41 debit, stale, rotation, undo, replay checks passed')
