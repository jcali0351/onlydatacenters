// One localStorage write commits both halves. GAME-019 keeps its original site
// key for rollback. An explicit empty checkpoint suppresses legacy re-import.
export const LIVE=["odc.total-demolition.site.v1","odc.total-demolition.character.v1"];
export const CURRENT="odc.total-demolition.checkpoint.v2",SLOTS=3,SLOT="odc.total-demolition.slot.",MARK="total-demolition-save";
const json=t=>{try{return JSON.parse(t)}catch{return null}};
const isObject=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const integer=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const slot=i=>integer(i,0,SLOTS-1);
function validSite(s){
  return isObject(s)&&s.v===1&&integer(s.cash)&&integer(s.raids)&&integer(s.contract)
    &&Number.isFinite(s.nextRaid)&&s.nextRaid>=0&&Array.isArray(s.units)&&s.units.length<=90
    &&s.units.every(u=>Array.isArray(u)&&u.length===5&&["pod","cool","power","sentry","wall"].includes(u[0])
      &&u.slice(1).every(Number.isFinite)&&Math.abs(u[1])<80&&Math.abs(u[2])<80&&u[4]>=0);
}

export function createSaves({storage,now=()=>Date.now(),rules,startingSite}={}){
  let box=storage;
  if(box===undefined)try{box=globalThis.localStorage}catch{}
  const read=k=>{try{return box?.getItem(k)??null}catch{return null}};
  const write=(k,v)=>{try{if(!box)return false;box.setItem(k,v);return true}catch{return false}};
  function current(){
    const raw=read(CURRENT);
    if(raw===null)return LIVE.map(read);
    const q=json(raw);
    return Array.isArray(q)&&q.length===2?q:[null,null];
  }
  const commit=(site,character)=>write(CURRENT,JSON.stringify([site,character]));
  function portable(){
    let [site,character]=current();
    // A character created outside Campaign starts with a complete starter site.
    if(site===null&&character&&startingSite)site=JSON.stringify(startingSite());
    return {kind:MARK,v:1,when:now(),data:[site,character]};
  }
  function valid(q){
    if(!isObject(q)||q.kind!==MARK||q.v!==1||!integer(q.when)||!Array.isArray(q.data)||q.data.length!==2||
       !q.data.every(t=>typeof t==="string"&&t.length<400000))return false;
    const [s,c]=q.data.map(json);
    return validSite(s)&&validCharacter(c);
  }
  function validCharacter(c){
    if(!rules||!isObject(c)||c.v!==1||!integer(c.level,1,rules.MAXLEVEL)||
       !integer(c.xp,0,c.level===rules.MAXLEVEL?0:rules.need(c.level)-1)||
       !integer(c.scrap)||!integer(c.next,1)||!isObject(c.record)||!isObject(c.skills)||
       !isObject(c.points)||!isObject(c.worn)||!Array.isArray(c.bag)||c.bag.length>rules.CAP||
       !Array.isArray(c.found)||c.found.length!==rules.RARITY.length||!c.found.every(n=>integer(n)))return false;
    for(const profile of Object.keys(rules.PROFILES)){
      if(!integer(c.points[profile],0,rules.MAXLEVEL))return false;
      for(const k of Object.keys(rules.RECORD[profile]))if(!Number.isFinite(c.record[k])||c.record[k]<0)return false;
    }
    for(const [k,t] of Object.entries(rules.TALENTS))if(!integer(c.skills[k],0,t.m))return false;
    const seen=new Set();
    function item(i,equipped){
      if(!isObject(i)||!integer(i.u,1,c.next-1)||seen.has(i.u)||!integer(i.r,0,rules.RARITY.length-1)||
          !integer(i.l,1,rules.MAXLEVEL+5)||typeof i.k!=="string"||!Object.hasOwn(rules.KINDS,i.k)||
          (equipped!==undefined&&rules.KINDS[i.k].slot!==equipped)||typeof i.n!=="string"||!i.n.length||
          (i.x!==undefined&&!Object.hasOwn(rules.SPECIALS,i.x))||!integer(i.up??0,0,5)||
          !Array.isArray(i.a)||!i.a.length||!i.a.every(a=>Array.isArray(a)&&a.length===2&&typeof a[0]==="string"&&
          Object.hasOwn(rules.STATS,a[0])&&Number.isFinite(a[1])&&Math.abs(a[1])<5000))return false;
      seen.add(i.u);return true;
    }
    return c.bag.every(i=>item(i))&&Object.entries(c.worn).every(([k,i])=>item(i,k));
  }
  function about(q){
    const [s,c]=q.data.map(json);
    return {when:q.when,cash:s?.cash??0,units:s?.units?.length??0,raids:s?.raids??0,
      level:c?.level??1,gear:Object.keys(c?.worn||{}).length+(c?.bag?.length??0)};
  }
  const restore=q=>valid(q)&&commit(...q.data);
  return {
    // The inventory's storage adapter updates the same envelope outside Campaign.
    character:{
      getItem:()=>current()[1],
      setItem:(_,value)=>commit(current()[0],value),
      removeItem:()=>commit(current()[0],null)
    },
    site:()=>json(current()[0]),
    checkpoint:(s,c)=>commit(JSON.stringify(s),JSON.stringify(c)),
    resetSite:c=>commit(null,JSON.stringify(c)),
    list:()=>Array.from({length:SLOTS},(_,i)=>{const q=json(read(SLOT+i));return valid(q)?about(q):null}),
    live(){const data=current();return data.some(Boolean)?about({when:now(),data}):null},
    save(i){const q=portable();return slot(i)&&valid(q)&&write(SLOT+i,JSON.stringify(q))},
    load(i){return slot(i)&&restore(json(read(SLOT+i)))},
    drop(i){if(slot(i))try{box?.removeItem(SLOT+i)}catch{}},
    fresh:()=>commit(null,null),
    text:()=>JSON.stringify(portable()),
    restore:t=>typeof t==="string"&&t.length<1000000&&restore(json(t))
  };
}
