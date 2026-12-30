const assert=require('node:assert/strict'),M=require('../cms/engineer/model.js');
const near=(x,y)=>assert(Math.abs(x-y)<1e-7, x+' should be '+y);
const s=M.fresh(),m=M.solve(s);
assert.equal(m.peak,1152);near(m.utility,1382.4);near(m.mean,806.4);near(m.it,7064064);
near(m.energy,8830080);near(m.litres,2472422.4);near(m.tonnes,3090.528);near(m.cost,838857.6);
near(m.waterFlow,806.4/41.8);near(m.airFlow,345.6/(1.2*12*1.005));
assert.equal(m.minPlant,5);assert.equal(m.minUps,4);near(m.spare,1600/1.2-1152);
assert.equal(m.limiting.key,'grid');assert.equal(M.solve(s,'plant').spare,-102);
assert.equal(M.solve({...s,plant:5},'plant').feasible,true);assert.equal(M.solve(s,'ups').spare,48);
assert.equal(M.solve({...s,ups:1},'ups').spare,-1152);
assert.equal(M.solve({...s,factor:100}).avgAbovePeak,true);
assert.equal(M.solve({...s,pue:1.4}).utility,m.utility);assert.equal(M.solve({...s,overhead:44}).cost,m.cost);
assert.equal(M.solve({...s,capture:0}).waterFlow,0);assert.equal(M.solve({...s,capture:100}).airFlow,0);
const x={...s,racks:{A01:0,D08:5.5}},q=M.solve(x);
assert.equal(q.peak,1109.5);assert.equal(q.installed,47);
assert.equal(M.solve({...x,density:10}).peak,465.5);
const empty={...x,racks:Object.fromEntries(q.racks.map(r=>[r.key,0]))};
assert.equal(M.solve(empty).peak,0);assert.equal(M.solve(empty).spare,m.spare+1152);
assert.equal(M.solve(empty).minPlant,0);
assert.equal(M.solve({...s,rows:8,bays:24}).racks.at(-1).key,'H24');
assert.deepEqual(M.parse(M.pack(s,x)),{current:s,reference:x});
for(const bad of [{density:-1},{name:' '},{pue:.9},{rows:3},{racks:{A00:0}},{racks:{A01:'99'}},{racks:{A10:.2}},{wue:11},{price:null}]){
 assert.throws(()=>M.parse(M.pack({...s,...bad},null)));
}
assert.throws(()=>M.parse('{}'));
assert.ok(!M.csv({...s,name:'=not_a_formula'},x).includes('not_a_formula'));
assert.match(M.csv(s,x),/"A01","kW","24","0"/);
for (const name in M.examples)for(const k in M.fields)for(const v of M.fields[k].slice(2,4)){
 const a=M.read({...M.fresh(name),[k]:v});
 for(const fault of ['normal','ups','plant']){
   const r=M.solve(a,fault);
   near(r.airKW+r.waterKW,r.peak);
   assert.equal(r.spare>=0,r.feasible);
   assert.ok(Object.keys(M.outputs).every(field=>Number.isFinite(r[field])));
 }
}
console.log('PASS: reference hall, unit balances, independent sensitivity, failures, individual racks, 306 boundary cases, file validation and CSV.');
