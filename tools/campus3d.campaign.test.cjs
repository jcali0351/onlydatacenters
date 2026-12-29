// Node built-ins only. Run with node tools/campus3d.campaign.test.cjs.
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"../cms/campus3d.js"),"utf8");
const model=source.slice(source.indexOf("  const PRESETS"),source.indexOf("  async function builder"));
const api=vm.runInNewContext(model+"\n({REGIONS,DISTRICTS,newDistrict,cityResume,cityBook,boardMove,incident,councilVote,creditEngineer,engineering,researchMove,milestones,saveSlot})");
const {REGIONS,DISTRICTS,newDistrict,cityResume,cityBook,boardMove,incident,councilVote,creditEngineer,engineering,researchMove,milestones,saveSlot}=api;
function ok(s,a,i){assert.equal(boardMove(s,a,i),"",a+" "+i);milestones(s);}
function start(id="us",deal=0,plan=0){
  const s=newDistrict(id);
  assert.ok(boardMove(s,"raise",0));s.phase="capital";s.plan=plan;
  assert.ok(boardMove(s,"raise",2));ok(s,"raise",deal);
  assert.equal(s.lots.filter(k=>k==="owned").length,2);
  assert.ok(boardMove(s,"doze",0));assert.ok(boardMove(s,"hall",6));
  ok(s,"doze",5);ok(s,"doze",6);
  assert.equal(s.hearings,1);assert.equal(s.events[0],"council");
  return s;
}
const clone=s=>cityResume(JSON.stringify(s),s.region);
assert.equal(new Set(Object.keys(REGIONS).map(saveSlot)).size,3);
assert.deepEqual(cityResume("null"),newDistrict());
assert.deepEqual(cityResume("oops","cn"),newDistrict("cn"));
assert.deepEqual(cityResume(JSON.stringify(start()),"in"),newDistrict("in"));
for(const patch of [{guards:-1},{xp:"bad"},{wagesPaid:-1},{lots:[]},{research:3},{events:["wrong"]},{age:"abundance"},{crew:100}]){
  assert.deepEqual(clone({...start(),...patch}),newDistrict());
}
{
  const s=start();assert.equal(councilVote(s,1),"");assert.equal(s.xp,145);
  assert.ok(boardMove(s,"gas",5));ok(s,"quarter");ok(s,"gas",5);
  ok(s,"hall",6);assert.ok(boardMove(s,"sell",5));ok(s,"hire",2);
  const cash=s.cash,net=cityBook(s).net;
  assert.equal(net,.324);ok(s,"quarter");assert.equal(s.wagesPaid,.48);
  assert.equal(s.cash,Number((cash+net).toFixed(4)));
  ok(s,"hire",4);assert.equal(cityBook(s).wages,.96);ok(s,"quarter");
  ok(s,"hire",0);ok(s,"quarter");assert.equal(s.wagesPaid,1.44);
  s.heat=75;incident(s,.003);assert.equal(s.events.length,0);
  incident(s,.82);assert.equal(s.events[0],"loss");
}
for(const [roll,event,xp,cost] of [[.007,"fatal",600,6],[.02,"assault",180,1.5],[.10,"deescalate",0,0]]){
  const s=start();assert.equal(councilVote(s,2),"");ok(s,"hire",4);
  s.heat=24;incident(s,roll);assert.equal(s.events.length,0);
  s.heat=25;
  const before=clone(s);incident(s,roll);
  assert.equal(s.events[0],event);
  assert.equal(s.xp,before.xp-xp);assert.equal(s.cash,before.cash-cost);
  assert.equal(s.guards,xp?0:4);assert.equal(s.hold,xp?1:0);
  assert.deepEqual(clone(s),s);incident(s,.003);assert.equal(s.events.length,1);
  if(xp){
    s.events.shift();assert.ok(boardMove(s,"hire",2));assert.ok(boardMove(s,"wind",5));
    ok(s,"quarter");ok(s,"hire",2);ok(s,"wind",5);
  }
}
for(const id of Object.keys(REGIONS)){
  const d=DISTRICTS[id],s=start(id,1);councilVote(s,0);assert.equal(s.parks,1);
  ok(s,d.region.source,5);ok(s,"hall",6);
  assert.equal(cityBook(s).supply,d.sources[d.region.source].mw);
  assert.equal(cityBook(s).stake,100);assert.equal(cityBook(s).due,d.region.rate);
  for(let i=0;i<24;i++)ok(s,"quarter");
  assert.equal(cityBook(s).due,0);assert.deepEqual(clone(s),s);
  const test=start(id);councilVote(test,2);ok(test,"hire",4);test.cash=0;
  const snapshot=JSON.stringify(test);
  assert.ok(boardMove(test,"quarter"));assert.equal(JSON.stringify(test),snapshot);
  for(const plan of [0,1]){
    const a=start(id,0,plan);councilVote(a,0);
    assert.equal(cityBook(a).stake,100-d.region.stake);
    ok(a,"raise",1);ok(a,"raise",2);assert.ok(boardMove(a,"raise",2));
    ok(a,plan?"atom":"gas",5);ok(a,"hall",6);
    assert.equal(engineering(a),20);assert.ok(researchMove(a,[1]));
    assert.equal(creditEngineer(a,1),true);assert.equal(creditEngineer(a,1),false);
    const cash=a.cash;assert.ok(researchMove(a,[0]));assert.equal(a.cash,cash);
    assert.equal(researchMove(a,[1]),"");assert.equal(engineering(a),40);
    creditEngineer(a,3);assert.equal(researchMove(a,[2]),"");
    assert.ok(researchMove(a,[2,0,1]));assert.equal(engineering(a),70);
    for(let i=0;i<d.region.bid-1;i++){
      ok(a,"buy",i);ok(a,"doze",i);
      if(a.events.length)assert.equal(councilVote(a,0),"");
      if(a.cash<d.bids[plan].cost+3)ok(a,"raise",0);
      ok(a,"hall",i);
    }
    assert.ok(a.won);assert.equal(engineering(a),80);
    assert.ok(researchMove(a,[2,1,0]));assert.equal(researchMove(a,[2,0,1]),"");
    assert.equal(engineering(a),100);assert.equal(a.age,"abundance");
    a.cash=0;ok(a,"buy",11);ok(a,"doze",11);ok(a,"hall",11);
    assert.equal(a.cash,0);assert.equal(cityBook(a).online,d.region.bid+1);
    assert.deepEqual(clone(a),a);assert.ok(researchMove(a,[2,0,1]));
  }
}
console.log("PASS: all six contracts, financing, payroll, hearings, incident outcomes, R&D, 100 EP and regional saves");
