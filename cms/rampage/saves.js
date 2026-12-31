// Saved games. The game being played saves itself all the time. Three slots hold copies you make on purpose,
// and a backup file holds one copy outside the browser. A saved game is the site plus the character.
export const LIVE=["odc.total-demolition.site.v1","odc.total-demolition.character.v1"],SLOTS=3,SLOT="odc.total-demolition.slot.",MARK="total-demolition-save";
export function createSaves({storage,now=()=>Date.now()}={}){
  const box=storage??(typeof localStorage==="undefined"?null:localStorage),read=k=>{try{return box?.getItem(k)??null}catch{return null}},json=t=>{try{return JSON.parse(t)}catch{return null}};
  const shape=q=>q&&q.kind===MARK&&q.v===1&&Array.isArray(q.data)&&q.data.length===LIVE.length&&q.data.every(d=>d===null||typeof d==="string"&&d.length<4e5&&json(d)?.v===1);
  const grab=()=>({kind:MARK,v:1,when:now(),data:LIVE.map(read)});
  function about(q){const s=json(q.data[0]),c=json(q.data[1]),n=v=>Number.isFinite(v)?v:0;return{when:n(q.when),cash:n(s?.cash),units:Array.isArray(s?.units)?s.units.length:0,raids:n(s?.raids),level:Math.max(1,n(c?.level)),gear:Object.keys(c?.worn||{}).length+(Array.isArray(c?.bag)?c.bag.length:0)}}
  // Returns false when the browser will not keep it (private window, storage full).
  function put(q){const was=LIVE.map(read);try{q.data.forEach((d,i)=>d===null?box.removeItem(LIVE[i]):box.setItem(LIVE[i],d));return true}catch{try{was.forEach((d,i)=>d===null?box.removeItem(LIVE[i]):box.setItem(LIVE[i],d))}catch{}return false}}
  return{
    list:()=>Array.from({length:SLOTS},(_,i)=>{const q=json(read(SLOT+i));return shape(q)?about(q):null}),
    live(){const q=grab();return q.data.some(Boolean)?about(q):null},
    save(i){const q=grab();if(!q.data.some(Boolean))return false;try{box.setItem(SLOT+i,JSON.stringify(q));return read(SLOT+i)!==null}catch{return false}},
    load(i){const q=json(read(SLOT+i));return shape(q)&&put(q)},
    drop(i){try{box.removeItem(SLOT+i)}catch{}},
    fresh(){try{for(const k of LIVE)box.removeItem(k)}catch{}},
    text:()=>JSON.stringify(grab()),
    restore(t){const q=typeof t==="string"&&t.length<1e6?json(t):null;return!!shape(q)&&put(q)}};
}
