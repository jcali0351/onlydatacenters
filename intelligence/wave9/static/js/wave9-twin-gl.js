'use strict';
// Orthographic and Web Mercator coordinates use the same camera for both renderers.
window.ODCViewport=(()=>{
const RAD=Math.PI/180,wrap=x=>((x+180)%360+360)%360-180;
const merc=a=>Math.asinh(Math.tan(Math.max(-85,Math.min(85,a))*RAD));
function state(canvas,cam){
  const w=canvas.width,h=canvas.height,g=Math.min(.46*w,.455*h)*cam.z;
  const m=Math.min(.153*w,.35*h)*cam.z;
  return {w,h,g,m,cam,s:Math.sin(cam.lat*RAD),c:Math.cos(cam.lat*RAD),dy:merc(cam.lat)};
}
function project(v,lat,lon){
  const {w,h,cam,g,m,s,c,dy}=v, b=cam.mix,t=lat*RAD,l=wrap(lon-cam.lon)*RAD;
  const y=Math.sin(t),z=Math.cos(t)*Math.cos(l);
  if(c*z+s*y<0&&b<.5)return null;
  return [w*.5+g*(1-b)*Math.cos(t)*Math.sin(l)+m*b*l,h*.5-(g*(1-b)*(c*y-s*z)+m*b*(merc(lat)-dy))];
}
// NOAA Global Monitoring Laboratory, General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function sun(t){
 const start=Date.UTC(t.getUTCFullYear(),0,1),finish=Date.UTC(t.getUTCFullYear()+1,0,1);
 const a=2*Math.PI*(+t-start-43200000)/(finish-start),s=Math.sin,c=Math.cos;
 const eq=229.18*(.000075+.001868*c(a)-.032077*s(a)-.014615*c(2*a)-.040849*s(2*a));
 const dec=.006918-.399912*c(a)+.070257*s(a)-.006758*c(2*a)+.000907*s(2*a)-.002697*c(3*a)+.00148*s(3*a);
 return [dec,Math.PI-((+t%86400000)/60000+eq)*RAD/4];
}
function webgl(cv,gl){
 const intro=`#version 300 es
 precision highp float;
 precision highp int;
 uniform vec2 dim;
 uniform vec4 camera;
 uniform vec2 radii;
 uniform vec2 solar;
 const float pi=3.14159265;
 float merc(float x){return asinh(tan(clamp(x,-1.48353,1.48353)));}
 `;
 const mapVertex=`
 layout(location=0) in vec4 pos;
 layout(location=1) in uint ident;
 uniform bool picking;
 uniform vec2 cursor;
 uniform uint selected;
 uniform int kind;
 uniform float dpr;
 uniform bool onlyMW;
 out vec2 uv;
 flat out uint id;
 flat out vec4 mode;
 void main(){
   float b=camera.w;
   float lat=radians(pos.x),lon=mod(radians(pos.y)-camera.x+pi,2.*pi)-pi;
   vec3 p=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));
   float s=sin(camera.y),c=cos(camera.y);
   float front=p.z*c+p.y*s;
   bool selectedNode=ident!=0u&&ident==selected;
   bool missing=isnan(pos.z);
   bool hasPlan=pos.w>0.;
   float r=kind==0?clamp(radii.x*.0044,.7,3.0*dpr):dpr*(kind==1?(missing?2.4:hasPlan?6.:4.):5.);
   if(selectedNode)r=10.*dpr;
   if(picking)r=max(r,7.*dpr);
   vec2 clip=mix(vec2(p.x,p.y*c-p.z*s)*radii.x,vec2(lon,merc(lat)-merc(camera.y))*radii.y,b);
   if((front<0.&&b<.5)||(kind==1&&onlyMW&&missing)||any(greaterThan(abs(clip),dim*.5+r))){
      gl_Position=vec4(3.,3.,0.,1.);return;
   }
   uv=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.);
   id=ident;
   float light=sin(lat)*sin(solar.x)+cos(lat)*cos(solar.x)*cos(radians(pos.y)-solar.y);
   mode=vec4(selectedNode?1.:0.,missing?1.:0.,hasPlan?1.:0.,light);
   vec2 size=picking?vec2(1.):dim;
   vec2 pp=picking?clip-cursor:clip;
   gl_Position=vec4((pp+uv*r)*2./size,0.,1.);
 }`;
 const fragment=`
 in vec2 uv;
 flat in uint id;
 flat in vec4 mode;
 uniform int kind;
 uniform bool picking;
 out vec4 color;
 void main(){
    float r=length(uv);
    if(r>1.)discard;
    if(picking){
      color=vec4(uvec4(id,id>>8u,id>>16u,id>>24u)&255u)/255.;return;
    }
    if(kind==0){color=vec4(.24,.61,.85,.24+.37*smoothstep(-.24,.3,mode.w));return;}
    vec3 ink=kind==2?vec3(1.,.72,.32):kind==3?vec3(.29,.96,.81):kind==4?vec3(1.,.61,.7):kind==5?vec3(.75,.68,1.):kind==6?vec3(.42,.98,.56):kind==7?vec3(1.,.45,.31):kind==8?vec3(1.,.86,.51):vec3(.85,.96,1.);
    float alpha=1.-smoothstep(.42,1.,r);
    if(mode.x>.5){
      color=vec4(1.,.92,.53,max(1.-smoothstep(.23,.36,r),1.-smoothstep(.045,.13,abs(r-.77))));return;
    }
    if(kind==1&&mode.y>.5)alpha=.94*(1.-smoothstep(.13,.37,abs(r-.69)));
    if(kind==6)alpha*=.57;
    if(kind==1&&mode.y<.5){
       alpha=max(1.-smoothstep(.23,.46,r),.4*(1.-r));
       if(mode.z>.5)alpha=max(alpha,.94*(1.-smoothstep(.04,.17,abs(r-.75))));
       ink=mix(vec3(.02,.77,1.),ink,1.-smoothstep(.25,.42,r));
    }
    color=vec4(ink,alpha);
 }`;
 const plane=`void main(){gl_Position=vec4(float((gl_VertexID<<1)&2)*2.-1.,float(gl_VertexID&2)*2.-1.,0.,1.);}`;
 const sky=`
 out vec4 color;
 void main(){
   vec2 v=gl_FragCoord.xy-dim*.5;
   vec2 q=v/radii.x;
   float rr=length(q),b=camera.w;
   float edge=1.-smoothstep(.996,1.002,rr);
   float z=sqrt(max(0.,1.-dot(q,q)));
   float s=sin(camera.y),c=cos(camera.y);
   vec2 geo=vec2(atan(q.x,c*z-s*q.y),asin(clamp(c*q.y+s*z,-1.,1.)));
   vec2 flatP=v/radii.y;
   vec2 flatGeo=vec2(flatP.x,atan(sinh(flatP.y+merc(camera.y))));
   vec2 p=mix(geo,flatGeo,b);
   float within=mix(edge,step(abs(flatP.x),pi)*step(abs(flatP.y+merc(camera.y)),pi),b);
   float light=sin(p.y)*sin(solar.x)+cos(p.y)*cos(solar.x)*cos(p.x+camera.x-solar.y);
   float day=smoothstep(-.17,.32,light);
   float rim=pow(1.-z,3.)*(1.-b);
   float band=1.-smoothstep(.0,.013,abs(light));
   float stepSize=camera.z>11.?1.:camera.z>3.?5.:15.;
   vec2 grid=degrees(vec2(p.x+camera.x,p.y))/stepSize;
   vec2 px=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.00001));
   float gridline=(1.-smoothstep(.05,.84,min(px.x,px.y)))*smoothstep(.0,.24,z+b);
   vec3 dusk=vec3(.014,.071,.133);
   vec3 ocean=mix(dusk,vec3(.038,.17,.284),day)+vec3(.055,.12,.17)*gridline;
   ocean+=vec3(.06,.34,.53)*rim+vec3(.07,.18,.2)*band;
   vec3 air=vec3(.011,.042,.083)+vec3(.027,.18,.29)*exp(-max(0.,rr-1.)*12.)*(1.-b);
   color=vec4(mix(air,ocean,within),1.);
 }`;
 function program(a,b){
   const p=gl.createProgram();
   for(const [type,source] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){
     const sh=gl.createShader(type);gl.shaderSource(sh,intro+source);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
     gl.attachShader(p,sh);gl.deleteShader(sh);
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const loc={};
   return {p,u:k=>loc[k]??(loc[k]=gl.getUniformLocation(p,k))};
 }
 const skyP=program(plane,sky),points=program(mapVertex,fragment),batches=new Map();
 const pick=gl.createFramebuffer(),tex=gl.createTexture(),pixel=new Uint8Array(4);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1,1);
 gl.bindFramebuffer(gl.FRAMEBUFFER,pick);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('No picking framebuffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DITHER);
 function batch(kind,buffer){
   const b=batches.get(kind)||{vao:gl.createVertexArray(),data:gl.createBuffer()};
   gl.bindVertexArray(b.vao);gl.bindBuffer(gl.ARRAY_BUFFER,b.data);gl.bufferData(gl.ARRAY_BUFFER,buffer,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(0,1);
   gl.enableVertexAttribArray(1);gl.vertexAttribIPointer(1,1,gl.UNSIGNED_INT,32,28);gl.vertexAttribDivisor(1,1);
   b.size=buffer.byteLength/32;batches.set(kind,b);gl.bindVertexArray(null)
 }
 function draw(cam,x,y){
   const selecting=x!==undefined,{w,h,g,m}=state(cv,cam),[dec,lon]=sun(new Date());
   const use=({p,u})=>{
     gl.useProgram(p);
     gl.uniform2f(u('dim'),w,h);gl.uniform2f(u('radii'),g,m);
     gl.uniform4f(u('camera'),cam.lon*RAD,cam.lat*RAD,cam.z,cam.mix);gl.uniform2f(u('solar'),dec,lon);
   };
   gl.bindFramebuffer(gl.FRAMEBUFFER,selecting?pick:null);
   gl.viewport(0,0,selecting?1:w,selecting?1:h);gl.disable(gl.BLEND);
   if(selecting){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
   else{
     use(skyP);gl.drawArrays(gl.TRIANGLES,0,3);
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   }
   use(points);const u=points.u;
   gl.uniform1i(u('picking'),selecting?1:0);gl.uniform1i(u('onlyMW'),cam.only?1:0);
   gl.uniform1ui(u('selected'),cam.selected);gl.uniform1f(u('dpr'),cv.width/cv.clientWidth);
   if(selecting)gl.uniform2f(u('cursor'),x-w/2,h/2-y);
   for(const [kind,b] of batches){
     if((!kind&&selecting)||(kind&&!cam.on.has(kind)))continue;
     gl.bindVertexArray(b.vao);gl.uniform1i(u('kind'),kind);
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,b.size)
   }
   gl.bindVertexArray(null);
   if(selecting){
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);
     return new DataView(pixel.buffer).getUint32(0,true)
   }
 }
 return {draw,batch,mode:'WebGL 2'};
}
function canvas2d(cv){
 const ctx=cv.getContext('2d'),batches=new Map();
 function batch(k,buffer){
   const rows=[],v=new DataView(buffer);
   for(let i=0;i<buffer.byteLength;i+=32)rows.push([v.getFloat32(i,true),v.getFloat32(i+4,true),v.getFloat32(i+8,true),v.getFloat32(i+12,true),v.getUint32(i+28,true)]);
   batches.set(k,rows)
 }
 function draw(cam,x,y){
   const v=state(cv,cam),{w,h,g}=v,dpr=cv.width/cv.clientWidth,hit=x!==undefined;
   let closest=0,dist=9*dpr;
   if(!hit){
     ctx.fillStyle='#031021';ctx.fillRect(0,0,w,h);
     if(cam.mix<.5){
       const grad=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,g);
       grad.addColorStop(0,'#08223d');grad.addColorStop(.94,'#0a3458');grad.addColorStop(1,'#1f86aa');
       ctx.fillStyle=grad;ctx.beginPath();ctx.arc(w/2,h/2,g,0,7);ctx.fill()
     }
     ctx.strokeStyle='#2a536f';ctx.lineWidth=.6;
     const trace=points=>{
       ctx.beginPath();let last=null;
       for(const xy of points){
         if(xy){if(last&&Math.abs(xy[0]-last[0])<w*.45)ctx.lineTo(...xy);else ctx.moveTo(...xy)}
         last=xy
       }
       ctx.stroke()
     };
     for(let lat=-75;lat<=75;lat+=15)trace(Array.from({length:181},(_,n)=>project(v,lat,n*2-180)));
     for(let lon=-180;lon<180;lon+=15)trace(Array.from({length:91},(_,n)=>project(v,n*2-90,lon)));
   }
   for(const [kind,rows] of batches){
     if((kind===0&&hit)||(kind&&!cam.on.has(kind)))continue;
     ctx.fillStyle=['#4589b09c','#d6f4ff','#ffc375','#45f3ce','#ff93af','#bfadff','#6afb9096','#ff744e','#ffdb82'][kind];
     for(const [lat,lon,a,p,id] of rows){
       if(kind===1&&cam.only&&Number.isNaN(a))continue;
       const pos=project(v,lat,lon);if(!pos)continue;
       const [u,t]=pos;if(u<0||t<0||u>w||t>h)continue;
       if(hit){
         const distance=Math.hypot(u-x,t-y);if(distance<=dist){dist=distance;closest=id}
       }else if(kind===0)ctx.fillRect(u,t,Math.max(1,g*.0038),Math.max(1,g*.0038));
       else{
         const unknown=kind===1&&Number.isNaN(a);
         ctx.beginPath();ctx.arc(u,t,(unknown?1.72:2.8)*dpr,0,7);
         if(unknown){ctx.lineWidth=.85*dpr;ctx.strokeStyle='#b8daef';ctx.stroke()}else ctx.fill();
         if(p>0||cam.selected===id){
           ctx.strokeStyle=cam.selected===id?'#ffdb74':'#2bc7ff';ctx.lineWidth=1.3*dpr;
           ctx.beginPath();ctx.arc(u,t,dpr*(cam.selected===id?8:5),0,7);ctx.stroke()
         }
       }
     }
   }
   return closest
 }
 return {batch,draw,mode:'Canvas 2D'}
}
function make(canvas,low){
 const gl=low?null:canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 return gl?webgl(canvas,gl):canvas2d(canvas);
}
return {make,wrap,project,state};
})();
