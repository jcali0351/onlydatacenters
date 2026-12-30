const assert=require("node:assert/strict");
const {run,frontier,normalize}=require("./model.js");
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
const demo=run();
close(demo.peakIT,20);close(demo.day.peak,24.4);close(demo.day.cost-demo.best.cost,4758);
assert.equal(demo.day.breaches,6);assert.equal(demo.best.start,0);close(demo.best.peak,17.08);
const flat=run({shape:'flat',base:10,pue:1.2,job:2,hours:4,start:22,cap:12,off:10,peak:10,
 battery:12,reserve:20,output:3,eff:80,cold:11,density:100,space:120});
assert.deepEqual(flat.rows.filter(r=>r.job).map(r=>r.h),[0,1,22,23]);
close(flat.day.energy,(240+8)*1.2);close(flat.day.cost,29760);
close(flat.buffer.used,9.6);close(flat.buffer.refill,12);close(flat.buffer.short,0);
assert.equal(flat.racks.count,100);assert.equal(flat.racks.goal,120);
assert.equal(run({reserve:100}).buffer.used,0);
assert.equal(run({wue:0,altwue:0}).cooling.breakEven,null);
assert.equal(run({demand:0}).reuse.value,0);assert.equal(run({capture:0}).reuse.value,0);
assert.equal(run({shape:'custom',curve:[18]}).s.shape,'day');
assert.equal(run({shape:'custom',curve:Array(24).fill(12)}).day.it,324);
assert.equal(normalize({hours:300,start:-4,job:'bad'}).job,6);
const round=run({water:demo.cooling.breakEven});assert(Math.abs(round.cooling.delta)<.2);
const change={shape:'flat',base:5,job:12,hours:2,cap:10,pue:1};
assert.equal(run(change).best.breaches,2);assert.equal(frontier(change).best.excess,0);
for(let i=0;i<120;i++){
 const s={base:i%18,job:(1+i%26)*.5,pue:1+(i%10)*.1,hours:1+i%24,from:i%24,start:i%24,cap:1+i%32,
  reserve:i%101,battery:i%38,output:i%19,span:1+i%24,cold:i%31,space:i*25,density:i%80+1,water:i%3};
 const r=run(s),a=frontier(s);
 assert.equal(r.alternatives.length,24);assert(a.count<=a.valid&&a.valid<=576);
 for(const d of r.alternatives){
  close(d.it,r.day.it);assert(d.excess>=r.best.excess-1e-6);
  assert.equal(d.rows.filter(h=>h.high).length,s.span);
 }
 for(const row of r.rows){
  assert(row.balance>=0&&row.served<=s.output&&row.short>=0);
  close(row.mw,row.served+row.after);assert(row.heat<=row.need&&row.heat<=row.reused);
 }
 close(r.buffer.used+r.buffer.short,r.day.excess);
 close(a.best.job*a.best.hours,s.job*s.hours);
 close(run({...s,start:a.best.start,hours:a.best.hours,job:a.best.job}).day.cost,a.best.cost);
 assert(a.best.excess<=r.best.excess+1e-7);
 assert(r.racks.budget<=r.racks.limit+1e-8);
}
console.log('PASS known loads, midnight wrap, reserve, refill, thermal balance, crossover and 120 scenarios across both solvers.');
