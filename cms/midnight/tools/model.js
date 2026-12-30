/* Transparent hourly screening model. Grid and IT loads in MW, one hour per step.
   Runs in the browser and in the offline numerical checks. No external requests. */
(function(root){
"use strict";
const HOURS=Array.from({length:24},(_,h)=>h);
const profile=[.56,.53,.51,.5,.5,.53,.57,.64,.72,.78,.82,.84,.83,.84,.87,.92,.98,1,.99,.95,.89,.81,.7,.62];
const defs={
 base:[14,0,500,0.5],job:[6,.1,500,.5],hours:[6,1,24,1],start:[15,0,23,1],pue:[1.22,1,3,.01],cap:[20,.1,1500,.5],
 off:[6,0,200,.5],peak:[19,0,200,.5],from:[16,0,23,1],span:[5,1,24,1],
 battery:[12,0,2000,1],output:[4,0,500,.5],reserve:[20,0,100,1],eff:[90,10,100,1],
 density:[48,1,300,1],space:[200,0,5000,1],cold:[18,0,1500,.5],
 wue:[1.3,0,10,.1],dry:[1.34,1,3,.01],altwue:[.04,0,10,.01],water:[2,0,100,.1],
 capture:[60,0,100,1],demand:[9,0,500,.5],days:[180,1,365,1],price:[36,0,500,1]
};
function normalize(input={}){
 const o={};
 for(const [id,[initial,min,max,step]] of Object.entries(defs)){
  const x=Number(input[id]);
  o[id]=Number.isFinite(x)&&input[id]!=null&&input[id]!==''?Math.max(min,Math.min(max,step===1?Math.round(x):+x.toFixed(id==='job'?12:3))):initial;
 }
 o.state=/^[A-Z]{2}$/.test(input.state)?input.state:'VA';
 o.shape=['flat','custom','day'].includes(input.shape)?input.shape:'day';
 if(Array.isArray(input.curve)&&input.curve.length===24&&input.curve.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=500))o.curve=input.curve.map(x=>+x.toFixed(3));
 if(!o.curve&&o.shape==='custom')o.shape='day';
 return o;
}
const within=(h,start,n)=>(h-start+24)%24<n;
const sum=(a,f)=>a.reduce((t,r)=>t+f(r),0);
const max=(a,f)=>Math.max(...a.map(f));
function schedule(s,start=s.start){
 const rows=HOURS.map(h=>{
  const base=s.shape==='custom'?s.curve[h]:s.base*(s.shape==='flat'?1:profile[h]);
  const job=within(h,start,s.hours)?s.job:0, it=base+job, mw=it*s.pue;
  const high=within(h,s.from,s.span), rate=high?s.peak:s.off;
  const over=Math.max(0,mw-s.cap), cost=mw*10*rate;
  return {h,base,job,it,mw,high,rate,cost,over:over<1e-8?0:over};
 });
 return {rows,start,peak:max(rows,r=>r.mw),energy:sum(rows,r=>r.mw),it:sum(rows,r=>r.it),
  cost:sum(rows,r=>r.cost),excess:sum(rows,r=>r.over),breaches:rows.filter(r=>r.over>0).length};
}
function compare(a,b){
 for(const k of ['excess','cost','peak','start'])if(Math.abs(a[k]-b[k])>1e-7)return a[k]-b[k];
 return 0;
}
function run(input){
 const s=normalize(input), alternatives=HOURS.map(h=>schedule(s,h)),day=alternatives[s.start];
 const best=alternatives.reduce((a,b)=>compare(a,b)<=0?a:b);
 const floor=Math.min(...alternatives.map(d=>d.peak));
 const required=max(day.rows,r=>r.over), usable=s.battery*(1-s.reserve/100);
 let balance=usable;
 const rows=day.rows.map(r=>{
    const served=Math.min(balance,r.over,s.output);
    balance=Math.max(0,balance-served);
    const reused=r.it*s.capture/100;
    // Illustrative space heating demand, higher in the morning and evening.
    const need=s.demand*([.68,.65,.62,.63,.72,.89,1,1,.85,.72,.63,.54,.48,.5,.54,.57,.63,.78,.91,.96,.94,.89,.81,.73][r.h]);
    const heat=Math.min(need,reused);
    return {...r,served,balance,after:r.mw-served,short:Math.max(0,r.over-served),reused,need,heat,
      water:r.it*s.wue,other:r.it*s.altwue,altCost:r.it*s.dry*r.rate*10};
 });
 const used=usable-balance, short=sum(rows,r=>r.short), peakIT=max(rows,r=>r.it);
 const grid=s.cap/s.pue, intake=Math.min(grid,s.cold);
 const rackMW=s.density/1000, count=Math.min(s.space,Math.floor((intake+1e-9)/rackMW));
 const goal=Math.ceil((peakIT-1e-9)/rackMW), budget=count*rackMW;
 const wet=sum(rows,r=>r.water),alt=sum(rows,r=>r.other),altCost=sum(rows,r=>r.altCost);
 const heat=sum(rows,r=>r.heat), need=sum(rows,r=>r.need);
 return {s,day,alternatives,best,floor,peakIT,rows,
  buffer:{required,usable,used,short,refill:used/(s.eff/100),peak:max(rows,r=>r.after),first:rows.findIndex(r=>r.short>1e-7)},
  racks:{grid,intake,count,goal,budget,limit:Math.min(grid,s.cold,s.space*rackMW),gap:Math.max(0,goal-count)},
  cooling:{wet,alt,altCost,delta:altCost-day.cost+(alt-wet)*s.water,saved:wet-alt,breakEven:Math.abs(wet-alt)>1e-8?(altCost-day.cost)/(wet-alt):null},
  reuse:{heat,need,annual:heat*s.days,value:heat*s.days*s.price}
 };
}
// Enumerate continuous constant-power jobs with a fixed IT energy budget.
function frontier(input){
 const s=normalize(input),energy=s.hours*s.job;
 let best=null, count=0,valid=0;
 const cells=HOURS.map(i=>{
  const hours=i+1,job=energy/hours;
  return HOURS.map(start=>{
    if(job<defs.job[1]-1e-9||job>defs.job[2]+1e-9)return null;
    const {cost,peak,excess}=schedule({...s,job,hours},start);
    const item={hours,job,start,cost,peak,excess};
    valid++;if(!excess)count++;
    if(!best||compare(item,best)<0)best=item;
    return item;
  });
 });
 return {cells,best,count,valid,energy};
}
const api={defs,normalize,run,frontier};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ODCLab=api;
})(globalThis);
