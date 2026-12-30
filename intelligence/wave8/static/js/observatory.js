'use strict';
window.ODCRegional=({$,html,text,stats,count,esc,select,fmt,link,click,reduced,root,setRepaint})=>{
 const stamp=s=>s?s.slice(0,16).replace('T',' ')+' UTC':'No observation time';
 const status=s=>({historical:'Older file',missing:'Unavailable',recent:'Within review window'})[s.status];
 html('view',`<div class="mon-bar"><div><span id="connection" role="status">Opening observation archive…</span><span id="batch"></span></div>
 <button id="watch">Pause updates</button></div>
 <div id="summary"></div>
 <div class="mon-layout">
   <section><div class="mon-canvas"><canvas id="earth" width="1600" height="800" role="img" aria-label="Epicenters from the selected USGS batch. The list below provides the same observations."></canvas></div>
     <div id="picked" aria-live="polite"></div>
     <p class="mon-info">Select a marker or a row. Counts use great-circle distance from a reported epicenter to catalog locations. They do not describe shaking, exposure or outages.</p>
   </section>
   <aside><h2>Space weather</h2><div id="kp"></div>
     <h2>Tropical systems</h2><div id="nhc"></div>
     <p>For current information consult the original agencies. This preview does not provide emergency alerts.</p>
   </aside>
 </div>
 <div class="mon-bar"><h2>Earthquake observations</h2>
  ${select('mag','Minimum magnitude',[['2.5','2.5'],['3','3.0'],['4.5','4.5'],['5','5.0']])}
  ${select('distance','Catalog radius',[['0','50 km'],['1','150 km'],['2','500 km']])}
 </div><p class="mon-info" id="source"></p>
 <div id="events"></div><details><summary>Coverage and update times</summary>
 <p>The dashboard listens for new batches in a private test archive. The date beside each source is the source time. If a feed fails, it is marked unavailable. This page never substitutes a zero for a failed request.</p>
 <p>For this study we mark USGS summaries older than one hour, Kp intervals older than nine hours and National Hurricane Center files older than twelve hours as historical. A batch more than one hour old is always historical. Kp uses UTC interval starts. Local conditions can differ from a planetary index.</p>
 </details>`);
 $('distance').value='1';
 let land=[],filtered=[],active=null,batch,stream,paused=false,baseLayer,baseTheme,animation;
 const canvas=$('earth'),ctx=canvas.getContext('2d');
 const x=lon=>(lon+180)*1600/360,y=lat=>(90-lat)*800/180;
 function draw(pulse=false){
   cancelAnimationFrame(animation);
   const css=getComputedStyle(document.documentElement),color=k=>css.getPropertyValue('--'+k).trim();
   if(!baseLayer||baseTheme!==root.theme){
     baseTheme=root.theme;baseLayer=document.createElement('canvas');
     baseLayer.width=1600;baseLayer.height=800;
     const b=baseLayer.getContext('2d');
     b.fillStyle=color('plot');b.fillRect(0,0,1600,800);
     b.strokeStyle=color('rule');
     for(let i=1;i<12;i++){
       b.beginPath();b.moveTo(i*1600/12,0);b.lineTo(i*1600/12,800);b.stroke();
       if(i<6){b.beginPath();b.moveTo(0,i*800/6);b.lineTo(1600,i*800/6);b.stroke()}
     }
     b.fillStyle=color('accent');b.globalAlpha=.52;
     for(const [lon,lat] of land)b.fillRect(x(lon),y(lat),2.65,2.65)
   }
   const start=performance.now();
   function frame(t){
     ctx.drawImage(baseLayer,0,0);
     const q=pulse&&!reduced.matches?Math.min(1,(t-start)/710):1;
     for(const event of filtered){
       const selected=event.id===active;
       ctx.fillStyle=color(selected?'return':'cool');ctx.strokeStyle=ctx.fillStyle;
       const a=x(event.lon),b=y(event.lat);
       ctx.beginPath();ctx.arc(a,b,event.mag*1.65,0,Math.PI*2);ctx.fill();
       if(selected){
         ctx.beginPath();ctx.arc(a,b,21+13*q,0,Math.PI*2);ctx.lineWidth=3;ctx.stroke();
         ctx.beginPath();ctx.moveTo(a-52,b);ctx.lineTo(a-15,b);ctx.moveTo(a+15,b);ctx.lineTo(a+52,b);ctx.stroke()
       }
     }
     if(q<1&&!document.hidden)animation=requestAnimationFrame(frame)
   }
   frame(start)
 }
 setRepaint(()=>draw());
 function pick(id){
    active=id;const entry=filtered.find(e=>e.id===active);
    for(const b of document.querySelectorAll('#events button'))b.setAttribute('aria-pressed',b.dataset.id===active);
    draw(true);
    if(!entry){text('picked',batch.streams.seismic.status==='missing'?'The USGS summary is unavailable.':'No observations match this filter.');return}
    const url='https://earthquake.usgs.gov/earthquakes/eventpage/'+encodeURIComponent(id);
    html('picked',`<div><span class="tag">M ${fmt(entry.mag,2)} · ${stamp(entry.at)}</span>
     <h3>${link(url,entry.place)}</h3>
     <span class="eng">${fmt(entry.lat,3)}°, ${fmt(entry.lon,3)}° · Depth ${fmt(entry.depth,1)} km</span></div>
     <div class="near">${count(entry.counts[+$('distance').value])}<span>sites within ${$('distance').selectedOptions[0].textContent}</span></div>`)
 }
 function refresh(){
   if(!batch)return;
   const feed=batch.streams.seismic,k=batch.streams.kp,n=batch.streams.tropical;
   filtered=feed.items.filter(e=>e.mag>=+$('mag').value);
   const latest=k.items.at(-1);
   html('summary',stats([['Matching epicenters',feed.status==='missing'?'—':filtered.length],
      ['Largest magnitude',filtered.length?Math.max(...filtered.map(r=>r.mag)):'—',2],
      ['Planetary Kp',latest?.value??'—',2],['Reporting stations',latest?.stations??'—']]));
   const bars=k.items.map((v,i)=>{
     const height=v.value*14;
     return `<rect x="${i*8+2}" y="${134-height}" height="${Math.max(1,height)}" width="5" fill="var(--cool)"><title>${stamp(v.at)} · Kp ${fmt(v.value,2)}</title></rect>`
   }).join('');
   html('kp',`<span class="tag">${status(k)} · ${stamp(k.stamp)}</span>`+
    (latest?`<svg viewBox="0 0 450 148" role="img" aria-label="Kp observations in time order">
     <path d="M0 8H450M0 50H450M0 92H450M0 134H450" fill="none" stroke="var(--rule)"/>${bars}</svg>
    <p>${k.items.length} Kp intervals, oldest to newest. The scale runs from 0 to 9.</p>`:'')+
    link(k.source,'NOAA Space Weather Prediction Center'));
   html('nhc',`<span class="tag">${status(n)} · ${stamp(n.stamp)}</span><p>`+
     (n.status!=='recent'?'No current storm count available from this file.':n.items.length?n.items.map(e=>esc(e.name)).join(', '):'The latest file lists no active systems.')+
     '</p>'+link('https://www.nhc.noaa.gov/','National Hurricane Center'));
   html('source',link(feed.source,'USGS summary')+' · '+status(feed)+' · '+stamp(feed.stamp)+
       (feed.excluded?' · '+feed.excluded+' excluded by event type or the 2.50 magnitude cutoff.':''));
   html('events',filtered.map(e=>`<button data-id="${esc(e.id)}">
    <b>M ${fmt(e.mag,2)}</b><span>${esc(e.place)}</span><time>${stamp(e.at)}</time>
    <span>${e.counts[+$('distance').value]} sites</span></button>`).join(''));
   for(const b of document.querySelectorAll('#events button'))b.onclick=()=>pick(b.dataset.id);
   pick(filtered.some(e=>e.id===active)?active:filtered[0]?.id)
 }
 canvas.onclick=e=>{
   const r=canvas.getBoundingClientRect(),a=(e.clientX-r.left)*1600/r.width,b=(e.clientY-r.top)*800/r.height;
   let best=Math.max(28,24*1600/r.width),id;
   for(const q of filtered){
     const distance=Math.hypot(a-x(q.lon),b-y(q.lat));
     if(distance<best){best=distance;id=q.id}
   }
   if(id)pick(id)
 };
 $('mag').onchange=$('distance').onchange=refresh;
 function apply(next){
    batch=next;text('batch','Archive checked '+stamp(batch.checked));refresh()
 }
 function connect(){
   stream?.close();if(paused||document.hidden)return;
   stream=new EventSource('/api/v1/stream?channel=observations');
   stream.onopen=()=>text('connection','Listening for archive updates');
   stream.onerror=()=>text('connection','Disconnected · showing last batch');
   stream.addEventListener('unavailable',()=>text('connection','Source temporarily unavailable'));
   stream.addEventListener('readings',e=>apply(JSON.parse(e.data)))
 }
 click('watch',()=>{
    paused=!paused;stream?.close();
    text('watch',paused?'Resume updates':'Pause updates');
    text('connection',paused?'Updates paused':'Reconnecting…');connect()
 });
 document.addEventListener('visibilitychange',connect);
 window.addEventListener('pagehide',()=>stream?.close());
 window.addEventListener('pageshow',e=>{if(e.persisted)connect()});
 (async()=>{
   try{
     const values=await Promise.all(['/wave3/land.json','/api/v1/twin/observations'].map(async url=>{
       const r=await fetch(url);if(!r.ok)throw Error();return r.json()
     }));
     land=values[0];baseLayer=null;apply(values[1]);connect()
   }catch{text('connection','The archive is unavailable. Reload to try again.')}
 })()
};
