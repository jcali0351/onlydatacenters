(function(){
'use strict';
const VERSION=1, FORMAT='odc-matrix-engineering-brief', KEY='odc_engineering_brief_v1';
const steps=['hardware','rack','bom','campus','constraints','fiscal'];
const clean=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)?v:null;
const val=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const code=v=>typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(v);
const cleanOptional=(v,n)=>clean(v,n)||'';
const optional=(v,min,max)=>val(v,min,max)?v:null;
function defaults(){return {format:FORMAT,version:VERSION,name:'Example engineering brief',inputs:{racks:48,rack_kw:120,utilization:80,pue:1.2,delta_k:10},notes:'',reviewed:[],dock:null};}
function snapshot(raw){
 if(!raw||typeof raw!=='object')return null;
 let out={};
 const s=raw.site,g=raw.gear,x=raw.scenario;
 if(s&&code(s.facility_id)&&clean(s.name,160)&&s.name.trim()){
  out.site={facility_id:s.facility_id,name:s.name,region:cleanOptional(s.region,120),mw:optional(s.mw,0,1e9),year:Number.isInteger(s.year)?optional(s.year,2020,2032):null};
 }
 if(g&&typeof g==='object'){
  const ids=Array.isArray(g.sku_ids)&&g.sku_ids.length>0&&g.sku_ids.length<=4&&g.sku_ids.every(code)&&new Set(g.sku_ids).size===g.sku_ids.length?g.sku_ids:null;
  if(code(g.bom_slug)||ids){
   out.gear={...(code(g.bom_slug)?{bom_slug:g.bom_slug}:{sku_ids:ids.slice(),quantities:ids.map((_,i)=>Number.isInteger(g.quantities?.[i])&&val(g.quantities[i],1,10000)?g.quantities[i]:1)}),
    total_kw:optional(g.total_kw,.0001,1e9),rack_kw:optional(g.rack_kw,.0001,1e9),subtotal_usd:optional(g.subtotal_usd,0,1e15),partial:g.partial===true};
  }
 }
 if(x&&val(x.target_mw,.000001,100000)&&val(x.pue,1,5)&&['air','dlc','door','bath'].includes(x.cooling_mode)){
  out.scenario={target_mw:x.target_mw,pue:x.pue,cooling_mode:x.cooling_mode,
   rack_kw:optional(x.rack_kw,5,1000),racks:Number.isInteger(x.racks)?optional(x.racks,1,64):null,
   utilization:optional(x.utilization,1,100)};
 }
 return Object.keys(out).length?out:null;
}
function inputsValid(i){
 return i&&Number.isInteger(i.racks)&&val(i.racks,1,100000)&&val(i.rack_kw,1,1000)&&val(i.utilization,0,100)&&val(i.pue,1,5)&&val(i.delta_k,.1,100);
}
function validate(raw){
 if(!raw||raw.format!==FORMAT||raw.version!==VERSION||!clean(raw.name,80)||!raw.name.trim()||!inputsValid(raw.inputs)||clean(raw.notes,2000)===null||!Array.isArray(raw.reviewed)||raw.reviewed.length>steps.length||raw.reviewed.some(s=>!steps.includes(s))||new Set(raw.reviewed).size!==raw.reviewed.length)throw new Error('Choose a valid ODC engineering brief, version 1. Other studio project formats are not supported.');
 const dock=raw.dock==null?null:snapshot(raw.dock);
 if(raw.dock!=null&&!dock)throw new Error('The imported Workbench snapshot is invalid.');
 const i=raw.inputs;
 return {format:FORMAT,version:VERSION,name:raw.name.trim(),inputs:{racks:i.racks,rack_kw:i.rack_kw,utilization:i.utilization,pue:i.pue,delta_k:i.delta_k},notes:raw.notes,reviewed:steps.filter(s=>raw.reviewed.includes(s)),dock};
}
function calculate(i){
 if(!inputsValid(i))throw new Error('Enter valid rack, utilization, PUE and water temperature-rise values.');
 const installed=i.racks*i.rack_kw/1000, operating=installed*i.utilization/100, facility=operating*i.pue;
 return {installed,operating,facility,energy:facility*8760,flow:operating*1000*60/(4.186*i.delta_k)};
}
async function parseFile(file){
 if(!file||file.size>65536)throw new Error('Choose a brief JSON file no larger than 64 KiB.');
 let raw;
 try{raw=JSON.parse(await file.text());}catch{throw new Error('This file is not valid JSON. The current draft is unchanged.');}
 return validate(raw);
}
const core={defaults,snapshot,validate,calculate,parseFile};
if(typeof module!=='undefined'&&module.exports)module.exports=core;
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id), format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3,minimumFractionDigits:0});
const make=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
let dock=null, pending=null, saved=null, fileGeneration=0;
function values(){
 const num=id=>$(id).value.trim()===''?NaN:$(id).valueAsNumber;
 return {format:FORMAT,version:VERSION,name:$('en-name').value,inputs:{racks:num('en-racks'),rack_kw:num('en-rack'),utilization:num('en-util'),pue:num('en-pue'),delta_k:num('en-delta')},notes:$('en-notes').value,reviewed:[...document.querySelectorAll('[data-step]:checked')].map(e=>e.dataset.step),dock};
}
function fileStatus(s){$('en-file-status').textContent=s;}
function mark(){
 try{$('en-save-status').textContent=saved===JSON.stringify(validate(values()))?'Saved on this device.':'Unsaved changes.';}
 catch{$('en-save-status').textContent='Check project inputs before saving.';}
}
function compatible(){
 const s=dock?.scenario;return !!s&&inputsValid({racks:s.racks,rack_kw:s.rack_kw,utilization:s.utilization,pue:s.pue,delta_k:10});
}
function paintDock(){
 const container=$('en-context'); container.replaceChildren();container.hidden=!dock;
 $('en-remove').hidden=!dock;$('en-apply').hidden=!compatible();
 if(!dock)return;
 function box(title,lines){
  const d=make('div','');d.append(make('strong',title));lines.forEach(s=>d.append(make('span',s)));container.append(d);
 }
 if(dock.site){const s=dock.site;box('Pinned facility: '+s.name,[s.region||'Region not recorded',s.mw==null?'Published site capacity: unknown':'Reported site capacity: '+format(s.mw)+' MW'+(s.year?' ('+s.year+')':''),'Site capacity is not an IT demand estimate. ID: '+s.facility_id]);}
 if(dock.gear){const g=dock.gear;box('Pinned equipment',[g.bom_slug?'BOM: '+g.bom_slug:'SKU IDs: '+g.sku_ids.join(', '),g.total_kw==null?'Total IT power: unknown':'Pinned IT total: '+format(g.total_kw)+' kW',g.rack_kw==null?'Rack design power: unknown':'Pinned rack power: '+format(g.rack_kw)+' kW',g.subtotal_usd==null?'Quote subtotal: unknown':'Quoted subtotal: USD '+format(g.subtotal_usd)+(g.partial?' (partial; missing quotes excluded)':' (as pinned; verify at source)')]);}
 if(dock.scenario){const s=dock.scenario;let lines=['Pinned target: '+format(s.target_mw)+' MW IT','Pinned scenario PUE: '+format(s.pue), 'Cooling mode: '+({air:'air',dlc:'direct liquid',door:'rear door',bath:'immersion'}[s.cooling_mode])];if(compatible()){const c=calculate({racks:s.racks,rack_kw:s.rack_kw,utilization:s.utilization,pue:s.pue,delta_k:10});lines.push('Pinned rack assumptions: '+s.racks+' × '+s.rack_kw+' kW at '+s.utilization+'%. Derived operating IT: '+format(c.operating)+' MW. Compare separately with target; do not assume they are equal.');}else lines.push('No complete compatible rack assumptions. Copy verified values manually.');box('Pinned engineering scenario',lines);}
}
function render(){
 const v=values(), error=$('en-error');let c;
 try{c=calculate(v.inputs);error.hidden=true;error.textContent='';}
 catch(e){error.textContent=e.message;error.hidden=false;}
 for(const k of ['installed','running','facility','energy','flow']){
  $('en-'+k).textContent=c?format(c[k==='running'?'operating':k]):'—';
 }
 $('en-progress').textContent=v.reviewed.length+' of '+steps.length+' reviewed';mark();
}
function load(b){
 const i=b.inputs; $('en-name').value=b.name;$('en-notes').value=b.notes;
 for(const [key,id] of [['racks','racks'],['rack_kw','rack'],['utilization','util'],['pue','pue'],['delta_k','delta']])$('en-'+id).value=i[key];
 for(const e of document.querySelectorAll('[data-step]'))e.checked=b.reviewed.includes(e.dataset.step);
 dock=b.dock;paintDock();$('en-context-status').textContent=dock?'Snapshot loaded from this brief. Workbench itself is unchanged.':'No snapshot captured. Existing tool saves are untouched.';render();
}
function boot(){
 if(!$('en-form'))return;
 let first=defaults(),initialStatus='';
 try{const raw=localStorage.getItem(KEY);if(raw){first=validate(JSON.parse(raw));saved=JSON.stringify(first);}}
 catch{initialStatus='Saved brief could not be read. The stored file has not been overwritten; export or save intentionally.';}
 load(first);if(initialStatus)fileStatus(initialStatus);
 $('en-form').addEventListener('submit',e=>e.preventDefault());
 for(const e of document.querySelectorAll('#en-form input,#en-notes,[data-step]'))e.addEventListener('input',render);
 $('en-capture').addEventListener('click',()=>{
  try{
   if(typeof window.odcWorkbench?.get!=='function'){ $('en-context-status').textContent='Workbench is unavailable on this shell. Keep your existing brief; open a compatible tool and pin context first.';return; }
   const next=snapshot(window.odcWorkbench.get());
   if(!next){$('en-context-status').textContent='No usable Workbench pins found. Your brief is unchanged.';return;}
   if(dock&&!confirm('Replace the snapshot in this unsaved brief? Workbench pins will not change.'))return;
   dock=next;paintDock();$('en-context-status').textContent='Snapshot captured. Workbench pins and Studio saves are unchanged.';render();
  }catch{$('en-context-status').textContent='Could not read Workbench pins; your brief is unchanged.';}
 });
 $('en-remove').addEventListener('click',()=>{dock=null;paintDock();$('en-context-status').textContent='Snapshot removed from this draft only.';render();});
 $('en-apply').addEventListener('click',()=>{if(!compatible())return;if(!confirm('Replace rack count, kW, utilization and PUE in this draft? Project files and pinned context are unchanged.'))return;const s=dock.scenario;$('en-racks').value=s.racks;$('en-rack').value=s.rack_kw;$('en-util').value=s.utilization;$('en-pue').value=s.pue;render();$('en-context-status').textContent='Compatible rack assumptions applied. Pinned target and water ΔT remain independent.';});
 $('en-save').addEventListener('click',()=>{try{const b=validate(values());const serialized=JSON.stringify(b);localStorage.setItem(KEY,serialized);saved=serialized;fileStatus('Brief saved locally in this browser.');mark();}catch(e){fileStatus('Not saved: '+(e.name==='QuotaExceededError'?'Storage is full. Export your brief instead.':e.message||'Browser storage is unavailable; export instead.'));}});
 $('en-export').addEventListener('click',()=>{try{const b=validate(values());const anchor=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(b,null,2)],{type:'application/json'}));anchor.href=url;anchor.download='odc-engineering-brief.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1500);fileStatus('Export requested. This JSON is a local brief, not a studio import file.');}catch(e){fileStatus('Cannot export: '+e.message);}});
 $('en-import').addEventListener('change',async e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';const generation=++fileGeneration;pending=null;$('en-preview').hidden=true;if(!file)return;
  try{const b=await parseFile(file);if(generation!==fileGeneration)return;pending=b;$('en-preview-text').textContent='Ready to load '+b.name+' ('+b.inputs.racks+' racks, '+b.reviewed.length+' reviewed steps). This will replace the unsaved draft only; local saved brief stays until you explicitly save.';$('en-preview').hidden=false;fileStatus('File validated locally. Confirm to load.');}
  catch(e){if(generation===fileGeneration)fileStatus('Import rejected: '+e.message);}
 });
 $('en-confirm').addEventListener('click',()=>{if(!pending)return;const b=pending;pending=null;$('en-preview').hidden=true;load(b);fileStatus('Imported into this draft. Explicitly save if you wish to replace the previous local brief.');});
 $('en-cancel').addEventListener('click',()=>{pending=null;++fileGeneration;$('en-preview').hidden=true;fileStatus('Import cancelled; existing draft unchanged.');});
 $('en-reset').addEventListener('click',()=>{if(!confirm('Reset this local engineering brief only? Export first if you need a copy. Studio and Workbench data are unchanged.'))return;try{localStorage.removeItem(KEY);saved=null;pending=null;++fileGeneration;$('en-preview').hidden=true;load(defaults());fileStatus('Local engineering brief reset. Other tool saves are unchanged.');}catch{fileStatus('Reset failed: browser storage unavailable. Current draft unchanged.');}});
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){saved=null;mark();fileStatus('The saved brief changed in another tab. This draft was not overwritten. Export or save intentionally.');}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
