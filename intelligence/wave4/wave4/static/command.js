(()=>{
'use strict';
const $=id=>document.getElementById(id),all=sel=>Array.from(document.querySelectorAll(sel));
const d=JSON.parse($('study-data').textContent),M=ODCStudies,root=document.documentElement.dataset;
const esc=v=>String(v).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const query=new URLSearchParams(location.search),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=(v,n=0)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:n,minimumFractionDigits:n});
const select=(id,label,opts)=>`<label>${label}<select id="${id}">${opts.map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join('')}</select></label>`;
const range=(id,label,v,min,max,unit)=>`<label>${label}<output for="${id}" id="${id}Val">${v}${unit}</output><input type="range" id="${id}" min="${min}" max="${max}" value="${v}" data-unit="${unit}"></label>`;
const field=(id,label,value,min,max,step=1)=>`<label>${label}<input type="number" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" required></label>`;
const val=id=>Math.max(+$(id).min,Math.min(+$(id).max,+$(id).value));
const pair=(a,b)=>`<div class="wb-pair">${a}${b}</div>`;
const grid=(a,b)=>`<div class="wb-layout"><section class="wb-lab">${a}</section><aside class="wb-rail">${b}</aside></div>`;
const text=(id,str)=>{$(id).textContent=str},html=(id,str)=>{$(id).innerHTML=str};
const title=str=>text('dek',str);
const click=(id,fn)=>$(id).onclick=fn;
const count=(v,n=0,unit='',pre='')=>`<b class="wb-number" data-end="${v}" data-dec="${n}" data-pre="${pre}" data-unit="${unit}">${pre}${fmt(v,n)}${unit}</b>`;
const stats=entries=>`<div class="wb-stats">${entries.map(([k,...rest])=>`<div><span>${k}</span><strong>${typeof rest[0]==='number'?count(...rest):rest[0]}</strong></div>`).join('')}</div>`;
const track=(v,total,kind='')=>`<div class="wb-track"><i class="${kind}" style="width:${Math.min(100,100*v/(total||1))}%"></i></div>`;
const refs=(a,b='Show math & sources')=>`<details><summary>${b}</summary>${a}</details>`;
const metros=()=>select('metro','Power market',d.metros.map(x=>[x.slug,x.name]));
const metro=()=>d.metros.find(x=>x.slug===$('metro').value);
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
const canvas=(id,name)=>`<canvas class="wb-drawing" id="${id}" width="1800" height="960" role="img" aria-label="${name}"></canvas>`;
let repaint=()=>{},timer;
function notify(msg){
  text('toast',msg);$('toast').classList.add('on');clearTimeout(timer);
  timer=setTimeout(()=>text('toast',''),2600);
}
async function copy(value){
  try{await navigator.clipboard.writeText(value);notify('Copied to clipboard')}
  catch{prompt('Select and copy',value)}
}
function updateSettings(){
  text('lens',root.lens==='engineer'?'Engineer':'Public');
  text('theme',root.theme==='light'?'Light':'Dark');
  $('lens').title='Switch between Public and Engineer';
  $('theme').title='Switch between Dark and Light';
  try{localStorage.odcTheme=root.theme;localStorage.odcLens=root.lens}catch{}
  repaint();
}
root.lens=root.lens||'public';root.theme=root.theme||'dark';
click('lens',()=>{root.lens=root.lens==='engineer'?'public':'engineer';updateSettings()});
click('theme',()=>{root.theme=root.theme==='light'?'dark':'light';updateSettings()});
click('menu',()=>$('menu').setAttribute('aria-expanded',$('nav').classList.toggle('open')));
all('#nav a').forEach(a=>{if(a.pathname===d.page)a.setAttribute('aria-current','page')});
function match(){
  const q=$('query').value.toLowerCase().trim();
  html('matches',d.index.filter(x=>x.join(' ').toLowerCase().includes(q)).map(([n,url])=>`<a href="${esc(url)}">${esc(n)}</a>`).join('')||'No matches');
}
click('find',()=>{match();$('palette').showModal();$('query').focus()});
click('close',()=>$('palette').close());
$('query').oninput=match;
$('matches').onclick=()=>$('palette').close();
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('find').click()}
  if(e.key==='Escape'&&$('palette').open){e.preventDefault();$('palette').close()}
  if(e.key==='Enter'&&e.target===$('query'))document.querySelector('#matches a')?.click();
});
$('view').addEventListener('input',e=>{
  const t=e.target;if(t.type==='range')text(t.id+'Val',t.value+t.dataset.unit)
},true);
$('view').addEventListener('change',e=>{
  const t=e.target;if(t.type==='number'&&!t.checkValidity()){t.value=val(t.id);t.dispatchEvent(new Event('input',{bubbles:true}))}
},true);
function animate(draw,duration=750){
  const t=performance.now();
  function step(now){
    const p=reduced.matches?1:Math.min(1,Math.max(0,(now-t)/duration));
    draw(1-(1-p)**3);
    if(p<1)requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
function counters(){
  const items=all('#view .wb-number:not([data-started])').map(el=>{
    const {dec,pre,unit,end}=el.dataset;
    el.dataset.started='';el.setAttribute('aria-label',el.textContent);
    const f=new Intl.NumberFormat('en-US',{maximumFractionDigits:+dec,minimumFractionDigits:+dec});
    const run=p=>{if(el.isConnected)el.textContent=pre+f.format(p*end)+unit};
    run(reduced.matches?1:0);return run
  });
  if(items.length)animate(p=>items.forEach(f=>f(p)))
}
let queued=false;
new MutationObserver(records=>{
  if(!queued&&records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1))){
    queued=true;queueMicrotask(()=>{queued=false;counters()});
  }
}).observe($('view'),{subtree:true,childList:true});
function plot(el){
  const ctx=el.getContext('2d'),style=getComputedStyle(el.isConnected?el:document.documentElement);
  const colors=Object.fromEntries(['bg','plot','fg','accent','dim','rule','panel','warn','cool','action','hover','return'].map(k=>[k,style.getPropertyValue('--'+k)]));
  ctx.setTransform(2,0,0,2,0,0);
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  const line=(x,y,a,b,color,w=1)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()};
  const dot=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
  const label=(s,x,y,size=13,color=colors.dim)=>{ctx.font='550 '+size+'px Inter,system-ui';ctx.fillStyle=color;ctx.fillText(s,x,y)};
  rect(0,0,el.width/2,el.height/2,colors.plot);
  return {ctx,colors,rect,line,label,dot};
}
function hit(e,el){
  const b=el.getBoundingClientRect();return [(e.clientX-b.left)*900/b.width,(e.clientY-b.top)*480/b.height]
}
function loop(el,fn){
  let last=-100,active=false,frame=0;
  function render(t){
    if(!active||document.hidden||reduced.matches)return;
    if(t-last>=40){last=t;fn(t)}
    frame=requestAnimationFrame(render)
  }
  function resume(){
    cancelAnimationFrame(frame);fn(0);
    if(active&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(render)
  }
  new IntersectionObserver(([e])=>{active=e.isIntersecting;resume()}).observe(el);
  reduced.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);
}
updateSettings();


function campus(){
  title('Place a hall, connect power and see what limits the site. Select a block to edit it or drag it to a new plot.');
  const parts={hall:['Data hall',100,0],grid:['Substation',300,9],gas:['Gas turbine',100,4],storage:['Battery',200,2],smr:['Future SMR',300,16]};
  const kinds=Object.keys(parts);
  const make=(kind,slot)=>({kind,slot,size:parts[kind][1],acres:parts[kind][2],cool:'dry',water:'dry'});
  let blocks=[],selected=-1,result,mode='hall',drag;
  html('view',`<div class="wb-deck"><div class="wb-bar">${M.presets.map((p,i)=>`<button id="preset${i}">${p.name}</button>`).join('')}</div><div class="wb-bar"><button id="share">Copy layout link</button><button id="export" class="primary">Export Blueprint PNG</button></div></div>`+
    grid(`<div class="wb-tray"><div class="wb-bar">${kinds.map(k=>`<button id="add${k}">+ ${parts[k][0]}</button>`).join('')}<button id="clear">Clear</button></div><p id="tip" class="wb-copy"></p></div>`+
      canvas('cad','Campus diagram with thirty snap positions. Use the block menu to add or remove equipment.')+
      '<div class="wb-tray"><div id="status" role="status"></div></div><div id="numbers"></div>',
      metros()+range('util','IT utilization',80,0,100,'%')+
      select('silicon','Silicon budget',[['rubin','Vera Rubin · $32M/MW'],['gb300','GB300 · $28M/MW'],['none','Exclude silicon']])+
      '<div id="edit"></div><div id="gantt"></div>')+
    refs('<p>Each square is a symbolic plot. Dry liquid, evaporative liquid, immersion and air use PUE factors of 1.12, 1.18, 1.06 and 1.42. Annual water uses IT MW × 8,760 × utilization × 1,000 × 0.04, 1.8 or 0.65 L/kWh for dry, evaporative or hybrid cooling, divided by 3.78541 L/gal.</p><p>Allow 4,500 ft² per MW of liquid halls or 7,500 for air. Multiply hall area by 3.2, divide by 43,560 and add each power yard. One grid, gas, storage or future nuclear block occupies 9, 4, 2 or 16 acres by default. Battery energy cannot cover a continuous shortfall.</p><p>Facility budgets use $12.5M/MW liquid, $10.5M/MW air, $45M per 300 MW grid block, $1.35M/MW gas, $0.32M/MWh storage and $7.5M/MW nuclear. These are editable planning scenarios. Confirm actual permitting, costs, emissions, redundancy and queue timelines locally. <a href="/tools/compute-econ">Compare energy prices</a>.</p>'));
  const el=$('cad');
  const draw=()=>{
    const {colors:c,ctx,rect,line,label,dot}=plot(el);
    for(let i=0;i<900;i+=15)line(i,0,i,480,c.rule,.42);
    for(let i=0;i<480;i+=15)line(0,i,900,i,c.rule,.42);
    const xy=s=>[33+s%6*140,39+Math.floor(s/6)*82];
    label('01   /   SITE PLAN',33,23,13,c.accent);label('CONCEPT ONLY    •    N ↑',675,23,13);
    for(let i=0;i<30;i++){
      const [x,y]=xy(i);ctx.strokeStyle=c.rule;ctx.lineWidth=1;ctx.strokeRect(x,y,130,72);
      line(x+61,y+36,x+69,y+36,c.rule);line(x+65,y+32,x+65,y+40,c.rule)
    }
    for(const b of blocks){
      const [x,y]=xy(b.slot),a=b.slot===selected?c.accent:c.dim;
      rect(x,y,130,72,c.panel);ctx.lineWidth=b.slot===selected?2.5:1.2;ctx.strokeStyle=a;ctx.strokeRect(x,y,130,72);
      rect(x+5,y+5,120,42,c.hover);
      if(b.kind==='hall'||b.kind==='storage'){
        for(let j=0;j<6;j++){
          const u=x+9+19*j;
          rect(u,y+10,16,32,c.bg);line(u+2,y+14,u+14,y+14,a);
          if(b.kind==='hall')for(let k=0;k<2;k++){
            ctx.strokeStyle=a;ctx.lineWidth=1;ctx.beginPath();ctx.arc(u+8,y+22+k*12,5,0,7);ctx.stroke();
            dot(u+8,y+22+k*12,1.4,a)
          }else for(let k=0;k<5;k++)line(u+3,y+20+k*4,u+13,y+20+k*4,a)
        }
      }else if(b.kind==='grid'){
        for(let j=0;j<3;j++){
          line(x+8,y+11+j*14,x+121,y+11+j*14,a,1.4);
          for(let k=0;k<5;k++){const u=x+17+23*k;line(u,y+9,u,y+43,a);dot(u,y+11+j*14,3,a)}
        }
      }else for(let j=0;j<3;j++){
        const u=x+27+j*38;
        for(const r of [15,10,4]){ctx.beginPath();ctx.arc(u,y+26,r,0,7);ctx.lineWidth=1;ctx.strokeStyle=a;ctx.stroke()}
      }
      label(({hall:'IT',grid:'GRID',gas:'GAS',smr:'SMR',storage:'BAT'})[b.kind]+' '+b.size+(b.kind==='storage'?' MWh':' MW'),x+8,y+64,13,a)
    }
    label('6 × 5   /   '+blocks.length+' BLOCKS',33,465,13);
  };
  function compute(){
    const market=metro(),r=result=M.campus(blocks,val('util')/100,$('silicon').value,market.avg_grid_wait_months??48);
    html('status',r.deficit?`<span class="wb-warn">POWER DEFICIT REDLINE · ${fmt(r.deficit,2)} MW short</span>`:
      r.it?`<span class="wb-ok">${fmt(r.capacity-r.gross,2)} MW spare</span> · ${fmt(r.capacity)} MW installed supply`:'Add a data hall to start');
    html('numbers',stats([['IT load',r.it,0,' MW'],['Grid + on-site draw',r.gross,1,' MW'],['Site area',r.acres,2,' ac'],['Water per year',r.water,2,' Mgal'],['Facility',r.facility,3,'B','$'],['Silicon',r.silicon,3,'B','$'],['Total',r.total,3,'B','$'],['Effective PUE',r.pue??'—',2]]));
    const path=(n,v)=>`<div class="wb-line wb-copy">${n}<b>${v?v+' mo':'Pending'}</b></div>${track(v||0,Math.max(60,r.full||0))}`;
    html('gantt','<h3>Time to power</h3>'+path('Shell',r.it?18:null)+path('First power',r.first)+path('Full load',r.full)+
      (r.gas?'<p>Gas adds fuel expense and on-site emissions. A battery bridge can advance first power, subject to gas supply.</p>':''));
    if(market.study){
      const note=document.createElement('p');
      note.textContent=(market.avg_grid_wait_months===null?'Illustrative 48-month wait. ':'Modeled wait. ')+
        (market.industrial_kwh_usd==null?'Local rate unavailable.':fmt(market.industrial_kwh_usd*100,2)+' ¢/kWh · '+market.basis);
      $('gantt').append(note)
    }
    draw()
  }
  function inspector(){
    const b=blocks.find(x=>x.slot===selected);
    html('edit',select('block','Active plot',Array.from({length:30},(_,i)=>[i,(i+1)+' · '+(parts[blocks.find(x=>x.slot===i)?.kind]?.[0]||'Vacant')]))+
     (b?field('size',b.kind==='storage'?'Storage (MWh)':'Capacity (MW)',b.size,1,9999)+
       (b.kind==='hall'?select('cool','Hall cooling',[['dry','45°C liquid · dry'],['wet','Liquid · tower'],['air','Air'],['immersion','Immersion']])+select('water','Heat rejection',[['dry','Dry'],['wet','Evaporative'],['hybrid','Hybrid']]):field('land','Yard area (acres)',b.acres,0,1000))+
       `<button id="remove">Remove ${parts[b.kind][0].toLowerCase()}</button>`:`<button id="place">Place ${parts[mode][0].toLowerCase()}</button>`));
    $('block').value=selected;$('block').onchange=()=>{selected=+$('block').value;inspector();draw()};
    if(!b){click('place',()=>place(selected));return}
    $('size').oninput=()=>{b.size=val('size');compute()};
    if(b.kind==='hall'){
      $('cool').value=b.cool;$('water').value=b.water;
      $('cool').onchange=()=>{b.cool=$('cool').value;b.water=b.cool==='wet'?'wet':b.cool==='air'?'hybrid':'dry';$('water').value=b.water;compute()};
      $('water').onchange=()=>{b.water=$('water').value;compute()}
    }else $('land').oninput=()=>{b.acres=val('land');compute()};
    click('remove',()=>{blocks=blocks.filter(x=>x!==b);inspector();compute()})
  }
  function place(slot){
    selected=slot;if(!blocks.some(x=>x.slot===slot))blocks.push(make(mode,slot));
    inspector();compute()
  }
  const square=e=>{const [x,y]=hit(e,el),i=Math.floor((x-28)/140),j=Math.floor((y-34)/82);return i<0||i>=6||j<0||j>=5?-1:j*6+i};
  el.onpointerdown=e=>{drag=square(e);el.setPointerCapture(e.pointerId)};
  el.onpointercancel=()=>{drag=-1};
  el.onpointerup=e=>{
    const to=square(e);if(to<0||drag<0)return;
    const b=blocks.find(x=>x.slot===drag);
    if(b&&to!==drag&&!blocks.some(x=>x.slot===to))b.slot=to;
    place(to);
  };
  function preset(i){
    const p=M.presets[i];blocks=[];$('metro').value=p.metro;
    for(const [k,n] of [['hall',p.halls],['grid',p.grid],['gas',p.gas],['storage',p.storage]])
      for(let j=0;j<n;j++)blocks.push(make(k,k==='hall'?j%5+6*Math.floor(j/5):k==='grid'?5+6*j:k==='gas'?12+j:24+j));
    selected=5;inspector();compute()
  }
  kinds.forEach(k=>click('add'+k,()=>{
    mode=k;kinds.forEach(j=>$('add'+j).setAttribute('aria-pressed',j===k));
    text('tip','Choose a vacant plot for a '+parts[k][0].toLowerCase()+'. Select an occupied plot to inspect it.');inspector()
  }));
  M.presets.forEach((p,i)=>click('preset'+i,()=>preset(i)));
  ['metro','util','silicon'].forEach(id=>$(id).oninput=compute);
  click('clear',()=>{blocks=[];selected=0;inspector();compute()});
  click('share',()=>{
    const data=[metro().slug,val('util'),$('silicon').value,blocks.map(b=>[b.kind,b.slot,b.size,b.acres,b.cool,b.water])];
    copy(location.origin+d.page+'?layout='+encodeURIComponent(btoa(JSON.stringify(data))))
  });
  click('export',()=>{const r=result;factCard('Campus study  /  '+metro().name,[['IT capacity',r.it+' MW'],['Required power',fmt(r.gross,1)+' MW'],['Area',fmt(r.acres,2)+' acres'],['Annual water',fmt(r.water,2)+' Mgal'],['Capital including selected IT','$'+fmt(r.total,3)+'B'],['Power shortfall',fmt(r.deficit,2)+' MW']],el)});
  preset(1);
  if(query.get('it')==='200'&&d.metros.some(r=>r.slug===query.get('market'))){
    $('metro').value=query.get('market');blocks=[make('hall',0),make('hall',1),make('grid',5)];compute()
  }
  if(query.has('layout'))try{
    const raw=query.get('layout');if(raw.length>5000)throw Error();
    const [market,u,s,list]=JSON.parse(atob(raw));
    if(!d.metros.some(r=>r.slug===market)||!Number.isInteger(u)||!['rubin','gb300','none'].includes(s)||!Array.isArray(list)||list.length>30)throw Error();
    const items=list.map(([kind,slot,size,acres,cool,water])=>{
      if(!kinds.includes(kind)||!Number.isInteger(slot)||slot<0||slot>=30||!Number.isInteger(size)||size<1||size>9999||
        !Number.isInteger(acres)||acres<0||acres>1000||!['dry','wet','air','immersion'].includes(cool)||!['dry','wet','hybrid'].includes(water))throw Error();
      return {kind,slot,size,acres,cool,water}
    });
    if(new Set(items.map(b=>b.slot)).size!==items.length)throw Error();
    M.campus(items,u/100,s,42);blocks=items;$('util').value=u;text('utilVal',u+'%');$('silicon').value=s;$('metro').value=market;
    selected=blocks[0]?.slot??0;compute();
  }catch{notify('Invalid layout. Loaded West Texas.')}
  $('addhall').click();repaint=draw;
}


function world(el,draw){
  const base=document.createElement('canvas');base.width=1800;base.height=960;
  let land=[];
  const xy=({lon,lat})=>[450+lon*2.48,254-lat*2.96];
  function paint(){
    const {line,dot,colors:c}=plot(base);
    for(let i=-180;i<=180;i+=30)line(450+i*2.48,0,450+i*2.48,480,c.rule,.45);
    for(let i=-60;i<=75;i+=15)line(0,254-i*2.96,900,254-i*2.96,c.rule,.45);
    for(const [lon,lat] of land)if(lat>-60)dot(...xy({lon,lat}),1.02,c.rule)
  }
  const p=plot(el);
  function frame(t=0){
    p.ctx.drawImage(base,0,0,900,480);
    draw(p,t,xy)
  }
  fetch('/wave3/land.json').then(r=>r.json()).then(v=>{land=v;paint();frame()}).catch(()=>{});
  repaint=()=>{p.colors=plot(el).colors;paint();frame()};
  repaint();loop(el,frame);return frame
}
function network(){
  title('Cut a link or take a hub offline. Watch traffic change course and see how much delay the detour adds.');
  const names=Object.fromEntries(d.nodes.map(n=>[n.slug,n.name]));
  const options=Object.entries(names).sort((a,b)=>a[1].localeCompare(b[1]));
  const scenarios=[['red','Red Sea','lon','sin'],['luzon','Luzon Strait','mnl','tpe'],['atlantic','North Atlantic double cut','nyc','lon'],['ashburn','Ashburn isolation','iad','lon']];
  html('view',`<div class="wb-bar">${scenarios.map(([k,n])=>`<button id="${k}">${n}</button>`).join('')}<button id="reset">Restore all</button></div>`+
    grid(canvas('cables','Route map. Use link and hub selectors below to simulate an outage.')+
      '<div class="wb-tray"><p id="chain"></p><p class="wb-copy">Blue marks the fastest route. Dashed lines show disconnected links.</p></div><div id="latency"></div>',
      select('start','From',options)+select('end','To',options)+
      select('corridor','Corridor',d.edges.map(e=>[e.corridor_id,e.name]))+
      '<button id="cut" class="primary"></button>'+
      select('hub','Hub',options)+'<button id="isolate"></button><div id="affected"></div><button id="export">Export route PNG</button>')+
    refs('<p>These metro-to-metro paths simplify network geography. Dijkstra’s algorithm finds the lowest round-trip time. Each hop uses great-circle distance × 1.17 at sea or 1.25 over land, then 0.009795 ms/km plus 0.3 ms. Real cable paths, congestion and routing contracts differ.</p><p>Shared paths show how many surviving metro pairs rely on the busiest link. The 180 ms latency budget is an example for interactive inference. Real workloads have different tolerances.</p><div id="reference"></div>'));
  let off=new Set(),current,base,affected,peak,targets=[],points=[],active=new Set();
  const el=$('cables');
  $('start').value='lon';$('end').value='sin';$('hub').value='iad';
  $('corridor').value=d.edges.some(e=>e.corridor_id===query.get('edge'))?query.get('edge'):'jed-dji';
  function paths(disabled){
    const result=[];
    for(let i=0;i<d.nodes.length;i++)for(let j=0;j<i;j++)result.push(M.route(d.edges,d.nodes[i].slug,d.nodes[j].slug,disabled));
    return result
  }
  const standard=paths(new Set());
  function calculate(){
    const a=$('start').value,b=$('end').value;
    base=M.route(d.edges,a,b);current=M.route(d.edges,a,b,off);active=new Set(current?.path);
    const usage={},metros=new Set();let reachable=0;
    paths(off).forEach((p,i)=>{
      if(!p||p.ms>standard[i].ms+.0001){metros.add(standard[i].nodes[0]);metros.add(standard[i].nodes.at(-1))}
      if(p){reachable++;for(const id of p.path)usage[id]=(usage[id]||0)+1}
    });
    const [busy,n]=Object.entries(usage).sort((a,b)=>b[1]-a[1])[0]||['',0];
    peak=100*n/(reachable||1);affected=metros.size;
    html('latency',stats([['Round trip',current?.ms??'Offline',1,' ms'],['Added delay',current?current.ms-base.ms:'—',1,' ms','+'],['Metros affected',affected],['Peak path share',peak,1,'%']]));
    $('latency').dataset.ms=current?.ms??'';
    text('chain',current?current.nodes.map(n=>names[n]).join(' → '):'No surviving route');
    html('affected',`<div class="wb-caption">${off.size?'SEVERED · '+off.size:'Connected'}</div><h3>${current?current.ms>180?'Over latency budget':'Within latency budget':'Service interrupted'}</h3><p>Interactive inference · 180 ms budget</p><p>Busiest link · ${esc(d.edges.find(e=>e.corridor_id===busy)?.name||'—')}</p>`+
      (affected?refs('<p>'+[...metros].map(k=>esc(names[k])).join(', ')+'</p>','Affected metros'):''));
    inspect()
  }
  function inspect(){
    const e=d.edges.find(x=>x.corridor_id===$('corridor').value);
    text('cut',off.has(e.corridor_id)?'Restore corridor':'Sever corridor');
    text('isolate',off.has($('hub').value)?'Restore hub':'Isolate hub');
    html('reference',link(e.source_url,'Route context · '+e.name));
  }
  calculate();
  const frame=world(el,({ctx,colors:c,line,label,dot},t,xy)=>{
    targets=[];points=d.nodes.map(n=>[...xy(n),n.slug]);
    const coords=Object.fromEntries(points.map(([x,y,k])=>[k,[x,y]]));
    for(const e of d.edges){
      const id=e.corridor_id,on=active.has(id),broken=[id,e.node_a,e.node_b].some(k=>off.has(k));
      const [x,y]=coords[e.node_a];let [u,v]=coords[e.node_b];
      if(Math.abs(u-x)>450)u+=u>x?-893:893;
      const mid=(x+u)/2,h=(y+v)/2-Math.min(85,Math.hypot(x-u,y-v)*.26);
      for(const dx of u<0?[0,893]:u>900?[0,-893]:[0]){
        const pos=q=>[(1-q)*x+q*u+dx,(1-q)**2*y+2*q*(1-q)*h+q*q*v];
        ctx.beginPath();ctx.moveTo(x+dx,y);ctx.quadraticCurveTo(mid+dx,h,u+dx,v);
        ctx.setLineDash(broken?[4,4]:[]);ctx.lineWidth=on||broken?2:1.1;
        ctx.strokeStyle=broken?c.warn:on?c.accent:c.dim;ctx.globalAlpha=broken||on?1:.51;ctx.stroke();ctx.globalAlpha=1;ctx.setLineDash([]);
        for(let i=1;i<25;i++)targets.push([...pos(i/25),id]);
        if(on){
          const reverse=current.nodes[current.path.indexOf(id)]!==e.node_a;
          for(let j=0;j<3;j++){let q=(t/2800+j/3)%1;dot(...pos(reverse?1-q:q),2.5,c.fg)}
        }
      }
    }
    const shown=[];
    for(const [x,y,k] of points.sort((a,b)=>Number(current?.nodes.includes(b[2]))-Number(current?.nodes.includes(a[2])))){
      const hot=current?.nodes.includes(k),a=off.has(k)?c.warn:hot?c.accent:c.dim;
      dot(x,y,hot?5:3,c.bg);dot(x,y,hot?3.8:2.2,a);
      if(hot||['nyc','lax','cpt','syd','tyo','sin','lon','bom'].includes(k)){
        const tx=Math.min(x+6,890-names[k].length*8),ty=y+18;
        if(shown.some(([u,v])=>Math.abs(v-ty)<17&&Math.abs(u-tx)<82))continue;
        shown.push([tx,ty]);label(names[k],tx,ty,13,hot?c.fg:c.dim)
      }
    }
    label('ROUTE MODEL   /   '+(current?fmt(current.ms,1)+' ms':'OFFLINE'),20,28,15,c.accent)
  });
  function toggle(k){if(off.has(k))off.delete(k);else off.add(k);calculate();frame()}
  el.onclick=e=>{
    const [x,y]=hit(e,el),dist=([u,v])=>Math.hypot(x-u,y-v);
    const hub=points.find(p=>dist(p)<6);
    if(hub){$('hub').value=hub[2];toggle(hub[2]);return}
    const near=targets.sort((a,b)=>dist(a)-dist(b))[0];if(near&&dist(near)<10){$('corridor').value=near[2];toggle(near[2])}
  };
  ['start','end'].forEach(k=>$(k).onchange=()=>{calculate();frame()});
  $('corridor').onchange=$('hub').onchange=inspect;
  click('cut',()=>toggle($('corridor').value));click('isolate',()=>toggle($('hub').value));
  for(const [k,,a,b] of scenarios)click(k,()=>{
    off=new Set(d.edges.filter(e=>e.chokepoint_tag===k).map(e=>e.corridor_id));
    $('corridor').value=[...off][0];$('start').value=a;$('end').value=b;calculate();frame()
  });
  click('reset',()=>{off.clear();calculate();frame()});
  click('export',()=>factCard('Route study  /  '+names[$('start').value]+' to '+names[$('end').value],
    [['Round trip',current?fmt(current.ms,2)+' ms':'Offline'],['Before cuts',fmt(base.ms,2)+' ms'],['Metros affected',affected],['Peak path share',fmt(peak,1)+'%'],['Disabled links or hubs',off.size]],el));
}


function rack(){
  title('Pull the rack apart to follow electricity, heat and data. Select a layer in the drawing or the parts list.');
  const systems=[...new Map(d.layers.map(x=>[x.linked_hardware_slug,x.hardware])).entries()];
  const names=['Switch trays','Compute trays','Passive backplane','Blind-mate liquid manifold','800V DC Busbar','Battery backup shelf','Coolant distribution unit'];
  html('view',`<div class="wb-bar">${select('system','Rack system',systems)}${range('explode','Exploded view',72,0,100,'%')}</div>`+
   grid(`<svg id="machine" class="wb-drawing" viewBox="0 0 740 560" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Seven rack components separated vertically"></svg><div id="share"></div>`,
    '<div class="wb-caption">Layer inspector</div><div class="wb-list">'+names.map((n,i)=>`<button id="pick${i}">0${i+1}　${n}</button>`).join('')+'</div><div id="part"></div>')+
    refs('<p>This diagram groups components by function. Supply voltage, layer sequence, power allocation and heat shares are study assumptions. The CDU and backup equipment can sit outside the rack. Mass appears only for components with a published weight. See the linked manufacturer material for published specifications.</p>','About this schematic'));
  const svg=$('machine');
  let focus=1;
  const unit=(x,y,w,l,h,face='var(--panel)',edge='var(--dim)')=>`<g transform="translate(${x} ${y})" stroke="${edge}" stroke-width=".75" stroke-linejoin="round">
    <path d="M0 0l${w} ${w*.16} ${l} ${-l*.48} -${w} ${-w*.16}Z" fill="${face}"/>
    <path d="M0 0l${w} ${w*.16}v${h}l-${w} ${-w*.16}Z" fill="var(--plot)"/>
    <path d="M${w} ${w*.16}l${l} ${-l*.48}v${h}l-${l} ${l*.48}Z" fill="var(--hover)"/></g>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function layer(i){
    const a='var(--accent)',b='var(--cool)',w=i===1?44:i===6?34:20;
    let out=unit(0,0,195,104,w);
    if(i===0||i===1){
      out+=repeat(i===1?3:1,k=>repeat(14,j=>unit(7+j*13,4+j*2.08+13*k,9,3,7,j%3?a:b)))+
       repeat(4,j=>repeat(3,k=>unit(15+j*43+k*30,-8+j*6.88-14.4*k,29,21,5,'var(--hover)',i===1?b:a)))+
       repeat(12,j=>`<path d="M${207+j*7} ${30-j*3.36}v${w-5}" stroke="var(--rule)" stroke-width="3"/>`)
    }else if(i===2)out+=repeat(12,j=>unit(8+j*15,1+j*2.4,5,89,4,a));
    else if(i===3)out+=[a,b].map((c,j)=>`<g transform="translate(${16+44*j} ${-6-21*j}) skewY(9)">
      <path d="M8 0H185" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
      ${repeat(7,k=>`<path d="M${15+k*25} 0v12" stroke="${c}" stroke-width="3"/><circle cx="${15+k*25}" cy="12" r="3" fill="var(--fg)"/>`)}</g>`).join('');
    else if(i===4)out+=repeat(3,j=>unit(7+j*31,-10-j*14.88,177,11,6,'var(--return)'));
    else if(i===5)out+=repeat(8,j=>unit(8+23*j,-3+3.68*j,16,90,9,a));
    else out+=repeat(4,j=>unit(11+j*46,-3+j*7.36,34,77,6,'var(--hover)'))+
      repeat(5,j=>`<g transform="translate(${21+j*38} ${20+j*6.08}) skewY(9)" stroke="var(--dim)" fill="none"><circle r="12"/><circle r="7"/><circle r="2"/></g>`);
    return out
  }
  const centers=[0,24,72,96,120,144,168];
  svg.innerHTML=`<defs><pattern id="mesh" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M0 0H27V27" fill="none" stroke="var(--rule)" opacity=".52"/></pattern></defs>
    <rect width="100%" height="100%" fill="url(#mesh)"/>
    <path d="M160 56v448M459 56v448M264 18v455M355 102v431" fill="none" stroke="var(--dim)" stroke-dasharray="3 7" opacity=".48"/>
    <text x="21" y="34" fill="var(--accent)" font-family="monospace" font-size="14">A / 07</text>
    ${repeat(7,k=>{const i=6-k;return `<g id="layer${i}" class="wb-layer"><title>${names[i]}</title>${layer(i)}
      <path d="M299 -10h38l22 -14h30" fill="none" stroke="currentColor"/>
      <circle cx="299" cy="-10" r="3" fill="currentColor"/>
      <text x="399" y="-19" font-size="15" fill="currentColor">0${i+1}   ${['Fabric','Compute','Backplane','Manifold','Busbar','Battery','CDU'][i]}</text></g>`})}`;
  function move(){
    const e=val('explode')/100;
    centers.forEach((y,i)=>$('layer'+i).setAttribute('transform','translate(160 '+(180-111*e+y+39*i*e)+')'))
  }
  function show(){
    const key=$('system').value,x=d.layers.find(r=>r.layer_index===focus&&r.linked_hardware_slug===key);
    names.forEach((n,i)=>{$('layer'+i).classList.toggle('chosen',i===focus);$('pick'+i).setAttribute('aria-pressed',i===focus)});
    html('part',`<h2>${names[focus]}</h2><p class="pub">${esc(x.public_summary)}</p><p class="eng">${esc(x.engineer_spec)}</p>
       <p>${link(x.source_url,'Manufacturer reference')}</p><p><a href="/tech/hardware?id=${key}">Hardware details</a> · <a href="/tools/rack-lab?hw=${key}">Rack lab</a></p>`);
    html('share',stats([['Rack scenario',x.kw,0,' kW'],['Layer power',x.kw*x.power_share_pct/100,2,' kW'],['Power share',x.power_share_pct,0,'%'],['Heat share',x.thermal_share_pct,0,'%'],...(x.weight_kg==null?[]:[['Layer mass',x.weight_kg,1,' kg'],['Layer mass (lb)',x.weight_kg*2.20462262185,1,' lb']])]))
  }
  names.forEach((n,i)=>{const fn=()=>{focus=i;show()};click('pick'+i,fn);click('layer'+i,fn)});
  $('explode').oninput=move;$('system').onchange=show;show();move()
}
function gridPulse(){
  title('Compare demand, generation and forecast error across seven US power regions. Each trace follows the last 24 available hourly readings.');
  html('view','<div id="fresh" class="wb-stamp"></div><div class="wb-grid" id="wall"></div>'+
    refs(`<p>${link(d.source,'EIA-930 methodology')}. Hourly MWh are shown as average MW. Generation and demand can differ because regions exchange power. Shares use positive generation only. Charging and other negative flows are excluded from the bar.</p><p>The gauge compares demand with the day-ahead forecast, on a scale from −10% to +10%. It does not measure reserves. Tracked campus capacity is a separate atlas total and includes only sites with recorded capacity and an assigned grid.</p>`,'How to read the wall'));
  const palette=['#4f8ed4','#55cbff','#60c6b4','#b097ee','#99afce','#efbd73','#a5ddfa','#6882aa'];
  function show(data){
    text('fresh',data.polling?'EIA-930 · Readings checked every 15 minutes':'Cached EIA-930 readings · Automatic polling is off. Check the timestamp on each chart.');
    html('wall',data.regions.map((r,i)=>{
      const f=Object.entries(r.fuel_mix).filter(([,v])=>v.pct>0).sort((a,b)=>b[1].pct-a[1].pct);
      const delta=r.forecast_mw?100*(r.demand_mw/r.forecast_mw-1):null;
      return `<section id="${r.region_code}"><div class="wb-line"><span class="wb-caption">${esc(r.region_code)}</span><span class="wb-time">${r.is_stale?'Cached':'Updated '+r.age_minutes+' min ago'}</span></div>
        <h3>${esc(r.region_label)}</h3><div class="wb-big">${count(r.demand_mw/1000,2,' GW')}</div>
        <p class="wb-time">Demand · ${r.as_of_utc.slice(0,16).replace('T',' ')} UTC</p>
        <canvas id="spark${i}" width="720" height="228" class="wb-drawing" aria-label="Demand over the last day"></canvas>
        <div class="wb-line wb-muted">Forecast error <b>${delta===null?'Unavailable':(delta>0?'+':'')+fmt(delta,1)+'%'}</b></div>
        <div class="wb-gauge">${delta===null?'':`<i style="left:${Math.min(99,Math.max(1,50+5*delta))}%"></i>`}</div>
        <div class="wb-line wb-copy">Generation <b>${fmt(r.net_generation_mw/1000,2)} GW</b></div>
        <div class="wb-track">${f.map(([,v],j)=>`<i style="width:${v.pct}%;background:${palette[j]}"></i>`).join('')}</div>
        <div class="wb-fuel">${f.map(([k,v],j)=>`<span><i style="background:${palette[j]}"></i>${esc(k.replace('_',' '))}<b>${fmt(v.pct,1)}%</b></span>`).join('')}</div>
        <p class="wb-copy">Tracked sites · ${r.tracked_mw?fmt(r.tracked_mw/1000,2)+' GW':'No capacity reported'}</p></section>`
    }).join('')+`<section><span class="wb-caption">Explore</span><h2>What happens when a campus arrives?</h2><p class="wb-muted">Choose a power market in the campus builder to compare grid wait time against behind-the-meter supply.</p><div class="wb-bar"><a href="/tools/campus-builder">Build a campus ↗</a></div></section>`);
    let token={};
    function draw(p){
      if(token!==repaint)return;
      data.regions.forEach((r,i)=>{
        const {ctx,colors:c,line,label,dot}=plot($('spark'+i)),ys=r.history.map(x=>x[1]);
        const lo=Math.min(...ys),hi=Math.max(...ys),dx=340/Math.max(1,ys.length-1);
        const y=v=>77-58*(v-lo)/(hi-lo||1);
        for(const z of [19,48,77])line(8,z,350,z,c.rule);
        ctx.save();ctx.beginPath();ctx.rect(0,0,p*360,114);ctx.clip();
        const g=ctx.createLinearGradient(0,16,0,85);g.addColorStop(0,c.accent);g.addColorStop(1,c.plot);
        ctx.beginPath();ctx.moveTo(8,82);ys.forEach((v,k)=>ctx.lineTo(8+dx*k,y(v)));ctx.lineTo(348,82);ctx.closePath();ctx.globalAlpha=.26;ctx.fillStyle=g;ctx.fill();ctx.restore();
        ys.forEach((v,k)=>{if(k&&k<=(ys.length-1)*p)line(8+dx*(k-1),y(ys[k-1]),8+dx*k,y(v),c.accent,2.4)});
        dot(8+dx*Math.floor((ys.length-1)*p),y(ys[Math.floor((ys.length-1)*p)]),3,c.fg);
        label('Low '+fmt(lo/1000,2)+' GW',8,102,13);label('High '+fmt(hi/1000,2)+' GW',238,102,13)
      })
    }
    token=repaint=()=>draw(1);animate(draw,920)
  }
  show(d);
  if(d.polling)setInterval(async()=>{
    if(document.hidden)return;
    try{const r=await fetch('/api/v1/intelligence/grid/live');if(r.ok)show(await r.json())}catch{text('fresh','Refresh unavailable · Previous readings retained')}
  },900000)
}


function pipeline(){
  title('Scrub through the buildout of 100 tracked AI campuses. Future milestones stay separate from operating capacity.');
  html('view',`<div class="wb-bar"><button id="play" class="primary">Play</button>${range('year','Study year',2026,2022,2030,'')}</div>`+
    grid(canvas('map','World map of current and planned AI capacity')+
      '<div class="wb-tray wb-line"><span class="wb-ok">● Operating</span><span>◯ Construction</span><span class="wb-muted">◌ Proposed</span></div><div id="sums"></div>',
      '<h2>Hype vs. steel</h2><p>By grid where assigned, otherwise by country. Open a row for a breakdown.</p><div id="bars"></div>')+
    '<h2>Largest announced sites</h2><div id="sites"></div>'+
    refs('<p>Source · <a href="https://epoch.ai/data/data-centers">Epoch AI</a> and linked campus records. Earlier years use each site’s latest dated observation. The 2026 baseline holds operating capacity constant in future years. The construction category uses remaining buildout for campuses labeled under construction. That is a proxy and may include later phases. Proposed capacity is the excess above those two categories in dated projections.</p>','How the timeline is built'));
  let playing,sites=[],year=2026;
  const keys=['operating','building','prospective'];
  const frame=world($('map'),({ctx,colors:c,label,dot},t,xy)=>{
    label(String(year),24,62,48,c.fg);label(year>2026?'SCENARIO':'ATLAS',26,86,14,c.accent);
    sites.forEach((s,i)=>{
      if(s.lat==null||s.lon==null)return;
      const [x,y]=xy(s);
      if(s.operating){ctx.globalAlpha=.22;dot(x,y,3+Math.sqrt(s.operating)/5,c.accent);ctx.globalAlpha=1;dot(x,y,2.5,c.accent)}
      if(s.building||s.prospective){
        const ring=(r,color)=>{ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.arc(x,y,r,0,7);ctx.stroke()};
        if(s.building)ring(6+Math.sin(t/600+i)*1.3,c.fg);
        if(s.prospective){ctx.setLineDash([1,3]);ring(10,c.dim);ctx.setLineDash([])}
      }
    })
  });
  function update(){
    year=val('year');text('yearVal',year);
    sites=d.sites.filter(s=>s.year===year);
    const grouped=new Map(),sum=a=>a.reduce((c,v)=>c+v,0),totals=[0,0,0];
    for(const s of sites){
      const k=s.region||'Unassigned';if(!grouped.has(k))grouped.set(k,[0,0,0]);
      keys.forEach((key,i)=>{grouped.get(k)[i]+=s[key];totals[i]+=s[key]})
    }
    html('sums',stats(['Operating','Construction proxy','Proposed','All stages'].map((x,i)=>[x,(totals[i]??sum(totals))/1000,3,' GW'])));
    $('sums').dataset.mw=sum(totals);
    const regions=[...grouped].sort((a,b)=>sum(b[1])-sum(a[1])),max=regions.length?sum(regions[0][1]):1;
    html('bars',regions.map(([k,v])=>`<details><summary><span class="wb-copy">${esc(k)} · ${fmt(sum(v)/1000,2)} GW</span>
      <span class="wb-track">${v.map((x,i)=>`<i class="${['','alt','dot'][i]}" style="width:${x*100/max}%"></i>`).join('')}</span></summary>
      <p>${fmt(v[0])} MW operating · ${fmt(v[1])} MW building · ${fmt(v[2])} MW proposed</p></details>`).join(''));
    const total=s=>s.operating+s.building+s.prospective;
    html('sites',[...sites].sort((a,b)=>total(b)-total(a)).slice(0,8).map(s=>`<p class="wb-line wb-stamp">${link(s.source_url,s.name)} <b>${fmt(total(s))} MW all stages</b></p>`).join(''));
    frame()
  }
  function pause(){clearInterval(playing);playing=null;text('play','Play')}
  $('year').oninput=()=>{pause();update()};
  click('play',()=>{
    if(playing){pause();return}
    if(year===2030){$('year').value=2022;update()}
    text('play','Pause');playing=setInterval(()=>{if(!document.hidden){$('year').value=year+1;update();if(year===2030)pause()}},1550)
  });update()
}
function compute(){
  title('How much energy does a prompt use? Change the workload, compare cooling systems and switch to Engineer for cost per GPU-hour.');
  const types=['Text prompt · 500 tokens','Coding turn · 4,000 tokens','High-resolution image','One minute of video'];
  const chips=['H100 · air cooled','Vera Rubin · 45°C liquid'];
  html('view',`<div class="wb-bar">${select('work','Workload',types.map((n,i)=>[i,n]))}${field('qty','Quantity',1000,1,100000000)}
    <button id="toggle">Switch lens</button><button id="export">Export fact card</button></div>`+
    grid('<div id="costs" class="wb-pad"></div><div class="wb-tray" id="analysis"></div>',
      metros()+'<div id="rate"></div><div class="pub"><h3>Change perspective</h3><p>Engineer mode lets you vary utilization, equipment prices, power costs and token throughput.</p></div>'+
      `<div class="wb-fields eng">${field('price','Electricity (USD/kWh)',.09,0,10,.0001)}
       ${range('util','GPU utilization',80,1,100,'%')}${range('years','Depreciation',4,1,10,' yr')}
       ${pair(field('cap0','H100 $/GPU',32000,1,1000000),field('cap1','Rubin $/GPU',52000,1,1000000))}
       ${pair(field('speed0','H100 tokens/s',250,1,1000000),field('speed1','Rubin tokens/s',620,1,1000000))}
       ${field('revenue','Monthly contribution before bridge cost ($)',1500000,0,1000000000)}
       ${field('extra','Monthly bridge premium ($)',550000,0,1000000000)}</div>`)+
    refs('<p>These planning assumptions illustrate a comparison. The water estimate covers on-site cooling only. Workload energy varies with model size, hardware and batching. Cost per million tokens describes continuous text throughput and is independent of the prompt count.</p><p>H100 and Rubin IT Wh per unit are respectively 0.35 and 0.14 for text, 2.8 and 1.1 for code, 2.5 and 1 for images, and 95 and 38 for video. Multiply IT Wh by 1.42 or 1.12 for whole-site Wh and by 1.8 or 0.04 for mL of cooling water.</p><p>Hourly depreciation = installed GPU price ÷ (years × 8,760 × utilization). Power = 10.2 kW ÷ 8 or 227 kW ÷ 72 × PUE × local price. Add 35% of power cost for operations. Multiply the total hourly cost by one million and divide by 3,600 and tokens per second. <a href="/tech/hardware">Hardware references</a>.</p>'));
  if(d.metros.some(r=>r.slug===query.get('metro')))$('metro').value=query.get('metro');
  let data;
  function render(){
    const eng=root.lens==='engineer';
    text('toggle',eng?'Show public view':'Show engineering costs');
    const m=metro();
    data=['h100','rubin'].map((chip,i)=>M.cost(chip,+$('work').value,val('qty'),val('cap'+i),val('years'),val('util')/100,val('price'),val('speed'+i)));
    const fields=eng?[['Hourly cost / GPU','hourly',3,'','$'],['Per million tokens','tokens',3,'','$']]:[['Facility energy','wh',2,' Wh'],['Cooling water','ml',2,' mL']];
    html('costs',data.map((r,i)=>`<h2>${chips[i]}</h2>${fields.map(([name,key,n,unit,pre])=>`<div class="wb-line"><span>${name}</span><strong class="wb-big">${count(r[key],n,unit,pre)}</strong></div>
       ${track(r[key],Math.max(...data.map(v=>v[key])),i?'':'alt')}`).join('')}${eng?
        stats([['Depreciation',r.depreciation,3,'/h','$'],['Power',r.power,3,'/h','$'],['Operations',r.opex,3,'/h','$']]):
        stats([['1 kW microwave',r.microwave,1,' s'],['10 W LED',r.led,2,' h'],['500 mL bottles',r.bottles,3]])}`).join(''));
    const wait=m.avg_grid_wait_months,gain=val('revenue')-val('extra'),months=Math.max(0,wait-18);
    html('analysis',eng?`<h3>Time to power · ${esc(m.name)}</h3>Utility · ${wait} months${track(wait,60,'alt')}Gas + battery · 18 months${track(18,60)}
        ${stats([['Monthly net',gain,0,'','$'],['Earlier months',months],['Bridge contribution',gain*months,0,'','$']])}
        <p class="wb-copy">Assumes capacity is sold immediately. Excludes upfront investment, financing and taxes.</p>`:
       `<h3>${fmt(100*(1-data[1].wh/data[0].wh),1)}% less site energy in the liquid scenario</h3><p class="wb-copy">The two scenarios also change chip efficiency, rack design and heat rejection. Cooling alone does not explain the difference.</p>`);
  }
  function price(){
    const m=metro();$('price').value=m.industrial_kwh_usd;
    html('rate',`<h3>${fmt(m.industrial_kwh_usd*100,2)} ¢/kWh</h3><p>${esc(m.note)} ${link(m.source_url,'Reference')}</p>`)
  }
  $('view').oninput=e=>{if(e.target.id==='metro')price();render()};
  click('toggle',()=>$('lens').click());
  click('export',()=>factCard(root.lens==='engineer'?'GPU economics  /  '+metro().name:fmt(val('qty'))+' × '+types[+$('work').value],
    data.flatMap((r,i)=>root.lens==='engineer'?[[chips[i],'$'+fmt(r.hourly,3)+' / GPU-h'],['Per million tokens','$'+fmt(r.tokens,3)]]:
      [[chips[i],fmt(r.wh,2)+' Wh'],['Cooling water',fmt(r.ml,2)+' mL']])));
  price();render();repaint=render
}
function radar(){
  title('Follow dated changes in grid demand and campus capacity. Open a source to see what was reported.');
  html('view',`<div class="wb-bar"><label>Find an event<input id="search" type="text" placeholder="Site, grid or keyword"></label>
      ${select('type','Event type',[['','All events'],...[...new Set(d.events.map(e=>e.event_type))].map(x=>[x,x])])}
      <a class="key" href="/radar/rss.xml">RSS feed ↗</a></div>`+
      refs('<p>Browsing and RSS are free. Existing key holders can request <code>/api/v1/intelligence/changes</code> with their <code>X-ODC-Key</code> header over HTTPS. The intel_api tier returns recent events in JSON. The pro_export tier streams public site locations with <code>?format=csv</code> or <code>?format=geojson</code>. Keep keys out of links and client-side apps.</p>','Programmatic access')+
      '<div id="summary"></div><div id="events" class="wb-radar"></div>');
  function filter(){
    const term=$('search').value.toLowerCase().trim();
    const events=d.events.filter(e=>(!$('type').value||e.event_type===$('type').value)&&[e.headline,e.iso_rto,e.event_type].join(' ').toLowerCase().includes(term));
    const times=new Map();for(const e of events){const key=e.detected_utc.slice(0,10);times.set(key,1+(times.get(key)||0))}
    html('summary',stats([['Events',events.length],['Reporting days',times.size],['Grid regions',new Set(events.map(x=>x.iso_rto).filter(Boolean)).size]])+
      '<div class="wb-trend">'+[...times].reverse().map(([date,v])=>`<button data-day="${date}" title="${date} · ${v} events" aria-label="Jump to ${date}"><i style="height:${100*v/Math.max(...times.values())}%"></i><span>${date.slice(5)}</span></button>`).join('')+'</div>');
    html('events',events.map(e=>`<article id="event${e.id}"><time datetime="${esc(e.detected_utc)}">${esc(e.detected_utc.slice(0,16).replace('T',' '))} UTC</time><div><span class="wb-caption">${esc(e.event_type)}</span><h3>${esc(e.headline)}</h3></div>${link(e.source_url,'Source')}</article>`).join('')||'<p>No events match this filter.</p>');
    all('[data-day]').forEach(b=>b.onclick=()=>$('event'+events.find(e=>e.detected_utc.startsWith(b.dataset.day)).id).scrollIntoView({block:'center'}))
  }
  $('view').oninput=filter;filter()
}
function embeds(){
  title('Choose an electricity benchmark or a rack. Preview the card and copy the code for your own site.');
  const entries=[...d.metros.map(r=>['metro/'+r.slug,r.name]),['hardware/vr200-nvl72','Vera Rubin NVL72'],['hardware/mi355x-128-dlc','MI355X liquid rack'],['pulse.svg','Atlas pulse badge']];
  html('view',grid('<div class="wb-pad"><span class="wb-caption">Live preview</span><div id="preview"></div><label>Embed code<textarea rows="4" id="code" readonly></textarea></label><button id="copy" class="primary">Copy embed</button></div>',
      select('widget','Content',entries)+'<p>Cards use a single HTTPS request, no tracking scripts and no cookies. Rate cards show the source period. Hardware figures are design scenarios.</p><div id="profile"></div>'));
  function show(){
    const key=$('widget').value,name=entries.find(r=>r[0]===key)[1];
    const snippet=path=>key==='pulse.svg'?`<img src="${path}" width="310" height="54" alt="ODC Matrix facility count">`:
      `<iframe src="${path}" title="ODC Matrix · ${esc(name)}" width="460" height="230" loading="lazy" style="max-width:100%;border:0" referrerpolicy="no-referrer"></iframe>`;
    html('preview',snippet('/embed/'+key));$('code').value=snippet('https://odcmatrix.com/embed/'+key);
    const m=d.metros.find(r=>key==='metro/'+r.slug);
    html('profile',m?`<h3>${esc(m.name)}</h3>${stats([['Energy',m.industrial_kwh_usd*100,2,' ¢/kWh'],['Queue scenario',m.avg_grid_wait_months,0,' mo']])}
      <p>${esc(m.note)}</p><button id="export">Export metro PNG</button>`:'');
    if(m)click('export',()=>factCard(m.name,[['Electricity',fmt(m.industrial_kwh_usd*100,2)+' ¢/kWh'],['Market',m.dominant_iso],['Queue scenario',m.avg_grid_wait_months+' mo'],['Price basis',m.note.split('.')[0]]]))
  }
  if(entries.some(([k])=>k===query.get('widget')))$('widget').value=query.get('widget');
  $('widget').onchange=show;click('copy',()=>copy($('code').value));show()
}
const routes={'/tools/campus-builder':campus,'/tools/network-xray':network,'/tech/teardown':rack,
 '/live/grid':gridPulse,'/live/pipeline':pipeline,'/tools/compute-econ':compute,'/radar':radar,'/tools/embeds':embeds};
if(routes[d.page])routes[d.page]();
else globalThis.ODCRegional({$,all,d,M,root,esc,query,reduced,fmt,select,range,field,val,pair,grid,text,html,title,click,count,stats,track,refs,link,canvas,notify,copy,animate,plot,hit,loop,world,setRepaint:fn=>{repaint=fn}});
const layout=document.querySelector('.wb-layout');
if(layout&&layout.querySelector('canvas,svg')){
  const control=document.createElement('button');
  control.textContent='Hide controls';control.className='wb-tiny';
  control.setAttribute('aria-expanded','true');
  control.onclick=()=>{
    const big=layout.classList.toggle('expanded');
    control.textContent=big?'Show controls':'Hide controls';
    control.setAttribute('aria-expanded',!big)
  };
  document.querySelector('#view .wb-bar:not(.wb-tray .wb-bar)')?.append(control)
}
})();
