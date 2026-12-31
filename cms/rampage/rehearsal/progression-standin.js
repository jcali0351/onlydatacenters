// STAND-IN for the Progression Lab, written from its summary only. Swap this file for an adapter with the
// same shape: createProgression({seed}) -> {state(),award(event),useSurge(),equip(id),snapshot(),restore(s)}
// Abstract points and items. Same seed and same events always give the same result. Nothing is saved.
export const FINISHES={standard:["Standard",null],ember:["Ember",0xff8a4a],glacier:["Glacier",0x8fd4ff],circuit:["Circuit",0x74f0a4],royal:["Royal",0xb79bff]};
export const XP={raider:15,drone:20,stalker:40,sprinter:40,robot:60,tank:200,phase:80,boss:500};
const DROPS=[["scrap",46],["cell",30],["surge",8],["ember",5],["glacier",5],["circuit",4],["royal",2]],MAX_CELLS=12,MAX_SURGE=3;
export function createProgression({seed=2027}={}){
  let s={seed:seed>>>0,roll:seed>>>0,level:1,xp:0,total:0,scrap:0,cells:0,surge:1,owned:["standard"],finish:"standard",awards:0};
  const random=()=>{s.roll=(s.roll+0x6D2B79F5)>>>0;let t=s.roll;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296},need=l=>80+l*60;
  function drop(){let r=random()*100;for(const[id,w]of DROPS)if((r-=w)<0)return id;return"scrap"}
  function take(id){
    if(id==="scrap"){const n=1+Math.floor(random()*4);s.scrap+=n;return{id,text:"+"+n+" scrap"}}
    if(id==="cell"){if(s.cells>=MAX_CELLS){s.scrap+=2;return{id:"scrap",text:"Cells full, +2 scrap"}}s.cells++;return{id,text:"+1 energy cell"}}
    if(id==="surge"){if(s.surge>=MAX_SURGE){s.cells=Math.min(MAX_CELLS,s.cells+2);return{id:"cell",text:"Surge full, +2 cells"}}s.surge++;return{id,text:"+1 Sky Surge"}}
    if(s.owned.includes(id)){s.scrap+=5;return{id:"scrap",text:"Duplicate finish, +5 scrap"}}s.owned.push(id);return{id,text:FINISHES[id][0]+" finish unlocked"};
  }
  return{standin:true,need:()=>need(s.level),
    state:()=>({...s,owned:[...s.owned],need:need(s.level)}),
    award(kind){const xp=XP[kind];if(!xp)return{xp:0,levels:0,loot:[]};s.awards++;s.xp+=xp;s.total+=xp;let levels=0;while(s.xp>=need(s.level)){s.xp-=need(s.level);s.level++;levels++;s.surge=Math.min(MAX_SURGE,s.surge+1)}const loot=[];if(kind!=="phase")for(let i=0;i<(kind==="boss"?4:1);i++)loot.push(take(drop()));return{xp,levels,loot}},
    useSurge(){if(s.surge<1)return false;s.surge--;return true},
    craftSurge(){if(s.cells<4||s.surge>=MAX_SURGE)return false;s.cells-=4;s.surge++;return true},
    equip(id){if(!s.owned.includes(id))return false;s.finish=id;return true},
    snapshot:()=>JSON.stringify(s),restore(t){s=JSON.parse(t)}};
}
