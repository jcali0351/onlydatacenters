'use strict';
(async()=>{
const $=x=>document.getElementById(x),txt=(id,t)=>$(id).textContent=t;
const V=window.ODCViewport,cv=$('world'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const brand=document.querySelector('header .brand'),mark=brand.querySelector('img');
function accent(){mark.src=!reduce.matches&&brand.matches(':hover,:focus-visible')?'/wave3/odc.svg':'/wave3/odc-still.png'}
for(const name of ['mouseenter','mouseleave','focus','blur'])brand.addEventListener(name,accent);
reduce.addEventListener('change',accent);
const qs=new URLSearchParams(location.search),params=new URLSearchParams(location.hash.slice(1));
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const number=(k,a,b,v)=>params.has(k)&&Number.isFinite(+params.get(k))?clamp(+params.get(k),a,b):v;
const cam={lon:number('lon',-180,180,-34),lat:number('lat',-80,80,29),mix:params.get('view')==='map'?1:0,z:number('z',.8,60,1),selected:0,on:new Set(),only:params.get('mw')==='1'};
const style=[null,['Data centers','sites',1,'#fff'],['Power','plants',3,'#ffc375'],['Network','network',4,'#45f3ce'],['Policy','policy',9,'#ff93af'],
 ['Radar','radar',2,'#bfadff'],['Aurora','aurora',7,'#6afb90'],['Quakes','quakes',0,'#ff744e'],['Cranes','cranes',8,'#ffdb82']];
const year=number('y',2020,2032,2026)|0;
const engine=V.make(cv,qs.get('mode')==='2d');
txt('engine',engine.mode);
const binary=(n)=>new ArrayBuffer(n*32);
function pack(items){
 const a=binary(items.length),v=new DataView(a);
 for(let i=0;i<items.length;i++){
   const {lat,lon,id}=items[i],j=i*32;
   v.setFloat32(j,lat,true);v.setFloat32(j+4,lon,true);v.setFloat32(j+8,NaN,true);
   v.setUint32(j+28,id||0,true);
 }
 return a;
}
async function request(path){
 const r=await fetch(path);
 if(!r.ok)throw Error('Study data unavailable');
 return r;
}
const [catalog,land,extra]=await Promise.all(['/api/v1/twin/catalog','/wave3/land.json','/api/v1/twin/context']
 .map((url,i)=>i===2?request(url).then(r=>r.json()).catch(()=>({})):request(url).then(r=>r.json())));
Object.assign(catalog.layers,extra);
const groups=new Map(),records=new Map(),buttons=[];
let frame=0,visible=false,drag,flight,filtered=[],selectedYear,fetchCount=0,yearTimer,flash;
function bar(message){txt('hint',message);clearTimeout(flash);if(message)flash=setTimeout(()=>txt('hint',''),3200)}
function invalidate(){
 if(!visible||frame||document.hidden)return;
 frame=requestAnimationFrame(paint);
}
function paint(now){
 frame=0;
 if(!visible||document.hidden)return;
 if(flight){
   const s=reduce.matches?1:clamp((now-flight.start)/flight.ms,0,1);
   const p=s*s*(3-2*s);
   for(const [k,to] of Object.entries(flight.to))cam[k]=flight.from[k]+(to-flight.from[k])*p;
   cam.lon=V.wrap(cam.lon);
   if(s<1)invalidate();else flight=null
 }
 const dpr=Math.min(2,devicePixelRatio||1);
 const w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);
 if(w<1||h<1)return;
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 engine.draw(cam);
 const coord=(n,a,b)=>Math.abs(n).toFixed(2)+'°'+(n>=0?a:b);
 txt('coordinates',coord(cam.lat,'N','S')+'   '+coord(cam.lon,'E','W')+' · '+cam.z.toFixed(1)+'×');
}
function fly(to){
 if(to.lon!==undefined)to.lon=cam.lon+V.wrap(to.lon-cam.lon);
 flight={start:performance.now(),ms:630,from:{...cam},to};
 invalidate();
}
function setProjection(flat,move=true){
 $('globe').setAttribute('aria-pressed',!flat);
 $('map').setAttribute('aria-pressed',flat);
 if(move)fly({mix:flat?1:0});
}
function zoom(f){flight=null;cam.z=clamp(cam.z*f,.8,60);invalidate()}
function dragBy(dx,dy){
 const v=V.state(cv,cam),ratio=cv.width/cv.clientWidth;
 const deg=ratio*180/Math.PI/((1-cam.mix)*v.g+cam.mix*v.m);
 const scale=Math.max(.22,Math.cos(cam.lat*Math.PI/180));
 cam.lon=V.wrap(cam.lon-dx*deg/(cam.mix?1:scale));
 cam.lat=clamp(cam.lat+dy*deg*(cam.mix?scale:1),-80,80);invalidate();
}
function active(id){return id&&records.has(id)&&cam.on.has(records.get(id).kind)}
function describe(r){
 return r.kind===1?[r.town,r.country].filter(Boolean).join(' · '):r.note;
}
const build=(tag,name)=>{const n=document.createElement(tag);n.textContent=name;return n};
function choose(id,move){
 const r=records.get(id);
 if(!r||!active(id))return;
 cam.selected=id;
 const f=$('focus');
 f.replaceChildren(build('small',style[r.kind][0]+' / '+(r.kind===1?selectedYear:'Catalog')),build('h3',r.name),build('p',describe(r)));
 if(r.kind===1){
   const a=Number.isFinite(r.active)?r.active.toLocaleString('en-US')+' MW operating · '+r.plans.toLocaleString('en-US')+' MW under construction or planned.':'Power not published for this year.';
   f.append(build('p',a))
 }
 if(r.url){
   const a=build('a',r.kind===5?'Compare passes ↗':r.kind===6?'Earth monitor ↗':r.kind===8?'FAA archive ↗':'USGS event ↗');
   a.href=r.url;f.append(a)
 }
 const focus=build('button','Center on map');focus.onclick=()=>center(r);f.append(focus);
 const clear=build('button','Clear');clear.onclick=deselect;f.append(clear);
 if(move)center(r);
 renderRows();invalidate()
}
function center(r){
 fly({lon:r.lon,lat:clamp(r.lat,-80,80),z:Math.max(2.7,cam.z)});
 if(innerWidth<=890)cv.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})
}
function deselect(){
 cam.selected=0;
 $('focus').replaceChildren(build('small','Site details'),build('h3','Choose a point'),build('p','Select a marker or a name in the list.'));
 renderRows();invalidate()
}
let first=-1;
function renderRows(){
 const el=$('results'),begin=Math.max(0,Math.floor(el.scrollTop/56)-2),end=Math.min(filtered.length,begin+16);
 first=begin;
 const box=$('rows');box.style.transform='translateY('+begin*56+'px)';
 const children=[];
 for(let i=begin;i<end;i++){
   const r=filtered[i],b=document.createElement('button');
   b.setAttribute('aria-pressed',r.id===cam.selected);b.dataset.key=r.id;
   b.append(build('b',r.name),build('span',describe(r)||'Site record'));
   b.onclick=()=>choose(r.id,true);children.push(b);
 }
 if(!filtered.length)children.push(build('p','No matching locations. Clear a filter or enable another layer.'));
 box.replaceChildren(...children)
}
$('results').onscroll=()=>{if(first!==Math.max(0,Math.floor($('results').scrollTop/56)-2))renderRows()};
let requested;
const counts=new Map();
function count(id,n,unit=''){
 const el=$(id),f=new Intl.NumberFormat('en-US',{maximumFractionDigits:unit?2:0});
 cancelAnimationFrame(counts.get(id));
 if(n==null){el.textContent='—';el.removeAttribute('aria-label');return}
 const start=performance.now();
 el.setAttribute('aria-label',f.format(n)+unit);
 function run(t){
   const k=reduce.matches?1:clamp((t-start)/630,0,1);
   el.textContent=f.format(n*(1-(1-k)**3))+unit;
   if(k<1)counts.set(id,requestAnimationFrame(run));
 }
 run(start);
}
function apply(){
 const q=$('query').value.toLocaleLowerCase().trim(),chips=$('chips');
 chips.replaceChildren();filtered=[];cam.only=$('only').checked;
 function chip(text,fn){
   const b=build('button',text+' ×');b.onclick=()=>{fn();apply()};chips.append(b)
 }
 if(q)chip('Search · '+q,()=>$('query').value='');
 if(cam.only)chip('MW records',()=>$('only').checked=false);
 for(let i=1;i<style.length;i++){
   const b=buttons[i],g=groups.get(i);
   b.setAttribute('aria-pressed',cam.on.has(i));
   if(!g||!cam.on.has(i))continue;
   const show=g.rows.filter(r=>(!q||r.tag.includes(q))&&(i!==1||!cam.only||Number.isFinite(r.active)));
   if(show.length===g.rows.length)engine.batch(i,g.data);
   else{
     const data=binary(show.length),view=new Uint8Array(data),from=new Uint8Array(g.data);
     show.forEach((r,k)=>view.set(from.subarray(r.index*32,r.index*32+32),k*32));
     engine.batch(i,data);
   }
   for(const row of show)filtered.push(row)
 }
 filtered.sort((a,b)=>a.name.localeCompare(b.name));
 txt('matching',filtered.length.toLocaleString('en-US')+' matches');
 $('results').scrollTop=0;$('spacer').style.height=filtered.length*56+'px';
 if(cam.selected){
   if(!filtered.some(r=>r.id===cam.selected))deselect();
   else choose(cam.selected,false)
 }
 renderRows();invalidate();
}
engine.batch(0,pack(land.map(([lon,lat])=>({lon,lat}))));
$('query').value=params.get('q')||'';$('only').checked=cam.only;
for(let i=1;i<style.length;i++){
 const [label,id,key,tone]=style[i],button=build('button',label);
 buttons[i]=button;button.style.setProperty('--key',tone);
 button.append(build('kbd',key));
 button.onclick=()=>{if(cam.on.has(i))cam.on.delete(i);else cam.on.add(i);apply()};
 $('layers').append(button);
 if((params.get('layers')??'1').includes(String(key)))cam.on.add(i);
 if(i===1)continue;
 if(!catalog.layers[id]?.length){
    button.disabled=true;button.title='No observations in the attached batch';
    cam.on.delete(i);continue;
 }
 const rows=catalog.layers[id].map(([lat,lon,name,note,url],index)=>{
   const entry={id:i*100000000+index,index,lat,lon,name,note,url,kind:i,tag:(name+' '+note).toLowerCase()};
   records.set(entry.id,entry);return entry
 });
 groups.set(i,{rows,data:pack(rows)});
}
async function loadYear(y){
 const id=++fetchCount;
 requested?.abort();requested=new AbortController();
 try{
   const res=await fetch('/api/v1/twin/pack.bin?year='+y,{signal:requested.signal});
   if(!res.ok)throw Error();
   const buf=await res.arrayBuffer(),h=new DataView(buf),n=h.getUint32(8,true),m=catalog.timeline[y];
   if(h.getUint32(0)!==0x4f444338||h.getUint32(4,true)!==1||buf.byteLength!==32*(1+n))throw Error();
   const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buf));
   if(Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')!==m.sha256)throw Error();
   if(id!==fetchCount)return;
   const rows=[];
   for(let i=0;i<n;i++){
     const p=32+i*32,key=h.getUint32(p+28,true);
     const [name,town,country]=catalog.places[key];
     rows.push({id:key,index:i,lat:h.getFloat32(p,true),lon:h.getFloat32(p+4,true),active:h.getFloat32(p+8,true),plans:h.getFloat32(p+12,true),name,town,country,kind:1,tag:[name,town,country].join(' ').toLowerCase()});
   }
   for(const r of rows)records.set(r.id,r);
   groups.set(1,{rows,data:buf.slice(32)});
   selectedYear=y;
   $('year').value=y;txt('date',y);txt('basis',m.basis==='unavailable'?'No readings':m.basis);
   count('total',n);count('known',m.coverage);
   count('active',m.coverage?m.mw/1000:null,' GW');count('plan',m.coverage?m.plans/1000:null,' GW');
   clearTimeout(flash);txt('hint','');
   apply();
 }catch(e){
   if(id!==fetchCount)return;
   txt('hint','Year unavailable. Reload to retry.');txt('date',selectedYear||'—');
   $('year').value=selectedYear||2026;
 }
}
setProjection(cam.mix,false);
$('globe').onclick=()=>setProjection(false);
$('map').onclick=()=>setProjection(true);
$('home').onclick=()=>{setProjection(false,false);fly({lat:29,lon:-34,z:1,mix:0})};
$('plus').onclick=()=>zoom(1.45);$('minus').onclick=()=>zoom(1/1.45);
$('query').oninput=apply;$('only').onchange=apply;
$('year').oninput=e=>{
 const y=+e.target.value;
 ++fetchCount;requested?.abort();clearTimeout(yearTimer);
 txt('hint','Loading '+y+'…');yearTimer=setTimeout(()=>loadYear(y),80)
};
document.querySelectorAll('.ticks button').forEach(b=>b.onclick=()=>{clearTimeout(yearTimer);loadYear(+b.textContent)});
$('share').onclick=async()=>{
 const hash=new URLSearchParams({lat:cam.lat.toFixed(4),lon:cam.lon.toFixed(4),z:cam.z.toFixed(3),y:selectedYear,
   mw:+cam.only,view:cam.mix>=.5?'map':'globe',layers:[...cam.on].map(i=>style[i][2]).join(''),q:$('query').value,focus:records.get(cam.selected)?.kind===1?cam.selected:0});
 history.replaceState(null,'','#'+hash);
 try{await navigator.clipboard.writeText(location.href);bar('Copied view link')}
 catch{bar('View saved in the address bar')}
};
cv.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 flight=null;cv.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,dist:0}
};
cv.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 drag.dist+=Math.abs(dx)+Math.abs(dy);dragBy(dx,dy)
};
cv.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 if(drag.dist<5){
   const r=cv.getBoundingClientRect(),k=cv.width/r.width,found=engine.draw(cam,(e.clientX-r.left)*k,(e.clientY-r.top)*k);
   if(found){choose(found,false);if(innerWidth<=890)$('focus').scrollIntoView({block:'center'})}
   else deselect()
 }
 drag=null
};
cv.onlostpointercapture=cv.onpointercancel=()=>{drag=null};
cv.addEventListener('wheel',e=>{
 e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-130,130)*.002))
},{passive:false});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();location.replace(location.pathname+'?mode=2d'+location.hash)});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;
 if(e.key.toLowerCase()==='h'){
    if(!e.repeat)$('hud-toggle').click();
    return
 }
 if(e.key==='/'){e.preventDefault();$('query').focus();return}
 for(let i=1;i<style.length;i++)if(e.key===String(style[i][2]))buttons[i].click();
 if(e.target!==cv)return;
 const keys={ArrowLeft:[36,0],ArrowRight:[-36,0],ArrowUp:[0,36],ArrowDown:[0,-36]};
 if(keys[e.key]){e.preventDefault();dragBy(...keys[e.key])}
 if(e.key==='+'||e.key==='=')zoom(1.3);
 if(e.key==='-')zoom(1/1.3);
});
$('hud-toggle').onclick=()=>{
 const hidden=document.body.classList.toggle('clean-view');
 $('hud-toggle').setAttribute('aria-pressed',hidden);
 $('hud-toggle').textContent=hidden?'Show controls':'Hide controls';
};
new ResizeObserver(invalidate).observe(cv);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;invalidate()}).observe(cv);
document.addEventListener('visibilitychange',invalidate);
await loadYear(year);
if(params.get('focus')&&filtered.some(p=>p.kind===1&&p.id===+params.get('focus')))choose(+params.get('focus'),false);
})().catch(err=>{
 document.getElementById('hint').textContent='Atlas unavailable. Reload or open the standard atlas.';
 console.error(err);
});
