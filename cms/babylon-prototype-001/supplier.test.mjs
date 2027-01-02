import {lot,reserve,fit,plan,choices} from './lot.js'
import {record} from './campaign.mjs'
import assert from 'node:assert/strict'
let raw=JSON.stringify({v:1,n:15,lot05B:plan.map((s,i)=>[choices(i)[0],s.defaultRotation])})
const db={getItem:()=>raw,setItem:(k,v)=>raw=v}
for(let i=0;i<4;i++){
 if(i===3){assert.throws(()=>reserve(db,raw,i));fit(db,raw,'cycle')}
 const old=raw
 reserve(db,raw,i)
 assert.throws(()=>reserve(db,old,i));assert.throws(()=>reserve(db,raw,i))
 const balance=lot(raw).funds
 fit(db,raw,i);fit(db,raw,'undo');fit(db,raw,i)
 assert.deepEqual(lot(raw).funds,balance)
}
assert.equal(lot(raw).funds.componentCredits,200)
record(db,raw,'secured');record(db,raw,'arrival')
assert.equal(lot(raw).funds.componentCredits,2850)
assert.equal(lot(raw).supply,15)
console.log('PASS supplier, duplicate, undo, settlement')
