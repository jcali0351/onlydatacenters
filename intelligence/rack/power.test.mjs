import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, normalize, solve} from '../../static/rack/power.js';

const approx=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' vs '+expected);

test('Only known finite settings survive a share link',()=>{
  const invalid={feedA:'false',upsA:null,gridKW:-2,efficiency:Infinity,generatorKW:1e9,battery:4.789,elapsed:-1,unknown:'unsafe'};
  assert.deepEqual(normalize(invalid),{...defaults,gridKW:1,generatorKW:1000,battery:4.8});
  assert.deepEqual(normalize(null),defaults);
  assert.deepEqual(normalize(normalize(invalid)),normalize(invalid));
});
test('Two active branches split power and losses balance',()=>{
  const s=solve(defaults,36);
  assert.equal(s.status,'ok');
  assert.equal(s.pathLoad,18);
  assert.equal(s.capacityKW,100);
  assert.equal(s.onePathKW,50);
  approx(s.inputKW,37.5);
  approx(s.lossKW,1.5);
  approx(s.rideMinutes,6.4);
});
test('Single faults in either train redistribute the rack load',()=>{
  for(const key of ['feedA','busA','upsA','feedB','busB','upsB']){
    const s=solve({[key]:false},42);
    assert.equal(s.paths,1);
    assert.equal(s.pathLoad,42);
    assert.equal(s.status,'warn');
    assert.equal(s.capacityKW,50);
    assert.equal(s.onePathKW,0);
    assert.equal(s.branchA,key.endsWith('B'));
  }
});
test('Breaking both trains gives no power or artificial battery storage',()=>{
  for (const s of [solve({busA:false,upsB:false},10),solve({outage:true,feedA:false,busB:false},10)]){
    assert.equal(s.servedKW,0);
    assert.equal(s.remainingKWh,0);
    assert.equal(s.rideMinutes,0);
    assert.equal(s.status,'fail');
  }
});
test('One-path capacity may be insufficient even if dual-feed power is adequate',()=>{
  assert.equal(solve({},75).status,'warn');
  const s=solve({feedB:false},75);
  assert.equal(s.status,'fail');
  assert.equal(s.servedKW,50);
  assert.equal(s.missingKW,25);
});
test('Every upstream and downstream nameplate can limit supply',()=>{
  for (const [settings,expected] of [
    [{gridKW:20},19.2],[{transformerKW:25},24],[{busKW:14},28],
    [{upsKW:10},20],[{outage:true,elapsed:15,generatorKW:30},28.8]
  ]){
    const s=solve(settings,35);
    assert.equal(s.status,'fail');
    approx(s.servedKW,expected);
  }
});
test('Full-charge backup transitions at the exact start delay and stops discharging',()=>{
  const failure={outage:true,battery:1,delay:60};
  const discharge=solve({...failure,elapsed:30},36);
  assert.equal(discharge.source,'battery');
  approx(discharge.remainingKWh,2-37.5/120);
  const standby=solve({...failure,elapsed:60},36);
  assert.equal(standby.source,'generator');
  approx(standby.remainingKWh,2-37.5/60);
  approx(standby.gapSeconds,0);
  approx(standby.remainingKWh,solve({...failure,elapsed:3600},36).remainingKWh);
});
test('Depleted batteries cause an interruption even after generator restoration',()=>{
  const failure={outage:true,battery:0.1,delay:60};
  const before=solve({...failure,elapsed:23},30);
  const depleted=solve({...failure,elapsed:24},30);
  const after=solve({...failure,elapsed:60},30);
  assert.equal(before.source,'battery');
  assert.equal(depleted.source,'none');
  assert.equal(depleted.status,'fail');
  assert.equal(after.source,'generator');
  approx(after.gapSeconds,60-0.2*0.96*3600/30);
  assert.match(after.summary,/gap/);
});
test('No generator and no battery leave utility loss unserved',()=>{
  assert.equal(solve({outage:true,battery:0,generator:false},30).status,'fail');
  assert.equal(solve({outage:true,battery:0,delay:0},30).source,'generator');
  assert.equal(solve({grid:false,battery:0,elapsed:30},30).source,'generator');
  assert.equal(solve({transfer:false,elapsed:45},30).source,'battery');
  assert.equal(solve({transfer:false,elapsed:3600},30).source,'none');
  assert.equal(solve({transformer:false,elapsed:30},30).source,'generator');
});
test('Zero, negative and malformed loads are idle without NaN or false demand',()=>{
  for(const input of [null,0,-50,Infinity,'123',NaN]){
    const s=solve({},input);
    assert.equal(s.demandKW,0);
    assert.equal(s.lossKW,0);
    assert.equal(s.rideMinutes,0);
    assert.equal(s.status,'ok');
  }
});
test('Every combination of circuit switches respects capacity and energy balance',()=>{
  const switches=Object.keys(defaults).filter(key=>typeof defaults[key]==='boolean');
  for(let n=0;n<1<<switches.length;n++){
    const p=Object.fromEntries(switches.map((key,i)=>[key,Boolean(n&(1<<i))]));
    for(const elapsed of [0,20,7200]){
      const s=solve({...p,elapsed},38);
      assert.ok(s.servedKW>=0&&s.servedKW<=s.capacityKW&&s.servedKW<=s.demandKW);
      assert.ok(s.remainingKWh>=0&&s.remainingKWh<=s.paths*defaults.battery);
      approx(s.servedKW,s.paths*s.pathLoad);
      approx(s.inputKW,s.servedKW+s.lossKW);
      approx(s.demandKW,s.servedKW+s.missingKW);
      assert.ok(!s.servedKW||s.source!=='none');
      if(s.source==='generator') assert.ok(p.generator&&p.transfer&&elapsed>=defaults.delay);
      if(s.source==='utility') assert.ok(p.grid&&p.transformer&&!p.outage&&p.transfer);
    }
  }
});
