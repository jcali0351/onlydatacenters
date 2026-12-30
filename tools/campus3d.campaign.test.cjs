// Node built-ins only. Run with node tools/campus3d.campaign.test.cjs.
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"../cms/campus3d.js"),"utf8");
const model=source.slice(source.indexOf("  const PRESETS"),source.indexOf("  async function builder"));
const api=vm.runInNewContext(model+"\n({REGIONS,DISTRICTS,newDistrict,cityResume,cityBook,boardMove,incident,councilVote,creditEngineer,engineering,researchMove,milestones,saveSlot,campusQuote,firstBuild,gridTrial,campusWork,campusLedger})");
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
// An opening quote never builds equipment or spends a player's money.
// Compare the quoted balance and quarterly income to the existing ledger.
for(const id of Object.keys(REGIONS))for(const plan of [0,1])for(const deal of [0,1]){
  const state=start(id,deal,plan);
  assert.match(api.firstBuild(state).reason,/hearing/);
  assert.equal(councilVote(state,2),"");
  const quote=api.campusQuote(state);
  assert.ok(quote.reserve>=0);
  const before=JSON.stringify(state),order=api.firstBuild(state);
  assert.equal(JSON.stringify(state),before);
  assert.equal(order.reason,"");
  const built=order.draft;
  assert.equal(built.cash,quote.offers[deal].balance);
  assert.equal(cityBook(built).net,quote.offers[deal].net);
  assert.equal(cityBook(built).online,1);
  const stable=JSON.stringify(built),trip=api.gridTrial(built,5,true);
  assert.equal(trip.live,0);
  assert.equal(trip.lost,1);
  assert.equal(trip.short,quote.hall.mw);
  assert.equal(api.gridTrial(built,5,false).live,quote.hall.mw);
  assert.equal(api.gridTrial(built,6,true).lost,0);
  assert.equal(JSON.stringify(built),stable);
  const backup=clone(built);
  backup.lots[1]="gas";
  assert.equal(api.gridTrial(backup,5,true).lost,0);
  assert.equal(api.gridTrial(backup,5,true).supply,48);
  assert.equal(built.xp-state.xp,325);
  milestones(built);
  assert.equal(api.firstBuild(built),null);
  assert.deepEqual(clone(built),built);
  state.generation="atom";state.cash=1;
  const fail=api.firstBuild(state);
  assert.equal(fail.draft,null);
  assert.equal(state.cash,1);
  assert.equal(state.lots[5],"land");
  assert.equal(clone(state).generation,"atom");
  state.generation="invalid";
  assert.equal(clone(state).generation,undefined);
}
console.log("PASS: twelve opening budgets, financing, atomic construction and outage tests with and without backup generation");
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
  assert.ok(s.race.winner&&s.race.winner!==id);
  assert.equal(Object.values(s.race.rivals).filter(n=>n===100).length,1);
  assert.equal(s.race.finalEP,engineering(s));
  const result=JSON.stringify(s.race);ok(s,"quarter");assert.equal(JSON.stringify(s.race),result);
  const corrupt=clone(s);corrupt.race.rivals[s.race.winner]=101;
  assert.equal(clone(corrupt).phase,"plan");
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
    assert.equal(a.race.winner,id);
    assert.equal(a.race.finalEP,100);
    a.cash=0;ok(a,"buy",11);ok(a,"doze",11);ok(a,"hall",11);
    assert.equal(a.cash,0);assert.equal(cityBook(a).online,d.region.bid+1);
    assert.deepEqual(clone(a),a);assert.ok(researchMove(a,[2,0,1]));
  }
}
console.log("PASS: all six contracts, financing, payroll, hearings, incident outcomes, R&D, 100 EP and regional saves");
{
  const {damageStreet,streetIncident,streetAssets}=vm.runInNewContext(model+"\n({damageStreet,streetIncident,streetAssets})");
  assert.equal(streetAssets.length,32);
  for(const id of ["us","in","cn"]){
    const s=start(id);assert.equal(councilVote(s,2),"");
    const old={...s};delete old.broken;delete old.injuries;delete old.race;
    assert.deepEqual(clone(old),s);
    assert.equal(damageStreet(s,0),true);
    assert.equal(damageStreet(s,0),false);
    assert.equal(damageStreet(s,32),false);
    assert.deepEqual(clone(s),s);
    assert.equal(clone({...s,broken:[1,1]}).phase,"plan");
    const cash=s.cash;ok(s,"repair");
    assert.equal(s.cash,Math.round((cash-.08)*100)/100);
    assert.equal(s.broken.length,0);
    const xp=s.xp,prior=s.cash;
    assert.equal(streetIncident(s),true);assert.equal(streetIncident(s),false);
    assert.equal(s.cash,Math.max(0,+(prior-3).toFixed(2)));assert.equal(s.xp,xp-350);
    assert.deepEqual(clone(s),s);assert.equal(s.events.shift(),"injury");
    assert.ok(boardMove(s,"doze",5));assert.ok(boardMove(s,"dismantle",5));
    ok(s,"quarter");assert.equal(s.hold,0);assert.equal(s.injuries,1);
    const lot=s.sites[0];s.lots[lot]="hall";
    const before=s.cash;ok(s,"dismantle",lot);
    assert.equal(s.lots[lot],"land");assert.equal(s.cash,before);assert.equal(cityBook(s).halls,0);
    assert.ok(boardMove(s,"dismantle",lot));
    assert.deepEqual(clone(s),s);
  }
  console.log("PASS: street damage, repairs, injuries, lost capacity and pre-damage saves in three regions");
}

{
  const {campusWork,campusLedger}=api;
  for(const id of Object.keys(REGIONS))for(const power of ["grid","local"])for(const cool of ["liquid","dry"]){
    const s=newDistrict(id),mw=power==="local"&&cool==="dry"?241:250;
    const play=()=>assert.equal(campusWork(s,power,cool),"");
    assert.ok(campusWork(s,"solar","liquid"));assert.equal(s.phase,"plan");
    for(let n=0;n<4;n++){
      play();
      assert.equal(s.campus.step,1);assert.equal(cityBook(s).live,n*mw);
      assert.deepEqual(cityResume(JSON.stringify(s),id),s);
      s.hold=1;assert.ok(campusWork(s,power,cool));s.hold=0;
      play();assert.equal(s.campus.step,2);assert.equal(cityBook(s).live,n*mw);
      play();assert.equal(s.campus.step,0);assert.equal(s.campus.online,n+1);
      const ledger=campusLedger(s.campus);
      assert.ok(ledger.draw<=ledger.feed*(n+1));assert.equal(ledger.financed,(n+1)*ledger.perWing);
      assert.equal(cityBook(s).live,(n+1)*mw);assert.equal(s.quarter,n+1);assert.equal(s.won,n===3);
      assert.deepEqual(cityResume(JSON.stringify(s),id),s);
    }
    const final=JSON.stringify(s);assert.ok(campusWork(s,power,cool));assert.equal(final,JSON.stringify(s));
    const bad=JSON.parse(final);bad.campus.step=2;assert.equal(cityResume(JSON.stringify(bad),id).phase,"plan");
    const old=start(id);assert.ok(campusWork(old,power,cool));councilVote(old,0);
    const prior=old.lots.join();assert.equal(campusWork(old,power,cool),"");assert.equal(prior,old.lots.join());
    assert.equal(old.campus.flagship,false);assert.equal(milestones(old),false);
  }
  console.log("PASS: 12 hyperscale designs, 4 construction phases, power limits, permits, saves and existing districts");
}
