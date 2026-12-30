// CIRCUIT • an illustrative planning sandbox. All power quantities are kW.
export const parts = {
  plant: {name:'Power station',short:'Station',diagram:'turbine',desc:'A turbine drives a generator. A rotating magnetic field induces alternating voltage in the stator windings. The grid delivers energy through electric and magnetic fields.',size:'6 MW source'},
  grid: {name:'Grid substation',short:'Substation',diagram:'transformer',desc:'A changing magnetic field couples two windings. Stepping voltage down increases current for the same power. Breakers isolate a circuit under fault conditions.',size:'4 MW connection'},
  ups: {name:'UPS gallery',short:'UPS',diagram:'ups',desc:'A rectifier feeds a DC link. An inverter supplies regulated AC to the hall. Stored energy can bridge the gap before standby generation takes load.',size:'2.4 MW output'},
  gen: {name:'Standby generator',short:'Standby',diagram:'generator',desc:'When utility power fails, an engine can drive an alternator. The backup exercise models steady operation after transfer. Start time, fuel and ride-through are separate checks.',size:'2 MW backup'},
  hall: {name:'Server hall',short:'Hall',diagram:'rack',desc:'Busways carry power to rack distribution units. Server power supplies convert it to DC. Every working rack adds heat that has to leave the room.',size:'Adjustable rack count'},
  cool: {name:'Heat rejection',short:'Cooling',diagram:'cdu',desc:'Coolant picks up heat inside the hall. An exchanger passes it to the facility loop. Fans and coils reject the heat to outdoor air and consume electricity themselves.',size:'2.2 MW thermal'},
  fiber: {name:'Fiber exchange',short:'Fiber',diagram:'link',desc:'Transceivers encode electrical signals as optical pulses. Fiber carries light to a receiver, which reconstructs the signal. This path represents connectivity, independent of power capacity.',size:'Optical endpoint'},
  gpu: {name:'GPU module',short:'GPU',diagram:'cooling',desc:'Voltage regulators step down the supply near the processor. Billions of switching transistors do work, generating heat. This enlarged teaching model represents chips already included in rack power.',size:'Enlarged detail'}
};
export const types=Object.keys(parts);
export const defaults = {
  layout:['plant','grid','ups','gen',null,'fiber','hall','gpu',null,null,'cool',null],
  racks:24, kw:80, load:75, temp:25, rate:10, cooling:'liquid', outage:false
};
export const modes = {
  power:{name:'Power',title:'Follow the electron',tint:'#64ddff',desc:'Follow the transfer of energy. In an AC cable, individual electrons oscillate locally.'},
  heat:{name:'Heat',title:'Follow the heat',tint:'#ffb36b',desc:'Trace thermal energy from a processor to the air outside.'},
  data:{name:'Data',title:'Follow a packet',tint:'#baafff',desc:'Trace an incoming request through optics, switches and computing silicon.'}
};
export const routes = {
  power:['plant','grid','ups','hall','gpu'],
  backup:['gen','ups','hall','gpu'],
  heat:['gpu','hall','cool'],
  data:['fiber','hall','gpu']
};
export const special = {
  heat:{
    gpu:'As transistors switch, electrical energy becomes heat. A heat spreader conducts it away from the silicon and into a cold plate or air-cooled heat sink.',
    hall:'The hall collects heat from many racks. Air handlers or coolant loops carry it away. The rack load sets the IT heat load in this simple model.'
  },
  data:{
    hall:'A fabric switch inspects the destination, buffers traffic and forwards it over a selected link. Congestion can queue packets even at high line rates.',
    gpu:'The server decodes the request. Software can move data into accelerator memory, launch a compute kernel and return results over the network.'
  }
};
export const units={liquid:'Direct liquid',air:'Air cooling',rear:'Rear door'};
export const limits={racks:[1,64],kw:[5,150],load:[10,100],temp:[-10,45],rate:[1,60]};
export const clone=s=>({...s,layout:s.layout.slice()});
export function validate(raw) {
  if (!Array.isArray(raw?.layout) || raw.layout.length!==12 ||
      !Array.from(raw.layout).every(t=>t===null||types.includes(t)) ||
      typeof raw.cooling!=='string' || !Object.hasOwn(units,raw.cooling) || typeof raw.outage!=='boolean') return null;
  const result={layout:raw.layout.slice(),cooling:raw.cooling,outage:raw.outage};
  for(const [k,[lo,hi]] of Object.entries(limits)){
    if (!Number.isInteger(raw[k]) || raw[k]<lo || raw[k]>hi) return null;
    result[k]=raw[k];
  }
  return result;
}
export function paths(s,mode){
  return routes[mode==='power'&&s.outage?'backup':mode];
}
export function solve(s) {
  const count=Object.fromEntries(types.map(t=>[t,s.layout.filter(x=>x===t).length]));
  const racks=s.racks*count.hall;
  const it=racks*s.kw*s.load/100;
  const loss=it*(1/.965-1);
  const cooling=it*({liquid:.085,air:.21,rear:.14}[s.cooling]+Math.max(0,s.temp-18)*.004);
  const other=count.hall*35+it*.025;
  const draw=it+loss+cooling+other;
  const supply=s.outage?count.gen*2000:Math.min(count.plant*6000,count.grid*4000);
  const reject=count.cool*2200*(1-Math.max(0,s.temp-30)*.012);
  const heat=it+loss+other;
  const ups=count.ups*2400;
  const issues=[];
  if (!count.hall) issues.push({kind:'hall',note:'Add a server hall to create an IT load.'});
  if (!s.outage && !count.plant) issues.push({kind:'plant',note:'Add a station to supply the grid.'});
  if (!s.outage && !count.grid) issues.push({kind:'grid',note:'Place a substation between the station and the UPS.'});
  if (s.outage&&!count.gen) issues.push({kind:'gen',note:'The grid is offline. Add a standby generator.'});
  if (supply && draw>supply) issues.push({kind:s.outage?'gen':count.plant*6000<=count.grid*4000?'plant':'grid',note:`Supply falls short by ${Math.ceil(draw-supply)} kW. Expand it or lower demand.`});
  if (!count.ups || it>ups) issues.push({kind:'ups',note:count.ups?`UPS deficit of ${Math.ceil(it-ups)} kW. Add capacity or reduce rack load.`:'Add a UPS to feed the IT load.'});
  if (!count.cool || heat>reject) issues.push({kind:'cool',note:count.cool?`Cooling falls short by ${Math.ceil(heat-reject)} kW. Add a cooling unit or lower the load.`:'Add heat rejection for the hall.'});
  if (!count.fiber) issues.push({kind:'fiber',note:'Add fiber to connect the campus to the network.'});
  return {count,racks,it,loss,cooling,other,draw,heat,supply,reject,ups,issues,
    margin:supply-draw,annual:s.outage?null:draw*8760*s.rate/100,
    pue:it?draw/it:null,
    pass:issues.length===0};
}
export function encode(s){
  return [s.layout.map(t=>t?types.indexOf(t):'-').join(''),...Object.keys(limits).map(k=>s[k]),s.cooling,+s.outage].join('.');
}
export function decode(text){
  if (typeof text!=='string'||text.length>80) return null;
  const [board,...rest]=text.split('.');
  if (!/^[0-7-]{12}$/.test(board)||rest.length!==7||!['0','1'].includes(rest[6]))return null;
  const result=validate({layout:[...board].map(c=>types[c]||null),...Object.fromEntries(Object.keys(limits).map((k,i)=>[k,Number(rest[i])])),
                   cooling:rest[5],outage:rest[6]==='1'});
  return result&&encode(result)===text?result:null;
}
