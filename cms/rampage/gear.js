// The character: levels, skills, gear and loot. Rules only, no drawing, so it can be tested on its own.
// Every number is an arcade setting. An item is plain data: {u id, k kind, r rarity, l level, a [[stat,value]...], x special, n name, new, lock}.
export const RARITY=[{name:"Common",color:"#aebccb",mult:1,lines:1},{name:"Uncommon",color:"#5fd38a",mult:1.18,lines:2},{name:"Rare",color:"#4fa8ff",mult:1.4,lines:3},{name:"Epic",color:"#bd7bff",mult:1.68,lines:4},{name:"Legendary",color:"#ffb52e",mult:2,lines:4}];
export const STATS={
  dmg:{name:"Damage",pct:1,base:5},rate:{name:"Fire rate",pct:1,base:3},reload:{name:"Reload speed",pct:1,base:6},mag:{name:"Magazine",pct:1,base:8},crit:{name:"Critical chance",pct:1,base:2},critd:{name:"Critical damage",pct:1,base:10},boom:{name:"Blast size",pct:1,base:4},
  hp:{name:"Health",base:8},armor:{name:"Armor",pct:1,base:1.8},regen:{name:"Recovery",pct:1,base:12},speed:{name:"Move speed",pct:1,base:1.6},
  luck:{name:"Loot luck",pct:1,base:6},cash:{name:"Cash earned",pct:1,base:4},xp:{name:"Experience",pct:1,base:4},build:{name:"Building cost",pct:1,base:2.4,minus:1},repair:{name:"Repair speed",pct:1,base:9},unit:{name:"Unit strength",pct:1,base:7},sentry:{name:"Sentry damage",pct:1,base:8},
  // these come from talents only
  heavy:{name:"Heavy weapon damage",pct:1,base:5},flak:{name:"Explosion protection",pct:1,base:4},heal:{name:"Health per kill",base:1},ammo:{name:"Chance of a free shot",pct:1,base:3},raider:{name:"Damage at rival sites",pct:1,base:5},bounty:{name:"Cash from kills",pct:1,base:6},
  reach:{name:"Tool reach",pct:1,base:10},rise:{name:"Build speed",pct:1,base:15},dense:{name:"Server pod output",pct:1,base:4},plant:{name:"Power and cooling output",pct:1,base:4},srange:{name:"Sentry range",pct:1,base:4},srate:{name:"Sentry fire rate",pct:1,base:5},wall:{name:"Barrier strength",pct:1,base:20},warn:{name:"Time between raids",pct:1,base:5},pay:{name:"Contract pay",pct:1,base:6},parts:{name:"Scrap found",pct:1,base:10},branch:{name:"Income from taken sites",pct:1,base:10},slow:{name:"Slower rival growth",pct:1,base:5}};
// guns: index into the weapon table, in rack order
export const GUN_NAMES=["M4 carbine","AK-47","MP5","Desert Eagle","Shotgun","M249 SAW","M240","M2 .50 cal","SMAW launcher","Flamethrower"];
export const KINDS={
  helmet:{name:"Helmet",slot:"helmet",main:"armor",pool:["crit","hp","xp","luck","regen"],w:9},vest:{name:"Body vest",slot:"vest",main:"hp",pool:["armor","regen","mag","cash","boom"],w:9},gloves:{name:"Gloves",slot:"gloves",main:"reload",pool:["rate","crit","critd","repair","dmg"],w:9},
  boots:{name:"Boots",slot:"boots",main:"speed",pool:["armor","hp","regen","luck"],w:9},pack:{name:"Field pack",slot:"pack",main:"mag",pool:["build","repair","unit","cash","luck","hp"],w:9},gadget:{name:"Site radio",slot:"gadget",main:"luck",pool:["xp","build","sentry","crit","boom","dmg"],w:8}};
GUN_NAMES.forEach((name,i)=>KINDS["gun"+i]={name,slot:"gun"+i,gun:i,main:"dmg",pool:i===8?["boom","reload","mag","critd"]:i===9?["mag","rate","critd","reload"]:["rate","reload","mag","crit","critd"],w:[6,6,6,5,5,4,4,2.5,2.5,2.5][i]});
export const ARMOR=["helmet","vest","gloves","boots","pack","gadget"];
const ADJ={dmg:"Heavy",rate:"Quick",reload:"Smooth",mag:"Deep",crit:"Keen",critd:"Brutal",boom:"Loud",hp:"Solid",armor:"Reinforced",regen:"Steady",speed:"Light",luck:"Lucky",cash:"Profitable",xp:"Veteran",build:"Thrifty",repair:"Handy",unit:"Sturdy",sentry:"Watchful"};
export const SPECIALS={leech:"Every kill heals you",refill:"Every kill puts rounds back in the magazine",arc:"Critical hits jump to another enemy nearby",twin:"One shot in eight fires twice",bulwark:"Explosions do half damage to you",magnet:"Loot comes to you from far away",laststand:"Recover five times faster below a third of your health",dividend:"Kills earn twice the cash"};
const LEGENDS=[["gun0","refill","Hot Standby"],["gun1","leech","Night Shift"],["gun2","twin","Dual Feed"],["gun3","arc","Breaker Trip"],["gun4","leech","Load Shedder"],["gun5","refill","Five Nines"],["gun6","twin","Redundant Pair"],["gun7","arc","Transformer"],["gun8","dividend","Rapid Unscheduled Downtime"],["gun9","leech","Thermal Runaway"],
  ["helmet","arc","Root Access"],["vest","bulwark","Blast Door"],["vest","laststand","Failover"],["gloves","refill","Hot Swap"],["boots","laststand","Cold Boot"],["pack","magnet","Cable Management"],["gadget","dividend","Insider Feed"],["gadget","magnet","Packet Sniffer"]];
// Two profiles on one character, each with its own talent tree. Every level gives one point to each profile.
// A talent: name, what one rank does (s) or a special (x), branch b, tier t (0-5), column c (0-2), ranks m, and what must be learned first (r).
// Tier t opens once five points per tier are in that branch.
export const PROFILES={
  security:{name:"Security",note:"Guns, armor and staying alive",branches:[["Assault","Hit harder and faster"],["Bulwark","Take more, recover sooner"],["Operator","Move, scavenge, demolish"]]},
  engineer:{name:"Engineer",note:"Building, repairing and earning",branches:[["Infrastructure","Bigger, sturdier, cheaper"],["Defense grid","Sentries and barriers"],["Operations","Money, scrap and takeovers"]]}};
const T=(p,b,t,c,m,name,note,s,r,x)=>({p,b,t,c,m,name,note,s,r:r?[].concat(r):[],x});
export const TALENTS={
  force:T("security",0,0,1,5,"Firepower","+2.5% damage",{dmg:2.5}),
  hands:T("security",0,1,0,5,"Fast hands","+4% reload speed",{reload:4},"force"),drill:T("security",0,1,2,5,"Trigger drill","+1.5% fire rate",{rate:1.5},"force"),
  eye:T("security",0,2,0,5,"Sharp eye","+1.5% critical chance",{crit:1.5},"hands"),pouch:T("security",0,2,2,5,"Deep pockets","+6% magazine size",{mag:6},"drill"),
  hunter:T("security",0,3,1,1,"Finisher","+40% damage to anyone below a third of their health",null,["eye","pouch"],"hunter"),
  weak:T("security",0,4,0,5,"Weak points","+8% critical damage",{critd:8},"hunter"),heavy:T("security",0,4,2,5,"Heavy weapons","+5% damage with the M249, M240, .50 cal and launcher",{heavy:5},"hunter"),
  storm:T("security",0,5,1,1,"Hot streak","Each kill adds 4% fire rate for six seconds, up to 40%",null,["weak","heavy"],"storm"),
  grit:T("security",1,0,1,5,"Toughness","+7 health",{hp:7}),
  guard:T("security",1,1,0,5,"Plating","+1.2% armor",{armor:1.2},"grit"),dress:T("security",1,1,2,5,"Field dressing","+15% recovery",{regen:15},"grit"),
  flak:T("security",1,2,0,5,"Flak lining","-6% damage from explosions",{flak:6},"guard"),adren:T("security",1,2,2,5,"Adrenaline","Each kill gives back 1 health",{heal:1},"dress"),
  wind:T("security",1,3,1,1,"Second wind","Once a minute, going down puts you back on half health instead",null,["flak","adren"],"wind"),
  bulk2:T("security",1,4,0,5,"Built like a rack","+10 health",{hp:10},"wind"),plate2:T("security",1,4,2,5,"Layered plates","+1.5% armor",{armor:1.5},"wind"),
  stand:T("security",1,5,1,1,"Last stand","Below a third of your health you recover five times faster and take a third less damage",null,["bulk2","plate2"],"laststand"),
  pace:T("security",2,0,1,5,"Footwork","+1.5% move speed",{speed:1.5}),
  nose:T("security",2,1,0,5,"Nose for loot","+5% loot luck",{luck:5},"pace"),study:T("security",2,1,2,5,"Field notes","+3% experience",{xp:3},"pace"),
  saver:T("security",2,2,0,5,"Ammo saver","+3% chance a shot costs nothing",{ammo:3},"nose"),charge:T("security",2,2,2,5,"Bigger charges","+3% blast size",{boom:3},"study"),
  magnet:T("security",2,3,1,1,"Magnet","Loot comes to you from far away",null,["saver","charge"],"magnet"),
  bounty:T("security",2,4,0,5,"Bounty hunter","+8% cash from kills",{bounty:8},"magnet"),raider:T("security",2,4,2,5,"Trespasser","+5% damage at rival data centers",{raider:5},"magnet"),
  chain:T("security",2,5,1,1,"Chain reaction","Enemies you finish with a blast go off too",null,["bounty","raider"],"chain"),
  craft:T("engineer",0,0,1,5,"Procurement","-2% building cost",{build:2}),
  weld:T("engineer",0,1,0,5,"Welding","+12% repair speed",{repair:12},"craft"),harden:T("engineer",0,1,2,5,"Hardening","+8% unit strength",{unit:8},"craft"),
  reach:T("engineer",0,2,0,5,"Long lead","+8% tool reach",{reach:8},"weld"),rise:T("engineer",0,2,2,5,"Prefab","+15% build speed",{rise:15},"harden"),
  auto:T("engineer",0,3,1,1,"Self-healing","Faults clear by themselves after 20 seconds",null,["reach","rise"],"auto"),
  dense:T("engineer",0,4,0,5,"Dense racks","+4% server pod output",{dense:4},"auto"),plant:T("engineer",0,4,2,5,"Efficient plant","+4% power and cooling",{plant:4},"auto"),
  over:T("engineer",0,5,1,1,"Overclock","Every server pod sells a quarter more",null,["dense","plant"],"over"),
  gunnery:T("engineer",1,0,1,5,"Sentry tuning","+8% sentry damage",{sentry:8}),
  optics:T("engineer",1,1,0,5,"Better optics","+4% sentry range",{srange:4},"gunnery"),servo:T("engineer",1,1,2,5,"Fast servos","+5% sentry fire rate",{srate:5},"gunnery"),
  concrete:T("engineer",1,2,0,5,"Poured concrete","+20% barrier strength",{wall:20},"optics"),armorer:T("engineer",1,2,2,5,"Armored mounts","+6% unit strength",{unit:6},"servo"),
  bulk:T("engineer",1,3,1,1,"Bulk order","Sentry guns and barriers cost half",null,["concrete","armorer"],"bulk"),
  tracer:T("engineer",1,4,0,5,"Tracer rounds","+10% sentry damage",{sentry:10},"bulk"),warn:T("engineer",1,4,2,5,"Early warning","+5% time between raids",{warn:5},"bulk"),
  twinb:T("engineer",1,5,1,1,"Twin barrels","Sentry guns fire two rounds at once",null,["tracer","warn"],"twinb"),
  sales:T("engineer",2,0,1,5,"Sales","+3% cash earned",{cash:3}),
  law:T("engineer",2,1,0,5,"Contract law","+8% contract pay",{pay:8},"sales"),parts:T("engineer",2,1,2,5,"Spare parts","+10% scrap found",{parts:10},"sales"),
  smear:T("engineer",2,2,0,5,"Bad press","Rivals grow 5% slower",{slow:5},"law"),audit:T("engineer",2,2,2,5,"Inventory audit","+4% loot luck, +2% experience",{luck:4,xp:2},"parts"),
  hack:T("engineer",2,3,1,1,"Back door","Take over a rival data center in half the time",null,["smear","audit"],"hack"),
  branch:T("engineer",2,4,0,5,"Franchise","+10% income from sites you take over",{branch:10},"hack"),margin:T("engineer",2,4,2,5,"Fat margins","+4% cash earned",{cash:4},"hack"),
  dividend:T("engineer",2,5,1,1,"Hostile takeover","Sites you take over send you a supply crate every four minutes",null,["branch","margin"],"crates")};
export const TIER=5; // points a branch needs for each further tier
export const CAP=48,MAXLEVEL=100,need=l=>Math.round(120+40*l**1.25);
// What each profile keeps count of
export const RECORD={security:{kills:"Enemies down",crits:"Critical hits",shots:"Shots fired",hits:"Shots on target",raids:"Raids beaten",rivals:"Rival sites destroyed",downs:"Times knocked down",loot:"Items found"},engineer:{built:"Units built",fixed:"Faults fixed",panels:"Panels rebuilt",jobs:"Contracts done",taken:"Rival sites taken over",peak:"Most MW served",earned:"Money earned",time:"Minutes on site"}};
// what each enemy is worth: experience, chance of gear, chance of small pickups, how far the rarity roll is pushed
export const BOUNTY={mite:[6,.02,.12,0],rioter:[14,.07,.3,0],raider:[18,.10,.35,0],drone:[16,.07,.25,0],rusher:[22,.13,.35,0],agent:[24,.14,.38,.1],stalker:[24,.12,.3,0],hound:[26,.13,.3,0],rocketeer:[30,.17,.4,.15],sprinter:[28,.15,.3,.1],scrap:[34,.18,.4,.1],marksman:[38,.22,.4,.25],bomber:[36,.2,.4,.2],pyro:[42,.25,.45,.25],robot:[48,.26,.5,.25],riot:[70,.38,.6,.45],gunner:[85,.45,.7,.55],tank:[320,1,1,1.4],boss:[420,1,1,2]};
const clean=(v,d=0)=>Number.isFinite(v)?v:d,cap=(x,a,b)=>Math.max(a,Math.min(b,x));

export function createGear({random=Math.random,save="odc.total-demolition.character.v1",storage}={}){
  const R=(a=1,b)=>b===undefined?random()*a:a+random()*(b-a),pick=a=>a[random()*a.length|0];
  const fresh=()=>({v:1,level:1,xp:0,points:{security:0,engineer:0},skills:Object.fromEntries(Object.keys(TALENTS).map(k=>[k,0])),record:Object.fromEntries(Object.values(RECORD).flatMap(o=>Object.keys(o)).map(k=>[k,0])),scrap:0,bag:[],worn:{},next:1,found:[0,0,0,0,0]});
  let c=fresh(),sum=null;const subs=[];
  const changed=why=>{sum=null;for(const f of subs)f(why)};
  function weighted(rows){let t=rows.reduce((n,r)=>n+r[1],0)*random();for(const r of rows)if((t-=r[1])<0)return r[0];return rows[0][0]}
  function rarity(push=0){const L=1+totals().luck/100,p=push;return weighted([[0,58/(1+p*1.6)],[1,27],[2,10.5*L*(1+p)],[3,3.4*L*(1+p*1.7)],[4,.75*L*(1+p*2.6)]])}
  const value=(s,l,r,k=1)=>{const v=STATS[s].base*(1+(l-1)*.042)*RARITY[r].mult*k*R(.88,1.12);return Math.round(v*10)/10};
  function make({kind,r,l=c.level,push=0,special}={}){
    kind??=weighted(Object.entries(KINDS).map(([k,v])=>[k,v.w]));r??=rarity(push);const K=KINDS[kind];l=cap(Math.round(l+R(-1.4,1.4)),1,MAXLEVEL+5);const it={u:c.next++,k:kind,r,l,a:[[K.main,value(K.main,l,r,1.9)]],new:1};
    const pool=[...K.pool];for(let i=1;i<RARITY[r].lines&&pool.length;i++){const s=pool.splice(random()*pool.length|0,1)[0];it.a.push([s,value(s,l,r)])}
    if(r===4){const own=LEGENDS.filter(x=>x[0]===kind&&(!special||x[1]===special)),g=own.length?pick(own):null;if(g){it.x=g[1];it.n=g[2]}}
    it.n??=(r?ADJ[(it.a[1]||it.a[0])[0]]+" ":"")+K.name;return it}
  const power=it=>Math.round(it.a.reduce((n,[s,v])=>n+v/STATS[s].base,0)*10*(it.x?1.15:1));
  function totals(){if(sum)return sum;const t=Object.fromEntries(Object.keys(STATS).map(s=>[s,0]));t.special=new Set();for(const k in TALENTS){const n=c.skills[k];if(!n)continue;const N=TALENTS[k];if(N.x)t.special.add(N.x);for(const s in N.s||{})t[s]+=N.s[s]*n}
    for(const slot in c.worn){const it=c.worn[slot];if(!it||KINDS[it.k].gun!==undefined)continue;for(const[s,v]of it.a)t[s]+=v;if(it.x)t.special.add(it.x)}
    t.hp+=(c.level-1)*2.5;t.armor=cap(t.armor,0,60);t.speed=cap(t.speed,0,45);t.build=cap(t.build,0,55);t.flak=cap(t.flak,0,60);t.ammo=cap(t.ammo,0,40);t.crit=cap(t.crit+4,0,60);t.critd+=60;t.maxhp=Math.round(100+t.hp);return sum=t}
  // one weapon: what you wear plus that weapon's own lines
  function weapon(i){const t={...totals()},it=c.worn["gun"+i];t.special=new Set(t.special);if(it){for(const[s,v]of it.a)t[s]+=v;if(it.x)t.special.add(it.x)}t.crit=cap(t.crit,0,75);return t}
  function gain(n){n=Math.round(n*(1+totals().xp/100));let ups=0;c.xp+=n;while(c.level<MAXLEVEL&&c.xp>=need(c.level)){c.xp-=need(c.level);c.level++;c.points.security++;c.points.engineer++;ups++}if(c.level>=MAXLEVEL)c.xp=0;if(ups)changed("level");return{xp:n,ups}}
  function take(it){if(c.bag.length>=CAP)return false;c.bag.push(it);c.found[it.r]++;c.record.loot++;changed("bag");return true}
  const find=u=>c.bag.find(i=>i.u===u);
  function equip(u){const it=find(u);if(!it)return false;const slot=KINDS[it.k].slot,old=c.worn[slot];c.bag.splice(c.bag.indexOf(it),1);it.new=0;c.worn[slot]=it;if(old)c.bag.push(old);changed("worn");return true}
  function remove(slot){const it=c.worn[slot];if(!it||c.bag.length>=CAP)return false;delete c.worn[slot];c.bag.push(it);changed("worn");return true}
  const scrapOf=it=>Math.round((4+it.l*.9)*[1,2.2,5,12,30][it.r]);
  function salvage(u){const it=find(u);if(!it||it.lock)return 0;c.bag.splice(c.bag.indexOf(it),1);const n=scrapOf(it);c.scrap+=n;changed("bag");return n}
  function addScrap(n){n=Math.round(n*(1+totals().parts/100));c.scrap+=n;changed("scrap");return n}
  function salvageBelow(r){let n=0,k=0;for(const it of[...c.bag])if(it.r<=r&&!it.lock&&power(it)<=power(c.worn[KINDS[it.k].slot]||{a:[]})){n+=scrapOf(it);k++;c.bag.splice(c.bag.indexOf(it),1)}c.scrap+=n;if(k)changed("bag");return{n,k}}
  const priceOf=it=>Math.round((10+it.l*3)*[1,1.7,3,6,12][it.r]*(1+(it.up||0)*.55));
  function upgrade(it){const p=priceOf(it);if(c.scrap<p||(it.up||0)>=5)return false;c.scrap-=p;it.up=(it.up||0)+1;it.a=it.a.map(([s,v])=>[s,Math.round(v*1.09*10)/10]);changed("worn");return true}
  const spent=(p,b)=>Object.keys(TALENTS).reduce((n,k)=>n+(TALENTS[k].p===p&&(b===undefined||TALENTS[k].b===b)?c.skills[k]:0),0);
  // Why a talent cannot be learned right now, or "" when it can.
  function locked(k){const N=TALENTS[k];if(!N)return"Unknown";if(c.skills[k]>=N.m)return"Fully learned";const lack=N.t*TIER-spent(N.p,N.b);if(lack>0)return"Needs "+lack+" more point"+(lack>1?"s":"")+" in "+PROFILES[N.p].branches[N.b][0];const want=N.r.filter(q=>!c.skills[q]);if(N.r.length&&want.length===N.r.length)return"Learn "+N.r.map(q=>TALENTS[q].name).join(" or ")+" first";if(c.points[N.p]<1)return"No points left";return""}
  function train(k){if(locked(k))return false;c.points[TALENTS[k].p]--;c.skills[k]++;changed("skill");return true}
  // Points come back for scrap, so nobody is stuck with an old choice.
  const resetPrice=p=>spent(p)*4;
  function respec(p){const cost=resetPrice(p);if(!cost||c.scrap<cost)return false;c.scrap-=cost;c.points[p]+=spent(p);for(const k in TALENTS)if(TALENTS[k].p===p)c.skills[k]=0;changed("skill");return true}
  function note(k,n=1){c.record[k]+=n}
  function lock(u){const it=find(u);if(it){it.lock=it.lock?0:1;changed("bag")}}
  // What falls when someone goes down. Returns a list of pickups: gear, cash, scrap, health.
  function drops(type,{push=0,level}={}){const b=BOUNTY[type]||[15,.08,.3,0],out=[],L=1+totals().luck/100;c.record.kills++;if(random()<b[1]*L)out.push({kind:"gear",item:make({push:b[3]+push,l:level??c.level})});if(type==="boss"||type==="tank")out.push({kind:"gear",item:make({push:3,l:(level??c.level)+2})},{kind:"scrap",n:40+c.level*4});
    if(random()<b[2])out.push(pick([{kind:"health",n:25},{kind:"scrap",n:Math.round(R(2,6)*(1+c.level*.12))},{kind:"cash",n:Math.round(R(8,24)*(1+c.level*.1))*100}]));return out}
  const crate=(level=c.level,push=.6)=>[{kind:"gear",item:make({push,l:level})},...(random()<.6?[{kind:"gear",item:make({push:push*.5,l:level})}]:[]),{kind:"scrap",n:Math.round(10+level*3)},{kind:"cash",n:Math.round(R(30,70))*100},{kind:"health",n:40}];
  const box=storage??(typeof localStorage==="undefined"?null:localStorage);
  function store(){try{box?.setItem(save,JSON.stringify(c))}catch{}}
  const good=it=>it&&KINDS[it.k]&&RARITY[it.r]&&Array.isArray(it.a)&&it.a.every(a=>STATS[a[0]]&&Number.isFinite(a[1])&&Math.abs(a[1])<5000)&&typeof it.n==="string"&&(!it.x||SPECIALS[it.x]);
  function recall(){try{const q=JSON.parse(box?.getItem(save));if(q?.v!==1)return false;const f=fresh();f.level=cap(clean(q.level,1)|0,1,MAXLEVEL);f.xp=cap(clean(q.xp),0,need(f.level)-1);for(const p in PROFILES)f.points[p]=cap(clean(q.points?.[p])|0,0,100);f.scrap=cap(clean(q.scrap)|0,0,1e7);for(const k in TALENTS)f.skills[k]=cap(clean(q.skills?.[k])|0,0,TALENTS[k].m);for(const k in f.record)f.record[k]=Math.max(0,clean(q.record?.[k]));f.bag=(Array.isArray(q.bag)?q.bag:[]).filter(good).slice(0,CAP);for(const s in q.worn||{})if(good(q.worn[s])&&KINDS[q.worn[s].k].slot===s)f.worn[s]=q.worn[s];if(Array.isArray(q.found)&&q.found.length===5)f.found=q.found.map(n=>clean(n)|0);f.next=Math.max(clean(q.next,1)|0,...[...f.bag,...Object.values(f.worn)].map(i=>(i.u|0)+1),1);c=f;changed("load");return true}catch{return false}}
  function wipe(){try{box?.removeItem(save)}catch{}c=fresh();changed("load")}
  return{get state(){return c},totals,weapon,make,power,gain,take,find,equip,remove,salvage,salvageBelow,scrapOf,priceOf,upgrade,train,locked,spent,respec,resetPrice,note,addScrap,lock,drops,crate,store,recall,wipe,rarity,on:f=>subs.push(f),better(it){const w=c.worn[KINDS[it.k].slot];return power(it)-(w?power(w):0)}};
}
export const fmt=(s,v)=>(STATS[s].minus?"-":"+")+(Math.round(v*10)/10)+(STATS[s].pct?"%":"")+" "+STATS[s].name.toLowerCase();
