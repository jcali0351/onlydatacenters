// Review page only: starts Campaign, walks you up to Victor and supplies a stand-in quest system that forgets everything on reload.
const wait=f=>new Promise(r=>{const t=setInterval(()=>{const v=f();if(v){clearInterval(t);r(v)}},100)});
const d=await wait(()=>window.__demo?.camp&&window.__demo);
await wait(()=>d.scenery.done);
d.start("camp");d.camp.state.nextRaid=1e9;d.camp.state.fault=1e9;
const states={victor_case_cold_manifest:"AVAILABLE",victor_case_safe_passage:"AVAILABLE"};
if(!location.search.includes("quests=off"))d.camp.victorQuests={started:[],status:id=>states[id],start(id){if(states[id]!=="AVAILABLE")return false;this.started.push(id);states[id]="ACTIVE";return true}};
Object.assign(d.man,{x:-11,y:0,z:-36.2});
await wait(()=>!document.getElementById("victorShop").hidden); // he strolls past within a few seconds and stops
window.__ready=true;
