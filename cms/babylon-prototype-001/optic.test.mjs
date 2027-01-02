import assert from 'node:assert/strict'
import {plan,choices,rotations,lot,fitOptic,fit,fitB,activate,linkRacks} from './lot.js'
const lot05B=plan.map((s,i)=>{const p=choices(i)[0];return [p,rotations(s,p)[0]]})
let raw=JSON.stringify({v:1,n:15,lot05B})
const db={getItem:()=>raw,setItem:(_,v)=>raw=v}
const ps=(i,on)=>fitOptic(db,raw,i,on)
assert.throws(()=>ps(0,true))
fit(db,raw,0);const old=raw
assert.throws(()=>ps(0,true))
for(const a of [1,2,'cycle',3])fit(db,raw,a)
fitB(db,raw,0);assert.throws(()=>ps(1,true))
for(const a of [1,2,3,'validate'])fitB(db,raw,a)
for(const a of ['feed','cool','commission'])activate(db,raw,a)
linkRacks(db,raw,true)
const prior=raw
ps(0,true);assert.throws(()=>ps(0,true));assert.throws(()=>fitOptic(db,prior,1,true))
ps(1,true);assert.throws(()=>fit(db,raw,'undo'));assert.throws(()=>fitB(db,raw,'undo'))
linkRacks(db,raw,false);assert.equal(lot(raw).optics,3);linkRacks(db,raw,true)
assert.equal(lot(raw).optics,3)
ps(1,false);ps(0,false)
const {fabric,...base}=JSON.parse(raw)
const done=JSON.stringify({...base,backup:3,distribution:3,upgrade:3,dispatch:1,fabric})
raw=done
const initial=lot(raw)
for(const v of [0,-1,4,1.2,null,'1'])assert.throws(()=>lot(raw.replace('"n":15','"n":15,"optics":'+JSON.stringify(v))))
ps(0,true);ps(1,true)
assert.equal(lot(raw).funds.siteCash,initial.funds.siteCash-1200)
assert.equal(lot(raw).workloadScore,450);assert.equal(lot(raw).resilience,125);assert.deepEqual(lot(raw).audit,initial.audit)
ps(1,false);ps(0,false);assert.equal(raw,done)
console.log('optics checks passed',initial.funds)
