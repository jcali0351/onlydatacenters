// Node built-ins only. Run with node tools/campus3d.test.cjs.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const repo = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(repo,"cms/campus3d.js"),"utf8");
const records = JSON.parse(fs.readFileSync(path.join(repo,"data/site/ai.json"),"utf8"));
const model = source.slice(source.indexOf("  const PRESETS"), source.indexOf("  async function builder"));
const {computeSpecs, checkProject, SERVER_SPECS} = vm.runInNewContext(model+"\n({computeSpecs,checkProject,SERVER_SPECS})");
const design = {mw:250,basis:"it",halls:4,cooling:"evap",kv:345,temp:52,load:80,rate:10};
const example = computeSpecs(design);
assert.equal(example.itLoadMw,200);
assert.equal(example.pue,1.14);
assert.ok(Math.abs(example.gridMw-228)<1e-8);
assert.ok(Math.abs(example.cost-199728000)<1e-6);
assert.equal(example.waterGpd,1064000);
for(const row of records) {
  const mw=row.power_mw_planned || row.power_mw;
  if(!mw)continue;
  for(const temp of [-10,52,110])for(const cooling of ["air","evap","liquid"]) {
    const p={...design,mw,basis:"grid",load:100,temp,cooling};
    const sp=computeSpecs(p);
    assert.equal(sp.gridMw,mw);
    assert.ok(Math.abs(sp.itLoadMw*sp.pue-mw)<1e-8);
    assert.ok(sp.pue>=1 && sp.waterGpd>=0 && sp.cost>=0);
    checkProject({version:2,design:p,light:"golden",overlay:"power",layouts:[],hall:0});
  }
}
for (const n of [1,2,4,8])assert.equal(SERVER_SPECS["srv"+n+"u"].uHeight,n);
const rack={col:0,row:0,key:"0,0",type:"rack48liq",servers:Array.from({length:6},(_,i)=>({type:"srv8u",startU:1+i*8}))};
const sample={version:2,design,light:"night",overlay:"pbr",hall:0,layouts:[[0,{rails:["0,0"],cdus:[],trays:[],busways:[],containments:[],racks:[rack]}]]};
assert.equal(checkProject(sample),sample);
assert.throws(()=>checkProject({...sample,design:{...design,mw:-1}}));
rack.servers[5].startU=42;
assert.throws(()=>checkProject(sample));
rack.servers[5].startU=40;
assert.throws(()=>checkProject(sample));
console.log("PASS: model, rack sizes, import validation and "+records.length+" campus records");
