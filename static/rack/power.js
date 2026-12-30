// An illustrative, balanced A/B distribution model. Values are real power in kW,
// net stored energy in kWh per train, efficiency in percent, times in seconds.
export const defaults = Object.freeze({
  grid:true, transformer:true, generator:true, transfer:true,
  upsA:true, upsB:true, busA:true, busB:true, feedA:true, feedB:true,
  gridKW:150, transformerKW:125, generatorKW:100, upsKW:60, busKW:50,
  efficiency:96, battery:2, delay:15, outage:false, elapsed:0
});
const ranges={
  gridKW:[1,1000,1], transformerKW:[1,1000,1], generatorKW:[1,1000,1],
  upsKW:[1,500,1],busKW:[1,500,1],efficiency:[80,100,0.1],
  battery:[0,100,0.1],delay:[0,300,1],elapsed:[0,86400,1]
};
const bound=(v,min,max,step)=>Math.max(min,Math.min(max,Math.round(v/step)*step));
export function normalize(power){
  const clean={...defaults};
  if (!power || typeof power!=='object') return clean;
  for (const key of Object.keys(defaults)) {
    const v=power[key];
    if (ranges[key] && Number.isFinite(v)) clean[key]=Number(bound(v,...ranges[key]).toFixed(2));
    else if (typeof defaults[key]==='boolean' && typeof v==='boolean') clean[key]=v;
  }
  return clean;
}
const f=(v,d=2)=>Number(v.toFixed(d)).toLocaleString('en-US',{maximumFractionDigits:d});
const kw=v=>f(v)+' kW';
const mins=v=>v>0&&v<1?f(v*60,1)+' s':f(v,1)+' min';

export function solve(power,loadKW){
  const p=normalize(power);
  const demandKW=Number.isFinite(loadKW)?Math.max(loadKW,0):0;
  const eta=p.efficiency/100;
  const branchA=p.upsA&&p.busA&&p.feedA;
  const branchB=p.upsB&&p.busB&&p.feedB;
  const paths=Number(branchA)+Number(branchB);
  const branchKW=Math.min(p.busKW,p.upsKW);
  const trainLimit=paths*branchKW;
  const gridReady=p.grid&&p.transformer&&!p.outage;
  const utility=gridReady&&p.transfer;
  const genEligible=!gridReady&&p.generator&&p.transfer;
  const genReady=genEligible&&p.elapsed>=p.delay;
  const batteryOnly=!utility&&!genReady;
  const storage=p.battery*paths;
  const batteryLoad=Math.min(trainLimit,demandKW);
  const rideMinutes=batteryLoad>0?60*storage*eta/batteryLoad:0;
  // Recompute from a full charge at t=0. Changing topology replays the scenario.
  const batterySeconds=utility?0:genReady?p.delay:p.elapsed;
  const remainingKWh=Math.max(0,storage-batterySeconds*batteryLoad/3600/eta);
  const source=utility?'utility':genReady?'generator':remainingKWh>1e-9?'battery':'none';
  const inputLimit=utility?Math.min(p.gridKW,p.transformerKW):genReady?p.generatorKW:0;
  const capacityKW=batteryOnly?(source==='battery'?trainLimit:0):Math.min(inputLimit*eta,trainLimit);
  const servedKW=Math.min(demandKW,capacityKW);
  const lossKW=servedKW/eta-servedKW;
  const missingKW=demandKW-servedKW;
  const inputKW=servedKW+lossKW;
  const pathLoad=paths?servedKW/paths:0;
  const onePathKW=paths===2?Math.min(capacityKW,branchKW):0;
  const gapSeconds=genReady&&batteryLoad>0?Math.max(0,p.delay-rideMinutes*60):0;
  const backupKW=p.generator&&p.transfer?Math.min(p.generatorKW*eta,trainLimit):0;
  const primaryLoss=!utility;
  let status='ok', summary='Either feed can carry the rack.';
  if (!demandKW) summary='Install equipment in the rack to put these feeds under load.';
  else if (missingKW>1e-8) {
    status='fail';
    if(!paths) summary='No complete path. Reconnect a UPS, distribution bus and rack feed on the same side.';
    else if(source==='none') summary='Stored energy exhausted. The rack has lost power.';
    else if(trainLimit<=capacityKW) summary=kw(missingKW)+' unmet. The '+(p.busKW<=p.upsKW?'busway':'UPS')+' output limits the rack.';
    else summary=kw(missingKW)+' unmet. The '+(genReady?'generator':p.gridKW<=p.transformerKW?'utility allocation':'transformer')+' is limiting supply.';
  } else if (primaryLoss) {
    status='warn';
    if(genReady) summary=gapSeconds>1e-8?'Power restored after a '+f(gapSeconds,1)+' s gap in supply.':'The generator is carrying the rack.';
    else if(!genEligible) summary='Battery only. '+mins(remainingKWh*eta*60/batteryLoad)+' remaining with no automatic transfer.';
    else if(rideMinutes*60+1e-8<p.delay) summary='Battery will run out before the generator starts.';
    else if(backupKW<demandKW) summary='The battery bridges startup, but the generator cannot carry this load.';
    else summary='Battery bridge active. Generator transfer in '+(p.delay-p.elapsed)+' s.';
  } else if (onePathKW<demandKW) {
    status='warn';
    summary=paths===1?'One feed is carrying the entire rack.':'The rack needs both feeds. Losing one would shed '+kw(demandKW-onePathKW)+'.';
  } else if (backupKW<demandKW||rideMinutes*60<p.delay) {
    status='warn';
    summary=backupKW<demandKW?'Standby generation cannot carry this load.':'Stored energy cannot bridge generator startup.';
  }
  return {demandKW,capacityKW,servedKW,lossKW,rideMinutes,status,summary,source,
    branchA,branchB,branchKW,paths,pathLoad,onePathKW,primaryLoss,genEligible,
    inputKW,remainingKWh,backupKW,gapSeconds,missingKW};
}

const components={
  grid:['Grid intake','Substation','A utility connection sets the upstream power allocation for this rack. Both feeds share this source.',['gridKW']],
  transformer:['Transformer','Voltage conversion','The transformer steps the supply down for distribution. Its assigned real-power limit caps the utility path.',['transformerKW']],
  generator:['Generator','Standby source','Loss of the primary supply starts the generator timer. The automatic transfer switch selects the generator when it is ready.',['generatorKW','delay']],
  transfer:['Transfer','Automatic transfer switch','One switch selects either utility power or standby generation. Isolating it cuts both incoming paths. The UPS batteries can still discharge.',[]],
  ups:['UPS','Battery bridge','Each UPS converts incoming power and stores energy. During a transfer, its battery must supply the inverter until generation is ready.',['upsKW','efficiency','battery']],
  bus:['Busway','Rack distribution','Each busway and rack power distribution unit share a modeled output limit. Either path must carry the entire rack to survive a feed loss.',['busKW']],
  feed:['Feed','Dual input','The two input cords terminate at the same rack. Isolate one feed to see if the other can carry the load.',[]],
  rack:['Rack load','Dual-corded equipment','Both live paths share the IT load equally. If one fails, the remaining path takes as much as it can. Edit the rack to change the demand.',[]]
};
const fieldInfo={
  gridKW:['Utility allocation','kW'],transformerKW:['Real power limit','kW'],generatorKW:['Standby output','kW'],
  delay:['Transfer delay','s'],upsKW:['Output per UPS','kW'],efficiency:['UPS efficiency','%'],
  battery:['Usable energy per UPS','kWh'],busKW:['Limit per bus and PDU','kW']
};
const kind=k=>k.replace(/[AB]$/,'');
const label=k=>components[kind(k)][0]+(kind(k)!==k?' '+k.slice(-1):'');
const wide={
  grid:[68,100],transformer:[219,100],generator:[219,294],transfer:[366,197],
  upsA:[511,100],upsB:[511,294],busA:[660,100],busB:[660,294],
  feedA:[751,100],feedB:[751,294],rack:[836,197]
};
const narrow={
  grid:[64,61],transformer:[200,61],generator:[336,61],transfer:[200,209],
  upsA:[81,355],upsB:[319,355],busA:[81,504],busB:[319,504],
  feedA:[81,641],feedB:[319,641],rack:[200,641]
};
const glyphs={
  grid:'<path d="M-23 23L-9 9 -5 -12 0 -23 5 -12 9 9 23 23M-24 -11H24L5 -15M-24 -11L-5 -15M-28 1H28L7 -4M-28 1L-7 -4M-9 9L7 1M9 9L-7 1M-14 14L13 14M-18 18L18 18M-24 -11v5M24 -11v5M-28 1v5M28 1v5M-6 -11L6 -3M6 -11L-6 -3"/><path opacity=".55" d="M-28 23H28M-24 -8H-20M24 -8H20M-28 4H-24M28 4H24"/>',
  transformer:'<rect x="-23" y="-13" width="46" height="33" rx="2"/><path d="M-27 20H27M-25 -13H25M-16 -13V-24M-20 -21H-12M-20 -17H-12M-3 -13V-24M-7 -21H1M-7 -17H1M10 -13V-24M6 -21H14M6 -17H14M-16 -8V15M-11 -8V15M-6 -8V15M-1 -8V15M4 -8V15M9 -8V15M14 -8V15M-17 20V24M17 20V24"/><rect x="15" y="-22" width="12" height="6" rx="2"/>',
  generator:'<path d="M-29 17H29V22H-29ZM-26 17V-14H12L17 -8H26V17M-15 -14V-23H-5M-22 -9H-6V13H-22ZM-19 -5H-9M-19 -1H-9M-19 3H-9M-19 7H-9M-19 11H-9M-1 -9H7V-4H-1Z"/><circle cx="12" cy="5" r="9"/><path d="M4 5Q8 -3 12 5T20 5"/>',
  transfer:'<circle cx="-17" cy="-16" r="4"/><circle cx="-17" cy="16" r="4"/><circle cx="8" cy="0" r="4"/><path d="M-28 -16H-21M-28 16H-21M12 0H28"/>',
  ups:'<rect x="-23" y="-23" width="46" height="46" rx="3"/><path d="M-23 -4H23M-23 9H23M-18 1H-8M-18 14H-8M12 -14h6M12 1h6M12 14h6"/><path d="M-18 -18H-4V-10H-18ZM-2 -15v3" /><path d="M-15 -14h7" stroke-width="3"/>',
  bus:'<path d="M-28 -21H28V-13H-28ZM-20 -13V-6H20V-13M0 -6V1M-23 1H23V19H-23ZM-17 7V13H-11V7ZM-3 7V13H3V7ZM11 7V13H17V7Z"/><circle cx="-21" cy="-17" r="1"/><circle cx="21" cy="-17" r="1"/>',
  rack:'<rect x="-21" y="-26" width="42" height="52" rx="2"/>'+[-18,-8,2,12].map(y=>'<path transform="translate(0 '+y+')" d="M-16 -3H16V4H-16ZM-11 0h12M10 0h2"/>').join('')+'<path d="M-15 26V29M15 26V29"/>'
};

function diagram(narrowScreen) {
  const layout=narrowScreen?narrow:wide;
  const wires=narrowScreen?{
    grid:'M64 61H200',transformer:'M200 61V209',generator:'M336 61V145H239V209',
    upsA:'M200 209H81V355',upsB:'M200 209H319V355',busA:'M81 355V504',busB:'M319 355V504',
    feedA:'M81 504V641H200',feedB:'M319 504V641H200'
  }:{
    grid:'M68 100H219',transformer:'M219 100H294V179H366',generator:'M219 294H294V213H366',
    upsA:'M366 197H439V100H511',upsB:'M366 197H439V294H511',
    busA:'M511 100H660',busB:'M511 294H660',feedA:'M660 100H836V197',feedB:'M660 294H836V197'
  };
  const trace=Object.entries(wires).map(([key,d])=>'<g data-line="'+key+'"><path class="rp-wire" d="'+d+'"/><path class="rp-charge" d="'+d+'"/></g>').join('');
  const nodes=Object.entries(layout).map(([k,[x,y]])=>{
    const name=kind(k),breaker=name==='feed';
    const title=breaker?'Toggle '+label(k):'Inspect '+label(k);
    const sym=breaker?
      '<rect x="-24" y="-23" width="48" height="49" fill="transparent" stroke="none"/><circle r="17" class="rp-breaker"/><circle cx="-10" r="2"/><circle cx="10" r="2"/><path class="rp-switch" d="M-8 0H8"/><path d="M-4 23L0 27L4 23" opacity=".5"/><text y="43" class="rp-name">'+k.slice(-1)+'</text>':
      '<rect class="rp-plate" x="-58" y="-50" width="116" height="118" rx="10"/><path class="rp-notch" d="M-49 -32v-9h9M40 -41h9v9M-49 50v9h9M40 59h9v-9"/><g class="rp-symbol" transform="translate(0,-9)">'+
      glyphs[name]+(name==='transfer'?'<path class="rp-lever"/>':'')+'</g><text y="36" class="rp-name">'+label(k)+'</text><text y="54" class="rp-amount"></text>';
    return '<g class="rp-part" data-part="'+k+'" tabindex="0" role="button" aria-label="'+title+'" transform="translate('+x+' '+y+')"><title>'+title+'</title>'+sym+'</g>';
  }).join('');
  const bands=narrowScreen?
    '<text x="126" y="285" class="rp-band">PATH A</text><text x="274" y="285" class="rp-band">PATH B</text>':
    '<text x="511" y="29" class="rp-band">PATH A</text><text x="511" y="224" class="rp-band">PATH B</text>';
  return '<svg class="rp-board" viewBox="'+(narrowScreen?'0 0 400 727':'0 0 900 400')+'" role="group" aria-label="Interactive single-line power diagram. Choose a component to inspect, or toggle a feed switch.">'+trace+bands+nodes+'</svg>';
}

const sourceName={utility:'Grid supply',generator:'On generator',battery:'On battery',none:'No supply'};
const shortSource={utility:'Utility',generator:'Standby',battery:'Battery',none:'Offline'};
const metrics=[['served','At the rack'],['margin','Capacity margin'],['loss','UPS losses'],['ride','Battery runtime']];
const infoHTML='<details class="rp-method"><summary>Model assumptions and references</summary>'+
  '<p>This single-line study uses adjustable example values. Each branch has its own UPS and battery. The two branches share a utility allocation, transformer, standby generator and transfer switch. This arrangement has common points of failure.</p>'+
  '<p>Available rack power equals the smaller of source power × UPS efficiency and the sum of connected branch limits. Each branch is capped at the smaller of UPS output and bus/PDU rating. All rack loads are assumed to be dual-corded, with equal sharing and instantaneous redistribution. A shortfall is a power budget gap. Actual devices may turn off instead of operating at reduced power.</p>'+
  '<p>Battery runtime in minutes = 60 × connected usable kWh × UPS efficiency ÷ supported rack kW. This is a full-charge estimate at the load the active paths can support. The same conversion efficiency applies on battery. Editing the circuit replays elapsed time from a full charge. Standby generation starts on loss of utility or transformer supply. A disabled transfer switch leaves both incoming sources disconnected.</p>'+
  '<p>Generator operation is steady after transfer. The model excludes fuel limits, battery aging, charge recovery, power factor, transient currents, cooling, auxiliary demand and losses outside the UPS. Rack-mounted components already included in the rack load are downstream of these supply trains. Use manufacturer curves and qualified engineering review for a real installation.</p>'+
  '<p>Background reading · <a href="https://blog.se.com/datacenter/architecture/2014/08/30/ensure-true-redundancy-dual-path-data-center-power-distribution-system/" target="_blank" rel="noopener noreferrer">Schneider Electric on dual paths ↗</a> · <a href="https://www.eaton.com/content/dam/eaton/products/design-guides---consultant-audience/eaton-basics-of-power-system-design-dg081001en.pdf#page=118" target="_blank" rel="noopener noreferrer">Eaton power system design guide ↗</a></p></details>';

export function designer(root,{power,loadKW,motion=true,onChange=()=>{}}={}) {
  let p=normalize(power), values=solve(p,loadKW), selected='upsA';
  let compact=null;
  root.innerHTML='<div class="rp-power" data-motion="'+(motion?'on':'off')+'">'+
    '<div class="rp-toolbar"><div><div class="rp-kicker">Single-line study</div><h2>Power distribution</h2></div>'+
    '<div class="rp-faults"><button type="button" data-command="outage">Utility outage</button><button type="button" data-command="feedA">Isolate A</button><button type="button" data-command="feedB">Isolate B</button><button type="button" data-command="restore">Restore paths</button></div></div>'+
    '<div class="rp-layout"><div class="rp-drawing">'+
    '<div class="rp-topline"><span class="rp-badge"></span><span class="rp-message" role="status"></span></div>'+
    '<div class="rp-grid"></div>'+
    '<div class="rp-timeline" hidden><div><label>Elapsed time <strong class="rp-time"></strong><input type="range" min="0" step="1" data-field="elapsed"></label><button type="button" data-command="replay">Restart</button><button type="button" data-command="event">Jump to transfer</button></div><p class="rp-charge-label"></p></div>'+
    '<div class="rp-key"><span>Choose a component to edit it. Tap A or B to switch a feed.</span><div><span>Live</span><span>Standby</span><span>Open</span></div></div></div>'+
    '<section class="rp-inspector" aria-label="Selected component"></section></div>'+
    '<dl class="rp-metrics">'+metrics.map(([key,title])=>'<div><dt>'+title+'</dt><dd data-metric="'+key+'"></dd><dd class="rp-note" data-note="'+key+'"></dd></div>').join('')+'</dl>'+
    infoHTML+'</div>';
  const wrap=root.querySelector('.rp-power'),el=s=>wrap.querySelector(s),all=s=>wrap.querySelectorAll(s);
  function setupInspector() {
    const family=kind(selected);
    const [,name,help,fields]=components[family];
    const controls=fields.map(k=>{
      const [min,max,step]=ranges[k];
      return '<label class="rp-field"><span>'+fieldInfo[k][0]+'</span><span><input type="number" min="'+min+'" max="'+max+'" step="'+step+'" data-field="'+k+'" value="'+p[k]+'">'+fieldInfo[k][1]+'</span></label>';
    }).join('');
    const switchable=selected!=='rack';
    el('.rp-inspector').innerHTML=
      '<div class="rp-kicker">'+name+'</div><h3>'+label(selected)+'</h3><p class="rp-help">'+help+'</p>'+
      '<div class="rp-measure"></div>'+
      (switchable?'<button class="rp-control" type="button" data-command="toggle"></button>':'')+
      controls+
      (family==='ups'||family==='bus'?'<p class="rp-pair">Ratings apply to both paths. Switches act independently.</p>':'')+
      '<button class="rp-next" type="button" data-command="trace"></button>';
  }
  function nextStep(){
    const path=selected.endsWith('B')?'B':selected.endsWith('A')?'A':values.branchA?'A':'B';
    const incoming=values.primaryLoss?(values.genEligible?['generator','transfer']:[]):['grid','transformer','transfer'];
    const route=[...incoming,'ups'+path,'bus'+path,'feed'+path,'rack'];
    return route[(route.indexOf(selected)+1)%route.length];
  }
  function draw(){
    const v=values, utility=v.source==='utility', generator=v.source==='generator';
    const a=v.branchA&&v.servedKW>0,b=v.branchB&&v.servedKW>0;
    const current=v.servedKW>0, sourceInput=utility||generator;
    const active={
      grid:utility&&current,transformer:utility&&current, generator:generator&&current,
      transfer:sourceInput&&current, rack:current,
      upsA:a,upsB:b,busA:a,busB:b,feedA:a,feedB:b
    };
    const through={grid:v.inputKW,transformer:v.inputKW,generator:v.inputKW,transfer:v.inputKW,rack:v.servedKW};
    const rating={grid:p.gridKW,transformer:p.transformerKW,generator:p.generatorKW,ups:p.upsKW,bus:p.busKW};
    const state=k=>{
      if(k==='grid'&&p.outage)return 'Outage';
      if(p[k]===false)return 'Open';
      if(active[k])return kw(through[k]??v.pathLoad);
      if(k==='generator'&&v.genEligible&&!generator)return 'Starting';
      if(k==='rack'||k==='generator'&&generator||k==='transfer'&&sourceInput)return '0 kW';
      return 'Standby';
    };
    const color=k=>k.endsWith('B')?'violet':(k==='generator'||(kind(k)==='ups'&&v.source==='battery'))?'gold':'cyan';
    for(const g of all('[data-line]')){
      const k=g.dataset.line;
      const flowing=active[k]&&(kind(k)!=='ups'||sourceInput);
      g.dataset.flow=flowing?color(k):'off';
    }
    for(const g of all('[data-part]')){
      const k=g.dataset.part,name=kind(k),val=state(k);
      const opened=p[k]===false||(k==='grid'&&p.outage);
      g.dataset.flow=opened?'open':active[k]?color(k):'off';
      g.setAttribute('aria-pressed',String(name==='feed'?p[k]:k===selected));
      g.dataset.selected=String(k===selected);
      g.setAttribute('aria-label',(name==='feed'?'Switch ':'Inspect ')+label(k)+', '+val);
      g.querySelector('title').textContent=label(k)+' · '+val;
      if(name==='feed')g.querySelector('.rp-switch').setAttribute('transform',p[k]?'':'rotate(-45,-8,0)');
      else g.querySelector('.rp-amount').textContent=val;
      if(k==='transfer')g.querySelector('.rp-lever').setAttribute('d',utility?'M4 0L-14 -14':generator?'M4 0L-14 14':'M4 0H-15');
    }
    wrap.dataset.status=v.status;
    el('.rp-badge').textContent=sourceName[v.source];
    el('.rp-message').textContent=v.summary;
    for (const key of ['outage','feedA','feedB']){
      const pressed=key==='outage'?p.outage:!p[key];
      el('[data-command="'+key+'"]').setAttribute('aria-pressed',String(pressed));
    }
    el('.rp-timeline').hidden=!v.primaryLoss;
    if(v.primaryLoss){
      const end=v.genEligible?p.delay:Math.ceil(60*v.rideMinutes);
      const limit=Math.min(86400,Math.max(60,p.elapsed,end+10));
      const slider=el('[data-field="elapsed"]');
      slider.max=limit;
      slider.value=p.elapsed;
      el('.rp-time').textContent=p.elapsed+' s';
      const event=el('[data-command="event"]');
      event.textContent=v.genEligible?'Jump to transfer':'Jump to depletion';
      event.disabled=end>limit||(!v.genEligible&&!end)||p.elapsed===end;
      el('.rp-charge-label').textContent=f(v.remainingKWh)+' kWh left on connected paths · '+(v.genEligible?'Standby transfer at '+p.delay+' s':'Standby unavailable')+(v.gapSeconds>0?' · '+f(v.gapSeconds)+' s interruption':'');
    }
    const detail=el('.rp-measure');
    const limit=rating[kind(selected)];
    detail.textContent=state(selected)+(limit?' / '+kw(limit)+' assigned':selected==='rack'?' / '+kw(v.demandKW)+' requested':'');
    const toggle=el('[data-command="toggle"]');
    if(toggle){
      toggle.textContent=(p[selected]?'Isolate ':'Reconnect ')+label(selected);
      toggle.dataset.open=String(!p[selected]);
    }
    el('.rp-next').textContent='Trace to '+label(nextStep())+'  →';
    const metric=(key,value,note)=>{
      el('[data-metric="'+key+'"]').textContent=value;
      el('[data-note="'+key+'"]').textContent=note;
    };
    metric('served',kw(v.servedKW),kw(v.demandKW)+' requested');
    const margin=v.capacityKW-v.demandKW;
    metric('margin',(margin>0?'+':'')+kw(margin),kw(v.capacityKW)+' deliverable');
    metric('loss',kw(v.lossKW),shortSource[v.source]+' input · '+kw(v.inputKW));
    metric('ride',v.demandKW&&v.paths?mins(v.rideMinutes):'—',v.paths?'At full charge · '+v.paths+' connected':'No connected path');
  }
  function select(key){
    selected=key;setupInspector();draw();
  }
  let committed=p;
  function change(patch,preview=false){
    p=normalize({...p,...patch});
    values=solve(p,loadKW);
    draw();
    if(!preview&&Object.keys(defaults).some(k=>committed[k]!==p[k])){
      committed=p;
      onChange({...p});
    }
  }
  function execute(action){
    if(action==='trace'){
      select(nextStep());
      el('.rp-next').focus({preventScroll:true});
      return;
    }
    if(action==='restore'){
      const reset={elapsed:0};
      for (const k in defaults) if(typeof defaults[k]==='boolean')reset[k]=defaults[k];
      change(reset);
      return;
    }
    if(action==='event'){change({elapsed:values.genEligible?p.delay:Math.ceil(values.rideMinutes*60)});return}
    if(action==='replay'){change({elapsed:0});return}
    const key=action==='toggle'?selected:action;
    const patch={[key]:!p[key]};
    if(['grid','outage','transfer','transformer'].includes(key))patch.elapsed=0;
    change(patch);
  }
  function activate(part){
    const key=part.dataset.part;
    select(key);
    if(kind(key)==='feed')execute('toggle');
    else if(wrap.clientWidth<1000){
      const detail=el('.rp-inspector');
      if(detail.getBoundingClientRect().top>window.innerHeight-175)detail.scrollIntoView({block:'start',behavior:motion?'smooth':'instant'});
    }
  }
  const abort=new AbortController();
  const bind=(event,fn)=>wrap.addEventListener(event,fn,{signal:abort.signal});
  bind('click',e=>{
    const part=e.target.closest('[data-part]'),action=e.target.closest('[data-command]');
    if(part)activate(part);
    else if(action)execute(action.dataset.command);
  });
  bind('keydown',e=>{
    const part=e.target.closest('[data-part]');
    if (part&&['Enter',' '].includes(e.key)){
      e.preventDefault();
      if(!e.repeat)activate(part);
    }
  });
  bind('input',e=>{
    if(e.target.dataset.field==='elapsed')change({elapsed:e.target.valueAsNumber},true);
  });
  bind('change',e=>{
    const key=e.target.dataset.field;
    if(!key)return;
    const value=e.target.valueAsNumber;
    if(Number.isFinite(value))change({[key]:value});
    e.target.value=p[key];
  });
  function resize(){
    const grid=el('.rp-grid');
    const next=grid.clientWidth<660;
    if(next!==compact){
      compact=next;
      grid.innerHTML=diagram(compact);
      draw();
    }
  }
  setupInspector();
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(el('.rp-grid'));
  return ()=>{abort.abort();observer.disconnect()};
}
