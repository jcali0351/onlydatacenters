import {totals,rows,watts,clamp} from './model.js';
import {solve} from './power.js';
import {loop} from './loop.js';
export const faults={normal:'Normal operation',pump:'Pump trip',fan:'Air cooling loss',utility:'Grid outage',transfer:'Generator fails to start'};
const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');
const time=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
// Integrate the linear exchanger response exactly over a second, splitting
// the step if it crosses into or out of the capacity-limited regime.
function step(temp,base,limit,kw,cap,dt){
 if(!limit)return temp+kw*dt/cap;
 let x=temp-base;
 if(x>=8){
   if(kw>=limit)return temp+(kw-limit)*dt/cap;
   const at=(x-8)*cap/(limit-kw);
   if(at>=dt)return temp+(kw-limit)*dt/cap;
   x=8;dt-=at;
 }
 const k=limit/(8*cap),steady=8*kw/limit;
 const next=steady+(x-steady)*Math.exp(-k*dt);
 if(next<=8||kw<=limit)return base+next;
 const at=Math.log((steady-x)/(steady-8))/k;
 return base+8+(kw-limit)*(dt-at)/cap;
}
export function run(project,fault='normal',end=600){
 const t=totals(project);
 const start=project.supply+Math.min(8,t.capacity?8*t.load/t.capacity:t.load?8:0);
 const air=fault==='fan'?0:project.air;
 const coolant=project.water*Math.max(0,t.cdu-(fault==='pump'?1:0));
 const cooling=air+coolant;
 const failure=['utility','transfer'].includes(fault);
 let temp=start,first=null,loss=0,shortfall=0;
 const series=[],power=project.power;
 const steady=solve(power,t.load);
 for(let s=0;s<=end;s++){
   const p=failure?solve({...power,outage:true,elapsed:s,generator:fault==='transfer'?false:power.generator},t.load):steady.source==='utility'?steady:solve({...power,elapsed:power.elapsed+s},t.load);
   if(first===null&&temp>=project.threshold)first=s;
   const removed=Math.min(cooling,Math.max(0,temp-project.supply)*cooling/8);
   series.push({s,temp,removed,kw:p.servedKW,source:p.source});
   if(s<end){
     if(t.load>p.servedKW+.001)loss++;
     shortfall+=(t.load-p.servedKW)/3600;
     temp=step(temp,project.supply,cooling,p.servedKW,project.buffer,1);
   }
 }
 return {series,first,loss,shortfall,heat:heatAt(project,series[end]),cooling,temp};
}
export function heatAt(project,sample){
 const t=totals(project),heat={},temp=sample.temp;
 for(const i of rows(project))heat[i.id]=temp+(t.load?Math.min(13,watts(i,project.load)*1.65/i.h*4)*sample.kw/t.load:0);
 return heat;
}
const settings={air:['Air capacity','kW',0,80,1],water:['Per CDU','kW',0,120,1],supply:['Sink temperature','°C',10,32,1],buffer:['Thermal mass','kJ/K',40,4000,20],threshold:['Warning level','°C',33,65,1]};
export function lab(root,initial,{motion,onChange,onBuild}){
 let p=initial,t=totals(p),s=0,playing=false,frame,prev,base=run(p),data=run(p,p.fault);
 const ac=new AbortController(),listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:ac.signal});
 const $=q=>root.querySelector(q);
 root.innerHTML=`<div class="rt-controls"><div class="rt-kicker">RACK / 10 MINUTE TEST</div><h2>Thermal response</h2>
 <p>The chart follows a single modeled temperature after a fault at 0:00. Compare it with the same rack under normal cooling.</p>
 <label>Scenario<select id="rt-fault">${Object.entries(faults).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>
 <div id="rt-warning"></div>
 ${Object.entries(settings).map(([key,[n,u,min,max,step]])=>`<label>${n} <output id="rt-${key}">${p[key]} ${u}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${p[key]}" data-key="${key}"></label>`).join('')}
 <button id="rt-return">View heat on the rack ↗</button><button id="rt-export">Export time series CSV</button></div>
 <section class="rt-main"><div class="rt-head"><h2 id="rt-title"></h2><b id="rt-time"></b></div>
 <div class="rt-readouts"><div>Load served<strong id="rt-kw"></strong></div><div>Heat removed<strong id="rt-remove"></strong></div><div>Temperature<strong id="rt-temp"></strong></div></div>
 <div id="rt-loop"></div><div id="rt-chart"></div><div class="rt-legend"><span>Scenario</span><span>Normal</span><span>Warning</span></div>
 <div class="rt-play"><button class="rs-primary" id="rt-start">Run test</button><input id="rt-scrub" type="range" min="0" max="600" value="0" aria-label="Elapsed seconds"><button id="rt-reset">Reset</button></div>
 <div id="rt-verdict"></div>
 <details><summary>What this test measures</summary><p>Each second, temperature changes by (served rack kW − heat removed in kW) ÷ thermal mass in kJ/K. Heat removal rises linearly from zero at sink temperature to full capacity 8 °C above it. Initially the rack is at the expected steady temperature, capped at that 8 °C rise. If cooling is insufficient the baseline also warms.</p>
 <p>This is a lumped heat balance, with one effective temperature for the entire rack. The heat map adds an illustrative offset of 6.6 °C per kW/U, capped at 13 °C, scaled by the fraction of power served. The diagram allocates removed heat by each path’s share of available capacity. It cannot predict chip temperature, safe runtime or shutdowns. The warning level is your study threshold. External cooling power is independent. A pump trip removes one CDU, an air fault removes all air capacity. Grid events start at zero and follow the transfer settings from Power. Playback compresses ten minutes into twenty seconds.</p></details></section>`;
 $('#rt-fault').value=p.fault;
 const updateFlow=loop($('#rt-loop'));
 function plot(){
  const top=Math.max(p.threshold+5,Math.ceil(Math.max(data.temp,base.temp,data.series[0].temp)/5)*5+2),low=p.supply-2;
  const y=v=>238-212*(v-low)/(top-low);
  const path=a=>a.filter((_,i)=>i%2===0).map(({s,temp},i)=>(i?'L':'M')+(58+s*1.05)+' '+y(temp).toFixed(2)).join('');
  $('#rt-chart').innerHTML=`<svg viewBox="0 0 716 280" role="img" aria-label="Modeled temperature over ten minutes, in degrees Celsius">
   <defs><linearGradient id="rt-gradient" x2="0" y2="1"><stop stop-color="#55d3ff" stop-opacity=".27"/><stop offset="1" stop-color="#55d3ff" stop-opacity=".01"/></linearGradient></defs>
   ${[0,1,2,3,4].map(i=>`<path d="M58 ${238-i*53}H688" stroke="#284056"/><text x="48" y="${243-i*53}" text-anchor="end">${Math.round(low+(top-low)*i/4)}°</text>`).join('')}
   ${[0,2,4,6,8,10].map(i=>`<path d="M${58+63*i} 26V238" stroke="#284056"/><text x="${58+63*i}" y="264" text-anchor="middle">${i}:00</text>`).join('')}
   <path d="${path(data.series)}V238H58Z" fill="url(#rt-gradient)"/>
   <path d="M58 ${y(p.threshold)}H688" stroke="#ffac79" stroke-dasharray="6 7" stroke-width="2"/>
   <path d="${path(data.series)}" stroke="#5bd7ff" stroke-width="3" fill="none"/>
   <path d="${path(base.series)}" stroke="#65e7bd" stroke-dasharray="6 6" stroke-width="2.5" fill="none"/>
   <path id="rt-marker" stroke="#d3ecff" stroke-opacity=".55"/><circle fill="#031523" r="6" stroke="#fff" stroke-width="3" id="rt-dot"/></svg>`;
  $('#rt-title').textContent=faults[p.fault];
  $('#rt-warning').textContent=`${t.cdu} CDU${t.cdu===1?'':'s'} installed · ${fmt(data.cooling)} kW available`+(p.fault==='pump'&&!t.cdu?'. Install a CDU to test a pump trip.':'');
  const msg=data.first===null?'Below '+p.threshold+' °C for all 10 minutes':'Warning level reached at '+time(data.first);
  $('#rt-verdict').innerHTML=`<strong>${msg}</strong><p>At 10:00 the model reaches ${fmt(data.temp)} °C, compared with ${fmt(base.temp)} °C under normal cooling. ${data.loss?fmt(data.shortfall)+' kWh of demand goes unserved over '+data.loss+' seconds.':'The power system supports the requested load throughout.'}</p>`;
  function draw(){
   const sample=data.series[s],x=58+s*1.05;
   const air=p.fault==='fan'?0:p.air;
   updateFlow({...sample,air,liquid:Math.max(0,data.cooling-air),fault:p.fault,motion});
   $('#rt-time').textContent=time(s);$('#rt-scrub').value=s;
   $('#rt-kw').textContent=fmt(sample.kw)+' kW';$('#rt-remove').textContent=fmt(sample.removed)+' kW';
   $('#rt-temp').textContent=sample.temp.toFixed(1)+' °C';
   $('#rt-marker').setAttribute('d','M'+x+' 26V238');
   $('#rt-dot').setAttribute('cx',x);$('#rt-dot').setAttribute('cy',y(sample.temp));
   $('#rt-time').textContent=time(s)+' · '+sample.source;
  }
  draw();return draw;
 }
 let paint=plot();
 function pause(){playing=false;cancelAnimationFrame(frame);$('#rt-start').textContent=s===600?'Replay':s?'Resume':'Run test'}
 function tick(now){
  if(!playing)return;
  if(now-prev>=1000/30){const advance=Math.floor((now-prev)*.03);prev+=advance/.03;s=Math.min(600,s+advance);paint()}
  if(s===600)pause();else frame=requestAnimationFrame(tick);
 }
 listen($('#rt-start'),'click',()=>{
  if(playing)return pause();
  if(s===600)s=0;
  prev=performance.now();playing=true;$('#rt-start').textContent='Pause';tick(prev);
 });
 listen($('#rt-reset'),'click',()=>{s=0;pause();paint()});
 listen($('#rt-scrub'),'input',e=>{s=Number(e.target.value);pause();paint()});
 listen($('#rt-export'),'click',()=>{
  const lines=['Time (s),Supply,Served (kW),Heat removed (kW),Temperature (C),Baseline (C),Warning (C)'];
  data.series.forEach(({s,source,kw,removed,temp})=>lines.push([s,source,kw.toFixed(3),removed.toFixed(3),temp.toFixed(3),base.series[s].temp.toFixed(3),p.threshold].join(',')));
  const link=document.createElement('a');
  link.download='thermal-'+p.fault+'.csv';link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
 });
 listen($('#rt-return'),'click',()=>onBuild(data.series[s]));
 listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
 function update(delta){
  s=0;pause();p={...p,...delta};t=totals(p);data=run(p,p.fault);base=run(p);paint=plot();
 }
 listen($('#rt-fault'),'change',e=>{update({fault:e.target.value});onChange({fault:p.fault})});
 for(const input of root.querySelectorAll('[data-key]')){
  const key=input.dataset.key;
  listen(input,'input',()=>{update({[key]:Number(input.value)});$('#rt-'+key).textContent=input.value+' '+settings[key][1]});
  listen(input,'change',()=>onChange({[key]:Number(input.value)}));
 }
 return ()=>{pause();ac.abort();updateFlow.destroy?.()};
}
