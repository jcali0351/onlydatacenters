'use strict';
// Sandboxed teaching model. Input values set a hypothetical event, in ms, MW and pu.
function simulate(v){
  const hold=1000*v.storage/v.power,clear=500+v.dip;
  const first=v.minV<.75&&v.dip>hold+80?v.mw*v.initial/100:0;
  const q=first*1.1*(1-v.support/100),k=Math.tan(Math.acos(.95));
  const second=1+(q+first*k)/15000>1.15?v.mw-first:0;
  const mass=2*v.inertia*100000/60,gain=100000/3,h=.001;
  let u=0,p=0,min_pu=1,max_pu=1,peak_hz=60;
  const samples=[];
  for(let t=0;t<6000;t++){
    const lost=(t>=580+Math.ceil(hold)&&t<clear+2600?first:0)+(t>=clear+101&&t<clear+3000?second:0);
    const reactive=t>=clear&&t<clear+180?q:0;
    const voltage=Math.min(1.35,(t>=500&&t<clear?v.minV:1)+(reactive+lost*k)/15000);
    const slope=(f,m)=>[(m+lost-1000*f)/mass,(-gain*f-m)/.5];
    const [a,b]=slope(u,p),[c,d]=slope(u+a*h/2,p+b*h/2),[e,f]=slope(u+c*h/2,p+d*h/2),[g,j]=slope(u+e*h,p+f*h);
    u+=(a+2*c+2*e+g)*h/6;
    p+=(b+2*d+2*f+j)*h/6;
    peak_hz=Math.max(peak_hz,60+u);
    min_pu=Math.min(min_pu,voltage);
    max_pu=Math.max(max_pu,voltage);
    samples.push([t+1,60+u,voltage,lost])
  }
  return {first,second,hold,clear,peak_hz,min_pu,max_pu,samples}
}
if(typeof module!=='undefined')module.exports=simulate;
else self.onmessage=e=>self.postMessage({seq:e.data.seq,result:simulate(e.data.inputs)});
