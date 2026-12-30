'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],D=JSON.parse($('#data').textContent),{hw,cat,page}=D,app=$('main'),root=document.documentElement.dataset;
const params=new URLSearchParams(location.search), eng=()=>root.lens==='engineer',light=()=>root.theme==='light',mono=()=>light()?'#163d69':'#deefff',blue=()=>light()?'#0062b5':'#50caff',aqua=()=>light()?'#00776f':'#50e2db',warm=()=>light()?'#98420a':'#ffc277';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),enc=encodeURIComponent;
const fmt=(x,n=1)=>Number(x).toLocaleString('en-US',{maximumFractionDigits:n}),clip=(v,a,b)=>Math.max(a,Math.min(b,v));
const val=id=>$('#'+id).value, num=id=>Number(val(id)), fmtMW=f=>f?.mw?fmt(f.mw)+' MW':'Unreported';
const put=(s,t)=>$(s).innerHTML=t, text=(s,t)=>$(s).textContent=t, on=(s,f,action='click')=>$(s).addEventListener(action,f);
const lensText=(a,b)=>`<span class="pub">${a}</span><span class="eng">${b}</span>`;
const title=(number,head,sub)=>`<div class="intro"><div><div class="eyebrow">ODC / ${number}</div><h1>${head}</h1></div><p>${sub}</p></div>`;
const metric=(k,v,h='')=>`<div class="metric"><small>${k}</small><strong>${v}</strong>${h?`<small>${h}</small>`:''}</div>`;
const select=(id,label,list,cur)=>`<label>${label}<select id="${id}">${list.map(item=>{const [v,k]=Array.isArray(item)?item:[item,item];return `<option value="${esc(v)}" ${String(v)===String(cur)?'selected':''}>${esc(k)}</option>`}).join('')}</select></label>`;
const range=(id,label,a,b,v,unit='',step=1)=>`<label class="range">${label}<output for="${id}">${esc(v)} ${unit}</output><input id="${id}" type="range" data-unit="${unit}" min="${a}" max="${b}" step="${step}" value="${Number(v)}"></label>`;
function restore(ids){
 for(const id of ids){
  const e=$('#'+id),v=params.get(id);
  if(!e||v==null)continue;
  if(e.type==='range'){
   if(v.trim()&&Number.isFinite(+v)&&+v>=+e.min&&+v<=+e.max)e.value=v;
  }else if([...e.options].some(o=>o.value===v))e.value=v;
 }
}
function labels(){for(const e of $$('input[type=range]'))e.previousElementSibling.value=e.value+' '+(e.dataset.unit||'')}
const src=(link,t='Source')=>`<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`;
const setUrl=values=>{const u=new URL(location);u.search=new URLSearchParams(values);history.replaceState({},'',u)};
const download=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
let toastTimer,refresh=()=>{};
function notice(v){text('#toast',v);clearTimeout(toastTimer);toastTimer=setTimeout(()=>text('#toast',''),2600)}
async function copy(value=location.href){try{await navigator.clipboard.writeText(value);notice('Copied')}catch(e){prompt('Copy this link',value)}}
function controls(){$('#theme').setAttribute('aria-pressed',light());$('#lens').setAttribute('aria-pressed',eng());text('#theme',light()?'Light':'Dark');text('#lens',eng()?'Engineer':'Public');$('#theme').title=light()?'Use dark theme':'Invert to light';$('#lens').title=eng()?'Use public lens':'Use engineer lens'}
on('#lens',()=>{root.lens=eng()?'public':'engineer';try{localStorage.odcLens=root.lens}catch{}controls();refresh()});
on('#theme',()=>{root.theme=light()?'dark':'light';try{localStorage.odcTheme=root.theme}catch{}controls();refresh();$$('main canvas').forEach(c=>c.repaint?.())});
on('#menu',()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('open')));
controls();
const api='/api/v1/intelligence/', get=async url=>{let r=await fetch(url);if(!r.ok)throw Error('Data unavailable');return r.json()};
let sites=[],land=[],index=[],extraSearch=[],matches=[],cursor=0;
const where=f=>[f.city||f.town,f.state,f.cc].filter(x=>x&&x!=='Unknown').join(' · ');
function reindex(){
 index=[...hw.map(h=>[h.name,'Hardware','/tech/hardware?id='+h.slug,h.vendor+' '+h.fabric]),
 ...cat.map(c=>[c.name,'Catalog','/tech/catalog?id='+c.slug,c.slug]),
 ...Object.entries(D.nav).map(([u,n])=>[n,'Tool',u,u]),...extraSearch,
 ...sites.map(f=>[f.name,'Facility · '+where(f),'/intel/globe?id='+enc(f.id),where(f)+' '+(f.town||'')+' '+(f.operator||'')]),
 ...Array.from(new Set(sites.map(f=>f.town).filter(Boolean))).map(t=>[t,'Metro','/tools/compare?metro='+enc(t),''])];
}
function search(){
 const s=val('query').toLowerCase().trim();cursor=0;
 const score=r=>r[0].toLowerCase().startsWith(s)?0:r[0].toLowerCase().includes(s)?1:2;
 matches=index.filter(r=>(!s?r[1]==='Tool':(r[0]+' '+r[3]).toLowerCase().includes(s))).sort((a,b)=>score(a)-score(b)).slice(0,30);
 put('#matches',matches.length?matches.map(([n,k,u],i)=>`<a class="${i?'':'active'}" href="${esc(u)}">${esc(n)}<small>${esc(k)}</small></a>`).join(''):'<p>No matching records</p>');
}
function spotlight(){$('#palette').showModal();$('#query').value='';search();$('#query').focus()}
on('#find',spotlight);on('#query',search,'input');
document.addEventListener('keydown',e=>{
 if((e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))||(e.key==='/'&&!e.target.matches('input,select,textarea'))){e.preventDefault();spotlight();return}
 if(!$('#palette').open||e.target!==$('#query')||!matches.length)return;
 if(e.key==='Enter'){e.preventDefault();location.assign(matches[cursor][2])}
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();cursor=(cursor+(e.key==='ArrowUp'?-1:1)+matches.length)%matches.length;$$('#matches a').forEach((a,i)=>a.classList.toggle('active',i===cursor));$('#matches .active').scrollIntoView({block:'nearest'})}
});
const motion=matchMedia('(prefers-reduced-motion: reduce)');

// Count measured quantities only. The final value stays selectable and available to
// screen readers. The transient display is aria-hidden and never drives the math.
function instrumentReadings(){
 const selectors='.metric strong,.metric small:last-child,#pulse>span:not(:first-child),.powerPair strong,.loadLine strong,.progressCaption,#water b,#saved,.record>b,#found,#termCount,.pins .designPower,.globeTotals strong,.photoFacts strong,.photoFacts small,.catalogCount strong,.routeKey strong,.deltaValues strong,.deltaValues em,.rackQuick strong,.siteStrip strong,#energyFlow .legend>span,#frame,#pins .row small,.globeTotals .siteCount,#pathCount strong';
 const figures='.blueprint,.pairedTrack,.energyRail,.track,.histogram,.routeStrip,.catalogCount,.deltaTrack';
 const active=new Map(),formatters=new Map();
 let frame=0;
 function show(el){
  el.classList.remove('rolling');active.delete(el)
 }
 function run(ms){
  frame=0;
  for(const [el,item] of active){
   if(!el.isConnected||motion.matches||document.hidden){show(el);continue}
   const x=Math.min(1,Math.max(0,(ms-item.time)/item.duration));
   if(x>=1){show(el);continue}
   const current=item.n*(1-(1-x)**3);
   item.meter.dataset.shown=item.format.format(current);
  }
  if(active.size)frame=requestAnimationFrame(run)
 }
 function start(el){
  const n=+el.dataset.reading.replaceAll(',','');
  if(!n||!Number.isFinite(n)||motion.matches||document.hidden){show(el);return}
  const decimals=el.dataset.reading.split('.')[1]?.length||0;
  if(!formatters.has(decimals))formatters.set(decimals,new Intl.NumberFormat('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals}));
  const format=formatters.get(decimals),meter=el.lastElementChild;
  meter.dataset.shown=format.format(0);
  el.classList.add('rolling');
  active.set(el,{meter,format,n,time:performance.now()+35,duration:el.closest('#pulse,.record')?620:820});
  if(!frame)frame=requestAnimationFrame(run)
 }
 const observed=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!target.classList.contains('odcNumber')){
    target.classList.toggle('inView',isIntersecting&&target.isConnected);
   }else if(isIntersecting&&target.isConnected)start(target);else show(target)
  }
 },{threshold:0});
 function prep(el){
   if(el.closest('.odcNumber')||el.matches('.metric strong')&&/Coordinates|Operator|Grid reference|Location|Site 0/.test(el.previousElementSibling?.textContent||''))return;
   for(const node of Array.from(el.childNodes)){
    if(node.nodeType!==3)continue;
    const raw=node.textContent,parts=document.createDocumentFragment();
    let offset=0;
    for(const m of raw.matchAll(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?![\dA-Za-z])/g)){
      if(m.index>offset)parts.append(raw.slice(offset,m.index));
      const n=document.createElement('span'),meter=document.createElement('span');
      n.className='odcNumber';n.dataset.reading=m[0];meter.setAttribute('aria-hidden','true');
      n.append(m[0],meter);parts.append(n);if(!motion.matches&&+m[0].replaceAll(',','')){n.classList.add('rolling');meter.dataset.shown='0'}
      observed.observe(n);offset=m.index+m[0].length
    }
    if(offset){parts.append(raw.slice(offset));node.replaceWith(parts)}
   }
 }
 function scan(el){
  if(el.nodeType!==1||el.closest('.odcNumber'))return;
  if(el.matches(figures))observed.observe(el);
  el.querySelectorAll(figures).forEach(node=>observed.observe(node));
  if(el.matches(selectors))prep(el);
  el.querySelectorAll(selectors).forEach(prep)
 }
 function clean(el){
  if(el.nodeType!==1||el.isConnected)return;
  if(el.matches(figures))observed.unobserve(el);
  el.querySelectorAll(figures).forEach(node=>observed.unobserve(node));
  if(el.matches('.odcNumber')){observed.unobserve(el);active.delete(el)}
  for(const n of el.querySelectorAll('.odcNumber')){observed.unobserve(n);active.delete(n)}
 }
 const updates=new MutationObserver(entries=>{
   const groups=new Set();
   for(const e of entries){
    if(e.target.closest('.odcNumber'))continue;
    for(const node of e.removedNodes)clean(node);
    for(const node of e.addedNodes)if(node.nodeType===1)groups.add(node);else if(node.nodeType===3&&e.target.matches(selectors))groups.add(e.target)
   }
   for(const el of groups)if(el.isConnected)scan(el)
 });
 [$('#pulse'),app].forEach(el=>{scan(el);updates.observe(el,{childList:true,subtree:true})});
 motion.addEventListener('change',()=>{if(motion.matches)for(const el of active.keys())show(el)});
}
instrumentReadings();

function draw(el,render){
 const c=$(el),ctx=c.getContext('2d'),toggle=c.parentElement.querySelector('[data-motion]');
 let visible=false,paused=motion.matches,elapsed=0,previous=null,raf=0,begin=null;
 const update=()=>{if(toggle)toggle.textContent=paused?'Play':'Pause'};
 function schedule(){
   if(!raf&&visible&&!document.hidden&&c.isConnected)raf=requestAnimationFrame(paint)
 }
 function paint(ms){
   raf=0;
   if(!visible||document.hidden||!c.isConnected)return;
   if(previous==null||ms-previous>=32){
     const d=Math.min(2,devicePixelRatio),w=c.clientWidth,h=c.clientHeight;
     if(w&&h){
      if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
      if(!paused&&previous!=null)elapsed+=Math.min(80,ms-previous)/1000;
      if(begin==null)begin=ms;
      previous=ms;
      const k=motion.matches||paused?1:1-(1-Math.min(1,Math.max(0,(ms-begin)/950)))**3;
      ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=ctx.strokeStyle=mono();
      ctx.lineWidth=1;ctx.globalAlpha=1;ctx.font='11px ui-monospace,monospace';
      ctx.save();render(ctx,w,h,elapsed,k);ctx.restore();
      if(k===1)c.removeAttribute('data-entering');else c.dataset.entering=''
     }
   }
   if(!paused)schedule()
 }
 c.repaint=()=>{
   previous=null;
   if(paused&&visible&&!document.hidden){if(raf)cancelAnimationFrame(raf);paint(performance.now())}
   else schedule()
 };
 c.reveal=()=>{begin=null;c.repaint()};
 c.setMotion=running=>{paused=!running;update();c.repaint()};
 new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(visible)c.reveal()
 }).observe(c);
 document.addEventListener('visibilitychange',c.repaint);
 new ResizeObserver(c.repaint).observe(c);
 motion.addEventListener('change',e=>{if(e.matches)c.setMotion(false)});
 if(toggle){update();toggle.onclick=()=>c.setMotion(paused)}
}
function wire(c,pts,t,alpha=1,n=9,color=blue()){
 c.save();c.strokeStyle=c.fillStyle=color;
 c.globalAlpha=.52*alpha;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.globalAlpha=alpha;
 // Use cumulative path length so bends do not change particle speed.
 const lengths=[0];
 for(let i=1;i<pts.length;i++)lengths.push(lengths[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const len=lengths.at(-1);
 if(len>0)for(let i=0;i<n;i++){
  const d=(i*len/n+t*52)%len,j=Math.max(1,lengths.findIndex(a=>a>d));
  const a=pts[j-1],b=pts[j],u=(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1);
  c.fillRect(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,1.8,1.8)
 }
 c.restore();
}
function grid(c,w,h){
 c.globalAlpha=.095;for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=16)c.fillRect(x,y,1,1);c.globalAlpha=1;
}
function frame(id,label){return `<div class="screen"><div class="screenbar"><small>${label}</small><button data-motion>Pause</button></div><canvas id="${id}" role="img" aria-label="${label}"></canvas></div>`}
function hardware(){
 let focus=hw.find(h=>h.slug===params.get('id')),pins=focus?[focus]:[],sort='default';
 const facet=(key,name,items)=>select(key,name,[['','All'],...(items||[...new Set(hw.map(h=>h[key]))].sort())]);
 app.innerHTML=title('01 / Reference','Hardware index',lensText('Compare the servers, racks and chips behind a data center. Pin up to four systems to size a room.','Compare equipment scope, cooling and scale-up fabric. Facility buses and rack loads are design scenarios.'))+
 frame('curve','Five-year rack density / planning scenarios · kW per rack')+
 '<p class="fine">Log scale · 45 kW air-cooling screen · Kyber and Feynman are planning scenarios. The 1 MW endpoint illustrates an 800V architecture, not a vendor power rating. '+src('https://blogs.nvidia.com/blog/800-vdc-power-architecture-ai-factory/','NVIDIA')+'</p>'+
 `<div class="form six">${facet('vendor','Vendor')}${facet('cooling','Cooling')}${facet('power','Rack kW',['≤ 45','46–150','151–300','> 300'])}${facet('bus','Study bus')}${facet('fabric','Interconnect',[...new Set(hw.flatMap(h=>h.fabric.split(' · ')))].sort())}${facet('status','Status')}</div>
 <div class="row"><strong id="found"></strong><button id="reset">Clear filters</button></div>
 <div id="pins"></div><p class="fine">The manufacturer links document the equipment. Rack load, bus, cooling configuration and weight are editable planning assumptions. For pods and nodes, open the notes for the rack conversion.</p>
 <div id="list"></div>`;
 draw('#curve',(c,w,h,t,k)=>{
   const names=['Enterprise','H100','Blackwell','Rubin','Kyber','Feynman'],vals=[10,40,130,227,600,1000],y=v=>h-47-(h-76)*Math.log10(v/10)/2;
   const dense=w<600;
   const pts=vals.map((v,i)=>[35+(w-76)*i/5,h-47+(y(v)-h+47)*k]);
   grid(c,w,h);c.globalAlpha=.45;c.setLineDash([3,5]);c.beginPath();c.moveTo(0,y(45));c.lineTo(w,y(45));c.stroke();c.setLineDash([]);c.globalAlpha=1;
   c.fillText('45 kW',5,y(45)-7);wire(c,pts,t,1,26);c.textAlign='center';
   pts.forEach(([x,py],i)=>{c.fillStyle=blue();for(let j=0;j<94;j++){let r=Math.sqrt(j)*.85,a=j*2.4+t*.25;c.globalAlpha=.35+j/160;c.fillRect(x+Math.sin(a)*r,py+Math.cos(a)*r,1.4,1.4)}
    c.globalAlpha=1;c.fillStyle=mono();c.fillText(fmt(vals[i]*k,0),x,py-14);c.font=(dense?'9':'11')+'px system-ui';c.fillText(names[i],x,h-17+(dense&&i%2?12:0),w/6-2)});
 });
 const order=[['name','System'],['rack_kw','Design kW'],['cooling','Cooling'],['bus','Bus'],['status','Status']];
 function render(){
   const filtered=hw.filter(h=>['vendor','cooling','bus','status'].every(k=>!val(k)||h[k]===val(k))&&(!val('fabric')||h.fabric.split(' · ').includes(val('fabric')))&&(!val('power')||val('power')===(h.rack_kw<=45?'≤ 45':h.rack_kw<=150?'46–150':h.rack_kw<=300?'151–300':'> 300')));
   if(sort!=='default'){let key=sort.replace('-','');filtered.sort((a,b)=>(sort.startsWith('-')?-1:1)*String(a[key]).localeCompare(String(b[key]),'en',{numeric:true}))}
   text('#found',filtered.length+' systems');
   put('#pins',pins.length?`<aside class="drawer"><div class="row"><small>Pinned / ${pins.length} of 4</small><button id="clearPins">Clear</button></div><div class="pins">${pins.map(h=>`<article><b>${esc(h.name)}</b><p class="designPower">${h.rack_kw} kW · ${h.bus} · ${h.cooling}</p><p class="eng">${h.fabric} / ${h.scope}</p><a class="key" href="/tools/rack-lab?hw=${h.slug}">Load into Rack &amp; Pod Simulator →</a></article>`).join('')}</div></aside>`:'');
   if(pins.length)$('#clearPins').onclick=()=>{pins=[];render()};
   put('#list',`<div class="record headings">${order.map(([key,title])=>`<button data-sort="${key}">${title} ${sort===key?'↑':sort==='-'+key?'↓':'↕'}</button>`).join('')}<small>Compare</small></div>`+
     filtered.map(h=>`<div class="record"><details ${focus===h?'open':''}><summary><small>${h.vendor} / ${h.scope}</small>${h.name}</summary><p><strong>Manufacturer information</strong><br>${esc(h.spec)}</p><p><strong>Planning assumptions</strong><br>${esc(h.model_note)}</p>${src(h.source,'Documentation')} · <a href="/tools/rack-lab?hw=${h.slug}">Model ↗</a></details>
     <b>${h.rack_kw} kW</b><span>${h.cooling}</span><span>${h.bus}</span><span>${h.status}</span><button data-pin="${h.slug}" aria-pressed="${pins.includes(h)}">${pins.includes(h)?'Unpin':'+ Pin'}</button></div>`).join('')+(filtered.length?'':'<p>No matching systems. Clear one or more filters.</p>'));
 }
 on('#list',e=>{const {sort:k,pin}=e.target.dataset;if(k){sort=sort===k?'-'+k:k;render()}
 if(pin){let h=hw.find(x=>x.slug===pin);if(pins.includes(h))pins=pins.filter(x=>x!==h);else if(pins.length<4)pins.push(h);else return notice('Unpin one system first');render();if(pins.length)$('#pins').scrollIntoView({block:'nearest'})}});
 on('.form',render,'change');on('#reset',()=>{$$('.form select').forEach(x=>x.value='');focus=null;sort='default';render()});render();
}

const homeRef=src('https://www.eia.gov/tools/faqs/faq.php?id=97&t=3','EIA'),waterRef=src('https://www.epa.gov/watersense/how-we-use-water','EPA');
const coolingChoices=[['air','Perimeter air'],['door','Rear door / RDHx'],['dlc','Direct-to-chip · 45°C'],['bath','Immersion']];
const rejects=[['wet','Evaporative tower'],['dry','Closed-loop dry cooler'],['hybrid','Hybrid adiabatic']];
const equivalence='Annual electricity divided by 10,791 kWh per U.S. residential customer (2022, '+homeRef+'). Water divided by a 300 U.S. gallon household day ('+waterRef+'). These are comparisons, not allocations.';
function rack(){
 if(D.nav['/tools/bom-studio'])queueMicrotask(()=>{
  const send=document.createElement('a');
  send.className='key';send.textContent='Send preset to BOM';
  const update=()=>{send.hidden=['custom','orv3'].includes(val('hw'));send.href='/tools/bom-studio?add='+encodeURIComponent(val('hw'))+'&qty='+val('racks')};
  $('#modes').after(send);update();
  $('#hw').addEventListener('change',update);$('#racks').addEventListener('input',update)
 });
 const item=hw.find(h=>h.slug===params.get('hw'))||hw[0];
 app.innerHTML=title('02 / Simulation','Rack & pod lab',lensText('Follow electricity and heat through a rack. Change the equipment or the cooling system and watch what happens.','Steady-state thermal balance • water at 4.186 kJ/kg·K • constant design PUE • 0.95 AC power factor.'))+`<div class="split"><div class="controls block">
 ${select('hw','Hardware preset',[...hw.map(h=>[h.slug,h.name]),['custom','Custom rack']],item.slug)}
 <div id="modes"></div>${range('kw','Design power',5,1000,item.rack_kw,'kW',.1)}
 ${range('racks','Racks',1,64,1)}${range('use','Utilization',1,100,80,'%')}
 ${select('climate','Climate',[['cool','Cool'],['temperate','Temperate'],['hot','Hot']], 'temperate')}
 ${select('cool','Cooling',coolingChoices)}${select('reject','Heat rejection',rejects)}
 ${select('bus','Power bus',['415V AC','48V DC','800V DC'])}
 ${range('dt','Loop ΔT',3,25,10,'K')}
 <details><summary>Floor and weight</summary>${range('foot','Footprint per rack',4,30,18,'ft²',.5)}${range('weight','Loaded weight',100,8000,4000,'lb',10)}${range('limit','Floor rating',100,600,250,'lb/ft²',10)}</details></div>
 <div class="output"><div id="warning" role="status"></div>${frame('rackviz','Power / cooling circuit')}<div class="legend"><span>Power</span><span>Warm return</span><span>Cool supply</span></div><div id="results" class="metrics"></div>
 <div class="buttons"><button class="key" id="share">Copy share link</button><button id="json">JSON spec ↓</button><button id="csv">CSV spec ↓</button></div>
 <details><summary>Model, units and sources</summary><p id="basis"></p><p>IT = design kW × racks × load fraction. Gross = IT × PUE. Annual energy assumes 8,760 hours. PUE starts at 1.32 / 1.19 / 1.10 / 1.06 for air, door, cold plate and immersion. Climate shifts this by −0.02 / 0 / +0.06. Dry rejection adds 0.02 and hybrid adds 0.01.</p><p>Heat capture is 0 / 65 / 90 / 98%. L/min = captured kW × 60 / (4.186 × ΔT). Duty CDUs are sized at 200 kW each at full load before redundancy. Direct WUE assumptions are 1.8 / 0.04 / 0.65 L per IT kWh for wet / dry / hybrid rejection, adjusted by climate. The 45°C dry case still allows for service water. ${equivalence}</p>
 <p>DC current = watts / volts. AC is three-phase at 0.95 PF. Copper is an illustrative equal-current-density comparison against 54V, scaled from up to 200 kg at 1 MW. The 800V estimate is 200 × rack MW × (1 − 54/800). No conductor, structural or cooling design is certified. Verify actual limits with the equipment supplier and site engineer. ${src('https://blogs.nvidia.com/blog/800-vdc-power-architecture-ai-factory/','NVIDIA')} · <a href="/tech/catalog?id=ashrae">Water classes</a></p></details></div></div>`;
 let model={},preset;
 function load(){
  preset=hw.find(h=>h.slug===val('hw'));
  put('#modes',preset&&Object.keys(preset.modes).length?select('mode','Operating envelope',Object.entries(preset.modes).map(([k,v])=>[k,k+' · '+v+' kW']),'MaxP'):'');
  if(preset){$('#kw').value=preset.rack_kw;$('#bus').value=preset.bus;$('#cool').value=preset.cooling==='Air'?'air':'dlc';$('#weight').value=preset.rack_lb||2500}
  put('#basis',preset?'<strong>Manufacturer information</strong><br>'+esc(preset.spec)+' '+src(preset.source)+'<br><br><strong>Planning assumptions</strong><br>'+esc(preset.model_note):'Custom equipment. Check the loaded mass and footprint.');
 }
 load();
 const fields=()=>Object.fromEntries($$('.controls select,.controls input').map(e=>[e.id,e.value]));
 restore(Object.keys(fields()));
 if(val('hw')==='custom')load();
 if($('#mode'))$('#kw').value=preset.modes[val('mode')];else if(preset)$('#kw').value=preset.rack_kw;
 function calc(){
  labels();let n=num('racks'),p=num('kw'),it=p*n*num('use')/100,cl=val('climate'),ct=val('cool'),rej=val('reject'),bus=parseInt(val('bus')),cap={air:0,door:.65,dlc:.90,bath:.98}[ct];
  let pue=({air:1.32,door:1.19,dlc:1.10,bath:1.06}[ct]+{cool:-.02,temperate:0,hot:.06}[cl]+{wet:0,dry:.02,hybrid:.01}[rej]);
  let wue={wet:1.8,dry:.04,hybrid:.65}[rej]*{cool:.85,temperate:1,hot:1.2}[cl],gross=it*pue,flow=it*cap*60/(4.186*num('dt')),load=num('weight')/num('foot'),water=it*24*wue;
  const warning=[];
  if(p>{air:45,door:95,dlc:1000,bath:1000}[ct])warning.push('Thermal redline · '+p+' kW exceeds this cooling scenario.');
  if(load>num('limit'))warning.push('Floor redline · '+fmt(load)+' lb/ft² exceeds '+num('limit')+' lb/ft².');
  if(!warning.length&&cl==='hot'&&rej==='dry')warning.push('Check dry-bulb temperature and the cooler approach before relying on dry operation.');
  if(!warning.length)warning.push('Within the modeled thermal and floor limits');
  text('#warning',warning.join('  /  '));$('#warning').className=warning.join(' ').includes('redline')?'redline':'status';
  let annual=gross*8760,amps=p*1000/(bus===415?Math.sqrt(3)*bus*.95:bus),save=bus===800?200*(p/1000)*(1-54/800)*n:0;
  model={...fields(),it_MW:it/1000,gross_MW:gross/1000,pue,wue_L_kWh:wue,flow_L_min:flow,flow_gpm:flow/3.78541,cdu_count:Math.ceil(n*p*cap/200),floor_psf:load,floor_kg_m2:load*4.88243,design_A:amps,copper_saved_kg:save,annual_kWh:annual,water_L_day:water};
  setUrl(fields());
  const m=metric;
  put('#results',(eng()?m('IT load',fmt(it/1000,4)+' MW')+m('Facility',fmt(gross/1000,4)+' MW')+m('PUE / WUE',fmt(pue,2)+' / '+fmt(wue,3),'WUE in L/kWh IT')+m('Coolant flow',fmt(flow)+' L/min',fmt(flow/3.78541)+' US gpm')+m('CDU duty',model.cdu_count,'200 kW per CDU')+m('Floor load',fmt(load)+' lb/ft²',fmt(load*4.88243)+' kg/m²')+m('Design current',fmt(amps)+' A','per rack')+m('Copper avoided',fmt(save)+' kg','800V benchmark, total'):m('Homes equivalent',fmt(annual/10791,0),'annual electricity')+m('Water equivalent',fmt(water/1135.623),'households per day')+m('Power supply',fmt(gross/950,3)+' MVA','at 0.95 power factor')+m('Heat to liquid',fmt(it*cap)+' kW','at current utilization'))+
   m('Direct water',fmt(water,0)+' L/day',fmt(it*24*1.8*{cool:.85,temperate:1,hot:1.2}[cl],0)+' L/day tower case')+m('Annual draw',fmt(annual/1e6,3)+' GWh'));
  $('#rackviz').setAttribute('aria-label',n+' racks at '+p+' kW. '+(flow?fmt(flow)+' L/min, '+model.cdu_count+' duty CDUs.':'Air cooling, no rack coolant loop.')+' '+fmt(water,0)+' liters of direct water daily.');
  $('#rackviz').reveal?.();
 }
 on('.controls',e=>{if(e.target.id==='hw')load();if(e.target.id==='mode')$('#kw').value=preset.modes[e.target.value];if(e.target.id==='kw'){$('#hw').value='custom';load()}calc()},'input');
 on('#json',()=>download(new Blob([JSON.stringify(model,null,2)],{type:'application/json'}),'rack-study.json'));
 on('#csv',()=>download(new Blob(['field,value\n'+Object.entries(model).map(e=>e.join(',')).join('\n')],{type:'text/csv'}),'rack-study.csv'));
 on('#share',()=>copy());refresh=calc;calc();
 draw('#rackviz',(c,w,h,t,k)=>{
   grid(c,w,h);
   const rack=w*.205,cdu=w*.51,fan=w*.83,top=54,bottom=h-45,mid=(top+bottom)/2,slot=(bottom-top)/18;
   const half=Math.min(39,w*.082),small=w<500,liquid=model.flow_L_min>0;
   const speed=.45+num('use')*.012,flowSpeed=.42+Math.min(1.9,model.flow_L_min/(340*num('racks')));
   function tag(v,x,y,col=mono(),max=w*.28){
     c.save();c.fillStyle=col;c.textAlign='center';c.font=(small?'10':'12')+'px Inter, sans-serif';
     c.fillText(v,x,y,max);c.restore()
   }
   function housing(x,y,dx,dy){
     c.save();c.fillStyle=light()?'#f6fbff':'#091829';c.strokeStyle=blue();
     c.fillRect(x,y,dx,dy);c.strokeRect(x,y,dx,dy);
     c.globalAlpha=.32;c.strokeRect(x+3,y+3,dx-6,dy-6);c.restore()
   }
   function impeller(x,y,r){
     c.save();c.translate(x,y);c.strokeStyle=blue();c.fillStyle=blue();
     c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();c.rotate(t*speed);
     for(let j=0;j<8;j++){
       c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.25,-r*.6,r*.86,-r*.38);
       c.quadraticCurveTo(r,0,0,0);c.globalAlpha=.55;c.fill()
     }
     c.globalAlpha=1;c.beginPath();c.arc(0,0,r*.15,0,Math.PI*2);c.fill();c.restore()
   }
   const coolName={door:'Rear door',dlc:'Cold plates',bath:'Immersion',air:'Air cooling'}[val('cool')];
   const rejection={wet:'Wet tower',dry:'Dry cooler',hybrid:'Hybrid'}[val('reject')];
   tag(fmt(num('racks')*k,0)+' × '+fmt(num('kw')*k)+' kW',rack,20);
   tag(liquid?fmt(model.flow_L_min*k,0)+' L/min':'Room air',cdu,20,aqua());
   tag(fmt(model.water_L_day*k,0)+' L/day',fan,20);
   tag(val('bus'),rack,37,blue());
   tag(liquid?fmt(model.cdu_count*k,0)+' duty CDU'+(model.cdu_count!==1?'s':''):'Air handler',cdu,37);
   tag(rejection,fan,37);
   housing(rack-half,top,half*2,bottom-top);
   const rail=rack-half-9;
   wire(c,[[0,top],[rail,top],[rail,bottom]],t*speed,1,12);
   for(let i=0;i<18;i++){
     const y=top+slot*(i+.5);
     c.fillStyle=blue();c.fillRect(rail,y,9,1);
     c.globalAlpha=.44;c.strokeStyle=mono();c.strokeRect(rack-half+4,y-slot*.36,half*2-8,slot*.72);c.globalAlpha=1;
     for(let j=0;j<10;j++){
       c.globalAlpha=.18+.57*Math.pow(Math.sin(i+j*.4+t*speed),2);
       c.fillRect(rack-half+7+j*(half*2-22)/10,y-1,1.5,1.5)
     }
     c.globalAlpha=1;c.fillStyle=aqua();c.fillRect(rack+half-10,y-1,2,2)
   }
   const m=Math.min(35,w*.067),r=Math.min(25,w*.056,(bottom-top)*.115);
   const y1=mid-(bottom-top)*.21,y2=mid+(bottom-top)*.21;
   housing(cdu-m,y1-15,2*m,y2-y1+30);
   if(liquid){
     for(let j=0;j<9;j++){
       c.strokeStyle=j%2?warm():aqua();c.globalAlpha=.75;
       const x=cdu-m+6+(m*2-12)*j/8;
       c.beginPath();c.moveTo(x,y1-5);c.lineTo(x,mid-4);c.stroke()
     }
     c.globalAlpha=1;impeller(cdu,(y2+mid)/2+3,Math.min(m*.65,(y2-mid)/2-1))
   }else impeller(cdu,mid,m*.77);
   housing(fan-r-6,mid-r*3.54,r*2+12,r*7.08);
   for(let i=-1;i<=1;i++)impeller(fan,mid+i*r*2.18,r);
   const source=rack+half,sink=fan-r-6,src2=cdu+m;
   c.setLineDash(liquid?[]:[4,4]);
   wire(c,[[source,y1],[cdu-m,y1]],t*(liquid?flowSpeed:speed),1,5,warm());
   wire(c,[[cdu-m,y2],[source,y2]],t*(liquid?flowSpeed:speed),1,5,aqua());
   c.setLineDash([]);
   wire(c,[[src2,y1],[sink,y1]],t*speed,1,6,warm());
   wire(c,[[sink,y2],[src2,y2]],t*speed,1,6,aqua());
   if(!small){
    tag(liquid?'Return →':'Exhaust →',(source+cdu-m)/2,y1-10,warm(),cdu-m-source-4);
    tag(liquid?'← Supply':'← Cool air',(source+cdu-m)/2,y2+19,aqua(),cdu-m-source-4);
    tag('Heat →',(src2+sink)/2,y1-10,warm(),sink-src2-4);
    tag('← Cooled',(src2+sink)/2,y2+19,aqua(),sink-src2-4)
   }
   tag(coolName,rack,h-18);tag(liquid?'Loop ΔT '+num('dt')+' K':'Room loop',cdu,h-18);tag('Heat rejection',fan,h-18);
 });
}

function impact(){
 let facility=siteBy(params.get('id'));
 app.innerHTML=title('06 / Public impact','In my backyard',lensText('How much electricity and water might a campus use? Explore an operating site, its full buildout or a project of your own.','Choose a fixed facility capacity or an IT design load. The model applies utilization, PUE and direct WUE once, then annualizes the result.'))+
 `<div class="impactLayout"><section class="block impactInputs">${picker('nearby')}
 <div class="row"><h3 id="place"></h3><button id="custom">Custom site</button></div><p id="region"></p><div id="siteCapacity"></div><div id="phaseSelect"></div>
 <div id="customPower">${range('mw','IT design load',10,2000,300,'MW')}</div>
 ${range('util','Average utilization',1,100,80,'%')}
 ${select('type','Heat rejection',rejects)}
 ${select('fuel','Power source',[['grid','Grid supply'],['gas','On-site gas'],['clean','Contracted clean power']])}
 <div class="buttons"><button id="impactLink" class="key">Copy scenario</button><button id="impactCsv">CSV ↓</button></div>
 </section>
 <div class="impactOut"><div id="energyFlow" class="block"></div><div id="impact" class="metrics"></div>
 <section class="block waterBlock"><small>Cooling comparison</small><h2>Daily site water</h2><p id="waterBasis"></p><div id="water"></div><div class="waterDelta" id="saved"></div></section></div></div>
 <details class="modelMath"><summary>Show math &amp; sources</summary><p id="mathDetail"></p><p>For a fixed site rating, IT capacity equals the site rating divided by PUE. At a fixed IT load, multiply by PUE to estimate total site power. Average IT demand × 8,760 hours × PUE gives facility energy in MWh. Modeled PUE is 1.18 wet, 1.12 dry and 1.15 hybrid. The corresponding site water rates are 1.80, 0.04 and 0.65 L per kWh of IT energy. The dry model assumes a 45°C loop. Electricity generation and construction water are excluded. ${equivalence}</p>
 <p>Backup scale assumes 3 MW generator blocks plus one spare, with 100 m² per block before setbacks and fuel. Staffing estimates use IT capacity and the editable headcounts below. They do not predict local hiring. Grid and gas carbon factors are illustrative 400 and 500 g/kWh. Contracted clean power uses a zero contractual factor, separate from physical grid emissions.</p>
 <p>Ask the utility for a site-specific study. A grid region alone cannot tell you whether the site has a connection. ${src('https://emp.lbl.gov/queues','Berkeley Lab')} · ${src('https://www.energy.gov/cmei/femp/cooling-water-efficiency-opportunities-federal-data-centers','DOE')}</p>
 ${range('jobs','Operating roles per 100 MW',0,250,40)}${range('build','Temporary construction roles per 100 MW',0,3000,500)}</details>`;
 let report;
 function inspect(phase){
  text('#place',facility?facility.name:'Custom campus');
  const d=facility?.capacity;
  text('#region',facility?where(facility)+' / Grid reference · '+gridLabel(facility):'Set an IT design load between 10 and 2,000 MW.');
  put('#siteCapacity',facility?capacityView(facility):'');
  const options=[];
  if(d){
   options.push(['operating','Operating · '+powerLabel(d.operating_mw)],['buildout','Full buildout · '+powerLabel(d.buildout_mw)]);
   if(d.it_mw>0)options.push(['it','Operating IT · '+powerLabel(d.it_mw)])
  }
  options.push(['custom','Custom IT scenario']);
  if(!d)phase='custom';
  put('#phaseSelect',select('phase','Power basis',options,phase));
  $('#phaseSelect').hidden=!d;
 }
 function calc(){
  labels();
  const phase=val('phase'),d=facility?.capacity,custom=phase==='custom',siteBasis=phase==='buildout'||phase==='operating',factor=num('util')/100;
  const pue={wet:1.18,dry:1.12,hybrid:1.15}[val('type')],rate={wet:1.8,dry:.04,hybrid:.65}[val('type')];
  const selected=custom?num('mw'):phase==='it'?d.it_mw:phase==='operating'?d.operating_mw:d.buildout_mw;
  const v=siteBasis?selected/pue:selected,gross=siteBasis?selected:v*pue,avg=v*factor,daily=avg*24000,annual=gross*factor*8760,units=v>0?Math.ceil(gross/3)+1:0;
  $('#customPower').hidden=!custom;
  const water=daily*rate,emissions=annual*{grid:.4,gas:.5,clean:0}[val('fuel')],desc=siteBasis?'Fixed facility capacity':'Fixed IT capacity';
  put('#energyFlow',`<div class="row"><small>${desc}</small><span class="phase">${!v?'No operating load':phase==='buildout'?'Planned scenario':'Modeled scenario'}</span></div>
  <div class="loadLine"><div><small>Site peak</small><strong>${powerLabel(gross)}</strong></div><div><small>Annual electricity</small><strong>${fmt(annual/1000,2)} GWh</strong></div></div>
  <div class="energyRail" role="img" aria-label="${fmt(v)} MW IT and ${fmt(gross-v)} MW overhead"><i style="width:${v?100/pue:0}%"></i></div>
  <div class="legend"><span>IT · ${powerLabel(v)}</span><span>Cooling &amp; overhead · ${powerLabel(gross-v)}</span></div>
  <p>${!v?'This record has zero operating capacity. Select full buildout to model the proposed campus.':siteBasis?'Changing cooling holds total site power fixed and changes the IT capacity it can serve.':'Changing cooling holds IT power fixed and changes the electricity the site draws.'}</p>`);
  put('#impact',metric('Equivalent homes',fmt(annual*1000/10791,0),'annual electricity')+metric('Household water',fmt(water/1135.623,0),'equivalents per day')+metric('Backup footprint',fmt(units*100)+' m²',units?units+' × 3 MW incl. spare':'No backup load')+metric('Jobs scenario',fmt(v*num('jobs')/100,0)+' ongoing',fmt(v*num('build')/100,0)+' temporary roles')+metric('Average site load',powerLabel(gross*factor),'PUE '+pue)+metric('Source scenario',fmt(emissions,0)+' t CO₂/yr','illustrative operational factor')+(eng()?metric('Grid peak',powerLabel(gross))+metric('Site WUE',fmt(rate,2)+' L/kWh')+metric('IT energy',fmt(avg*8760/1000,2)+' GWh/yr'):''));
  text('#waterBasis','Each option below serves the same '+powerLabel(avg)+' average IT load. Water use is modeled, not metered.');
  const choices=[['wet','Evaporative tower',1.8],['hybrid','Hybrid adiabatic',.65],['dry','Closed loop · dry',.04]];
  put('#water',choices.map(([key,n,k])=>`<button data-rejection="${key}" aria-pressed="${key===val('type')}"><span>${n}</span><b>${fmt(daily*k,0)} L</b><span class="track"><i style="width:${daily?100*k/1.8:0}%"></i></span></button>`).join(''));
  text('#saved',daily?fmt(daily*(1.8-.04),0)+' fewer liters per day with dry cooling than with a tower.':'No direct cooling water at zero load.');
  text('#mathDetail',powerLabel(v)+' IT × '+num('util')+'% utilization × '+pue+' PUE × 8,760 hours ≈ '+fmt(annual,0)+' MWh/year. Daily water = '+fmt(daily,0)+' IT kWh × '+rate+' L/kWh.');
  report={site:facility?.name||'Custom campus',phase,capacity_as_of:custom?'':d.as_of,site_mw:gross,it_mw:v,utilization_pct:num('util'),cooling:val('type'),pue,wue_L_kWh:rate,energy_mwh_year:annual,direct_water_l_day:water,power_supply:val('fuel'),modeled_co2_t_year:emissions,backup_units:units,temporary_jobs:Math.round(v*num('build')/100),operating_jobs:Math.round(v*num('jobs')/100)};
  setUrl({...facility?{id:facility.id}:{},phase,...custom?{mw:num('mw')}:{},type:val('type'),fuel:val('fuel'),util:num('util'),jobs:num('jobs'),build:num('build')})
 }
 function load(f,phase){
   facility=f;
   inspect(phase|| (f?.capacity?.operating_mw>0?'operating':'buildout'));calc()
 }
 pick('nearby',f=>load(f));
 on('#custom',()=>load(null));
 on('main',e=>{if(e.target.matches('select,[type=range]'))calc()},'input');
 on('#water',e=>{const b=e.target.closest('button');if(b){$('#type').value=b.dataset.rejection;calc();$('#water [aria-pressed=true]').focus({preventScroll:true})}});
 on('#impactLink',()=>copy());on('#impactCsv',()=>exportRows([Object.keys(report),Object.values(report)],'impact-model.csv'));
 restore(['mw','type','fuel','util','jobs','build']);
 load(facility,params.get('phase')||(params.has('mw')?'custom':null));
 refresh=calc
}
function globe(){
 let chosen=siteBy(params.get('id')),lng=-(chosen?.lon??-32)*rad,lat=(chosen?.lat??22)*rad,zoom=1,drag=null,points=[],still=!!chosen||motion.matches;
 let mode=['rated','building'].includes(params.get('layer'))?params.get('layer'):'all';
 const qualifies=f=>mode==='rated'?!!f.capacity:mode==='building'?/under construction/i.test(f.status):true;
 if(chosen&&!qualifies(chosen))mode='all';
 app.className='atlas';
 app.innerHTML=`<div class="earth"><canvas id="sphere" aria-label="Rotatable globe showing facility locations"></canvas>
 <div class="maptitle"><small>01 / Global atlas</small><h1>Data centers<br><span>on Earth.</span></h1><p>Drag to rotate · Select a point</p>
 <div class="layers" role="group" aria-label="Map layer"><button data-layer="all">All</button><button data-layer="rated">Power data</button><button data-layer="building">Construction</button></div>
 <div id="globeStats" class="globeTotals" aria-live="polite"></div></div><div id="hoverSite" hidden></div>
 <div class="mapkeys"><button id="hud" aria-expanded="${!!chosen}">${chosen?'Hide panel':'Find a site'}</button><button id="in" aria-label="Zoom in">+</button><button id="out" aria-label="Zoom out">−</button><button id="spin">Pause</button></div>
 <aside id="panel" ${chosen?'':'hidden'}>${picker('locate')}<div id="lookup"></div></aside>
 <small class="credit">Land · Natural Earth / ODC Matrix</small></div>`;
 function layer(){
  const rows=sites.filter(qualifies),known=rows.filter(f=>f.capacity),mw=k=>known.reduce((a,b)=>a+b.capacity[k],0);
  const stats=mode==='rated'?[[fmt(mw('operating_mw')/1000,2),'GW operating'],[fmt(mw('buildout_mw')/1000,2),'GW buildout']]:[[fmt(rows.length),'Sites'],[fmt(new Set(rows.map(f=>f.cc)).size),'Countries']];
  put('#globeStats',stats.map(([n,k])=>`<div><strong>${n}</strong><small>${k}</small></div>`).join('')+(mode==='rated'?`<p><span class="siteCount">${known.length}</span> matched sites · ${known.length?asOf(known[0]):''}</p>`:''));
  document.querySelectorAll('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layer===mode))
 }
 const state=()=>setUrl({...chosen?{id:chosen.id}:{},...mode!=='all'?{layer:mode}:{}});
 on('.layers',e=>{
   const b=e.target.closest('[data-layer]');if(!b)return;
   mode=b.dataset.layer;if(chosen&&!qualifies(chosen)){chosen=null;open(false)}
   $('#hoverSite').hidden=true;layer();state();render();sphere.reveal()
 });
 layer();
 function open(show){$('#panel').hidden=!show;$('#hud').setAttribute('aria-expanded',show);text('#hud',show?'Hide panel':'Find a site')}
 function render(){
  const f=chosen;
  put('#lookup',!f?'<p>Search by name, operator or metro. Select a facility to view the record and open its impact model.</p>':`<small>${esc(where(f))}</small><h2>${esc(f.name)}</h2><p>${esc(f.operator||'Operator unavailable')} / ${esc(f.status)}</p>${capacityView(f)}${eng()?metric('Grid reference',esc(gridLabel(f))):metric('Location',esc(f.city||f.town||f.cc))}<div class="buttons"><a href="/tools/compare?ids=${enc(f.id)}">Compare →</a><a href="${scenarioUrl(f)}">Impact →</a></div>`);
  text('#spin',still?'Rotate':'Pause');$('#sphere').setMotion?.(!still);$('#sphere').repaint?.()
 }
 function focus(f){chosen=f;lng=-f.lon*rad;lat=f.lat*rad;still=true;open(true);if(!qualifies(f)){mode='all';layer()}state();$('#hoverSite').hidden=true;render()}
 pick('locate',focus);on('#hud',()=>open($('#panel').hidden));
 on('#in',()=>{zoom=Math.min(10,zoom*1.45);render()});on('#out',()=>{zoom=Math.max(.65,zoom/1.45);render()});on('#spin',()=>{still=!still;render()});
 const sphere=$('#sphere'),earth=land.map(([lon,lat])=>vector({lon,lat})),records=sites.map(vector);
 const tip=$('#hoverSite');
 function nearest(x,y,radius){
  let hit=null,d=radius;
  for(const [px,py,f] of points){
    const r=Math.hypot(x-px,y-py);if(r<d){d=r;hit=f}
  }
  return hit
 }
 function hint(e){
  const f=e.pointerType==='mouse'?nearest(e.offsetX,e.offsetY,12):null;
  tip.hidden=!f;if(!f){sphere.style.cursor='grab';return}
  sphere.style.cursor='pointer';
  tip.textContent=f.name+(f.capacity?' · '+powerLabel(f.capacity.operating_mw)+' operating':'');
  tip.style.left=clip(e.offsetX+14,10,sphere.clientWidth-tip.offsetWidth-10)+'px';
  tip.style.top=clip(e.offsetY-46,10,sphere.clientHeight-tip.offsetHeight-10)+'px'
 }
 sphere.onpointerleave=()=>tip.hidden=true;
 sphere.onpointerdown=e=>{tip.hidden=true;sphere.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,lng,lat];still=true;render()};
 sphere.onpointermove=e=>{if(!drag)return hint(e);lng=drag[2]+(e.clientX-drag[0])*.005/zoom;lat=clip(drag[3]+(e.clientY-drag[1])*.005/zoom,-1.55,1.55);sphere.repaint()};
 sphere.onpointercancel=()=>drag=null;
 sphere.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   const hit=nearest(e.offsetX,e.offsetY,22);
   if(hit)focus(hit);else open(true)
 }drag=null};
 let prev=0;
 draw('#sphere',(c,w,h,t,k)=>{
   if(!still&&tip.hidden&&prev)lng+=Math.min(.1,t-prev)*.036;prev=t;
   const r=Math.min(w*(w<800?.475:.385),h*(w<800?.365:.49))*zoom,cx=w<800?w*.5:w*.60,cy=h*(w<800?.59:.5),u=Math.cos(lng),v=Math.sin(lng),s=Math.sin(lat),q=Math.cos(lat);
   const halo=c.createRadialGradient(cx,cy,r*.62,cx,cy,r*1.12);
   halo.addColorStop(0,'#009cff00');halo.addColorStop(.75,'#039eff12');halo.addColorStop(.76,'#0ab4ff31');halo.addColorStop(1,'#009cff00');
   c.fillStyle=halo;c.fillRect(0,0,w,h);
   c.strokeStyle=blue();c.globalAlpha=.58;c.beginPath();c.arc(cx,cy,r,0,2*Math.PI);c.stroke();
   function cloud(list,size){
    c.fillStyle=size===1?blue():mono();
    for(let i=0;i<list.length;i++){
     const [a,b,d]=list[i],z=d*u-a*v,depth=z*q+s*b;if(depth<0)continue;
     const x=cx+r*(a*u+d*v),y=cy-r*(b*q-z*s);
     if(x<0||x>w||y<0||y>h)continue;
     c.globalAlpha=(size===1?.29:.65)+depth*.34;
     if(size===2&&!qualifies(sites[i]))continue;
     if(size===2)c.globalAlpha*=k;
     if(size===2&&sites[i].capacity){
       c.save();const f=sites[i],grow=1+Math.sin(t*2+i)*.13;
       c.globalAlpha=.23*k;c.fillStyle=f.capacity.operating_mw?blue():warm();
       c.beginPath();c.arc(x+1,y+1,(2+Math.log10(1+f.capacity.buildout_mw))*grow,0,2*Math.PI);c.fill();
       if(mode==='rated'){c.globalAlpha=k;c.fillRect(x,y,2,2);c.globalAlpha=.6*k;c.strokeStyle=c.fillStyle;c.stroke()}
       c.restore();
     }c.fillRect(x,y,size,size);
     if(size===2){points.push([x,y,sites[i]]);if(sites[i]===chosen){c.beginPath();c.arc(x,y,9+2*Math.sin(t*3),0,Math.PI*2);c.stroke()}}
    }
   }
   points=[];cloud(earth,1);cloud(records,2);
 });
 motion.addEventListener('change',()=>{if(motion.matches){still=true;render()}});
 refresh=render;render();
}
// Each trace is a conceptual cutaway. Illustrations have no numerical scale.
const diagrams={
 plate:['Cold plate','Heat moves into coolant','M51 28h138v58H51zM60 38h120v38H60zM78 86v6h84v-6M91 98v-4m29 4v-4m29 4v-4','M14 45h151q7 0 7 6t-7 6H74q-7 0-7 6t7 6h152'],
 exchanger:['Two sealed loops','Heat crosses the plates','M79 13h82v82H79zM91 18v72m10-72v72m10-72v72m18-72v72m10-72v72m10-72v72M40 54h28l-7-7m7 7-7 7M172 54h28l-7-7m7 7-7 7','M10 25h98v58H10','M230 83h-98V25h98'],
 cooler:['Heat rejection','Water and outdoor air','M52 36h136v49H52zM57 46h126M57 58h126M57 70h126M80 94V14l-6 7m6-7 6 7m34 73V14l-6 7m6-7 6 7m34 73V14l-6 7m6-7 6 7','M15 40h159q9 0 9 9t-9 9H66q-9 0-9 9t9 9h159'],
 tank:['Immersion tank','Fluid carries away heat','M46 18v69h148V18M55 37q10-5 20 0t20 0t20 0t20 0t20 0t20 0h10M70 75V44h8v31zm31 0V44h8v31zm31 0V44h8v31zm31 0V44h8v31z','M14 79h38q10 0 10-10V55m25 19V47m31 27V47m31 27V47m30 27V47q0-18 18-18h29'],
 transformer:['Transformer','Coupled windings','M83 17h74v74H83zM94 28h52v52H94zM110 54h20l-6-6m6 6-6 6','M9 29h86q14 6 0 12H77q-14 6 0 12h18q14 6 0 12H77q-14 6 0 12h18','M145 77h18q14-6 0-12h-18q-14-6 0-12h18q14-6 0-12h-18q-14-6 0-12h86'],
 reserve:['Backup supply','Stored energy joins the bus','M95 60h50v32H95zM99 64v24h42V64zM105 76h7m16 0h7m-3-4v8M118 26l-11-8m22 8h-3M89 25h5','M12 26h82m32 0h102','M120 60V45l29-19h79'],
 bus:['Busway','Power taps feed racks','M29 19h182v13H29zM43 56h28v37H43zm63 0h28v37h-28zm63 0h28v37h-28zM47 65h20m39 0h24m43 0h20M47 74h20m39 0h24m43 0h20M47 83h20m39 0h24m43 0h20','M12 25h208M57 25v30M120 25v30M183 25v30'],
 supply:['Generation','Power feeds a shared bus','M40 54a30 30 0 1 0 60 0a30 30 0 1 0-60 0M51 54q10-30 19 0t19 0M150 26v56m12-56v56M199 34h25v40h-25z','M100 54h50M162 54h37'],
 optical:['Optical link','Signals cross a fiber pair','M14 25h49v58H14zM177 25h49v58h-49zM25 46h24V34H25zm0 28h24V62H25zm166-28h24V34h-24zm0 28h24V62h-24z','M49 40h35c34 0 38 28 72 28h35','M191 40h-35c-34 0-38 28-72 28H49'],
 fabric:['Spine and leaf','Parallel switching paths','M57 16h41v18H57zm85 0h41v18h-41zM21 73h42v18H21zm78 0h42v18H99zm78 0h42v18h-42zM42 73l121-39-43 39-43-39 121 39','M42 73l35-39 43 39','M120 73l43-39 35 39'],
 silicon:['Board interconnect','Links between devices','M16 15h208v78H16zM37 28h52v52H37zm6 6h40v40H43zM151 28h52v52h-52zm6 6h40v40h-40zM50 23v-7m12 7v-7m12 7v-7m91 7v-7m12 7v-7m12 7v-7','M89 39h21l14 14h27M89 49h17l14 14h31M89 59h13l14 14h35','M151 43h-22l-14-14H89'],
 storage:['Storage array','Requests fan out to drives','M25 35h45v38H25zM146 13h64v20h-64zm0 31h64v20h-64zm0 31h64v20h-64zM152 23h8m-8 31h8m-8 31h8','M70 54h38V23h38M70 54h76M70 54h38v31h38'],
 efficiency:['Efficiency ratio','Resource use per IT unit','M56 22h128v64H56zM74 54h92M91 39h58m-47 30h36M32 34h10m-5-5v10M198 75h10','M92 37h56M102 67h36'],
 queue:['Interconnection','Projects await grid review','M21 40h26v27H21zm40 0h26v27H61zm40 0h26v27h-26zM157 25v57m7-57v57M203 21l-17 66m17-66 17 66m-31-45h28m-33 18h38','M13 54h135l-7-7m7 7-7 7M170 54h17']
};
const illustrationKeys={
 plate:'plate pg25 powerloop warm ashrae',exchanger:'cdu rdhx',cooler:'dry tower adiabatic air',tank:'dielectric immersion',
 transformer:'grid sst',reserve:'sts bess ups redundancy tier',bus:'bus sidecar',supply:'turbine sofc smr',
 optical:'osfp lpo hollow',fabric:'uec xdr peering exchange',silicon:'vrm cpo ualink nvlink pcie cxl bluefield',
 storage:'lake nvme',efficiency:'pue wue cue',queue:'ercot pjm queue'
};
function blueprint(key){
 const kind=Object.keys(illustrationKeys).find(k=>illustrationKeys[k].split(' ').includes(key))||'exchanger';
 const [label,explain,structure,...lines]=diagrams[kind];
 return `<div class="blueprint" data-diagram="${kind}"><small>${label}</small>
 <svg viewBox="0 0 240 108" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
 <path d="M6 13V6h7m214 0h7v7M6 95v7h7m214 0h7v-7" opacity=".6"/>
 <path d="${structure}" stroke-width="1.3"/>
 ${lines.map(d=>`<g><path d="${d}" stroke-width="4" opacity=".14"/><path d="${d}" opacity=".7"/><path class="tracer" d="${d}" pathLength="100" stroke-width="2.6" stroke-linecap="round"/></g>`).join('')}
 </svg><span>${explain}</span></div>`
}
function spotter(){
 app.innerHTML=title('07 / Field spotter','The darkroom','Prepare a private copy of a site photograph. All image processing happens on this device. No file is sent to the server.')+
 `<div class="split"><div><label id="drop">Drop a JPEG, PNG or WebP here<input type="file" accept="image/jpeg,image/png,image/webp" id="file"><small>10 MB · 24 megapixels maximum</small></label><div id="feedback" role="status"></div><div id="clean"></div></div>
 <figure class="lightbox" tabindex="0" aria-label="Public field photographs. Use left and right arrow keys to change photographs."><img id="plate" alt=""><figcaption aria-live="polite"></figcaption><div id="levels"></div><div class="row"><button id="prev">← Previous</button><small id="frame"></small><button id="next">Next →</button></div></figure></div><div class="gallery"></div>`;
 let no=0,url,job=0;
 const plate=$('#plate');
 function exposure(){
   if(!plate.naturalWidth||!plate.src.endsWith('/'+D.photos[no][0]+'.webp'))return;
   // Read only the currently selected public WebP. No user file is sampled.
   const sample=document.createElement('canvas'),ctx=sample.getContext('2d');
   const w=sample.width=240,h=sample.height=Math.max(1,Math.round(w*plate.naturalHeight/plate.naturalWidth));
   ctx.drawImage(plate,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h).data,bins=new Uint32Array(64);
   let sum=0;
   for(let j=0;j<pixels.length;j+=4){
     const y=Math.round(.2126*pixels[j]+.7152*pixels[j+1]+.0722*pixels[j+2]);
     bins[y>>2]++;sum+=y
   }
   const max=Math.max(...bins),mean=fmt(sum/(w*h*255)*100,1);
   put('#levels',`<div class="photoFacts"><small>${fmt(plate.naturalWidth)} × ${fmt(plate.naturalHeight)} px</small><span>Mean brightness <strong>${mean}%</strong></span></div>
    <svg class="histogram" viewBox="0 0 320 48" preserveAspectRatio="none" role="img" aria-label="Sampled brightness from shadows to highlights, average ${mean} percent">${Array.from(bins,(n,i)=>{const height=n/max*46;return `<rect x="${5*i}" y="${48-height}" width="4" height="${height}" style="--delay:${i*5}ms;opacity:${.43+i*.009}"/>`}).join('')}</svg>
    <div class="photoFacts"><small>Shadows</small><small>Midtones</small><small>Highlights</small></div>`);
   plate.classList.add('exposed')
 }
 plate.onload=exposure;
 plate.onerror=()=>text('#levels','Photograph unavailable. Try another frame.');
 on('.lightbox',e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selectImage(no+(e.key==='ArrowLeft'?-1:1))}
 },'keydown');
 function selectImage(i){no=(i+D.photos.length)%D.photos.length;const [k,caption,link]=D.photos[no];plate.classList.remove('exposed');put('#levels','');$('#plate').src='/wave3/'+k+'.webp';$('#plate').alt=caption;put('figcaption',esc(caption)+' · '+src(link,'CC0 / Commons'));text('#frame',(no+1)+' / '+D.photos.length);$$('.gallery button').forEach((b,i)=>b.setAttribute('aria-pressed',i===no))}
 put('.gallery',D.photos.map(([k,caption],i)=>`<button data-i="${i}"><img loading="lazy" src="/wave3/${k}.webp" alt="${esc(caption)}"></button>`).join(''));
 on('.gallery',e=>{const b=e.target.closest('button');if(b)selectImage(+b.dataset.i)});on('#prev',()=>selectImage(no-1));on('#next',()=>selectImage(no+1));selectImage(0);
 async function scrub(file){
   const token=++job;if(url)URL.revokeObjectURL(url);put('#clean','');text('#feedback','Checking file…');
   const reject=()=>{throw Error('Invalid file')};
   try{
    if(!file||file.size>10*1024*1024)reject();
    const raw=new Uint8Array(await file.arrayBuffer()),prefix=String.fromCharCode(...raw.subarray(0,12));
    const kind=prefix.startsWith('\xff\xd8\xff')?'jpeg':prefix.startsWith('\x89PNG\r\n\x1a\n')?'png':prefix.startsWith('RIFF')&&prefix.slice(8)==='WEBP'?'webp':null;
    if(!kind||/<\s*(svg|script)\b/i.test(new TextDecoder().decode(raw)))reject();
    const bmp=await createImageBitmap(new Blob([raw],{type:'image/'+kind}));
    if(bmp.width*bmp.height>24e6){bmp.close();reject()}
    const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,0,0);bmp.close();
    if(token!==job)return;
    put('#clean',`<p id="redactHelp">Drag a black box over each face, badge or serial number. Check the entire image before sharing.</p>
      <canvas aria-label="Photo redaction area" aria-describedby="redactHelp"></canvas>
      <div class="darkroom-tools"><button id="undo" disabled>Undo box</button><button id="makeSafe">Prepare JPEG</button></div>
      <div id="photoInfo" class="photoFacts"></div><a id="photoSave" class="key" download="field-photo.jpg" hidden>Save clean JPEG ↓</a>`);
    const view=$('#clean canvas'),draw=view.getContext('2d'),save=$('#photoSave'),boxes=[];
    const ratio=Math.min(1,1400/Math.max(c.width,c.height));
    view.width=Math.max(1,Math.round(c.width*ratio));view.height=Math.max(1,Math.round(c.height*ratio));
    let start=null,version=0;
    function paint(context,w,h,extra){
      context.drawImage(c,0,0,w,h);context.fillStyle='#000';
      for(const [l,t,r,b] of extra?[...boxes,extra]:boxes){
        const x=Math.floor(l*w),y=Math.floor(t*h);
        context.fillRect(x,y,Math.ceil(r*w)-x,Math.ceil(b*h)-y)
      }
    }
    function invalidate(){
      version++;save.hidden=true;save.removeAttribute('href');
      if(url)URL.revokeObjectURL(url);url=null;
      text('#photoInfo','');text('#feedback','Review the black boxes, then prepare a new JPEG.');
    }
    function point(e){
      const r=view.getBoundingClientRect(),clip=x=>Math.max(0,Math.min(1,x));
      return [clip((e.clientX-r.left-view.clientLeft)/view.clientWidth),clip((e.clientY-r.top-view.clientTop)/view.clientHeight)]
    }
    function box(e){
      const [x,y]=point(e),[a,b]=start;
      return [Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)]
    }
    function redraw(active){paint(draw,view.width,view.height,active);$('#undo').disabled=!boxes.length}
    view.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      invalidate();start=point(e);view.setPointerCapture(e.pointerId)
    };
    view.onpointermove=e=>{if(e.isPrimary&&start)redraw(box(e))};
    view.onpointerup=e=>{
      if(!e.isPrimary||!start)return;
      const b=box(e);start=null;
      if(b[2]>b[0]&&b[3]>b[1])boxes.push(b);
      redraw()
    };
    view.onpointercancel=()=>{start=null;redraw()};
    $('#undo').onclick=()=>{if(!start){invalidate();boxes.pop();redraw()}};
    async function prepare(){
      if(start||token!==job)return;
      const revision=++version;
      const result=document.createElement('canvas');result.width=c.width;result.height=c.height;
      paint(result.getContext('2d'),c.width,c.height);
    const blob=await new Promise(resolve=>result.toBlob(resolve,'image/jpeg',.94)),bytes=new Uint8Array(await blob.arrayBuffer());
    // Strip all APPn and comment segments, including color profiles. Only a
    // fresh browser encoder stream reaches this stage, never the input bytes.
    let i=2,pieces=[bytes.slice(0,2)],scan=false;
    while(i+4<bytes.length){
      if(bytes[i]!==255)reject();const tag=bytes[i+1],len=(bytes[i+2]<<8)+bytes[i+3];
      if(tag===218){pieces.push(bytes.slice(i));scan=true;break}
      if(len<2||i+len+2>bytes.length)reject();
      if(!(tag>=224&&tag<=239)&&tag!==254)pieces.push(bytes.slice(i,i+len+2));i+=len+2
    }
    if(!scan)reject();
    const safe=new Blob(pieces,{type:'image/jpeg'}),check=await createImageBitmap(safe);check.close();
      if(token!==job||revision!==version)return;
      if(url)URL.revokeObjectURL(url);
      url=URL.createObjectURL(safe);save.href=url;save.hidden=false;
      text('#feedback','New JPEG ready. Metadata removed.');
      text('#photoInfo',fmt(c.width)+' × '+fmt(c.height)+' px · '+fmt(safe.size)+' bytes · Boxes applied: '+boxes.length);
    }
    $('#makeSafe').onclick=()=>prepare().catch(()=>{if(token===job)text('#feedback','Export failed. Try a smaller image.')});
    redraw();await prepare();
   }catch{if(token===job)text('#feedback','Rejected. Choose a valid JPEG, PNG or WebP within the size limits.')}
 }
 on('#file',e=>scrub(e.target.files[0]),'change');on('#drop',e=>e.preventDefault(),'dragover');on('#drop',e=>{e.preventDefault();scrub(e.dataTransfer.files[0])},'drop')
}
const routes={'/intel/globe':globe,'/tech/hardware':hardware,'/tech/stack':stack,'/tech/catalog':catalog,'/tools/rack-lab':rack,'/tools/compare':compare,'/tools/latency':latency,'/tools/impact':impact,'/spotter':spotter};
async function init(){
 const dataPage=['/intel/globe','/tools/compare','/tools/latency','/tools/impact'].includes(page);
 reindex();
 const records=get(api+'globe/points?v=2').then(v=>{sites=v;reindex();if($('#palette').open)search()}).catch(()=>{notice('Facility search is temporarily unavailable.');return []});
 const pulse=get(api+'pulse').then(v=>put('#pulse',`<span>● Database pulse</span><span>${fmt(v.facilities)} sites</span><span>${v.countries} countries</span><span>${v.rated} with MW data</span>${v.skus?'<span>'+v.skus+' SKUs</span><span>'+v.vendors+' vendors</span><span>'+v.quotes+' prices</span><span>'+v.photos+' verified photo'+(v.photos===1?'':'s')+'</span>':'<span>'+v.hardware+' systems</span><span>'+v.topics+' terms</span>'}`)).catch(()=>text('#pulse','Database counts temporarily unavailable'));
 if(dataPage){
  await records;
  if(!sites.length)throw Error('Facility directory empty')
 }
 if(page==='/intel/globe'||page==='/tools/latency')land=await get('/wave3/land.json');
 if(!document.getElementById('foundry-view'))routes[page]();
 await Promise.all([pulse,records]);
}
init().catch(e=>{
 console.error(e);app.innerHTML='<h1>Data unavailable</h1><p>This view needs a current data feed. Try again or open the hardware index.</p><div class="buttons"><button id="retry">Reload view</button><a href="/tech/hardware">Hardware index</a></div>';on('#retry',()=>location.reload())
});
function catalog(){
 const disciplines=[...new Set(cat.map(c=>c.category))];
 const schematic=topic=>{
   const groups=[['grid','sts','bess','ups','sidecar','bus','vrm'],['plate','pg25','cdu','powerloop','warm','dry','tower'],['nvlink','osfp','cpo','uec','exchange','peering','hollow']];
   const tab=groups.findIndex(row=>row.includes(topic.slug));
   if(tab===-1)return '/tech/stack?tab='+({Power:0,Cooling:1,Network:2,Storage:2}[topic.category]??0);
   const node=[[1,2,3,4,5,6,8],[1,2,3,4,5,6,7],[0,1,2,3,4,5,6]][tab][groups[tab].indexOf(topic.slug)];
   return '/tech/stack?tab='+tab+'&node='+node
 };
 const selected=cat.find(c=>c.slug===params.get('id'));
 app.innerHTML=title('04 / Field reference','Component index',lensText('Trace a term from a plain-English definition to the equipment that uses it.','Read specifications and design boundaries, then follow the linked references.'))+
 `<div id="disciplines" role="group" aria-label="Filter by discipline"></div><div class="row catalogSearch"><input id="filter" type="search" placeholder="Search all terms" aria-label="Filter the catalog"><small id="termCount" role="status"></small>${select('category','Discipline',['All',...disciplines])}</div><div id="entries"></div>`;
 const counts=disciplines.map(d=>cat.filter(t=>t.category===d).length);
 put('#disciplines',disciplines.map((d,i)=>`<button class="catalogCount" data-section="${d}">${d}<strong>${counts[i]}</strong><i style="width:${counts[i]/Math.max(...counts)*100}%"></i></button>`).join(''));
 on('#disciplines',e=>{
   const b=e.target.closest('button');if(!b)return;
   $('#category').value=val('category')===b.dataset.section?'All':b.dataset.section;show()
 });
 function show(){
  const rows=cat.filter(c=>(val('category')==='All'||c.category===val('category'))&&[c.name,c.public,c.engineer].join(' ').toLowerCase().includes(val('filter').toLowerCase()));
  text('#termCount',rows.length+(rows.length===1?' term':' terms'));
  $$('.catalogCount').forEach(b=>b.setAttribute('aria-pressed',b.dataset.section===val('category')));
  if(selected&&rows.includes(selected))rows.unshift(...rows.splice(rows.indexOf(selected),1));
  put('#entries',rows.map((c,i)=>`<details class="entry" ${!i?'open':''}><summary><small>${c.category}</small> ${c.name}</summary><div class="definition"><div><p>${lensText(c.public,c.engineer)}</p><div class="buttons"><a href="?id=${c.related}">${cat.find(x=>x.slug===c.related)?.name} →</a>${src(c.source,'Reference')}<a href="${schematic(c)}">See schematic ↗</a></div></div>${blueprint(c.slug)}</div></details>`).join('')||'<p>No matching terms.</p>');
 }
 on('#filter',show,'input');on('#category',show,'change');show()
}

function stack(){
 const chains=[
 [['345 kV line','grid'],['Substation','grid'],['MV switchgear','sts'],['Gas / BESS','bess'],['UPS','ups'],['SST / 800V','sidecar'],['Busway','bus'],['Power shelf','bus'],['GPU regulator','vrm']],
 [['GPU · 2.3 kW case','plate'],['Cold plate','plate'],['Quick disconnect','pg25'],['Row CDU','cdu'],['Facility loop','powerloop'],['Chiller','warm'],['45°C dry cooler','dry'],['Wet tower','tower']],
 [['GPU fabric','nvlink'],['ConnectX-9','osfp'],['Spectrum-6 CPO','cpo'],['Spine / leaf','uec'],['Meet-me room','exchange'],['Dark fiber','peering'],['Cable landing','hollow']]
 ];
 const facts=[
 ['Transmission supplies the region.','Transformers step down voltage.','Switchgear selects and isolates feeders.','Backup supply enters here in parallel.','Ride-through covers short gaps.','A sidecar can move conversion outside the row.','Feeders distribute power down the aisle.','Power shelves convert incoming power for the board.','Voltage regulators supply the chip.'],
 ['The accelerator releases heat.','Coolant picks up heat at the chip.','A sealed coupling lets a tray disconnect.','The CDU exchanges heat between two loops.','Pumps deliver heat to one of three alternatives.','A compressor can lift heat to a higher rejection temperature.','Fans move outdoor air over dry coils.','Water evaporation rejects heat.'],
 ['NVLink or Infinity Fabric connects accelerators.','A network interface sends traffic out of the server.','A switch combines optical links.','Leaf switches use multiple spines for alternate paths.','Networks can exchange traffic at an internet exchange.','A customer lights leased strands with its own optics.','Shore equipment links terrestrial and submarine fiber.']
 ];
 const specs=[['345 kV line-to-line example','HV to MV transformation','Illustrative 34.5 kV distribution','Parallel backup, subject to transfer logic','Check bypass and autonomy','800V DC branch','DC-rated disconnects','Rack-level conversion','Low-voltage multiphase regulation'],['Illustrative 2.3 kW source','Microchannel cold plate','Blind-mate manifold','In-rack or row-mounted heat exchanger','Facility water loop','Mechanical cooling option','W45 supply target','Wet rejection option'],['NVLink 6 / Infinity Fabric','Up to 1.6 Tb/s per adapter','102.4 Tb/s class switch fabric','Spine uplink oversubscription','Internet exchange connection','Leased fiber pairs','Long-haul optical terminal']];
 const tabNames=['Grid to silicon','Chip to atmosphere','Silicon to subsea'];
 let tab=clip(parseInt(params.get('tab'))||0,0,2),chosen=clip(parseInt(params.get('node'))||0,0,chains[tab].length-1);
 app.innerHTML=title('03 / Systems','Infrastructure X-ray','Select a component to trace its connections. Dashed branches represent alternatives or backup paths.')+
 '<div class="buttons" id="tabs">'+tabNames.map((n,i)=>`<button data-tab="${i}">${n}</button>`).join('')+'</div><div class="xray"><div class="diagram"><canvas id="links"></canvas><div id="nodes"></div><button class="pause" data-motion>Pause</button><small id="pathCount"></small></div><aside id="inspect"></aside></div>';
 const positions=[[[0,0],[1,0],[2,0],[2,1],[1,1],[0,1],[0,2],[1,2],[2,2]],[[0,0],[1,0],[2,0],[2,1],[1,1],[0,2],[1,2],[2,2]],[[0,0],[1,0],[2,0],[2,1],[1,1],[0,1],[0,2]]];
 const edges=[[[0,1],[1,2],[2,4],[3,4],[4,5],[5,6],[6,7],[7,8]],[[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[4,7]],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]];
 const active=i=>!(tab===1&&chosen>4&&i>4&&chosen!==i||tab===0&&(chosen===3&&i<3||chosen<3&&i===3));
 function show(){
  setUrl({tab,node:chosen});
  const [name,key]=chains[tab][chosen],topic=cat.find(x=>x.slug===key);
  $$('#tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',tab===i));
  put('#nodes',chains[tab].map(([a],i)=>{const [x,y]=positions[tab][i];return `<button style="left:${(x+.5)*100/3}%;top:${(y+.5)*100/3}%;opacity:${active(i)?1:.65}" data-node="${i}" aria-pressed="${chosen===i}"><small>0${i+1}</small>${a}</button>`}).join(''));
  put('#pathCount',`<strong>${chains[tab].length}</strong> components`);
  put('#inspect',`<small>${tabNames[tab]} / 0${chosen+1}</small><h2>${name}</h2>${blueprint(key)}<p>${lensText(facts[tab][chosen],specs[tab][chosen])}</p><p>${lensText(topic.public,topic.engineer)}</p><a href="/tech/catalog?id=${key}">${topic.name} ↗</a><a href="/tech/hardware?id=vr200-nvl72">Vera Rubin NVL72 ↗</a>`);
  $('#links').reveal?.()
 }
 on('#tabs',e=>{if(e.target.dataset.tab){tab=+e.target.dataset.tab;chosen=0;show()}});
 on('#nodes',e=>{const b=e.target.closest('button');if(b){chosen=+b.dataset.node;show();b.dataset.node&&$('#nodes').children[chosen].focus({preventScroll:true})}});
 show();
 draw('#links',(c,w,h,t,k)=>{grid(c,w,h);const pts=positions[tab].map(([x,y])=>[(x+.5)*w/3,(y+.5)*h/3]);
 for(const [i,j] of edges[tab]){
  const a=pts[i],b=pts[j],m=(a[1]+b[1])/2;
  c.setLineDash(tab===0&&i===3||tab===1&&i===4?[5,4]:[]);
  const path=a[0]===b[0]||a[1]===b[1]?[a,b]:[a,[a[0],m],[b[0],m],b];
  const color=[blue(),aqua(),warm()][tab],strength=active(i)&&active(j)?1:.19;
  wire(c,path,t*(tab+1),strength*(.16+.84*k),7,color);
  const [p,q]=path.length===2?[a,b]:[path[1],path[2]];
  c.save();c.translate((p[0]+q[0])/2,(p[1]+q[1])/2);c.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));
  c.fillStyle=color;c.globalAlpha=strength*k;c.beginPath();c.moveTo(-3,-4);c.lineTo(4,0);c.lineTo(-3,4);c.fill();c.restore()
 }});
}
const siteBy=id=>sites.find(s=>s.id===id),desc=f=>esc(f.name+' · '+where(f));
function picker(id,label='Find a facility or metro'){
 return `<div class="picker"><label>${label}<input id="${id}" type="search" autocomplete="off" placeholder="Name, operator, city or region"></label><div class="choices" id="${id}Choices"></div></div>`
}
function pick(id,callback,pool=sites){
 const input=$('#'+id),menu=$('#'+id+'Choices');
 function search(){
  const token=input.value.toLowerCase().trim();
  const found=pool.filter(s=>(s.name+' '+where(s)+' '+s.town+' '+s.operator).toLowerCase().includes(token)).slice(0,10);
  menu.innerHTML=found.map(f=>`<button data-id="${esc(f.id)}">${desc(f)}</button>`).join('')||'<p>No matches</p>';
 }
 function choose(b){if(b){input.value='';menu.replaceChildren();callback(pool.find(f=>f.id===b.dataset.id))}}
 input.oninput=input.onfocus=search;input.onkeydown=e=>{if(e.key==='Enter')choose(menu.querySelector('button'));if(e.key==='Escape')menu.replaceChildren()};
 menu.onclick=e=>choose(e.target.closest('button'));document.addEventListener('click',e=>{if(!input.parentElement.parentElement.contains(e.target))menu.replaceChildren()})
}

const powerLabel=n=>Number.isFinite(n)?fmt(n,n<10?2:1)+' MW':'Unreported';
const gridLabel=f=>f?.grid&&f.grid!=='DEFAULT'?f.grid:'Unknown';
const asOf=f=>new Date(f.capacity.as_of+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
function capacityView(f,scale=0){
 const d=f.capacity;
 if(!d)return `<div class="capacity noData">${metric('Operating capacity','Unreported')}<p>${f.mw?'Reported figure '+powerLabel(f.mw)+'. Its phase is unconfirmed.':'No capacity figure in this record.'}</p></div>`;
 const {operating_mw:now,buildout_mw:total}=d,rel=100/Math.max(total,scale);
 return `<div class="capacity"><div class="powerPair"><div><small>Operating</small><strong>${powerLabel(now)}</strong></div><div><small>Full buildout</small><strong>${powerLabel(total)}</strong></div></div>
 <div class="pairedTrack" aria-hidden="true"><i style="width:${now*rel}%"></i><i style="width:${(total-now)*rel}%"></i></div>
 <span class="progressCaption">${fmt(now/total*100,1)}% operating · ${now===total?'At buildout':powerLabel(total-now)+' remaining'}</span>
 <a class="recordSource" href="${esc(d.path)}">Site record · ${asOf(f)} ↗</a></div>`
}
function scenarioUrl(f){
 const phase=f.capacity?.operating_mw>0?'operating':f.capacity?'buildout':'custom';
 return '/tools/impact?'+new URLSearchParams({id:f.id,phase})
}
function exportRows(rows,name){
 const quote=v=>{
   const cell=typeof v==='string'&&/^\s*[=+\-@]/.test(v)?"'"+v:typeof v==='number'?String(+v.toFixed(6)):String(v??'');
   return '"'+cell.replaceAll('"','""')+'"'
 };
 download(new Blob(['\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}),name)
}
function compare(){
 const examples=Array.from(new Set(sites.filter(s=>s.capacity).map(s=>s.cc))).slice(0,4).map(cc=>sites.find(s=>s.cc===cc&&s.capacity));
 let demo=!params.has('ids')&&!params.has('metro');
 let chosen=demo?examples.slice():[...new Set((params.get('ids')||'').split(',').map(siteBy).filter(Boolean))].slice(0,4);
 if(params.get('metro'))chosen=sites.filter(s=>s.town===params.get('metro')).slice(0,4);
 let replace=-1;
 app.innerHTML=title('05 / Facilities','Compare sites',lensText('Compare four facilities on a common scale. Full buildout includes the capacity already in operation.','Compare site power, operating IT estimates and regional grid context. A nearby substation does not confirm an interconnection.'))+
 `<div class="siteBar">${picker('finder','Find a site or metro')}<div class="buttons"><button id="sample">Examples</button><button class="key" id="copy">Copy comparison</button><button id="siteCsv">CSV ↓</button>${globalThis.factCard?'<button id="siteCard">Export metro PNG</button>':''}<button id="clear">Clear</button></div></div>
 <div class="compareStrip"><span class="capLegend"><i></i>Operating<i></i>Remaining to full buildout</span><span id="compareState" role="status"></span></div><div id="comparison"></div><p class="fine">Capacity figures are estimates from the dated site records. They describe the whole facility. Grid references are regional estimates. A utility connection needs separate confirmation. A dash means no figure is available.</p>`;
 function render(){
  if(!demo)setUrl({ids:chosen.map(f=>f.id).join(',')});
  else setUrl({});
  $('#copy').disabled=$('#clear').disabled=$('#siteCsv').disabled=!chosen.length;
  if($('#siteCard'))$('#siteCard').disabled=!chosen.length;
  const peak=Math.max(1,...chosen.map(x=>x.capacity?.buildout_mw||0));
  text('#compareState',replace>=0?'Choose a replacement for site '+(replace+1):demo?'Examples · Search to start your own comparison':chosen.length+' of 4 selected');
  const cards=chosen.map((f,i)=>{
    const d=f.capacity,other=chosen.find(x=>x!==f);
    return `<article class="block siteCard"><div class="row"><small>Site 0${i+1}</small><button data-replace="${i}" aria-pressed="${replace===i}">${replace===i?'Cancel':'Replace'}</button><button data-drop="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></div>
      <div><h2>${esc(f.name)}</h2><p class="siteLoc">${esc(where(f))}</p></div>
      <div class="phase">${esc(f.status||'Phase unknown')}</div>
      ${capacityView(f,peak)}
      ${[['Operator',f.operator],['Grid reference',gridLabel(f)],['Coordinates',f.lat.toFixed(4)+', '+f.lon.toFixed(4)],...(eng()?[['Operating IT',powerLabel(d?.it_mw)],['Nearby kV',f.kv]]:[])].map(([k,v])=>metric(k,esc(v??'—'))).join('')}
      <div class="siteLinks"><a href="${scenarioUrl(f)}">Impact ↗</a><a href="/tools/latency?a=${enc(f.id)}&b=${enc(other?.id||'')}">Latency ↗</a><a href="/intel/globe?id=${enc(f.id)}">Globe ↗</a></div></article>`
  });
  $('#comparison').style.setProperty('--rows',eng()?12:9);
  put('#comparison',cards.join('')||'<p>Choose a site above to begin, or load the four example campuses.</p>');
 }
 pick('finder',f=>{
    if(demo&&replace<0)chosen=[];
    if(chosen.includes(f))return notice('Already in this comparison');
    if(replace>=0)chosen[replace]=f;
    else if(chosen.length===4)return notice('Choose Replace on a site first');
    else chosen.push(f);
    replace=-1;demo=false;render()
 });
 on('#comparison',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-drop')){chosen.splice(+b.dataset.drop,1);demo=false;replace=-1;render()}
   if(b.hasAttribute('data-replace')){
    replace=replace===+b.dataset.replace?-1:+b.dataset.replace;render();
    if(replace>=0)$('#finder').focus()
   }
 });
 if($('#siteCard'))on('#siteCard',()=>factCard('Selected sites  /  '+(new Set(chosen.map(f=>f.town)).size===1&&chosen[0]?.town||'Regional comparison'),
   chosen.map(f=>[f.name,f.capacity?.operating_mw!=null?f.capacity.operating_mw+' MW operating':where(f)])));
 on('#sample',()=>{chosen=examples.slice();demo=true;replace=-1;render()});
 on('#clear',()=>{chosen=[];demo=false;replace=-1;render();$('#finder').focus()});
 on('#copy',()=>{const u=new URL(location);u.searchParams.set('ids',chosen.map(f=>f.id).join(','));copy(u.href)});
 on('#siteCsv',()=>exportRows([['site','operator','metro','region','status','operating_site_mw','full_buildout_site_mw','operating_it_mw','as_of','record'],...chosen.map(f=>[f.name,f.operator,where(f),gridLabel(f),f.status,f.capacity?.operating_mw,f.capacity?.buildout_mw,f.capacity?.it_mw,f.capacity?.as_of,f.capacity?.path])],'site-comparison.csv'));
 refresh=render;render();
}
const rad=Math.PI/180;
function vector(p){let x=p.lon*rad,y=p.lat*rad;return [Math.cos(y)*Math.sin(x),Math.sin(y),Math.cos(y)*Math.cos(x)]}
function unit(a){let d=Math.hypot(...a)||1;return a.map(x=>x/d)}
function distance(a,b){let x=vector(a),y=vector(b);return 2*6371*Math.asin(Math.min(1,Math.hypot(...x.map((z,i)=>(z-y[i])/2))))}
function latency(){
 const pool=[...['London|51.507|-0.128','Singapore|1.35|103.82','Tokyo|35.68|139.69','New York|40.71|-74','Frankfurt|50.11|8.68','Sydney|-33.87|151.21','São Paulo|-23.55|-46.63'].map(row=>{let [name,lat,lon]=row.split('|');return {name,lat:+lat,lon:+lon,id:'hub-'+name,town:'Metro hub'}}),...sites];
 let start=pool.find(s=>s.id===params.get('a'))||sites[0],end=pool.find(s=>s.id===params.get('b'))||pool[0];
 app.innerHTML=title('05 / Fiber','Latency lab','Pick two endpoints and estimate a round trip. The arc follows the shortest path on Earth. Real fiber takes a longer route.')+
 '<div class="twins">'+picker('start','A · From')+picker('end','B · To')+'</div><div class="row routeTitle"><h3 id="route"></h3><button id="swapRoute">Swap ends ⇄</button><button id="routeLink">Copy link</button></div><div class="routeLayout"><div>'+frame('arc','Great-circle route / spherical Earth')+
 '<div class="twins">'+range('factor','Fiber route multiplier',1,2.5,1.3,'×',.05)+range('hop','Round-trip overhead',0,10,.5,'ms',.1)+'</div></div><aside class="block delay"><div id="rtt" class="metrics"></div><div id="routeBudget"></div><p id="verdict"></p></aside></div><p class="fine">Thresholds are screening assumptions. RTT = 2 × route km ÷ 200,000 km/s × 1,000 + overhead. Optical paths, switching and congestion vary. '+src('https://aws.amazon.com/blogs/architecture/selecting-service-endpoints-for-reliability-and-performance/','Propagation reference')+'</p>';
 let pts=[],lastPair='',epoch=0,mapKey='';
 const map=document.createElement('canvas');
 restore(['factor','hop']);
 on('#swapRoute',()=>{[start,end]=[end,start];calc()});on('#routeLink',()=>copy());
 function calc(){
  labels();const km=distance(start,end),route=km*num('factor'),ms=route/100+num('hop');
  text('#route',start.name+' → '+end.name);setUrl({a:start.id,b:end.id,factor:num('factor'),hop:num('hop')});
  put('#rtt',metric('Shortest path',fmt(km)+' km')+metric('Fiber estimate',fmt(route)+' km')+metric('Round trip',fmt(ms,3)+' ms')+(eng()?metric('Optical floor',fmt(km/100,3)+' ms'):''));
  const parts=[['Direct propagation',km/100],['Extra fiber',(route-km)/100],['Overhead',num('hop')]];
  put('#routeBudget',`<small>Round-trip breakdown</small>
    <div class="routeStrip" aria-hidden="true">${parts.map(([,v])=>`<i style="width:${ms?100*v/ms:0}%"></i>`).join('')}</div>
    <div class="routeKey">${parts.map(([key,v])=>`<div><span>${key}</span><strong>${fmt(v,3)} ms</strong></div>`).join('')}</div>`);
  text('#verdict',km===0?'Same location · only the selected overhead applies':ms<2?'Under 2 ms · synchronous training candidate':ms<10?'Under 10 ms · active-active databases may fit':ms<40?'Under 40 ms · real-time inference candidate':'40 ms or more · favor asynchronous work');
  const pair=JSON.stringify([start.id,end.id]);
  if(lastPair===pair)return;
  lastPair=pair;epoch=null;
  const a=vector(start),b=vector(end),theta=km/6371;
  pts=Array.from({length:101},(_,i)=>{const t=i/100;let v=theta<.00001?a:unit(a.map((x,k)=>Math.sin((1-t)*theta)*x+Math.sin(t*theta)*b[k]));return [Math.atan2(v[0],v[2])/rad,Math.asin(clip(v[1],-1,1))/rad]});
  $('#arc').setAttribute('aria-label',start.name+' to '+end.name+', '+fmt(km)+' km great-circle distance');
  $('#arc').reveal?.()
 }
 pick('start',v=>{start=v;calc()},pool);pick('end',v=>{end=v;calc()},pool);
 on('main',e=>{if(e.target.type==='range')calc()},'input');refresh=calc;calc();
 draw('#arc',(c,w,h,t,k)=>{
   if(epoch===null&&k===1)epoch=t;
   const x=v=>(v+180)/360*w,y=v=>(90-v)/180*h,cache=[c.canvas.width,c.canvas.height,blue()].join();
   if(cache!==mapKey){
    mapKey=cache;map.width=c.canvas.width;map.height=c.canvas.height;
    const g=map.getContext('2d');
    g.scale(map.width/w,map.height/h);g.fillStyle=g.strokeStyle=blue();
    g.globalAlpha=.1;g.beginPath();
    for(let i=1;i<12;i++){g.moveTo(w*i/12,0);g.lineTo(w*i/12,h)}
    for(let i=1;i<6;i++){g.moveTo(0,h*i/6);g.lineTo(w,h*i/6)}
    g.stroke();g.globalAlpha=w<550?.35:.65;
    for(const [u,v] of land)g.fillRect(x(u),y(v),1,1)
   }
   c.drawImage(map,0,0,w,h);
   const phase=epoch===null?0:(1+(t-epoch)*.48)%2,progress=k<1?k:1-Math.abs(1-phase),direction=k===1&&phase>=1?-1:1;
   const color=direction===1?aqua():warm();
   function path(i,j,opacity,width){
     c.globalAlpha=opacity;c.lineWidth=width;c.strokeStyle=color;c.beginPath();
     for(let a=i;a<=j;a++){
      const [lon,lat]=pts[a],px=x(lon),py=y(lat);
      if(a===i)c.moveTo(px,py);
      else if(Math.abs(lon-pts[a-1][0])>=180){
       // Split at the dateline instead of cutting across the entire map.
       const [v,u]=pts[a-1],edge=v>0?w:0,shift=px+(v>0?w:-w);
       const cross=y(u)+(py-y(u))*(edge-x(v))/(shift-x(v)||1);
       c.lineTo(edge,cross);c.moveTo(w-edge,cross);c.lineTo(px,py)
      }else c.lineTo(px,py)
     }
     c.stroke()
   }
   const step=Math.round(progress*100),head=pts[step];
   path(0,Math.floor(k*100),.22,6);path(0,Math.floor(k*100),.95,1.3);
   path(Math.max(0,step-(direction>0?8:0)),Math.min(100,step+(direction<0?8:0)),.9,2.6);
   c.globalAlpha=1;c.shadowColor=color;c.shadowBlur=10;c.fillStyle=mono();c.beginPath();c.arc(x(head[0]),y(head[1]),3,0,Math.PI*2);c.fill();c.shadowBlur=0;
   for(const [i,f] of [start,end].entries()){
     const u=x(f.lon),v=y(f.lat),tone=i?warm():aqua();
     c.lineWidth=1.5;c.strokeStyle=tone;c.beginPath();c.arc(u,v,5,0,2*Math.PI);c.stroke();
     c.globalAlpha=.6*(1-t%1);c.beginPath();c.arc(u,v,6+10*(t%1),0,2*Math.PI);c.stroke();c.globalAlpha=1;
     c.font='bold 12px ui-monospace, monospace';c.textAlign='center';c.textBaseline='middle';
     const dx=clip(u+(i?12:-12),12,w-12),dy=clip(v+(i?21:-21),11,h-11);
     c.fillStyle=tone;c.beginPath();c.arc(dx,dy,9,0,2*Math.PI);c.fill();
     c.fillStyle=light()?'#ffffff':'#071729';c.fillText(i?'B':'A',dx,dy)
   }
 });
}
