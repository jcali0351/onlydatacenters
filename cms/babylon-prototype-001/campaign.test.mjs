import assert from 'node:assert/strict'
import {brief,record} from './campaign.mjs'
import {read,commit,key} from './route.js'
import {lot,fit,write,plan,choices} from './lot.js'
let raw=null, writes=0
const storage={getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,key);raw=v;writes++}}
function no(fn){const n=writes;assert.throws(fn);assert.equal(n,writes)}
for(let i=0;i<15;i++){
 assert.equal(brief(raw).stage,i)
 if(i<12)no(()=>record(storage,raw,'secured'))
 if(i===12){
  const stale=raw
  record(storage,raw,'secured');no(()=>record(storage,stale,'secured'))
  assert.equal(read(raw),12)
  no(()=>record(storage,raw,'arrival'))
 }
 commit(storage,raw,i,i+1)
}
assert.equal(brief(raw).story,1)
const before=lot(raw).funds
record(storage,raw,'arrival')
assert.equal(lot(raw).funds.componentCredits,before.componentCredits+900)
for(const [i,s] of plan.entries())write(storage,raw,[choices(i)[0],s.defaultRotation])
for(const a of [0,1,2])fit(storage,raw,a)
no(()=>fit(storage,raw,3));fit(storage,raw,'cycle');fit(storage,raw,3)
const done=raw
assert.equal(lot(raw).funds.componentCredits,2850)
assert.equal(brief(raw).story,3)
for(const e of ['arrival','secured'])assert.equal(record(storage,raw,e),done)
no(()=>fit(storage,raw,'cycle'))
fit(storage,raw,'undo');fit(storage,raw,3);assert.equal(raw,done)
const old=JSON.parse(done);delete old.story;raw=JSON.stringify(old)
assert.equal(lot(raw).funds.componentCredits,200)
record(storage,raw,'secured');record(storage,raw,'arrival');assert.equal(raw,done)
for(raw of ['{}','{"v":1,"n":9,"story":1}','{"v":1,"n":15,"story":4}','{"v":1,"n":15,"story":3}','{"v":2,"n":15}','{"v":1,"n":15,"extra":1}'])no(()=>record(storage,raw,'secured'))
console.log('PASS 04A → defense → expansion → arrival → 41 pieces → 4 components, stale and replay guards')
