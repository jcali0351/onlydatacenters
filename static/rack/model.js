// Teaching profiles. Only the reference accelerator's envelope is based on an OEM specification.
export const profiles = {
  gpu: ['Accelerator node',8,10.2,130.45,'Compute','Eight accelerators share a chassis. The rack must supply the entire server, including fans, memory and power conversion.'],
  server: ['CPU server',2,1.2,28,'Compute','Host processors coordinate work and feed data to accelerators. Move this server to see how its exhaust changes the heat map.'],
  storage: ['NVMe array',4,1.6,48,'Storage','Flash drives deliver training data in parallel. A storage shelf draws power even when the accelerators are idle.'],
  switch: ['Fabric switch',1,.8,13,'Network','Switch silicon routes packets between nodes. A second switch adds a possible path, but only if the endpoints are dual-connected.'],
  patch: ['Fiber panel',1,0,4,'Network','Passive adapters organize fiber runs. This panel itself draws no power. Active optics belong to the connected switches.'],
  cdu: ['Coolant unit',4,.65,58,'Cooling','Pumps and a heat exchanger move heat into a facility water loop. A CDU needs compatible cold plates and an external sink.'],
  ups: ['Battery backup',3,.15,72,'Power','This local battery shelf adds standby losses and weight. Set protected runtime and transfer behavior separately in Power.'],
  pdu: ['Distribution shelf',2,.05,11,'Power','Outlet groups distribute power. Metering adds a small auxiliary load. Set upstream feed limits in Power.'],
  blank: ['Blanking panel',1,0,1,'Airflow','A blanking panel closes unused space and limits hot exhaust recirculation. It consumes no electricity.']
};
export const parts=Object.fromEntries(Object.entries(profiles).map(([type,[name,h,kw,kg,group,description]])=>
  [type,{type,name,h,kw,kg,group,description}]));
export const layouts={
  training:['Training cluster',42,[['patch',42],['switch',41],['switch',40],['server',38],['gpu',30],['gpu',22],['gpu',14],['storage',10],['blank',9],['cdu',5],['pdu',1]]],
  cloud:['Cloud compute',42,[['patch',42],['switch',41],['switch',40],...Array.from({length:12},(_,i)=>['server',38-i*2]),['storage',12],['storage',8],['ups',2]]],
  edge:['Edge site',42,[['patch',42],['switch',41],['server',39],['server',37],['storage',33],['pdu',4],['ups',1]]],
  empty:['Empty cabinet',42,[]]
};
export function preset(key='training'){
  const [name,units,list]=layouts[key];
  return {name,units,items:list.map(([type,u],i)=>({id:'n'+(i+1),type,u})),load:80,limit:40,air:18,water:35,supply:20,buffer:320,threshold:40};
}
export const rows=p=>p.items.map(item=>({...parts[item.type],...item}));
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const span=item=>item.h===1?'U'+item.u:'U'+item.u+'–'+(item.u+item.h-1);
export const free=(p,type,u,ignore)=>Object.hasOwn(parts,type)&&Number.isInteger(u)&&u>=1&&u+parts[type].h-1<=p.units&&p.items.every(i=>i.id===ignore||u+parts[type].h<=i.u||i.u+parts[i.type].h<=u);
export function nextSlot(p,type,ignore){
  for(let u=1;u<=p.units;u++)if(free(p,type,u,ignore))return u;
  return null;
}
export function watts(item,pct){
  return item.kw*(['Compute','Storage'].includes(item.group)?pct/100:1);
}
export function totals(p){
  const items=rows(p),sum=f=>items.reduce((n,i)=>n+f(i),0);
  const used=sum(i=>i.h),load=sum(i=>watts(i,p.load)),max=sum(i=>i.kw);
  const cdu=items.filter(i=>i.type==='cdu').length;
  return {used,remaining:p.units-used,load,max,kg:sum(i=>i.kg),cdu,capacity:p.air+cdu*p.water,
    compute:sum(i=>i.group==='Compute'?watts(i,p.load):0),nodes:sum(i=>i.type==='gpu'?1:0)};
}
export const controls={load:[0,100],limit:[1,160],air:[0,80],water:[0,120],supply:[10,32],buffer:[40,4000],threshold:[33,65]};
export function clean(input){
  const fail=()=>{throw Error('Invalid rack file or unsupported version.')};
  if(!input||typeof input!=='object'||input.v!==1||![42,48].includes(input.units)||!Array.isArray(input.items)||input.items.length>input.units)fail();
  const p={name:typeof input.name==='string'?input.name.replace(/[\x00-\x1f]/g,' ').slice(0,48).trim()||'My rack':'My rack',units:input.units,items:[]};
  for(const [k,[min,max]] of Object.entries(controls)){
    if(!Number.isInteger(input[k])||input[k]<min||input[k]>max)fail();
    p[k]=input[k];
  }
  for(const v of input.items){
    if(!v||typeof v.type!=='string'||!free(p,v.type,v.u))fail();
    p.items.push({type:v.type,u:v.u,id:'n'+(p.items.length+1)});
  }
  return p;
}
export function encode(p){
  const bytes=new TextEncoder().encode(JSON.stringify({...p,v:1,items:p.items.map(({type,u})=>[type,u])}));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function decode(code){
  if(!code||code.length>12000||!/^[\w-]+$/.test(code))throw Error('Invalid project link.');
  const raw=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))));
  // The original release used objects. Read both shapes, including old forum links.
  if(Array.isArray(raw?.items))raw.items=raw.items.map(i=>Array.isArray(i)?{type:i[0],u:i[1]}:i);
  return raw;
}
export function inventory(p){
  const lines=rows(p).sort((a,b)=>b.u-a.u).map(i=>[i.name,i.u,i.h,i.kw,+watts(i,p.load).toFixed(3),i.kg]);
  return [['Equipment','Bottom U','Height U','Peak kW','Modeled kW','Mass kg'],...lines].map(line=>line.join(',')).join('\r\n')+'\r\n';
}
