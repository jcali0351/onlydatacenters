'use strict';
window.ODCRegional=({$,d,field,fmt,text,html,stats,esc,link,click,copy,query,reduced})=>{
 const key=d.key,is=k=>key===k,keys=Object.keys(d.fields);
 const grid=is('grid-cascade'),rack=is('800v-sst'),fiber=is('scale-across');
 const defaults=Object.fromEntries(keys.map(k=>[k,d.fields[k][1]]));
 const opt={
  'grid-cascade':[['65 J buffer',{storage:65}],['400 J buffer',{storage:400}],['Reactive support',{support:80}]],
  'scale-across':[['Metro',{km:40,spans:1}],['Regional',{km:460,spans:7}],['Long haul',{km:1690,spans:24}]],
  '800v-sst':[['Flow stopped',{flow:0}],['Cooling restored',{flow:5}],['High density',{kw:600,chips:432,water:90,flow:0}]],
  'frontier-arbitrage':[['Grid today',{wait:0}],['Eight-year wait',{wait:8}],['Lower launch price',{launch:25}]]
 };
 const preset=opt[key];
 const suggestions=fiber?`<div id="pick"><h2>Measure a link</h2>
   <label>From<input id="from" list="from-list" type="text" autocomplete="off"></label><datalist id="from-list"></datalist>
   <label>To<input id="to" list="to-list" type="text" autocomplete="off"></label><datalist id="to-list"></datalist>
   <button id="measure">Use distance × 1.3</button><p id="distance" role="status">Loading locations…</p></div>`:'';
 const control=([k,[label,value,lo,hi,step]])=>field(k,label,value,lo,hi,step);
 html('view',`<div class="switches">`+d.index.slice(0,4).map(([title,url])=>`<a href="${url}" ${url===d.page?'aria-current="page"':''}>${esc(title)}</a>`).join('')+`</div>
  <div class="workspace">
   <section class="instrument">
     <div class="sim-top"><span>${grid?'Modeled traces · 1 ms steps':'Interactive study'}</span><div>${preset.map(([name],i)=>`<button id="preset${i}">${name}</button>`).join('')}</div></div>
     <div id="summary" tabindex="-1" aria-live="polite"></div>
     <div id="plot" aria-busy="true"></div>
     <div id="scrub" hidden><label>Inspect <output id="cursorVal" for="cursor"></output><input id="cursor" type="range" data-unit="" min="0" max="1000" value="140"></label><div id="reading"></div></div>
     <div id="headline"></div>
     <div id="inputs-print"></div>
   </section>
   <aside class="wb-rail">
    <h2>Scenario inputs</h2><div id="parameters">${Object.entries(d.fields).map(control).join('')}</div>
    <div id="ops"><button id="reset">Reset</button><button id="share">Copy link</button><button id="paper">Print</button></div>
    <p id="status" role="status">Calculating…</p>
    ${suggestions}
    <button id="review">See results ↑</button>
   </aside>
  </div><section id="guide"></section>`);
 const path=(points,stroke)=>`<polyline class="trace" points="${points}" pathLength="1" stroke="var(--${stroke})" fill="none" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
 const label=(x,y,msg,color='dim',anchor='start',size=12)=>`<text x="${x}" y="${y}" fill="var(--${color})" font-size="${size}" text-anchor="${anchor}">${esc(msg)}</text>`;
 const line=(x,y,X,Y,stroke='rule',attr='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="var(--${stroke})" ${attr}/>`;
 const box=(x,y,w,h,color,extra='')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${h}" fill="var(--${color})" ${extra}/>`;
 const svg=(w,h,title,s)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">${s}</svg>`;
 let worker,request=0,timer,last,width,inspect,siteRows=[],controller;
 if(grid){
   worker=new Worker('/wave9/grid-rk4-worker.js');
   worker.onmessage=e=>{if(request===e.data.seq)render(current(),e.data.result)};
   worker.onerror=()=>fail('The simulation could not start. Reload to try again.')
 }
 function fail(message){
   if(rack){$('plot').odcThermal=null;document.dispatchEvent(new Event('odc:thermal'))}
   last=null;inspect=null;$('plot').setAttribute('aria-busy','false');$('scrub').hidden=true;
   for(const id of ['summary','plot','headline','inputs-print'])text(id,'');
   text('status',message);text('headline',message);
   $('paper').disabled=$('share').disabled=true
 }
 function sweep(w,series,rows,seconds,description){
   const left=13,right=w-15,span=right-left,h=w<520?95:108,top=11,bottom=h*rows.length+top;
   let s='';
   for(let i=0;i<=6;i++){
     const x=left+span*i/6;
     s+=line(x,top,x,bottom)+label(x,bottom+21,fmt(seconds*i/6)+'s','dim',i===0?'start':i===6?'end':'middle',11)
   }
   let labels=[];
   rows.forEach(([title,unit,precision,ink,get,base,marker],i)=>{
     const y=top+i*h,values=series.map(get);
     const lo=Math.min(...values,base,marker??base),hi=Math.max(...values,base,marker??base);
     const scale=x=>y+h-12-(x-lo)/(hi-lo||1)*(h-47);
     const pts=values.map((v,index)=>`${(left+span*index/(values.length-1)).toFixed(2)},${scale(v).toFixed(2)}`).join(' ');
     s+=box(left,y,span,23,'plot')+label(left,y+16,title,'fg')+label(right,y+16,fmt(lo,precision)+' – '+fmt(hi,precision)+' '+unit,ink,'end',11);
     s+=line(left,scale(base),right,scale(base),'rule','stroke-dasharray="3 4"');
     if(marker!=null)s+=line(left,scale(marker),right,scale(marker),'return','stroke-dasharray="7 4"');
     s+=path(pts,ink);
     labels.push([title,unit,precision,ink,values,scale])
   });
   s+=`<g id="probe"></g>`;
   $('scrub').hidden=false;
   inspect=()=>{
      const pct=+$('cursor').value/1000,index=Math.round(pct*(series.length-1)),x=left+span*index/(series.length-1);
      if(rack){
        const [seconds,junction,coolant]=series[index];
        $('plot').odcThermal={kw:+$('kw').value,inlet:+$('inlet').value,seconds,junction,coolant};
        document.dispatchEvent(new Event('odc:thermal'));
      }
      text('cursorVal',fmt(series[index][0]/(grid?1000:1),grid?3:1)+' s');
      html('probe',rows.map((_,i)=>line(x,top+i*h+25,x,top+(i+1)*h,'fg')).join('')+labels.map(([,,,color,values,scale])=>`<circle cx="${x}" cy="${scale(values[index])}" r="4" fill="var(--${color})" stroke="var(--plot)"/>`).join(''));
      html('reading',labels.map(([title,unit,n,color,values])=>`<span>${esc(title)} <b style="color:var(--${color})">${fmt(values[index],n)} ${unit}</b></span>`).join(''))
   };
   return svg(w,bottom+35,description,s)
 }
 function cascade(v,r,w){
   const rows=[[0,60,1,0,0]];
   for(let i=0;i<r.samples.length;i++){
     const [ms,hz,pu,lost]=r.samples[i];
     const rocof=(hz-(i?r.samples[i-1][1]:60))*1000;
     rows.push([ms,hz,pu,lost,rocof])
   }
   const total=r.first+r.second;
   const cite=name=>link(d.reference.sources[name],name);
   const graph=sweep(w,rows,[
     ['Bus voltage','pu',3,'accent',a=>a[2],1],
     ['Frequency','Hz',3,'cool',a=>a[1],60],
     ['Rate of change','Hz/s',2,'return',a=>a[4],0],
     ['Load transferred','MW',0,'accent',a=>a[3],0]],6,'Voltage, frequency, frequency slope and transfer to backup over six seconds');
   return {
    graph,metrics:[['First transfer',r.first,0,' MW'],['Second transfer',r.second,0,' MW'],['Buffer time',r.hold,1,' ms'],['Peak frequency',r.peak_hz,3,' Hz']],
    headline:total===0?'The input values stay within the example ride-through limits. No load transfers in this case.':`${fmt(total)} MW moves to backup. ${r.second?'The modeled rebound triggers a second transfer.':'The rebound stays below the second threshold.'} Peak voltage reaches ${fmt(r.max_pu,3)} pu.`,
    title:'What happens when a campus leaves the grid?',
    notes:`<p>A transfer can keep servers running while suddenly removing demand from the grid. In this exercise a dip begins at 0.5 seconds. Drag the time control past ${fmt(r.clear/1000,3)} seconds to see the modeled rebound. Try more stored energy, then compare reactive support.</p>
    <p>One per unit (pu) represents normal voltage. The first transfer needs a dip below 0.75 pu lasting beyond the buffer plus 80 ms. A modeled rebound above 1.15 pu for over 100 ms triggers the second group. The two groups reconnect at fixed times.</p>
    <h3>Northern Virginia · July 22, 2026</h3>
    <p>The ${cite('PJM event review')} describes two transfers of 2,970 MW and 1,099 MW. These add up to 4,069 MW. The same account puts the overall reduction near 3,800 MW. The ${cite('NERC paper, page 13')} reports about 3,900 MW. The published figures differ.</p>
    <p>The starting case uses the sum of the two steps and a rounded 73% initial share. Voltage, timing and recovery are assumptions. Every curve here comes from the model. No measured waveform is plotted.</p>
    <p>Read the proposed requirements in ${cite('PJM filing ER27-522')} and follow ${cite('NERC project 2026-03')}. For comparison, ${cite('ERCOT NOGRR282')} covers large computational loads in Texas. ${cite('NERC PRC-029-2')} covers inverter-based resources.</p>
    <p class="eng">Fourth-order Runge–Kutta integration at 1 ms. Example system base 100 GVA, frequency 60 Hz, power factor 0.95, governor time constant 0.5 s and 5% droop. Simplified voltage sensitivity, fixed restoration and no network topology. These inputs cannot establish ride-through compliance.</p>`
   }
 }
 function optical(v,r,w){
   const a=34,b=w-34,span=b-a;
   let panel=label(15,28,'Signal path · '+fmt(v.km)+' km','fg')+label(w-15,28,fmt(v.spans)+' spans','accent','end');
   for(let p=0;p<5;p++){
     const y=70+p*18;
     panel+=line(a,y,b,y,'rule');
     panel+=`<path class="signal" d="M${a} ${y}H${b}" stroke="var(--${p%2?'cool':'accent'})" stroke-dasharray="16 40" stroke-width="2.5" style="animation-delay:${-.18*p}s"/>`
   }
   for(let i=0;i<=v.spans;i++){
     const x=a+span*i/v.spans;
     if(i===0||i===v.spans){
       panel+=box(x-14,55,28,102,'accent','rx="3"');
       for(let n=0;n<7;n++)panel+=box(x-11,60+n*13,22,10,'plot','rx="1"');
     }else panel+=line(x,53,x,158,'dim')
   }
   panel+=label(a,181,'A','dim','middle')+label(b,181,'B','dim','middle');
   const payload=r.headroom_bytes/1e6,scale=Math.max(v.buffer,payload,1);
   for(const [idx,n,value,c] of [[0,'2.5 × bandwidth delay',payload,'accent'],[1,'Buffer available',v.buffer,'cool']]){
     const y=215+idx*55;
     panel+=label(16,y,n,'fg')+label(w-16,y,fmt(value,1)+' MB',c,'end')+box(16,y+11,w-32,10,'rule')+box(16,y+11,(w-32)*value/scale,10,c,'class="extend"')
   }
   const q=r.utilization_factor;
   panel+=label(16,335,'Compute share','fg')+label(w-16,335,fmt(q*100,2)+'%','cool','end')+box(16,348,w-32,16,'return')+box(16,348,q*(w-32),16,'cool','class="extend"');
   return {graph:svg(w,389,'Fiber spans, memory buffer and compute share of a synchronous training step',panel),
     metrics:[['Round trip',r.rtt_ms,3,' ms'],['Capacity',r.capacity_tbps,1,' Tb/s'],['Sync time',r.allreduce_ms,2,' ms'],['OSNR margin',r.margin_db,1,' dB']],
     headline:`The ${fmt(v.buffer)} MB buffer ${v.buffer>=payload?'covers':'falls short of'} the ${fmt(payload,1)} MB headroom target. ${r.margin_db<0?'The illustrative optical margin is negative. Explore shorter spans.':'The optical margin is a first-pass estimate.'}`,
     title:'What costs more time than the distance itself?',
     notes:`<p>One step spends ${fmt(v.compute)} ms computing and ${fmt(r.allreduce_ms,2)} ms synchronizing two-byte parameters around a ring. The estimate assumes 92% link utilization with equal hops and no overlap between computation and communication.</p>
     <p>Choose any two atlas entries for a straight-line estimate with an adjustable distance. A factor of 1.3 represents an indirect path. The map does not verify that a fiber route exists. One-way signal delay adds 12 µs for switching and error correction.</p>
     <p class="eng">The example noise budget uses a 5 dB noise figure, 0 dBm launch, 3 dB margin per span, and a 58 dB reference offset. Estimated loss per span is ${fmt(r.span_loss_db,2)} dB. Illustrative thresholds are 22.5 and 26.8 dB by line rate. The simulation excludes nonlinear impairments and vendor-specific limits.</p>
     <p>Fiber characteristics · ${link('https://www.itu.int/itu-t/recommendations/rec.aspx?lang=en&rec=16060','ITU-T G.652')}. Scenario assumptions are editable. A measured link budget is required for design.</p>`}
 }

 function power(v,r,w){
   const {ac,dc,heat,load}=r;
   let p=label(15,25,'Input → chips','fg')+label(w-15,25,'Conversion loss','dim','end');
   const max=Math.max(ac.input_kw,dc.input_kw,...r.stages.map(v=>v.input_kw));
   for(const [n,title,branch,ink] of [[0,'AC',ac,'accent'],[1,'Sidecar',r.stages[0],'accent'],[2,'Row',r.stages[1],'cool'],[3,'800 V DC',dc,'cool']]){
     const y=49+n*69,len=w-32;
     p+=label(16,y+4,title+' · '+fmt(branch.input_kw,1)+' kW','fg')+label(w-16,y+4,fmt(branch.input_kw-v.kw,1)+' kW','return','end');
     p+=box(16,y+14,len*branch.input_kw/max,22,'return')+box(16,y+14,len*v.kw/max,22,ink,'class="extend"')
   }
   const graph=svg(w,320,'Four input bars split into chip power and conversion losses',p)+
     sweep(w,heat.profiles,[['Junction','°C',1,'accent',a=>a[1],v.inlet,v.limit],['Coolant','°C',1,'cool',a=>a[2],v.inlet]],30,'Junction and coolant temperatures during a thirty second flow test');
   const hit=heat.threshold_seconds;
   const first=hit===null?'The junction stays below the marker for the full 30 seconds.':hit===0?'The junction starts at or above the marker.':`The junction crosses ${fmt(v.limit)} °C after ${fmt(hit,2)} seconds.`;
   return {graph,metrics:[['DC input reduction',ac.input_kw-dc.input_kw,2,' kW'],['Buffer time',dc.hold_ms,1,' ms'],['Initial junction',heat.profiles[0][1],1,' °C'],['End coolant',heat.coolant_c,1,' °C']],
    headline:first+' The dashed orange line marks the selected temperature. The simulation keeps power constant after the crossing.',
    title:'Where does the heat go?',
    notes:`<p>The conversion efficiencies are assumptions. All four paths deliver the same ${fmt(v.kw)} kW to the chips. Change either efficiency to test how much additional power is lost upstream. The default AC, sidecar, row and DC efficiencies of 82%, 85.1%, 86.3% and 87.4% are scenario assumptions. Read ${link('https://developer.nvidia.com/blog/building-the-800-vdc-ecosystem-for-efficient-scalable-ai-factories/','NVIDIA’s 800 V architecture overview')} for background.</p>
    <p>The thermal example uses a well-mixed loop, constant chip power and one thermal resistance per chip. It excludes throttling, shutdown and room cooling. A temperature marker is an observation point, never a safe operating time.</p>
    <p>Physical scale · ${fmt(v.mass)} kg across ${fmt(v.width/1000,2)} × ${fmt(v.depth/1000,2)} m averages ${fmt(load.kg_m2)} kg/m². With four equally loaded feet, the nominal force per foot is ${fmt(load.foot_n/1000,2)} kN. A floor rating requires structural review.</p>
    <p>Temperature markers · 85 °C ${heat.at85_s===null?'not reached':fmt(heat.at85_s,2)+' s'} · 105 °C ${heat.at105_s===null?'not reached':fmt(heat.at105_s,2)+' s'}. Actual protection settings vary by device.</p>
    <p class="eng">Illustrative interior punching shear term · ${fmt(load.illustrative_term_n/1000,1)} kN. Assumes a 150 mm square pad and effective depth 40 mm below the nominal thickness. Ignores edges, joints, reinforcement, size effects and openings. This exercise cannot establish a safe load or code compliance.</p>
    <p class="eng">Initial chip dissipation ${fmt(v.kw*1000/v.chips)} W each, thermal resistance 0.025 K/W, heat capacity 120 J/K and water heat capacity 4,180 J/(kg·K). Time step 10 ms with a fourth-order integrator. Buffer time equals stored joules per rack divided by chip power.</p>`}
 }
 function finance(v,r,w){
   let p=label(14,24,'Discounted value · $M','fg')+label(w-14,24,'10 years','dim','end');
   const names={grid:'Grid',federation:'Linked',gas:'Gas',nuclear:'Nuclear',orbit:'Orbital'};
   const rows=Object.entries(r.paths).filter(([k])=>k!=='orbit').map(([k,q])=>[k,q.npv/1e6]).sort((a,b)=>b[1]-a[1]);
   const vals=rows.map(x=>x[1]),lo=Math.min(0,...vals),hi=Math.max(0,...vals);
   const scale=n=>83+(w-183)*(n-lo)/(hi-lo||1);
   p+=line(scale(0),39,scale(0),230,'dim');
   rows.forEach(([k,n],i)=>{
     const y=51+46*i,ink=n<0?'return':k==='grid'?'accent':'cool';
     p+=label(14,y+9,names[k],'fg')+box(Math.min(scale(0),scale(n)),y-5,Math.abs(scale(n)-scale(0)),19,ink,'class="extend"')+label(w-14,y+9,fmt(n,1),ink,'end')
   });
   p+=label(14,268,'Orbit lesson · launch parity ($/kg)','fg');
   const min=Math.min(0,...r.curve),max=Math.max(v.launch,1,...r.curve);
   const x=i=>60+(w-83)*i/10,y=n=>418-125*(n-min)/(max-min);
   for(const num of [min,max])p+=line(60,y(num),w-22,y(num))+label(53,y(num)+4,fmt(num),'dim','end',10);
   p+=line(60,y(0),w-22,y(0),'dim')+line(60,y(v.launch),w-22,y(v.launch),'return','stroke-dasharray="5 3"');
   p+=path(r.curve.map((m,i)=>x(i)+','+y(m)).join(' '),'cool');
   p+=`<circle cx="${x(v.wait)}" cy="${y(r.crossover_per_kg)}" r="6" fill="var(--cool)"/>`;
   for(let i=0;i<=10;i+=2)p+=label(x(i),442,i+'y','dim','middle');
   const parity=r.crossover_per_kg;
   return {graph:svg(w,461,'Four ground scenarios with a separate orbital versus grid launch price at parity as the waiting period changes',p),
    metrics:[['Grid NPV',r.paths.grid.npv/1e6,1,'M','$'],['Linked NPV',r.paths.federation.npv/1e6,1,'M','$'],['Launch mass',r.kg/1000,0,' t'],['Radiator area',r.thermal.radiator_m2,0,' m²']],
    headline:parity<0?'The orbital case trails the grid case even at zero launch cost.':`At ${fmt(v.wait,1)} years of grid delay, the two cases break even at $${fmt(parity,2)} per kilogram. The dashed line shows your launch price.`,
    title:'What would have to change for orbit to compete?',
    notes:`<p>The curve compares the launch price that makes orbital and grid net present values equal across grid wait times. Points below zero would require a subsidy. The orbital example assigns ${fmt(r.thermal.solar_m2)} m² of solar collection and ${fmt(r.thermal.radiator_m2)} m² of two-sided radiators.</p>
    <p>All five scenarios use 90% utilization and the same ten-year window, including delays. The model omits taxes, financing, replacement hardware, downtime and terminal value. Costs and revenues are editable illustrations.</p>
    <details open><summary>Cost assumptions</summary><table><thead><tr><th>Case</th><th>$/MW<br>millions</th><th>Delay<br>years</th><th>$/MWh</th><th>Output</th></tr></thead>
    <tbody>${[['Grid',12,v.wait,10*v.kwh,100],['Linked',14,2,90,90],['Gas',17,3,105,100],['Nuclear',25,7,75,100],['Orbital',24,2,0,85]].map(row=>'<tr>'+row.map((x,i)=>'<td>'+(i?fmt(x,i===2?1:0):x)+(i===4?'%':'')+'</td>').join('')+'</tr>').join('')}</tbody></table></details>
    <p class="eng">The orbital example adds launch cost at year zero. Radiators assume emissivity 0.88 and a 250 K sink. Arrays weigh 2 kg/m² and deliver 28% efficiency with 93% bus efficiency and a 10% eclipse fraction. Hardware mass excludes structures and batteries. Background · ${link('https://ntrs.nasa.gov/citations/20230001953','NASA thermal design notes')}.</p>`}
 }
 function current(){return Object.fromEntries(keys.map(k=>[k,+$(k).value]))}
 function render(v,result){
   last=[v,result];
   inspect=null;
   const w=Math.max(290,Math.min(855,$('plot').clientWidth));
   width=w;
   const output=(grid?cascade:rack?power:fiber?optical:finance)(v,result,w);
   html('plot',output.graph);if(inspect)inspect();
   html('summary',stats(output.metrics));
   text('headline',output.headline);
   html('guide','<h2>'+esc(output.title)+'</h2><div>'+output.notes+'</div>');
   html('inputs-print',keys.map(k=>esc(d.fields[k][0])+' '+v[k]).join(' · '));
   $('plot').setAttribute('aria-busy','false');text('status','');
   $('paper').disabled=$('share').disabled=false
 }
 function run(){
   const seq=++request;
   controller?.abort();clearTimeout(timer);
   const bad=keys.find(k=>!$(k).checkValidity());
   if(bad){fail('Check '+d.fields[bad][0]+'.');return}
   const inputs=current();
   if(rack){$('plot').odcThermal=null;document.dispatchEvent(new Event('odc:thermal'))}
   $('plot').setAttribute('aria-busy','true');text('status','Updating…');
   $('paper').disabled=$('share').disabled=true;
   timer=setTimeout(async()=>{
     if(grid){worker.postMessage({seq,inputs});return}
     controller=new AbortController();
     try{
       const response=await fetch('/api/v1/twin/lab/'+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(inputs),signal:controller.signal});
       if(!response.ok)throw Error();
       const data=await response.json();
       if(seq===request)render(inputs,data)
     }catch(e){if(seq===request)fail('The calculation failed. Check the values or try again.')}
   },100)
 }
 function apply(changes){
   for(const k of keys)if(k in changes)$(k).value=changes[k];
   if(fiber&&'km' in changes)text('distance','Path length is an example. Pick two locations to estimate another.');
   run()
 }
 $('parameters').oninput=e=>{if(e.target.id==='km')text('distance','Using your distance.');run()};
 $('cursor').oninput=()=>inspect?.();
 $('plot').onpointerdown=e=>{
    if(!inspect)return;
    const area=$('plot').lastElementChild.getBoundingClientRect();
    if(e.clientY<area.top)return;
    $('cursor').value=1000*(e.clientX-area.left-13)/(area.width-28);inspect()
 };
 preset.forEach(([,changes],i)=>click('preset'+i,()=>apply(changes)));
 click('reset',()=>apply(defaults));
 click('review',()=>$('summary').focus());
 click('paper',()=>window.print());
 click('share',()=>copy(location.origin+d.page+'?'+new URLSearchParams(current())));
 new ResizeObserver(()=>{if(last&&$('plot').getAttribute('aria-busy')==='false'&&width!==Math.max(290,Math.min(855,$('plot').clientWidth)))render(...last)}).observe($('plot'));
 async function locations(){
   $('measure').disabled=true;
   try{
     const result=await fetch('/api/v1/twin/sites');if(!result.ok)throw Error();
     siteRows=(await result.json()).map(([id,n,lat,lon,facility])=>({facility,label:n+' · #'+id,lat,lon}));
     for(const id of ['from','to']){
       const show=()=>{
         const q=$(id).value.trim().toLowerCase();
         html(id+'-list',siteRows.filter(s=>s.label.toLowerCase().includes(q)).slice(0,25).map(s=>'<option value="'+esc(s.label)+'"></option>').join(''))
       };
       $(id).oninput=show;show()
     }
     text('distance',fmt(siteRows.length)+' locations. Type a city or facility, then select a match.');
     $('measure').disabled=false;
     click('measure',()=>{
       const [a,b]=['from','to'].map(id=>siteRows.find(s=>s.label===$(id).value));
       if(!a||!b||a===b){text('distance','Choose two different matches from the lists.');return}
       const rad=Math.PI/180,h=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;
       const direct=12742*Math.asin(Math.sqrt(Math.min(1,h))),km=Math.round(direct*1.3);
       if(km<1||km>3000){text('distance','Outside this model’s 1–3,000 km range. The inputs are unchanged.');return}
       apply({km,spans:Math.ceil(km/80)});
       text('distance',fmt(direct,1)+' km direct · '+fmt(km)+' km with detour. Assumed spans up to 80 km.')
     })
   }catch{text('distance','Location search is unavailable. Enter distance directly.')}
 }
 for(const k of keys){
    if(query.has(k)){
      $(k).value=query.get(k);
      if(!$(k).checkValidity())$(k).value=defaults[k]
    }
 }
 if(d.parts?.length){
  const div=document.createElement('div');
  div.innerHTML='<label>Catalog reference<select id="reference"><option value="">Select a part</option>'+d.parts.map(x=>'<option value="'+esc(x.slug)+'">'+esc(x.name)+'</option>').join('')+'</select></label><p id="basis-note"></p>';
  $('parameters').before(div);
  $('reference').onchange=()=>{
    const item=d.parts.find(x=>x.slug===$('reference').value);
    if(!item){text('basis-note','');return}
    if(rack)apply({kw:Math.round(item.kw),...(item.mass?{mass:Math.round(item.mass)}:{})});
    if(fiber)apply({gbps:800});
    html('basis-note','<a href="/tech/hardware/'+item.slug+'">Inspect part ↗</a> · '+(rack?'Rack scenario copied as a load estimate. Check chip count, power split, mass and dimensions.':'Rated reach '+fmt(item.reach)+' m. Only the rate is copied. An amplified route needs its own optical design.'));
  }
 }
 const ready=fiber?locations():Promise.resolve();
 document.addEventListener('odc:workbench-load',event=>{
   if(!fiber&&!rack)return;
   const {gear,site,scenario}=event.detail.state;
   event.detail.apply(async()=>{
     const changes=[];
     const match=d.parts?.find(item=>gear?.sku_ids?.includes(item.slug));
     if(match&&$('reference')){
       $('reference').value=match.slug;
       $('reference').dispatchEvent(new Event('change'));
       changes.push(rack?'rack estimate from '+match.name:'800 Gb/s from '+match.name);
     }else if(rack){
       const kw=scenario?.rack_kw??gear?.rack_kw;
       if(kw>=40&&kw<=650){
         if($('reference'))$('reference').value='';
         apply({kw:Math.round(kw)});
         changes.push('rack load '+Math.round(kw)+' kW'+(kw!==Math.round(kw)?' (rounded)':''));
       }
     }
     if(fiber&&site){
       await ready;
       const start=siteRows.find(s=>s.facility===site.facility_id);
       if(start){
         $('from').value=start.label;
         $('from').dispatchEvent(new Event('input',{bubbles:true}));
         changes.push('start at '+site.name+' · choose a destination to calculate distance');
       }
     }
     return changes.join(' · ')||(rack?'Pin one rack between 40 and 650 kW to set the load.':'Pin a site or an 800 Gb/s optical reference.');
   });
 });
 run()
};
