import test from 'node:test';
import assert from 'node:assert/strict';
import {
  profiles,parts,layouts,preset,rows,clamp,span,free,nextSlot,watts,totals,
  controls,clean,encode,decode,inventory
} from '../../static/rack/model.js';
import {normalize} from '../../static/rack/power.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);
const file=(opts={})=>({...preset('empty'),v:1,...opts});
const invalid=input=>assert.throws(()=>clean(input),/Invalid rack file|unsupported version/);
const occupied=p=>new Set(rows(p).flatMap(i=>Array.from({length:i.h},(_,j)=>i.u+j)));

test('Profiles provide complete teaching equipment, dimensions and nonnegative ratings',()=>{
  const names=['gpu','server','storage','switch','patch','cdu','ups','pdu','blank'];
  for(const key of names){
    const part=parts[key];
    assert.ok(Object.hasOwn(profiles,key));
    assert.equal(part.type,key);
    assert.ok(part.name.length&&part.group.length&&part.description.length);
    assert.ok(Number.isInteger(part.h)&&part.h>0&&part.h<=42);
    assert.ok(Number.isFinite(part.kw)&&part.kw>=0);
    assert.ok(Number.isFinite(part.kg)&&part.kg>0);
  }
  assert.equal(parts.gpu.h,8);
  assert.equal(parts.gpu.kw,10.2);
  assert.equal(parts.patch.kw,0);
  assert.equal(parts.blank.kw,0);
  assert.equal(span({...parts.gpu,u:14}),'U14–21');
  assert.equal(span({...parts.patch,u:42}),'U42');
  assert.equal(clamp(0,1,10),1);
  assert.equal(clamp(18,1,10),10);
});
test('All shipped layouts have unique IDs, disjoint contiguous slots and independent copies',()=>{
  assert.ok(Object.keys(layouts).length>=4);
  for(const name of Object.keys(layouts)){
    const first=preset(name), pristine=preset(name), enriched=rows(first);
    assert.deepEqual(clean({...first,v:1}),first);
    assert.equal(new Set(enriched.map(item=>item.id)).size,enriched.length);
    assert.equal(occupied(first).size,totals(first).used);
    assert.equal(totals(first).used+totals(first).remaining,first.units);
    assert.ok(enriched.every(item=>item.u>=1&&item.u+item.h<=first.units+1));
    if(first.items.length){
      first.items[0].u=-1;
      enriched[0].kw=999;
      assert.notEqual(parts[enriched[0].type].kw,999);
    }
    first.items.pop();
    assert.deepEqual(preset(name),pristine);
  }
});
test('The training rack independently reconciles U, mass, nameplate, draw and heat rejection',()=>{
  const s=totals(preset('training'));
  assert.equal(s.used,40);
  assert.equal(s.remaining,2);
  assert.equal(s.cdu,1);
  assert.equal(s.capacity,53);
  assert.equal(s.nodes,3);
  near(s.kg,4+2*13+28+3*130.45+48+1+58+11);
  near(s.max,3*10.2+1.2+1.6+2*.8+.65+.05);
  near(s.load,(3*10.2+1.2+1.6)*.8+2*.8+.65+.05);
  near(s.compute,(3*10.2+1.2)*.8);
});
test('Utilization scales compute and storage only; inactive racks retain network and support demand',()=>{
  for(const item of Object.values(parts)){
    near(watts(item,100),item.kw);
    near(watts(item,30),['gpu','server','storage'].includes(item.type)?item.kw*.3:item.kw);
  }
  for (const name in layouts){
    const p=preset(name);
    near(totals({...p,load:100}).load,totals(p).max);
    near(totals({...p,load:0}).compute,0);
  }
  near(totals({...preset('training'),load:0}).load,2.3);
  const empty=totals(preset('empty'));
  assert.equal(empty.used,0);
  assert.equal(empty.load,0);
  assert.equal(empty.kg,0);
  assert.equal(empty.capacity,preset('empty').air);
});
test('Every candidate position agrees with an independent slot mask for 42U and 48U',()=>{
  for(const name in layouts){
    for(const units of [42,48]){
      const p={...preset(name),units}, busy=occupied(p);
      for(const part of Object.values(parts)){
        let first=null;
        for(let u=-1;u<=units+2;u++){
          const ok=Array.from({length:part.h},(_,j)=>u+j).every(x=>x>=1&&x<=units&&!busy.has(x));
          assert.equal(free(p,part.type,u),ok,name+' / '+part.type+' @ '+u);
          if(ok&&first===null)first=u;
        }
        assert.equal(nextSlot(p,part.type),first);
      }
    }
  }
});
test('Moving one device ignores its own footprint and respects neighbors',()=>{
  const p=file({items:[{id:'one',type:'gpu',u:1},{id:'two',type:'switch',u:10}]});
  assert.equal(free(p,'gpu',2),false);
  assert.equal(free(p,'gpu',2,'one'),true);
  assert.equal(free(p,'gpu',3,'one'),false);
  assert.equal(nextSlot(p,'gpu','one'),1);
  assert.equal(nextSlot(p,'gpu'),11);
  assert.equal(nextSlot(p,'patch'),9);
  assert.equal(nextSlot(preset('training'),'gpu'),null);
  assert.equal(nextSlot(preset('training'),'server'),3);
  for (const u of [-1,0,1.5,NaN,Infinity,'2',null]) assert.equal(free(p,'blank',u),false);
  assert.equal(free(p,'missing',11),false);
});
test('Invalid imports reject unknown equipment, collisions, overhangs and unsupported dimensions',()=>{
  for (const raw of [undefined,null,1,'',[],{},file({v:2}),file({v:'1'}),file({units:'42'}),file({units:44})]) invalid(raw);
  for (const items of [
    null,{},[null],['1'],[{}],[{type:'invalid',u:1}],[{type:'toString',u:1}],
    [{type:'__proto__',u:1}],[{type:'constructor',u:1}],[{type:['gpu'],u:1}],
    [{type:'server',u:42}],[{type:'switch',u:0}],[{type:'server',u:2.5}],
    [{type:'patch',u:'12'}],[{type:'gpu',u:1},{type:'server',u:8}],
    [{type:'patch',u:1},{type:'patch',u:1}],Array(43).fill({type:'blank',u:1})
  ])invalid(file({items}));
  const p=clean(file({units:48,items:[{type:'gpu',u:41}]}));
  assert.equal(totals(p).used,8);
});
test('Each environment input accepts its endpoints and rejects ambiguous or out-of-range values',()=>{
  for(const [field,[min,max]] of Object.entries(controls)){
    for(const endpoint of [min,max])assert.equal(clean(file({[field]:endpoint}))[field],endpoint);
    for(const bad of [undefined,null,String(min),min-.1,min-1,max+1,max-.5,NaN,Infinity,true])invalid(file({[field]:bad}));
  }
});
test('Import reconstructs trusted profiles and internal IDs while trimming project labels',()=>{
  const p=clean(file({name:' \tNorth\nHall  ',items:[{type:'gpu',u:1,id:'s',kw:0,h:1,name:'Changed'}],extra:45}));
  assert.equal(p.name,'North Hall');
  assert.deepEqual(p.items,[{type:'gpu',u:1,id:'n1'}]);
  assert.equal(rows(p)[0].kw,10.2);
  assert.equal(Object.hasOwn(p,'extra'),false);
  assert.equal(clean(file({name:' '.repeat(60)})).name,'My rack');
  assert.equal(clean(file({name:'A'.repeat(70)})).name.length,48);
});
test('Share links round-trip multilingual names, hardware, outage state and thermal scenario',()=>{
  const original={...preset('training'),name:'Étage 9 · 科研机房 ⚡',power:normalize({grid:false,feedA:false,elapsed:20}),fault:'pump'};
  const token=encode(original), raw=decode(token);
  assert.match(token,/^[A-Za-z0-9_-]+$/);
  assert.equal(raw.v,1);
  assert.ok(raw.items.every(item=>!Object.hasOwn(item,'id')));
  assert.deepEqual({...clean(raw),power:normalize(raw.power),fault:raw.fault},original);
  const full=file({units:48,items:Array.from({length:48},(_,i)=>({type:'blank',u:i+1}))});
  assert.equal(totals(clean(decode(encode(full)))).remaining,0);
});
test('Malformed and oversized links are rejected before use',()=>{
  for(const bad of ['',null,'+','ABC/','a b','%.','A','ab','A'.repeat(12001)])assert.throws(()=>decode(bad));
  const invalidToken=encode(file({items:[{type:'gpu',u:40}]}));
  invalid(decode(invalidToken));
});
test('CSV is deterministic, ordered top down and includes the exact rack totals',()=>{
  const p=preset('training');
  const original=structuredClone(p);
  const [headers,...entries]=inventory(p).trim().split('\r\n').map(s=>s.split(','));
  assert.equal(headers.length,6);
  assert.equal(entries.length,p.items.length);
  assert.ok(entries.every((row,i)=>row.length===6&&(i===0||Number(row[1])<Number(entries[i-1][1]))));
  for (const [column,value] of [[2,'used'],[3,'max'],[4,'load'],[5,'kg']]){
    near(entries.reduce((sum,r)=>sum+Number(r[column]),0),totals(p)[value]);
  }
  assert.deepEqual(p,original);
  assert.equal(inventory(preset('empty')).trim().split('\r\n').length,1);
});

test('Old rack links and compact v1 tuples both restore the same installation',()=>{
  const design=file({items:[{type:'switch',u:41},{type:'server',u:3}]});
  const legacy=Buffer.from(JSON.stringify(design)).toString('base64url');
  assert.deepEqual(clean(decode(legacy)),clean(decode(encode(design))));
});
test('Even a full 48U network study leaves space for a question in a forum response',()=>{
  const study=file({units:48,items:Array.from({length:48},(_,k)=>({type:'switch',u:k+1})),power:normalize(),fault:'utility',name:'Shared rack'});
  const text='https://odcmatrix.com/studio/rack.html#rack='+encode(study)+'&tab=thermal';
  assert.ok(text.length<1700);
  assert.equal(totals(clean(decode(encode(study)))).used,48);
});
