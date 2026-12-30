import {defaults,types,parts,limits,units,modes,paths,special,clone,solve,validate,encode,decode} from './model.js';

const $=id=>document.getElementById('ct-'+id);
const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const btn=(text,on)=>{const b=el('button',text);b.type='button';b.onclick=on;return b;};
const fmt=(v,d=0)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const power=v=>Math.abs(v)>=1000?fmt(v/1000,2)+' MW':fmt(v,1)+' kW';
const usd=n=>'$'+fmt(n);
const number=i=>String(i+1).padStart(2,'0');
const params=new URLSearchParams(location.search);
const motion=window.odcMotion||matchMedia('(prefers-reduced-motion: reduce)');
// Reserve a real toolbar position for the existing assistant, clear of the canvas and outputs.
function dockDot(){
  const dot=document.querySelector('odc-dot');
  if(!dot)return false;
  document.querySelector('.ct-actions').append(dot);
  return true;
}
if(!dockDot()){
  const watch=new MutationObserver(()=>{if(dockDot())watch.disconnect();});
  watch.observe(document.documentElement,{childList:true});
}
const storeKey='odc.circuit.layout.1';
let state=clone(defaults),local=true,opened=['site','focus','layout','racks','load','kw','temp','cooling','rate'].some(k=>params.has(k)),siteId='',baseline=null;
const incoming=decode(params.get('layout'));
const focus=params.get('focus');
if(incoming){state=incoming;opened=true;}
else if(!opened){
  try{state=validate(JSON.parse(localStorage.getItem(storeKey))) || state;}catch{local=false;}
}
if(!incoming){
  for(const [key,[min,max]] of Object.entries(limits)){
    const n=Number(params.get(key));
    if(params.get(key)&&Number.isInteger(n)&&n>=min&&n<=max)state[key]=n;
  }
  if(Object.hasOwn(units,params.get('cooling')))state.cooling=params.get('cooling');
}
const undo=[],redo=[];
let model,mode=focus==='fiber'?'data':focus==='cool'?'heat':'power',index=state.layout.indexOf(focus||'plant');
if(index<0) index=Math.max(0,state.layout.findIndex(Boolean));
let tab='learn',placement=null,paused=false,timer=null,scene=null,sceneKey='',lesson=null,highZoom=false;
let flashTimer=0,first=true,historyGroup=null;
const still=()=>motion.matches||paused;
const current=()=>state.layout[index];
const path=()=>paths(state,mode);
const now=()=>parts[current()];
function say(msg) {
  clearTimeout(flashTimer);$('flash').textContent=msg;
  flashTimer=setTimeout(()=>{$('flash').textContent='';},4300);
}
function save(){
  if(opened)return;
  try{localStorage.setItem(storeKey,JSON.stringify(state));local=true;}catch{local=false;}
}
function stop(){
  clearInterval(timer);timer=null;
  $('run').textContent=modes[mode].title;
}
function edit(fn,group=null){
  const snapshot=clone(state);fn(state);
  if(encode(snapshot)===encode(state))return;
  clearTimeout(flashTimer);$('flash').textContent='';
  if(!group||historyGroup!==group)undo.push(snapshot);
  if(undo.length>80)undo.shift();
  redo.length=0;historyGroup=group;stop();save();paint();
}
function travel(from,to){
  if(!from.length)return;
  stop();historyGroup=null;placement=null;to.push(clone(state));state=from.pop();save();paint();
}
$('undo').onclick=()=>travel(undo,redo);
$('redo').onclick=()=>travel(redo,undo);
function setTab(name){
  tab=name;if(tab!=='build')placement=null;
  if(tab!=='learn')stop();
  all('[data-tab]',$('tabs')).forEach(b=>{const k=b.dataset.tab;$(k).hidden=tab!==k;b.setAttribute('aria-pressed',tab===k);});
  drawSelection();
}
all('[data-tab]',$('tabs')).forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function choose(i){
  if(!Number.isInteger(i)||i<0||i>11)return;
  stop();
  if(placement){
    const {type,from}=placement;
    if(state.layout[i]){
      if(from===i){placement=null;drawSelection();return;}
      say('Choose an empty pad. Remove another unit first if the yard is full.');return;
    }
    placement=null;index=i;
    edit(s=>{if(from!=null)s.layout[from]=null;s.layout[i]=type;});
    return;
  }
  index=i;
  if(!current())setTab('build');
  else if(tab==='test')setTab('learn');
  else drawSelection();
}
function locate(type,manual=true){
  if(manual)stop();
  const selected=current()===type?index:state.layout.indexOf(type);
  if(selected===-1){
    stop();place(type);say('This step is missing. Place '+parts[type].name.toLowerCase()+' on an empty pad.');return;
  }
  index=selected;
  if(type==='gen'&&mode!=='power')mode='power';
  setTab('learn');
}
function place(type,from){
  if(!state.layout.includes(null)){
    setTab('build');say('The yard is full. Select a pad and remove a unit first.');return;
  }
  view('home');
  stop();placement={type,from};setTab('build');
  if(matchMedia('(max-width: 930px)').matches)$('yard').scrollIntoView({block:'nearest'});
}
const labelButtons=Array.from({length:12},(_,i)=>{
  const b=btn('',()=>choose(i));
  b.className='ct-pad';
  const tag=el('span'),name=el('b');
  b.append(tag,name);
  b.ondragover=e=>{if(placement)e.preventDefault();};
  b.ondrop=e=>{e.preventDefault();if(placement)choose(i);};
  $('labels').append(b);return b;
});
function view(action) {
  if(!scene)return;
  if(['home','plan','close'].includes(action))highZoom=action==='close';
  scene.view(action);$('closeup').textContent=highZoom?'Zoom out ↙':'Zoom in ⤢';
}
all('[data-view]',$('tools')).forEach(b=>b.onclick=()=>view(b.dataset.view));
$('closeup').onclick=()=>view(highZoom?'home':'close');
$('scene').onkeydown=e=>{
  const a={ArrowLeft:'left',ArrowRight:'right','+':'in','=':'in','-':'out',Home:'home'}[e.key];
  if(a){e.preventDefault();view(a);}
};
$('scene').ondragover=e=>{if(placement)e.preventDefault();};
$('scene').ondrop=e=>{e.preventDefault();if(placement)choose(scene?.pick(e));};
function wide(){
  const yes=$('studio').classList.toggle('ct-wide');
  $('wide').textContent=yes?'Exit ⤡':'Expand ⤢';
  if(!yes)$('studio').scrollIntoView({block:'start'});
}
$('wide').onclick=wide;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
    if(placement){placement=null;drawSelection();}
    else if($('studio').classList.contains('ct-wide'))wide();
  }
});
function updateMotion(){
  if(still())stop();
  $('motion').textContent=still()?'▶':'Ⅱ';$('motion').disabled=motion.matches;
  $('motion').title=motion.matches?'Motion disabled in preferences':paused?'Resume motion':'Pause motion';
  $('motion').setAttribute('aria-label',$('motion').title);
  $('studio').classList.toggle('ct-still',still());scene?.pause(still());
  $('run').textContent=still()?'First step':modes[mode].title;
}
$('motion').onclick=()=>{paused=!paused;updateMotion();};
motion.addEventListener('change',updateMotion);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
const icons={
  plant:'M3 21V10l6 3V9l6 4V7h3l2 14ZM6 17h2m3 0h2m-8-9V3h3v7',
  grid:'M4 20 12 2l8 18M4 9h16M2 14h20M7 13l9 7M17 13l-9 7',
  ups:'M3 6h16v12H3ZM21 10v4M12 8l-3 4h5l-3 4',
  gen:'M2 7h20v12H2Zm4-3h7v3m3 3h3m-3 3h3m-3 3h3M8 10a3 3 0 1 0 .1 0',
  hall:'M4 3h16v18H4ZM4 9h16M4 15h16M7 6h1M7 12h1M7 18h1',
  cool:'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM9 15q0 3 3 3',
  fiber:'M2 6h6l8 12h6M2 18h6L16 6h6M19 3l3 3-3 3m0 6 3 3-3 3',
  gpu:'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  power:'M14 2 4 14h7l-1 8 10-13h-7Z'
};
function glyph(type){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',icons[type]);svg.append(p);return svg;
}
for(const t of types){
  const b=btn(parts[t].short,()=>place(t));
  b.title=parts[t].size;b.prepend(glyph(t));b.append(el('small'));b.dataset.k=t;
  b.draggable=true;b.ondragstart=e=>{e.dataTransfer.setData('text/plain',t);place(t);};
  $('parts').append(b);
}
$('move').onclick=()=>place(current(),index);
$('remove').onclick=()=>{placement=null;edit(s=>s.layout[index]=null);};
$('empty').onclick=()=>{
  placement=null;index=0;view('home');edit(s=>s.layout.fill(null));say('Yard cleared. Undo restores the previous layout.');
};
$('cancel').onclick=()=>{placement=null;drawSelection();};
for(const [k,info] of Object.entries(modes)){
  const b=btn(info.name,()=>{
    stop();mode=k;
    const first=path().find(t=>state.layout.includes(t));
    if(first)locate(first);
    else setTab('build');
  });
  b.prepend(glyph(k==='heat'?'cool':k==='data'?'fiber':'power'));b.dataset.mode=k;
  b.title=info.desc;$('modes').append(b);
}
function step(){
  const chain=path(),pos=chain.indexOf(current());
  if(pos===chain.length-1&&timer){stop();return;}
  locate(chain[(pos+1)%chain.length],false);
}
$('next').onclick=()=>{stop();step();};
$('run').onclick=()=>{
  if(timer){stop();return;}
  const start=path()[0];
  locate(start);
  if(still()||!state.layout.includes(start))return;
  view('close');
  timer=setInterval(step,6100);$('run').textContent='Pause trace';
};
$('inside').onclick=()=>{
  if(now())document.dispatchEvent(new CustomEvent('odc:inspect',{detail:now().diagram}));
  if($('studio').classList.contains('ct-wide'))wide();
  stop();
};
const controls={racks:['Racks per hall',''],kw:['Rack rating',' kW'],load:['IT load','%'],temp:['Outdoor air',' °C'],rate:['Electricity',' ¢/kWh']};
for(const [k,[label,suffix]] of Object.entries(controls)){
  const wrap=el('label',label),out=el('output'),input=el('input');
  input.type='range';input.id='ct-'+k;input.min=limits[k][0];input.max=limits[k][1];
  input.oninput=()=>edit(s=>s[k]=Number(input.value),k);
  input.onchange=()=>historyGroup=null;
  wrap.append(out,input);$('settings').append(wrap);
}
$('cooling').onchange=e=>edit(s=>s.cooling=e.target.value);
$('outage').onchange=e=>{
  mode='power';index=Math.max(0,state.layout.indexOf(e.target.checked?'gen':'plant'));
  edit(s=>s.outage=e.target.checked);
};
$('pin').onclick=$('compare').onclick=()=>{
  baseline=clone(state);drawNumbers();say('Baseline captured. Change a setting or add equipment to compare.');
};
$('apply').onclick=()=>{
  if(!model.it||!model.pass||state.outage)return say('Restore the grid and pass all capacity checks first.');
  const pinned=window.odcWorkbench?.pin('scenario',{target_mw:model.racks*state.kw/1000,pue:model.pue,utilization:state.load,
    rack_kw:state.kw,cooling_mode:{air:'air',liquid:'dlc',rear:'door'}[state.cooling],
    climate:state.temp<12?'cool':state.temp>28?'hot':'temperate'});
  say(pinned?'Pinned '+power(model.racks*state.kw)+' rated IT at '+state.load+'% load to the site workbench.':'Could not pin this study. Download the project to keep it.');
};
function plot(){
  const svg=$('wave').firstElementChild;
  const points=Array.from({length:151},(_,i)=>{
    const t=i/150;
    const dy=mode==='power'?Math.sin(t*Math.PI*7)*17:mode==='heat'?16-32*t+3*Math.sin(t*30):Math.floor(i/12)%2?15:-15;
    return (i?'L':'M')+(5+i*2)+' '+(31+dy).toFixed(1);
  }).join('');
  if(svg.dataset.mode!==mode){
    svg.dataset.mode=mode;
    svg.innerHTML=`<path d="M0 31h310M77 7V55M155 7V55M233 7V55" stroke="currentColor" opacity=".23"/>
      <path d="${points}" fill="none" stroke="currentColor" stroke-width="2.1"/>
      <path class="ct-tracer" d="${points}" fill="none" stroke="#fff" stroke-width="2.7"/>`;
  }
  const m=model;
  $('fact').textContent=({plant:'Station limit · '+power(6000*m.count.plant),grid:'Grid limit · '+power(4000*m.count.grid),
    gen:(state.outage?'Online capacity':'Standby capacity')+' · '+power(2000*m.count.gen),
    ups:'Conversion loss · '+power(m.loss),hall:m.racks+' racks · '+power(m.it)+' IT',
    gpu:power(state.kw*state.load/100)+' per rack · enlarged detail',cool:'Thermal duty · '+power(m.heat),
    fiber:'Fiber exchange · conceptual link'})[current()]||'Empty pad';
}
let lastDiagram='';
function drawSelection(){
  const t=current(),p=now(),route=path(),pos=route.indexOf(t);
  $('studio').style.setProperty('--flow',modes[mode].tint);
  all('button',$('modes')).forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  labelButtons.forEach((b,i)=>{
    const type=state.layout[i],j=route.indexOf(type);
    b.dataset.empty=String(!type);b.dataset.active=String(i===index);
    b.dataset.route=String(j>=0);b.setAttribute('aria-pressed',i===index);
    b.firstChild.textContent=type?(j<0?'·':number(j)):'+';
    b.lastChild.textContent=type?parts[type].short:'Pad '+number(i);
    b.setAttribute('aria-label',`Pad ${number(i)}, ${parts[type]?.name||'empty'}`);
  });
  $('labels').classList.toggle('ct-placing',!!placement);
  $('hint').textContent=placement?'Select an empty pad for '+parts[placement.type].name:
    scene?'Drag to orbit · Select a unit to inspect':'Plan view · Select a pad to edit';
  const key=encode(state).split('.')[0]+mode+index+state.outage;
  if(scene&&sceneKey!==key){scene.update(state,mode,index,still());sceneKey=key;}
  const keyboardFocus=[...$('route').children].indexOf(document.activeElement);
  $('route').replaceChildren(...route.map((type,i)=>{
    const b=btn(parts[type].short,()=>locate(type));
    b.prepend(el('span',state.layout.includes(type)?number(i):'+'));
    b.setAttribute('aria-pressed',type===t);b.title=parts[type].name;return b;
  }));
  if(keyboardFocus>=0)$('route').children[keyboardFocus]?.focus({preventScroll:true});
  $('chapter').textContent=pos<0?'Equipment':`${modes[mode].name} path  /  ${number(pos)} of ${number(route.length-1)}`;
  $('name').textContent=p?.name||'Empty pad';
  $('story').textContent=t?(special[mode]?.[t]||p.desc):'Use Build to place a new unit or move equipment into this space.';
  $('inside').hidden=!p;
  if(p&&lastDiagram!==p.diagram){
    lastDiagram=p.diagram;
    document.querySelector('[data-odc-cutaway]').dataset.equipment=p.diagram;
    document.dispatchEvent(new CustomEvent('odc:inspect',{detail:p.diagram}));
  }
  $('closeup').disabled=!scene||!t;
  $('closeup').textContent=highZoom?'Zoom out ↙':'Zoom in ⤢';
  $('run').textContent=timer?'Pause trace':still()?'First step':modes[mode].title;
  $('next').textContent=pos===route.length-1?'Restart ↻':'Next →';
  $('pad').textContent=`Pad ${number(index)} · ${p?.short||'Open'}`;
  $('build-help').textContent=placement?`${parts[placement.type].size}. Choose an open pad marked +.`:
    'Select a unit below, then an open pad. Connections update automatically.';
  $('move').disabled=$('remove').disabled=!t||!!placement;
  $('cancel').hidden=!placement;
  for(const b of $('parts').children){
    b.setAttribute('aria-pressed',placement?.type===b.dataset.k);
    b.lastChild.textContent='×'+model.count[b.dataset.k];
  }
  plot();
}
function drawNumbers(){
  const m=model;
  const metrics=[['IT demand',m.it,power],['Total demand',m.draw,power],['PUE',m.pue,v=>fmt(v,3)],
    [state.outage?'Backup margin':'Supply margin',m.margin,power],['Annual electricity',m.annual,usd]];
  const nodes=metrics.map(([name,v,format])=>{
    const box=el('div');box.append(el('span',name),el('strong',v===null?'—':format(v)));
    if(v<0)box.className='ct-alert';return box;
  });
  $('metrics').replaceChildren(...nodes);
  if(first&&!still()){
    const start=performance.now();
    const tick=t=>{
      if(!nodes[0].isConnected)return;
      const frac=still()?1:Math.max(0,Math.min(1,(t-start)/750));
      metrics.forEach(([,v,f],i)=>{if(v!==null)nodes[i].lastChild.textContent=f(v*(1-(1-frac)**3));});
      if(frac<1)requestAnimationFrame(tick);
    };
    tick(start);
  }
  first=false;
  $('result').textContent=m.pass?'Within model limits':m.issues.length+' open checks';
  $('result').className=m.pass?'ct-pass':'ct-alert';
  $('balance').replaceChildren(...[[state.outage?'Standby':'Utility',m.draw,m.supply],['UPS',m.it,m.ups],['Cooling',m.heat,m.reject]].map(([n,used,limit])=>{
    const row=el('div'),track=el('i'),bar=el('b');
    bar.style.width=(limit?Math.min(100,used*100/limit):0)+'%';
    if(used>limit)row.className='ct-alert';
    track.append(bar);row.append(el('span',n),el('small',power(used)+' / '+power(limit)),track);return row;
  }));
  $('issues').replaceChildren(...m.issues.map(({kind,note})=>btn(note+' →',()=>{
    place(kind);$(lesson===null?'studio':'objective').scrollIntoView({block:'start'});
  })));
  if(m.pass)$('issues').textContent='Supply, UPS, heat rejection and connectivity pass the selected scenario.';
  $('loads').replaceChildren();$('sharebar').replaceChildren();
  [['IT load',m.it,'#62d7ff'],['Cooling',m.cooling,'#4ee5c4'],['UPS losses',m.loss,'#bba1ff'],['Support',m.other,'#ffb96d']].forEach(([n,v,col])=>{
    const bar=el('i'),row=el('div');bar.style.width=(m.draw?v*100/m.draw:0)+'%';bar.style.background=col;
    row.style.setProperty('--key',col);row.append(el('span',n),el('b',power(v)));$('sharebar').append(bar);$('loads').append(row);
  });
  const ref=baseline&&solve(baseline);
  const delta=(v,f)=>(v>0?'+':'')+f(v);
  $('delta').textContent=ref?'From baseline · '+delta(m.draw-ref.draw,power)+(m.annual!==null&&ref.annual!==null?' · '+delta(m.annual-ref.annual,usd)+'/year':' · Grid cost comparison unavailable'):
    'Set a baseline, then change the cooling system or equipment to see the difference.';
}
const labs=[
  ['Restore backup','Supply a 2.4 MW IT load during a grid outage. Keep the load at 2.4 MW or more.',
    {outage:true,kw:100,racks:24,load:100},m=>state.outage&&m.it>=2400],
  ['Beat the heat','Keep at least 1.92 MW of IT online at 45 °C. Expand heat rejection without dropping demand.',
    {load:100,temp:45},m=>!state.outage&&state.temp>=45&&m.it>=1920],
  ['Recover efficiency','Get below 1.22 PUE at 30 °C or higher. Maintain at least 1.44 MW of IT.',
    {cooling:'air',temp:30},m=>!state.outage&&state.temp>=30&&m.it>=1440&&m.pue<1.22]
];
labs.forEach(([name,description,changes],i)=>{
  const b=btn('',()=>{
    lesson=i;mode=i===0?'power':'heat';placement=null;view('home');
    const example={...clone(defaults),...changes};
    baseline=clone(example);index=i===0?3:10;
    edit(s=>Object.assign(s,example));paint();setTab('test');
    $('objective').scrollIntoView({block:'start'});
  });
  b.append(el('small','LAB '+number(i)),el('strong',name+' ↗'),el('span',description));
  $('labs').append(b);
});
function paint(){
  model=solve(state);
  $('summary').textContent=state.racks+' racks per hall × '+state.kw+' kW at '+state.load+'% · '+
    units[state.cooling]+' · '+state.temp+' °C · '+state.rate+' ¢/kWh · '+(state.outage?'Backup':'Grid')+
    ' · Hypothetical study with illustrative capacities.';
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  for(const [k,[,unit]] of Object.entries(controls)){
    $(k).value=state[k];$(k).previousElementSibling.value=state[k]+unit;
  }
  $('outage').checked=state.outage;$('cooling').value=state.cooling;
  drawNumbers();drawSelection();
  $('objective').hidden=lesson===null;
  if(lesson!==null){
    const [name,desc,,win]=labs[lesson],ok=model.pass&&win(model);
    $('objective').replaceChildren(el('strong',(ok?'Complete · ':'Lab · ')+name),el('span',desc),btn('End lab',()=>{lesson=null;paint();}));
    $('objective').classList.toggle('ct-pass',ok);
    if($('objective').nextElementSibling!==$('studio'))$('studio').before($('objective'));
  }
}
function download(name,data,type){
  const link=el('a');link.href=URL.createObjectURL(new Blob([data],{type}));
  link.download='ODC-Circuit.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
$('project').onclick=()=>{
  $('save-info').textContent=opened?'Linked study. Your previous local project stays intact. Download this study or copy its link to keep changes.':
    local?'Changes save on this device. Download a copy before starting a new study.':'Storage is unavailable. Download a copy to keep your work.';
  $('copy').hidden=true;$('files').showModal();
};
$('export').onclick=()=>download('json',JSON.stringify({version:1,project:state},null,2),'application/json');
$('csv').onclick=()=>{
  const rows=[['Parameter','Value'],...Object.entries(state).filter(([k])=>k!=='layout'),
    ...state.layout.map((t,i)=>['Pad '+number(i),parts[t]?.name||'Empty']),
    ...['it','loss','cooling','other','draw','heat','supply','reject','ups','margin','annual','pue'].map(k=>
      [k+(k==='annual'?' USD':k==='pue'?'':' kW'),model[k]==null?'Unavailable':model[k].toFixed(3)]),
    ['Checks',model.pass?'Pass':'Review required']];
  download('csv',rows.map(row=>row.join(',')).join('\r\n'),'text/csv');
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>16000)throw Error();
    const data=JSON.parse(await f.text()),s=validate(data.project);
    if(data.version!==1||!s)throw Error();
    restore(s);
  }catch{$('save-info').textContent='Choose a valid Circuit project file. The current layout is unchanged.';}
};
function restore(s){
  $('files').close();placement=null;lesson=null;baseline=null;
  index=Math.max(0,s.layout.findIndex(Boolean));mode='power';view('home');
  edit(v=>Object.assign(v,s));setTab('learn');paint();
}
$('reset').onclick=()=>restore(clone(defaults));
$('print').onclick=()=>{$('files').close();window.print();};
$('share').onclick=async()=>{
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('layout',encode(state));
  if(current())url.searchParams.set('focus',current());
  if(siteId)url.searchParams.set('site',siteId);
  try{await navigator.clipboard.writeText(url.href);say('Layout link copied.');}
  catch{$('project').click();$('copy').hidden=false;$('url').value=url.href;$('url').select();}
};
async function site(){
  const id=params.get('site');
  if(!id)return;
  try{
    const res=await fetch('/dc/points.json');if(!res.ok)throw Error();
    const {cols,rows}=await res.json(),row=rows.find(r=>r[cols.indexOf('id')]===id);
    if(!row)throw Error();
    siteId=id;
    $('atlas').href='/manufacturing.html?site='+encodeURIComponent(id);
    $('handoff').textContent='Study location · '+row[cols.indexOf('name')]+' · This hypothetical design is independent of the actual facility.';
  }catch{$('handoff').textContent='Location unavailable. Using an independent study.';}
  $('handoff').hidden=false;
}
function fallback(){
  scene?.dispose();scene=null;highZoom=false;
  $('yard').classList.remove('ct-rendered');
  $('yard').classList.add('ct-plan');
  labelButtons.forEach(b=>b.hidden=false);
  drawSelection();
}
paint();setTab('learn');updateMotion();site();
if(params.has('layout')&&!incoming)say('Invalid shared layout. Showing the example campus.');
import('./scene.js').then(module=>{
  const c=$('scene');
  if(!window.WebGL2RenderingContext||!c.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})){
    fallback();return;
  }
  scene=module.mount(c,labelButtons,{pick:choose,fallback});
  $('yard').classList.add('ct-rendered');drawSelection();
}).catch(err=>{console.warn('3D view unavailable. Using the editable plan.',err);fallback();});
