import {plan,choices,lot,fit,write} from './lot.js'
import {key} from './route.js'
import assert from 'node:assert/strict'
let raw=JSON.stringify({v:1,n:15,lot05B:plan.map((s,i)=>[choices(i)[0],s.defaultRotation])})
const db={getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,key);raw=v}}
const no=a=>{const before=raw;assert.throws(()=>fit(db,raw,a));assert.equal(raw,before)}
no(1);no('cycle');no('undo')
for(const [op,balance] of [[0,4750],[1,1350],[2,700],['cycle',1300],[3,200]]){
 const before=raw
 if(op==='cycle')no(3)
 fit(db,raw,op)
 assert.equal(lot(raw).funds.componentCredits,balance)
 assert.throws(()=>fit(db,before,op));no(op)
 assert.throws(()=>write(db,raw,null))
}
for(let i=0;i<4;i++)fit(db,raw,'undo')
assert.equal(lot(raw).funds.componentCredits,9550)
no('cycle')
write(db,raw,null);assert.throws(()=>fit(db,raw,0))
write(db,raw,['server_rack_bay',0]);no('cycle')
assert.equal(lot(raw).funds.siteCash,42250)
console.log('Rack A passed · debit, insufficient funds, duplicate, stale, undo, replay, enclosure')
