// Runs after the site's offline cinematography module. Keep the homepage film independent.
const tau=2*PI, shots={}, optics={};
let tick;
window.prepare=(w,h)=>{
 window.setup(w,h);
 [shots.aisle,shots.compute,shots.fiber]=groups;
 filmTime.value=4;
};
window.startShot=name=>{
 if(!shots[name]){
   const group=new T.Group(); scene.add(group);shots[name]=group;
   tick=optics[name](group);
 }else tick=null;
 for(const [k,g] of Object.entries(shots))g.visible=k===name;
 window.take=t=>{
   const a=t*tau/8,s=Math.sin(a),c=Math.cos(a);
   clock.value=t;
   const cam=(x,y,z,u,v,r,fov,blur=10,bias=0)=>{
     camera.fov=fov;camera.clearViewOffset();camera.updateProjectionMatrix();
     focus.value=Math.hypot(x-u,y-v,z-r)+bias;defocus.value=blur;
     if(name==='aisle'){
       camera.position.set(x,-y,z);camera.lookAt(u,-v,r);
       ground.visible=false;renderer.setRenderTarget(ref);renderer.render(scene,camera);ground.visible=true;
     }
     camera.position.set(x,y,z);camera.lookAt(u,v,r);
   };
   if(name==='aisle')cam(.32*s,.69-.15*c,-4.1+1.34*c,.03*s,1.48,-23,64,.16);
   else if(name==='compute')cam(-.162-.077*c,.041+.039*s,.235+.021*c,.03-.037*c,-.014,.01,36,32,-.014*s);
   else if(name==='fiber')cam(.114+.066*c,.077+.023*s,.28+.016*c,-.011+.026*s,.004,.07,36,26,.014*s);
   else tick(cam,a,s,c);
   renderer.setRenderTarget(frame);renderer.render(scene,camera);
   renderer.setRenderTarget(null);renderer.render(post,flat);
   return renderer.domElement.toDataURL('image/jpeg',.975).split(',')[1];
 };
};

// Macro photography of a schematic processor package. All distances are relative.
const enamel=shader(world,helpers+`
 void main(){
   vec3 n=normalize(wn),eye=normalize(cameraPosition-wp),r=reflect(-eye,n);
   vec2 p=wp.xz;
   float glint=pow(1.-max(dot(n,eye),0.),3.);
   float strip=exp(-sq((dot(r,normalize(vec3(.14,.48,.8)))+.06)/.16));
   float rim=exp(-sq((r.x+.51)/.09))+.44*exp(-sq((r.x+.12)/.11));
   float grain=.94+.045*noise(90.*p)+.033*hash(gl_FragCoord.xy);
   float light=.22+.75*max(n.y,0.)+.31*max(n.x,0.);
   vec3 ice=vec3(.32,.75,1.);
   vec3 ink=col*light*grain+ice*(.022*glint+.009*strip);
   if(code<.5){
     // solder mask, routed differential pairs, plated vias
     vec2 q=abs(p);
     float d=max(q.x,q.y)-2.28;
     float lane=min(q.x,q.y)+clamp((d-.3)*.83,0.,.52);
     float trace=tile(lane*17.,.12);
     vec2 a=fract(p*5.)-.5;
     float via=1.-smoothstep(.052,.102,length(a));
     ink+=vec3(.012,.054,.083)*trace*(.5+.5*smoothstep(.1,.65,d));
     ink+=vec3(.36,.17,.037)*via;
     ink*=.15+.85*smoothstep(-.06,.42,d);
     float travel=fract(d*.26-time*.375+hash(vec2(floor(lane*17.),sign(p.x))));
     ink+=vec3(.02,.59,1.)*trace*exp(-sq((travel-.5)*17.))*step(.59,hash(vec2(floor(lane*17.),1.)));
   }else if(code<1.5){
     ink*=.69+.2*noise(p*vec2(10.,960.))+.16*hash(gl_FragCoord.xy);
     ink+=col*(.26*strip+.64*rim+glint);
     ink+=ice*.049*(abs(n.x)+abs(n.z));
   }else if(code<2.5){
     // Repeated logic tiles below a thin dichroic surface
     vec2 die=abs(st-.5)*vec2(8.,12.);
     vec2 f=fract(die);
     float cell=hash(floor(die));
     float block=tile(die.x,.435)*tile(die.y,.447);
     float bus=tile(die.x,.475)*tile(die.y,.479);
     float gates=tile(die.x*6.,.38)*tile(die.y*4.,.41);
     float k=.5+.5*sin(3.*p.x+4.*p.y+11.*r.x+5.*r.y);
     vec3 oxide=mix(vec3(.04,.029,.18),vec3(.012,.25,.36),k);
     ink=oxide*(.09+.19*block+.32*gates)*(.55+.78*cell);
     ink+=vec3(.51,.27,.048)*(1.-bus);
     float lanes=tile(f.x*14.,.24)*step(f.x,.29)+tile(f.y*19.,.24)*step(.81,f.y);
     ink+=vec3(.035,.14,.25)*lanes*block;
     float id=hash(floor(die*vec2(6.,4.)));
     ink+=vec3(.03,.58,.91)*gates*pow(id,5.)*block;
     if(die.x<.125 || die.y<.092)ink=vec3(.18,.12,.065)*(.2+tile(30.*(die.x<.125?die.x:die.y),.25));
     float wave=fract(.5+.19*(p.x+p.y)-.25*time);
     ink+=vec3(.2,.73,1.)*exp(-sq((wave-.5)*17.))*(.13+cell*block*.47);
     ink+=vec3(.4,.72,1.)*(rim*.23+strip*.19+glint*.15);
     ink+=vec3(.2,.65,.85)*pow(1.-tile(die.x,.455)*tile(die.y,.45),2.)*.13;
     if(n.y<.5)ink=vec3(.018,.08,.15);
   }else if(code<3.5){
     ink+=vec3(.1,.18,.25)*(rim+.52*strip);
     ink+=vec3(.054,.062,.07)*tile(st.y*43.,.28);
     ink+=vec3(.12,.16,.19)*tile(st.x*2.,.37)*tile(st.y*2.,.33)*step(.94,st.y);
   }else if(code<4.5){
     float m=clamp((wp.x+1.52)*.33,0.,1.);
     float flow=fract(wp.x*1.42-time*1.25);
     ink=mix(vec3(.002,.18,.75),vec3(1.,.059,.001),smoothstep(.17,.86,m));
     ink*=.42+exp(-sq((flow-.5)*6.))*2.36;
     ink+=vec3(.19,.36,.5)*(glint+strip*.5);
   }
   gl_FragColor=vec4(ink,1.);
 }`);
function workbench(g){
 const a=assembly(g);
 const {box,pipe}=a;
 function finish(){
   a.finish();g.children.forEach(o=>{if(o.isInstancedMesh)o.material=enamel});
 }
 const gold=0xc98d41, tin=0xb4c3c9, pcb=0x10374a;
 box(0x082735,0,-.11,0,24,.2,20);
 for(const side of [-1,1]){
  for(let i=-13;i<=13;i++){
   const x=i*.45;
   for(let j=0;j<5;j++){
    const z=side*(2.8+.28*j);
    if(random()<.65)continue;
    box(0x0b1622,x,.084,z,.31,.19,.17,1);
    for(const t of [-1,1])box(tin,x+.156*t,.086,z,.072,.187,.165,1);
   }
  }
  for(let i=-9;i<=9;i++){
    for(let j=0;j<3;j++){
      const z=i*.47,x=(3.15+j*.98)*side;
      box(0x101c2b,x,.129,z,.74,.263,.4,3);
      for(let k=-3;k<4;k++)for(const d of [-1,1])box(tin,x+.391*d,.075,z+k*.05,.115,.11,.025,1);
    }
  }
 }
 box(0x0a1016,0,.067,0,4.66,.14,4.66,1);
 box(gold,0,.115,0,4.55,.12,4.55,1);
 box(pcb,0,.201,0,4.52,.111,4.52,0);
 for(const s of [-1,1]){
   for(let j=0;j<2;j++){
    const z=s*(2.12-.14*j);
    for(let i=-17;i<=17;i++){
     const x=i*.11;
     for(const flip of [true,false]){
       box(gold,flip?z:x,.263,flip?x:z,.063,.014,.067,1);
     }
    }
   }
   box(tin,2.24*s,.321,0,.056,.133,4.53,1);
   box(tin,0,.321,2.24*s,4.43,.133,.056,1);
 }
 return {box,pipe,gold,tin,finish};
}
optics.silicon=g=>{
 const {box,gold,tin,finish}=workbench(g);
 box(0x061422,0,.337,0,3.65,.164,3.21,1);
 box(0x607789,0,.408,0,3.56,.057,3.14,1);
 box(0x092032,0,.441,0,3.53,.024,3.09,3);
 box(gold,0,.491,0,1.84,.087,2.32,1);
 box(0x063960,0,.566,0,1.79,.088,2.27,2);
 for(const s of [-1,1]){
   for(let i=-1;i<=1;i++){
    const x=1.342*s,z=.94*i;
    box(0x988064,x,.494,z,.671,.071,.865,1);
    box(0x11192a,x,.548,z,.635,.099,.831,3);
    box(tin,x-.248,.604,z-.322,.034,.009,.031,1);
   }
   for(let i=-11;i<=11;i++)for(const d of [1,-1]){
    const z=s*(1.29+d*.053);
    box(i%4===0?gold:tin,.077*i,.482,z,.044,.05,.065,1);
   }
   for(let i=-19;i<=19;i++){
    const x=.09*i;
    box(tin,x,.312,1.77*s,.059,.079,.176,1);
    box(edge,x,.32,1.77*s,.061,.084,.106,1);
   }
 }
 finish();
 return (cam,a,s,c)=>cam(-2.65+1.27*s,3.54+.79*c,4.29+.48*c,.11*c,.58,-.14*s,30,16,.07*s);
};

optics.cooling=g=>{
 const {box,pipe,tin,finish}=workbench(g);
 const Cu=0xc3733b;
 box(0x0a1823,0,.32,0,3.68,.177,3.51,1);
 box(0x3f6488,0,.45,0,3.02,.127,2.41,1);
 box(0x9a4d22,0,.57,0,4,.16,3.42,1);
 box(Cu,0,.649,0,3.7,.064,3.15,1);
 // Cool supply enters the left header. The cover is removed to show the parallel channels.
 for(let i=-13;i<=13;i++){
    box(0xd47a41,0,.751,i*.096,2.22,.155,.023,1);
    if(i!==13) box(0x147f94,0,.753,(i+.5)*.096,2.27,.138,.073,4);
 }
 const tube=shader(world,helpers+`
 uniform float warm;
 void main(){
   vec3 v=normalize(cameraPosition-wp);
   vec3 n=normalize(wn);
   float fres=pow(1.-abs(dot(n,v)),2.);
   float gloss=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.17,1.,.05)))),22.);
   float t=fract(8.*st.x-(warm-.5)*4.*time);
   float glow=exp(-sq((t-.5)*7.));
   vec3 c=mix(vec3(.005,.27,.69),vec3(.95,.095,.015),warm);
   c*=.44+.72*glow+.3*max(n.y,0.);
   c+=vec3(.41,.76,1.)*(.51*fres+.64*gloss);
   gl_FragColor=vec4(c,1.);
 }`,{warm:{value:0}});
 for(const d of [-1,1]){
   box(Cu,0,.766,d*1.38,3.63,.22,.22,1);
   box(tin,0,.801,d*1.562,3.9,.36,.074,1);
   box(Cu,1.71*d,.769,0,.19,.261,2.562,1);
   box(tin,1.822*d,.768,0,.054,.345,3.14,1);
   box(d<0?0x007fcc:0xff4e13,1.355*d,.745,0,.491,.14,2.54,4);
   for(const z of [-1.4,1.4]){
     for(const x of [.26,1.66]){
       pipe(0x192938,d*x,.9,z,.18,.044,.18,1);
       pipe(tin,d*x,.928,z,.137,.065,.137,1);
       box(black,d*x,.964,z,.101,.008,.028,1);
     }
   }
   const q=d*1.362;
   for(const [y,r,c] of [[.82,.48,0x303444],[.87,.434,tin],[.93,.452,edge],[.99,.424,tin],[1.05,.419,0x627b91],[1.11,.451,tin],[1.18,.387,d<0?0x016da1:0xb14b13],[1.23,.391,tin]]){
     pipe(c,q,y,-.31,r,.066,r,1)
   }
   const path=new T.CatmullRomCurve3([[q,1.25,-.31],[q,1.55,-.31],[q+.14*d,1.82,-.43],[q+.4*d,1.94,-.7],[q+.7*d,1.92,-1.3],[q+1.2*d,1.81,-2.5],[q+1.7*d,1.87,-6]].map(p=>V(...p)));
   const mat=tube.clone();mat.uniforms.time=clock;mat.uniforms.warm.value=d>0?1:0;
   g.add(new T.Mesh(new T.TubeGeometry(path,80,.152,28),mat));
 }
 finish();
 return (cam,a,s,c)=>cam(.87*s,5.26+.53*c,4.59-.52*c,0,.81,-.05,31,14,.1*c);
};

// Stylized feed-forward network. Blue moves toward the output. Amber travels back.
optics.training=g=>{
 const pts=[],links=[],cols=[12,17,17,16,13,7],span=cols.length-1;
 for(let i=0;i<=span;i++){
   const row=[];
   for(let j=0;j<cols[i];j++){
     const point=V((i-span/2)*1.405,(j-(cols[i]-1)*.5)*.211,.74*Math.sin(j*2.39+i*1.4));
     row.push(point);
     if(i)for(const prev of pts[i-1])if(random()>.57)links.push(...prev.toArray(),...point.toArray());
   }
   pts.push(row);
 }
 const timing={ph:clock};
 const vert=`
   varying vec3 p;
   void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;
     gl_PointSize=clamp(250./-m.z,10.,40.);
   }`;
 const wave=`
   varying vec3 p;uniform float ph;
   vec3 light(){
     float n=mod(ph,4.);
     float d=n<2.?n*5.4-5.4:5.4-(n-2.)*5.4;
     float a=exp(-pow(abs((d-p.x)*2.34),2.));
     vec3 current=n<2.?vec3(.08,.65,1.):vec3(1.,.23,.016);
     return current*a;
   }`;
 const nodes=new T.BufferGeometry().setFromPoints(pts.flat()),edges=new T.BufferGeometry();
 edges.setAttribute('position',new T.Float32BufferAttribute(links,3));
 const opts={blending:T.AdditiveBlending,transparent:true,depthWrite:false};
 const lines=shader(vert,wave+`
 void main(){gl_FragColor=vec4(.024*vec3(.28,.6,1.)+.264*light(),1.);}`,timing,opts);
 const dots=shader(vert,wave+`
 void main(){
  float rad=length(gl_PointCoord-.5);
  vec3 k=vec3(.008,.26,.51)+3.4*light();
  vec3 core=(.41+k)*smoothstep(.0,.045,.122-rad);
  gl_FragColor=vec4(core+k*(exp(-6.*rad)*.66+smoothstep(0.,.04,.173-rad)),1.);
 }`,timing,opts);
 g.add(new T.LineSegments(edges,lines),new T.Points(nodes,dots));
 const dust=[];
 for(let j=0;j<3100;j++)dust.push(V(random()*17-8,random()*6-3,random()*6-4));
 g.add(new T.Points(new T.BufferGeometry().setFromPoints(dust),new T.PointsMaterial({color:0x305474,size:.009})));
 return (cam,a,s,c)=>cam(2.66*s,1.51*c,10.11,0,0,0,25,0);
};

// A transmission corridor at dusk. Catenaries, lattice towers and suspended insulators.
optics.grid=g=>{
 const a=assembly(g),{pipe}=a;
 const steelBlue=0x35445a;
 function rod(p,q,w=.019,tint=steelBlue){
   const u=V(...p),v=V(...q),d=v.clone().sub(u),m=u.lerp(v,.5);
   const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));
   a.box(tint,m.x,m.y,m.z,w,d.length(),w,1,rot.x,rot.y,rot.z);
 }
 const poles=[];
 for(let h=-1;h<=6;h++){
   const x=-2.21+h*4.38,z=-.97-h*8.12;
   const anchors=[];
   const shape=[[-2,.89],[-.67,.651],[.41,.47],[1.39,.311],[2.18,.255],[2.94,.212],[3.68,.18],[4.36,.12],[4.82,.052]];
   for(let j=1;j<shape.length;j++){
     const [y,w]=shape[j],[b,r]=shape[j-1];
     for(const s of [-1,1])for(const d of [-1,1]){
       const tip=[x+s*w,y,z+d*w],foot=[x+s*r,b,z+d*r];
       rod(tip,foot,.025);
       rod(tip,[x-s*r,b,z+d*r],.013);
       rod(tip,[x+s*r,b,z-d*r],.013);
       rod(tip,[x-s*w,y,z+d*w],.016);
       rod(tip,[x+s*w,y,z-d*w],.016);
     }
   }
   for(const side of [-1,1]){
     for(const [y,len] of [[2.18,1.39],[2.94,1.61],[3.68,1.19]]){
       const x1=x+len*side;
       for(const d of [-1,1]){
         const end=[x1,y,z];
         rod([x,y+.047,z+d*.203],end,.022);
         rod([x+side*.181,y+.37,z+d*.18],end,.021);
         for(let j=1;j<5;j++){
           const u=j/5;
           rod([x+u*len*side,y+.014,z+d*.203*(1.-u)],[x+(u+.13)*len*side,y+.37*(1.-u),z+d*.189*(1.-u)],.014);
         }
       }
       rod([x1,y,z],[x1,y-.388,z],.018);
       for(let i=0;i<10;i++)pipe(0x382e30,x1,y-.036-i*.029,z,.075,.015,.075,1);
       anchors.push([x1,y-.388,z]);
     }
   }
   anchors.push([x,4.82,z]);
   if(poles.length){
     const last=poles.at(-1);
     anchors.forEach((end,i)=>{
       const points=[];
       for(let j=0;j<=6;j++){
         const u=j/6;
         const p=V(...last[i]).lerp(V(...end),u);
         p.y-=4.*u*(1.-u)*(i===6?.323:.50);points.push(p)
       }
       const curve=new T.CatmullRomCurve3(points);
       g.add(new T.Mesh(new T.TubeGeometry(curve,32,.0067,6),new T.MeshBasicMaterial({color:0x0d1622})));
     });
   }
   poles.push(anchors);
 }
 a.finish();
 const iron=shader(world,helpers+`
 void main(){
  vec3 ray=normalize(wp-cameraPosition);
  vec3 c=vec3(.004,.013,.033)+.032*col;
  c+=vec3(.4,.14,.036)*max(wn.x*.95+wn.z*.15,0.)*.44;
  c+=vec3(.037,.049,.088)*smoothstep(9.,55.,length(wp-cameraPosition));
  c=mix(vec3(.005,.012,.032),c,smoothstep(-1.65,.25,wp.y));
  gl_FragColor=vec4(c,1.);
 }`);
 for(const o of g.children)if(o.isInstancedMesh)o.material=iron;
 const sky=shader(world,helpers+`
 float fb(vec2 p){
   float n=0.;
   for(int i=0;i<6;i++){
     n+=noise(p)*pow(.51,float(i));p=mat2(1.95,.33,-.33,1.95)*p;
   }
   return n;
 }
 void main(){
   vec3 v=normalize(wp-cameraPosition);
   vec2 q=v.xy/max(.12,-v.z);
   vec2 sun=q-vec2(.055,.048);
   float dist=length(sun);
   vec3 hi=mix(vec3(.071,.176,.355),vec3(.013,.037,.12),smoothstep(.07,.43,q.y));
   vec3 dusk=mix(vec3(.901,.381,.154),hi,smoothstep(-.033,.274,q.y));
   vec2 wind=vec2(cos(time*.785398),sin(time*.785398));
   float cloud=fb(q*vec2(4.,13.)+9.24+wind*.043);
   dusk*=1.-.52*smoothstep(1.05,1.51,cloud);
   dusk+=vec3(.64,.21,.04)*exp(-dist*6.)*cloud;
   dusk+=vec3(1.,.42,.14)*(.022/(.003+dist)+4.*(1.-smoothstep(.021,.022,dist)));
   for(int j=0;j<5;j++){
      float i=float(j),u=q.x*(5.+i)+1.31*i;
      float ridge=-.046-.018*i+.041*(fb(vec2(u,i))-.66)+.01*noise(vec2(62.*u,i));
      float trees=fb(vec2(u*93.,q.y*48.))*.006;
      vec3 tint=mix(vec3(.124,.108,.154),vec3(.005,.012,.032),.25*i);
      tint+=vec3(.23,.083,.011)*exp(-dist*6.)*(1.-i*.24);
      dusk=mix(dusk,tint,1.-smoothstep(ridge+trees,ridge+trees+.001,q.y));
   }
   gl_FragColor=vec4(dusk,1.);
 }`,{}, {side:T.BackSide});
 g.add(new T.Mesh(new T.SphereGeometry(48,48,24),sky));
 return (cam,a,s,c)=>cam(.69*s,1.03+.147*c,7.5+.29*c,-.53,1.96,-1.3,42,0);
};

optics.atlas=g=>{
 const globe=new T.Group();g.add(globe);
 function polar(lat,lon,r){
   const a=lon*PI/180,b=lat*PI/180;
   return V(r*Math.sin(a)*Math.cos(b),r*Math.sin(b),r*Math.cos(a)*Math.cos(b));
 }
 const skin=shader(world,helpers+`
 void main(){
   vec3 n=normalize(wn),v=normalize(cameraPosition-wp);
   float rim=pow(1.-max(dot(n,v),0.),3.);
   vec2 xy=st*vec2(36.,18.);
   vec2 d=abs(fract(xy+.5)-.5)/max(vec2(.00001),fwidth(xy));
   float network=1.-smoothstep(.15,1.,min(d.x,d.y));
   float dots=1.-smoothstep(.016,.081,length(fract(xy*7.)-.5));
   vec3 c=vec3(.0018,.014,.041)+vec3(.002,.05,.12)*(network*.6+dots*.5);
   c+=vec3(.061,.491,1.1)*rim;
   gl_FragColor=vec4(c,1.);
 }`);
 globe.add(new T.Mesh(new T.SphereGeometry(3,192,96),skin));
 const positions=window.sites.map(([lat,lon])=>polar(lat,lon,3.012));
 const coords=new T.BufferGeometry().setFromPoints(positions);
 const led=shader(`
    varying float v;
    uniform float time;
    void main(){
      vec4 m=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*m;
      v=.64+.36*sin(time*.785398*2.+position.y*7.+position.x*5.);
      gl_PointSize=clamp(38./-m.z,4.,19.)*v;
    }`,`
    varying float v;
    void main(){
      float r=length(gl_PointCoord-.5);
      vec3 k=vec3(.02,.63,.99)*(.035+exp(-8.*r))+.67*(1.-smoothstep(.035,.168,r));
      gl_FragColor=vec4(k*v*1.6,1.);
    }`,{}, {blending:T.AdditiveBlending,depthWrite:false,transparent:true});
 globe.add(new T.Points(coords,led));
 // The spokes connect each dot to its own location only. They encode no power or traffic.
 const stacks=new Map();
 for(const [lat,lon] of window.sites){
    const y=Math.round(lat),x=Math.round(lon),id=y+'/'+x;
    stacks.set(id,(stacks.get(id)||0)+1);
 }
 const bars=[],tops=[];
 for(const [id,count] of stacks){
    if(count<5)continue;
    const [y,x]=id.split('/').map(Number),top=polar(y,x,3+.068*Math.log(count));
    bars.push(...polar(y,x,3).toArray(),...top.toArray()); tops.push(top);
 }
 const rays=new T.BufferGeometry();
 rays.setAttribute('position',new T.Float32BufferAttribute(bars,3));
 globe.add(new T.LineSegments(rays,new T.LineBasicMaterial({color:0x3584ac})));
 globe.add(new T.Points(new T.BufferGeometry().setFromPoints(tops),new T.PointsMaterial({color:0xffbb61,size:.018})));
 globe.rotation.order='ZXY';globe.rotation.x=.92;globe.rotation.z=-.15;
 const stars=[];
 for(let j=0;j<4300;j++)stars.push(V(random()*24-12,random()*12-6,-3-random()*6));
 g.add(new T.Points(new T.BufferGeometry().setFromPoints(stars),new T.PointsMaterial({color:0x668fae,size:.011})));
 return (cam,a,s,c)=>{globe.rotation.y=.57+.6*s;cam(.1*c,0,8.91+.29*c,0,.28,0,27,0)};
};
