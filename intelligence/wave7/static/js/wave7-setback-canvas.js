'use strict';
window.setbackChart=(cv,onMove)=>{
 const ctx=cv.getContext('2d');
 let data,frame=0,visible=false,distance=500,held=false;
 const cols=['--accent','--cool','--return'];
 const left=37,r=14;
 const span=5280-100;
 function request(){
   if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)
 }
 function draw(){
   frame=0;if(!data||!visible||document.hidden)return;
   const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(3,devicePixelRatio);
   if(w<1||h<1)return;
   cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   const theme=getComputedStyle(document.body);
   const color=k=>theme.getPropertyValue(k).trim();
   const x=ft=>left+(w-left-r)*(ft-100)/span;
   const keys=['dba','dbc','generator_test_dba'];
   const values=data.curve.flatMap(row=>keys.map(k=>row[k]));
   const lo=Math.floor(Math.min(...values)/10)*10,hi=Math.ceil(Math.max(...values)/10)*10;
   const y=n=>h-32-(h-56)*(n-lo)/(hi-lo);
   ctx.font='11px Consolas,monospace';
   ctx.strokeStyle=color('--rule');ctx.fillStyle=color('--dim');
   ctx.textAlign='right';
   for(let i=lo;i<=hi;i+=Math.ceil((hi-lo)/60)*10){
     ctx.beginPath();ctx.moveTo(left,y(i));ctx.lineTo(w-r,y(i));ctx.stroke();
     ctx.fillText(i,left-6,y(i)+4)
   }
   ctx.textAlign='center';
   for(const n of [100,1000,2000,3000,4000,5280]){
     ctx.fillText(n,x(n),h-9);
     ctx.beginPath();ctx.moveTo(x(n),23);ctx.lineTo(x(n),h-30);ctx.stroke()
   }
   const px=x(distance);
   ctx.strokeStyle=color('--fg');ctx.beginPath();ctx.moveTo(px,14);ctx.lineTo(px,h-26);ctx.stroke();
   ctx.fillStyle=color('--fg');ctx.fillText(distance+' ft',Math.min(w-26,Math.max(24,px)),11);
   keys.forEach((key,i)=>{
     ctx.lineWidth=2;ctx.beginPath();ctx.strokeStyle=ctx.fillStyle=color(cols[i]);
     ctx.setLineDash(i===2?[4,4]:[]);
     data.curve.forEach(v=>ctx.lineTo(x(v.distance_ft),y(v[key])));ctx.stroke();
     if(distance===data.lot_line.distance_ft){
       ctx.beginPath();ctx.arc(px,y(data.lot_line[key]),4,0,2*Math.PI);ctx.fill()
     }
   })
 }
 function move(e){
   const f=(e.clientX-cv.getBoundingClientRect().left-left)/(cv.clientWidth-left-r);
   onMove(Math.round(100+span*Math.max(0,Math.min(1,f))))
 }
 cv.onpointerdown=e=>{held=true;cv.setPointerCapture(e.pointerId);move(e)};
 cv.onpointermove=e=>{if(held)move(e)};
 cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=()=>{held=false};
 new ResizeObserver(request).observe(cv);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(cv);
 document.addEventListener('visibilitychange',request);
 window.addEventListener('beforeprint',()=>{const prev=visible;visible=true;draw();visible=prev});
 return {update(v){data=v;distance=v.lot_line.distance_ft;request()},move(n){distance=n;request()}}
};
