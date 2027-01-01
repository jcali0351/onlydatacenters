import {parts,preset,layouts,totals,free,rows,clamp,controls,clean,nextSlot,span,watts,inventory,encode,decode} from './model.js?v=2';
import {icon,picture} from './icons.js';
import {normalize,solve,designer} from './power.js';
import {run,lab,heatAt,faults} from './thermal.js?v=2';

const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const main=$('#rs'), canvas=$('#rs-canvas'), stage=$('#rs-stage'), dialog=$('#rs-dialog');
const key='odc.rack-studio.v1', undo=[],redo=[];
const money=n=>Number(n.toFixed(2)).toLocaleString('en-US',{maximumFractionDigits:2});
const attr=(label,k)=>`aria-label="${label}" title="${label}" data-act="${k}"`;
const make=(key='training')=>({...preset(key),power:normalize(),fault:'pump'});
function parse(o){
  return {...clean(o),power:normalize(o.power),fault:['normal','pump','utility','fan','transfer'].includes(o.fault)?o.fault:'pump'};
}
const hash=new URLSearchParams(location.hash.slice(1)).get('rack');
let project=make(),shared=false,error,store=true;
try{
 const saved=localStorage.getItem(key);
 if(saved)project=parse(JSON.parse(saved));
}catch{store=false}
if(hash){
 try{project=parse(decode(hash));shared=true}catch{error='Could not open this link. Your own rack is unchanged.'}
}
let selected,view='angle',mode='real',tab='build',scene,sceneFailed=false,preview=null,previewList=null,pending=null;
let releasePane,releaseDialog,delay,slide,slideExtra=null,unitId=100,sessionTime=null,drag=null,dotBridge=null;
const bridgeListeners=new Set(),rotations={};
let hallVisuals={links:[],racks:[],activeRackId:'r1',heightsByKey:{}};
let txHooks=null;
const cloneProject=p=>({...p,items:(p?.items||[]).map(i=>({...i})),power:normalize(p?.power)});
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const motion=()=>!reduced.matches&&document.documentElement.dataset.motion!=='off'&&document.documentElement.dataset.odcMotion!=='off';
const current=()=>rows(project).find(x=>x.id===selected);
const choose=()=>selected=(project.items.find(x=>x.type==='gpu')||project.items[0])?.id||null;
choose();
for(const el of all('#rs [data-icon]'))el.innerHTML=icon(el.dataset.icon);
function notify(msg){
 const el=$('#rs-tip');el.textContent=msg;el.hidden=false;
 clearTimeout(delay);delay=setTimeout(()=>el.hidden=true,3800);
}
function save(){
 let label=shared?'Shared copy · Save in Project':store?'Saved on this device':'Session only · Export to keep';
 if(!shared&&store){
   try{localStorage.setItem(key,JSON.stringify({...project,v:1}))}
   catch{store=false;label='Session only · Export to keep'}
 }
 $('#rs-save').textContent=label;
}
function captureTx(old=project,extraOverride){
 return {
   project:cloneProject(old),
   selected,
   rotations:{...rotations},
   extra:extraOverride!==undefined?extraOverride:(txHooks?.capture?txHooks.capture():null)
 };
}
function restoreTx(entry,action){
 project=cloneProject(entry.project);
 selected=entry.selected;
 for(const k of Object.keys(rotations))delete rotations[k];
 if(entry.rotations)Object.assign(rotations,entry.rotations);
 pending=null;
 previewList=null;
 if(!current())choose();
 if(txHooks?.restore)txHooks.restore(entry.extra,{action,project});
 render();save();
}
function track(old=project,extraOverride){
 undo.push(captureTx(old,extraOverride));
 if(undo.length>80)undo.shift();
 redo.length=0;
}
function historyButtons(){
 $('[data-act="undo"]').disabled=!undo.length;
 $('[data-act="redo"]').disabled=!redo.length;
}
function change(delta,id=selected){
 track();project=cloneProject({...project,...delta});selected=id;pending=null;
 txHooks?.onLocalMutation?.(project,{resetHall:false});
 render();save();
}
function step(a,b,action='undo'){
 if(!a.length)return false;
 b.push(captureTx(project));
 restoreTx(a.pop(),action);
 return true;
}
function loadProject(p){
 sessionTime=null;
 track();project=cloneProject(p);choose();pending=null;view=sceneFailed?'plan':'angle';mode='real';
 txHooks?.onLocalMutation?.(project,{resetHall:true});
 close();show('build');save();
}
function select(id,u){
 if(pending){
  if(Number.isInteger(u))place(pending.type,u,pending.id);
  return;
 }
 selected=id;draw();inspectItem();
}
function place(type,u,id=null){
 if(!free(project,type,u,id)){
   notify('Needs '+parts[type].h+' consecutive free units. Try another slot.');return false;
 }
 const next=id||'n'+(++unitId);
 const items=project.items.filter(i=>i.id!==next).concat({id:next,type,u});
 change({items},next);notify(parts[type].name+' · '+span({...parts[type],u}));
 return true;
}
function fit(type){
 const u=nextSlot(project,type);
 if(!u){if(innerWidth<961)stage.scrollIntoView({block:'center'});return notify('No open '+parts[type].h+'U block. Free up space or check rack height.')}
 place(type,u);
 if(innerWidth<961)stage.scrollIntoView({block:'center'});
}
function target(type,id=null){
 pending={type,id};setView('plan');draw();
 notify('Choose the bottom slot for '+parts[type].name+'. Escape cancels.');
 if(innerWidth<961)stage.scrollIntoView({block:'center'});
}
function library(){
 const q=$('#rs-query').value.toLowerCase().trim();
 const list=Object.values(parts).filter(i=>(i.type+' '+i.name+' '+i.group).toLowerCase().includes(q));
 $('#rs-count').textContent=String(list.length).padStart(2,'0');
 $('#rs-parts').innerHTML=list.map(i=>`<div class="rs-part" draggable="true" data-type="${i.type}">
 <button class="rs-pick" data-pick="${i.type}" title="Choose a position for ${i.name}"><span class="rs-pic">${picture(i.type)}</span>
 <span><strong>${i.name}</strong><small>${i.h}U <i>·</i> ${i.kw?money(i.kw)+' kW':'Passive'}</small></span></button>
 <button class="rs-add" data-fit="${i.type}" aria-label="Add ${i.name} to first open position" title="Fit automatically">${icon('plus')}</button></div>`).join('')||'<p>No equipment found.</p>';
}
let lastRail;
function renderRail(){
 const signature=[project.items,project.units,pending,selected];
 if(lastRail&&signature.every((value,n)=>value===lastRail[n]))return;
 lastRail=signature;
 const units=project.units,items=rows(project);
 let slots='',ticks='';
 for(let u=units;u>0;u--){
   const item=items.find(i=>i.u<=u&&i.u+i.h>u);
   const top=(units-u)*100/units;
   const valid=pending&&free(project,pending.type,u,pending.id);
   const label='U'+u+' · '+(item?.name||'Available')+(valid?' · fits':'');
   slots+=`<button data-u="${u}" class="${item?'used ':''}${item&&item.id===selected?'active ':''}${valid?'valid':''}" aria-label="${label}" title="${label}"></button>`;
   if(u===units||u===1||(u%5===0&&units-u>=3)) ticks+=`<span style="top:${top+50/units}%">${String(u).padStart(2,'0')}</span>`;
 }
 $('#rs-rail').innerHTML=slots;$('#rs-ruler').innerHTML=ticks;
}
function plan(heat){
 const list=rows(project);
 let html='';
 for(let u=project.units;u>=1;u--){
  const item=list.find(i=>u>=i.u&&u<i.u+i.h);
  const valid=pending&&free(project,pending.type,u,pending.id);
  if(item&&!pending&&u!==item.u+item.h-1)continue;
  const h=item&&!pending?item.h:1;
  const value=heat[item?.id];
  const tint=value>40?'#802912':value>=32?'#7f5318':value>=25?'#0d5957':value>=0?'#113d73':'';
  const fill=tint?'background:'+tint+';':'';
  html+=`<button data-u="${u-h+1}" style="${fill}height:${100*h/project.units}%" class="${valid?'valid ':''}${item?'filled ':''}${item&&item.id===selected?'active':''}" title="U${u} · ${item?.name||'Available'}">
  <small>${u}</small>${item&&!pending?picture(item.type,true):''}<span>${pending?(valid?'Fit here':item?.name||''):item?.name||'Open'}</span></button>`;
 }
 $('#rs-plan').innerHTML=html;
}
function draw(){
 const isPlan=view==='plan';
 canvas.hidden=isPlan;$('#rs-plan').hidden=!isPlan;
 const sample=sampleAt();
 if(isPlan)plan(sample.heat);
 if(scene)scene.update({units:project.units,items:rows(project),selected,view:isPlan?'front':view,mode,heat:sample.heat,motion:motion()&&!isPlan&&tab==='build',preview,previewList,rotations,hallLinks:hallVisuals.links,hallRacks:hallVisuals.racks,activeRackId:hallVisuals.activeRackId,hallHeights:hallVisuals.heightsByKey});
 renderRail();
 $('#rs-meta').textContent=mode==='heat'&&!pending?'Heat · '+(sessionTime??0)+' s':pending?'Choose U · '+parts[pending.type].h+'U':isPlan?'Front elevation':mode==='heat'?(sessionTime===null?'Heat · Normal':'Heat · '+sessionTime+' s'):mode==='power'?'Feed diagram':project.units+'U  /  19″';
 for(const el of all('#rs [data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===view));
 for(const el of all('#rs [data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===mode));
 for(const el of all('#rs-viewport button:not([data-act=full])'))el.disabled=isPlan;
}
function setView(v){
 if(v!=='plan'&&sceneFailed)return notify('3D needs WebGL. Edit this rack in 2D on this device.');
 if(v!=='plan')pending=null;
 view=v;draw();
}
function inspectItem(){
 const i=current(),el=$('#rs-selection');
 if(!i){el.innerHTML=`<div class="rs-guide">${icon('rack')}<h3>${project.items.length?'Select a device':'Start your rack'}</h3>
 <p>${project.items.length?'Select equipment in the rack or its numbered rail to inspect it.':'Choose equipment on the left and place it at a free position. The lowest rack position is U1.'}</p>
 <button data-act="settings">Rack settings</button></div>`;return}
 el.innerHTML=`<div class="rs-device"><span class="rs-pic">${picture(i.type)}</span><div><small>${i.group} · ${i.h}U</small><h3>${i.name}</h3></div></div>
 <div class="rs-attrs"><div>Peak draw<strong>${money(i.kw)} kW</strong></div><div>Mass<strong>${money(i.kg)} kg</strong></div></div>
 <div class="rs-position"><button data-act="move" title="Select a new position">${icon('move')} ${span(i)}</button>
 <button ${attr('Move up one unit','up')} ${free(project,i.type,i.u+1,i.id)?'':'disabled'}>${icon('up')}</button>
 <button ${attr('Move down one unit','down')} ${free(project,i.type,i.u-1,i.id)?'':'disabled'}>${icon('down')}</button>
 <button ${attr('Duplicate','copy')}>${icon('copy')}</button><button ${attr('Remove','delete')}>${icon('trash')}</button></div>
 <button data-act="xray" class="rs-xray">${icon('layers')} Exploded view</button>`;
}
let seriesKey,series,playback;
function stopClock(){
 clearInterval(playback);playback=null;
 $('#rs-play').textContent=sessionTime===600?'Replay':'Run';
}
function toggleClock(){
 if(playback)return stopClock();
 if(sessionTime===600||sessionTime===null)sessionTime=0;
 const start=performance.now()-sessionTime*1000/30;
 $('#rs-play').textContent='Pause';
 playback=setInterval(()=>{
   sessionTime=Math.min(600,Math.round((performance.now()-start)*.03));
   if(sessionTime===600||tab!=='build'||mode!=='heat'||document.hidden)stopClock();
   draw();
 },100);
}
$('#rs-seconds').oninput=e=>{sessionTime=Number(e.target.value);stopClock();draw()};
function sampleAt(){
 const enabled=mode==='heat'&&tab==='build'&&!pending;
 $('#rs-playback').hidden=!enabled;
 stage.classList.toggle('rs-hot',enabled);
 if(!enabled){stopClock();return {heat:{}}}
 const key=JSON.stringify(project);
 if(key!==seriesKey){series=run(project,project.fault).series;seriesKey=key}
 const at=sessionTime??0,sample=series[at];
 $('#rs-seconds').value=at;
 $('#rs-event').textContent=faults[project.fault];
 const heat=heatAt(project,sample);
 const reading=heat[selected];
 $('#rs-temp').textContent=sample.temp.toFixed(1)+' °C';
 $('#rs-shelf-temp').textContent=Number.isFinite(reading)?span(current())+' · '+reading.toFixed(1)+' °C shelf estimate':'Select equipment for a reading';
 $('#rs-time').textContent=Math.floor(at/60)+':'+String(at%60).padStart(2,'0');
 if(!playback)$('#rs-play').textContent=at===600?'Replay':'Run';
 return {heat};
}
function capacity(){
 const t=totals(project),p=solve(project.power,t.load);
 const meter=(title,n,max,unit,c)=>`<div class="rs-meter"><div>${title}<span><b>${money(n)}</b> / ${money(max)} ${unit}</span></div>
 <div><i style="width:${Math.min(100,max?100*n/max:n?100:0)}%;background:${n>max?'#ff9073':c}"></i></div></div>`;
 $('#rs-cap').innerHTML=meter('Space',t.used,project.units,'U','#77b7ff')+meter('Power',t.load,project.limit,'kW','#5bddff')+meter('Cooling',t.load,t.capacity,'kW','#55dfbc');
 $('#rs-size').textContent=project.units+'U';
 $('#rs-load').value=project.load;$('#rs-pct').textContent=project.load+'%';
 const warning=t.load>project.limit?'Over the rack power budget':p.servedKW+.001<t.load?'Feed cannot serve this load':t.load>t.capacity?'Cooling is undersized':t.max>project.limit?'Peak draw exceeds budget':p.status==='warn'?'Check power resilience':'';
 $('#rs-check').innerHTML=`<button data-act="guide" class="${warning?'rs-warn':''}">${icon(warning?'warn':'tick')}${warning||'Within modeled limits'}</button>`;
}
function emitBridge(){
 const snapshot={project,selected,view,mode,tab,canUndo:undo.length>0,canRedo:redo.length>0,undoDepth:undo.length,redoDepth:redo.length,rotations:{...rotations},metrics:scene?.getMetrics?.()||null};
 bridgeListeners.forEach(fn=>{try{fn(snapshot)}catch{}});
}
function render(){
 $('#rs-name').textContent=project.name;
 $('#rs-name').insertAdjacentHTML('beforeend',icon('down'));
 historyButtons();capacity();inspectItem();draw();pane();emitBridge();
}
function pane(){
 releasePane?.();releasePane=null;
 if(tab==='power')releasePane=designer($('#rs-power'),{power:project.power,loadKW:totals(project).load,motion:motion(),onChange(power){
   track();project=cloneProject({...project,power:normalize(power)});txHooks?.onLocalMutation?.(project,{resetHall:false});save();historyButtons();capacity();emitBridge();
 }});
 if(tab==='thermal')releasePane=lab($('#rs-thermal'),project,{motion:motion(),onChange(delta){
   track();project=cloneProject({...project,...delta});txHooks?.onLocalMutation?.(project,{resetHall:false});save();historyButtons();capacity();emitBridge();
 },onBuild(sample){pending=null;if(view==='plan'&&scene&&!sceneFailed)view='angle';sessionTime=sample.s;mode='heat';show('build');stage.scrollIntoView({block:'center'});notify('Thermal test · '+sample.s+' s · '+sample.temp.toFixed(1)+' °C')}});
}
function show(name){
 stopClock();
 tab=name;$('.rs-jumps').hidden=name!=='build';
 for(const el of all('#rs [data-tab]')){
   const yes=el.dataset.tab===tab;
   el.setAttribute('aria-pressed',yes);$('#rs-'+el.dataset.tab).hidden=!yes;
 }
 render();
}

function close(){dialog.close()}
function openBox(title,body,wide=false){
 $('#rs-dialog-title').textContent=title;dialog.setAttribute('aria-labelledby','rs-dialog-title');
 dialog.classList.toggle('rs-wide',wide);
 $('#rs-body').innerHTML=body;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
dialog.addEventListener('close',()=>{releaseDialog?.();releaseDialog=null;$('#rs-body').replaceChildren()});
function download(filename,data,type){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function settings(){
 openBox('Rack settings',`<form id="rs-config">
 <label>Project name<input required maxlength="48" name="name"></label>
 <label>Rack height<select name="units"><option value="42">42U</option><option value="48">48U</option></select></label>
 <label>Power budget (kW)<input name="limit" type="number" min="1" max="160" value="${project.limit}" required></label>
 <p>The power budget is a planning target. Configure the actual modeled supply in Power.</p><output></output>
 <button class="rs-primary">Apply settings</button></form>`);
 const form=$('#rs-config');form.elements.name.value=project.name;form.elements.units.value=project.units;
 form.onsubmit=e=>{
   e.preventDefault();const units=Number(form.elements.units.value);
   if(rows(project).some(i=>i.u+i.h>units+1)){form.querySelector('output').textContent='Move equipment above U'+units+' before shrinking the rack.';return}
   change({units,name:form.elements.name.value.trim()||'My rack',limit:Number(form.elements.limit.value)});close();
 };
}
function projects(){
 openBox('Project',`<p>${shared?'You are editing a shared copy. Save it to replace the rack on this device.':'Templates replace the current layout. Undo restores the previous one.'}</p>
 <div class="rs-menu">${shared?'<button data-act="keep">Save this copy on device</button>':''}<button data-act="settings">Name, height &amp; budget</button>
 <button data-act="json">Download project JSON</button><button data-act="file">Open project file</button>
 <button data-act="csv">Export equipment CSV</button></div><h3>Start from a template</h3>
 <div class="rs-menu">${Object.entries(layouts).map(([key,[name]])=>`<button data-preset="${key}">${name}</button>`).join('')}</div>
 <p id="rs-error" role="alert"></p>`);
}
function share(){
 openBox('Share your design',`<p>The link contains this rack layout, load, power connections and cooling scenario. Anyone with the link can open an independent copy. Leave private details out of the project name.</p>
 <label>Project link<input id="rs-link" readonly></label><div class="rs-menu"><button class="rs-primary" data-act="clip">Copy link</button>
 <button data-act="brief">Copy forum summary</button><a href="/forum/grid-silicon" target="_blank" rel="noopener">Grid &amp; silicon forum ↗</a>
 <button data-act="json">Download JSON</button></div><div class="rs-menu"><a id="rs-discuss" class="rs-primary" target="_blank" rel="noopener">Discuss this rack ↗</a></div><output id="rs-result" aria-live="polite"></output>
 <p>Discuss opens a private preview in Grid &amp; silicon. Add the study to your draft and review it before submitting. No post is made automatically.</p>`);
 $('#rs-link').value=location.origin+location.pathname+'#rack='+encode(project)+'&tab='+tab;
 $('#rs-discuss').href='/forum/grid-silicon#study='+encode({...project,name:'Shared rack'})+'&tab='+tab;
}
async function copy(brief){
 const link=$('#rs-link'),t=totals(project),url=location.origin+location.pathname+'#rack='+encode(project)+'&tab='+tab;
 const text=brief?`${project.name} · ${t.used}/${project.units}U · ${money(t.load)} kW at ${project.load}% compute load. Cooling capacity ${t.capacity} kW. Open my rack: ${url}`:url;
 try{await navigator.clipboard.writeText(text);$('#rs-result').textContent=brief?'Summary and link copied.':'Link copied.'}
 catch{link.value=text;link.select();$('#rs-result').textContent='Copy the selected text with your device controls.'}
}
function notes(){
 openBox('Model & sources',`<h3>Reference envelopes</h3><p>The 8U accelerator uses the maximum 10.2 kW and 130.45 kg values from the
 <a href="https://docs.nvidia.com/dgx/dgxh100-user-guide/dgxh100-user-guide.pdf#page=11" target="_blank" rel="noopener">NVIDIA DGX H100/H200 User Guide</a>. It is a generic teaching model. Its rendering, internals and optional cooling connections do not represent a certified vendor configuration.</p>
 <p>Other shelves are illustrative profiles with assumed heights, weights and power. The inventory excludes cabinet mass and cabling. A placement check only tests vertical space. Confirm depth, mounting, current, cooling interfaces and floor ratings with the manufacturer and qualified engineers.</p>
 <h3>How the numbers work</h3><p>Rack load is compute and storage peak power multiplied by the load setting, plus fixed network and auxiliary power. This simplified fraction is electrical demand, not processor utilization. UPS and distribution shelves represent local losses. Power models the upstream supply independently.</p>
 <p>We assume all consumed power becomes heat. Cooling combines available air capacity and each CDU’s modeled loop with a compatible load and external heat sink. Heat colors show illustrative temperature proxies. Thermal explains the transient model and its limits.</p>
 <a href="/tech/hardware">Explore the hardware catalog ↗</a>`);
}
function guide(){
 const t=totals(project),s=solve(project.power,t.load),limit=Math.min(project.limit,s.capacityKW,t.capacity);
 const issue=limit<t.load?'The rack is above its modeled limit. '+(limit===project.limit?'Raise the budget only if your supply can support it, or remove load.':limit===s.capacityKW?'Trace the energized feeds in Power.':'Restore airflow or add a compatible coolant circuit.'):
   t.max>limit?'Your operating point fits, but the rack would exceed capacity at full load.':'Test what happens if a pump or utility feed fails.';
 openBox('Ask Dot · Rack review',`<p>Local calculations for this design</p><h3>${money(t.load)} kW requested · ${money(s.servedKW)} kW served</h3>
 <p>${money(t.compute)} kW goes to compute. The remaining ${money(t.load-t.compute)} kW covers storage, network and support equipment. Total equipment mass is ${money(t.kg)} kg.</p>
 <p>${issue}</p>${current()?'<h3>'+current().name+'</h3><p>'+current().description+'</p>':''}<div class="rs-menu"><button data-act="review-power">Trace power</button><button data-act="review-thermal">Test a failure</button></div>
 <h3>Scale this rack with Dot</h3><label>Identical racks<input type="number" min="1" max="100000" step="1" value="48" id="rs-scale"></label>
 <p id="rs-projection"></p><button class="rs-primary" data-act="dot" ${t.load?'':'disabled'}>Open question in Ask Dot</button>
 <p id="rs-dot-note">You can review the power calculation before sending it.</p>`);
 const q=$('#rs-scale');q.oninput=()=>{$('#rs-projection').textContent=q.checkValidity()&&q.value?`${q.value} × ${money(t.load)} kW ≈ ${(Number(q.value)*t.load/1000).toFixed(3)} MW before facility overhead.`:'Choose a whole number from 1 to 100,000.'};q.oninput();
}
function askDot(){
 const n=$('#rs-scale'),root=$('odc-dot')?.shadowRoot,question=`${n.value} x ${+totals(project).load.toFixed(3)} kW`;
 if(!n.value||!n.reportValidity())return;
 if(!root?.querySelector('#launch')||!root.querySelector('#chat')||!root.querySelector('#prompt')){
   $('#rs-dot-note').textContent='Dot is unavailable. Try this question when it reconnects: '+question;return;
 }
 root.querySelector('#launch').click();root.querySelector('#chat').click();
 const field=root.querySelector('#prompt');
 if(!field.value){field.value=question;field.dispatchEvent(new Event('input',{bubbles:true}))}
 field.focus();
}
async function xray(){
 const item=current();if(!item)return;
 openBox(item.name+' · Exploded view','<p>Preparing assembly…</p>',true);
 try{
  const {inspect}=await import('./xray.js');
  if(dialog.open)releaseDialog=inspect($('#rs-body'),item,{motion:motion()});
 }catch{$('#rs-body').textContent=item.description}
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen();
 else if(stage.requestFullscreen)stage.requestFullscreen().catch(()=>stage.classList.toggle('rs-expanded'));
 else stage.classList.toggle('rs-expanded');
}
function act(k){
 const i=current();
 switch(k){
  case 'add-list':$('#rs-library').scrollIntoView({block:'start'});break;
  case 'item-info':$('#rs-inspector').scrollIntoView({block:'start'});break;
  case 'case':settings();break;
  case 'play':toggleClock();break;
  case 'undo':step(undo,redo,'undo');break;
  case 'redo':step(redo,undo,'redo');break;
  case 'move':if(i)target(i.type,i.id);break;
  case 'down':case 'up':if(i)place(i.type,i.u+(k==='up'?1:-1),i.id);break;
  case 'copy':if(i)fit(i.type);break;
  case 'delete':if(i)change({items:project.items.filter(x=>x.id!==i.id)},null);break;
  case 'full':fullscreen();break;
  case 'in':scene?.zoom(1.17);break;
  case 'out':scene?.zoom(1/1.17);break;
  case 'reset':scene?.reset();setView('angle');break;
  case 'xray':xray();break;
  case 'close':close();break;
  case 'project':projects();break;
  case 'settings':settings();break;
  case 'share':share();break;
  case 'clip':case 'brief':copy(k==='brief');break;
  case 'json':download('rack.json',JSON.stringify({...project,v:1},null,2),'application/json');break;
  case 'csv':download('rack-inventory.csv',inventory(project),'text/csv');break;
  case 'file':$('#rs-file').click();break;
  case 'keep':shared=false;history.replaceState(null,'',location.pathname);save();close();break;
  case 'notes':notes();break;
  case 'architect':dotBridge?.toggle();break;
  case 'guide':guide();break;
  case 'dot':askDot();break;
  case 'review-power':case 'review-thermal':close();show(k.slice(7));break;
 }
}
main.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 const b=button.dataset;
 if(!button.closest('#rs-power,#rs-thermal,.xr-root,#rs-dot')&&b.act)act(b.act);
 else if(b.tab)show(b.tab);
 else if(b.view)setView(b.view);
 else if(b.mode){pending=null;sessionTime=null;mode=b.mode;if(view==='plan'&&scene&&!sceneFailed)view='angle';draw()}
 else if(b.preset)loadProject(make(b.preset));
 else if(b.fit)fit(b.fit);
 else if(b.pick)target(b.pick);
 else if(b.u){
   const u=Number(b.u),item=rows(project).find(t=>t.u<=u&&t.u+t.h>u);
   if(!pending&&!item){notify('U'+u+' is open. Choose equipment to place it.');return}
   select(item?.id,u);
 }
});
$('#rs-file').onchange=async e=>{
 try{
   const file=e.target.files[0];if(!file)return;
   if(file.size>24000)throw Error();
   loadProject(parse(JSON.parse(await file.text())));
 }catch{$('#rs-error').textContent='This file is not a valid rack project. Your layout is unchanged.'}
 finally{e.target.value=''}
};
$('#rs-query').oninput=library;
$('#rs-load').oninput=e=>{
 if(!slide){slide=cloneProject(project);slideExtra=txHooks?.capture?txHooks.capture():null}
 project=cloneProject({...project,load:Number(e.target.value)});capacity();draw();
};
$('#rs-load').onchange=()=>{if(slide){track(slide,slideExtra);slide=null;slideExtra=null;txHooks?.onLocalMutation?.(project,{resetHall:false});historyButtons();save();emitBridge()}};
$('#rs-parts').ondragstart=e=>{
 drag=e.target.closest('[data-type]')?.dataset.type;
 if(!drag)return;
 pending=null;e.dataTransfer.setData('text/plain',drag);e.dataTransfer.effectAllowed='copy';
};
function slot(e){
 const b=e.target.closest('[data-u]');
 if(b)return Number(b.dataset.u);
 return view==='plan'?null:scene?.slotAt(e.clientX,e.clientY);
}
stage.ondragover=e=>{
 if(!drag)return;
 e.preventDefault();const u=slot(e),valid=free(project,drag,u);
 e.dataTransfer.dropEffect=valid?'copy':'none';
 if(preview?.u===u)return;
 preview=u?{u,h:parts[drag].h,valid}:null;
 if(view!=='plan')draw();
 if(u)notify('U'+u+' · '+(valid?'Drop to install':'No room here'));
};
stage.ondrop=e=>{
 if(!drag)return;
 e.preventDefault();const u=slot(e);preview=null;
 if(u)place(drag,u);else notify('Drop on the rack or a numbered position.');
};
canvas.addEventListener('webglcontextlost',()=>{
 sceneFailed=true;view='plan';draw();notify('Graphics paused. Your layout is available in 2D.');
});
canvas.addEventListener('webglcontextrestored',()=>{sceneFailed=false;setView('angle')});
main.ondragend=()=>{preview=null;drag=null;draw()};
document.addEventListener('keydown',e=>{
 if(dialog.open||$('odc-dot')?.shadowRoot?.querySelector('dialog[open]')||e.target.matches('input,textarea,select'))return;
 if(e.key==='Escape'){pending=null;stage.classList.remove('rs-expanded');draw()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();act(e.shiftKey?'redo':'undo')}
});
function dockDot(){
 // Leave the floating overlay out of the drawing and the electrical controls.
 const host=document.querySelector('odc-dot');
 if(!host)return false;
 $('.rs-bottom>div:last-child').append(host);
 return true;
}
function createBridgeApi(){
 const applyViewportOps=(ops=[])=>{
   for(const op of ops){
     if(op.op==='select'){
       selected=op.id;
       inspectItem();
     }else if(op.op==='rotate_rack'){
       scene?.rotateRack?.(op.degrees);
     }else if(op.op==='rotate_object'&&op.id){
       rotations[op.id]=op.degrees;
       scene?.setRotations?.(rotations);
     }else if(op.op==='set_view_mode'){
       if(op.mode){mode=op.mode;sessionTime=null}
       if(op.view)setView(op.view);
     }else if(op.op==='focus'){
       if(tab!=='build')show('build');
       const item=op.id?rows(project).find(x=>x.id===op.id):null;
       if(item){selected=item.id;inspectItem()}
       scene?.focusObject?.(item,{view:op.view,zoom:op.zoom});
     }
   }
   draw();emitBridge();
 };
 return {
   getSnapshot:()=>({project,selected,view,mode,tab,canUndo:undo.length>0,canRedo:redo.length>0,undoDepth:undo.length,redoDepth:redo.length,rotations:{...rotations},metrics:scene?.getMetrics?.()||null}),
   subscribe(fn){bridgeListeners.add(fn);return ()=>bridgeListeners.delete(fn)},
   setTransactionHooks(hooks){txHooks=hooks||null},
   setPreviewList(list){previewList=list&&list.length?list:null;if(tab!=='build'&&previewList)show('build');draw()},
   setHallVisuals({links=[],racks=[],activeRackId='r1',heightsByKey={}}={},{silent=false}={}){
     hallVisuals={links:Array.isArray(links)?links:[],racks:Array.isArray(racks)?racks:[],activeRackId:activeRackId||'r1',heightsByKey:{...(heightsByKey||{})}};
     if(!silent){draw();emitBridge()}
   },
   // Switch the active hall rack view WITHOUT pushing onto undo/redo history.
   switchActiveRack(nextProject,{hallVisuals:nextVisuals=null}={}){
     previewList=null;
     pending=null;
     if(nextVisuals){
       hallVisuals={links:Array.isArray(nextVisuals.links)?nextVisuals.links:[],racks:Array.isArray(nextVisuals.racks)?nextVisuals.racks:[],activeRackId:nextVisuals.activeRackId||'r1',heightsByKey:{...(nextVisuals.heightsByKey||{})}};
     }
     project=cloneProject(nextProject);
     if(!current())choose();
     if(tab!=='build')show('build');else{render();save()}
     return this.getSnapshot();
   },
   commitDraft(nextProject,{animatedIds=[],rotations:nextRotations=null,viewportOps=[],afterTrack=null}={}){
     previewList=null;
     track();
     if(nextRotations){
       for(const k of Object.keys(rotations))delete rotations[k];
       Object.assign(rotations,nextRotations);
     }
     if(typeof afterTrack==='function')afterTrack();
     project=cloneProject(nextProject);
     pending=null;
     if(!current())choose();
     if(tab!=='build')show('build');else{render();save()}
     if(animatedIds.length&&scene?.animatePlacements)scene.animatePlacements(animatedIds);
     if(viewportOps.length)applyViewportOps(viewportOps);
     return this.getSnapshot();
   },
   applyViewportOps,
   undo(){return step(undo,redo,'undo')},
   redo(){return step(redo,undo,'redo')},
   notify,
   isReducedMotion:()=>!motion()
 };
}
function start(){
 if(!dockDot()){
   const observer=new MutationObserver(()=>{if(dockDot())observer.disconnect()});
   observer.observe(document.documentElement,{childList:true});
 }
 library();historyButtons();
 if(!shared)save();else $('#rs-save').textContent='Shared copy · Save in Project';
 const name=new URLSearchParams(location.hash.slice(1)).get('tab');
 show(['thermal','power'].includes(name)?name:'build');
 if(error)notify(error);
 const bridgeApi=createBridgeApi();
 window.odcRackStudio=bridgeApi;
 import('./scene.js').then(({mount})=>{
   scene=mount(canvas,{onSelect:select,onView(v){view=v;for(const b of all('#rs [data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));emitBridge()}});
   draw();emitBridge();
 }).catch(()=>{sceneFailed=true;view='plan';draw();notify('3D unavailable. Rack editing is ready in 2D.')});
 const dotMount=$('#rs-dot');
 if(dotMount){
   import('./dot-bridge.js?v=1').then(({mountDotArchitect})=>{
     dotBridge=mountDotArchitect({container:dotMount,studio:bridgeApi,buildSection:$('#rs-build'),toggleButtons:all('[data-act="architect"]')});
     window.odcDotArchitect=dotBridge;
   }).catch(()=>{});
 }
}
new MutationObserver(()=>{draw();pane()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion','data-odc-motion']});
window.addEventListener('hashchange',()=>{
 const params=new URLSearchParams(location.hash.slice(1)),code=params.get('rack');
 if(!code&&!shared)return;
 try{
   const incoming=code?parse(decode(code)):parse(JSON.parse(localStorage.getItem(key)));
   shared=Boolean(code);loadProject(incoming);
   if(['power','thermal'].includes(params.get('tab')))show(params.get('tab'));
 }catch{notify('Could not open that project. Your layout is unchanged.')}
});
reduced.addEventListener('change',()=>{draw();pane()});
start();
