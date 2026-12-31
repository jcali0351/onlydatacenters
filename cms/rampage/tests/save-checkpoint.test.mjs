// Run with node --test tests/save-checkpoint.test.mjs. No player storage is used.
import assert from "node:assert/strict";
import test from "node:test";
import * as rules from "../gear.js";
import {startingSite} from "../campaign.js";
import {createSaves, CURRENT, LIVE, SLOT} from "../saves.js";
const original={...startingSite(),cash:456789,nextRaid:137,raids:2};
original.units.push(["pod",-9,-46,0,27],["power",-36,-52,1.571,27],["cool",-42,-52,.785,24]);
function session(){
  const state=new Map([[LIVE[0],JSON.stringify(original)]]);
  const storage={writes:0,getItem:k=>state.get(k)??null,removeItem:k=>state.delete(k),
    setItem(k,v){this.writes++;if(this.full)throw new Error("Quota");state.set(k,v)}};
  const create=()=>createSaves({storage,rules,startingSite});
  const saves=create(),gear=rules.createGear({storage:saves.character});
  gear.take(gear.make({kind:"helmet",l:1,r:0}));
  return {state,storage,saves,gear,create};
}
test("one checkpoint preserves the pre-upgrade reader and the full reward",()=>{
  const {state,storage,saves,gear,create}=session();
  assert.deepEqual(saves.site(),original);
  gear.gain(190);gear.note("jobs");
  const site={...original,cash:516789,contract:1};
  assert(saves.checkpoint(site,gear.state));assert.equal(storage.writes,1);
  assert.equal(state.get(LIVE[0]),JSON.stringify(original));
  const next=create(),g=rules.createGear({storage:next.character});
  assert(g.recall());assert.deepEqual(next.site(),site);
  assert.deepEqual([g.state.level,g.state.xp,g.state.record.jobs],[2,30,1]);
});
test("a site reset cannot re-import legacy data or delete a character or slot",()=>{
  const {state,saves,gear,create}=session();
  saves.checkpoint(original,gear.state);assert(saves.save(1));
  const slot=state.get(SLOT+1);
  assert(saves.resetSite(gear.state));assert.equal(create().site(),null);
  assert.deepEqual(JSON.parse(create().character.getItem()),gear.state);
  assert.equal(JSON.parse(JSON.parse(saves.text()).data[0]).units.length,4);
  assert(saves.fresh());assert.equal(create().live(),null);
  assert.equal(state.get(SLOT+1),slot);assert(saves.load(1));assert.deepEqual(create().site(),original);
});
test("corrupt files and slots cannot perform any writes",()=>{
  const {state,storage,saves,gear}=session();
  saves.checkpoint(original,gear.state);
  const q=JSON.parse(saves.text()),[s,c]=q.data;
  const cases=[null,[],[null,null],[null,c],[s,null],[s,"{}"],["{}",c],[s,'{"v":1}'],["bad",c],
    [JSON.stringify({...original,units:[["unknown",0,0,0,1]]}),c],
    [JSON.stringify({...original,units:[["pod",1,2]]}),c],
    [s,JSON.stringify({...gear.state,bag:[null]})],
    [s,JSON.stringify({...gear.state,level:101})],[s,JSON.stringify({...gear.state,record:{}})]];
  const before=state.get(CURRENT);
  for(const data of cases){
    const raw=JSON.stringify({...q,data});state.set(SLOT+2,raw);
    assert.equal(saves.restore(raw),false);assert.equal(saves.load(2),false);
    assert.equal(state.get(CURRENT),before);
  }
  assert.equal(storage.writes,1);
});
test("failed writes keep the last complete pair and the old site",()=>{
  const {storage,state,saves,gear}=session();
  saves.checkpoint(original,gear.state);
  const before=new Map(state),text=saves.text();
  storage.full=true;
  assert.equal(saves.checkpoint({...original,cash:3},gear.state),false);
  assert.equal(saves.resetSite(gear.state),false);assert.equal(saves.restore(text),false);
  assert.equal(saves.fresh(),false);assert.deepEqual(state,before);
});
test("all three independent slots and a portable copy survive reload",()=>{
  const {storage,gear,saves,create}=session();
  for(let i=0;i<3;i++){
    assert(saves.checkpoint({...original,cash:1000+i},gear.state));assert(saves.save(i));
  }
  const text=saves.text();
  for(let i=0;i<3;i++){assert(create().load(i));assert.equal(saves.site().cash,1000+i)}
  assert(saves.fresh());assert(create().restore(text));assert.equal(saves.site().cash,1002);
  assert.equal(storage.getItem(LIVE[0]),JSON.stringify(original));
});
