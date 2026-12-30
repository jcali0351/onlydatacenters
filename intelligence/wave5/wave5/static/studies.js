globalThis.ODCRegional=function(ui){
'use strict';
const {$,all,d,M,root,esc,query,reduced,fmt,select,range,field,val,pair,grid,text,html,title,click,count,stats,track,refs,link,canvas,notify,copy,animate,plot,hit,loop,world,setRepaint}=ui;
const unique=values=>Array.from(new Set(values));
const city=r=>r.name+' · '+(r.state||r.country||r.cc);
const find=(items,id,field='id')=>items.find(i=>i[field]===id)||items[0];
const stateName={ACTIVE_HALT:'Permit or review pause',LOCAL_BALLOT:'Local vote',CONDITIONAL_RULE:'Conditions',PROPOSED:'Proposed',REVIEW:'Review',OPEN:'Open',SCHEDULED:'Scheduled',TAX_FREEZE:'Tax freeze'};
const types={NUCLEAR_EXISTING:'Nuclear sites',NUCLEAR_RESTART:'Restart projects',SMR_CORRIDOR:'Advanced reactors',BTM_GAS:'On-site gas',CURTAILMENT_ZONE:'Transmission study'};
const cite=(r,label='Read source')=>link(r.source_url,label);
const lonlat=(x,y)=>[x*Math.PI/180,y*Math.PI/180];
function km(a,b){
 const [x,y]=lonlat(a.lon,a.lat),[u,v]=lonlat(b.lon,b.lat);
 return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((v-y)/2)**2+Math.cos(y)*Math.cos(v)*Math.sin((u-x)/2)**2)))
}
function distanceList(rows,limit=10){
 return `<ul class="wb-row-note">${rows.slice(0,limit).map(([s,v])=>`<li class="wb-line"><a href="/intel/globe?id=${encodeURIComponent(s.id)}">${esc(s.name)}</a><span class="wb-copy">${esc(v)}</span></li>`).join('')||'<li>No atlas sites in range</li>'}</ul>`
}
function usMap(id,rows,selected,choose,radius){
 const el=$(id),borders=globalThis.ODCContinentalUS;
 const rad=Math.PI/180,n=.60290277,C=1.349182;
 function project([lon,lat]){
   const rho=Math.sqrt(C-2*n*Math.sin(lat*rad))/n,theta=n*(lon+96)*rad;
   return [455+962*rho*Math.sin(theta),254+962*(rho*Math.cos(theta)-1.284)]
 }
 const polygons=Object.entries(borders).map(([code,areas])=>{
   const path=new Path2D();areas.forEach(coords=>{coords.forEach((point,i)=>path[i?'lineTo':'moveTo'](...project(point)));path.closePath()});
   return [code,path]
 });
 let points=[],zoom=1;
 function draw(){
   const {ctx,colors:c,dot,rect,line,label}=plot(el),focus=selected(),list=rows();
   points=[];
   for(let i=0;i<900;i+=36)line(i,0,i,480,c.rule,.45);
   for(let i=0;i<480;i+=36)line(0,i,900,i,c.rule,.45);
   const [fx,fy]=focus?project([focus.lon,focus.lat]):[450,240];
   ctx.save();
   if(zoom>1){ctx.translate(450,240);ctx.scale(zoom,zoom);ctx.translate(-fx,-fy)}
   for(const [code,path] of polygons){
     const filtered=list.filter(r=>r.state_code===code||r.state_code+'/'+r.county_or_city===code);
     const on=focus&&((!focus.county_or_city&&focus.state_code===code)||focus.state_code+'/'+focus.county_or_city===code);
     if(code.includes('/')&&!filtered.length)continue;
     ctx.fillStyle=on?c.action:filtered.length?c.hover:c.panel;
     ctx.globalAlpha=on?.34:1;ctx.fill(path);ctx.globalAlpha=1;
     if(filtered.some(r=>(code.includes('/')||!r.county_or_city)&&(r.status==='ACTIVE_HALT'||r.status==='LOCAL_BALLOT'))){
       ctx.save();ctx.clip(path);ctx.globalAlpha=.6;
       for(let x=-500;x<1000;x+=8)line(x,0,x+480,480,c.accent,.8/Math.sqrt(zoom));ctx.restore()
     }
     ctx.strokeStyle=on?c.accent:filtered.length?c.dim:c.rule;ctx.lineWidth=(on?1.8:.85)/Math.sqrt(zoom);ctx.stroke(path)
   }
   ctx.restore();
   function screen(r){const [a,b]=project([r.lon,r.lat]);return zoom===1?[a,b]:[450+zoom*(a-fx),240+zoom*(b-fy)]}
   if(focus&&radius){
     const [x,y]=screen(focus);
     for(const s of d.sites){
       if(s.cc!=='US')continue;
       const [u,v]=screen(s);
       if(u<0||u>900||v<0||v>480)continue;
       dot(u,v,zoom===1?1.2:2.8,km(s,focus)<radius()*1.609344?c.cool:c.rule)
     }
     for(const miles of [25,50]){
       const dist=962*zoom*miles*1.609344/6371;
       ctx.beginPath();ctx.arc(x,y,dist,0,7);ctx.lineWidth=1.5;ctx.strokeStyle=miles===radius()?c.accent:c.dim;
       ctx.setLineDash(miles===radius()?[]:[3,4]);ctx.stroke();ctx.setLineDash([]);
       if(zoom>1)label(miles+' mi',x+dist+5,y+2,13)
     }
   }
   for(const r of [...list].sort((a,b)=>+(a===focus)-+(b===focus))){
     const [x,y]=screen(r);
     points.push([x,y,r]);
     const color=r===focus?c.fg:r.status==='ACTIVE_HALT'?c.return:r.status==='PROPOSED'?c.dim:r.asset_type==='SMR_CORRIDOR'?c.cool:c.accent;
     dot(x,y,6,c.bg);dot(x,y,4.2,color);
     if(r.status==='PROPOSED'||r.asset_type==='SMR_CORRIDOR')dot(x,y,2,c.bg);
     if(r===focus){
       ctx.strokeStyle=c.fg;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,10,0,7);ctx.stroke();
       const size=el.clientWidth<530?24:15;
       const price=radius&&d.prices.find(q=>q.iso_rto===r.iso_rto&&q.source_name==='BASELINE_MODEL');
       const name=(r.name||r.county_or_city||r.state_name)+(price&&el.clientWidth>580?' · $'+price.lmp_usd_mwh+'/MWh scenario':'');
       ctx.font='600 '+size+'px Inter, sans-serif';
       const width=ctx.measureText(name).width+18,a=Math.min(890-width,Math.max(10,x-width/2)),b=Math.max(40,y-46);
       rect(a,b,width,size+11,c.bg);label(name,a+9,b+size+2,size,c.fg)
     }
   }
   label(zoom===1?'CONTIGUOUS US   /   CENSUS 2024':'REGIONAL DETAIL   /   APPROXIMATE',16,25,12,c.dim)
   if(focus&&!reduced.matches){
     const [x,y]=screen(focus),a=Math.round(x*2)-90,b=Math.round(y*2)-90,base=ctx.getImageData(a,b,180,180);
     const id=el.dataset.frame=String(1+Number(el.dataset.frame||0));
     animate(p=>{
       if(el.dataset.frame!==id)return;
       ctx.putImageData(base,a,b);ctx.globalAlpha=1-p;ctx.beginPath();ctx.strokeStyle=c.accent;
       ctx.lineWidth=2;ctx.arc(x,y,13+26*p,0,7);ctx.stroke();ctx.globalAlpha=1
     },650)
   }

 }
 el.onclick=e=>{
   const [x,y]=hit(e,el);
   const p=points.map(([a,b,r])=>[Math.hypot(x-a,y-b),r]).sort((a,b)=>a[0]-b[0])[0];
   if(p&&p[0]<19){choose(p[1]);return}
   if(zoom===1){
     const ctx=el.getContext('2d');
     const code=polygons.find(([k,path])=>!k.includes('/')&&ctx.isPointInPath(path,x*2,y*2))?.[0];
     const region=rows().find(r=>r.state_code===code);if(region)choose(region)
   }
 };
 click('zoom',()=>{zoom=zoom===1?(radius?12:3.6):1;text('zoom',zoom===1?'Zoom to selection':'Show all');draw()});
 setRepaint(draw);return draw
}
const ruleLine=r=>`<article><div class="wb-line"><span class="wb-caption">${esc(r.county_or_city||r.state_name)} · ${stateName[r.status]}</span><span class="wb-copy">${r.mw_threshold_trigger===null?'See scope':fmt(r.mw_threshold_trigger,1)+' MW reference'}</span></div>
  <h3>${esc(r.bill_or_order_ref)}</h3><p class="pub">${esc(r.public_summary)}</p><p class="eng">${esc(r.engineer_summary)}</p>
  <div class="wb-line">${cite(r)}<span class="wb-copy">${r.expiration_date?'Scheduled end '+r.expiration_date:'Reviewed '+r.updated_utc.slice(0,10)}</span></div></article>`;
function policy(){
 title('See where a proposal, utility rule or local vote could affect a project. Select a state or narrow the records by size.');
 let rows=d.rules,focus=rows[0];
 html('view',`<div class="wb-bar">${select('state','Jurisdiction',[['','All covered states'],...Array.from(new Map(d.rules.map(r=>[r.state_code,r.state_name])))])}
   ${select('type','Decision',[['','All measures'],...unique(rows.map(r=>r.status)).map(t=>[t,stateName[t]])])}
   ${select('limit','Cited load threshold',[['','Any or unspecified'],['7.5','7.5 MW and up'],['10','10 MW and up'],['25','25 MW and up'],['75','75 MW and up']])}
   <button id="zoom">Zoom to selection</button></div>`+
   grid(canvas('states','Policy coverage. Filter the linked records by state and threshold.')+
    '<div class="wb-tray wb-copy">Hatching marks a statewide pause. Local records use points or county boundaries. Hollow points indicate proposals. Unmarked areas have no matching record in this sample.</div><div id="counts"></div>',
    '<span class="wb-caption">Selected record</span><div class="wb-notes" id="current"></div><div id="dates"></div>')+
   '<div class="wb-deck"><h2>Source register</h2><p class="wb-copy">A reference threshold can be one of several tests. Check exceptions and dates in each source.</p></div><div class="wb-notes" id="register"></div>');
 const draw=usMap('states',()=>rows,()=>focus,r=>{focus=r;details()});
 function details(){
   html('current',focus?ruleLine(focus):'<p>No records match. Broaden the filters.</p>');
   const events=[['TX','2027-01-12','Texas session opens','https://tlc.texas.gov/docs/legref/Dates-of-Interest.pdf'],['OR','2027-07-01','Oregon review date',d.rules.find(r=>r.id==='or-deq').source_url],
      ...rows.filter(r=>r.state_code!=='OR'&&r.expiration_date).map(r=>[r.state_code,r.expiration_date,r.county_or_city+' review',r.source_url])];
   html('dates',events.filter(([k])=>!$('state').value||$('state').value===k).map(([,date,name,url])=>{
     const days=Math.ceil((Date.parse(date)-Date.now())/86400000);
     return `<div class="wb-stamp">${link(url,name)}<p>${date} · ${days>0?count(days,0,' days'):'Check latest action'}</p>${track(Math.max(0,days),365)}</div>`
   }).join(''));
   draw()
 }
 function filter(){
   rows=d.rules.filter(r=>(!$('state').value||r.state_code===$('state').value)&&(!$('type').value||r.status===$('type').value)&&(!$('limit').value||r.mw_threshold_trigger>=+$('limit').value));
   focus=rows[0];details();
   html('counts',stats([['Records',rows.length],['States',unique(rows.map(x=>x.state_code)).length],['Proposals',rows.filter(x=>x.status==='PROPOSED').length]]));
   html('register',rows.map(r=>ruleLine(r).replace('<h3>',`<button class="wb-tiny" data-rule="${r.id}">Locate</button><h3>`)).join(''));
   all('[data-rule]').forEach(el=>el.onclick=()=>{focus=find(rows,el.dataset.rule);details();$('states').scrollIntoView({block:'center'})})
 }
 if(d.rules.some(r=>r.state_code===query.get('state')))$('state').value=query.get('state');
 $('view').onchange=filter;filter()
}
function power(){
 title('Explore plants and proposals near data centers. A radius shows geographic proximity. Interconnection rights and available power require separate checks.');
 let rows=d.assets,focus=find(rows,query.get('id')||'susquehanna-steam');
 html('view',`<div class="wb-bar">${select('kind','Project type',[['','All projects'],...Object.entries(types)])}
   ${select('plant','Plant or project',rows.map(r=>[r.id,r.name]))}${select('radius','Search radius',[[25,'25 miles'],[50,'50 miles']])}<button id="zoom">Zoom to selection</button></div>`+
    grid(canvas('plants','US power locations and nearby facilities')+'<div class="wb-tray wb-copy">Hollow marks are advanced reactor projects. Fine points show atlas sites. Distances use the marker and can differ from the actual project boundary.</div><div id="powerstats"></div>',
    '<div id="asset"></div><div id="near"></div>')+
    '<h2 id="method">Wholesale price references</h2><p class="wb-copy">NYISO publishes zonal prices. Other market values below are planning scenarios. They do not describe a project’s meter, utility contract or overnight supply.</p><div id="prices" class="wb-grid"></div>');
 const draw=usMap('plants',()=>rows,()=>focus,r=>{focus=r;update()},()=>+$('radius').value);
 function update(){
   $('plant').value=focus.id;
   const miles=+$('radius').value;
   const near=d.sites.map(s=>[s,km(focus,s)/1.609344]).filter(([,dist])=>dist<=miles).sort((a,b)=>a[1]-b[1]);
   const nearest=d.nodes.map(s=>[s,km(focus,s)/1.609344]).sort((a,b)=>a[1]-b[1])[0];
   const p=d.prices.find(r=>r.iso_rto===focus.iso_rto&&r.source_name==='BASELINE_MODEL');
   html('powerstats',stats([['Capacity reference',focus.capacity_mw??'Unknown',1,' MW'],['Nearby sites',near.length],['Market scenario',p?.lmp_usd_mwh??'—',0,'/MWh','$']]));
   html('asset',`<span class="wb-caption">${esc(focus.state_code)} · ${types[focus.asset_type]}</span><h2>${esc(focus.name)}</h2><p>${esc(focus.status)}</p>
      <p class="eng">${esc(focus.location_basis)} · ${esc(focus.iso_rto||'Market unknown')}</p><p>${cite(focus,'Source')} · <a href="/policy/moratoriums?state=${focus.state_code}">State policy (${d.rules.filter(r=>r.state_code===focus.state_code).length})</a></p>`);
   html('near',`<h3>Within ${miles} miles</h3>${distanceList(near.map(([s,d])=>[s,fmt(d,1)+' mi']))}
      <p>Nearest sampled network hub · ${esc(nearest[0].name)} (${fmt(nearest[1])} mi). Confirm dark fiber availability with a provider.</p>`);
   draw()
 }
 $('kind').onchange=()=>{
   rows=d.assets.filter(r=>!$('kind').value||r.asset_type===$('kind').value);
   html('plant',rows.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join(''));focus=rows[0];update()
 };
 $('plant').onchange=()=>{focus=find(rows,$('plant').value);update()};$('radius').onchange=update;
 html('prices',d.prices.filter(r=>r.source_name!=='BASELINE_MODEL'||!d.prices.some(z=>z.iso_rto===r.iso_rto&&z.source_name!=='BASELINE_MODEL')).map(r=>`<section><span class="wb-caption">${esc(r.iso_rto)} · ${esc(r.pricing_hub)}</span><h2>${count(r.lmp_usd_mwh,2,'/MWh','$')}</h2>${track(Math.abs(r.lmp_usd_mwh),100)}
   <p class="wb-copy">${r.source_name==='BASELINE_MODEL'?'Illustrative planning assumption':cite(r,r.stale?'Cached · NYISO':'NYISO')+' · '+r.as_of_utc.slice(0,16).replace('T',' ')+' UTC'}</p></section>`).join(''));
 update()
}


function finder(){
 title('Decide which factors matter, then compare the top three locations. Missing values sit at the midpoint. Look at coverage before choosing a site.');
 const names=['Grid wait','Power cost','Policy','Site density','Water stress','Hub distance'];
 const presets=['Frontier training','Low-latency inference','Enterprise'];
 const weights=Object.values(d.presets);
 html('view',`<div class="wb-bar">${presets.map((name,i)=>`<button id="goal${i}">${name}</button>`).join('')}
    ${select('scope','Region',[['','All locations'],['us','United States'],['other','Outside the US']])}</div>`+
    grid(canvas('radar5','Top three locations on six normalized axes')+'<div class="wb-tray" id="legend"></div><div id="top"></div>',
      '<span class="wb-caption">Relative weights</span>'+names.map((s,i)=>range('w'+i,s,weights[0][i],0,100,'')).join('')+
      '<div id="shareweights" role="status"></div>')+
    '<div id="leaders"></div>'+
    refs('<p>The score is a weighted mean of six screening factors. Higher is more favorable on all six axes. Each missing factor is set to 50. Coverage is the share of active weight supported by an input. Model assumptions count as inputs.</p><p>Grid wait uses 100 minus modeled months. Power cost uses the industrial electricity price, when available, as a proxy at 100 minus 400 times USD/kWh, floored at zero. This is distinct from the short-term prices in the <a href="/power/nuclear-btm">power atlas</a>.</p><p>A documented state pause or matched city restriction gets 20 for policy. Other cases remain unknown. Site density uses 20 × log₂(1 + site count), capped at 100, as a rough infrastructure proxy. Water uses the inverse mean stress score. Hub distance uses 100 ÷ (1 + km/250) from the nearest modeled network hub. These estimates do not establish fiber connectivity, legal clearance, local demand or the risk at a particular parcel.</p>','How each score is calculated'));
 const el=$('radar5');let ranked=[],stamp=0;
 function chart(){
   const step=++stamp;
   animate(progress=>{
     if(step!==stamp)return;
     const {ctx,colors:c,dot,line,label}=plot(el);
     const coord=(i,r)=>[450+Math.sin(i*Math.PI/3)*r,237-Math.cos(i*Math.PI/3)*r];
     const shape=points=>{
       ctx.beginPath();points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));ctx.closePath()
     };
     for(const r of [45,90,135,180]){
       shape(names.map((_,i)=>coord(i,r)));ctx.strokeStyle=c.rule;ctx.lineWidth=1.25;ctx.stroke()
     }
     names.forEach((name,i)=>{
       const [x,y]=coord(i,180);line(450,237,x,y,c.rule);
       const [a,b]=coord(i,211);ctx.textAlign=i>3?'right':i%3?'left':'center';label(name,a,b+7,el.clientWidth<560?29:20,c.fg)
     });
     ctx.textAlign='left';
     ranked.slice(0,3).forEach(({r},k)=>{
       const color=[c.accent,c.return,c.cool][k];
       const points=d.axes.map((axis,i)=>coord(i,(r[axis]??50)*1.8*progress));
       shape(points);ctx.fillStyle=color;ctx.globalAlpha=.09;ctx.fill();ctx.globalAlpha=1;
       ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash(k===2?[4,5]:[]);ctx.stroke();ctx.setLineDash([]);
       points.forEach(([x,y],i)=>{dot(x,y,4,color);if(r[d.axes[i]]===null)dot(x,y,2.5,c.bg)})
     })
   },440)
 }
 const launch=r=>`<a class="key" href="/tools/campus-builder?market=${encodeURIComponent(r.slug)}&amp;it=200">Build 200 MW here →</a>`;
 function rank(){
   const weights=names.map((_,i)=>val('w'+i)),sum=weights.reduce((a,b)=>a+b,0);
   if(!sum){text('shareweights','Set a weight above zero.');html('leaders','');html('legend','');html('top','');ranked=[];chart();return}
   text('shareweights','Total weight · '+sum);
   ranked=d.cities.filter(r=>!$('scope').value||(r.country==='US')===($('scope').value==='us')).map(r=>{
     const weighted=fn=>weights.reduce((total,w,i)=>total+w*fn(r[d.axes[i]]),0)/sum;
     return {r,score:weighted(v=>v??50),coverage:weighted(v=>v===null?0:100)}
   }).sort((a,b)=>b.score-a.score||b.coverage-a.coverage||a.r.slug.localeCompare(b.r.slug));
   const top=ranked[0].r;
   html('legend',`<div class="wb-line">${ranked.slice(0,3).map(({r,score},i)=>`<strong style="color:var(--${['accent','return','cool'][i]})">${esc(city(r))} · ${fmt(score,1)}</strong>`).join('')}</div><p class="wb-copy">Hollow dots indicate missing data.</p>`);
   html('top',`<div class="wb-line wb-pad"><div><span class="wb-caption">Highest score</span><h2>${esc(city(top))}</h2></div>${launch(top)}</div>`);
   html('leaders',`<h2>${ranked.length} locations</h2>`+ranked.map(({r,score,coverage},i)=>`<details data-city="${r.slug}"><summary>${i+1}. ${esc(city(r))} <span class="w5-right">${fmt(score,1)} / 100</span></summary>
     <p>Input coverage · ${fmt(coverage)}% of active weight · ${r.site_count} mapped sites</p>
     ${stats(d.axes.map((axis,i)=>[names[i],r[axis]??'Unknown',1]))}
     <div class="wb-bar">${launch(r)} <a href="/live/inference?id=${r.slug}">Check latency</a></div></details>`).join(''));
   chart()
 }
 weights.forEach((ws,i)=>click('goal'+i,()=>{
   ws.forEach((v,j)=>{$('w'+j).value=v;text('w'+j+'Val',v)});
   presets.forEach((_,k)=>$('goal'+k).setAttribute('aria-pressed',i===k));rank()
 }));
 $('view').oninput=()=>{presets.forEach((_,i)=>$('goal'+i).setAttribute('aria-pressed',false));rank()};
 $('goal0').click();ui.setRepaint(chart)
}
function civic(){
 title('Bring the same assumptions to both sides of a public hearing. Choose a proposal, compare cooling options and print a two-page packet.');
 const questions=[
   'How much power is reserved for IT equipment, and how much is the modeled peak at the utility meter?',
   'Which substation and lines need upgrades, who pays, and who bears unused capacity costs?',
   'What is the expected hourly demand during a summer grid emergency, and which loads can curtail?',
   'How many gallons per day would the campus withdraw and consume in its hottest month?',
   'Which water source, drought triggers and discharge permits apply to each construction phase?',
   'How many generators may run together, for how long, and under which air permit?',
   'Where will nighttime noise be measured, and how will residents see the results?',
   'How many permanent local jobs and apprenticeships are tied to each phase?',
   'What is the net public cost after incentives, infrastructure and enforceable clawbacks?',
   'Which terms are confidential, who can inspect them, and when will monitoring records be released?'
 ];
 const opts=[['','Custom proposal'],...d.cities.map(r=>['c/'+r.slug,city(r)]),...d.sites.map(r=>['f/'+r.id,r.name])];
 html('view',`<div id="inputs" class="wb-fields">
    <div class="wb-bar">${select('site','Location or facility',opts)}${field('mw','IT capacity (MW)',200,1,10000,.1)}
    ${select('cool','Cooling',[['dry','45°C closed loop'],['wet','Evaporative tower']])}${field('gens','Generator count',20,0,5000)}
    ${field('tax','Incentive request ($M)',0,0,100000,.1)}${select('nda','Confidentiality terms',[['Unknown','Unknown'],['Reported','Reported'],['None reported','None reported']])}</div>
    <div class="wb-bar">${range('util','Average IT utilization',80,1,100,'%')}<button class="primary" id="print">Print two-page brief</button></div></div><div id="packet"></div>`);
 function render(){
   const [kind,...key]=$('site').value.split('/'),id=key.join('/'),r=kind==='c'?find(d.cities,id,'slug'):kind==='f'?find(d.sites,id):null;
   const wet=$('cool').value==='wet',it=val('mw'),u=val('util')/100;
   const load=it*M.pue[wet?'wet':'dry'],water=it*u*24000/3.78541;
   const rules=r?.cc==='US'||r?.country==='US'?d.rules.filter(x=>x.state_code===r.state):[];
   html('packet',`<section class="w5-page"><span class="wb-caption">ODC MATRIX · HEARING BRIEF · 1 / 2</span><h2>${esc(r?.name||'Custom proposal')}</h2>
     <p>${fmt(it,1)} MW IT · ${fmt(100*u)}% utilization · ${wet?'Evaporative tower':'45°C dry loop'}</p>
     ${stats([['Peak facility load',load,1,' MW'],['Annual electricity',load*u*8.76,1,' GWh'],['Generators',val('gens')],['Incentive request',val('tax'),1,'M','$']])}
     <h3>On-site cooling water per day</h3>
     <p>Evaporative · ${fmt(water*1.8)} gallons</p>${track(1.8,1.8)}
     <p>Closed loop · ${fmt(water*.04)} gallons</p>${track(.04,1.8,'alt')}
     <p>Reported confidentiality terms · ${esc($('nda').value)}</p>
     <h3>Planning basis</h3><p>These are user inputs, not claims about the selected facility. Demand uses PUE 1.18 for towers or 1.12 for dry cooling. Annual energy assumes constant utilization. Water factors are 1.80 and 0.04 L per IT kWh. Excludes upstream water, seasonal extremes and generator emissions.</p>
     <h3>Regional context</h3>${rules.length?rules.slice(0,2).map(x=>`<p>${link(x.source_url,x.bill_or_order_ref)} · ${esc(x.county_or_city||x.state_name)} · ${stateName[x.status]}. ${esc(x.public_summary)}</p>`).join(''):'<p>No matching state record in this sample. Check the local authority and serving utility.</p>'}
     <p>Verify parcel jurisdiction and dates independently. <a href="/policy/moratoriums">Policy sources</a></p></section>
     <section class="w5-page"><span class="wb-caption">ODC MATRIX · HEARING BRIEF · 2 / 2</span><h2>Questions for the record</h2><ol>${questions.map(q=>`<li>${q}</li>`).join('')}</ol><p>Prepared ${new Date().toISOString().slice(0,10)} · odcmatrix.com/tools/civic-brief</p></section>`)
 }
 $('view').oninput=render;click('print',()=>window.print());render()
}


function inference(){
 title('Estimate round-trip light travel time and compare where to run training and inference. Choose up to four edge locations.');
 const choices=d.cities.map(r=>[r.slug,city(r)]);
 html('view',`<div class="wb-bar"><button id="train">Training</button><button id="infer">Inference</button>${select('city','User location',choices)}${select('budget','Round-trip target',[[10,'10 ms'],[25,'25 ms'],[50,'50 ms']])}</div>`+
   grid(canvas('rings','Global sites and ideal fiber round-trip distance rings')+'<div class="wb-tray wb-line" id="ringLegend"></div><div id="reach"></div>',
     '<div id="results"></div>')+
   `<h2>Split-cluster planner</h2><div class="wb-bar">${select('hub','Training hub',choices)}${field('gb','Model weights (GB)',400,1,1000000)}${select('speed','Link per transfer',[[400,'400 Gb/s'],[1600,'1.6 Tb/s']])}</div>
      <div class="wb-bar">${select('edge','Edge location',choices)}<button id="add" class="primary">Add location</button></div><div id="plan"></div>`+
   refs('<p>Ideal round trip = 2 × great-circle km × 1.35 ÷ 200 km/ms. The factor represents indirect fiber routing. Actual routes, switches, queues and application time add delay. Map boundaries show distance bands on a sphere.</p><p>One weight transfer uses decimal GB × 8 ÷ (link Gb/s × 0.85). The transfer estimate assumes an independent link per destination and excludes setup, retransmission, storage and contention. Network markers are modeled hubs. This study does not report exchange membership or guaranteed connectivity.</p>'));
 let mode='infer',center=find(d.cities,query.get('id'),'slug'),selected=[center.slug];
 $('city').value=center.slug;$('hub').value=d.cities[0].slug;$('edge').value=d.cities[1].slug;
 function plan(){
   const source=find(d.cities,$('hub').value,'slug'),time=val('gb')*8/(+$('speed').value*.85);
   html('plan',selected.map(slug=>{
     const r=find(d.cities,slug,'slug');
     return `<div class="wb-line wb-stamp"><strong>${esc(city(r))}</strong><span>Hub RTT · ${fmt(km(source,r)*.0135,1)} ms</span><span>User RTT · ${fmt(km(center,r)*.0135,1)} ms</span><span>Sync · ${count(time,2,' s')}</span><button data-edge="${r.slug}" aria-label="Remove ${esc(r.name)}">Remove</button></div>`
   }).join('')||'<p>Select a location above.</p>');
   all('[data-edge]').forEach(b=>b.onclick=()=>{selected=selected.filter(k=>k!==b.dataset.edge);plan()});
   $('add').disabled=selected.length>=4||selected.includes($('edge').value)
 }
 click('add',()=>{if(selected.length<4&&!selected.includes($('edge').value))selected.push($('edge').value);plan()});
 for(const key of ['edge','hub','gb','speed'])$(key).oninput=plan;
 const rings=[10,25,50],el=$('rings');
 let distances=[],paths=[];
 function refresh(){
   const [lng,lat]=lonlat(center.lon,center.lat);
   paths=rings.map(ms=>{
     const r=ms/.0135/6371;
     return Array.from({length:181},(_,i)=>{
       const b=i*Math.PI/90;
       const y=Math.asin(Math.sin(lat)*Math.cos(r)+Math.cos(lat)*Math.sin(r)*Math.cos(b));
       const x=lng+Math.atan2(Math.sin(b)*Math.sin(r)*Math.cos(lat),Math.cos(r)-Math.sin(lat)*Math.sin(y));
       return {lon:((x*180/Math.PI+540)%360)-180,lat:y*180/Math.PI}
     })
   });
   distances=d.sites.map(s=>[s,km(s,center)*.0135]).sort((a,b)=>a[1]-b[1]);
   const target=+$('budget').value,seen=distances.filter(([,r])=>r<=target);
   const hubs=d.nodes.filter(s=>km(center,s)*.0135<=target);
   $('train').setAttribute('aria-pressed',mode==='train');$('infer').setAttribute('aria-pressed',mode==='infer');
   $('budget').disabled=mode==='train';
   html('ringLegend',mode==='infer'?rings.map((ms,i)=>`<span style="color:var(--${['accent','cool','return'][i]})">${ms} ms · ${fmt(ms/.0135)} km</span>`).join(''):'Highlighted sites have at least 100 MW recorded in the atlas.');
   html('reach',mode==='infer'?stats(rings.map(ms=>['Sites within '+ms+' ms',distances.filter(([,v])=>v<=ms).length])):
      stats([['Rated sites',distances.filter(([s])=>s.power_mw>=100).length],['Atlas sites',distances.length]]));
   html('results',mode==='infer'?`<h2>${esc(center.name)}</h2><p>${seen.length} sites in the ${target} ms band</p>${distanceList(seen.map(([s,v])=>[s,fmt(v,2)+' ms']))}
     <h3>Sampled network hubs</h3><p>${hubs.map(s=>esc(s.name)).join(', ')||'None in this sample'}</p>`:
     '<h2>Large power sites</h2>'+distanceList(d.sites.filter(s=>s.power_mw>=100).sort((a,b)=>b.power_mw-a.power_mw).map(s=>[s,fmt(s.power_mw)+' MW']),20));
   plan()
 }
 refresh();
 const frame=world(el,({ctx,colors:c,line,label,dot},t,xy)=>{
   const budget=+$('budget').value;
   for(const [s,delay] of distances){
     const hot=mode==='train'?s.power_mw>=100:delay<=budget;
     dot(...xy(s),hot?mode==='train'?2.5:1.7:.9,hot?c.accent:c.dim)
   }
   if(mode==='train')return;
   paths.forEach((path,i)=>{
     ctx.beginPath();let previous=null;
     for(const pt of path){
       const [x,y]=xy(pt);
       if(previous===null||Math.abs(x-previous)>450)ctx.moveTo(x,y);else ctx.lineTo(x,y);previous=x
     }
     ctx.strokeStyle=[c.accent,c.cool,c.return][i];ctx.lineWidth=budget===rings[i]?2.75:1.1;ctx.stroke()
   });
   const [x,y]=xy(center);dot(x,y,4,c.fg);
   ctx.globalAlpha=.18;dot(x,y,11+4*Math.sin(t/410),c.fg);ctx.globalAlpha=1;
   label(center.name,Math.min(x+10,740),y-8,18,c.fg)
 });
 function action(){center=find(d.cities,$('city').value,'slug');refresh();frame()}
 for(const k of ['train','infer'])click(k,()=>{mode=k;action()});
 el.onclick=e=>{
   const [x,y]=hit(e,el),delta=r=>Math.hypot(x-450-r.lon*2.48,y-254+r.lat*2.96);
   $('city').value=[...d.cities].sort((a,b)=>delta(a)-delta(b))[0].slug;mode='infer';action()
 };
 $('city').onchange=$('budget').onchange=action
}
function careers(){
 title('Start with your current trade. Compare related occupations, what to practice next and where to look for openings.');
 const options=unique(d.roles.flatMap(r=>JSON.parse(r.trade_paths))).sort();
 html('view',`<div class="wb-bar">${select('trade','Your starting point',[['','All backgrounds'],...options.map(x=>[x,x])])}<a class="key" href="/jobs/">View current jobs ↗</a></div><div class="wb-stamp">US wage references · May 2025 · 10th to 90th percentile for the linked occupation across all industries. Actual job offers vary.</div><div class="wb-grid" id="jobs"></div>`);
 function filter(){
   const list=d.roles.filter(r=>!$('trade').value||JSON.parse(r.trade_paths).includes($('trade').value));
   html('jobs',list.map(r=>`<section id="role-${r.slug}"><span class="wb-caption">${esc(r.occupation)}</span><h2>${esc(r.role)}</h2>
    <p>${esc(r.training)}</p><h3>${count(r.annual_low,0,'','$')} – ${count(r.annual_high,0,'','$')}</h3>
    <div class="wb-track"><i style="margin-left:${r.annual_low/2200}%;width:${(r.annual_high-r.annual_low)/2200}%"></i></div>
    <p class="wb-copy">${esc(r.period)} · ${cite(r,'BLS occupation')}</p><div class="wb-bar"><a href="${r.study_path}">Practice in the studio →</a></div>
    <p class="eng">${JSON.parse(r.trade_paths).map(esc).join(' · ')}</p></section>`).join(''))
 }
 $('trade').onchange=filter;filter();
 if(query.has('id'))$('role-'+query.get('id'))?.scrollIntoView({block:'center'})
}
function developer(){
 title('Try '+d.tools.length+' public data tools from your browser. Inspect the request, the returned records and the assumptions before integrating.');
 const examples=[{metro:'Ashburn',limit:3},{slug:'ashburn-va-us'},{system_slugs:['vr200-nvl72','gb300']},{state_code:'OR'},
   {system_slug:'vr200-nvl72',racks:4,cooling:'dry',power_bus:'415V AC'},{region_code:'PJM'},
   {utility_or_iso:'oh',it_mw:100,pue:1.25},{posture_or_pillar_map:'balanced',it_mw:100},
   {state:'VA',shell_musd:1200,silicon_musd:3000,refresh_years:5,abatement_pct:30},
   {query:'Evest',confirmed_only:true}];
 html('view',`<div class="wb-bar">${select('method','Public tool',d.tools.map(r=>[r.name,r.name]))}<button id="run" class="primary">Run query</button><a href="/llms.txt">Directory ↗</a></div>
    <p id="description" class="wb-stamp"></p><div class="w5-editor"><label>Request · JSON-RPC 2.0<textarea id="payload" spellcheck="false" rows="16"></textarea></label>
    <div><span class="wb-caption">Response</span><pre id="response" role="status">Run a query to view its response.</pre></div></div>
    <div id="summary"></div><h2>Connect a client</h2><p>Use Streamable HTTP at <code>https://odcmatrix.com/mcp</code>. Protocol version 2025-11-25. Access is read-only and limited to 60 calls per minute per client.</p>
    <div class="wb-bar"><button id="remote">Copy server URL</button><button id="cursor">Copy Cursor config</button><button id="hermes">Copy Hermes config</button><button id="claude">Copy Claude connector details</button></div>
    <p class="wb-copy">Use the remote connector screen in Claude. Keep API credentials and private data out of public queries.</p>`);
 function choose(){
   const i=$('method').selectedIndex,r=d.tools[i];
   text('description',r.description);
   $('payload').value=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:r.name,arguments:examples[i]}},null,2);
   text('response','Run a query to view its response.');html('summary','')
 }
 const url='https://odcmatrix.com/mcp';
 click('remote',()=>copy(url));click('cursor',()=>copy(JSON.stringify({mcpServers:{'odc-matrix':{url}}},null,2)));
 click('hermes',()=>copy('mcp_servers:\n  odc_matrix:\n    url: '+url));
 click('claude',()=>copy('ODC Matrix\n'+url));
 if(d.tools.some(t=>t.name===query.get('tool')))$('method').value=query.get('tool');
 $('method').onchange=choose;choose();
 click('run',async()=>{
   $('run').disabled=true;const start=performance.now();
   try{
     const req=JSON.parse($('payload').value);
     const res=await fetch('/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify(req)});
     const raw=await res.text();text('response',raw?JSON.stringify(JSON.parse(raw),null,2):'Accepted');
     html('summary',stats([['HTTP status',String(res.status)],['Round trip',performance.now()-start,0,' ms'],['Response size',new Blob([raw]).size,0,' B']]))
   }catch{text('response','Could not run the request. Check the JSON and try again.')}
   finally{$('run').disabled=false}
 })
}
function verify(){
 title(!d.accepting?'Prepare a correction with its source and save a copy on this device. The file stays with you.':'Flag a factual error with a public source. A reviewer checks the evidence before any change appears in the atlas.');
 html('view',grid(`<form class="wb-fields wb-pad" id="review">
    ${select('record','Record type',[['facility','Facility'],['policy','Policy']])}
    <label>Find a record<input type="text" id="search"></label>
    ${select('entity','Matching record',[])}
    ${select('field','Proposed change',['name','status','power_mw','source','permit','date'].map(k=>[k,k.replace('_',' ')]))}
    <label>Correction<textarea id="value" rows="3" required maxlength="500"></textarea></label>
    <label>Primary source URL<input type="url" id="url" placeholder="https://" required maxlength="1024"></label>
    ${select('role','Perspective',['other','resident','engineer','researcher'].map(k=>[k,k]))}
    <p class="wb-copy">Use a public government, utility or operator source. Omit personal details, contact information, access tokens and private links.</p>
    <button class="primary" id="send">Submit for review</button><p role="status" id="result"></p></form>`,
   `<h2>Review activity</h2><div id="ledger"></div><p>Counts are grouped by record type, field and date. The corrections and source URLs stay private during review.</p>`));
 function lookup(){
   const q=$('search').value.toLowerCase();
   const hits=d.entities.filter(e=>e.kind===$('record').value&&e.name.toLowerCase().includes(q));
   html('entity',hits.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')||'<option value="">No matches</option>');$('send').disabled=!hits.length
 }
 function ledger(){
   html('ledger',d.ledger.map(r=>`<div class="wb-stamp">${esc(r.day)} · ${esc(r.kind)} / ${esc(r.field)} <strong>${count(r.n)} ${esc(r.status)}</strong></div>`).join('')||'<p>No submissions in the review queue.</p>')
 }
 $('record').onchange=lookup;$('search').oninput=lookup;lookup();ledger();
 if(!d.accepting)text('send','Download correction');
 if(d.exhibits){
   const box=document.createElement('section');
   box.className='wb-pad';
   box.innerHTML='<h2>Check an exhibit</h2><p>Compare the digest of a published study with its saved record. A match verifies the recorded content only.</p><label>SHA-256<input id="digest" maxlength="64" autocomplete="off"></label><button id="check-digest">Check record</button><p id="exhibit" role="status"></p>';
   $('view').prepend(box);
   $('digest').value=query.get('hash')||'';
   $('check-digest').onclick=async()=>{
     const h=$('digest').value.trim().toLowerCase();
     if(!/^[a-f0-9]{64}$/.test(h)){text('exhibit','Enter all 64 characters.');return}
     text('exhibit','Checking…');
     try{
       const r=await fetch('/api/v1/legal/verify/'+h);
       if(!r.ok)throw Error();
       const v=await r.json();
       if(h!==$('digest').value.trim().toLowerCase())return;
       text('exhibit',v.valid?'Match · '+v.summary_text+' · '+v.citation_line+' · '+v.source_url+' · '+v.notice:'No matching verified record.');
     }catch{text('exhibit','Check unavailable. Retry later.')}
   };
   if($('digest').value)$('check-digest').click()
 }
 $('review').onsubmit=async e=>{
   e.preventDefault();$('send').disabled=true;
   const data={entity_type:$('record').value,entity_slug:$('entity').value,proposed_field:$('field').value,proposed_value:$('value').value.trim(),primary_source_url:$('url').value.trim(),submitter_role:$('role').value};
   try{
     if(!d.accepting){
       const u=new URL(data.primary_source_url);
       if(!['http:','https:'].includes(u.protocol)||!u.hostname||u.username||u.password){text('result','Use a public HTTP or HTTPS source.');return}
       const a=document.createElement('a');
       a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
       a.download='odc-correction.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
       text('result','Saved to this device. No data was sent.');return
     }
     const response=await fetch('/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
     if(response.ok){
       text('result','Submitted for review. No public record has changed.');$('value').value='';$('url').value='';
       const fresh=await fetch('/verify',{cache:'no-store'});
       if(fresh.ok){const dom=new DOMParser().parseFromString(await fresh.text(),'text/html');d.ledger=JSON.parse(dom.getElementById('study-data').textContent).ledger;ledger()}
     }else text('result',response.status===429?'Please wait a minute before retrying.':'Check the correction and public source address.')
   }catch{text('result','Could not confirm the submission. Check the review queue.')}
   finally{lookup()}
 }
}
const go={'/policy/moratoriums':policy,'/power/nuclear-btm':power,'/tools/site-finder':finder,'/tools/civic-brief':civic,'/live/inference':inference,
 '/careers/radar':careers,'/developers/mcp':developer,'/verify':verify};
go[d.page]();
};
