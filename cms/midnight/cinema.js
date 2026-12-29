import * as T from './three.js';
const clock={value:0},res={value:new T.Vector2()},focus={value:2.5},defocus={value:0},filmTime={value:0};
const V=(...p)=>new T.Vector3(...p),PI=Math.PI;
let rng=71;
const random=()=>((rng=(1664525*rng+1013904223)>>>0)/4294967296);
let renderer,camera,scene,frame,ref,post,flat,ground,portrait,room;
const matCache=new Map(),geomCache={},tmp=new T.Object3D();
function shader(v,f,uni={},opts={}){
 return new T.ShaderMaterial({uniforms:{time:clock,resolution:res,...uni},vertexShader:v,fragmentShader:f,...opts});
}
const world=`
 varying vec3 wp,wn;varying vec2 st;varying vec3 col;
 varying float code;
 void main(){
   mat4 world=modelMatrix;
   col=vec3(1.);code=0.;
   #ifdef USE_INSTANCING
    world=world*instanceMatrix;
    col=instanceColor.rgb;
    code=floor(col.r*.5+.0001);col.r-=code*2.;
   #endif
   wp=(world*vec4(position,1.)).xyz;
   wn=normalize(mat3(world)*normal);st=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
const helpers=`
 uniform float time;uniform vec2 resolution;
 varying vec3 wp,wn,col; varying vec2 st;varying float code;
 float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);}
 float sq(float a){return a*a;}
 float tile(float x,float k){
   float d=abs(fract(x)-.5);
   return 1.-smoothstep(k,k+fwidth(x),d);
 }
 float holes(vec2 p){
   float aa=length(fwidth(p));
   if(aa>2.)return .53;
   vec2 q=vec2(p.x+floor(p.y)*.5,p.y);
   float h=smoothstep(.337,.423,length(fract(q)-.5));
   return mix(h,.53,smoothstep(.28,.93,aa));
 }
 vec3 fog(vec3 c){
   float d=length(cameraPosition-wp);
   return mix(c,vec3(.082,.235,.448),1.-exp(-.00045*d*d));
 }
`;
const steel=shader(world,helpers+`
 void main(){
   vec3 n=normalize(wn),v=normalize(cameraPosition-wp);
   vec3 R=reflect(-v,n);
   float fres=pow(1.-max(dot(v,n),0.),3.);
   vec2 uv=wp.xy+wp.z*vec2(.86,.032);
   float anodized=.919+.073*noise(uv*vec2(93.,1589.))+.048*hash(gl_FragCoord.xy);
   float top=max(n.y,0.),side=abs(n.x),end=abs(n.z);
   float light=.145+(.98*top+.434*side+.298*end)*(.634+.367*wp.y);
   light*=.657+.344*smoothstep(.0,.45,wp.y);
   float fixture=.62+.38*max(0.,cos(3.14159265*wp.z));
   vec3 shine=vec3(.41,.704,1.);
   vec3 k=col;
   float shade=.56+.44*smoothstep(.0,.07,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
   float highlight=pow(max(0.,dot(R,normalize(vec3(-wp.x,2.9-wp.y,1.27)))),26.);
   float ribbon=pow(max(0.,abs(R.z)),19.);
   vec3 bright=vec3(.67,.84,1.);
   vec3 c=k*light*anodized*mix(vec3(.436,.636,.93),bright,fixture);
   c+=shine*(.023*highlight+.046*fres+.005*ribbon)*(.74+fixture);
   if(code<.5){c*=.843+.157*shade;}
   else if(code<1.5){ // brushed aluminum, chilled water and cable trays
     c+=shine*(.025+.33*highlight+.1*fres+.124*pow(max(0.,cos(14.*R.y)),9.))*fixture;
     c*=anodized;
   }else if(code<2.5){ // cold aisle luminaires
     c=k*(3.2+.46*cos(wp.z*7.));
   }else if(code<3.5){ // sealed rack mesh
     float mesh=holes(vec2(wp.z,wp.y)*vec2(172.,194.));
     c*=.39+.79*mesh;
     c+=shine*(.006+.085*fres+.043*max(0.,wp.y-1.55))*mesh;
     c*=shade;
   }else if(code<4.5){
     float z=hash(floor(wp.zy*330.)+floor(wp.x*260.));
     float rate=1.+floor(6.*z);
     c=k*(.26+3.86*step(.32,hash(vec2(z,floor(time*rate)))));
   }else if(code<5.5){
     c=k*(.61+light*.43)*(.89+.11*anodized)+shine*(.134*highlight+.113*fres+.024);
   }else if(code<6.5){
     c*=.69+.31*holes(wp.xy*vec2(347.,411.));
     c*=shade;
   }else if(code<7.5){
     c=vec3(.003,.021,.05)+shine*(.081*fres+.096*highlight+.011*ribbon);
   }else if(code<8.5){
     float u=mod(wp.z+.32,.64),stripe=mod(wp.y,.09);
     float drive=mod(wp.z,.078);
     float slot=step(.012,stripe)*step(.011,drive);
     float id=hash(vec2(floor(wp.y/.09),floor(wp.z/.078)));
     float power=step(.27,id)*step(.17,hash(vec2(id,floor(time*(2.+4.*id)))));
     c*=mix(.116,.84,slot)*(.24+.76*holes(vec2(wp.z*221.,wp.y*274.)));
     c+=vec3(.012,.024,.046)*slot*smoothstep(.046,.053,stripe);
     vec2 d=vec2(drive-.017,stripe-.069);
     float dist=length(d);
     vec3 led=id<.48?vec3(.25,1.,.72):id<.94?vec3(.063,.49,1.):vec3(1.,.448,.016);
     c+=led*power*min(1.,.004/max(fwidth(wp.z),.001))*(2.34*exp(-sq(dist/.0037))+.2*exp(-dist*120.));
     c*=smoothstep(.0,.027,min(u,.64-u));
   }
   gl_FragColor=vec4(fog(c),1.);
 }`);
function assembly(parent){
 const batch=new Map();
 function add(type,tint,x,y,z,w,h,d,k=0,rx=0,ry=0,rz=0){
   tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
   const c=new T.Color(tint);c.r+=2*k;
   if(!batch.has(type))batch.set(type,[]);
   batch.get(type).push([tmp.matrix.clone(),c]);
 }
 const box=(...p)=>add("B",...p),pipe=(...p)=>add("P",...p),rim=(...p)=>add("R",...p);
 return {box,pipe,rim,finish(){
   for(const [type,list] of batch){
    const geo=geomCache[type]??=(type==="B"?new T.BoxGeometry():type==="P"?new T.CylinderGeometry(.5,.5,1,20):new T.TorusGeometry(.44,.053,6,20));
    const mesh=new T.InstancedMesh(geo,steel,list.length);
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
    parent.add(mesh);
   }
 }};
}
function cord(parent,points,radius,colour,shiny=true){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
 const geo=new T.TubeGeometry(curve,36,radius,9);
 const ink=new T.Color(colour);
 let mat=matCache.get(colour);
 if(!mat){
    mat=shader(world,helpers+`
     uniform vec3 cable;
     void main(){
       vec3 n=normalize(wn),v=normalize(cameraPosition-wp);
       float facing=max(0.,dot(n,v)),f=pow(1.-facing,2.);
       float sweep=dot(n,normalize(vec3(.67,.96,.78)));
       float gloss=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.6,1.,.5)))),13.);
       float striation=.95+.04*cos(1640.*st.x)+.017*hash(gl_FragCoord.xy);
       vec3 c=cable*(.296+max(0.,sweep)*.77)*striation+vec3(.28,.57,.88)*(gloss*.383+f*.187);
       gl_FragColor=vec4(fog(c),1.);
     }`,{cable:{value:ink}});
    matCache.set(colour,mat);
 }
 parent.add(new T.Mesh(geo,mat));
}
const silver=0x97a9b8,rail=0x354052,edge=0x1c2734,black=0x090e19,cool=0xcde8ff,blue=0x258cff,teal=0x18e8c5,amber=0xffae4e;
function label(parent,text,x,y,z,w,h,ry=0,fg="#edf5ff",bg="#223342"){
 const ca=document.createElement("canvas");ca.width=512;ca.height=Math.round(ca.width*h/w);
 const p=ca.getContext('2d');p.fillStyle=bg;p.fillRect(0,0,ca.width,ca.height);
 p.font="bold "+Math.round(ca.height*.72)+"px Arial";p.fillStyle=fg;p.textAlign="center";p.textBaseline="middle";p.fillText(text,256,ca.height*.555,492);
 const tex=new T.CanvasTexture(ca);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
 mesh.position.set(x,y,z);mesh.rotation.y=ry;parent.add(mesh);
}
function dataHall(){
 const g=new T.Group(),a=assembly(g),{pipe,box}=a;
 scene.add(g);
 box(rail,0,3.48,-12,8,.12,34);
 for(const s of [-1,1]){
  for(let j=-3;j<38;j++){
    const z=-j*.64;
    box(edge,s*1.725,1.12,z,1.055,2.244,.634);
    box(0x283440,s*1.188,1.097,z,.034,1.992,.543,8);
    box(0x283746,s*1.194,2.151,z,.065,.155,.629,1);
    box(0x151e2c,s*1.193,.067,z,.068,.128,.626,0);
    box(0x0c1523,s*1.174,2.07,z,.042,.028,.598);
    box(0x344251,s*1.156,2.222,z,.107,.021,.629,1);
    for(const d of [-1,1]){
     box(black,s*1.182,1.099,z+d*.291,.061,1.984,.044);
     box(0x405266,s*1.153,1.099,z+d*.313,.013,2.187,.01,1);
     if(j<20)for(const y of [.145,1.967])box(0x74869a,s*1.146,y,z+d*.298,.01,.024,.016,1);
    }
    box(0x141d25,s*1.145,1.05,z-.265,.049,.26,.051);
    box(silver,s*1.116,1.086,z-.265,.016,.152,.018,1);
    if(j<18){
     label(g,"D"+(s===1?"2":"1")+" / "+String(j+4).padStart(2,"0"),s*1.157,2.155,z,.254,.074,-s*PI/2);
     for(let r=0;r<22;r++){
       const y=.164+r*.086;
       box(black,s*1.162,y,z,.019,.005,.522);
       box(rail,s*1.158,y+.015,z-.185,.013,.011,.106);
       if(random()>.52)box(random()>.1?blue:teal,s*1.148,y+.017,z-.25,.012,.0063,.026,4);
     }
    }
    box(j%7===1?amber:blue,s*1.149,2.159,z+.213,.008,.013,.035,4);
    if(j%2===0){
      box(0x323f4f,s*1.206,2.69,z,.057,.964,.057,1);
      box(0x18232e,s*1.263,2.36,z,.44,.058,.074);
      for(let k=0;k<4;k++)box(0x282f39,s*1.57,2.335+k*.075,z,.798,.035,.057,1);
    }
  }
  for(let k=0;k<12;k++){
   const x=1.18+.084*k;
   pipe([0x354760,0x185ca8,0x21344a,0x202938][k%4],s*x,2.52+(k%3)*.087,-10,.074,29,.074,0,PI/2);
  }
  for(let j=0;j<14;j++){
   const z=.825-1.895*j;
   for(let k=0;k<4;k++){
    const x=s*(1.269+k*.074);
    cord(g,[[x,2.23,z],[x,2.496+k*.064,z-.032],[x,2.699+k*.064,z-.231],[x,2.723+k*.064,z-.534],[x,2.718+k*.064,z-1.547]],.021,k===2?0x1261a5:0x182338);
   }
   box(0x344257,s*.756,2.937,z,.216,.09,1.662,1);
   box(cool,s*.756,2.889,z,.137,.012,1.568,2);
   box(blue,s*1.129,2.26,z,.035,.013,1.836,2);
   box(0x252f3e,s*1.23,2.992,z,.051,.75,.061,1);
   box(0x394250,0,3.056,z+.92,2.64,.092,.074,1);
   pipe(0xb4c3d7,s*.756,3.19,z,.025,.481,.025,1);
   for(const x of [.196,.461]){
    pipe(silver,s*x,3.198,z,.191,.062,.191,1,PI/2);
   }
  }
  for(const x of [.196,.461]){
    pipe(0x455669,s*x,3.198,-11,.152,28,.152,1,PI/2);
  }
  box(0x7294b2,s*.638,1.252,-24.036,1.26,2.48,.117,1);
  box(0x182833,s*.638,1.63,-23.966,.8,.73,.015);
  box(0x637f96,s*.638,1.63,-23.951,.736,.674,.015,7);
  box(cool,s*1.043,1.54,-23.931,.018,1.73,.011,2);
 }
 box(0xc9e1fc,0,2.51,-23.956,2.56,.456,.048,1);
 box(cool,0,2.49,-23.905,1.757,.129,.032,2);
 label(g,"D  /  01",0,2.235,-23.895,.76,.164,0);
 a.finish();
 const floor=new T.Mesh(new T.PlaneGeometry(32,62),shader(world,helpers+`
  uniform sampler2D mirror;
  void main(){
   vec2 p=wp.xz;
   float warp=noise(p*8.)+.7*noise(p*26.)-.85;
   float grime=.22*noise(p*25.)+.085*noise(p*185.)+.32*noise(p*1.36);
   vec2 st=gl_FragCoord.xy/resolution;
   vec2 shift=vec2(warp*.0014,warp*.0029);
   vec3 c=vec3(0.);
   for(int i=0;i<12;i++){
     float a=float(i)*2.4;
     vec2 delta=vec2(cos(a),sin(a))*sqrt(float(i+1))*.00162;
     c+=texture2D(mirror,vec2(st.x,1.-st.y)+shift+delta).rgb/12.;
   }
   vec2 seam=abs(fract((p+.30)/.6)-.5);
   vec2 ww=fwidth(p)*1.74;
   float g=smoothstep(.0003,.0035+ww.x,seam.x)*smoothstep(.0003,.0035+ww.y,seam.y);
   float pool=.78+.15*cos(wp.z*3.32);
   vec3 base=vec3(.14,.205,.267)*pool*(.57+grime)*(.23+.77*smoothstep(0.,.34,1.185-abs(p.x)));
   float strength=.097+.31*pow(1.-normalize(cameraPosition-wp).y,2.);
   c=base+max(vec3(0.),c)*strength;
   if(abs(abs(p.x)-.88)<.135){c*=.54+.32*holes(p*85.);}
   gl_FragColor=vec4(fog(c)*(.26+.74*g),1.);
  }`,{mirror:{value:ref.texture}}));
 floor.rotation.x=-PI/2;floor.position.z=-8;g.add(floor);ground=floor;return g;
}

function blades(network=false){
 const g=new T.Group(),a=assembly(g),{pipe,box,rim}=a;scene.add(g);
 const screw=(x,y,z)=>{
   pipe(silver,x,y,z,.005,.002,.005,1,PI/2);
   box(black,x,y,z+.00105,.003,.00062,.00025,0,0,0,x*42+y*62);
 };
 for(const s of [-1,1]){
   box(black,s*.323,0,-.046,.15,1.2,.065);
   box(rail,s*.237,0,-.024,.042,1.2,.026,1);
   box(edge,s*.268,0,.012,.034,1.18,.068);
   for(let j=-30;j<=30;j++)box(black,s*.249,j*.019,-.01,.006,.009,.004);
 }
 for(let r=-5;r<=5;r++){
  const y=r*.089;
  box(black,0,y,-.065,.478,.088,.117);
  box(network?0x455567:rail,0,y,-.006,.481,.085,.012,6);
  box(0x465569,0,y+.041,0,.476,.0018,.003,1);
  box(black,0,y-.041,0,.476,.002,.007);
  for(let s of [-1,1]){
    box(0x142030,s*.224,y,.002,.029,.084,.01);
    box(0x50657a,s*.223,y,.009,.022,.049,.012,1);
    box(black,s*.223,y,.014,.018,.034,.008);
    box(0x0966af,s*.223,y-.002,.018,.014,.022,.008,5);
    for(let dy of [-.032,.032])screw(s*.229,y+dy,.007);
  }
  if(!network){
   for(let x of [-.183,-.125,-.067,-.009,.049,.107,.165]){
     box(black,x,y,.003,.056,.077,.008);
     box(r%2===0?0x475465:0x303d49,x,y,.007,.052,.071,.005,6);
     box(0x192636,x,y+.023,.012,.05,.022,.008);
     box(black,x,y+.022,.017,.039,.009,.004);
     box(0x546374,x,y+.025,.019,.042,.004,.002,1);
     box(0x0b141e,x,y-.029,.011,.052,.009,.005);
     box(0x2263a1,x-.02,y+.022,.019,.006,.017,.006,5);
     for(let j=0;j<2;j++){
      const q=x+.012+.007*j;
      pipe(j===0?teal:random()>.89?amber:blue,q,y-.028,.014,.0031,.002,.0031,4,PI/2);
      rim(rail,q,y-.028,.015,.0046,.0046,.0046,1);
     }
     for(let i=-4;i<=4;i++){
      box(black,x+i*.0051,y-.005,.0101,.003,.028,.001,6);
      box(0x516177,x+i*.0051-.00179,y-.005,.0101,.00048,.029,.001,1);
     }
     for(let dy of [-.012,-.003,.006])box(edge,x,y+dy,.0108,.049,.001,.001);
    }
    box(edge,.203,y,.004,.017,.079,.013);
    rim(silver,.203,y+.026,.012,.01,.01,.01,1);
    pipe(blue,.203,y+.026,.012,.004,.003,.004,2,PI/2);
    label(g,'NODE '+(63+r),.203,y+.011,.011,.015,.005);
    for(let j=0;j<5;j++)box(j===1?blue:teal,.203,y-j*.005,.011,.004,.001,.002,4);
   }else{
    box(edge,0,y+.016,.001,.412,.043,.006);
    label(g,'LEAF  /  '+(12-r),.169,y-.028,.002,.052,.011,0,"#161c26","#c0dcf0");
    for(let i=0;i<20;i++){
      const x=(i-9.5)*.02+(i>9?.003:-.003),s=x>0?1:-1;
      box(silver,x,y+.009,.006,.0185,.019,.012,1);
      box(black,x,y+.009,.012,.016,.017,.002);
      box(silver,x,y+.023,.007,.016,.003,.012,1);
      for(let j=-1;j<=1;j+=2)box(j<0?teal:blue,x+j*.005,y+.03,.005,.004,.002,.002,4);
      if((i+5*r+32)%9===0)continue;
      const tint=((i+2*r+19)%13<2)?0xffaf35:(i+r+20)%5===1?0x38bbf4:0x1271ee;
      box(0x142e4e,x,y+.009,.022,.014,.015,.02,5);
      box(0x1160b1,x,y+.009,.028,.0147,.013,.012,5);
      box(silver,x,y+.015,.023,.009,.0015,.023,1,.173);
      pipe(0x203650,x,y+.009,.041,.011,.016,.011,5,PI/2);
      for(let j=0;j<=4;j++)pipe(0x295989,x,y+.009,.034+j*.00325,.012-j*.0006,.0018,.012-j*.0006,5,PI/2);
      pipe(tint,x,y+.009,.052,.005,.012,.005,5,PI/2);
      const d=.106-Math.abs(x)*.216,drop=.056-Math.abs(x)*.19;
      cord(g,[[x,y+.009,.054],[x+.001*s,y+.007,d-.009],[x+.014*s,y-drop*.35,d+.02],[x*.64+s*.103,y-drop,d+.035],[s*.242,y-drop+.002,d+.029],[s*.308,y-drop-.022,d-.008],[s*.324,y-.34,d-.02]],.00235,tint);
    }
   }
 }
 a.finish();return g;
}
const groups=[];
window.setup=(w,h,isPortrait)=>{
 portrait=isPortrait;
 renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,alpha:false,powerPreference:"high-performance"});
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');console.log(ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
 renderer.setSize(w,h);res.value.set(w,h);
 camera=new T.PerspectiveCamera(61,w/h,.008,65);
 scene=new T.Scene();scene.background=new T.Color(0x081224);
 frame=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),samples:4});
 ref=new T.WebGLRenderTarget(w/2,h/2,{type:T.HalfFloatType});
 groups.push(dataHall(),blades(),blades(true));
 post=new T.Scene();flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader(`
 varying vec2 u;
 void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,`
 uniform vec2 resolution;
 uniform sampler2D picture,depths;uniform float focal,amount,phase;
 varying vec2 u;
 vec3 response(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
 void main(){
   float depth=.008/(1.-texture2D(depths,u).r*(1.-.008/65.));
   float radius=min(18.,amount*abs(focal/depth-1.))*resolution.y/900.;
   vec3 c=texture2D(picture,u).rgb;
   vec3 blur=vec3(0.),bloom=vec3(0.);
   vec2 spiral=vec2(0.,1.);
   for(int i=0;i<62;i++){
     float f=(float(i)+.5)/62.;
     vec2 dir=spiral/resolution;
     blur+=texture2D(picture,u+dir*radius*sqrt(f)).rgb;
     vec3 b=texture2D(picture,u+dir*(.001+.033*f*f)*resolution.y).rgb;
     bloom+=max(vec3(0.),b-.61)*(1.-.64*f);
     spiral=mat2(-.73737,.67549,-.67549,-.73737)*spiral;
   }
   c=mix(c,blur/62.,smoothstep(.22,1.45,radius))+bloom*.011;
   c=c*vec3(.914,1.016,1.17)*mix(.54,1.,smoothstep(0.,.48,min(phase,8.-phase)));
   c*=1.02-.9*dot(u-.5,u-.5);
   c=pow(response(max(c-vec3(.004,.003,.001),vec3(0.))),vec3(.463));
   gl_FragColor=vec4(c,1.);
 }`,{picture:{value:frame.texture},depths:{value:frame.depthTexture},focal:focus,amount:defocus,phase:filmTime})));
};
window.drawFrame=t=>{
 const i=Math.floor(t/8)%3,s=t%8,k=s/8,w=res.value.x,h=res.value.y;
 filmTime.value=s;clock.value=t;
 groups.forEach((g,n)=>{g.visible=i===n});
 const x=i===0?-.27+k*.23:i===1?-.255+.153*k:.269-.098*k;
 const y=i===0?1.37-k*.204:i===1?.087-k*.067:.075-k*.048;
 const z=i===0?.2-s*.565:i===1?(portrait?.36:.267)+k*.015:(portrait?.38:.244)+k*.04;
 const tx=i===0?x+.139:i===1?.031+.036*k:-.009-.04*k;
 const ty=i===0?y+.093:i===1?-.021+.015*k:.012;
 const tz=i===0?-22:i===1?.01:.058;
 camera.fov=i===0?(portrait?79:63):portrait?46:39;
 camera.setViewOffset(w,h,portrait?0:i===0?-.155*w:-.127*w,0,w,h);
 focus.value=i===0?4.:Math.hypot(tx-x,ty-y,tz-z)+.017*Math.cos(k*PI);
 defocus.value=i===0?.32:i===1?22:18;
 if(i===0){
   camera.position.set(x,-y,z);camera.lookAt(tx,-ty,tz);
   ground.visible=false;
   renderer.setRenderTarget(ref);renderer.render(scene,camera);ground.visible=true;
 }
 camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
 renderer.setRenderTarget(frame);renderer.render(scene,camera);
 renderer.setRenderTarget(null);renderer.render(post,flat);
 return renderer.domElement.toDataURL("image/jpeg",.965).split(',')[1];
};
