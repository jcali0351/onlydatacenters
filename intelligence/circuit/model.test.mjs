// Run with node --test intelligence/circuit/model.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clone, decode, defaults, encode, limits, modes, parts, paths, solve, types, units, validate,
} from '../../static/circuit/model.js';

const standard = '0123-647--5-.24.80.75.25.10.liquid.0';
const project = (changes={}) => ({...clone(defaults), ...changes});
const remove = (...excluded) => defaults.layout.map(item => excluded.includes(item) ? null : item);
const issues = state => solve(state).issues.map(item => item.kind).sort();
function add(state, ...items) {
  const result = clone(state);
  for (const item of items) {
    const pad = result.layout.indexOf(null);
    assert.notEqual(pad, -1, 'Scenario needs another free pad');
    result.layout[pad] = item;
  }
  return result;
}
function near(actual, expected) {
  assert.ok(Number.isFinite(actual));
  assert.ok(Math.abs(actual-expected) <= 1e-9*Math.max(1, Math.abs(expected)),
    'Expected '+expected+', got '+actual);
}

test('cloning and project validation isolate editable pads and discard extra properties', () => {
  const value = project();
  const copy = clone(value);
  const saved = validate({...value, calculatedDemand:0, extra:true});
  assert.deepEqual(saved, value);
  copy.layout[0] = null;
  saved.layout[1] = null;
  assert.deepEqual(value, defaults);
  assert.equal(value.layout[0], 'plant');
  assert.equal(value.layout[1], 'grid');
});

test('the load solver does not mutate the supplied project', () => {
  const value = project();
  Object.freeze(value.layout);
  Object.freeze(value);
  assert.deepEqual(solve(value), solve(project()));
});

test('every slider accepts both integer endpoints and rejects out-of-range or noninteger values', () => {
  for (const [key,[min,max]] of Object.entries(limits)) {
    for (const x of [min,max]) {
      const state = project({[key]:x});
      assert.deepEqual(validate(state), state);
      assert.deepEqual(decode(encode(state)), state);
    }
    for (const x of [null,undefined,NaN,Infinity,min-1,max+1,min+.5,String(max),[max],false]) {
      assert.equal(validate(project({[key]:x})), null, key+' accepted '+x);
    }
  }
});

test('reject malformed project data before it reaches the scene', () => {
  const sparse = defaults.layout.slice();
  delete sparse[3];
  for (const raw of [null,{},true,[],0,undefined,'anything']) assert.equal(validate(raw),null);
  for (const layout of [sparse,null,[],Array(13).fill(null),Array(11).fill('hall'),
      Array(12).fill('relay'),Array(12).fill(3),Array(12).fill(undefined),'0123-647--5-']) {
    assert.equal(validate(project({layout})),null,JSON.stringify(layout));
  }
  for (const cooling of ['toString','__proto__','LiqUID','unknown',null,['liquid'],{}]) {
    assert.equal(validate(project({cooling})),null);
  }
  for (const outage of [1,0,null,'true',[],{}]) assert.equal(validate(project({outage})),null);
});

test('existing share links preserve module order, equipment duplicates, empty pads and outage state', () => {
  assert.equal(encode(defaults),standard);
  assert.deepEqual(decode(standard),defaults);
  const saved = '11235555-00-.1.5.10.-10.1.rear.1';
  const duplicate = {
    layout:['grid','grid','ups','gen','cool','cool','cool','cool',null,'plant','plant',null],
    racks:1, kw:5, load:10, temp:-10, rate:1, cooling:'rear', outage:true,
  };
  assert.deepEqual(decode(saved),duplicate);
  assert.equal(encode(duplicate),saved);
  for (const type of [null,...types]) {
    for (let pad=0;pad<12;pad++) {
      const value=project();
      value.layout[pad]=type;
      assert.deepEqual(decode(encode(value)),value);
    }
  }
});

test('incomplete, out-of-range and noncanonical link fields fail closed', () => {
  for (const value of [null,undefined,[],true,'',standard.repeat(12),standard.slice(0,-2),standard+'.0',
    standard.replace('7','8'),standard.replace('0','z'),standard.replace('.24.','.65.'),
    standard.replace('liquid','constructor'),standard.slice(0,-1)+'2',
    standard.replace('.25.','..'),standard.replace('.24.','.0x18.'),standard.replace('.10.','.1e1.')]) {
    assert.equal(decode(value),null,String(value));
  }
});

test('the default campus balances real power and modeled heat at 75% IT loading', () => {
  const m=solve(defaults);
  assert.equal(m.pass,true);
  assert.deepEqual(m.issues,[]);
  assert.equal(m.racks,24);
  assert.equal(m.it,1440);
  near(m.loss,52.227979274612);
  near(m.cooling,162.72);
  near(m.other,71);
  near(m.draw,1725.947979274612);
  near(m.heat,1563.227979274612);
  near(m.margin,2274.052020725388);
  near(m.pue,1.1985749856073693);
  near(m.annual,1511930.42984456);
  assert.deepEqual([m.supply,m.reject,m.ups],[4000,2200,2400]);
});

test('electricity price affects annual cost alone, expressed in cents per kWh', () => {
  const a=solve(defaults), b=solve(project({rate:20}));
  near(b.annual,2*a.annual);
  assert.deepEqual({...b,annual:a.annual},a);
  const transfer=solve(project({outage:true}));
  assert.equal(transfer.annual,null);
  assert.equal(transfer.supply,2000);
  near(transfer.draw,a.draw);
});

test('the GPU teaching detail does not double count rack demand', () => {
  const group=solve(add(defaults,'gpu','gpu'));
  const single=solve(project({layout:remove('gpu')}));
  assert.equal(group.count.gpu,3);
  assert.equal(single.count.gpu,0);
  assert.deepEqual({...group,count:single.count},single);
});

test('adding a hall doubles its IT and auxiliary loads and exposes independent limits', () => {
  const m=solve(add(defaults,'hall'));
  assert.equal(m.it,2880);
  assert.equal(m.racks,48);
  near(m.other,142);
  near(m.draw,2*solve(defaults).draw);
  assert.deepEqual(issues(add(defaults,'hall')),['cool','ups']);
  assert.equal(solve(add(defaults,'hall','cool','ups')).pass,true);
});

test('power path changes on transfer while heat and packet paths stay intact', () => {
  const backup=project({outage:true});
  assert.deepEqual(paths(defaults,'power'),['plant','grid','ups','hall','gpu']);
  assert.deepEqual(paths(backup,'power'),['gen','ups','hall','gpu']);
  for (const value of [defaults,backup]) {
    assert.deepEqual(paths(value,'heat'),['gpu','hall','cool']);
    assert.deepEqual(paths(value,'data'),['fiber','hall','gpu']);
    for (const key of Object.keys(modes)) {
      for (const type of paths(value,key)) assert.ok(parts[type]?.diagram, type);
    }
  }
});

test('grid and standby sources are alternate feeds and fiber is independently required', () => {
  for (const type of ['plant','grid','ups','fiber','cool','hall']) {
    assert.deepEqual(issues(project({layout:remove(type)})),[type]);
  }
  assert.deepEqual(issues(project({layout:remove('gen')})),[]);
  assert.deepEqual(issues(project({layout:remove('gen'),outage:true})),['gen']);
  assert.deepEqual(issues(project({layout:remove('plant','grid'),outage:true})),[]);
  assert.deepEqual(issues(project({layout:remove('ups','fiber'),outage:true})),['fiber','ups']);
});

test('empty yards show missing infrastructure, zero demand and undefined PUE', () => {
  const state=project({layout:Array(12).fill(null)});
  const m=solve(state);
  assert.equal(m.pass,false);
  assert.deepEqual(issues(state),['cool','fiber','grid','hall','plant','ups']);
  assert.equal(m.pue,null);
  for (const key of ['it','draw','racks','cooling','heat','annual','margin','supply','ups','reject']) {
    assert.equal(m[key],0);
  }
  assert.deepEqual(decode(encode(state)),state);
});

test('grid interconnection, source and UPS constraints use their own ratings', () => {
  const state=project({kw:100,racks:52,load:100});
  const gridLimited=add(state,'ups','ups','cool','cool');
  assert.deepEqual(issues(gridLimited),['grid']);
  const sourceLimited=add(project({...state,layout:remove('gen')}),'ups','ups','cool','cool','grid');
  assert.deepEqual(issues(sourceLimited),['plant']);
  assert.equal(solve(sourceLimited).supply,6000);
  const balanced=add(project({...sourceLimited,layout:sourceLimited.layout.map(t=>t==='gpu'?null:t)}),'plant');
  assert.equal(solve(balanced).supply,8000);
  assert.equal(solve(balanced).pass,true);
});

test('ambient temperature affects cooling demand and available heat rejection at distinct thresholds', () => {
  const at=temp=>solve(project({temp}));
  near(at(-10).cooling,at(18).cooling);
  near(at(19).cooling-at(18).cooling,5.76);
  near(at(30).reject,2200);
  near(at(31).reject,2173.6);
  near(at(45).reject,1804);
  near(at(45).heat,at(18).heat);
  assert.ok(at(45).pue>at(30).pue);
});

test('restore backup lab requires both a second standby unit and extra heat rejection', () => {
  const state=project({outage:true,kw:100,racks:24,load:100});
  const m=solve(state);
  assert.equal(m.it,2400);
  assert.equal(m.it,m.ups);
  assert.deepEqual(issues(state),['cool','gen']);
  assert.deepEqual(issues(add(state,'gen')),['cool']);
  assert.deepEqual(issues(add(state,'cool')),['gen']);
  const restored=solve(add(state,'gen','cool'));
  assert.equal(restored.pass,true);
  assert.equal(restored.it,2400);
  assert.equal(restored.annual,null);
});

test('heat wave lab can be solved without lowering the requested rack load', () => {
  const hot=project({temp:45,load:100});
  const m=solve(hot);
  assert.equal(m.it,1920);
  near(m.heat-m.reject,268.6373057);
  assert.deepEqual(issues(hot),['cool']);
  const repaired=solve(add(hot,'cool'));
  assert.equal(repaired.pass,true);
  assert.equal(repaired.it,m.it);
  near(repaired.reject,3608);
});

test('efficiency lab recovers sub-1.22 PUE with the original IT load at 30°C', () => {
  const hot=project({temp:30,cooling:'air'});
  const air=solve(hot), rear=solve({...hot,cooling:'rear'}), liquid=solve({...hot,cooling:'liquid'});
  assert.equal(air.it,1440);
  assert.equal(air.it,rear.it);
  assert.equal(air.it,liquid.it);
  assert.ok(air.pue>rear.pue && rear.pue>liquid.pue);
  assert.ok(air.annual>rear.annual && rear.annual>liquid.annual);
  assert.ok(air.pue>=1.22 && rear.pue>=1.22);
  assert.equal(liquid.pass,true);
  assert.ok(liquid.pue<1.22);
});

test('a fully occupied yard can stay inside the power and thermal limits with small margins', () => {
  const dense=project({
    layout:['plant','plant','grid','grid','ups','ups','ups','cool','cool','cool','hall','fiber'],
    temp:30, racks:41, kw:150, load:100,
  });
  const m=solve(dense);
  assert.equal(m.pass,true);
  assert.equal(m.it,6150);
  assert.ok(m.pue<1.2);
  near(m.margin,620.24300518);
});

test('edge cases conserve modeled demand and survive sharing across every cooling strategy', () => {
  for (const cooling of Object.keys(units)) for (const outage of [true,false]) {
    for (const temp of [-10,18,30,45]) for (const load of [10,100]) {
      for (const racks of [1,64]) for (const kw of [5,150]) {
        const state=project({cooling,outage,temp,load,racks,kw});
        const m=solve(state);
        assert.deepEqual(decode(encode(state)),state);
        near(m.it,racks*kw*load/100);
        near(m.draw,m.heat+m.cooling);
        near(m.heat,m.it+m.loss+m.other);
        near(m.it+m.loss,m.it/.965);
        near(m.margin+m.draw,m.supply);
        near(m.pue*m.it,m.draw);
        if(outage) assert.equal(m.annual,null);
        else near(m.annual,m.draw*876);
        assert.equal(m.pass,m.issues.length===0);
      }
    }
  }
});
