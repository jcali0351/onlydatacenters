/* Scenario factors, explicit units. Shared by the browser and the Node test runner. */
(function(root){
  'use strict';
  const num=(n,min=0,max=1e12)=>{
    if(!Number.isFinite(n)||n<min||n>max)throw RangeError('Outside model range');
    return n;
  };
  const pue={air:1.42,dry:1.12,wet:1.18,immersion:1.06};
  const wue={dry:.04,wet:1.8,hybrid:.65};
  const price={rubin:32,gb300:28,none:0};
  const presets=[
    {name:'Ashburn · 100 MW',metro:'ashburn',halls:1,grid:1,gas:0,storage:0},
    {name:'West Texas · 500 MW',metro:'west-texas',halls:5,grid:1,gas:3,storage:2},
    {name:'Hyperscale · 1 GW',metro:'dfw',halls:10,grid:4,gas:0,storage:4}
  ];
  function campus(units,utilization,silicon,queue){
    num(utilization,0,1);num(queue,0,240);
    if(!Object.hasOwn(price,silicon))throw RangeError('Silicon type');
    let it=0,gross=0,sqft=0,land=0,grid=0,gas=0,smr=0,mwh=0,cost=0,water=0;
    for(const b of units){
      const n=num(b.size,.01,10000);
      if(b.kind==='hall'){
        if(!Object.hasOwn(pue,b.cool)||!Object.hasOwn(wue,b.water))throw RangeError('Cooling type');
        it+=n;gross+=n*pue[b.cool];
        sqft+=n*(b.cool==='air'?7500:4500);
        cost+=n*(b.cool==='air'?10.5:12.5);
        water+=n*utilization*8760*1000*wue[b.water]/3.78541;
      }else{
        land+=num(b.acres,0,1000);
        if(b.kind==='grid'){grid+=n;cost+=Math.ceil(n/300)*45}
        else if(b.kind==='gas'){gas+=n;cost+=1.35*n}
        else if(b.kind==='smr'){smr+=n;cost+=7.5*n}
        else if(b.kind==='storage'){mwh+=n;cost+=.32*n}
        else throw RangeError('Block type');
      }
    }
    gross=Number(gross.toFixed(8));
    const capacity=grid+gas+smr,bridge=gas>0&&mwh>0;
    return {it,gross,pue:it?gross/it:null,capacity,gas,grid,mwh,smr,
      deficit:Math.max(0,gross-capacity),acres:sqft*3.2/43560+land,sqft,
      facility:cost/1000,silicon:price[silicon]*it/1000,total:(cost+price[silicon]*it)/1000,
      water:water/1e6,annualMWh:it*utilization*8760,
      first:it&&capacity?(bridge?18:grid?Math.max(18,queue):gas?20:84):null,
      full:it&&capacity>=gross?(gas>=gross&&bridge?18:Math.max(18,grid?queue:0,smr&&gross>grid+gas?84:0)):null};
  }
  function cost(tech,work,qty,capex,years,utilization,rate,throughput){
    const rubin=tech==='rubin';
    if(!rubin&&tech!=='h100')throw RangeError('Chip');
    if(!Number.isInteger(work)||work<0||work>3)throw RangeError('Workload');
    num(qty);num(capex);num(years,.1,100);num(utilization,.001,1);num(rate);num(throughput,.001);
    const it=(rubin?[.14,1.10,1,38]:[.35,2.80,2.5,95])[work]*qty;
    const factor=rubin?1.12:1.42,wh=it*factor,ml=it*(rubin ? .04:1.80);
    const depreciation=capex/(years*8760*utilization);
    const power=(rubin?227/72:10.2/8)*factor*rate;
    const hourly=depreciation+power*1.35;
    return {it,wh,ml,microwave:wh*3.6,led:wh/10,drops:ml*20,bottles:ml/500,
      depreciation,power,opex:.35*power,hourly,tokens:hourly*1e6/(throughput*3600)};
  }
  function route(edges,start,end,off=new Set()){
    if(off.has(start)||off.has(end))return null;
    const best=new Map([[start,0]]),done=new Set(),parent=new Map();
    while(true){
      let here,dist=Infinity;
      for(const [k,d] of best)if(!done.has(k)&&d<dist){here=k;dist=d}
      if(here===undefined)return null;
      if(here===end)break;
      done.add(here);
      for(const e of edges){
        if(off.has(e.corridor_id))continue;
        const next=e.node_a===here?e.node_b:e.node_b===here?e.node_a:null;
        if(!next||off.has(next))continue;
        const total=dist+num(e.baseline_rtt_ms);
        if((best.get(next)??Infinity)>total){
          best.set(next,total);
          parent.set(next,[here,e.corridor_id]);
        }
      }
    }
    const nodes=[end],path=[];
    for(let v=end;v!==start;){
      const [p,id]=parent.get(v);
      path.unshift(id);nodes.unshift(p);v=p;
    }
    return {nodes,path,ms:best.get(end)};
  }
  const api={campus,cost,route,presets,pue,wue};
  if(typeof module!=='undefined')module.exports=api;
  else root.ODCStudies=api;
})(globalThis);
