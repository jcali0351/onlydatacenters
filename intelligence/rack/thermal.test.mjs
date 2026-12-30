import test from 'node:test';
import assert from 'node:assert/strict';
import {preset,totals} from '../../static/rack/model.js';
import {normalize} from '../../static/rack/power.js';
import {run} from '../../static/rack/thermal.js';

const rack=(settings={},power={})=>({...preset('training'),...settings,power:normalize(power)});
const near=(value,target,tolerance=1e-7)=>assert.ok(Number.isFinite(value)&&Math.abs(value-target)<tolerance,value+' vs '+target);

test('An empty rack stays at sink temperature even with zero cooling and no power',()=>{
  const p=rack({...preset('empty'),air:0,water:0},{battery:0,generator:false});
  for(const fault of ['normal','pump','fan','utility','transfer']){
    const s=run(p,fault);
    assert.equal(s.series.length,601);
    assert.equal(s.first,null);
    assert.equal(s.loss,0);
    assert.equal(s.shortfall,0);
    assert.deepEqual(s.heat,{});
    assert.ok(s.series.every(x=>x.temp===p.supply&&x.kw===0&&x.removed===0));
  }
});

test('A balanced training rack remains at the expected equilibrium through ten minutes',()=>{
  const p=rack(),s=run(p);
  near(s.cooling,53);
  for(const x of s.series){
    near(x.temp,20+8*29.02/53);
    near(x.removed,29.02);
    near(x.kw,29.02);
  }
  assert.equal(s.first,null);
  assert.equal(s.loss,0);
  assert.equal(s.shortfall,0);
  assert.equal(Object.keys(s.heat).length,p.items.length);
  near(s.heat[p.items.find(i=>i.type==='blank').id],s.temp);
  assert.ok(s.heat[p.items.find(i=>i.type==='gpu').id]>s.temp);
});

test('No heat rejection gives linear sensible heating and the initial warning counts at second zero',()=>{
  const p=rack({air:0,water:0,supply:25,threshold:33,buffer:320});
  const atZero=run(p,'normal',0);
  assert.equal(atZero.series.length,1);
  assert.equal(atZero.first,0);
  assert.equal(atZero.temp,33);
  const s=run({...p,threshold:40},'normal',120);
  near(s.temp,33+29.02*120/320);
  assert.equal(s.first,Math.ceil((40-33)*320/29.02));
  assert.ok(s.series.every(x=>x.removed===0));
});

test('Pump trip follows an exponential rise then the exact capacity-limited ramp',()=>{
  const p=rack(), s=run(p,'pump');
  const load=29.02, limit=18, mass=320, start=8*load/53, target=8*load/limit;
  const tau=mass*8/limit;
  const crossing=tau*Math.log((target-start)/(target-8));
  assert.equal(s.cooling,18);
  for(const sec of [0,1,20,Math.floor(crossing),Math.ceil(crossing),250,600]){
    const delta=sec<crossing?target+(start-target)*Math.exp(-sec/tau):8+(sec-crossing)*(load-limit)/mass;
    near(s.series[sec].temp,p.supply+delta);
    near(s.series[sec].removed,Math.min(limit,limit*delta/8));
  }
  assert.equal(s.first,Math.ceil(crossing+(p.threshold-p.supply-8)*mass/(load-limit)));
  assert.equal(s.loss,0);
});

test('Returning to normal cooling replays the original healthy rack without residual state',()=>{
  const p=rack(),saved=structuredClone(p),original=run(p);
  assert.ok(run(p,'pump').temp>original.temp);
  const fan=run(p,'fan');
  assert.equal(fan.cooling,p.water);
  near(fan.temp,p.supply+8*29.02/p.water+(original.temp-p.supply-8*29.02/p.water)*Math.exp(-600*p.water/(8*p.buffer)));
  assert.deepEqual(run(p,'normal'),original);
  assert.deepEqual(p,saved);
});

test('A second CDU preserves one liquid cooling loop following a single pump trip',()=>{
  const p=rack({units:48});
  p.items.push({id:'spare',u:43,type:'cdu'});
  const s=run(p,'pump');
  assert.equal(s.cooling,p.air+p.water);
  assert.equal(s.first,null);
  assert.ok(s.temp<28);
  const airOnly=rack(preset('edge'));
  assert.deepEqual(run(airOnly,'pump'),run(airOnly));
});

test('Utility loss rides through to generation without changing served load or temperature',()=>{
  const p=rack(),s=run(p,'utility');
  assert.equal(s.series[0].source,'battery');
  assert.equal(s.series[p.power.delay-1].source,'battery');
  assert.equal(s.series[p.power.delay].source,'generator');
  assert.equal(s.loss,0);
  near(s.shortfall,0);
  near(s.temp,run(p).temp);
});

test('A failed generator exhausts the default reserves at the first whole-second sample after depletion',()=>{
  const p=rack(),s=run(p,'transfer');
  const lostAt=Math.ceil(2*2*0.96*3600/29.02);
  assert.equal(lostAt,477);
  assert.equal(s.series[lostAt-1].source,'battery');
  assert.equal(s.series[lostAt].source,'none');
  assert.equal(s.series[lostAt].kw,0);
  assert.equal(s.loss,600-lostAt);
  near(s.shortfall,(600-lostAt)*29.02/3600);
  near(s.temp,20+8*29.02/53*Math.exp(-(600-lostAt)*53/(8*320)));
  assert.ok(Object.values(s.heat).every(v=>v===s.temp));
});

test('A pending transfer continues its existing clock; initiating a new utility fault restarts it',()=>{
  const p=rack({},{outage:true,elapsed:13,delay:15});
  const ongoing=run(p,'normal',16), restart=run(p,'utility',16);
  assert.equal(ongoing.series[1].source,'battery');
  assert.equal(ongoing.series[2].source,'generator');
  assert.equal(restart.series[2].source,'battery');
  assert.equal(restart.series[15].source,'generator');
});

test('Battery depletion above the cooling limit transitions from linear cooling into exponential decay',()=>{
  const p=rack({water:0,air:18},{generator:false,battery:0.1,outage:true});
  const s=run(p,'normal',120);
  const heatSeconds=Math.ceil(2*0.1*0.96*3600/29.02);
  const switchTime=heatSeconds+heatSeconds*(29.02-18)/18;
  assert.equal(s.series[heatSeconds].source,'none');
  near(s.series[heatSeconds].temp,28+heatSeconds*(29.02-18)/320);
  near(s.temp,20+8*Math.exp(-(120-switchTime)*18/(8*320)));
});

test('A generator below demand limits both delivered heat and unmet energy',()=>{
  const p=rack({},{delay:1,battery:0,generatorKW:10});
  const s=run(p,'utility',60);
  assert.equal(s.series[0].kw,0);
  assert.equal(s.series[1].source,'generator');
  near(s.series[1].kw,9.6);
  assert.equal(s.loss,60);
  near(s.shortfall,(60*29.02-59*9.6)/3600);
  assert.ok(s.temp<s.series[0].temp);
});

test('Maximum cooling and minimum mass remain stable without undershoot',()=>{
  const items=Array.from({length:12},(_,i)=>({id:'c'+i,u:1+4*i,type:'cdu'}));
  const p=rack({units:48,items,water:120,air:80,buffer:40,supply:10},{battery:0,generator:false});
  const s=run(p,'transfer');
  assert.equal(totals(p).capacity,1520);
  near(s.series[1].temp,10+8*12*.65/1520*Math.exp(-1520/(8*40)));
  assert.ok(s.series.every((x,i)=>x.temp>=10&&(!i||x.temp<=s.series[i-1].temp)));
  near(s.temp,10);
});
