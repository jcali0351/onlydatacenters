import assert from 'node:assert/strict'
import {annexAudit,buildAnnex,phases,lot,linkRacks,fitBoard,fitOptic,fitPsu,plan,choices,rotations} from './lot.js'
const lot05B=plan.map((s,i)=>{const p=choices(i)[0];return [p,rotations(s,p)[0]]})
let raw=JSON.stringify({v:1,n:15,lot05B,hardware:[4,true],rackB:[1,4,true],grid:7,backup:3,distribution:3,upgrade:3,dispatch:1})
const db={getItem:()=>raw,setItem:(_,v)=>raw=v}
assert.throws(()=>buildAnnex(db,raw,0))
linkRacks(db,raw,true)
const seed=raw
for(const v of [null,0,19,-1,1.25,'2'])assert.throws(()=>lot(seed.replace('"lot05B"', '"annex":'+JSON.stringify(v)+',"lot05B"')))
for(const [i,[name,cost]] of phases.entries()){
 if(i===9)assert.equal(lot(raw).funds.siteCash,lot(seed).funds.siteCash-11100)
 if(i===11)assert.equal(lot(raw).funds.siteCash,lot(seed).funds.siteCash-11730)
 const before=raw
 const a=annexAudit(i)
 assert.equal(a.online,false)
 assert.equal(a.ready,i===17)
 if(i===15)assert.equal(a.supply,0)
 if(i===16)assert.equal(a.cooling,0)
 if(i<17)assert.throws(()=>buildAnnex(db,raw,17))
 assert.equal(raw,before)
 assert.throws(()=>buildAnnex(db,raw,i+1))
 buildAnnex(db,raw,i)
 const saved=raw
 assert.throws(()=>buildAnnex(db,before,i))
 assert.throws(()=>buildAnnex(db,raw,i))
 assert.equal(lot(raw).funds.siteCash,lot(before).funds.siteCash-cost)
 assert.equal(raw,saved)
 for(const f of [fitOptic,fitBoard,fitPsu]){f(db,raw,0,true);f(db,raw,0,false)}
 assert.equal(raw,saved)
}
assert.equal(lot(raw).funds.siteCash,lot(seed).funds.siteCash-25480)
linkRacks(db,raw,false);linkRacks(db,raw,true)
assert.equal(lot(raw).annex,18)
assert.equal(lot(raw).workloadScore,450)
assert.equal(lot(raw).resilience,125)
assert.equal(lot(raw).funds.componentCredits,lot(seed).funds.componentCredits)
assert.throws(()=>buildAnnex(db,raw,18))
assert.equal(annexAudit(lot(raw).annex).online,true)
console.log(annexAudit(18))
console.log('PASS 06C',lot(seed).funds,lot(raw).funds)
