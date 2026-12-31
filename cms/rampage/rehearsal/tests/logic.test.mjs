// node cms/rampage/rehearsal/tests/logic.test.mjs : the stand-in progression rules, no browser needed
import assert from "node:assert/strict";import {createProgression,XP,FINISHES} from "../progression-standin.js";
const events=Array.from({length:300},(_,i)=>["robot","stalker","raider","drone","phase","boss","sprinter","tank"][i*7%8]),run=(seed,ev)=>{const p=createProgression({seed}),log=ev.map(e=>p.award(e));return[p,JSON.stringify([p.state(),log])]};let n=0;const t=(name,f)=>{f();n++;console.log("ok",name)};
t("same seed and events give the same result",()=>assert.equal(run(7,events)[1],run(7,events)[1]));
t("a different seed gives different loot",()=>assert.notEqual(run(7,events)[1],run(8,events)[1]));
t("snapshot and restore continue identically",()=>{const a=createProgression({seed:3});events.slice(0,50).forEach(e=>a.award(e));const s=a.snapshot(),b=createProgression({seed:99});b.restore(s);events.slice(50).forEach(e=>{a.award(e);b.award(e)});assert.equal(a.snapshot(),b.snapshot())});
t("total XP is the sum of the awards",()=>assert.equal(run(1,events)[0].state().total,events.reduce((a,e)=>a+XP[e],0)));
t("limits hold: 12 cells, 3 surges, no duplicate finishes",()=>{const p=createProgression({seed:5});for(const e of events){p.award(e);const s=p.state();assert(s.cells<=12&&s.surge<=3&&new Set(s.owned).size===s.owned.length&&s.xp<s.need)}});
t("surge cannot be used when empty",()=>{const p=createProgression({seed:1});assert.equal(p.useSurge(),true);assert.equal(p.useSurge(),false);assert.equal(p.state().surge,0)});
t("four cells make one surge, never fewer",()=>{const p=createProgression({seed:1});assert.equal(p.craftSurge(),false);p.useSurge();while(p.state().cells<4)p.award("raider");p.useSurge();const c=p.state();if(c.surge<3){assert.equal(p.craftSurge(),true);assert.equal(p.state().cells,c.cells-4)}});
t("only owned finishes can be equipped",()=>{const p=createProgression({seed:1});assert.equal(p.equip("royal"),false);assert.equal(p.equip("standard"),true);assert.equal(p.equip("nonsense"),false)});
t("unknown events award nothing",()=>{const p=createProgression({seed:1}),a=p.snapshot();assert.equal(p.award("nonsense").xp,0);assert.equal(p.snapshot(),a)});
t("every finish has a name",()=>assert(Object.values(FINISHES).every(f=>f[0])));
console.log(n+" passed");
