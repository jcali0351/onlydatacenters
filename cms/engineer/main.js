(() => {
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const M=HallModel,storageKey='odc.matrix.study.v1',clone=o=>JSON.parse(JSON.stringify(o));
const icons={
  cube:'M12 2 22 7.5v10L12 23 2 17.5v-10z M2 7.5 12 13l10-5.5M12 13v10',
  plan:'M3 3h18v18H3z M3 11h5m4 0h9m-11 0v4m0 4v2m5-18v8',
  power:'M13 2 4 14h7l-1 8 10-13h-8z',
  book:'M12 5 Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15',
  stack:'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  compare:'M9 4H4v16h5zM20 4h-5v16h5z',
  folder:'M3 18V5h6l2 3h9v3M3 19h16l3-8H6z',
  play:'M6 4 20 12 6 20z',save:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',down:'M5 9l7 7 7-7',
  arrow:'M4 12h16m-6-6 6 6-6 6',edit:'m4 16 13-13 4 4L8 20 3 21z M14 6l4 4',
  close:'M5 5l14 14M19 5 5 19',external:'M5 19 19 5M6 5h13v13',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6 M9 12h6m-3-3v6',
  expand:'M4 10V4h6M4 4l6 6M14 20h6v-6M20 20l-6-6M4 15v5h5M15 4h5v5',
  undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',
  formula:'M19 7V4H5l8 8-8 8h14v-3',
  rack:'M3 4h18v6H3zM3 14h18v6H3zM6 7h2M6 17h2M12 10v4',
  pulse:'M2 12h5l3-8 4 16 3-8h5',chart:'M4 4v16h17M8 15v-4m5 4V5m5 10V8',
  check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l4 4 6-7',
  warn:'M12 2 1 21h22zM12 9v5m0 3v.2',report:'M5 2h10l4 4v16H5zM9 10h6m-6 4h6m-6 4h4'
};
const glyph=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const ico=k=>`<i>${glyph(k)}</i>`;
all('[data-icon]').forEach(n=>n.innerHTML=glyph(n.dataset.icon));
const num=(n,d=2)=>n.toLocaleString('en-US',{maximumFractionDigits:d});
const qty=(n,d=2)=>num(n,d);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ratio=c=>c.limit?num(100*c.load/c.limit,1)+'%':c.load?'No capacity':'Idle';
const units=(n,u)=>`${num(n)} ${u}`;
const pairs=items=>'<div class="pairs">'+items.map(([k,x])=>`<div><span>${k}</span><b>${x}</b></div>`).join('')+'</div>';
const table=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
let s=M.fresh(),baseline=null,view='hall',tab='racks',fault='normal',selection=null,scene,undo=[],timer,stored=true,skipSave=false;
let changeKey,dirty=false;
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,4100)}
try{
 const raw=localStorage.getItem(storageKey);
 if(raw){const loaded=M.parse(raw);s=loaded.current;baseline=loaded.reference}
}catch{skipSave=true;stored=false;toast('Could not recover this study. Export a copy before closing.')}
function save(){
 try{if(!skipSave){localStorage.setItem(storageKey,M.pack(s,baseline));stored=true}}catch{stored=false}
 $('#saveState').textContent=stored?'Saved locally':'Export to save';
 $('#saveState').classList.toggle('error',!stored);
}
function remember(key){
 if(key && key===changeKey)return;
 changeKey=key;
 undo.push({s:clone(s),baseline:baseline&&clone(baseline),fault});
 if(undo.length>60)undo.shift();
}
const tabs={racks:['rows','bays','density','factor'],power:['grid','overhead','ups','upsKW'],cool:['plant','plantKW','capture','waterDT','airDT'],impact:['pue','wue','price','intensity']};
const rangeMax={density:120,grid:20000,ups:20,plant:20,wue:3,pue:2,price:.4,intensity:1200};
function template(k){
 const [name,u,min,max,step]=M.fields[k];
 return `<div class="field"><div><label for="n-${k}">${name}</label><div class="number"><input type="number" id="n-${k}" title="${min} to ${max} ${u} · step ${step}" data-number="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}" aria-label="${name} ${u}">${u?'<span>'+u+'</span>':''}</div></div>
 <input aria-label="Adjust ${name} ${u}" type="range" data-slider="${k}" min="${min}" max="${Math.max(s[k],rangeMax[k]||max)}" step="${step}" value="${s[k]}"></div>`;
}
function controls(){
 $('#fields').innerHTML=tabs[tab].map(template).join('');changeKey=null;
 all('[data-tab]').forEach(n=>n.setAttribute('aria-pressed',tab===n.dataset.tab));
}
function synchronize(){
 for(const k of tabs[tab]){
   const r=$('[data-slider="'+k+'"]'),n=$('#n-'+k);
   if(n!==document.activeElement)n.value=s[k];
   if(s[k]>+r.max)r.max=s[k];r.value=s[k];
   r.style.setProperty('--p',(s[k]-r.min)/(r.max-r.min)*100+'%');
 }
}
function change(k,v){
 if(!M.valid(k,v)||s[k]===v)return;
 remember(k);s[k]=v;
 if(k==='rows'||k==='bays'){
   const exists=new Set(M.layout(s).map(r=>r.key));
   for(const old of Object.keys(s.racks))if(!exists.has(old))delete s.racks[old];
   if(!exists.has(selection))selection=null;
 }
 dirty=true;render();
}
$('#fields').addEventListener('input',e=>{
 const n=e.target;change(n.dataset.slider||n.dataset.number,n.valueAsNumber);
});
$('#fields').addEventListener('focusout',e=>{
 const k=e.target.dataset.number;
 if(k){
   if(!M.valid(k,e.target.valueAsNumber)){const [label,u,min,max,step]=M.fields[k];toast(`${label} must be ${min}–${max} ${u} in steps of ${step}. Reverted.`)}
   e.target.value=s[k];
 }
 changeKey=null;
});
$('#fields').addEventListener('change',()=>changeKey=null);
function setTab(k){tab=k;controls();render();if(innerWidth<921)$('aside').scrollIntoView({block:'nearest'})}
all('[data-tab]').forEach(n=>n.onclick=()=>setTab(n.dataset.tab));
all('[data-out]').forEach(n=>n.onclick=()=>{fault=n.dataset.out;render()});
function changeView(k){view=k;selection=null;render()}
all('[data-view]').forEach(n=>n.onclick=()=>changeView(n.dataset.view));
all('[data-zoom]').forEach(n=>n.onclick=()=>scene?.control(n.dataset.zoom));
function expand(){
 const big=document.body.classList.toggle('big');
 $('#expand').setAttribute('aria-label',big?'Exit expanded view':'Expand drawing');
 $('#expand').title=$('#expand').getAttribute('aria-label');$('#expand').innerHTML=ico(big?'close':'expand');
 for(const el of all('header,.project,#stats,#capacity,aside,footer'))el.inert=big;
}
$('#expand').onclick=expand;
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('dialog').open)return;
 if(selection)choose(null);else if(document.body.classList.contains('big'))expand();
});
function stats(m){
 const metric=(title,x,unit,i,topic)=>`<button class="stat" data-explain="${topic}" title="See the calculation">${ico(i)}<small>${title}</small><strong>${x} <em>${unit}</em></strong></button>`;
 const fmt=(kw)=>kw<1000?[num(kw),'kW']:[num(kw/1000,4),'MW'];
 $('#stats').innerHTML=metric('Populated racks',m.installed,'/ '+m.racks.length,'rack','it')+metric('Peak IT load',...fmt(m.peak),'power','it')+metric('Peak facility load',...fmt(m.utility),'pulse','power')+metric('Annual energy',num(m.energy/1e6,3),'GWh','chart','impact');
}
function results(m){
 const outages={ups:'One UPS module offline',plant:'One cooling unit offline',normal:'Normal operation'};
 all('[data-out]').forEach(n=>n.setAttribute('aria-pressed',fault===n.dataset.out));
 $('#bars').innerHTML=m.checks.map(c=>`<button class="${c.margin<0?'over':''}" data-check="${c.key==='plant'?'cool':'power'}" title="Edit ${c.title} capacity">
 <span class="capline"><b>${c.title}</b><em>${ratio(c)}</em></span>
 <span class="captrack"><b style="width:${c.limit?Math.min(c.load/c.limit*100,100):c.load?100:0}%"></b></span>
 <small>${num(c.load)} / ${num(c.limit)} ${c.unit}</small></button>`).join('');
 const bad=m.checks.filter(c=>c.margin<0);
 let message=bad.length?bad.map(c=>c.title+' short by '+units(-c.margin,c.unit)).join(' · ')+'. Reduce IT by '+units(Math.ceil(-m.spare*100)/100,'kW')+' or add capacity.':
   !m.peak?'All positions are empty. Select a position to install a rack.':
   `${m.limiting.title} limits expansion. ${num(m.spare)} kW of IT headroom at peak.`;
 if(m.avgAbovePeak)message+=' Average facility load exceeds peak. Check PUE or mean load.';
 const warn=!m.feasible||m.avgAbovePeak;
 $('#finding').className=warn?'warn':'';
 $('#finding').innerHTML=ico(warn?'warn':'check')+`<span><b>${outages[fault]}.</b> ${message}</span>`;
}
function readout(m){
 let summary,desc;
 if(tab==='racks'){
   summary=[['Mean IT load',units(m.mean,'kW')],['Peak IT heat',units(m.peak,'kWth')],['Custom positions',Object.keys(s.racks).length]];
   desc='Select a rack to set its own peak load or leave the position empty. Row and rack counts set the floor layout.';
 }else if(tab==='cool'){
   summary=[['Water circulation',units(m.waterFlow,'L/s')],['Room airflow',units(m.airFlow,'m³/s')],['Units for N+1',m.minPlant]];
   desc='Circulating water carries heat around a loop. Annual water use is a separate input under Impact.';
 }else if(tab==='power'){
   summary=[['Peak overhead',units(m.utility-m.peak,'kW')],['UPS after one loss',units((s.ups-1)*s.upsKW,'kW')],['Modules for N+1',m.minUps]];
   desc='Only IT runs on the uninterruptible power supply (UPS). N+1 adds one spare to the minimum module count.';
 }else{
   summary=[['Electricity / yr','$'+num(m.cost,0)],['Site water / yr',units(m.litres/1000,'m³')],['Grid emissions / yr',units(m.tonnes,'t CO₂e')]];
   desc=m.avgAbovePeak?'Average facility load exceeds peak. Reduce PUE or the mean load, or check peak overhead.':'Annual projections assume all IT demand is served for 8,760 hours. Test outages do not change the annual totals.';
 }
 $('#readout').innerHTML=`<div class="box">${pairs(summary)}<p class="${tab==='impact'&&m.avgAbovePeak?'warn':''}">${desc}</p></div>`;
}
function choose(key){
 selection=key;
 const focus=document.activeElement?.dataset.rack;
 render();
 if(key&&focus)$('#rackKW').focus();else if(focus)$('[data-rack="'+focus+'"]')?.focus();
}
function inspect(m){
 const rack=m.racks.find(r=>r.key===selection),box=$('#inspect');
 box.hidden=!rack;if(!rack)return;
 const label=rack.kw?num(rack.kw*s.factor/100)+' kW mean IT · '+num(rack.kw*s.capture/100)+' kW to liquid':'Unoccupied position';
 box.innerHTML=`<div class="rackhead"><b>Rack ${rack.key}</b><button class="square" id="unpick" aria-label="Close rack editor">${ico('close')}</button></div>
 <p>${label}</p>
 <div class="field"><div><label for="rackKW">Peak IT demand</label><div class="number"><input type="number" min="1" max="200" step=".5" value="${rack.kw||s.density}" id="rackKW"><span>kW</span></div></div></div>
 <div class="tools"><button class="primary" id="rackSet">${rack.kw?'Apply':'Install'}</button><button class="line" id="rackDefault">Default</button>${rack.kw?'<button class="plain" id="rackOff">Remove</button>':''}</div>`;
 const finish=()=>{selection=null;render();if(view==='plan')$('[data-rack="'+rack.key+'"]')?.focus()};
 $('#unpick').onclick=finish;
 function set(x){remember();if(x==null)delete s.racks[rack.key];else s.racks[rack.key]=x;dirty=true;finish()}
 $('#rackSet').onclick=()=>{const input=$('#rackKW');input.required=true;if(input.reportValidity())set(input.valueAsNumber)};
 $('#rackKW').onkeydown=e=>{if(e.key==='Enter')$('#rackSet').click()};
 $('#rackDefault').onclick=()=>set(null);
 if($('#rackOff'))$('#rackOff').onclick=()=>set(0);
}
function plan(m){
 const c=$('#drawing'),left=c.scrollLeft,top=c.scrollTop;
 let html=`<div class="plan" style="grid-template-columns:repeat(${s.bays},1fr)">`;
 for(const r of m.racks){
   if(r.bay===0&&r.row>0)html+=r.row%2?'<small>COLD AISLE · 1.52 m</small>':'<small class="hot">HOT AISLE · 1.04 m</small>';
   html+=`<button data-rack="${r.key}" class="${!r.kw?'blank':s.racks[r.key]!=null?'custom':''} ${r.key===selection?'on':''}" title="${r.key} · ${r.kw} kW" aria-label="Rack ${r.key}, ${r.kw} kW">${r.key}</button>`;
 }
 c.innerHTML=html+'</div>';c.scrollLeft=left;c.scrollTop=top;
}
function power(m){
 const color=c=>c.margin<0?'#ffaf79':'#57e2ba',power=m.checks[1],grid=m.checks[0];
 const rect=(x,y,w,name,value,c='#48c0ff')=>`<g transform="translate(${x} ${y})"><rect width="${w}" height="74" rx="8" stroke="${c}" fill="#0d2036"/><text x="${w/2}" y="28" fill="#c4d9ed" font-size="14">${name}</text><text x="${w/2}" y="54" fill="${c}" font-size="16" font-weight="600">${value}</text></g>`;
 $('#drawing').innerHTML=`<svg class="diagram" viewBox="0 0 740 318" role="img" aria-label="Peak demand at utility, IT and overhead loads. UPS serves IT only." text-anchor="middle">
 <path d="M165 155h65V80h55 M230 155v79h55M495 80h66" stroke="#489dcb" fill="none" stroke-width="2.5"/>
 <path d="M285 80l-10-6v12zM561 80l-10-6v12zM285 234l-10-6v12z" fill="#48bfff"/>
 ${rect(3,118,162,'Utility service',units(m.utility,'kW'),color(grid))}
 ${rect(285,43,210,'UPS output available',units(power.limit,'kW'),color(power))}
 ${rect(561,43,174,'IT demand',units(m.peak,'kW'))}
 ${rect(285,197,210,'Non-IT & losses',units(m.utility-m.peak,'kW'))}
 <g fill="#afc9e1" font-size="13"><text x="84" y="218">${num(s.grid)} kW limit</text><text x="390" y="141">${s.ups-(fault==='ups'?1:0)} × ${s.upsKW} kW online</text>
 <text x="650" y="141">${m.installed} racks</text><text x="390" y="296">${s.overhead}% of peak IT</text>
 <text x="616" y="225">Includes cooling power,</text><text x="616" y="246">lighting &amp; conversion losses</text></g></svg>
 <svg class="compact" viewBox="0 0 378 297" role="img" aria-label="Utility supplies the UPS and non-IT loads. UPS serves IT." text-anchor="middle">
 <path d="M189 78v17H91v20 M189 95h99v20M91 189v30" stroke="#489dcb" fill="none" stroke-width="2.5"/>
 <path d="M91 115l-6-10h12zM288 115l-6-10h12zM91 219l-6-10h12z" fill="#48bfff"/>
 ${rect(93,4,192,'Utility demand',units(m.utility,'kW'),color(grid))}
 ${rect(2,115,178,'UPS available',units(power.limit,'kW'),color(power))}
 ${rect(199,115,177,'Non-IT & losses',units(m.utility-m.peak,'kW'))}
 ${rect(2,219,178,'IT demand',units(m.peak,'kW'))}
 <g fill="#bfd7eb" font-size="14"><text x="286" y="235">Utility limit</text><text x="286" y="258">${num(s.grid)} kW</text></g></svg>`;
}
function drawing(m){
 const hall=view==='hall',floor=view==='plan';
 $('#hall').hidden=!hall;$('#drawing').hidden=hall;$('#viewtools').hidden=!hall;
 $('#drawing').classList.toggle('power',!hall&&!floor);
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
 if(hall)scene?.update(s,selection);else if(floor)plan(m);else power(m);
 const size=`${num(s.bays*.75+2.7)} × ${num((s.rows-1)*2.4+.24+3.5)} m`;
 const key=(color,label)=>`<span><b style="background:${color}"></b>${label}</span>`;
 $('#legend').innerHTML=hall?key('#54cfff','Data')+key('#ffba6c','Busway')+(s.capture?key('linear-gradient(90deg,#1579fd 50%,#ea742d 50%)','Water loop'):''):
  floor?size+' · Blue = default · Amber = custom · Dashed = empty':key('#57e2ba','Within limit')+key('#ffaf79','Over limit');
 $('#tip').textContent=hall?'Drag to orbit · Select a rack to edit':floor?'Select a rack to edit':'Peak demand · Simplified power balance';
 inspect(m);
}
function render(){
 const m=M.solve(s,fault);
 $('#rename span').textContent=s.name;$('#undo').disabled=!undo.length;
 $('#compare').classList.toggle('active',!!baseline);
 synchronize();stats(m);results(m);readout(m);drawing(m);
 if(dirty){skipSave=false;save();dirty=false}
}
function replace(state,test='normal'){
 s=state;fault=test;selection=null;dirty=true;controls();render();scene?.control('reset');
}
$('#undo').onclick=()=>{const prev=undo.pop();if(prev){baseline=prev.baseline;replace(prev.s,prev.fault)}};
$('#bars').onclick=e=>{const b=e.target.closest('[data-check]');if(b)setTab(b.dataset.check)};
$('#drawing').onclick=e=>{const b=e.target.closest('[data-rack]');if(b)choose(b.dataset.rack)};
$('#stats').onclick=e=>{const b=e.target.closest('[data-explain]');if(b)methods(b.dataset.explain)};
// Study tools
const dialog=$('dialog'),body=$('#dialogbody');
const close=()=>dialog.close();
function show(title,html,wide=false){
 $('#title').textContent=title;
 dialog.classList.toggle('wide',wide);body.innerHTML=html;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
$('#close').onclick=close;
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
const option=(id,icon,title,description)=>`<button class="option" data-action="${id}">${ico(icon)}<span>${title}<small>${description}</small></span>${ico('arrow')}</button>`;
const onOption=(id,fn)=>body.querySelector('[data-action="'+id+'"]').onclick=fn;
$('#rename').onclick=()=>{
 show('Name this study',`<form><label for="projectName">Project name</label><input type="text" maxlength="64" required id="projectName" value="${escape(s.name)}"><button class="primary">Rename</button></form>`);
 $('#projectName').select();
 body.querySelector('form').onsubmit=e=>{
   e.preventDefault();const name=$('#projectName').value.trim();if(!name)return;
   remember();s.name=name;dirty=true;close();render();
 };
};
$('#presets').onclick=()=>{
 show('Start from an example',`<p>These hypothetical halls illustrate different loads. Opening one replaces the current hall. Your comparison baseline stays available. Use Undo to go back.</p>`+
 Object.keys(M.examples).map(k=>{
   const a=M.fresh(k),m=M.solve(a);
   return option(k,'cube',a.name,`${a.rows} rows × ${a.bays} racks · ${num(m.peak)} kW IT · ${a.capture}% liquid heat capture`);
 }).join(''));
 Object.keys(M.examples).forEach(k=>onOption(k,()=>{remember();close();tab='racks';replace(M.fresh(k))}));
};
function compareTable(a,b){
 const current=M.solve(a),ref=M.solve(b);
 const items=Object.entries(M.outputs).map(([k,[name,unit]])=>[name+' ('+unit+')',current[k],ref[k]]);
 for(const [label,mode] of [['UPS −1','ups'],['Cooling −1','plant']]){
   items.push([label+' IT headroom (kW)',M.solve(a,mode).spare,M.solve(b,mode).spare]);
 }
 return table(['Quantity','Baseline','Current','Change'],items.map(([name,x,y])=>[name,num(y,3),num(x,3),(x>y?'+':'')+num(x-y,3)]));
}
function compare(){
 const m=M.solve(s);
 if(!baseline){
   show('Compare two designs',`<p>Pin the current design as a baseline. Adjust any input or open an example, then return here to measure the difference.</p>`+
     option('pin','compare','Pin current design',escape(s.name)+' · '+num(m.peak)+' kW peak IT'));
 }else{
   const diffs=Object.keys(M.fields).filter(k=>s[k]!==baseline[k]).map(k=>M.fields[k][0]);
   const changed=JSON.stringify(Object.entries(s.racks).sort())!==JSON.stringify(Object.entries(baseline.racks).sort());
   if(changed)diffs.push('Individual rack assignments');
   show('Design comparison',`<p><b>Baseline</b> &nbsp; ${escape(baseline.name)} &nbsp; → &nbsp; <b>Current</b> &nbsp; ${escape(s.name)}</p>
     <p>${diffs.length?'Changed inputs include '+diffs.join(', ')+'.':'The two designs have the same numerical inputs.'}</p>${compareTable(s,baseline)}
     <p>Positive headroom means spare capacity. Negative values indicate an IT shortfall. Energy totals assume the entire load is served even when a design exceeds its limits.</p>
     <div class="tools"><button class="line" id="restore">Swap designs</button><button class="line" data-action="pin">Replace baseline</button><button class="plain" id="unpin">Remove baseline</button></div>`,true);
   $('#restore').onclick=()=>{remember();const prev=baseline;baseline=s;close();replace(prev)};
   $('#unpin').onclick=()=>{remember();baseline=null;dirty=true;close();render()};
 }
 onOption('pin',()=>{remember();baseline=clone(s);dirty=true;close();render();toast('Baseline pinned. Edit the hall and return to Compare.')});
}
$('#compare').onclick=compare;
const refs=`<p><a href="https://www.energy.gov/cmei/femp/cooling-water-efficiency-opportunities-federal-data-centers" target="_blank" rel="noopener">U.S. DOE · Facility energy and site water metrics ↗</a></p>
<p><a href="https://www.energy.gov/sites/default/files/2024-07/best-practice-guide-data-center-design.pdf#page=33" target="_blank" rel="noopener">U.S. DOE · Data center design, UPS and redundancy ↗</a></p>
<p><a href="https://chme.nmsu.edu/_assets/images/HT36-Instruction-Manual-Issue-4.pdf#page=49" target="_blank" rel="noopener">New Mexico State University · Heat exchanger energy balance ↗</a></p>`;
function equations(a){
 const m=M.solve(a),custom=Object.values(a.racks);
 return [
 ['it','01   Rack demand & heat',`<p>Each position uses the default peak unless you set an individual value. Empty positions count as zero. All peaks coincide here. Mean IT load is a share of peak electrical power, independent of CPU utilization.</p>
 <code>IT peak = sum of rack peaks
 = ${m.racks.length-custom.length} × ${a.density} + ${num(custom.reduce((v,x)=>v+x,0))} = ${num(m.peak)} kW
 IT mean = ${num(m.peak)} × ${a.factor}% = ${num(m.mean)} kW</code>
 <p>Assume all IT electricity becomes sensible heat in the hall. Drawn racks have 0.75 m pitch and 1.12 m depth. Aisles and perimeter strips are illustrative. Other building areas are excluded.</p>`],
 ['power','02   Facility demand & redundancy',`<p>At peak, the utility supplies IT and a user-defined allowance for all other loads, including UPS losses and cooling electricity. Each UPS rating is usable electrical output for IT. Cooling ratings are net thermal capacities for IT heat.</p>
 <code>Facility peak = IT peak × (1 + peak overhead)
 = ${num(m.peak)} × ${num(1+a.overhead/100)} = ${num(m.utility)} kW
 IT ceiling = min(utility ÷ ${num(1+a.overhead/100)}, UPS, cooling)
 = min(${m.checks.map(c=>num(c.it)).join(', ')}) = ${num(m.limiting.it)} kW
 IT headroom = ceiling − IT peak = ${num(m.spare)} kW</code>
 <p>Test one loss by subtracting one module or one cooling unit from its pool. All other equipment remains available. The N+1 count rounds peak demand divided by unit capacity up to a whole number, then adds one spare for a nonempty hall. For this hall that gives ${m.minUps} UPS modules and ${m.minPlant} cooling units.</p>
 <p>Passing this capacity check does not demonstrate independent power paths or fault tolerance. There is no transfer sequence, battery runtime, generator, electrical protection or dependency model.</p>`],
 ['cool','03   Cooling & flow',`<p>The heat balance is Q = ṁ cₚ ΔT. Divide heat in kW by specific heat in kJ/(kg·K) and temperature rise in K to find mass flow in kg/s. Volume flow divides that result by density.</p>
 <code>To liquid = ${num(m.peak)} × ${a.capture}% = ${num(m.waterKW)} kW thermal
 Water flow = ${num(m.waterKW)} ÷ (4.18 × ${a.waterDT} × 1) = ${num(m.waterFlow,3)} L/s
 To air = ${num(m.peak)} − ${num(m.waterKW)} = ${num(m.airKW)} kW thermal
 Airflow = ${num(m.airKW)} ÷ (1.005 × ${a.airDT} × 1.2) = ${num(m.airFlow,3)} m³/s</code>
 <p>Approximate constant properties of water (1 kg/L) and air (1.2 kg/m³). The shared cooling pool serves both paths. Assume no glycol, phase change, fan heat or recirculation. Changing heat capture redistributes flow. Enter any resulting energy or consumption change separately under Impact.</p>`],
 ['impact','04   Energy, water & emissions',`<p>Power usage effectiveness (PUE) is annual facility energy divided by annual IT energy. Site water usage effectiveness (WUE) is annual on-site water use per IT kWh. Set both ratios from your own scenario. An empty hall has zero modeled consumption and undefined measured ratios.</p>
 <code>IT = ${num(m.mean)} kW × 8,760 h = ${num(m.it)} kWh
 Facility = ${num(m.it)} × ${a.pue} = ${num(m.energy)} kWh
 Electricity = ${num(m.energy)} × $${a.price} = $${num(m.cost)}
 Site water = ${num(m.it)} × ${a.wue} = ${num(m.litres)} L
 Grid emissions = ${num(m.energy)} × ${a.intensity} ÷ 10⁶ = ${num(m.tonnes)} t CO₂e</code>
 <p>Annual PUE and peak overhead are independent assumptions. Site water excludes upstream use and recirculated volume. Emissions use one location-based factor. The flat USD energy price excludes demand charges, taxes and construction costs.</p>
 ${m.avgAbovePeak?'<p class="warn">Check assumptions. Average facility demand exceeds the design peak.</p>':''}`],
 ['refs','05   Scope & reading',`<p>Use this steady-state model for education and early comparisons. Example values are hypothetical. Replace them with measured or specified data. The model excludes part-load curves, fixed base consumption, downtime, weather and thermal transients. Annual figures assume uninterrupted service of the requested load.</p>
 <p>Detailed design needs site data and qualified engineering review. No CFD, safety, certification, clearance or code-compliance checks are performed. Calculations retain internal precision and displayed values are rounded.</p>${refs}`]
 ];
}
function methods(key){
 show('Equations & assumptions',`<p>Normal operation · ${escape(s.name)} · Model 1.0</p><br>`+equations(s).map(([id,h,b])=>`<details ${id===key?'open':''}><summary>${h}</summary>${b}</details>`).join(''),true);
}
$('#math').onclick=()=>methods(({racks:'it',power:'power',cool:'cool',impact:'impact'})[tab]);
$('#refs').onclick=()=>methods('refs');
function lessons(){
 show('Lab guide',`<p>Predict the result using your current design, check your answer, then test it on the hall. You can return to these exercises after each change.</p>`+
 option('resilience','power','01  •  Survive a cooling failure','Calculate the minimum number of units for N+1.')+
 option('flow','pulse','02  •  Balance the water loop','Estimate circulating flow for a specified heat load.')+
 option('forecast','chart','03  •  Separate power from energy','Predict annual facility energy from mean IT demand.')+
 option('sweep','compare','04  •  Run a sensitivity study','Hold peak demand fixed and vary annual load factor.'));
 for(const id of ['resilience','flow','forecast','sweep'])onOption(id,()=>experiment(id));
}
$('#labs').onclick=lessons;
function experiment(id){
 const m=M.solve(s);
 if(id==='sweep'){
   const factors=[...new Set([20,40,60,80,100,s.factor])].sort((a,b)=>a-b);
   const sweep=factors.map(f=>({f,r:M.solve({...s,factor:f})}));
   show('Load sensitivity',`<p>Peak IT stays at ${num(m.peak)} kW and annual PUE stays at ${s.pue}. Only average demand changes. Your current load factor is marked with a dot.</p>`+
    table(['Mean / peak','GWh/yr','USD/yr','m³/yr','t CO₂e/yr'],sweep.map(({f,r})=>[(f===s.factor?'● ':'')+f+'%'+(r.avgAbovePeak?' *':''),num(r.energy/1e6,4),num(r.cost,0),num(r.litres/1000,1),num(r.tonnes,1)]))+
    `<p>Why does the UPS requirement stay the same? It must still handle peak IT demand. In this linear model, doubling mean demand doubles the annual totals.</p>
    <p>${sweep.some(t=>t.r.avgAbovePeak)?'* Average facility demand exceeds design peak. Revise these assumptions. ':''}All rows assume full service of requested demand.</p><div class="tools"><button class="line" id="back">Lab guide</button><button class="primary" id="sweepFile">Export sweep CSV</button></div>`,true);
   $('#back').onclick=lessons;
   $('#sweepFile').onclick=()=>download('sensitivity.csv','text/csv',[
    'Load factor %,Peak IT kW,Peak utility kW,PUE,Site WUE L/kWh IT,USD/kWh,Grid g CO2e/kWh,Facility kWh/year,USD/year,Site litres/year,Grid t CO2e/year,Average exceeds peak,Normal capacity sufficient',
    ...sweep.map(({f,r})=>[f,r.peak,r.utility,s.pue,s.wue,s.price,s.intensity,r.energy,r.cost,r.litres,r.tonnes,r.avgAbovePeak,r.feasible].map(v=>typeof v==='number'?+v.toFixed(8):v).join(','))].join('\r\n'));
   return;
 }
 if(!m.peak){show('Install a rack first',option('back','rack','Open rack controls','Choose a position on the floor plan and install a rack.'));onOption('back',()=>{close();changeView('plan')});return}
 const d={
   resilience:['Cooling redundancy',`Your IT load is ${num(m.peak)} kW. Each unit can remove ${num(s.plantKW)} kW of IT heat. How many units must be installed in total to carry the load with one unit out?`,'units',m.minPlant,'Divide IT heat by unit capacity, round up, then add a spare.',`The model needs ${m.minPlant} units in total. Your hall has ${s.plant}. Try Cooling −1, then adjust the count or unit capacity until the remaining units can carry the heat.`,'cool','Test Cooling −1'],
   flow:['Water loop',`Water carries ${num(m.waterKW,4)} kW with a ${s.waterDT} K rise. Take cₚ = 4.18 kJ/(kg·K) and density = 1 kg/L. What volume must circulate per second?`,'L/s',m.waterFlow,'Divide heat by specific heat, temperature rise and water density.',`Required flow is ${num(m.waterFlow,4)} L/s. ${m.waterKW?'Double the temperature rise at the same heat load to halve the required flow.':'Heat goes entirely to air. Try setting liquid capture to 70%.'} Circulation and net water use have different meanings.`,'cool','Edit cooling'],
   forecast:['Annual energy',`Mean IT demand is ${num(m.mean,4)} kW. With a PUE of ${s.pue} over 8,760 hours, how many MWh will the whole facility need?`,'MWh',m.energy/1000,'Multiply average IT power by time and PUE, then convert kWh to MWh.',`The estimate is ${num(m.energy/1000,3)} MWh per year. Pin the design with Compare, reduce PUE and compare the bills. The IT load stays the same.`,'impact','Edit impact']
 }[id];
 show(d[0],`<p>${d[1]}</p><form><h3><label for="answer">Prediction (${d[2]})</label></h3>
 <input id="answer" type="number" min="0" step="${id==='resilience'?'1':'any'}" required>
 <div class="tools"><button class="primary">Check answer</button><button type="button" id="hint" class="line">Hint</button><button type="button" id="back" class="plain">Lab guide</button></div></form>
 <div id="feedback" role="status"></div><div class="tools"><button class="line" id="go">${d[7]} ${ico('arrow')}</button></div>`);
 $('#back').onclick=lessons;
 $('#hint').onclick=()=>$('#feedback').innerHTML='<h3>Hint</h3><p>'+d[4]+'</p>';
 body.querySelector('form').onsubmit=e=>{
  e.preventDefault();const v=$('#answer').valueAsNumber,ok=Math.abs(v-d[3])<=(id==='resilience'?0:.005001);
  $('#feedback').innerHTML=ok?'<h3 class="pass">Correct</h3><p>'+d[5]+'</p>':
   '<h3 class="warn">Try again</h3><p>'+d[4]+(id==='resilience'?'':' Round to two decimal places.')+'</p><button class="plain" id="reveal">Show solution</button>';
  if(!ok)$('#reveal').onclick=()=>$('#feedback').innerHTML='<h3>Solution</h3><p>'+d[5]+'</p>';
 };
 $('#go').onclick=()=>{close();fault=id==='resilience'?'plant':'normal';setTab(d[6]);if(id==='resilience')$('#capacity').scrollIntoView({block:'nearest'})};
}
function download(name,type,data){
 const url=URL.createObjectURL(new Blob([type==='text/csv'?'\uFEFF':'',data],{type:type+';charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='ODC-'+name;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function studyReport(){
 const m=M.solve(s);
 const checks=['normal','ups','plant'].map((k,i)=>{
  const test=M.solve(s,k);
  return [['Full plant','One UPS out','One cooling unit out'][i],...test.checks.map(c=>num(c.margin)),num(test.spare),test.feasible?'Within limits':'Shortfall'];
 });
 const layout=Array.from({length:s.rows},(_,row)=>{
   const positions=m.racks.filter(r=>r.row===row);
   return [positions[0].key[0],positions.map(r=>r.kw||'–').join(' / '),num(positions.reduce((v,r)=>v+r.kw,0))];
 });
 const printMatrix=(a)=>table(['Parameter','Value','Unit'],Object.entries(M.fields).map(([k,[label,u]])=>[label,a[k],u]));
 $('#report').innerHTML=`<h1>${escape(s.name)}</h1><p>ODC Matrix · Engineer Mode 1.0 · ${new Date().toISOString().slice(0,10)} · Concept study</p>
 <p>${m.installed} populated positions · ${num(m.peak)} kW peak IT · ${num(m.utility)} kW peak facility demand</p>
 ${m.avgAbovePeak?'<p><b>Check assumptions. Average facility load exceeds design peak.</b></p>':''}
 <h2>Capacity margins</h2>${table(['Case','Utility kW','UPS kW','Cooling kW thermal','IT kW','Status'],checks)}
 <p>Negative margins indicate shortfalls. Assume full service for annual projections even if capacity is insufficient.</p>
 <h2>Rack demand by position (kW)</h2>${table(['Row','Position 01 onward, dash means empty','Total kW'],layout)}
 <h2>${baseline?'Comparison to '+escape(baseline.name):'Results'}</h2>
 ${baseline?compareTable(s,baseline):table(['Quantity','Estimate','Unit'],Object.entries(M.outputs).map(([k,[label,u]])=>[label,num(m[k],4),u]))}
 <h2>Current design inputs</h2>${printMatrix(s)}
 ${baseline?'<h2>Baseline inputs</h2>'+printMatrix(baseline)+table(['Baseline override','kW'],Object.entries(baseline.racks)):''}
 ${equations(s).map(([,h,b])=>'<h2>'+h+'</h2>'+b).join('')}`;
}
window.addEventListener('beforeprint',studyReport);
$('#export').onclick=()=>{
 show('Export study',option('json','save','Project file · JSON','Reopen the hall, rack assignments and baseline in Engineer Mode.')+
 option('csv','chart','Results table · CSV','Analyze all inputs, rack values and test margins in a spreadsheet.')+
 option('report','report','Print or save PDF','Include design assumptions, outage checks, equations and references.'));
 onOption('json',()=>{close();download('hall.json','application/json',M.pack(s,baseline))});
 onOption('csv',()=>{close();download('study.csv','text/csv',M.csv(s,baseline))});
 onOption('report',()=>{close();studyReport();window.print()});
};
$('#load').onclick=()=>$('#infile').click();
$('#infile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
   if(file.size>100000)throw Error('Project file too large. Choose an Engineer Mode JSON file.');
   const a=M.parse(await file.text());
   remember();baseline=a.reference;replace(a.current);toast('Study opened. Use Undo to restore the previous design.');
 }catch(err){toast(err instanceof SyntaxError?'Could not read the project. Choose an Engineer Mode JSON file.':err.message)}
};
controls();save();render();
function fallback(){
 scene=null;$('#views [data-view="hall"]').disabled=true;
 if(view==='hall')changeView('plan');
 toast('3D unavailable. Use Floor plan to edit every rack.');
}
buildHall($('#hall'),choose,fallback).then(api=>{scene=api;if(view==='hall')render()}).catch(error=>{console.warn(error.message.slice(0,150));fallback()});
})();
