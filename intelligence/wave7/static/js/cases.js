'use strict';
window.ODCRegional=({$,d,root,esc,fmt,select,pair,html,text,link,click,reduced,count,copy,notify,setRepaint})=>{
const fiscal=d.fiscal,defaults=d.case.values,items=d.items,plot=window.economicPlot;
const options=Object.entries(items).map(([k,x])=>[k,x.utility+' · '+x.jurisdiction]);
const money=v=>v==null?'Unavailable':count(v/1e6,2,'M','$');
const cash=v=>v==null?'Unavailable':count(v,2,'','$');
const ms=v=>v==null?'Unavailable':'$'+fmt(v/1e6,2)+'M';
const kpi=(name,v)=>'<div><span>'+name+'</span><strong>'+v+'</strong></div>';
const box=(id,name,min=0,max=1e9,step='any',mult=1)=>'<label>'+name+
 '<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" data-mult="'+mult+'" required></label>';
const pct=(id,name,lo=0)=>box(id,name+' (%)',lo,100,'any',100);
const millions=(id,name)=>box(id,name+' ($M)',0,10000,'any',.000001);
const toggle=(id,name)=>'<label class="switch"><input type="checkbox" id="'+id+'">'+name+'</label>';
const fold=(name,v,open=false)=>'<details '+(open?'open':'')+'><summary>'+name+'</summary><div class="fields">'+v+'</div></details>';
const group=pair(box('it_mw','IT load (MW)',.01,100000),box('pue','PUE',1,5))+
   pair(box('power_factor','Power factor',.01,1),pct('utilization','Load factor'))+
   pair(box('term_years','Horizon (yr)',15,20,1),box('ramp_years','Ramp (yr)',0,15,1))+
   pair(pct('discount','Discount'),box('households','Households',1,1e9,1));
const charges=pair(box('td_kw_mo','Delivery ($/kW·mo)'),box('gen_kw_mo','Supply ($/kW·mo)'))+
  pair(box('energy_mwh_usd','Energy ($/MWh)'),box('surcharge_kwh','Rider ($/kWh)'))+
  pair(millions('ciac_usd','Upfront works'),millions('stranded_plant_usd','Plant cost'))+
  pair(box('incremental_kw_mo','Adder ($/kW·mo)'),select('credit','Credit',[['IG','Investment'],['Non-IG','Below IG']]))+
  toggle('and_pricing','Include incremental delivery charge');
const stress=toggle('stall','Limit load to 50% from year 3')+toggle('hot_month','Raise first July peak by 12%')+
  toggle('early_exit','Exit at the end of year 5');
const tax=fiscal?fold('Tax base',pair(box('shell_musd','Shell ($M)'),box('silicon_musd','Equipment ($M)'))+
   pair(box('acres','Acres',.001),select('refresh_years','Refresh cycle',[[3,'3 years'],[4,'4 years'],[5,'5 years']]))+
   toggle('refresh_pause','Delay first refresh due after year 5')+
   pair(box('real_rate_pct','Property (%)',0,100),box('equipment_rate_pct','Equipment (%)',0,100))+
   pair(box('abatement_pct','Local relief (%)',0,100),box('assessment_floor_musd','IT floor ($M)'))+
   pair(box('sales_rate_pct','Sales tax (%)',0,100),box('exempt_pct','Exempt (%)',0,100))+
   box('outlay_musd','County works ($M)')+
   pair(millions('revenue_target_usd','Target / yr'),millions('comparison_annual_usd','Alternative / yr')),true):'';
html('inputs',select('utility','Contract scenario',options)+select('compare','Compare with',options)+tax+
  fold('Campus',group,!fiscal)+fold('Stress tests',stress,!fiscal)+fold('Price assumptions',charges));
const fields=Object.keys(defaults),form=$('case-form'),cv=$('case-plot'),ctx=cv.getContext('2d');
const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
const fromHash=()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
function fill(o){
 for(const k of fields){
   const el=$(k),v=o[k]??defaults[k];
   if(el.type==='checkbox')el.checked=v===true||v==='1';
   else if(typeof defaults[k]==='number')el.value=Number.isFinite(+v)?+(+v*Number(el.dataset.mult||1)).toFixed(8):defaults[k];
   else el.value=String(v);
   if(el.tagName==='SELECT'&&el.selectedIndex===-1)el.value=defaults[k];
 }
}
function read(){
 return Object.fromEntries(fields.map(k=>{
   const el=$(k);
   const v=el.type==='checkbox'?el.checked:typeof defaults[k]==='number'?+(Number(el.value)/Number(el.dataset.mult||1)).toFixed(8):el.value;
   return [k,v];
 }));
}
function encode(a){
 return '#'+new URLSearchParams(Object.entries(a).map(([k,v])=>[k,typeof v==='boolean'?+v:v]));
}
let answer=d.case,hover=3,inSight=false,frame,dirty=true,region,seq=0,pending,delay;
function paint(fraction=1){
 const w=Math.round(cv.clientWidth),h=Math.round(cv.clientHeight);
 if(!w||!h)return;
 const scale=Math.min(3,window.devicePixelRatio||1);
 if(cv.width!==Math.round(w*scale)||cv.height!==Math.round(h*scale)){
   cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)
 }
 const rows=answer.result.annual,n=rows.length;
 const style=getComputedStyle(document.body),color=name=>style.getPropertyValue('--'+name).trim();
 const colors=['accent','band','return','fg','cool','plot'].map(color);
 const bound=Math.max(...rows.map(plot.scale),1e6)/1e6;
 const base=10**Math.floor(Math.log10(bound));
 const high=[1,1.2,1.6,2,2.5,3,4,5,6,8,10].find(y=>y*base>=bound)*base;
 const left=w<450?41:60,bottom=h-28,unit=(w-left-9)/n,ph=bottom-19;
 const mid=i=>left+(i+.5)*unit;
 region={left,unit,n};
 const top=v=>bottom-v/1e6/high*ph*fraction;
 ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
 ctx.font='11px Consolas, monospace';ctx.textAlign='right';ctx.fillStyle=color('dim');
 for(let i=0;i<=4;i++){
   const y=bottom-ph*i/4;
   const value=high*i/4;
   ctx.fillText(value>=1000?format.format(value/1000)+'k':format.format(value),left-8,y+3);
   ctx.strokeStyle=color('rule');ctx.lineWidth=1;ctx.beginPath();
   ctx.moveTo(left,Math.round(y)+.5);ctx.lineTo(w-8,Math.round(y)+.5);ctx.stroke();
 }
 ctx.textAlign='center';
 rows.forEach(({year},i)=>{
   if(unit>=24||year===1||year%5===0){
     ctx.fillStyle=year===hover?colors[3]:color('dim');
     ctx.fillText(year,mid(i),h-7);
   }
 });
 const line=(key,c,dashes)=>{
   ctx.lineWidth=1.6;ctx.setLineDash(dashes);ctx.strokeStyle=c;ctx.beginPath();
   rows.forEach((r,i)=>ctx.lineTo(mid(i),top(r[key])));ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(mid(hover-1),top(rows[hover-1][key]),3,0,Math.PI*2);ctx.fill();
 };
 ctx.fillStyle=color('hover');ctx.fillRect(mid(hover-1)-unit/2,12,unit,bottom-12);
 plot.draw({ctx,rows,mid,top,unit,colors,line,progress:fraction});
 ctx.lineWidth=1;ctx.strokeStyle=colors[3];
 ctx.strokeRect(Math.round(mid(hover-1)-unit*.49)+.5,11.5,Math.floor(unit*.98),bottom-11);
}
function schedule(animate=false){
 cancelAnimationFrame(frame);dirty=true;
 if(!inSight||document.hidden)return;
 const start=performance.now();
 function step(now){
   if(!inSight||document.hidden)return;
   const t=animate&&!reduced.matches?Math.max(0,Math.min(1,(now-start)/620)):1;
   paint(1-(1-t)**3);dirty=t<1;
   if(dirty)frame=requestAnimationFrame(step);
 }
 frame=requestAnimationFrame(step);
}
new ResizeObserver(()=>schedule(dirty)).observe(cv);
new IntersectionObserver(([e])=>{inSight=e.isIntersecting;if(inSight)schedule(dirty);else cancelAnimationFrame(frame)}).observe(cv);
document.addEventListener('visibilitychange',()=>schedule(dirty));
function inspect(y){
 hover=Math.max(1,Math.min(y,answer.result.annual.length));
 $('year').value=hover;text('yearVal',hover);
 const row=answer.result.annual[hover-1];
 html('detail',plot.detail(row).map(([l,v])=>kpi(l,ms(v))).join(''));
}
$('year').oninput=e=>{inspect(+e.target.value);schedule()};
const pick=e=>{
 if(!region)return;
 const year=Math.max(1,Math.min(region.n,1+Math.floor((e.clientX-cv.getBoundingClientRect().left-region.left)/region.unit)));
 if(year!==hover){inspect(year);schedule()}
};
cv.onpointermove=e=>{if(e.pointerType==='mouse')pick(e)};
cv.onclick=pick;
setRepaint(()=>schedule());

function compare(caseData){
 const {values:v,result:r,comparison:c}=caseData;
 const target=fiscal?'combined_ten_year_usd':'npv_usd';
 const cost=t=>fiscal||t.applicable?t[target]:null;
 const a=cost(r),b=cost(c),ceiling=Math.max(a||0,b||0,1);
 const strip=(name,x)=>'<div class="strip"><span>'+esc(name)+'</span><b>'+ms(x)+'</b><i style="--width:'+100*(x||0)/ceiling+'%"></i></div>';
 html('contrast','<h3>'+(fiscal?'Ten-year tax and electricity cost':'Present cost at the same load')+'</h3>'+
   strip(items[v.utility].utility,a)+strip(items[v.compare].utility,b)+
   '<p>'+(a===null||b===null?'A threshold was not met. No price comparison is available.':
   'Modeled difference of '+ms(Math.abs(a-b))+' with the same rate inputs.')+'</p>');
}
const block=(title,summary,note)=>'<section><h3>'+title+'</h3><strong>'+summary+'</strong><p>'+note+'</p></section>';
function outcomes(v,r,ref){
 const year1=r.annual[0];
 if(fiscal){
   const lowest=r.annual.reduce((a,b)=>a.net_local_usd<=b.net_local_usd?a:b);
   html('roles',
     block('County budget',money(r.minimum_it_assessment_usd),r.minimum_it_assessment_usd==null?'No equipment floor can meet this target at these rates.':'Minimum equipment assessment needed to reach the annual target in every year.')+
     block('Owner',money(r.combined_ten_year_usd),'Ten years of taxes and modeled power payments. The property stays on the rolls even after a power contract ends.')+
     block('Residents',cash(lowest.net_per_household_usd),'Lowest local receipts per household, in year '+lowest.year+'. This is county revenue, not a payment to households.'));
   html('notes','<h3>Year 1 · where each dollar goes</h3><div class="waterfall">'+
     kpi('Gross local',money(year1.gross_local_usd))+kpi('Local discount',money(year1.pilot_discount_usd))+
     kpi('Net local',money(year1.net_local_usd))+kpi('State waived',money(year1.sales_tax_forgone_usd))+'</div>'+
     '<p>Year 1 yields '+cash(year1.per_acre_usd)+' per acre and '+cash(year1.per_mwh_usd)+' per MWh at the assumed steady load. The difference from the alternative is '+ms(year1.versus_alternative_usd)+'. State sales tax never enters county receipts.</p>'+
     '<p class="eng">Shell value grows by 2% a year. Equipment retains 100, 70, 45, 25 and 15 percent in successive tax years. A triangle marks replacement. Outlays reduce local value at inception.</p>');
 }else{
   html('roles',r.applicable?
     block('Households',cash(r.year3_monthly_gap_per_household_usd),'Monthly share of modeled uncovered demand in year 3. Actual bills depend on the utility rate decision.')+
     block('Public works',money(r.year3_unsecured_plant_usd),'Unsecured plant cost after upfront contributions and the larger of security or the year 3 exit payment.')+
     block('Contract holder',money(r.minimum_npv_usd),'Minimum discounted commitment. Estimated energy-inclusive prices are '+cash(r.reference_usd_mwh_60)+' at 60% and '+cash(r.reference_usd_mwh_90)+' at 90% load per MWh.'):
     '<p>Load or utilization falls below the case threshold. Check an appropriate schedule before modeling a cost.</p>');
   const facts=[
    ['Peak reset',ref.ratchet_resets_on_peak?'Previous 11 months considered.':'No rolling floor modeled.'],
    ['Battery dispatch',ref.allows_bess_1cp_shave===0?'No peak shaving credit assumed.':'Check whether peak shaving is allowed.'],
    ['Exit',ref.exit_fee_rule?esc(ref.exit_fee_rule.replaceAll('_',' '))+(ref.exit_fee_cap_months?' · '+ref.exit_fee_cap_months+' months':''):'Unpriced. Confirm the termination clause.'],
    ['Credit support',ms(r.upfront_usd)+' upfront and '+ms(r.collateral_usd)+' refundable security.'],
    ['Delivery',v.and_pricing?'Incremental and embedded charges included. Check for overlap.':'Embedded price only.'],
    ['Ride-through',ref.requires_ups_ridethrough?'Testing assumed. Check the agreement.':'Review voltage and frequency test terms.']];
   html('notes','<h3>Six terms to check</h3><div class="terms">'+facts.map(([k,j])=>'<p><b>'+k+'</b>'+j+'</p>').join('')+
    '</div><p class="eng">Full monthly floor '+ms(r.monthly_floor_usd)+'. Coverage '+(r.floor_coverage_grade||'unrated')+' estimates the minimum share of modeled demand charges covered. No utility rating is implied.</p>'+
    '<button id="comment">Copy hearing question</button>');
   click('comment',()=>copy('For this example, how would an early exit by a '+fmt(r.meter_mw,2)+' MW metered customer affect other customers? Please explain the floor, guarantees and cost recovery.\n'+ref.source_url+'\n'+answer.notice));
 }
}

function render(next){
 answer=next;
 const {values:v,result:r,comparison:c}=next;
 const ref=items[v.utility],alt=items[v.compare];
 text('identity',ref.utility+' · '+ref.schedule+' / '+v.it_mw+' MW IT');
 const tariffAmount=v=>r.applicable?money(v):'Outside terms';
 html('numbers',fiscal?kpi('Net county NPV',money(r.npv_usd))+kpi('State waived · 20 yr',money(r.foregone_usd))+
     kpi('Year 1 / household',cash(r.annual[0].net_per_household_usd)):
     kpi('Meter demand',count(r.meter_mw,1,' MW'))+kpi('Apparent power',count(r.meter_mva,1,' MVA'))+
     kpi('Present cost',tariffAmount(r.npv_usd))+kpi('Nominal cost',tariffAmount(r.nominal_usd)));
 $('year').max=r.annual.length;inspect(hover);schedule(true);compare(next);outcomes(v,r,ref);
 const cols=fiscal?['gross_local_usd','pilot_discount_usd','net_local_usd','sales_tax_forgone_usd']:['energy_usd','demand_usd','exit_usd','cash_usd'];
 $('years').tBodies[0].innerHTML=r.annual.map(a=>'<tr><th scope="row">'+a.year+'</th>'+cols.map(k=>'<td>'+fmt(a[k]/1e6,2)+'</td>').join('')+'</tr>').join('');
 const cite=x=>'<p>'+link(x.source_url,x.utility+' · '+x.docket)+'<br>'+esc(x.summary_public)+' <span class="eng">'+esc(x.summary_counsel)+'</span></p>';
 html('source-links',cite(ref)+cite(alt)+
    '<p>Scenario horizon '+v.term_years+' years, '+v.ramp_years+' years of ramp and '+fmt(v.discount*100,2)+'% discount. The model uses your prices and horizon in place of published rates and contract lengths. Security is separate from cash paid.</p>'+
    (fiscal?'<p>Use local tax rates from a current assessment. The starting values are a hypothetical illustration.</p>':
    '<p>Terms without source values · '+(r.missing_terms.map(k=>k.replaceAll('_',' ')).join(', ')||'None flagged')+'.</p>'));
 $('send-load').href='/tools/permit-physics#it_mw='+v.it_mw+'&pue='+v.pue;
 if($('pipe').getAttribute('href')!=='/tools/bom-studio')$('pipe').href=(fiscal?'/legal/tariffs':'/tools/fiscal-ledger')+encode(v);
 const header='<h2>'+esc(ref.utility)+' · '+esc(ref.schedule)+'</h2>';
 const assumptions=fields.map(k=>'<div><span>'+esc($(k).closest('label').firstChild.textContent||$(k).closest('label').textContent)+'</span><b>'+esc($(k).type==='checkbox'?(v[k]?'Yes':'No'):$(k).tagName==='SELECT'?$(k).selectedOptions[0].textContent:$(k).value)+'</b></div>').join('');
 html('hardcopy',header+'<p>Case inputs · '+esc(ref.docket)+'</p><div class="print-assumptions">'+assumptions+'</div>');
 html('print-sources','<p>'+esc(ref.utility)+' · '+esc(ref.source_url)+'</p><p>'+esc(alt.utility)+' · '+esc(alt.source_url)+'</p>');
}
function pendingState(status){
 for(const k of ['print','share'])$(k).disabled=status;
 $('pipe').toggleAttribute('inert',status);
 $('analysis').setAttribute('aria-busy',status);
}
function change(immediate=false){
 const n=++seq;clearTimeout(delay);pending?.abort();pendingState(true);
 if(!form.checkValidity()){text('feedback','Check the highlighted inputs. Last successful calculation shown.');return}
 const values=read();text('feedback','Updating…');
 delay=setTimeout(async()=>{
   const controller=new AbortController();pending=controller;
   try{
     const res=await fetch(d.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values),signal:controller.signal});
     if(!res.ok)throw Error();
     const data=await res.json();if(n!==seq)return;
     render(data);history.replaceState(null,'',location.pathname+encode(values));
     text('feedback','Calculated');pendingState(false);
   }catch(e){
     if(n!==seq)return;
     text('feedback','Could not update. Check your assumptions or retry. The last completed case is still shown.');
   }
 },immediate?0:170);
}
form.oninput=()=>change();
form.onsubmit=e=>{e.preventDefault();change(true)};
click('reset',()=>{fill(defaults);change(true)});
click('share',()=>copy(location.origin+location.pathname+encode(answer.values)));
click('print',()=>window.print());
let wasOpen;
window.addEventListener('beforeprint',()=>{
 wasOpen=$('annual').open;$('annual').open=true;
 cancelAnimationFrame(frame);paint(1);
 document.querySelectorAll('#view [data-started]').forEach(el=>el.textContent=el.getAttribute('aria-label'));
});
window.addEventListener('afterprint',()=>{$('annual').open=wasOpen;schedule()});
document.querySelectorAll('[data-jump]').forEach(a=>a.onclick=e=>{
 e.preventDefault();const item=a.dataset.jump==='scenario'&&matchMedia('(max-width:780px)').matches?form:$(a.dataset.jump);if(item.tagName==='DETAILS')item.open=true;item.scrollIntoView();
});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  e.preventDefault();$('find').click()
 }
});
$('find').insertAdjacentHTML('beforeend','<span>⌘ K /</span>');
window.addEventListener('hashchange',()=>{fill(fromHash());change(true)});
fill(fromHash());render(answer);
if(location.hash.length>1)change(true);
};
