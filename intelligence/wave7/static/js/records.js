'use strict';
window.ODCRegional=({$,d,root,esc,fmt,field,pair,select,link,text,html,stats,copy,click,count,setRepaint})=>{
const api='/api/v1/legal/',hash=new URLSearchParams(location.hash.slice(1)),heading='case-output';
let renderText='',version=0,timer;
function publish(s){
 renderText=s+'\n\n'+d.notice;
 $('save').disabled=!s;$('paper').disabled=!s
}
click('save',()=>copy(renderText));click('paper',()=>window.print());
const opts=xs=>xs.map(v=>[v,v]);
const form=s=>html('inputs',s);
const source=(url,label)=>'<div class="cite">'+link(url,label)+'<span>'+esc(url)+'</span></div>';
const fill=(id,i)=>{if(i!=null&&[...$(id).options].some(o=>o.value===i))$(id).value=i};
const paper=()=>document.title.split(' |')[0]+'\n'+$(heading).innerText;
function ask(route,data,done){
 const n=++version;
 clearTimeout(timer);
 publish('');text('status','Updating study…');
 timer=setTimeout(async()=>{
   try{
     const res=await fetch(api+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
     if(n!==version)return;
     if(!res.ok)throw Error();
     const response=await res.json();
     if(n!==version)return;
     text('status','');done(response);
   }catch(e){
     if(n===version)text('status','Review the inputs or try again. Last completed study shown.');
   }
 },150);
}
function permit(){
 const a=d.assumptions;
 const numeric=(k,label,min,max,step='any')=>field(k,label,a[k],min,max,step);
 const opt=(k,label)=>'<label>'+label+'<input type="number" id="'+k+'" min="0" max="100000" step="any" placeholder="Unknown"></label>';
 form('<h2>Standby plant</h2>'+pair(numeric('it_mw','IT demand (MW)',0,100000),numeric('pue','PUE',1,5))+
   pair(numeric('gen_mw','Block (MW)',.01,1000),select('redundancy','Reserve',opts(['N','N+1','2N'])))+
   select('tier','Example NOₓ factor',[['Tier 2','Tier 2 · 6.4 g/kWh'],['Tier 4 Final SCR','Tier 4 SCR · 0.67 g/kWh']])+
   select('attainment','Ozone case',opts(['Attainment','Serious','Severe','Extreme']))+
   pair(numeric('test_hours','Test h / yr',0,8760),numeric('outage_hours','Outage h / yr',0,8760))+
   pair(numeric('load_frac','Load (0–1)',0,1),numeric('other_nox_tpy','Other NOₓ (t/yr)',0,100000))+
   '<h2>Lot line</h2>'+pair(numeric('distance_ft','Distance (ft)',100,5280,1),numeric('barrier_ft','Barrier (ft)',0,24))+
   '<details><summary>Source sound power</summary>'+numeric('fan_lwa','Fan dB(A)',0,250)+numeric('plant_lwc','Plant dB(C)',0,250)+numeric('generator_lwa','Standby dB(A)',0,250)+'</details>'+
   '<details><summary>Factors and retrofit</summary>'+opt('nox_g_kwh','Override NOₓ (g/kWh)')+opt('co_g_kwh','CO (g/kWh)')+opt('pm25_g_kwh','PM2.5 (g/kWh)')+opt('retrofit_usd_per_kw','Retrofit ($/kW)')+'</details>');
 $('redundancy').value=a.redundancy;
 html(heading,'<h2>Sound at the receiver</h2><p>Drag along the curve or use the distance field. The three traces show outdoor screening estimates.</p>'+
  '<div class="traces"><span>Fans · dB(A)</span><span>Low frequency · dB(C)</span><span>With testing · dB(A)</span></div>'+
  '<canvas id="setback" role="img" aria-label="Estimated outdoor sound by distance from the modeled source"></canvas>'+
  '<input type="range" min="100" max="5280" step="1" id="marker" data-unit=" ft" value="500" aria-label="Receiver distance">'+
  '<output id="markerVal" for="marker">500 ft</output><div id="sound"></div><div id="air"></div>');
 let last=d.baseline;
 const graph=window.setbackChart($('setback'),feet=>{$('distance_ft').value=feet;go()});
 setRepaint(()=>graph.update(last));
 function go(){
   for(const k of Object.keys(a)){
     if(!$(k).checkValidity()){
       ++version;clearTimeout(timer);publish('');text('status','Check '+$(k).closest('label').firstChild.textContent);return
     }
     a[k]=$(k).tagName==='SELECT'?$(k).value:$(k).value===''?null:+$(k).value;
   }
   if($('related').getAttribute('href')!=='/tools/bom-studio')$('related').href='/legal/tariffs#it_mw='+a.it_mw+'&pue='+a.pue;
   $('marker').value=a.distance_ft;text('markerVal',a.distance_ft+' ft');
   graph.move(a.distance_ft);ask('permit-physics',{...a},display)
 }
 function display(v){
   last=v;graph.update(v);const h=v.lot_line;
   html('sound',stats([['Fans',h.dba,1,' dB(A)'],['Low frequency',h.dbc,1,' dB(C)'],['Test period',h.generator_test_dba,1,' dB(A)']]));
   const fraction=Math.min(1,v.nox_tpy/v.threshold_tpy);
   html('air','<h2>Annual emissions screen</h2>'+
    stats([['Engines',v.n_gens],['NOₓ · short tons',v.nox_tpy,2],['Screen · tons',v.threshold_tpy]])+
    '<div class="loadbar"><i style="width:'+100*fraction+'%"></i></div><h3>'+(v.at_or_above_threshold?'At or above':'Below')+' the modeled threshold</h3>'+
    '<p>'+esc(v.screening_note)+'</p>'+
    stats([['CO · tons',v.co_tpy??'Unknown',2],['PM2.5 · tons',v.pm25_tpy??'Unknown',2],['Retrofit',v.retrofit_usd==null?'Unknown':count(v.retrofit_usd,0,'','$')]])+
    '<p class="eng">Time to modeled threshold · '+(v.threshold_hours==null?'No crossing':fmt(v.threshold_hours,2)+' h')+'. The screening assumes the same duty for each installed engine. Replace example factors with equipment data.</p>'+
    '<p>'+esc(v.acoustic_note)+' The barrier is halfway between source and receiver. Distances use the source as the origin.</p>'+
    source(v.source_url,'EPA · Title V coverage')+
    '<div class="print-data">Inputs · '+Object.keys(a).map(k=>esc(k.replaceAll('_',' '))+' '+esc(a[k]??'unknown')).join(' · ')+'</div>');
   publish(paper()+'\n'+v.source_url)
 }
 for(const k of ['it_mw','pue'])if(hash.has(k)&&Number.isFinite(+hash.get(k)))$(k).value=+hash.get(k);
 $('inputs').oninput=go;$('marker').oninput=()=>{$('distance_ft').value=$('marker').value;go()};
 display(last);go()
}
function terms(){
 const stances=['expedited','balanced','protective'],pick=opts(stances);
 const pillar=clampIndex(hash.get('pillar'),10);
 form('<h2>Draft positions</h2>'+field('it_mw','IT demand (MW)',100,0,100000,'any')+
  select('base','Apply to all',pick)+d.titles.map((n,i)=>select('p'+(i+1),(i+1)+'. '+esc(n),pick)).join(''));
 const set=()=>d.titles.forEach((_,i)=>$('p'+(i+1)).value=$('base').value);
 $('base').value='balanced';set();$('base').oninput=set;
 function update(){
   const choices={};
   for(let i=1;i<=10;i++)choices[i]=$('p'+i).value;
   ask('covenants/assemble',{it_mw:+$('it_mw').value,choices},v=>{
     html(heading,'<h2>Draft terms for discussion</h2>'+stats([['Capital change',v.capex_delta_usd/1e6,2,'M','$'],
       ['Operating change',v.opex_delta_pct,2,'%'],['Schedule',v.schedule_weeks_delta,1,' wks']])+
       '<p>'+esc(v.basis)+' Review each proposed clause and the jurisdiction cited for context.</p>'+
       '<div class="clause-grid">'+v.clauses.map((c,i)=>'<article data-pillar="'+(i+1)+'"><h3>'+(i+1)+'. '+esc(d.titles[i])+
       ' <small>'+esc(c.posture)+'</small></h3><p>'+esc(c.model_legal_text)+'</p><p class="eng">'+
       esc(c.plain_english_brief)+' · '+esc(c.binding_level)+' · $'+fmt(c.capex_delta_per_mw_usd)+'/MW</p>'+
       source(c.source_url,c.precedent_citation)+'</article>').join('')+'</div>'+
       '<h2>Check the local draft</h2><p>Mark the protections you can locate in your own document. Only unchecked topics count as gaps.</p>'+
       '<div id="checks">'+d.titles.map((s,i)=>'<label class="switch"><input type="checkbox" value="'+i+'">'+esc(s)+'</label>').join('')+'</div>'+
       '<p id="gap" role="status"></p>');
     const gaps=()=>{
        const names=d.titles.filter((_,i)=>!checked.has(i));
        text('gap',names.length+' of 10 to review'+(names.length?' · '+names.join(', '):''));
        publish(v.term_sheet+'\n\n'+$('gap').textContent)
     };
     document.querySelectorAll('#checks input').forEach(el=>{
        el.checked=checked.has(+el.value);el.onchange=()=>{if(el.checked)checked.add(+el.value);else checked.delete(+el.value);gaps()}
     });gaps();
     if(pillar&&first){document.querySelector('[data-pillar="'+pillar+'"]').scrollIntoView();first=false}
   })
 }
 const checked=new Set();let first=true;
 $('inputs').onchange=update;update()
}
function clampIndex(s,max){return Number.isInteger(+s)&&+s>=1&&+s<=max?+s:0}
function dockets(){
 const rows=d.rows,unique=k=>[['','All'],...opts([...new Set(rows.map(x=>x[k]))].sort())];
 const badge=r=>{
   const tier=r.confidence_tier;
   const label=tier==='confirmed_filing'?'Filing only':tier==='likely_linkage'?'Possible link':'Applicant unverified';
   return '<span class="filing-tier" data-tier="'+esc(tier)+'">'+label+'</span>';
 };
 form('<h2>Find filings</h2><label>Project, party or docket<input type="search" id="filter"></label>'+
   select('scope','Jurisdiction',unique('jurisdiction'))+select('kind','Document type',unique('docket_type'))+
   '<div id="links"></div>');
 function show(r){
   if(!r){html(heading,'<p>No matching filings. Clear a filter to expand the list.</p>');publish('');return}
   const boxes=[['Named party',r.applicant||'Unverified'],['Record',r.docket_id],['Jurisdiction',r.jurisdiction]];
   const code=r.jurisdiction==='US-FED'?'FED':r.jurisdiction;
   html(heading,'<div class="mono">Reference · '+esc(r.docket_type.replaceAll('_',' '))+'</div>'+badge(r)+'<h2>'+esc(r.project)+'</h2>'+
     '<div class="chain">'+boxes.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>'+
     '<h3>What the filing covers</h3><p>'+esc(r.evidence_note)+'</p><p>'+esc(r.parent_operator?'Reviewed operator · '+r.parent_operator:'No parent attribution established.')+'</p>'+
     source(r.source_url,'Open the source document')+
     '<p><a class="key" href="/legal/foia#code='+encodeURIComponent(code)+'&id='+encodeURIComponent(r.slug)+'">Prepare a records request ↗</a></p>');
   for(const b of $('links').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===r.slug);
   publish(paper()+'\n'+r.source_url)
 }
 function list(){
   const q=$('filter').value.toLowerCase().trim();
   const visible=rows.filter(r=>(!$('scope').value||r.jurisdiction===$('scope').value)&&(!$('kind').value||r.docket_type===$('kind').value)&&
     [r.docket_id,r.project,r.applicant,r.parent_operator,r.county,r.jurisdiction].join(' ').toLowerCase().includes(q));
   html('links','<h3>'+visible.length+' matching records</h3>'+visible.map(r=>'<button data-id="'+esc(r.slug)+'">'+esc(r.project)+'<br><small>'+esc(r.docket_id)+'</small><br>'+badge(r)+'</button>').join(''));
   for(const b of $('links').querySelectorAll('button'))b.onclick=()=>{
      history.replaceState(null,'','#id='+encodeURIComponent(b.dataset.id));show(visible.find(r=>r.slug===b.dataset.id))
   };
   show(visible.find(r=>r.slug===hash.get('id'))||visible[0]);
 }
 $('inputs').oninput=list;list()
}
function letter(){
 if(!d.orders.length||!d.checklists){
   html(heading,'<p>No records templates are available. Check the source before preparing a draft.</p>');return
 }
 const ref=d.projects.find(x=>x.slug===hash.get('id'));
 const directions='Check eligibility, the correct recipient and delivery instructions before sending. No request has been filed.';
 form('<h2>Your request</h2>'+select('code','Jurisdiction',d.orders.map(v=>[v.code,v.code+' · '+v.name]))+
   select('agency','Office type',[])+
   '<label>Recipient<input id="office" maxlength="160" autocomplete="off" spellcheck="false"></label><label>Project or docket<input id="project" maxlength="300" autocomplete="off" spellcheck="false"></label>'+
   '<label>Records period<input id="dates" maxlength="100" autocomplete="off" spellcheck="false" placeholder="e.g. calendar year 2026"></label>'+
   '<p>Your edits stay in this tab. Download a copy before closing it.</p><button id="letterfile" type="button">Download draft</button>');
 if(ref)$('project').value=ref.project+' · '+ref.docket_id;
 function draw(){
   const order=d.orders.find(x=>x.code===$('code').value),agency=$('agency').value;
   const checklist=d.checklists[agency];
   if(!order||typeof checklist!=='string'){
     publish('');$('letterfile').disabled=true;html(heading,'<p>Select an office and jurisdiction.</p>');return
   }
   const office=$('office').value.trim()||agency,project=$('project').value.trim()||'[project and docket]';
   const dates=$('dates').value.trim()||'[requested period]';
   const msg='To the records custodian at '+office+',\n\nUnder '+order.name+', I request existing records about '+project+' for '+dates+'. '+
     'Please include '+checklist+'. I prefer searchable electronic copies in their existing formats.\n\n'+order.terms+' '+
     'Please list the legal grounds for each withholding, release reasonably separable material and explain the available review process. '+
     'If you need more detail to locate these records, please contact me.\n\nThank you.';
   html(heading,'<h2>Draft letter</h2><div id="letter"></div>'+source(order.source,order.name)+'<p>'+directions+'</p>');
   text('letter',msg);publish(msg+'\n\n'+order.source);$('letterfile').disabled=false
 }
 function changeOffice(){$('office').value='';draw()}
 function offices(){
   const v=$('code').value;
   const matches=d.offices.filter(x=>(x==='Federal EPA/USACE/FERC')===(v==='FED')&&(x==='EU/UK EIR')===['EU','UK'].includes(v));
   html('agency',matches.map(x=>'<option>'+esc(x)+'</option>').join(''));changeOffice()
 }
 for(const k of ['office','dates','project'])$(k).oninput=draw;
 click('letterfile',()=>{
   if($('letterfile').disabled)return;
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([renderText],{type:'text/plain'}));a.download='records-request-draft.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
 });
 fill('code',hash.get('code')||'FED');$('code').onchange=offices;$('agency').onchange=changeOffice;offices();
}
publish('');
const go={'/legal/global-compliance':()=>window.efficiencyStudy({$,d,pair,select,esc,html,text,count,stats,copy,click}),'/tools/permit-physics':permit,'/legal/covenants':terms,'/legal/dockets':dockets,'/legal/foia':letter};
go[d.page]();
};
