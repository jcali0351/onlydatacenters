/* Pure SI planning model. No game state, measurements or live data are read. */
const HallModel = (() => {
  'use strict';
  const version = 1;
  // display name, unit, minimum, maximum, increment, default
  const fields = {
    rows: ['Rack rows','',2,8,2,4],
    bays: ['Racks per row','',4,24,1,12],
    density: ['Peak per rack','kW',1,200,0.5,24],
    factor: ['Mean IT load / peak','%',1,100,1,70],
    grid: ['Utility limit','kW',50,100000,1,1600],
    overhead: ['Peak overhead / IT','%',0,100,1,20],
    ups: ['UPS modules','',1,40,1,4],
    upsKW: ['Output per module','kW',10,5000,1,400],
    plant: ['Cooling units','',1,40,1,4],
    plantKW: ['IT heat per unit','kWth',10,5000,1,350],
    capture: ['Heat to liquid','%',0,100,1,70],
    waterDT: ['Water temperature rise','K',1,40,0.5,10],
    airDT: ['Air temperature rise','K',1,40,0.5,12],
    pue: ['Annual PUE','',1,4,0.01,1.25],
    wue: ['Site WUE','L/kWh IT',0,10,0.01,0.35],
    price: ['Flat energy price','$/kWh',0,5,0.001,0.095],
    intensity: ['Grid intensity','g CO₂e/kWh',0,2000,1,350]
  };
  const defaults = Object.fromEntries(Object.keys(fields).map(k=>[k,fields[k][5]]));
  const examples = {
    compute: ['Research computing',{}],
    teaching: ['University lab',{rows:2,bays:8,density:6,factor:55,grid:160,overhead:28,ups:3,upsKW:50,plant:3,plantKW:50,capture:0,pue:1.45,wue:0.1}],
    gpu: ['Liquid-cooled GPU hall',{rows:6,bays:16,density:80,factor:85,grid:9500,overhead:16,ups:9,upsKW:1000,plant:6,plantKW:1600,capture:88,waterDT:14,pue:1.17,wue:0.22}],
  };
  const id = (row,bay)=>String.fromCharCode(65+row)+String(bay+1).padStart(2,'0');
  const fresh = (key='compute')=>({name:examples[key][0],...defaults,...examples[key][1],racks:{}});
  function valid(field,x) {
    const [,,min,max,step]=fields[field];
    return Number.isFinite(x) && x>=min && x<=max && Math.abs((x-min)/step-Math.round((x-min)/step))<1e-6;
  }
  function layout(s){
    return Array.from({length:s.rows*s.bays},(_,n)=>{
      const row=Math.floor(n/s.bays),bay=n%s.bays,key=id(row,bay);
      return {row,bay,key,kw:s.racks[key]??s.density};
    });
  }
  function read(s) {
    if(!s || typeof s.name!=='string'|| !s.name.trim() || s.name.length>64 ||
      !s.racks || typeof s.racks!=='object' || Array.isArray(s.racks)) throw Error('Invalid hall or project name.');
    const clean={name:s.name.trim(),racks:{}};
    for(const k of Object.keys(fields)){
      if (!valid(k,s[k])) throw Error('Check '+fields[k][0]+'.');
      clean[k]=s[k];
    }
    const keys=new Set(layout(clean).map(r=>r.key));
    for(const [key,x] of Object.entries(s.racks)){
      if(!keys.has(key) || (x!==0 && !valid('density',x))) throw Error('Invalid rack position or peak demand.');
      clean.racks[key]=x;
    }
    return clean;
  }
  function parse(raw) {
    const obj=JSON.parse(raw);
    if(obj?.format!=='ODC-Matrix-Hall'||obj.version!==version)throw Error('Use a version 1 Engineer Mode project file.');
    return {current:read(obj.current),reference:obj.reference==null?null:read(obj.reference)};
  }
  const pack = (current,reference)=>JSON.stringify({format:'ODC-Matrix-Hall',version,current,reference},null,2);
  const waterCp=4.18,airCp=1.005,airDensity=1.2,hours=8760;
  function solve(s,loss='normal'){
    if(!['normal','ups','plant'].includes(loss)) throw Error('Unknown test');
    const racks=layout(s),peak=racks.reduce((a,r)=>a+r.kw,0),mean=peak*s.factor/100;
    const utility=peak*(1+s.overhead/100),it=mean*hours,energy=it*s.pue;
    const waterKW=peak*s.capture/100,airKW=peak-waterKW;
    const ups=(s.ups-(loss==='ups'?1:0))*s.upsKW;
    const cooling=(s.plant-(loss==='plant'?1:0))*s.plantKW;
    const checks=[
      {key:'grid',title:'Utility',unit:'kW',load:utility,limit:s.grid,it:s.grid/(1+s.overhead/100)},
      {key:'ups',title:'UPS output',unit:'kW',load:peak,limit:ups,it:ups},
      {key:'plant',title:'Cooling',unit:'kWth',load:peak,limit:cooling,it:cooling}
    ].map(c=>({...c,margin:+(c.limit-c.load).toFixed(8)}));
    const limiting=checks.reduce((a,c)=>a.it<=c.it?a:c);
    const spare=+(limiting.it-peak).toFixed(8);
    return {racks,peak,mean,utility,it,energy,waterKW,airKW,
      installed:racks.filter(r=>r.kw>0).length,empty:racks.filter(r=>!r.kw).length,
      waterFlow:waterKW/waterCp/s.waterDT,airFlow:airKW/airDensity/airCp/s.airDT,
      litres:it*s.wue,cost:energy*s.price,tonnes:energy*s.intensity/1e6,
      checks,limiting,spare,add:Math.max(0,Math.floor(spare/s.density)),
      minUps:Math.ceil(peak/s.upsKW)+(peak?1:0),minPlant:Math.ceil(peak/s.plantKW)+(peak?1:0),
      avgAbovePeak:energy/hours>utility+1e-7, feasible:checks.every(c=>c.margin>=0)};
  }
  const outputs={
    installed:['Populated racks','racks'],peak:['Peak IT','kW'],utility:['Peak utility demand','kW'],
    spare:['Normal IT headroom','kW'],mean:['Average IT','kW'],waterKW:['Liquid heat','kW thermal'],airKW:['Air heat','kW thermal'],
    waterFlow:['Water circulation','L/s'],airFlow:['Air volume flow','m³/s'],it:['Annual IT energy','kWh'],
    energy:['Annual facility energy','kWh'],cost:['Annual energy cost','USD'],litres:['Annual site water','L'],tonnes:['Annual grid emissions','t CO2e']
  };
  function table(s){
    const m=solve(s);
    const rows=Object.entries(fields).map(([k,[label,unit]])=>['Assumption',label,unit,s[k]]);
    for(const r of m.racks) rows.push(['Peak per position',r.key,'kW',r.kw]);
    for(const [k,[label,unit]] of Object.entries(outputs))rows.push(['Result',label,unit,m[k]]);
    for(const [k,label] of [['normal','Full plant'],['ups','One UPS out'],['plant','One cooler out']]){
      for(const c of solve(s,k).checks)rows.push([label,c.title+' margin',c.unit,c.margin]);
    }
    rows.push(['Consistency','Average facility load exceeds peak','0=no, 1=yes',Number(m.avgAbovePeak)]);
    return rows;
  }
  function csv(current,reference) {
    // Only model-generated labels, rack IDs and numeric values. Never emit user text as formulas.
    const rows=new Map();
    [current,reference].forEach((s,i)=>{
      if(!s)return;
      for(const [type,label,unit,v] of table(s)){
        const key=type+'|'+label;
        if(!rows.has(key))rows.set(key,[type,label,unit,'','']);
        rows.get(key)[3+i]=+v.toFixed(8);
      }
    });
    return [['Group','Quantity','Unit','Current','Baseline'],...rows.values()].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  }
  return {fields,examples,valid,layout,fresh,parse,pack,read,solve,outputs,table,csv,hours,airCp,airDensity,waterCp};
})();
if(typeof module==='object' && module.exports)module.exports=HallModel;
