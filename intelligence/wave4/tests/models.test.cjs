const assert=require('node:assert/strict');
const {campus,cost,route}=require('../wave4/static/models.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
let tests=0;
for(const [cool,pue,water,wue] of [['dry',1.12,'dry',.04],['wet',1.18,'wet',1.8],['air',1.42,'hybrid',.65],['immersion',1.06,'dry',.04]]){
 for(const it of [1,100,500,1000])for(const utilization of [0,.4,.8,1])for(const [chip,price] of [['rubin',32],['gb300',28],['none',0]]){
   const r=campus([{kind:'hall',size:it,cool,water},{kind:'grid',size:300,acres:9}],utilization,chip,54);
   near(r.it,it);near(r.gross,pue*it);near(r.deficit,Math.max(0,pue*it-300));
   near(r.facility,((cool==='air'?10.5:12.5)*it+45)/1000);
   near(r.silicon,price*it/1000);near(r.total,r.facility+r.silicon);
   near(r.water,it*8760*utilization*wue/(3.78541*1000));tests++;
 }
}
const texas=[...Array.from({length:5},()=>({kind:'hall',size:100,cool:'dry',water:'dry'})),
  ...Array.from({length:3},()=>({kind:'gas',size:100,acres:4})),
  ...Array.from({length:2},()=>({kind:'storage',size:200,acres:2})),{kind:'grid',size:300,acres:9}];
const west=campus(texas,.8,'rubin',42);
near(west.acres,500*4500*3.2/43560+25);
near(west.total,16+6.25+.405+.128+.045);
near(west.first,18);near(west.full,42);
near(campus(texas.slice(0,-1),.8,'rubin',42).deficit,260);
const h=cost('h100',0,1000,32000,4,.8,.1,250);
const r=cost('rubin',0,1000,52000,4,.8,.1,250);
near(h.wh,497);near(h.ml,630);near(r.wh,156.8);near(r.ml,5.6);
near(r.hourly,52000/(4*8760*.8)+(227/72)*1.12*.1*1.35);
near(r.tokens,r.hourly*1e6/900000);
assert.throws(()=>cost('rubin',0,1,1,4,0,.1,250));
assert.throws(()=>campus([{kind:'grid',size:-500,acres:1}],.8,'rubin',48));
const edges=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const base=route(edges,'mrs','sin'), changed=route(edges,'mrs','sin',new Set(edges.filter(e=>e.chokepoint_tag==='red').map(e=>e.corridor_id)));
assert.ok(changed.ms>base.ms);assert.equal(route(edges,'iad','sin',new Set(['iad'])),null);
console.log(JSON.stringify({tests,west,baseline:base.ms,alternate:changed.ms,monthly:r.tokens}));
