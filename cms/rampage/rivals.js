// The race. Three rival companies each run a data center in a far corner of the map. They grow, send raids by road, and
// work toward AGI, and so do you. The first to finish wins. You can wreck a rival, or walk into its yard and take it over.
export const RIVALS=[
  {id:0,name:"Bureau Nine Cloud",short:"Bureau Nine",x:-132,z:40,color:"#6fb7ff",paint:[0xd8dde2,0x1d2a3a,0x3f7fc0],core:46,pace:.0135,start:3,crew:["agent","agent","officer","drone","marksman","riot","bomber"],rides:["suv"],gate:[-132,1]},
  {id:1,name:"Overlord Systems",short:"Overlord",x:0,z:212,color:"#ff6a5a",paint:[0x3a4048,0x8e1f1a,0xd23b2a],core:70,pace:.0185,start:6,crew:["robot","sprinter","hound","stalker","mite","gunner","scrap"],rides:["truck"],gate:[0,168]},
  {id:2,name:"Backlot Compute",short:"Backlot",x:132,z:168,color:"#ffb347",paint:[0xb9a27c,0x6a4a2c,0xd08a2a],core:34,pace:.0105,start:1,crew:["raider","rioter","rusher","pyro","rocketeer","costume"],rides:["van"],gate:[132,124]}];
const SAVE_KEYS=["agi","power","down","taken"],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function createRivals(g){
  const{gear,C,S,foes,man,spawn,say,cue,explode,reward,solid,money,touch,convoy,crowd,pick,crewOf,bonus}=g,R=(a,b)=>a+Math.random()*(b-a);
  const me={agi:0},list=RIVALS.map(v=>({v,agi:v.start,power:1,down:0,taken:0,guard:0,calm:0,hold:0,seen:0,core:v.coreAt,warned:0,doom:0}));let on=false,finished="",clock=0,raids=0;
  const parts=v=>S.slice(v.from,v.to),halls=v=>parts(v).filter(s=>s.type==="rival"),live=q=>!q.down&&!q.taken,near=q=>Math.hypot(man.x-q.v.x,man.z-q.v.z);
  const L=()=>gear.state.level;
  function begin(saved){on=true;finished="";raids=0;me.agi=clamp(+saved?.me||0,0,99.9);list.forEach((q,i)=>{const s=saved?.list?.[i];Object.assign(q,{agi:q.v.start,power:1,down:0,taken:0,guard:garrison(q),calm:0,hold:0,seen:0,warned:0,doom:0});if(s)for(const k of SAVE_KEYS)if(Number.isFinite(s[k]))q[k]=clamp(s[k],0,k==="power"?20:k==="down"?600:k==="taken"?1:99.9);if(q.down)ruin(q)})}
  const save=()=>({me:+me.agi.toFixed(3),list:list.map(q=>({agi:+q.agi.toFixed(3),power:+q.power.toFixed(2),down:Math.round(q.down),taken:q.taken}))});
  const garrison=q=>Math.round((touch?5:9)+q.power*2);
  function ruin(q){for(const s of parts(q.v))for(const i of s.ids)if(C[i].alive&&(s.type==="core"||Math.random()<.5))g.crush(i)}
  function rebuild(q){for(const s of parts(q.v)){for(const i of s.ids)if(!C[i].alive)g.mend(i);s.gone=0;s.down=false}g.dirty()}
  // ------------------------------------------------------------ where everyone stands
  function step(dt,served){if(!on)return;clock+=dt;const slow=1-bonus().slow/100;
    me.agi+=dt*(served*.0008+list.filter(q=>q.taken).length*.0045);
    for(const q of list){const v=q.v;
      if(q.taken){g.income(12*(1+bonus().branch/100)*dt);if(bonus().special.has("crates")&&(q.crate=(q.crate||240)-dt)<0){q.crate=240;reward(3,-41,gear.crate(L(),.8));say("Supply crate from "+v.short)}continue}
      if(q.down){if((q.down-=dt)<=0){q.down=0;q.power=Math.max(1,q.power*.7)+.5;q.guard=garrison(q);rebuild(q);say(v.short+" is back in business")}continue}
      q.power=Math.min(14,q.power+dt*.0042*slow);q.agi+=dt*v.pace*slow*(.75+q.power*.09)*(q.doom?0:1);
      if(q.agi>=80&&!q.warned){q.warned=1;say(v.short+" is close to AGI. Hit their core");cue("alarm")}
      if(q.agi>=100&&!q.doom){q.doom=180;q.agi=100;say(v.short+"'s AGI goes online in 3 minutes. Destroy the core");cue("alarm")}
      if(q.doom&&(q.doom-=dt)<=0){finish("lost",q)}
      const hs=halls(v),gone=hs.reduce((n,s)=>n+s.gone,0)/hs.reduce((n,s)=>n+s.value,0),core=C[q.core];if(!core.alive||gone>.55){beaten(q);continue}
      defend(q,dt)}
    if(me.agi>=100&&!finished)finish("won")}
  function beaten(q){const v=q.v;q.down=330;q.agi=Math.max(0,Math.min(q.agi,99)-18);q.doom=0;q.warned=q.agi>=80?1:0;gear.note("rivals");const cash=g.pay(150000+q.power*30000);g.xp(400+60*q.power);say(v.short+" destroyed: +"+money(cash)+". Their AGI work is set back");
    for(let k=0;k<(touch?3:7);k++)setTimeout(()=>g.running()&&explode(v.x+R(-20,20),R(1,5),v.z+R(-10,20),R(4,7)),k*330);for(let k=0;k<3;k++)reward(v.x+R(-5,5),v.z-14+R(-3,3),gear.crate(L()+2,1.3));for(const f of foes)if(f.on&&!f.dead&&f.home===q)f.home=null;me.agi=Math.min(99.9,me.agi+3)}
  function capture(q){const v=q.v;q.taken=1;q.doom=0;const share=q.agi*.22;me.agi=Math.min(99.9,me.agi+share);q.agi=0;gear.note("taken");g.xp(500+70*q.power);reward(v.x+4,v.z-16,gear.crate(L()+2,1.6));say(v.short+" is yours: its power and "+share.toFixed(0)+"% of AGI research");cue("legend")}
  // People come out of the buildings when you turn up, until there is nobody left to send.
  function defend(q,dt){const v=q.v,d=near(q);if(d>88){q.hold=0;q.guard=Math.min(garrison(q),q.guard+dt*.05);return}
    if(!q.seen||clock-q.seen>40)say(v.name+". "+Math.ceil(q.guard)+" guards");q.seen=clock;
    const here=foes.filter(f=>f.on&&!f.dead&&f.home===q).length;if((q.calm-=dt)<0&&q.guard>=1&&here<(touch?5:11)&&foes.filter(f=>f.on&&!f.dead).length<crowd){q.calm=R(.7,1.7);const side=pick([-1,1]),x=v.x+side*18.5+R(-9,9),z=v.z+3.5,t=crewOf(pick(v.crew));if(!solid(x,z,0,.7)){const f=spawn(t,x,z);if(f){f.home=q;f.goal=null;q.guard--}}}
    // the ring in the yard: stand in it with the guards gone and the site is yours
    const ring=Math.hypot(man.x-v.x,man.z-(v.z-8))<9.5&&!g.driving();if(q.guard<1&&!here){if(ring){q.hold+=dt*(bonus().special.has("hack")?2:1);if(q.hold>=8)capture(q)}else q.hold=Math.max(0,q.hold-dt*.5)}else q.hold=0}
  // ------------------------------------------------------------ raids set out from whoever is strongest and still standing
  function sender(){const a=list.filter(live);if(!a.length)return null;let t=a.reduce((n,q)=>n+q.power,0)*Math.random();for(const q of a)if((t-=q.power)<0)return q;return a[0]}
  function finish(how,q){finished=how;g.ending(how,q?.v)}
  function hint(){for(const q of list)if(live(q)&&near(q)<30&&q.guard<1){if(q.hold>0)return"Taking over "+q.v.short+": "+Math.min(100,Math.round(q.hold/8*100))+"%";if(!foes.some(f=>f.on&&!f.dead&&f.home===q))return"Stand in the ring to take over, or destroy the core"}return""}
  const standing=()=>[{name:"You",agi:me.agi,color:"#54e0a0",you:1},...list.map(q=>({name:q.v.short,agi:q.agi,color:q.v.color,state:q.taken?"Yours":q.down?"Back in "+Math.ceil(q.down/60)+" min":q.doom?"Online in "+Math.ceil(q.doom)+"s":""}))].sort((a,b)=>b.agi-a.agi);
  return{list,me,begin,step,save,sender,standing,hint,live,near,get finished(){return finished},again(){finished="";for(const q of list){q.doom=0;q.agi=Math.min(q.agi,70)}me.agi=Math.min(me.agi,99)},retry(){finished=""},trespass:()=>list.some(q=>!q.taken&&near(q)<48),stop(){on=false},
    map(c,k){for(const q of list){c.fillStyle=q.taken?"#54e0a0":q.down?"#6a4a3c":q.v.color;c.beginPath();c.arc(q.v.x*k,q.v.z*k,7,0,7);c.fill();c.fillStyle="#08131b";c.beginPath();c.arc(q.v.x*k,q.v.z*k,3,0,7);c.fill()}}};
}
