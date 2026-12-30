light(1.5,.8);atmosphere(.0048,'#7388a9');
const sky=new T.Mesh(new T.SphereGeometry(1900,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;
 float h(vec2 p){return fract(sin(dot(p,vec2(79.3,173.2)))*433.1743);}
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(h(a),h(a+vec2(1,0)),b.x),mix(h(a+vec2(0,1)),h(a+1.),b.x),b.y);}
 void main(){
 vec3 d=normalize(ray); float y=d.y;
 vec3 source=normalize(vec3(-.375,.047,-1.));
 float r=distance(d,source);
 vec3 c=mix(vec3(.43,.155,.05),vec3(.048,.145,.29),smoothstep(-.1,.125,y));
 c=mix(c,vec3(.016,.065,.14),smoothstep(.085,.32,y));
 c+=vec3(.35,.17,.032)*exp(-4.5*r);
 vec2 coord=d.xz/(max(.012,y+.04))*vec2(1.6,6.);
 float n=noise(coord)*.58+noise(coord*2.)*.24+noise(coord*4.)*.12+noise(coord*9.)*.06;
 c=mix(c,c*.46, smoothstep(.43,.77,n)*smoothstep(.0,.12,y)*.65);
 c+=vec3(.82,.315,.09)*exp(-23.*r)+vec3(1.2,.85,.51)*(1.-smoothstep(.011,.013,r));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}));
scene.add(sky);
for(let j=0;j<6;j++){
 let verts=[],idx=[];
 for(let k=0;k<=1200;k++){
  let x=(k-600)*1.45,z=-460+j*79;
  let y=(38-j*6)+7*sin(.025*x+j*4)+3*sin(.071*x+j*7)+1.1*sin(.11*x)+1.6*rand();
  verts.push(x,y,z,x,-100,z);let i=k*2;
  if(k)idx.push(i-2,i-1,i,i,i-1,i+1)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);
 scene.add(new T.Mesh(g,new T.MeshBasicMaterial({fog:false,side:T.DoubleSide,color:['#917278','#645970','#464e65','#2e435c','#1c3249','#0f253a'][j]})));
}
box('#0e2034',0,-.5,0,1800,1,1600);
for(let n=0;n<1300;n++){
 let x=rand()*1000-500,z=-110+rand()*105;
 box(iron,x,0,z,4,rand()*10,7);
 box(rand()<.65?amber:cyan,x,4+rand()*2,z+3.5,rand()*1.3,.28,.25);
}
const beam='#223240',ins='#548a91';
function tower(X,Z){
 const wire=(a,b,r,c=beam)=>rod(c,[a[0]+X,a[1],a[2]+Z],[b[0]+X,b[1],b[2]+Z],r);
 const sizes=[5,4.12,3.28,2.53,1.82,1.5,1.5,1.5,1.48,1.35,.32],hs=[0,4,8,12,16,20,24,28,32,36,42];
 for(let i=0;i<10;i++){
   const y=hs[i],h=hs[i+1],w=sizes[i],v=sizes[i+1];
   for(let sx of [-1,1])for(let sz of [-1,1]){
     const a=[sx*w,y,sz*w],b=[sx*v,h,sz*v];
     wire(a,b,.14);wire(a,[-sx*v,h,sz*v],.062);wire(a,[sx*v,h,-sz*v],.062);
     wire(a,[sx*sz>0?sx*w:-sx*w,y,sx*sz>0?-sz*w:sz*w],.086)
   }
 }
 for(let s of [-1,1]){
   for(let [h,w] of [[22,8.8],[28,10.5],[34,8.8]]){
    for(let f of [-1,1]){
      wire([s*1.45,h,1.5*f],[s*w,h,0],.12);
      wire([s*1.42,h+2.54,1.5*f],[s*w,h,0],.1);
    }
    for(let j=0;j<5;j++){
      let p=(j/5),q=(j+1)/5;
      wire([s*(1.45+(w-1.45)*p),h+(j%2?0:2.54*(1-p)),0],[s*(1.45+(w-1.45)*q),h+(j%2?2.54*(1-q):0),0],.095)
    }
    wire([s*w,h,0],[s*w,h-2.9,0],.088);
    for(let j=1;j<10;j++)cyl(ins,X+s*w,h-j*.28,Z,.26,.113);
   }
 }
 blob('!#ff7950',X,42,Z,.24)
}
function span(X,Z){
 for(let [x,h] of [[0,42],[8.8,31.1],[-8.8,31.1],[10.5,25.1],[-10.5,25.1],[8.8,19.1],[-8.8,19.1]]){
   function pt(p){return [X+x,h-38*p*(1-p),Z-122*p]}
   for(let j=0;j<22;j++)rod('#223752',pt(j/22),pt((j+1)/22),.066);
   if(x===0)for(let f of [.3,.5,.7])blob('!#fba56e',...pt(f),.28)
 }
}
for(let x of [-64,0,53]){
 for(let i=-1;i<5;i++){
  let z=-122*i; tower(x,z);span(x,z);
 }
}
for(let i=0;i<26;i++){
 let x=(i-13)*7.5;
 box('#324357',x,2,-14,6,4,8);
 box(black,x,4.1,-14,5.7,.24,7.6);
 for(let j of [-1,0,1]){
  cyl('#476475',x+1.75*j,5.7,-12,.3,3.4);
  for(let k=0;k<7;k++)cyl(steel,x+1.75*j,5+k*.34,-12,.48,.1)
 }
 box(amber,x,3.2,-9.99,.85,.27,.19);
}

for(let i=-5;i<=5;i++){
 let x=i*13;
 box(iron,x,.02,15,10,.35,12);
 for(let d of [-3,0,3]){
  cyl(iron,x+d,1.75,15,.24,3.5);
  for(let k=0;k<10;k++)cyl('#445562',x+d,3.58+k*.24,15,.38,.13);
  rod(steel,[x+d,5.7,15],[x+d,5.7,8],.13);
  cyl(steel,x+d,3,8,.22,5.8)
 }
 for(let dz of [-.42,.42]){
   cyl(steel,x,5.3,5+dz,.13,10.6);
   rod(steel,[x,10.5,5+dz],[x+13,10.5,5+dz],.125);
   for(let step=0;step<8;step++){
    let a=x+step*13/8;
    rod(iron,[a,10.5,5+dz],[a+.8125,9.3,5+dz],.075);rod(iron,[a+.8125,9.3,5+dz],[a+1.625,10.5,5+dz],.075)
   }
   rod(iron,[x,9.3,5+dz],[x+13,9.3,5+dz],.126);
 }
 box(amber,x,10.92,5,.75,.3,1.3);
}
build();

const update=t=>{
 camera.position.set(44+9*sin(t),24+4*cos(t),66-5*cos(t));camera.lookAt(0,21,0);sky.position.copy(camera.position)
};
