const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {defs,normalize,run}=window.ODCLab;
const icons={
 shift:'M2 12h4l4-9 4 18 4-9h4',
 buffer:'M4 6h15v12H4z M22 10v4 M8 12h7 M11.5 8.5v7',
 racks:'M4 3h16v5H4z M4 10h16v5H4z M4 17h16v4H4z M7 5.5h2 M7 12.5h2 M7 19h2',
 rates:'M3 4v16h18 M7 15l4-6 4 3 6-8 M17 4h4v4',
 cooling:'M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12z M9 14q0 3 3 3',
 heat:'M5 21c-6-7 6-10 0-17 M12 21c-6-7 6-10 0-17 M19 21c-6-7 6-10 0-17',
 calc:'M5 2h14v20H5z M8 6h8 M9 11h.2 M15 11h.2 M9 15h.2 M15 15h.2 M9 18h.2 M15 18h.2',
 go:'M5 12h14 M13 6l6 6-6 6',external:'M6 18 18 6 M7 6h11v11',
 pin:'M5 3h14 M8 3v7l-4 5h16l-4-5V3 M12 15v7',
 csv:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
 share:'M9 15l6-6 M12 6l2-2a4 4 0 0 1 6 6l-3 3 M12 18l-2 2a4 4 0 0 1-6-6l3-3',
 restart:'M3 10a9 9 0 1 1 2 8 M3 4v6h6',
 explore:'M12 2a10 10 0 1 0 .01 0 M2 12h20 M12 2q-9 10 0 20q9-10 0-20',
 find:'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M15 15l6 6'
};
const icon=k=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const labs={
 shift:['Grid shift','Can a training run fit under the grid limit?','Compare all 24 start times for a fixed job and keep the same amount of work.','start hours job cap base pue','off peak from span'],
 buffer:['Battery','Can storage cover the shortfall?','Test usable energy, discharge power and reserve against a full day of demand.','battery output reserve eff cap',''],
 racks:['Rack fit','How many racks can this hall support?','Work backward from power, cooling and space to find the limiting resource.','density space cold cap pue',''],
 rates:['State rates','Where does electricity cost less?','Compare the same load across US states using EIA industrial price benchmarks.','state pue',''],
 cooling:['Water trade-off','When does lower water use pay off?','Compare two cooling designs at the same IT load and find the break-even water price.','pue wue dry altwue water','off peak from span'],
 heat:['Heat reuse','How much waste heat has a customer?','Match recoverable heat with hourly demand and value the heat actually used.','capture demand days price','']
};
const presets={
 shift:{},tight:{cap:14,job:9,start:17,hours:8,battery:30,output:7},
 flat:{shape:'flat',base:6,job:2,hours:24,cap:10,pue:1.18,peak:9,off:9},
 warm:{base:21,job:6,cap:34,pue:1.18,wue:1.8,water:12,dry:1.29,altwue:.08}
};
const labels={
 base:['Base IT peak','MW'],job:['Training load','MW'],hours:['Job length','h'],start:['Start hour',''],pue:['Facility PUE',''],cap:['Grid limit','MW'],
 off:['Off-peak rate','¢/kWh'],peak:['Peak rate','¢/kWh'],from:['Peak begins',''],span:['Peak length','h'],
 battery:['Stored energy','MWh'],output:['Discharge limit','MW'],reserve:['Held in reserve','%'],eff:['Round-trip efficiency','%'],
 density:['Power per rack','kW'],space:['Rack positions',''],cold:['IT cooling limit','MW'],
 wue:['A · Water use','L/kWh IT'],dry:['B · PUE',''],altwue:['B · Water use','L/kWh IT'],water:['Water price','$/m³'],
 capture:['Recoverable share','%'],demand:['Peak heat demand','MWth'],days:['Heating days','days'],price:['Heat value','$/MWhth']
};
const f=(x,n=2)=>Number(x).toLocaleString('en-US',{maximumFractionDigits:n});
const money=x=>'$'+f(x,Math.abs(x)<20?2:0);
const hour=h=>String(h%24).padStart(2,'0')+':00';
const diff=(n,unit='')=>(n>1e-6?'+':'')+f(n)+unit;
const describe=s=>`${f(s.job)} MW × ${s.hours} h · ${hour(s.start)}–${hour(s.start+s.hours)}`;
const allKeys=['start','hours','job','cap','base','shape','pue'];
const prices=['off','peak','from','span'];
let s=normalize(),lab='shift',baseline=null,example='shift',result,peek=17;
const stateNames={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
const states=Object.keys(rates).filter(k=>Object.hasOwn(stateNames,k)).sort((a,b)=>stateNames[a].localeCompare(stateNames[b]));
const tileRows=['AK . . . . . . . . . . ME','. . . . . . . . . . VT NH','WA ID MT ND MN WI . MI . NY MA RI','OR NV WY SD IA IL IN OH PA NJ CT .','CA UT CO NE MO KY WV VA MD DE . .','. AZ NM KS AR TN NC SC DC . . .','. . . OK LA MS AL GA . . . .','HI . . TX . . . . FL . . .'];
const sample=()=>{if(!states.includes(s.state))s.state=states[0]};
function input(k){
 if(k==='shape')return `<label class="tl-control"><span>Base profile</span><select data-k="shape"><option value="day">Daytime peak</option><option value="flat">Constant</option>${s.curve?'<option value="custom">My 24 hours</option>':''}</select></label>`;
 if(k==='state')return `<label class="tl-control"><span>US state</span><select data-k="state">${states.map(c=>`<option value="${c}">${stateNames[c]}</option>`).join('')}</select></label>`;
 if(k==='base'&&s.shape==='custom')return '';
 const [,min,max,step]=defs[k], [text,unit]=labels[k], name=(lab==='cooling'&&k==='pue'?'A · PUE':text);
 if(['start','from'].includes(k))return `<label class="tl-control"><span>${name}</span><select data-k="${k}">${Array.from({length:24},(_,i)=>`<option value="${i}">${hour(i)}</option>`).join('')}</select></label>`;
 return `<label class="tl-control"><span>${name}</span><span class="tl-number"><input type="number" required data-k="${k}" min="${min}" max="${max}" step="${step===1?1:'any'}" value="${s[k]}" inputmode="decimal" aria-label="${name} ${unit}"><small>${unit}</small></span></label>`;
}
function inputs(){
 const [,title,,main,extra]=labs[lab], keys=main.split(' '),rest=allKeys.filter(k=>!keys.includes(k));
 if(lab==='shift')keys.push('shape');
 $('#inputs').innerHTML=`<h2>${title}</h2>${keys.map(input).join('')}
 ${lab==='shift'?'<button type="button" class="tl-frontier" data-act="frontier">'+icon('rates')+' Explore 576 schedules</button>':`<details><summary>Shared workload</summary>${rest.map(input).join('')}</details>`}
 ${extra?`<details><summary>Electricity rates</summary>${prices.map(input).join('')}</details>`:''}`;
 $$('[data-k]').forEach(n=>n.value=n.dataset.k==='job'?+s.job.toFixed(4):s[n.dataset.k]);
 $('#curve').value=s.curve?.join(', ')||'';$('#curve-msg').textContent='';$('#input-note').textContent='';
 $('#example').value=example;
 $$('#labs button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lab===lab)));
}
const button=(cmd,txt)=>`<button type="button" class="tl-action" data-act="${cmd}">${txt} ${icon('go')}</button>`;
const metrics=arr=>`<div class="tl-metrics">${arr.map(([k,v,u,cl])=>`<div><span>${k}</span><b class="${cl||''}">${v} <small>${u||''}</small></b></div>`).join('')}</div>`;
function note(text,action='',warn=false){return `<div class="tl-tip ${warn?'tl-warn':''}"><div>${text}</div>${action}</div>`}
const m=(x,u='MW')=>f(x)+' '+u;
const source=(url,name)=>`<a href="${url}" target="_blank" rel="noopener">${name} ↗</a>`;
const common='This is an illustrative 24-hour day, repeated across midnight. All clocks use local hours with no daylight-saving adjustment. Each step is one hour. Facility MW = (base IT + training IT) × PUE. PUE is total facility energy divided by IT energy. Rates in US cents per kWh cover energy only. Excludes demand charges, taxes and fees.';
const method={
 shift:'The base profile is either constant, your own readings or an illustrative daytime curve scaled to your peak. A continuous job may cross midnight. The solver checks every whole-hour start. It minimizes MWh above the cap, then energy cost, then peak MW, then start hour. Costs assume the full requested load is served, even in hours over the limit. No work is dropped.',
 buffer:'One precharged battery starts at midnight. Capacity is stated as deliverable AC energy before reserve. Each hour it discharges the least of the excess, remaining usable energy and MW limit. No same-day charging. Refill electricity = energy delivered ÷ round-trip efficiency, accounted separately after the day. This tests one day only and does not establish backup duration for a real facility.',
 racks:'Usable IT MW = the smaller of grid limit ÷ PUE and cooling limit. Divide by rack MW, round down, then cap by physical positions. Required racks round up from peak IT load. This is a power and space envelope. It excludes layout, cabling, structural limits and redundancy.',
 rates:'These are industrial average prices from the US Energy Information Administration via the ODC Matrix data export. Multiply daily facility kWh by cents per kWh ÷ 100. The state comparison ignores custom time bands. Tariff, transmission and demand charges can vary by site. The scenario peak still needs a grid connection.',
 cooling:'Each design has a constant PUE and a water usage effectiveness (WUE) in liters of on-site water per kWh of IT energy. Daily cubic meters = WUE × IT MWh. Break-even price = (B electricity bill − A electricity bill) ÷ (A water − B water). This excludes water for grid generation, capital costs and weather effects. The two designs assume the same work.',
 heat:'An illustrative hourly space-heating profile peaks in the morning. Matched heat is the smaller of customer demand and IT heat × capture share each hour. Multiply matched MWh by the heating days and heat value. Assumes sufficient delivery temperature and no additional network losses, storage or heat pump cost. Gross value excludes equipment costs.'
};
const refs={
 shift:[['https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/how-were-making-data-centers-more-flexible-to-benefit-power-grids/','Google on flexible computing'],['https://www.energy.gov/cmei/femp/evaluating-your-utility-rate-options','DOE rate guide']],
 buffer:[['https://www.dominionenergy.com/virginia/save-energy/targeted-sector-programs/','Dominion demand response']],
 racks:[['https://docs.nvidia.com/dgx-superpod/design-guides/dgx-superpod-data-center-design-h100/latest/planning.html','NVIDIA deployment planning']],
 rates:[['https://www.eia.gov/electricity/monthly/','EIA Electric Power Monthly']],
 cooling:[['https://datacenters.lbl.gov/index.php/most-popular-tools-downloads','Berkeley Lab tools']],
 heat:[['learn-cooling.html','Cooling and water']]
};

const total=(rows,k)=>rows.reduce((n,r)=>n+r[k],0);
function graph(a,b,la,lb,limit=null,unit='MW',bands=false){
 const w=720,H=208,L=44,R=708,x=i=>L+(R-L)*i/24;
 const top=Math.max(1,Math.ceil(Math.max(limit||0,...a,...b)*1.13/4)*4);
 const y=v=>H-((H-16)*v/top);
 const trace=t=>t.map((v,i)=>`${i?'L':'M'}${x(i)},${y(v)} H${x(i+1)}`).join(' ');
 const line=(t,k)=>`<path d="${trace(t)} V${H} H${L}Z" fill="url(#fill${k})"/><path d="${trace(t)}" fill="none" stroke="var(--${k})" stroke-width="2.3" stroke-linejoin="round"/>`;
 return `<div class="tl-legend"><span>${la}</span><span>${lb}</span>${limit!==null?'<span>Grid limit</span>':''}${bands?'<span>Peak rate</span>':''}</div>
 <svg viewBox="0 0 720 236" class="tl-graph" aria-label="Hourly ${unit}. Use the hour selector for individual readings." role="img">
 <defs>${['a','b'].map(k=>`<linearGradient id="fill${k}" x2="0%" y2="100%"><stop stop-color="var(--${k})" stop-opacity=".34"/><stop offset="100%" stop-color="var(--${k})" stop-opacity=".015"/></linearGradient>`).join('')}</defs>
 ${result.rows.map((r,i)=>bands&&r.high?`<rect x="${x(i)}" y="11" width="${x(1)-x(0)}" height="197" fill="#ffb66d12"/>`:'').join('')}
 ${[0,1,2,3,4].map(i=>`<line x1="44" y1="${y(top*i/4)}" x2="708" y2="${y(top*i/4)}" stroke="#304863"/><text x="37" y="${y(top*i/4)+5}" text-anchor="end">${top*i/4}</text>`).join('')}
 ${[0,4,8,12,16,20,24].map(i=>`<text x="${x(i)}" y="230" text-anchor="${i===24?'end':'middle'}">${i===24?'24':hour(i).slice(0,2)}</text>`).join('')}
 ${line(a,'a')}${line(b,'b')}
 ${limit!==null?`<path d="M44 ${y(limit)}H708" stroke="#ffb674" stroke-width="2" stroke-dasharray="6 5"/>${a.map((v,i)=>v>limit+1e-7?`<rect x="${x(i)}" y="${y(v)}" width="${x(1)-x(0)}" height="${y(limit)-y(v)}" fill="#ff905d55"/>`:'').join('')}`:''}
 <rect id="at-hour" x="${x(peek)}" y="10" width="${x(1)-x(0)}" height="198" fill="#b8deff1b" stroke="#d7fbff80" stroke-width="1"/>
 </svg><div class="tl-inspect"><output id="readout"></output><label>Inspect hour<input type="range" id="hour" min="0" max="23" value="${peek}" aria-label="Inspect hour"></label></div>`;
}
function inspect(h){
 peek=h;
 const r=result.rows[h],a=$('#at-hour');
 if(!a)return;
 a.setAttribute('x',44+664*h/24);$('#hour').value=h;
 $('#hour').setAttribute('aria-valuetext',hour(h));
 const txt=lab==='heat'?`${m(r.need,'MWth')} needed · ${m(r.heat,'MWth')} used`:lab==='buffer'?`${m(r.served)} supplied · ${m(r.balance,'MWh')} left · ${m(r.short)} over`:`${m(r.mw)} · ${r.rate}¢/kWh · ${money(r.cost)}${r.over?' · '+m(r.over)+' over':''}`;
 $('#readout').innerHTML=`<b>${hour(h)}</b> ${txt}`;
}
function slide(k,txt,max=defs[k][2]){
 return `<label class="tl-slide">${txt}<input type="range" data-slide="${k}" min="${defs[k][1]}" max="${max}" step="${defs[k][3]}" value="${s[k]}"><b>${k==='start'?hour(s[k]):f(s[k])}</b></label>`;
}
function measure(list){
 const top=Math.max(.01,...list.map(x=>x[1]));
 return `<div class="tl-bars">${list.map(([title,n,u])=>`<div><span>${title}</span><i><i style="width:${100*n/top}%"></i></i><b>${m(n,u)}</b></div>`).join('')}</div>`;
}
function scheduleView(){
 const {day:d,best:b,floor,rows}=result;
 const saving=d.cost-b.cost;
 const now=d.breaches===0?'Within limit':`${d.breaches} h above limit`;
 const changed=b.start!==s.start&&(Math.abs(saving)>.001||d.excess-b.excess>.001||d.peak-b.peak>.001);
 const suggestion=changed?
  `<strong>Start at ${hour(b.start)}.</strong> ${b.excess>0?m(b.excess,'MWh')+' still exceeds the limit.':'The full job fits.'} ${Math.abs(saving)>.01?money(Math.abs(saving))+(saving>0?' less':' more')+' in energy charges.':''}`:
  `<strong>${d.breaches?'No start time fits.':'This start is optimal.'}</strong> ${d.breaches?'The lowest achievable peak is '+m(floor)+'. Try a smaller job or test a battery.':'No other start improves the result under these assumptions.'}`;
 return metrics([['Peak demand',f(d.peak),'MW'],['Energy cost',money(d.cost),'/ day'],['Grid check',now,'',d.breaches?'warn':'ok']])+
 graph(rows.map(r=>r.mw),rows.map(r=>r.base*s.pue),'Total MW','Base + overhead',s.cap,'MW',true)+
 slide('start','Move the job')+
 note(suggestion,changed?button('best','Use '+hour(b.start)):button('buffer','Test battery'),d.breaches>0&&!changed)+
 `<details class="tl-d"><summary>Compare every start time</summary><p>Each option schedules ${m(s.hours*s.job,'MWh')} of training. The smallest possible peak is ${m(floor)}.</p>
 <div class="tl-hours">${result.alternatives.map(q=>`<button type="button" data-time="${q.start}" aria-pressed="${s.start===q.start}" class="${q.breaches?'hot':''}"><b>${hour(q.start)}</b>${money(q.cost)}<small>${q.breaches?q.breaches+' h over':'Fits'}</small></button>`).join('')}</div></details>`;
}
function batteryView(){
 const {buffer:b,day:d,rows}=result;
 return metrics([['Usable energy',f(b.usable),'MWh'],['Peak after',f(b.peak),'MW'],['Still above cap',f(b.short),'MWh',b.short>1e-7?'warn':'ok']])+
 graph(rows.map(r=>r.mw),rows.map(r=>r.after),'Unassisted MW','After battery',s.cap)+
 note(!d.excess?'No discharge needed. Grid demand already fits the limit.':`<strong>${b.first<0?'The full day fits.':'First shortfall at '+hour(b.first)+'.'}</strong> Covering every excess hour takes at least ${m(b.required)} of output and ${m(d.excess,'usable MWh')}.`,d.excess>0&&s.reserve<100&&d.excess/(1-s.reserve/100)<=2000&&b.required<=500?button('size','Size to fit'):'',b.short>1e-7)+
 `<p>Delivering ${m(b.used,'MWh')} requires ${m(b.refill,'MWh')} to refill later. This test starts full with no same-day recharge.</p>`;
}
function rackView(){
 const {racks:r,peakIT}=result,limit=[['Power',r.grid],['Cooling',s.cold],['Space',s.space*s.density/1000]];
 const bottleneck=limit.filter(x=>Math.abs(x[1]-r.limit)<1e-7).map(x=>x[0]).join(' + ');
 return metrics([['Racks needed',f(r.goal)],['Racks possible',f(r.count)],['Shortfall',f(r.gap),'racks',r.gap?'warn':'ok']])+
 `<h3>Equivalent IT capacity</h3>`+measure([...limit,['Peak IT demand',peakIT]])+slide('density','kW per rack')+
 note(`<strong>${bottleneck} limits the hall.</strong> ${r.count} whole racks provide ${m(r.budget)} of IT capacity. ${r.gap?'The peak job needs '+m(peakIT)+'.':'This covers your scheduled peak.'}`,button('engineer','Engineer Mode'),!!r.gap);
}
function rateView(){
 const {day:d}=result,rank=states.slice().sort((a,b)=>rates[a][0]-rates[b][0]),rate=rates[s.state][0];
 const daily=k=>rates[k][0]*10*d.energy;
 const cheap=rank[0];
 return metrics([['Industrial energy',f(rate),'¢/kWh'],['One day',money(daily(s.state))],['Cost rank',rank.indexOf(s.state)+1,'/ '+rank.length]])+
 `<div class="tl-map">${tileRows.map(row=>row.split(' ').map(k=>states.includes(k)?`<button type="button" data-state="${k}" style="--tile:${Math.round(100*rank.indexOf(k)/(rank.length-1))}%" title="${stateNames[k]} · ${rates[k][0]}¢/kWh" aria-label="${stateNames[k]}, ${rates[k][0]} cents per kWh" aria-pressed="${s.state===k}">${k}</button>`:'<i></i>').join('')).join('')}</div><div class="tl-key">Lower rate <i></i> Higher rate</div>`+
 note(`<strong>${stateNames[s.state]} · ${rates[s.state][1]}</strong><br>${money(daily(s.state)-daily(cheap))} above ${stateNames[cheap]} for ${m(d.energy,'MWh')}. Industrial averages only. Actual tariffs vary.`,button('flat','Use flat rate'))+
 `<p>Source · <a href="https://www.eia.gov/electricity/monthly/">EIA Electric Power Monthly</a>. Applying a rate sets both price bands.</p>`;
}
function coolingView(){
 const {cooling:c,day:d}=result;
 const change=Math.abs(c.delta);
 const msg=c.breakEven!=null&&c.breakEven>0?`Break-even water price is ${money(c.breakEven)}/m³.`:'No crossover at positive water prices.';
 return metrics([['Water A',f(c.wet),'m³/day'],['Water B',f(c.alt),'m³/day'],['B − A per day',(c.delta<0?'−':c.delta>0?'+':'')+money(change),'',c.delta>0?'warn':'ok']])+
 '<h3>Daily electricity and water</h3>'+measure([['A · electricity',d.energy,'MWh'],['B · electricity',d.it*s.dry,'MWh']])+measure([['A · water',c.wet,'m³'],['B · water',c.alt,'m³']])+
 note(`<strong>${msg}</strong> B uses ${f(Math.abs(c.saved))} m³ ${c.saved>=0?'less':'more'} water per day. Its peak is ${m(result.peakIT*s.dry)}, ${result.peakIT*s.dry>s.cap?'above':'within'} the grid limit.`)+
 `<p>Combined daily bills · A ${money(d.cost+c.wet*s.water)} · B ${money(c.altCost+c.alt*s.water)}. Same IT work for both designs.</p>`;
}
function heatView(){
 const {reuse:t,rows}=result;
 return metrics([['Used today',f(t.heat),'MWhth'],['Demand met',t.need?f(100*t.heat/t.need,1)+'%':'—'],['Season value',money(t.value)]])+
 graph(rows.map(r=>r.need),rows.map(r=>r.heat),'Demand MWth','Heat used',null,'MWth')+
 note(`<strong>${m(t.annual,'MWhth')} delivered across ${s.days} days.</strong> ${f(total(rows,'reused')-t.heat)} MWhth of recoverable heat goes unmatched on a typical heating day.`)+
 '<p>Heat is matched hour by hour. Gross value assumes a customer able to accept the heat at its available temperature.</p>';
}

const views={shift:scheduleView,racks:rackView,buffer:batteryView,cooling:coolingView,rates:rateView,heat:heatView};
function values(r){
 const x=r.s;
 return {shift:[['Peak MW',r.day.peak],['Energy $',r.day.cost],['Excess MWh',r.day.excess]],
 buffer:[['Peak MW',r.buffer.peak],['Delivered MWh',r.buffer.used],['Excess MWh',r.buffer.short]],
 racks:[['Racks needed',r.racks.goal],['Possible',r.racks.count],['Shortfall',r.racks.gap]],
 cooling:[['Water saved m³',r.cooling.saved],['B − A $',r.cooling.delta]],
 rates:[['Rate ¢/kWh',rates[x.state]?.[0]||0],['Daily $',(rates[x.state]?.[0]||0)*r.day.energy*10]],
 heat:[['Used MWhth',r.reuse.heat],['Season $',r.reuse.value]]}[lab];
}
function results(){
 result=run(s);
 const out=$('#out');
 const keep=$('#out details[open]');
 out.innerHTML=views[lab]();
 if(keep&&$('#out details'))$('#out details').open=true;
 inspect(peek);
 $('#math').innerHTML=`<p>${method[lab]}</p><p>${common}</p><p>Illustrative inputs for education and early planning. Check site data before making design decisions.</p><p>${refs[lab].map(r=>source(...r)).join(' · ')}</p>`;
 $('#comparison').innerHTML='';
 if(baseline){
   const last=values(run(baseline));
   $('#comparison').innerHTML=`<div class="tl-diff"><b>Change from pinned day</b><span>${describe(baseline)}</span><div>${values(result).map(([k,n],i)=>`<span>${k} <b>${diff(n-last[i][1])}</b></span>`).join('')}</div><button type="button" data-act="swap">Swap days</button> <button type="button" data-act="clear">Clear</button></div>`;
 }
}
function refresh(){sample();inputs();results()}
function edit(values,redraw=true){
 s=normalize({...s,...values});
 example='edited';$('#example').value=example;
 if(redraw)inputs();results();
}
function choose(name,scroll=false){
 lab=name;refresh();
 if(scroll)$('#lab').scrollIntoView({block:'start',behavior:'instant'});
}
function unpack(){
 try{
  const q=new URLSearchParams(location.hash.slice(1));
  if(Object.hasOwn(labs,q.get('lab')))lab=q.get('lab');
  if(q.has('day')){
    s=normalize(JSON.parse(q.get('day')));example='edited';
    if(q.has('pin'))baseline=normalize(JSON.parse(q.get('pin')));
  }
 }catch{baseline=null;s=normalize();example='shift';$('#tl-notice').textContent='This link was incomplete. Showing a sample day.'}
}
function pack(){
 const q=new URLSearchParams({lab,day:JSON.stringify(s)});
 if(baseline)q.set('pin',JSON.stringify(baseline));
 return location.href.split('#')[0]+'#'+q.toString();
}
function csv(){
 const lines=[['ODC Matrix',lab],['Inputs','Current','Baseline']];
 for(const k of Object.keys(s)){
   const fmt=(a)=>Array.isArray(a)?a.join(' '):a??'';
   lines.push([labels[k]?labels[k].join(' '):k,fmt(s[k]),fmt(baseline?.[k])]);
 }
 const old=baseline?values(run(baseline)):[];
 values(result).forEach(([k,v],i)=>lines.push([k,v,old[i]?.[1]??'']));
 lines.push([],['hour','base_IT_MW','training_MW','IT_MW','facility_MW','rate_cents_per_kWh','energy_USD','excess_MW','battery_MW','remaining_MWh','after_battery_MW','uncovered_MW','A_water_m3','B_water_m3','B_electricity_USD','available_MWth','demand_MWth','matched_MWth']);
 for(const r of result.rows)lines.push([hour(r.h),r.base,r.job,r.it,r.mw,r.rate,r.cost,r.over,r.served,r.balance,r.after,r.short,r.water,r.other,r.altCost,r.reused,r.need,r.heat]);
 lines.push([],['start','energy_USD','peak_MW','excess_MWh','hours_over_limit']);
 for(const d of result.alternatives)lines.push([hour(d.start),d.cost,d.peak,d.excess,d.breaches]);
 const file=lines.map(line=>line.map(cell=>'"'+String(typeof cell==='number'?+cell.toFixed(6):cell).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([file],{type:'text/csv'}));a.download='odc-'+lab+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('#labs').innerHTML=Object.entries(labs).map(([k,v])=>`<button type="button" data-lab="${k}">${icon(k)} ${v[0]}</button>`).join('');
$('#labs').onclick=e=>{const n=e.target.closest('[data-lab]');if(n)choose(n.dataset.lab)};
$('#inputs').oninput=e=>{
 const n=e.target,k=n.dataset.k;
 if(!k)return;
 if(!n.validity.valid){$('#input-note').textContent='Showing the last valid result. Enter '+defs[k][1]+' to '+defs[k][2]+(defs[k][3]===1?' in whole units.':'.');n.setAttribute('aria-invalid','true');return}
 n.removeAttribute('aria-invalid');$('#input-note').textContent='';
 edit({[k]:n.value},k==='shape');
};
$('#inputs').addEventListener('focusout',e=>{
 const n=e.target;if(!n.dataset.k||!n.isConnected)return;
 n.value=n.dataset.k==='job'?+s.job.toFixed(4):s[n.dataset.k];n.removeAttribute('aria-invalid');$('#input-note').textContent='';
});
$('#use-curve').onclick=()=>{
 const a=$('#curve').value.trim().split(/[\s,;]+/).map(Number);
 if(a.length!==24||a.some(v=>!Number.isFinite(v)||v<0||v>500)){
    $('#curve-msg').textContent='Enter exactly 24 readings between 0 and 500 MW.';return
 }
 edit({curve:a,shape:'custom'});$('#curve-msg').textContent='Your 24 readings are active across all six labs.';
};
$('#example').onchange=e=>{example=e.target.value;s=normalize(presets[example]);refresh()};
$('#restart').onclick=()=>{if(example==='edited')example='shift';s=normalize(presets[example]);baseline=null;refresh()};
$('#pin').onclick=()=>{baseline=normalize(s);results();$('#tl-notice').textContent='Pinned this day. Edit any input to compare.'};
$('#share-day').onclick=()=>{$('#link').value=pack();$('#copied').textContent='';$('#share-box').showModal();$('#link').select()};
$('#copy-link').onclick=async()=>{
 const el=$('#link');el.select();
 try{await navigator.clipboard.writeText(el.value);$('#copied').textContent='Link copied.'}
 catch{el.focus();el.select();$('#copied').textContent='Copy the selected address.'}
};
$('#close-share').onclick=()=>$('#share-box').close();
$('#csv').onclick=csv;
for(const k of ['pin','restart','csv','share-day'])$('#'+k).insertAdjacentHTML('afterbegin',icon(k==='share-day'?'share':k));
$('.tl-search span').innerHTML=icon('find');
$('#out').onpointermove=e=>{
 const svg=e.target.closest('.tl-graph');if(!svg||e.pointerType==='touch')return;
 const r=svg.getBoundingClientRect();inspect(Math.max(0,Math.min(23,Math.floor(((e.clientX-r.left)*720/r.width-44)*24/664))));
};
$('#out').oninput=e=>{
 const el=e.target;
 if(el.id==='hour')inspect(+el.value);
};
$('#out').onchange=e=>{
 const k=e.target.dataset.slide;
 if(k){edit({[k]:+e.target.value});$('#out [data-slide]')?.focus({preventScroll:true})}
};
$('#out').addEventListener('input',e=>{
 const el=e.target;if(!el.dataset.slide)return;
 el.nextElementSibling.textContent=el.dataset.slide==='start'?hour(+el.value):el.value;
});
$('#lab').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.state){edit({state:b.dataset.state});$('[data-state="'+s.state+'"]').focus({preventScroll:true});return}
 if(b.dataset.time){edit({start:+b.dataset.time});$('[data-time="'+s.start+'"]').focus({preventScroll:true});return}
 switch(b.dataset.act){
  case 'frontier':openFrontier();break;
  case 'best':edit({start:result.best.start});break;
  case 'buffer':choose('buffer');break;
  case 'size':edit({output:Math.ceil(1000*result.buffer.required)/1000,battery:Math.ceil(result.day.excess/(1-s.reserve/100))});break;
  case 'swap':{const old=s;s=baseline;baseline=old;example='edited';refresh();break}
  case 'clear':baseline=null;$('#tl-notice').textContent='';results();break;
  case 'engineer':location.assign('studio/engineer.html');break;
  case 'flat':edit({peak:rates[s.state][0],off:rates[s.state][0]});choose('shift');break;
 }
});
unpack();refresh();

const quick=[
 ['facility','Facility footprint','Estimate electricity, cost, water and carbon from a whole site.'],
 ['gpu','GPU cluster sizer','Turn model size and precision into GPUs, racks and power.'],
 ['racks','Rack density & floor space','Translate rack density into floor area and equipment count.'],
 ['cooling','Cooling plant','Estimate cooling tons, chillers, airflow and water flow.'],
 ['training','AI training cost','Estimate training compute, energy and time from model parameters and tokens.'],
 ['generators','Generator fuel','Explore diesel use and storage for a backup power event.'],
 ['latency','Network latency','See the effect of distance on fiber travel time between hubs.'],
 ['colo','Colocation bill','Estimate the cost of powering racks at regional electricity rates.'],
 ['prompt','Energy per AI answer','Scale published per-request estimates to a full workload.'],
 ['tiers','Downtime budget','Test an outage against a monthly or annual uptime target.'],
 ['build','Construction cost','Compare building and equipment budgets at different scales.']
];
/* Each trace follows one feature of the tool. All measurements are SVG viewBox units. */
const odcDrawings={
 '/tools/bom-studio':['Equipment','M29 5h67l19 17v34H29zM95 6v18h20M42 18h40M42 31h61M42 43h34','M83 41l7 7 15-16M132 13v39'],
 '/tech/vendors':['Suppliers','M12 52h136M20 51V24l29-14v42M56 51V12h42v39M106 51V26h33v25M64 22h26M64 33h26','M29 28h10M29 38h10M114 35h18M114 43h18'],
 '/tech/hardware/compare':['Compare','M32 10h40v42H32zM87 21h41v31H87zM36 20h32M36 29h32M91 32h33','M20 10v42M15 10h11M15 52h11M140 21v31M135 21h10M135 52h10'],
 '/twin':["Atlas","M80 5a26 26 0 1 1 0 52a26 26 0 1 1 0-52M80 5Q49 31 80 57Q111 31 80 5M54 31h52M60 16h40M60 46h40","M25 45Q46 8 80 31T135 17"],
 '/orbital/sentinel':["Satellite","M16 11h52v40H16zM92 11h52v40H92zM30 44l9-11 6 6 15-15M101 44l10-20 7 7 18-12","M9 31h142M80 8v46"],
 '/forensics/correlate':["Evidence","M21 11h26v15H21zM21 36h26v15H21zM109 17h30v28h-30zM47 18L80 31 47 43M80 31h29","M20 18h14l6-5M20 43h13l7 6M113 34l8-9 8 6 12-11"],
 '/sim/scale-across':["Fiber","M10 14h30v34H10zM120 14h30v34H120zM45 19h70M45 42h70","M19 31h25q10-21 20 0t20 0t20 0h37"],
 '/sim/800v-sst':["Power","M14 11h30v40H14zM59 11h40v40H59zM114 11h30v40h-30zM18 17h22M118 44h22","M6 31h60l17-19-9 19h16L73 50l7-19h74"],
 '/sim/frontier-arbitrage':["Economics","M19 6v46h126M31 51V34h13v17M59 51V24h13v27M87 51V16h13v35M115 51V8h13v43","M21 23l32 11 30-16 31 8 29-21"],
 '/live/nerve':["Observations","M80 5a26 26 0 1 0 0 52a26 26 0 1 0 0-52M80 14a17 17 0 1 0 0 34a17 17 0 1 0 0-34","M8 31h42l9-10 9 19L81 4l10 51 10-31 7 7h44"],
 '/tools/fiscal-ledger':["Finance","M17 31h126M80 6v50M26 31V17h15v14M54 31V8h15v23M94 31v16h15V31M122 31v9h15v-9","M16 49L45 35 65 39 107 13 144 9"],
 '/legal/covenants':["Planning","M32 6h81v50H32zM47 16h38M47 27h29M47 38h25M47 48h21","M88 34l14 12 28-34"],
 '/tools/permit-physics':["Siting","M20 48V22l21-12 21 12v26zM8 48h144M130 12v36M136 12v36","M69 23q10 8 0 16M82 16q20 15 0 30M99 8q30 23 0 46"],
 '/legal/global-compliance':["Reporting","M38 46a26 26 0 1 1 45 0M60 11v8M39 21l7 6M81 21l-7 6M99 14h35M99 26h25M99 38h35","M45 46l15-9 18-17M96 46l11 7 31-29"],
 '/forum':["Discussion","M19 8h77v28H54L42 47V36H19zM100 21h41v26h-15v9l-11-9H77v-7","M32 18h49M32 26h30M105 32h23M105 39h14"],
 '/policy/moratoriums':["Policy","M25 50h108M37 43h86M42 19v23M53 19v23M80 19v23M107 19v23M118 19v23M29 16l51-13 51 13Z","M59 35l13 8 26-21"],
 '/power/nuclear-btm':["Power","M43 6l-19 50M43 6l19 50M32 34h22M20 22h45M31 41h25M95 11a22 22 0 1 1 0 42a22 22 0 1 1 0-42","M14 22h29l24 13h24l6-22 9 35 8-16h32"],
 '/tools/site-finder':["Siting","M80 3l30 15v26L80 59 50 44V18zM50 18l60 26M80 3v56M50 44l60-26","M80 9l24 12-4 17-20 8-12-8-15-18z"],
 '/tools/civic-brief':["Public review","M45 5h42v52H45zM93 10h23v43H93M53 16h22M53 25h15M53 34h21M53 43h12","M22 46h12l10-9 11 10 36-24 11 9h36"],
 '/live/inference':["Networks","M29 31a12 12 0 1 1 0 .1M17 8a23 23 0 1 1 0 46M120 31h23M130 15v32","M17 31Q65-6 130 15M17 31Q65 68 130 47M17 31H130"],
 '/careers/radar':["Careers","M18 53h124M33 53V36h22v17M69 53V25h22v28M105 53V13h22v40","M16 43L49 21l24 5 40-20 18 4"],
 '/developers/mcp':["Developer","M29 16L9 31l20 15M131 16l20 15-20 15M92 8L68 54","M28 31h18l9-11 11 21 12-10h18l11-12 11 12h14"],
 '/verify':["Evidence","M29 7h70v48H29zM41 18h38M41 28h14M41 38h22M85 45a18 18 0 1 1 0 .1","M75 28l9 9 15-18 14 14h26"],
 '/tools/campus-builder':["Design","M24 9h112v44H24zM34 16h25v14H34zM67 16h25v14H67zM100 16h25v14h-25zM34 39h58v8H34z","M124 48V35H47v-5M79 35V24M113 35V24"],
 '/tools/network-xray':["Simulation","M18 32Q48 57 78 41T141 23M39 22l12 20M103 14L78 41M103 14l38 9","M18 32Q55 -7 78 41Q105 60 141 23"],
 '/tech/teardown':["Hardware","M34 37l40 14 50-16v8L74 59 34 45ZM34 22l40 14 50-16M34 10l40 14 50-16L83 1 34 10","M34 28l40 14 50-16M74 42v9M74 36V24"],
 '/live/grid':["Grid","M17 14h126M17 31h126M17 48h126M32 7v48M80 7v48M128 7v48","M14 40h17l12-12 12 4 18-21 7 37 16-21 10 6 9-20 12 21 17-7"],
 '/live/pipeline':["Timeline","M25 53h112M31 53V41h11v12M52 53V28h11v25M73 53V34h11v19M94 53V21h11v32M115 53V10h11v43","M20 38l34-22 26 7 22-11 28-9"],
 '/tools/compute-econ':["Economics","M25 12h110v37H25zM32 20h18v22H32zM56 20h18v22H56zM80 20h18v22H80zM104 20h18v22h-18z","M18 31h23l11-7 14 14 16-14 12 10 15-6 18 3h15"],
 '/radar':["Updates","M80 5a26 26 0 1 1 0 52a26 26 0 1 1 0-52M80 17a14 14 0 1 1 0 28a14 14 0 1 1 0-28M26 31h108","M80 31l20-20M110 17q8 14 0 28M50 17q-8 14 0 28"],
 '/tools/embeds':["Widgets","M34 10h92v42H34zM34 20h92M46 15h6M57 15h6","M65 28l-9 8 9 8M84 25l-7 22M95 28l9 8-9 8"],
 '/intel/globe':['Atlas','M80 4a27 27 0 1 1 0 54a27 27 0 1 1 0-54M53 31h54M80 4C62 14 62 48 80 58M80 4c18 10 18 44 0 54M80 4v54M57 17Q80 26 103 17M57 45Q80 36 103 45','M29 46Q43 58 106 30Q145 10 126 12Q99 14 37 38Q23 45 29 46Z'],
 '/tech/hardware':['Hardware','M56 9h48v44H56zM63 16h34v30H63zM70 21v20h20V21zM35 12h12v12H35zM114 36h12v12h-12zM15 31h30v-4h11M104 27h19v-6h19M104 41h10M47 18h9M67 3v6m8-6v6m10-6v6m8-6v6M67 53v6m8-6v6m10-6v6m8-6v6','M8 45h33l8-8h14l7-6h20l7 4h14l18-18h22'],
 '/tools/rack-lab':['Simulator','M29 5h31v52H29zM34 12h21M34 18h21M34 24h21M34 30h21M34 36h21M34 42h21M34 48h21M79 20h13v23H79zM83 25v13m5-13v13M109 11h23v40h-23zM121 15a7 7 0 1 1 0 14a7 7 0 1 1 0-14M121 33a7 7 0 1 1 0 14a7 7 0 1 1 0-14','M60 15h11v11h8m13 0h8v-5h9m0 20h-9v-5h-8m-13 0h-8v11H60'],
 '/tech/stack':['Schematic','M16 10h28v14H16zM67 10h26v14H67zM116 10h28v14h-28zM67 39h26v14H67zM16 39h28v14H16zM116 39h28v14h-28zM30 24v15m50-15v15m50-15v15M44 17h23M93 17h23M44 46h23M93 46h23','M8 17h72v29h50V17h22'],
 '/tech/catalog':['Reference','M34 8h26l7 7h58v36H34zM34 21h91M44 28h23v16H44zM48 36h5l3-5 3 10 3-5h4M77 29h36M77 36h28M77 43h21M73 9h13M91 9h13M109 9h13','M13 51h112V15H67L60 8H34v43'],
 '/tools/compare':['Facilities','M24 51V32h19v19M54 51V19h19v32M85 51V9h19v42M115 51V25h19v26M12 51h136M31 38v6m31-19v19m31-29v29m31-13v13','M15 27h32V14h31V4h32v16h35'],
 '/tools/latency':['Network','M16 45h128M25 45Q80 8 135 45M25 45Q80 -26 135 45M25 45v8m110-8v8M65 45l6-14 6 20 6-28 6 29 6-15 5 8','M25 45Q80 -26 135 45Q80 8 25 45Z'],
 '/tools/impact':['Community','M23 50V24l17-14 17 14v26zM36 50V35h8v15M80 9C72 23 66 27 66 35a14 14 0 1 0 28 0C94 27 88 23 80 9ZM106 50l14-41h4l14 41M109 19h26M105 29h34M110 47l21-18M134 47l-21-18','M13 50h44M68 35a12 12 0 1 0 24 0M106 50h41'],
 '/spotter':['Photography','M31 22V9h18M31 40v13h18M129 22V9h-18m18 31v13h-18M80 8a23 23 0 1 0 0 46a23 23 0 1 0 0-46M57 30h29M68 11l15 26M91 11L76 37M103 32H74M92 51L77 25M69 51l15-26','M31 31h26M80 8a23 23 0 1 1 0 46a23 23 0 1 1 0-46M103 31h26']
};
function odcDrawing(key){
 const art=odcDrawings[key];
 if(!art)return '';
 return `<svg class="odc-trace" aria-hidden="true" width="160" height="62" viewBox="0 0 160 62" fill="none" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"><path d="${art[1]}" stroke="#449aca"/><path d="${art[2]}" stroke="#50dbff"/><path d="${art[2]}" stroke-width="2" stroke="#e2fcff" stroke-dasharray="8 92" pathLength="100"/></svg>`
}

const destinations=[
 ["/tools/bom-studio","Bill of materials","Build an equipment list, check compatibility and export a cost estimate that flags missing quotes."],
 ["/tech/vendors","Vendor directory","Browse equipment suppliers by category and open their product references."],
 ["/tech/hardware/compare","Compare equipment","Compare published dimensions and estimate five years of ownership costs."],
 ["/twin","Capacity atlas","Move between a globe and a map to explore site capacity and coverage over time."],
 ["/orbital/sentinel","Radar archive","Compare dated satellite passes side by side and open the original Copernicus records."],
 ["/forensics/correlate","Evidence lab","Change the age and direction of twelve signals to see which assumptions drive the result."],
 ["/sim/scale-across","Optical links","Size a fiber route and compare the latency, optical margin and buffer demand."],
 ["/sim/800v-sst","800 V power lab","Compare conversion losses and test how a coolant interruption affects rack temperature."],
 ["/sim/frontier-arbitrage","Where to build","Compare four ways to power a campus, then explore the physics of orbital cooling."],
 ["/live/nerve","Earth monitor","Check seismic and space weather readings alongside timestamps and data availability."],
 ["/tools/fiscal-ledger","Fiscal ledger","Test how public outlays, abatements and equipment replacement affect local revenue."],
 ["/legal/covenants","Community conditions","Build a draft from 30 example clauses and inspect the assumptions behind each one."],
 ["/tools/permit-physics","Permit physics","Change a site scenario and compare estimated impacts at the property line."],
 ["/legal/global-compliance","Reporting worksheet","Calculate energy and water indicators and open the cited reporting guidance."],
 ["/forum","Evidence forum","Explore sourced questions, draft a response and join a moderated discussion with a passkey."],
 ["/policy/moratoriums","Policy tracker","Check the exact scope of a proposed bill, land use vote or permit delay."],
 ["/power/nuclear-btm","Power atlas","Find nearby sites and explore power projects, regional prices and distance rings."],
 ["/tools/site-finder","Site finder","Weight power, water and network factors across 120 locations."],
 ["/tools/civic-brief","Civic brief","Create a two-page hearing packet with water comparisons and ten questions."],
 ["/live/inference","Inference atlas","Model 10, 25 and 50 ms latency zones and edge synchronization."],
 ["/careers/radar","Career paths","Map an existing trade to 12 roles and compare published wage benchmarks."],
 ["/developers/mcp","Data tools","Run six read-only queries and inspect the structured response."],
 ["/verify","Corrections","Document a change to an atlas or policy record with a primary source."],
 ["/tools/campus-builder","Campus builder","Plan land, power and water for a 100 MW pod or a gigawatt campus."],
 ["/tools/network-xray","Network routes","Sever a corridor and watch traffic take a longer path."],
 ["/tech/teardown","Rack anatomy","Separate seven rack layers and follow the cooling loop."],
 ["/live/grid","Grid pulse","Compare hourly demand and generation mix in seven US grid regions."],
 ["/live/pipeline","Buildout timeline","Scrub from 2022 to 2030 to see how much capacity is operating or proposed."],
 ["/tools/compute-econ","Compute cost","Compare energy per prompt and cost per GPU-hour."],
 ["/radar","Change radar","Filter dated grid readings and site milestones or subscribe by RSS."],
 ["/tools/embeds","Embed studio","Publish a market benchmark or rack specification on your site."],
 ["/intel/globe", "Data center globe", "Rotate the Earth and inspect sites, operators and grid regions."],
 ["/tech/hardware", "Hardware index", "Search compute, networking, power, cooling and facility equipment. Pin up to four items."],
 ["/tools/rack-lab", "Rack & pod lab", "Change the rack, power bus or cooling loop and trace the heat."],
 ["/tech/stack", "Infrastructure X-ray", "Follow power, coolant and fiber through a facility."],
 ["/tech/catalog", "Technology catalog", "Look up cooling, energy, network and equipment terms."],
 ["/tools/compare", "Four-site comparison", "Compare capacity, location, grid region and network connections."],
 ["/tools/latency", "Fiber latency lab", "Estimate round-trip delay between data centers and cities."],
 ["/tools/impact", "In my backyard", "Model local power, water, backup generators and staffing."],
 ["/spotter", "Field Spotter", "Browse credited photographs or remove location metadata on your device."],
 ['studio/engineer.html','Engineer Mode','Design a 3D rack layout, pin a baseline and try a cooling failure.'],
 ['campus-3d.html#builder','Campus Studio','Explore a facility from the substation to a single data hall.'],
 ['inside.html','Inside a data center','Try equipment failures and compare airflow patterns.'],
 ['map.html','Infrastructure map','Find a facility and inspect nearby infrastructure layers.'],
 ['compare.html','Compare sites','Place two or more facilities next to each other.'],
 ['near.html','Nearby facilities','Search the atlas by location.'],
 ['pipeline.html','Build pipeline','Explore planned campuses and commissioning schedules.'],
 ['command.html','Command Center','Track operators, regional capacity and new construction.'],
 ['satellite.html','Satellite timeline','Follow site construction through satellite images.']
];
const library=[...Object.entries(labs).map(([k,v])=>[k,v[0],v[2],'Labs']),...quick.map(row=>[...row,'Calculators']),...destinations.map(row=>[...row,'Explorers'])];
let filter='All';
$('.tl-filters').innerHTML=['All','Labs','Calculators','Explorers'].map(t=>`<button type="button" data-filter="${t}">${t}<span>${library.filter(a=>a[3]===t||t==='All').length}</span></button>`).join('');
function catalog(){
 const q=$('#find').value.trim().toLowerCase().split(/\s+/);
 const items=library.filter(a=>(filter==='All'||a[3]===filter)&&q.every(term=>a.join(' ').toLowerCase().includes(term)));
 const html=items.map(([key,title,desc,type])=>{
   const tag=type==='Explorers'?'a':'button',attr=tag==='a'?'href="'+key+'"':'type="button" data-item="'+key+'" data-kind="'+type+'"';
   return `<${tag} ${attr} class="tl-card"><span class="tl-small">${odcDrawings[key]?odcDrawings[key][0].toUpperCase():`${icon(type==='Labs'?key:type==='Calculators'?'calc':'explore')}${type==='Labs'?'LAB':type==='Calculators'?'CALCULATOR':'EXPLORER'}`}${icon(tag==='a'?'external':'go')}</span>${odcDrawing(key)}<strong>${title}</strong><span>${desc}</span></${tag}>`;
 });
 $('#nothing').hidden=!!html.length;$('#catalog').innerHTML=html.join('');
 $$('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===filter)));
}
function showCalc(key){
 if(!quick.some(a=>a[0]===key))return;
 const dlg=$('#quick');
 $$('[data-calculator]').forEach(el=>el.hidden=el.dataset.calculator!==key);
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
 dlg.setAttribute('aria-label',dlg.querySelector('[data-calculator]:not([hidden]) h2').textContent);
}
$('.tl-filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=b.dataset.filter;catalog()}};
$('#find').oninput=catalog;
$('#nothing button').onclick=()=>{filter='All';$('#find').value='';catalog();$('#find').focus()};
$('#catalog').onclick=e=>{
 const card=e.target.closest('[data-item]');if(!card)return;
 const k=card.dataset.item;
 if(card.dataset.kind==='Labs'){choose(k,true);$('[data-lab="'+lab+'"]').focus({preventScroll:true})}else showCalc(k);
};
$('.tl-modal-bar button').onclick=()=>$('#quick').close();
for(const dlg of $$('.mx-tools dialog'))dlg.addEventListener('click',e=>{
 if(e.target!==dlg)return;
 const r=dlg.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
});
catalog();
const hashCalc=()=>showCalc(location.hash.match(/^#calc-([a-z]+)(?:[:]|$)/)?.[1]);
hashCalc();
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#lab=')){unpack();refresh()}else hashCalc()});

let surface,chosen;
function openFrontier(){
 surface=window.ODCLab.frontier(s);
 const rows=surface.cells.flat().filter(Boolean);
 const lo=Math.min(...rows.map(x=>x.cost)),hi=Math.max(...rows.map(x=>x.cost));
 const color=r=>!r?'#21364d':r.excess?'#ae5746':`hsl(${171+49*(r.cost-lo)/(hi-lo||1)} 74% ${53-17*(r.cost-lo)/(hi-lo||1)}%)`;
 $('#front-note').innerHTML=`<strong>${surface.count} of ${surface.valid} modeled schedules fit.</strong> The job uses ${f(surface.energy)} MWh of IT energy. Try a different start or spread the load over more hours.`;
 $('#fit-map').innerHTML=`<svg viewBox="0 0 528 424">
 ${[0,4,8,12,16,20].map(i=>`<text x="${48+20*i}" y="17" text-anchor="middle">${hour(i).slice(0,2)}</text>`).join('')}
 ${surface.cells.map((row,h)=>(h===0||h%3===2?`<text x="31" text-anchor="end" y="${40+h*16}">${h+1}h</text>`:'')+row.map((r,i)=>`<rect data-slot="${h*24+i}" x="${39+i*20}" y="${28+h*16}" width="18" height="14" rx="2" fill="${color(r)}"><title>${r?hour(i)+' · '+(h+1)+' h · '+money(r.cost)+' · '+(r.excess?'Over limit':'Fits'):'Outside profile range'}</title></rect>`).join('')).join('')}
 <rect id="fit-box" height="16" width="20" stroke="white" stroke-width="3" fill="none" pointer-events="none"/>
 </svg>`;
 $('#fit-start').innerHTML=surface.cells[0].map((r,i)=>`<option value="${i}">${hour(i)}</option>`).join('');
 $('#fit-duration').innerHTML=surface.cells.map((r,i)=>`<option value="${i}" ${r[0]?'':'disabled'}>${i+1} h</option>`).join('');
 showFit(surface.cells[s.hours-1][s.start]);
 $('#frontier').showModal();
}
function showFit(r){
 if(!r)return;
 chosen=r;
 $('#fit-start').value=r.start;$('#fit-duration').value=r.hours-1;
 $('#fit-box').setAttribute('x',38+r.start*20);$('#fit-box').setAttribute('y',27+(r.hours-1)*16);
 const delta=r.cost-result.day.cost;
 $('#fit-result').innerHTML=`<b>${r.excess?m(r.excess,'MWh over limit'):'Within the grid limit'}</b>
 <span>${m(r.job)} × ${r.hours} h · ${m(r.peak)} peak</span><span>${money(r.cost)} per day</span><span>${Math.abs(delta)<.01?'Same cost as current run':money(Math.abs(delta))+(delta<0?' below':' above')+' current run'}</span>`;
}
$('#fit-map').onclick=e=>{const v=e.target.closest('[data-slot]');if(v)showFit(surface.cells.flat()[+v.dataset.slot])};
$('#fit-start').onchange=$('#fit-duration').onchange=()=>showFit(surface.cells[+$('#fit-duration').value][+$('#fit-start').value]);
$('#best-fit').onclick=()=>showFit(surface.best);
$('#use-fit').onclick=()=>{
 const {job,hours,start}=chosen;
 $('#frontier').close();if(!baseline)baseline=normalize(s);
 edit({job,hours,start});$('.tl-frontier').focus({preventScroll:true});
 $('#tl-notice').textContent='Schedule applied. Changes are shown against the pinned day.';
};
$('#end-fit').onclick=()=>$('#frontier').close();

function budget(){
 const total=+$('#period').value*1440;
 $('#incident').max=total;
 if(!$('#incident').validity.valid||!$('#target').validity.valid){
    $('#budget').textContent='Use an availability of 0–100% and an outage no longer than the selected period.';return;
 }
 const allowed=total*(1-+$('#target').value/100);
 const left=allowed-Number($('#incident').value);
 $('#budget').innerHTML=metrics([['Allowed',f(allowed,3),'min'],[left< -1e-8?'Over budget':'Remaining',f(Math.abs(left),3),'min',left< -1e-8?'warn':'ok'],['Actual uptime',f(100*(1-Number($('#incident').value)/total),5),'%']]);
}
$('#uptime-input').oninput=budget;budget();
