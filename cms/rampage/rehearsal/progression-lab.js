// Connects the rehearsal to the Progression Lab's own rules. labs/progression-engine.js is that lab's engine.js, byte for
// byte, and every point, level, item and price comes from it. This file only decides which game event asks for what.
import * as raw from "./labs/progression-engine.js";
export const E=raw.default??globalThis.TDProgression;
// How many of the lab's pickups each event collects, in the lab's own field order. These counts are the rehearsal's, not the lab's.
export const PICKUPS={mite:1,rusher:1,rocketeer:2,agent:2,marksman:2,bomber:2,hound:2,gunner:3,spider:1,raider:1,drone:1,stalker:2,sprinter:2,robot:3,tank:5,phase:4,boss:8};
export function createProgression({seed=2027,fresh=false}={}){
  let s=E.fresh(seed);const res={energy:"energy",credit:"salvage",shards:"core shards"};
  const act=(cmd,p)=>{const r=E.action(s,cmd,p);if(r.ok)s=r.state;return r};
  function pick(only){ // next open pickup that fits; move to the next field when nothing else does
    for(let tries=0;tries<2;tries++){const room=s.inventory.length<E.CAP,p=E.field(s).find(x=>!x.done&&(only?x.kind!=="item"||s.field===0:x.kind!=="item"||room));if(p){const r=act("collect",{index:p.index});return r.ok?p.kind==="item"?{id:p.id,item:true,tier:E.C[p.id].tier,text:E.C[p.id].name}:{id:p.kind,text:"+"+p.amount+" "+res[p.kind]}:null}if(!act("advance").ok)return null}return null}
  // The rehearsal opens on a part-played profile, reached only through the lab's own actions, so Sky Surge (level 5) can be earned mid-fight.
  if(!fresh)while(s.xp<250&&pick(true));
  return{engine:E,snapshot:()=>JSON.stringify(s),restore(t){const r=E.load(t);s=r.state;return r.warning},raw:()=>E.deep(s),act,
    state(){const i=E.info(s),main=E.get(s,s.loadout.primary),skin=main?.skin?E.get(s,main.skin).id:null;return{level:i.lv,xp:s.xp,next:i.next??null,percent:i.percent,energy:s.energy,salvage:s.credit,shards:s.shards,vault:s.inventory.length,finish:skin,rating:E.SLOTS.reduce((n,k)=>n+E.rating(s,s.loadout[k]),0),field:s.field+1,turn:s.turn}},
    award(kind){const n=PICKUPS[kind];if(!n)return{xp:0,levels:0,loot:[]};const xp=s.xp,lv=E.level(xp),loot=[];for(let i=0;i<n;i++){const p=pick();if(p)loot.push(p)}return{xp:s.xp-xp,levels:E.level(s.xp)-lv,loot}},
    sky(){const lv=E.level(s.xp),wait=Math.max(0,s.skyReadyAt-s.turn);return{ready:lv>=5&&!wait&&s.energy>=4,locked:lv<5,wait,short:s.energy<4}},
    useSurge:()=>act("sky").ok};
}
