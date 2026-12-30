'use strict';
window.efficiencyStudy=({$,d,pair,select,esc,html,text,count,stats,copy,click})=>{
 const init=d.metrics,controls=Object.keys(init);
 const labels={
    it_kw:'Installed IT (kW)',facility_mwh:'Facility (MWh)',it_mwh:'IT (MWh)',potable_m3:'Potable (m³)',
    reclaimed_m3:'Reclaimed (m³)',renewable_mwh:'Renewable (MWh)',reuse_mwh:'Heat reused (MWh)',
    floor_m2:'Floor area (m²)',commissioned:'Service start',as_of:'Study date',connection_kw:'Connection (kW)',
    rated_thermal_input_kw:'Thermal input (kW)',renewable_electricity_fraction:'Renewable share of electricity (0–1)'};
 const input=k=>'<label>'+labels[k]+'<input id="'+k+'" type="'+(typeof init[k]==='string'?'date':'number" min="0" step="any')+'" '+
  (init[k]==null?'placeholder="Unknown"':'required value="'+init[k]+'"')+'></label>';
 html('inputs','<h2>Annual totals</h2>'+pair(input('commissioned'),input('as_of'))+
   pair(input('it_kw'),input('floor_m2'))+pair(input('facility_mwh'),input('it_mwh'))+
   pair(input('potable_m3'),input('reclaimed_m3'))+pair(input('renewable_mwh'),input('reuse_mwh'))+
   input('connection_kw')+input('rated_thermal_input_kw')+input('renewable_electricity_fraction')+
   '<p>Use the same twelve months for every energy and water reading. Leave missing optional values blank.</p>');
 html('case-output','<h2>Efficiency indicators</h2><div id="indicators"></div>'+
    '<div class="row"><button id="csv">Export CSV</button><button id="json">Export JSON</button></div>'+
    '<h2>Compare source documents</h2><p>These references cover different types of rules. Check status, jurisdiction and effective dates individually.</p>'+
    '<div class="statutes">'+d.matrix.map(r=>'<section><small>'+esc(r.code)+'</small><a href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(r.reference)+' ↗</a><p>'+esc(r.scope)+'</p></section>').join('')+'</div>');
 let result,task,seq=0;
 const options=['save','paper','json','csv'];
 const label=b=>b===null?'Insufficient inputs':b?'Above or at size screen':'Below size screen';
 const gauge=(name,n)=>'<div class="meter7"><strong>'+name+'</strong><div class="loadbar"><i style="width:'+100*Math.min(1,n)+'%"></i></div><span>'+count(100*n,1,'%')+'</span></div>';
 const yn=b=>b==null?'Unassessed':b?'Meets target':'Outside target';
 const cite=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(title)+' ↗</a><span class="print-data">'+esc(url)+'</span>';
 function render(x,v){
   result={inputs:x,study:v};
   for(const k of options)$(k).disabled=false;
   const g=v.de;
   html('indicators',stats([['PUE',v.pue,3],['WUE · L/kWh',v.wue_l_kwh,3],['ERF',v.erf,3],['REF',v.ref,3]])+
    gauge('IT share',1/v.pue)+gauge('Heat reused',v.erf)+gauge('Renewable energy',v.ref)+
    '<h3>EU reporting screen</h3><p>Installed IT · '+label(v.eu_reporting_size)+'<br>Thermal input · '+
      (v.eu_waste_heat_review===null?'Unknown':v.eu_waste_heat_review?'Above the review threshold':'At or below the review threshold')+'</p>'+
    cite(v.source_url,'Reporting indicators')+' · '+cite('https://eur-lex.europa.eu/eli/dir/2023/1791/oj/eng','Directive 2023/1791')+
    '<h3>German design screen</h3><p>Connection · '+label(g.meets_connection_size)+
     (g.performance_due?' · Performance date '+esc(g.performance_due):'')+'</p>'+
     '<p>PUE '+(g.pue_limit??'—')+' · '+yn(g.pue_target_met)+'<br>Energy reuse '+(g.erf_target===null?'—':Math.round(100*g.erf_target)+'%')+
     ' · '+yn(g.erf_target_met)+'<br>Electricity procurement · '+yn(g.electricity_target_met)+'</p>'+
     cite(g.source_url,'EnEfG § 11')+'<p>'+esc(v.note)+'</p><p>'+esc(v.scope)+'</p>'+
     '<p class="print-data">'+controls.map(k=>labels[k]+' '+esc(x[k]??'unknown')).join(' · ')+'</p>');
   text('status','')
 }
 function go(){
   const n=++seq;clearTimeout(task);
   for(const k of options)$(k).disabled=true;
   const x={};
   for(const k of controls){
     if(!$(k).checkValidity()){text('status','Check '+labels[k]);return}
     x[k]=$(k).value===''?null:typeof init[k]==='string'?$(k).value:+$(k).value;
   }
   text('status','Updating indicators…');
   task=setTimeout(async()=>{
     try{
       const response=await fetch('/api/v1/legal/global-compliance',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)});
       if(!response.ok)throw Error();
       const v=await response.json();if(n===seq)render(x,v)
     }catch{if(n===seq)text('status','Review dates and totals. No component may exceed the facility energy. Last calculation shown.')}
   },180)
 }
 function csv(){
   const rows=[['Indicator','Value'],...Object.entries(result.inputs),...Object.entries(result.study).filter(([k])=>k!=='de'),
      ...Object.entries(result.study.de).map(([k,v])=>['DE '+k,v])];
   return rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 }
 function file(data,type){
    const b=document.createElement('a');
    b.href=URL.createObjectURL(new Blob([data],{type:type==='json'?'application/json':'text/csv'}));
    b.download='efficiency-study.'+type;b.click();setTimeout(()=>URL.revokeObjectURL(b.href),1400)
 }
 $('inputs').oninput=go;
 click('csv',()=>file(csv(),'csv'));click('json',()=>file(JSON.stringify(result,null,2),'json'));
 click('save',()=>copy(csv()));click('paper',()=>window.print());
 render(init,d.indicators)
};
