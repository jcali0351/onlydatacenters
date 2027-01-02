import {clock as makeRushClock,offer as rushOffer,price as rushPrice} from './cast/rush-024.js';
const rushClock=makeRushClock();
let footRate=1;
import {dress as fitCostume,dossiers,fieldTeam,fieldPose} from "./cast-profiles.js";
import {createWaveDirector} from "./waveDirector.mjs";
// ODC Matrix · Total Demolition. A destructible town, a drivable dozer and a first-person security mode.
// Buildings are lists of box "chunks". Every chunk can break. After each hit, anything no longer connected
// to the ground falls. Models come from cast/. Townspeople bounce and get up; only armed raiders bleed.
import * as THREE from "./vendor/three.module.min.js";
import {factory} from "./cast/loader.js";
const {GLTFLoader,clone,RGBELoader}=factory(THREE);
import {GUNS,HEAVY,createArsenal,straighten} from "./arsenal.js";
import {createRagdolls} from "./ragdoll.js";
import {createCampaign,TOOLS,startingSite} from "./campaign.js";
import {createRemains,ROT} from "./remains.js";
import {tradeVoice,voiceSync,voiceStop,voiceAmbient,voicePresentation,voiceScene} from "./voice-bridge.mjs";
import {createSoundscape} from "./soundscape.js";
import * as RULES from "./gear.js";
import {createLoot} from "./loot.js";
import {createSaves} from "./saves.js";
import {createPanel} from "./panel.js";
import {LANDMARKS} from "./landmarks.js";
import {createDoors,furnish} from "./doors.js";
import {createRubble} from "./rubble.js";
import {createVehicles} from "./vehicles.js";
import {createHero} from "./hero.js";
import {createPad} from "./gamepad.js";
import {createMissions} from "./missions.js";
import {mountVictorServices} from "./victor-services.js";
import {RIVALS,createRivals} from "./rivals.js";
import {createLook} from "./look.js";
import {createSurfaces,roofKind} from "./surfaces.js";
const $=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const TOUCH=matchMedia("(pointer:coarse)").matches||location.hash==="#touch",STILL=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(TOUCH)document.body.classList.add("touchy");
let seed=7;const rnd=(a=1,b)=>{seed=(seed*1664525+1013904223)>>>0;const v=seed/4294967296;return b===undefined?v*a:a+v*(b-a)},rpick=a=>a[rnd(a.length)|0];
const HALF=96,G=22;
// The map: the first town in the north, new districts around it, a rival campus in each far corner. Meters.
const X0=-190,X1=190,Z0=-94,Z1=258,RX=[-176,-132,-88,-44,0,44,88,132,176],RZ=[-37,1,40,80,124,168,212,256],inX=x=>Math.max(X0,Math.min(X1,x)),inZ=z=>Math.max(Z0,Math.min(Z1,z));
const store={get:k=>{try{return +localStorage.getItem("odc.demolition."+k)||0}catch{return 0}},set:(k,v)=>{try{localStorage.setItem("odc.demolition."+k,v)}catch{}}};

// ---------------------------------------------------------------- renderer
const renderer=new THREE.WebGLRenderer({canvas:$("view"),antialias:!TOUCH,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,TOUCH?1.25:1.5));
renderer.shadowMap.enabled=!TOUCH;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.01;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.05,1000);
scene.background=new THREE.Color(0x9fbfd8);scene.fog=new THREE.Fog(0xabbac3,34,TOUCH?190:255);scene.add(cam);
// A material lit by a sky is another shader than one that is not, and the sky's light arrives with its picture: on a slow line that is
// after the menu opens and can be in the middle of a game, where everything in view then built its shader again. A black sky of the same
// size stands in until it comes. It lights nothing, so the picture is as it was, and the shader is already the one the real sky uses.
// SKY is the cube size three.js makes of the sky picture (a quarter of its 1024 px width). ?steady=0 keeps this off, as the game was.
const STEADY=/[?&]steady=([01])\b/.exec(location.search)?.[1],SKY=256;
if(STEADY!=="0"){const dark=new THREE.DataTexture(new Uint8Array(12*SKY*SKY),3*SKY,4*SKY,THREE.RedFormat);dark.mapping=THREE.CubeUVReflectionMapping;dark.needsUpdate=true;scene.environment=dark}
const sun=new THREE.DirectionalLight(0xffdfb4,3.42);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:10,far:190});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xbfd9f2,0x5d5a48,1.15);scene.add(hemi);
const flash=new THREE.PointLight(0xffa040,0,38,1.6);scene.add(flash);
// GAME-023C: light, air, glow and quality tiers. It wraps renderer.render; see look.js. Remove this line and its import to go back.
const gfx=createLook({THREE,renderer,scene,cam,sun,hemi,touch:TOUCH,storage:(()=>{try{return localStorage}catch{return null}})()});gfx.menu();
// GAME-MATERIALS-001: photographed surfaces for walls, roofs and ground; see surfaces.js. Without it (or on Low) the formulas below draw as before.
// "Enhanced visuals" is off until the player ticks it in the menu, and is kept between visits. For review: ?enhanced=1 or 0; ?mood= turns it on.
const ENHANCED=(q=>/[?&]enhanced=1\b/.test(q)||/[?&]mood=\w/.test(q)||!/[?&]enhanced=0\b/.test(q)&&store.get("enhanced")===1)(location.search); // kept as 1 ticked, 2 unticked
const surf=createSurfaces({THREE,renderer,gfx,scene,sun,hemi,enabled:ENHANCED,lamps:()=>props.filter(p=>p.kind==="lamp"&&!p.down).map(p=>[p.x-1.1*Math.cos(p.ry),p.z+1.1*Math.sin(p.ry)])});
function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener("resize",resize);resize();

// ---------------------------------------------------------------- chunk material: patterns drawn in metres
const K={plain:0,brick:1,siding:2,shingle:3,glass:4,ribs:5,concrete:6,rack:7};
const mat=new THREE.MeshStandardMaterial({roughness:.86,metalness:0});
const clockU={value:0},seeU={value:new THREE.Vector4()}; // seeU: the dozer, w=1 while driving
// GAME-RACK-VISUAL-COVERAGE-001: a rack block (kind 7) is painted as real gear wherever it shows as a block: Low graphics, touch, ?racks=0,
// before the kit's racks arrive, if they never do, and its rubble. Measured in the block's own metres, the front (+z) is a row of 600 mm
// bays between punched rails: 2U servers with drive caddies and honeycomb bezels, 4U GPU boxes with pull handles, blanking plates, small
// status lights that dim with distance instead of blowing out; the rear (-z) is ports, PSU fan grilles and bundled cables; the sides are
// steel panels with a louvre, the top a perforated grille. Only the look changes: no texture, no new material, the same shader count.
const RACK_F=`
if(vK>6.5){vec3 L=vL+vSz*.5,A=abs(vN2),c0=vP-vL;float W=vSz.x,H=vSz.y,px=max(length(fwidth(vP)),1e-4),fine=smoothstep(.014,.005,px);
 vec3 col=vec3(.06,.064,.07),lc=vec3(0.);float ro=.5,me=.45;led=0.;
 if(A.z>.5){float fr=step(0.,vN2.z),u=mix(W-L.x,L.x,fr),v=L.y;
  float nb=max(1.,floor(W/.6+.5)),bw=W/nb,bi=floor(min(u/bw,nb-.001)),bu=u-bi*bw,ix=bu-.045,iw=bw-.09,vv=v-.08;
  if(v<.08){col=vec3(.02,.021,.023);ro=.8;me=.1;}
  else if(v>H-.1){col=vec3(.05,.054,.06);ro=.5;me=.5;}
  else if(ix<0.||ix>iw){float pu=ix<0.?bu:bw-bu;col=vec3(.085,.09,.096);me=.7;ro=.38;
   col*=1.-.8*step(abs(fract(v/.0445)-.5),.16)*step(abs(pu-.0225),.0075)*fine;}
  else{float x=ix/iw,h4=h2(c0.xz*1.7+vec2(bi*3.7,floor(vv/.178)));float mh=h4<.3?.178:.089;
   float mi=floor(vv/mh),mv=vv-mi*mh,mk=h2(c0.xz*.61+vec2(bi*5.3+mi*.37,mh*31.));vec2 pp=vec2(ix,mv);
   if(fr>.5){
    if(mk<.14){col=vec3(.07,.074,.08);ro=.55;me=.45;}
    else{col=vec3(.045,.048,.053);ro=.5;me=.35;
     vec2 hp=pp/vec2(.0064,.0056);hp.x+=.5*mod(floor(hp.y),2.);float perf=smoothstep(.36,.29,length(fract(hp)-.5));
     float zone=mh>.1?step(.1,x)*step(x,.9):step(.47,x)*step(x,.94);
     col=mix(col,vec3(.006,.007,.008),zone*(perf*fine+.45*(1.-fine)));
     if(mh<.1&&x>.05&&x<.44){float dx=(x-.05)/.0325,cx=fract(dx),cy=fract(mv/.0445),inC=step(.08,cx)*step(cx,.92)*step(.12,cy)*step(cy,.88);
      col=mix(col,vec3(.16,.165,.17),inC);col=mix(col,vec3(.035),inC*step(.3,cy)*step(cy,.7)*step(.2,cx)*step(cx,.6)*fine);
      lc+=inC*step(abs(cx-.78),.07)*step(abs(cy-.5),.12)*vec3(.1,.9,.3)*step(.45,fract(uT*(.6+2.*h2(vec2(floor(dx),mi+bi*9.)))+mk*9.));}
     if(mh>.1){float hx=min(abs(x-.055),abs(x-.945)),hb=step(hx,.014)*step(.18,mv/mh)*step(mv/mh,.82);col=mix(col,vec3(.42,.43,.44),hb);me=mix(me,.9,hb);ro=mix(ro,.3,hb);}
     float r=h2(vec2(mk*13.,mi+bi)),on=smoothstep(.0045,.0025,length(pp-vec2(iw*.03+.004,mh*.5)));
     lc+=on*(r<.74?vec3(.12,1.,.35):r<.93?vec3(.2,.55,1.):vec3(1.,.5,.08))*step(.12,fract(uT*.21+r*5.));}
    float ear=step(x,.028)+step(.972,x);col=mix(col,vec3(.32,.33,.34),ear);me=mix(me,.85,ear);ro=mix(ro,.33,ear);}
   else{col=vec3(.04,.042,.046);ro=.6;me=.3;
    if(mk<.14)col=vec3(.06,.063,.068);
    else{float pw=min(.08,mh*.86),fd=length(pp-vec2(iw-pw*.62,mh*.5));
     if(fd<pw*.46){col=mix(vec3(.012),vec3(.11,.115,.12),step(.62,fract(fd/.0065))*fine+.35*(1.-fine));me=.6;}
     vec2 pc=vec2(ix/.019,(mv-mh*.5)/.014+.5);float band=step(0.,pc.y)*step(pc.y,1.)*step(.1,x)*step(x,.62),pf=step(.15,fract(pc.x))*step(fract(pc.x),.85)*step(.15,pc.y)*step(pc.y,.85);
     col=mix(col,mix(vec3(.2,.21,.22),vec3(.008),pf),band*step(.08,fract(pc.x))*step(fract(pc.x),.92));
     lc+=band*pf*step(fract(pc.x),.3)*step(.7,pc.y)*(h2(vec2(floor(pc.x),mi+bi*7.))<.6?vec3(.1,.8,.25):vec3(.9,.45,.05))*step(.3,fract(uT*1.7+h2(vec2(floor(pc.x),mi))*7.));}
    float cl=min(ix,iw-ix);if(cl<.055){float k=floor(ix/.009),t=h2(vec2(k,bi+c0.x));col=(t<.3?vec3(.03,.08,.26):t<.5?vec3(.3,.24,.03):t<.7?vec3(.012):t<.9?vec3(.1,.105,.11):vec3(.25,.03,.03))*(.55+.45*sin(fract(ix/.009)*3.1416));ro=.55;me=0.;}}
   col*=mix(1.,.2,(1.-smoothstep(.0015,.0035,min(mv,mh-mv)))*fine);}}
 else if(A.x>.5){float u=L.z,v=L.y,D=vSz.z;col=vec3(.06,.063,.069);me=.55;ro=.45;
  col*=mix(.5,1.,smoothstep(0.,.012,min(min(u,D-u),min(v-.08,H-.1-v))));if(v<.08)col=vec3(.02);
  float lv=step(H-.55,v)*step(v,H-.22)*step(.12,u)*step(u,D-.12);col*=1.-lv*(.55*step(.5,fract(v/.022))*fine+.28*(1.-fine));
  float lt=step(abs(u-D*.5),.02)*step(abs(v-H*.5),.07);col=mix(col,vec3(.3,.31,.32),lt);}
 else if(vN2.y>.5){vec2 t=fract(L.xz/.025);col=vec3(.055,.058,.064)*(1.-.6*step(length(t-.5),.3)*fine-.25*(1.-fine));}
 else col=vec3(.02);
 col*=mix(.6,1.,smoothstep(0.,.006,e))*mix(.62,1.,smoothstep(.25,1.6,vP.y));lc*=min(1.,pow(.008/px,2.));
 float kp=1.-raw;diffuseColor.rgb=mix(diffuseColor.rgb,col,kp);roughnessFactor=mix(roughnessFactor,ro,kp);rkM=me*kp;ledC=lc*kp;}
`;
mat.onBeforeCompile=s=>{
  s.uniforms.uT=clockU;s.uniforms.uSee=seeU;
  s.vertexShader="attribute vec3 aOrig;attribute vec4 aSize;varying vec3 vP;varying vec3 vN2;varying float vK;varying vec3 vE;varying vec3 vL;varying vec3 vSz;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvP=position*aSize.xyz+aOrig;vE=(.5-abs(position))*aSize.xyz;vN2=normal;vK=aSize.w;\nvL=position*aSize.xyz;vSz=aSize.xyz;");
  s.fragmentShader=`varying vec3 vP;varying vec3 vN2;varying float vK;varying vec3 vE;varying vec3 vL;varying vec3 vSz;uniform float uT;uniform vec4 uSee;
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
if(uSee.w>.5){vec3 sd=uSee.xyz-cameraPosition;float sl=dot(sd,sd),su=dot(vP-cameraPosition,sd)/sl;if(su<.93&&vP.y>.5){float sq=length(vP-cameraPosition-sd*clamp(su,0.,1.));if(sq<mix(2.4,3.6,su)&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>smoothstep(2.,3.6,sq)*.9+.1)discard;}}
vec3 an=abs(vN2);vec2 q=an.y>.5?vP.xz:an.x>.5?vP.zy:vP.xy;
float e=an.y>.5?min(vE.x,vE.z):an.x>.5?min(vE.z,vE.y):min(vE.x,vE.y);float led=0.;vec3 ledC=vec3(0.);float rkM=-1.;
diffuseColor.rgb*=.84+.24*ns(q*1.7)+.08*ns(q*9.);
if(vK<.5){diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.05,e));}
else if(vK<1.5&&an.y<.5){
  vec2 b=q/vec2(.307,.109);b.x+=.5*mod(floor(b.y),2.);
  vec2 f=abs(fract(b)-.5);float m=max(f.x*.93,f.y);
  float aa=clamp(length(fwidth(q))*4.,.006,.4);
  vec3 brick=mix(diffuseColor.rgb,vec3(.16,.097,.067),.36)*(.73+.44*h2(floor(b)));
  float grout=smoothstep(.45-aa,.46+aa,m)*.45;
  diffuseColor.rgb=mix(brick,vec3(.32,.257,.193),grout);
}
else if(vK<2.5&&an.y<.5){float f=fract(q.y/.18);diffuseColor.rgb*=mix(.57,1.,smoothstep(0.,.45,f));}
else if(vK>2.5&&vK<3.5){vec2 b=q/vec2(.4,.32);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);diffuseColor.rgb*=(.72+.45*h2(floor(b)))*mix(.5,1.,smoothstep(0.,.16,f.y))*mix(.7,1.,step(.05,f.x));}
else if(vK>3.5&&vK<4.5){diffuseColor.rgb=vec3(.031,.062,.084);}
else if(vK>4.5&&vK<5.5&&an.y<.5){float f=abs(fract(q.x/.34)-.5);diffuseColor.rgb*=mix(.6,1.06,smoothstep(.06,.2,f));}
else if(vK>5.5&&vK<6.5){diffuseColor.rgb*=mix(.7,1.,smoothstep(0.,.03,e));}
float raw=smoothstep(.985,.9,max(an.x,max(an.y,an.z)));if(raw>0.){vec3 rk=vK>.5&&vK<1.5?vec3(.33,.13,.085):vK>4.5&&vK<5.5?diffuseColor.rgb*.8:vK>1.5&&vK<3.5?vec3(.45,.3,.17):vec3(.36,.335,.3);diffuseColor.rgb=mix(diffuseColor.rgb,rk*(.55+.5*ns(vP.xy*7.+vP.z*5.)+.3*ns(vP.zy*23.)),raw*.85);}
else diffuseColor.rgb*=mix(.4,1.,smoothstep(0.,1.55,vP.y));`)
  .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nif(vK>3.5&&vK<4.5&&e>.09){roughnessFactor=.24;}if(vK>4.5&&vK<5.5){roughnessFactor=.5;}"+RACK_F)
  .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nif(vK>4.5&&vK<5.5)metalnessFactor=.35;\nif(rkM>=0.)metalnessFactor=rkM;")
  .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=led*vec3(.1,.8,1.)*2.6+ledC;");
  surf.chunk(s);
};
const dummy=new THREE.Object3D(),M4=new THREE.Matrix4(),ZERO=new THREE.Matrix4().makeScale(0,0,0),Q=new THREE.Quaternion(),E3=new THREE.Euler(),col=new THREE.Color();
// rubble never fades out for the camera, only standing walls do
const matBits=mat.clone(),noSee={value:new THREE.Vector4()};matBits.onBeforeCompile=s=>{mat.onBeforeCompile(s);s.uniforms.uSee=noSee};surf.attach(mat,matBits);
function chunkMesh(n,m0=mat,shape){
  const g=shape||new THREE.BoxGeometry(1,1,1);
  g.setAttribute("aOrig",new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));g.setAttribute("aSize",new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
  const m=new THREE.InstancedMesh(g,m0,n);m.setColorAt(0,col);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m;
}

// ---------------------------------------------------------------- the town
const C=[],S=[],props=[],cars=[],critical=[];
let st=null;
const begin=(type,x,z,o={})=>{st={type,x,z,ids:[],gone:0,value:0,dirty:0,down:false,...o};S.push(st);return st};
function chunk(x,y,z,sx,sy,sz,color,kind=0,o={}){
  const c={x,y,z,sx,sy,sz,color,kind,rx:o.rx||0,rz:o.rz||0,s:S.length-1,alive:true,hp:o.hp||(kind===4?.4:kind===6?3:kind===5?2:1.4),nb:[],boom:o.boom||0,val:Math.round((sx*sy*sz*1500+500)*(o.v||1)),hang:o.hang||false};
  c.hp0=c.hp;const t=Math.max(Math.abs(Math.sin(c.rx)),Math.abs(Math.sin(c.rz)));
  c.hx=(c.rz?Math.abs(Math.cos(c.rz))*sx+Math.abs(Math.sin(c.rz))*sy:sx)/2;c.hz=(c.rx?Math.abs(Math.cos(c.rx))*sz+Math.abs(Math.sin(c.rx))*sy:sz)/2;
  c.hy=(sy+(t?t*(c.rz?sx:sz):0))/2;c.ground=y-c.hy<.34;
  st.ids.push(C.length);st.value+=c.val;C.push(c);return c;
}
// a wall along x (ax=0) or z (ax=1), built from panels; holes maps "column,row" to a kind
function wall(cx,y,cz,len,h,ax,color,kind,{pw=1.5,ph=1,th=.24,win,door=-1,wcol=0x3f6d88,o={}}={}){
  const n=Math.max(1,Math.round(len/pw)),m=Math.max(1,Math.round(h/ph)),w=len/n,k=h/m;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=-len/2+w*(i+.5),isDoor=i===door&&j<2,isWin=win&&win(i,j,n,m);
    chunk(cx+(ax?0:u),y+k*(j+.5),cz+(ax?u:0),ax?th:w,k,ax?w:th,isDoor?0x5b2f1f:isWin?wcol:color,isDoor?0:isWin?4:kind,o);
  }
}
function slab(cx,y,cz,w,d,color,kind=0,p=2.2,t=.2,o={}){
  const n=Math.max(1,Math.round(w/p)),m=Math.max(1,Math.round(d/p));
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)chunk(cx-w/2+w/n*(i+.5),y,cz-d/2+d/m*(j+.5),w/n,t,d/m,color,kind,o);
}
function house(x,z,face){
  begin("house",x,z,{name:"House",face});
  const w=rnd(8.4,10),d=rnd(7,8.2),two=rnd()>.42,H=two?5.6:2.9,ax=rnd()>.5;
  const c=rpick([0xe8dfc9,0xb9c8c4,0xd9b98a,0x9fb2c4,0xc86f52,0xa4553f,0xe4e1da,0x8d9f7c,0xc9a5a0]),kind=c===0xc86f52||c===0xa4553f?1:2,roof=rpick([0x4a4a50,0x6b3f33,0x39464f,0x5a4a3c]),trim=0xf1eee6;
  slab(x,.16,z,w+.5,d+.5,0x9a958a,6,2.4,.3);
  const win=(i,j,n)=>j%3===1&&i>0&&i<n-1&&i%2===1,rows=two?6:3;
  wall(x,.32,z+face*d/2,w,H,0,c,kind,{win,door:face>0?2:3,ph:H/rows});wall(x,.32,z-face*d/2,w,H,0,c,kind,{win,ph:H/rows});
  wall(x-w/2,.32,z,d-.3,H,1,c,kind,{win,ph:H/rows});wall(x+w/2,.32,z,d-.3,H,1,c,kind,{win,ph:H/rows});
  if(two)slab(x,3.12,z,w-.3,d-.3,0x9c7a50,0,2.3,.18);
  wall(x+.4*face,.32,z,d-.6,2.6,1,0xe9e2d2,0,{pw:2,ph:1.3,th:.14});
  for(const[a,b,h,cc]of[[-2.6,1.4,.8,0x345f7c],[-2.7,-1.6,.75,0x7a4c2a],[2.6,1.5,.6,0x8c3b3b],[2.8,-1.8,1.7,0xdfe4e6]])chunk(x+a,.32+h/2,z+b,1.5,h,.9,cc,0);
  // sloped roof: ridge along x, or along z
  const top=.32+H,sp=(ax?w:d)/2+.45,rise=sp*.62,ln=(ax?d:w)+.7,L=Math.hypot(sp,rise),a=Math.atan2(rise,sp),cols=Math.round(ln/1.7);
  for(const s of[-1,1])for(let r=0;r<3;r++)for(let i=0;i<cols;i++){
    const t=(r+.5)/3,u=s*sp*(1-t),v=-ln/2+ln/cols*(i+.5),y=top+rise*t+.07;
    if(ax)chunk(x+u,y,z+v,L/3+.05,.16,ln/cols,roof,3,{rz:-s*a});else chunk(x+v,y,z+u,ln/cols,.16,L/3+.05,roof,3,{rx:s*a});
  }
  for(const s of[-1,1])for(let r=0;r<3;r++){const ww=(sp-.45)*2*(1-(r+.5)/3),hh=rise/3;for(const q of ww>3?[-1,1]:[0]){const wx=q?ww/2:ww;if(ax)chunk(x+q*wx/2,top+hh*(r+.45),z+s*d/2,wx,hh,.2,c,kind);else chunk(x+s*w/2,top+hh*(r+.45),z+q*wx/2,.2,hh,wx,c,kind)}}
  for(let i=0;i<Math.ceil((top+rise)/1.05);i++)chunk(x+w/2-1.5+(ax?.2:0),.55+i*1.05,z-face*(d/2+.5),.95,1.05,.75,0x8d4a38,1);
  if(rnd()>.35){slab(x,.2,z+face*(d/2+1.1),w*.7,1.9,0xb8a88a,0,1.6,.2);for(const s of[-1,0,1])chunk(x+s*w*.32,1.55,z+face*(d/2+1.85),.18,2.5,.18,trim);slab(x,2.86,z+face*(d/2+1.1),w*.72,2.1,roof,3,1.8,.16)}
  begin("fence",x,z,{quiet:true});
  for(let i=-4;i<=4;i++)if(Math.abs(i)>1)chunk(x+i*1.35,.5,z+face*(d/2+2.7),1.28,.86,.08,trim,0,{hp:.3});
  prop("tree",x+rnd(-6,-4.8)*(rnd()>.5?1:-1),z-face*rnd(4.6,6));if(rnd()>.5)prop("tree",x+rnd(-5.6,5.6),z+face*(d/2+2));
}
function shop(x,z,face,w,name,c){
  begin("shop",x,z,{name});const d=11,H=5.2;
  slab(x,.16,z,w,d,0xa39e93,6,2.6,.3);
  wall(x,.32,z+face*d/2,w,H,0,c,1,{pw:1.7,ph:1.3,win:(i,j)=>j<2&&i!==1,door:1,wcol:0x4a7f99});
  wall(x,.32,z-face*d/2,w,H,0,c,1,{pw:1.9,ph:1.3});for(const s of[-1,1])wall(x+s*w/2,.32,z,d-.3,H,1,c,1,{pw:1.9,ph:1.3,win:(i,j,n)=>j===1&&i%2===1});
  slab(x,.32+H+.1,z,w+.3,d+.3,0x5c5f63,6,2.5,.24);wall(x,.32+H+.2,z+face*d/2,w,1.1,0,rpick([0x1e6fb8,0xb5382c,0x1c7a5a,0xd18a1c]),0,{pw:2.6,ph:1.1});
  for(let i=0;i<4;i++)chunk(x-w/2+w/4*(i+.5),3.05,z+face*(d/2+.75),w/4-.05,.12,1.6,i%2?0xf2eee2:0xc33a2e,0,{rx:face*.35});
  for(let i=0;i<Math.floor(w/3);i++)for(const q of[-2,1])chunk(x-w/2+2+i*2.7,1.1,z+q,.7,1.5,2.1,rpick([0xc7912c,0x7b4f8f,0x3d7d55,0xb14f3a]));
  chunk(x+w/4,.32+H+.8,z,2,1.1,1.6,0xaeb4b7,5);
}
// Your two halls: one gigawatt campus building each, with the sign on the roof edge.
function hall(x,z,name){const s=landmark("giga",x,z,0,name,{type:"hall"});s.critical=true;critical.push(s);machine("dc-sign",x,z+5.7,0,9,1.75,.35,{same:true,c:{lift:9.7,boom:0,v:2}})}
function tank(x,z,r,h,color,boom){
  begin("tank",x,z,{name:boom?"Fuel tank":"Cooling tank",critical:!boom});if(!boom)critical.push(st);
  for(let j=0;j<Math.round(h/1.4);j++)for(let i=0;i<8;i++){const a=i/8*6.283;chunk(x+Math.cos(a)*r*.62,.75+j*1.4,z+Math.sin(a)*r*.62,r*.78,1.38,r*.78,j%3===2?0xe9e6da:color,5,{boom:boom&&!i&&!j?boom:0,hp:1.6,v:3})}
}
function gas(x,z){
  begin("gas",x,z,{name:"Gas station"});
  for(const s of[-1,1])for(const q of[-1,1])chunk(x+s*4.6,2.3,z+q*2.4,.35,4.4,.35,0xe8e8e8,5);slab(x,4.65,z,11.5,7,0xd8352a,5,2.4,.5);
  for(const s of[-2.4,2.4])chunk(x+s,.95,z,1,1.8,.7,0xf5d13a,0,{boom:8.5,hp:.8,v:4});
  tank(x+11,z,1.7,4.2,0xd8d8d0,13);
}
function tower(x,z){
  begin("tower",x,z,{name:"Water tower"});
  for(const s of[-1,1])for(const q of[-1,1])for(let j=0;j<6;j++)chunk(x+s*(2.4-j*.12),1.1+j*2.1,z+q*(2.4-j*.12),.42,2.12,.42,0x7f8d95,5,{hp:1.6});
  slab(x,13,z,6,6,0x6b7a83,5,2,.4);for(let j=0;j<4;j++)for(let i=0;i<8;i++){const a=i/8*6.283;chunk(x+Math.cos(a)*1.9,14-.1+j*1.4,z+Math.sin(a)*1.9,2.2,1.38,2.2,j===2?0x1e6fb8:0xe6ecee,5)}
  st.water=true;
}
function townhall(x,z){
  begin("civic",x,z,{name:"Town hall"});const w=20,d=12,H=7;
  slab(x,.3,z,w+3,d+3,0xc9c2b2,6,2.7,.6);wall(x,.6,z+d/2,w,H,0,0xe9e2d0,6,{pw:1.8,ph:1.4,win:(i,j)=>i%2===1&&j%2===1,door:5});wall(x,.6,z-d/2,w,H,0,0xe9e2d0,6,{pw:2,ph:1.4,win:(i,j)=>i%2===1&&j%2===1});
  for(const s of[-1,1])wall(x+s*w/2,.6,z,d-.3,H,1,0xe9e2d0,6,{pw:2,ph:1.4,win:(i,j)=>i%2===1&&j%2===1});slab(x,.6+H+.15,z,w+1,d+4,0x8a8f90,6,2.5,.3);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)chunk(x-8+i*3.2,1.5+j*1.75,z+d/2+1.6,.8,1.75,.8,0xf6f1e4,0,{hp:2});
  for(let j=0;j<4;j++)for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])chunk(x+a*1.2,.6+H+1.2+j*1.7,z+b*1.2,2.35,1.7,2.35,j===2?0xd8b04c:0xe9e2d0,6);chunk(x,.6+H+8.2,z,2.6,1.4,2.6,0x3c8a78,5);
}
// A finished model stands in for its pieces. q: quarter turns, 0 faces south. Every piece it was cut into is an ordinary chunk.
const marks=[];
function landmark(name,x,z,q=0,label="Building",o={}){const L=LANDMARKS[name],s=begin(o.type||"mark",x,z,{name:label,wide:q%2?L.size[2]:L.size[0],deep:q%2?L.size[0]:L.size[2]}),m={name,x,z,q,ids:[],mesh:null};marks.push(m);
  const c=[1,0,-1,0][q],n=[0,1,0,-1][q];L.cells.forEach(([a,b,d,w,h,e,at,len,color],k)=>{const p=chunk(x+a*c+d*n,b,z-a*n+d*c,q%2?e:w,h,q%2?w:e,color,K.concrete,{v:5,hp:1.5});p.mark=m;p.at=at;p.len=len;m.ids.push(C.length-1)});
  furnish(name,L,(a,b,d,w,h,e,color,kind)=>chunk(x+a*c+d*n,b,z-a*n+d*c,q%2?e:w,h,q%2?w:e,color,kind,{v:.6}),K,TOUCH);return s}
// One free-standing machine: a single piece with its own model, which blows up as a whole.
function machine(file,x,z,q,w,h,d,o={}){const s=o.same?st:begin(o.type||"machine",x,z,{name:o.name||"Machine",quiet:o.quiet,wide:w,deep:d}),m={file,x,z,q,ids:[],mesh:null,whole:true};marks.push(m);const p=chunk(x,h/2+(o.c?.lift||0),z,q%2?d:w,h,q%2?w:d,o.color||0x6d7f87,K.ribs,{v:12,...o.c});p.mark=m;m.ids.push(C.length-1);return s}
function yard(x,z){ // transformers: loud
  for(let i=0;i<3;i++){begin("transformer",x+i*5,z,{name:"Transformer"});chunk(x+i*5,1.45,z,2.6,2.5,2,0x6d7f87,5,{boom:7,hp:1.4,v:12});for(const s of[-.8,0,.8])chunk(x+i*5+s,3.2,z,.2,1,.2,0x9c5a3c);for(const s of[-1,1])for(let j=0;j<3;j++)chunk(x+i*5+s*1.5,1.3,z-.6+j*.6,.3,1.9,.1,0x55656d,0,{hp:.5})}
}
function gate(x0,x1,z){begin("fence",0,z,{quiet:true});for(let x=x0;x<x1;x+=2.2)if(Math.abs(x)>5){chunk(x+1.1,1.15,z,2.12,2,.09,0x7f8f9a,5,{hp:.5});chunk(x,1.2,z,.14,2.3,.14,0x39444c,0,{hp:.6})}}
function prop(kind,x,z){props.push({kind,x,z,y:0,down:0,rx:0,rz:0,ry:rnd(6.28),yaw:0,sc:kind==="tree"?rnd(.8,1.25):1,vx:0,vz:0,vy:0,home:[x,z]})}
// ---------------------------------------------------------------- everything past the first town. Rows by street block, north to south.
// F woods, D downtown, H houses, A farm, P park, C church green, digits: a rival campus (it fills two by two blocks)
const PLAN=["FF....DD","00....DD","00....DD","FHHCPHHF","AAHPPH22","AAF11F22","AFF11FFF"],COLS=[-154,-110,-66,-22,22,66,110,154],ROWS=[-18,20.5,60,102,146,190,234];
const BLOCKS=[["office",0,"Granite office block"],["theater",0,"Cinema"],["firehouse",0,"Fire station"],["office",2,"Mercantile building"],["hardware",0,"Corner store"],["office",0,"Exchange building"]];
function outskirts(){let d=0,barns=0;PLAN.forEach((row,r)=>[...row].forEach((k,i)=>{const x=COLS[i],z=ROWS[r];
  if(k==="F")for(let n=0;n<(TOUCH?5:11);n++)prop("tree",x+rnd(-19,19),z+rnd(-18,18));
  if(k==="P"){for(let n=0;n<(TOUCH?4:8);n++){const a=n/(TOUCH?4:8)*6.283;prop("tree",x+Math.cos(a)*12.5,z+Math.sin(a)*12.5)}if(i===4)tower(x,z)}
  if(k==="C"){landmark("church",x,z-3,0,"Church");for(const[a,b]of[[-13,-11],[13,-11],[-13,9],[13,9],[-13,-1],[13,-1]])prop("tree",x+a,z+b)}
  if(k==="H")for(const[a,b]of TOUCH?[[-9,-1],[9,1]]:[[-9,-1],[9,-1],[-9,1],[9,1]])if(rnd()>.12)house(x+a+rnd(-.4,.4),z+b*6.3,b);
  if(k==="D"){const[n,q,l]=BLOCKS[d%BLOCKS.length],[m,p,g]=[["hardware",2,"Bookshop"],["diner",2,"Coffee house"],["hardware",2,"Hotel"],["theater",2,"Playhouse"],["hardware",2,"Bank"],["hardware",0,"Pharmacy"]][d%6];landmark(n,x-(n==="theater"||n==="hardware"?8.5:7.4),z+6.5*(q?-1:1)*.9,q,l);landmark(m,x+(m==="diner"?6.4:8.8),z-6*(p?1:-1)*.9,p,g);d++;for(const a of[-13.5,13.5])prop("tree",x+a,z+(d%2?13:-13))}
  if(k==="A"){if(barns++%3===0)landmark("barn",x-3,z-4,barns%2?0:1,"Barn");else if(rnd()>.4)house(x-6,z+6.3,1);for(let n=0;n<(TOUCH?2:4);n++)prop("tree",x+rnd(-19,-15)*(n%2?1:-1),z+rnd(-17,17))}
  }));
  for(const h of serviceHalls)for(const part of h.parts)if(part.node){scene.remove(part.node);part.node.children.forEach(o=>o.dispose())}
  serviceHalls.length=0;
  RIVALS.forEach(campus);
  for(const z of RZ.slice(4))for(let x=-170;x<=170;x+=15)if(!RX.some(v=>Math.abs(v-x)<6)&&open(x,z)&&rnd()>.45)prop("lamp",x,z+(rnd()>.5?5:-5));
  for(const z of[1,40,80])for(const x of[-165,-150,-118,-103,103,118,150,165])if(open(x,z)&&rnd()>.4)prop("lamp",x,z+(rnd()>.5?5:-5))}
// Is this stretch of street really there? A campus swallows the roads inside it.
const open=(x,z)=>!RIVALS.some(v=>Math.abs(x-v.x)<37&&Math.abs(z-v.z)<33);
// A rival data center: two halls, plant, a tall core in the yard, a wall with one gate that faces your side of town.
// Original service modules, Poly Haven CC0 finishes (corrugated_iron_02,
// concrete_floor_worn_001, asphalt_02). Cosmetic only, metres, outward +Z.
const serviceModels=new Map(),serviceHalls=[];
let serviceNext=0;
function serviceHall(s){
  const parts=[];
  function mount(key,points,support){
    const hosts=s.ids.map(i=>C[i]).filter(support);
    if(!hosts.length)return;
    parts.push({key,points,hosts,node:null});
  }
  const rear=c=>c.kind===5&&c.z>s.z+8.9;
  mount("bay",[[0,0,9.17]],c=>rear(c)&&Math.abs(c.x-s.x)<4&&c.y<6);
  mount("curb",[-9,-6,6,9].map(x=>[x,0,9.74]),c=>rear(c)&&c.y<2);
  mount("duct",[-6,-3,0,3,6].map(x=>[x,8.67,0]),c=>c.kind===6&&c.y>9&&Math.abs(c.x-s.x)<8&&Math.abs(c.z-s.z)<2);
  serviceHalls.push({s,parts});
}
function drawService(){
  const now=performance.now();
  if(!run||now<serviceNext)return;
  serviceNext=now+160;
  for(const {s,parts} of serviceHalls){
    const near=!s.down&&Math.hypot(cam.position.x-s.x,cam.position.z-s.z)<43;
    for(const part of parts){
      const show=near&&part.hosts.every(c=>c.alive);
      if(part.node){part.node.visible=show&&part.ready;continue}
      if(!show)continue;
      const key=part.key;
      if(!serviceModels.has(key)){
        serviceModels.set(key,null);
        L.load("cast/env-"+key+".glb",g=>serviceModels.set(key,g.scene),undefined,()=>{});
        return;
      }
      const model=serviceModels.get(key);
      if(!model)continue;
      const group=new THREE.Group();
      group.name="service-"+key;
      group.position.set(s.x,0,s.z);
      model.updateMatrixWorld(true);
      model.traverse(o=>{
        if(!o.isMesh)return;
        const batch=new THREE.InstancedMesh(o.geometry,o.material,part.points.length);
        part.points.forEach((xyz,i)=>batch.setMatrixAt(i,new THREE.Matrix4().makeTranslation(...xyz).multiply(o.matrixWorld)));
        group.add(batch);
      });
      group.visible=false;
      part.ready=!renderer.compileAsync;
      if(!part.ready)renderer.compileAsync(group,cam,scene).then(()=>{part.ready=true}).catch(()=>{});
      scene.add(group);
      part.node=group;
    }
  }
}
function campus(v){const{x,z}=v,c=v.paint,zN=z-32;v.from=S.length;
  if(v.id===1){const s=landmark("hq",x,z+16,2,v.name,{type:"rival"});s.rival=v.id;for(const q of[-1,1])for(let i=0;i<3;i++)machine("dc-pipes",x+q*(17+i*6.2),z+20,0,6,4.5,2,{quiet:true,name:"Pipe rack"})}
  else for(const q of[-1,1]){const s=begin("rival",x+q*18.5,z+15,{name:v.name,rival:v.id}),w=31,d=18,H=9,o={v:5,hp:2.4},hx=x+q*18.5,hz=z+15;slab(hx,.16,hz,w,d,0x5f666c,6,3.2,.3,o);
    wall(hx,.32,hz-d/2,w,H,0,c[0],5,{pw:2.6,ph:2.25,th:.3,win:(i,j,n)=>j===2&&i%3!==0,door:5,wcol:c[2],o});wall(hx,.32,hz+d/2,w,H,0,c[0],5,{pw:2.6,ph:2.25,th:.3,o});for(const p of[-1,1])wall(hx+p*w/2,.32,hz,d-.3,H,1,c[1],5,{pw:2.6,ph:2.25,th:.3,o});slab(hx,.32+H+.15,hz,w+.4,d+.4,0x444b52,6,2.8,.3,o);
    for(let i=0;i<3;i++)for(const p of[-1,1])for(let j=0;j<7;j++)chunk(hx-w/2+4+j*3.4,1.42,hz+p*(1.6+i*2.6)*.95,2.9,2.2,.9,0x0f1216,7,{v:14,hp:1});for(let i=0;i<4;i++)machine("dc-vent",hx-11+i*7.3,hz+(i%2?3:-3),0,3,2.2,2.2,{quiet:true,name:"Air handler",c:{boom:0,lift:9.6}});serviceHall(s)}
  machine("dc-core",x,z-8,0,5,7,5,{type:"core",name:v.name+" core",color:c[2],c:{hp:v.core,v:220,boom:12}});v.coreAt=C.length-1;
  for(const[n,a,b,w,h,d,name,o]of[["dc-chiller",-29,-4,5,2.6,2.4,"Chiller"],["dc-chiller",-29,-9,5,2.6,2.4,"Chiller"],["dc-tower",-20,-6,4,6,4,"Cooling tower"],["dc-transformer",29,-4,3.4,4.2,2.6,"Transformer",{boom:7}],["dc-transformer",24,-4,3.4,4.2,2.6,"Transformer",{boom:7}],["dc-switchgear",27,-10,6,2.6,1.6,"Switchgear",{boom:4}],["dc-ups",17,-16,6,2.8,2.4,"Battery container",{boom:8}],["dc-tank",-14,-14,3,5,3,"Water tank"],["dc-mast",30,-19,2.4,18,2.4,"Mast"],["dc-drums",-26,-19,2.4,1.7,1.8,"Cable drums"],["dc-drums",12,-23,2.4,1.7,1.8,"Cable drums"],["dc-gate",9.5,-29,5,3.2,3,"Gatehouse"]])machine(n,x+a,z+b,0,w,h,d,{name,c:o});
  begin("fence",x,z,{quiet:true});const X=37,D=32,o={hp:.9};for(let a=-X;a<X;a+=3.08){chunk(x+a+1.54,1.35,z+D,3,2.4,.1,c[1],5,o);if(Math.abs(a+1.54)>6.5)chunk(x+a+1.54,1.35,zN,3,2.4,.1,c[1],5,o)}for(let b=-D;b<D-1;b+=3.05)for(const q of[-1,1])chunk(x+q*X,1.35,z+b+1.52,.1,2.4,3,c[1],5,o);
  v.to=S.length}
function buildTown(){
  hall(-30,-67.4,"Data hall A");hall(16,-67.4,"Data hall B");tank(46,-64,2.6,8.4,0x7fb4cf,0);tank(54,-64,2.6,8.4,0x7fb4cf,0);tank(46,-76,2.6,8.4,0x7fb4cf,0);tank(66,-76,1.8,4.2,0xd9d2b0,12);yard(-72,-60);yard(-72,-70);
  begin("shop",5,-52,{name:"Security office"});slab(9,.16,-48,5,4,0x8e9296,6,2,.3);wall(9,.32,-46,5,2.8,0,0x23415f,5,{pw:1.25,ph:1.4,win:(i,j)=>j===1,door:1});for(const s of[-1,1])wall(9+s*2.5,.32,-48,3.8,2.8,1,0x23415f,5,{pw:1.25,ph:1.4,win:(i,j)=>j===1});wall(9,.32,-50,5,2.8,0,0x23415f,5,{pw:1.25,ph:1.4});slab(9,3.25,-48,5.6,4.6,0xd98a1c,5,2,.25);
  gate(-90,90,-43.4);
  // blocks: columns centred on x=-66,-22,22,66 between streets; rows between z=-32..90
  const bx=[-66,-22,22,66],bz=[-18,20,60];
  bz.forEach((z,r)=>bx.forEach((x,i)=>{
    if(r===0&&i===1){landmark("civic",x,z-2,0,"Town hall",{});for(let k=0;k<6;k++)if(k!==2&&k!==3)prop("tree",x-15+k*6,z+12);return}
    if(r===0&&i===2){landmark("diner",x-6,z-3.6,2,"Diner");landmark("hardware",x+10.2,z-5.6,2,"Hardware store");for(let k=0;k<5;k++)prop("tree",x-13+k*6.5,z+12.5);return}
    if(r===1&&i===3){landmark("station",x+3,z-1,3,"Gas station");tank(x-11,z-9,1.7,4.2,0xd8d8d0,13);tower(x-8,z+9);return}
    for(const[a,b]of[[-9,-1],[9,-1],[-9,1],[9,1]])house(x+a+rnd(-.4,.4),z+b*6.3,b);
  }));
  outskirts();
  for(const z of[-37,1,40,80])for(let x=-88;x<=88;x+=11){if(Math.abs((x+88)%44)<4)continue;if(rnd()>.5)prop("lamp",x,z+(rnd()>.5?5:-5));else if(rnd()>.72)prop("hydrant",x,z+4.9);}
  for(let i=0;i<30;i++){const v=rnd()>.5,z=rpick([-37,1,40,80]),x=rpick([-44,0,44]);let px=v?x+(rnd()>.5?2.9:-2.9):rnd(-86,86),pz=v?rnd(-30,86):z+(rnd()>.5?2.7:-2.7);
    if(cars.some(c=>Math.hypot(c.x-px,c.z-pz)<6)||Math.abs(px)<7&&Math.abs(pz-1)<9||pz<-33&&Math.abs(px)<12)continue;cars.push({x:px,z:pz,y:0,ry:v?0:Math.PI/2,vx:0,vy:0,vz:0,spin:0,crush:1,dead:0,color:rpick([0xffffff,0x8ab6ff,0xff9180,0xd0d4d8,0x9fe0b8,0xffd98a]),home:[px,pz]})}
}
buildTown();
// Cars that move. The first lot carries raiders, the second is ordinary traffic. Both wait out of sight until they are needed.
const RIDES=TOUCH?5:11,TRAFFIC=TOUCH?3:9,ride0=cars.length;for(let i=0;i<RIDES+TRAFFIC;i++)cars.push({x:0,z:0,y:-60,ry:0,vx:0,vy:0,vz:0,spin:0,crush:1,dead:0,color:i<RIDES?0x30343a:rpick([0xffffff,0x8ab6ff,0xff9180,0x9fe0b8,0xffd98a]),home:[0,0],spare:1});
const rideCars=cars.slice(ride0,ride0+RIDES),trafficCars=cars.slice(ride0+RIDES),BODY=["suv","van","truck","suv","suv","van","truck","suv","van","car","suv"];rideCars.forEach((c,i)=>c.body=BODY[i]);trafficCars.forEach((c,i)=>c.body=["car","van","car","truck","car","suv","car","van","car"][i]);
// neighbours within each structure
for(const s of S)for(let a=0;a<s.ids.length;a++){const p=C[s.ids[a]];for(let b=a+1;b<s.ids.length;b++){const q=C[s.ids[b]];if(Math.abs(p.x-q.x)<p.hx+q.hx+(p.mark?1:.12)&&Math.abs(p.y-q.y)<p.hy+q.hy+(p.mark?1:.12)&&Math.abs(p.z-q.z)<p.hz+q.hz+(p.mark?1:.12)){p.nb.push(s.ids[b]);q.nb.push(s.ids[a])}}}
// Taking a piece out of a finished model, or putting it back, is a matter of which triangles are listed.
function showPiece(c,on){const m=c.mark;if(m.whole){m.mesh.visible=on;return}const a=m.mesh.geometry.index,full=m.full;for(let i=c.at;i<c.at+c.len;i++)a.array[i]=on?full[i]:0;a.addUpdateRange(c.at,c.len);a.needsUpdate=true}
// A panel comes away in a few jagged parts: every triangle goes with the nearest of some random points.
const tornMats=new Map();function torn(m){let t=tornMats.get(m);if(!t){t=m.clone();t.side=THREE.DoubleSide;tornMats.set(m,t)}return t}
function pieceMesh(c,parts=1){const m=c.mark,g=m.mesh.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,n=c.len,e=m.mesh.matrixWorld.elements,seeds=Array.from({length:parts},()=>[R(-c.hx,c.hx),R(-c.hy,c.hy),R(-c.hz,c.hz)]),out=seeds.map(()=>({p:[],q:[],u:[]}));
  for(let i=0;i<n;i+=3){const v=[];let mx=0,my=0,mz=0;for(let j=0;j<3;j++){const k=m.full[c.at+i+j],x=P.getX(k),y=P.getY(k),z=P.getZ(k),a=N.getX(k),b=N.getY(k),d=N.getZ(k),w=[e[0]*x+e[8]*z+e[12]-c.x,y+e[13]-c.y,e[2]*x+e[10]*z+e[14]-c.z];mx+=w[0]/3;my+=w[1]/3;mz+=w[2]/3;v.push([w,[e[0]*a+e[8]*d,b,e[2]*a+e[10]*d],[U.getX(k),U.getY(k)]])}
    let at=0,best=1e9;seeds.forEach((s,k)=>{const d=(s[0]-mx)**2+(s[1]-my)**2+(s[2]-mz)**2;if(d<best){best=d;at=k}});for(const[w,q,u]of v){out[at].p.push(...w);out[at].q.push(...q);out[at].u.push(...u)}}
  return out.filter(o=>o.p.length>8).map(o=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(o.p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(o.q,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(o.u,2));g.computeBoundingBox();const b=g.boundingBox,mid=b.getCenter(V()),size=b.getSize(V());g.translate(-mid.x,-mid.y,-mid.z);const h=new THREE.Mesh(g,torn(m.mesh.material));h.position.set(c.x+mid.x,c.y+mid.y,c.z+mid.z);h.castShadow=!TOUCH;return[h,g,Math.min(size.x,size.y,size.z)*.35+.14]})}
const TOTAL=S.reduce((n,s)=>n+s.value,0);
const statics=chunkMesh(C.length);
function paint(mesh,i,c,sx,sy,sz){mesh.setColorAt(i,col.set(c.color));mesh.geometry.attributes.aOrig.setXYZ(i,c.x,c.y,c.z);mesh.geometry.attributes.aSize.setXYZW(i,sx,sy,sz,roofKind(c.kind,c.rx,c.rz))}
function place(i){const c=C[i];if(c.mark?.mesh){showPiece(c,true);statics.setMatrixAt(i,ZERO);return}dummy.position.set(c.x,c.y,c.z);dummy.rotation.set(c.rx,0,c.rz);dummy.scale.set(c.sx,c.sy,c.sz);dummy.updateMatrix();statics.setMatrixAt(i,dummy.matrix)}
C.forEach((c,i)=>{place(i);paint(statics,i,c,c.sx,c.sy,c.sz)});
const CELL=2.5,NC=Math.ceil((X1-X0+30)/CELL),NR=Math.ceil((Z1-Z0+40)/CELL),grid=Array.from({length:NC*NR},()=>[]),gi=v=>clamp(Math.floor((v-X0+15)/CELL),0,NC-1),gk=v=>clamp(Math.floor((v-Z0+25)/CELL),0,NR-1);
C.forEach((c,i)=>{for(let x=gi(c.x-c.hx);x<=gi(c.x+c.hx);x++)for(let z=gk(c.z-c.hz);z<=gk(c.z+c.hz);z++)grid[z*NC+x].push(i)});
let stampN=0;const seen=new Uint32Array(C.length);
function near(x,z,r,fn){stampN++;for(let a=gi(x-r);a<=gi(x+r);a++)for(let b=gk(z-r);b<=gk(z+r);b++)for(const i of grid[b*NC+a])if(seen[i]!==stampN){seen[i]=stampN;if(C[i].alive&&!C[i].open)fn(C[i],i)}}

// ground: one painted texture, using the campaign's grass and asphalt photographs
const gc=document.createElement("canvas");gc.width=gc.height=TOUCH?2048:4096;const gx=gc.getContext("2d"),GS=gc.width/200,gp=v=>(v+100)*GS;
const gtex=new THREE.CanvasTexture(gc);gtex.colorSpace=THREE.SRGBColorSpace;gtex.anisotropy=8;
function paintGround(grass,asphalt,again=false){ // again: repaint the picture only (GAME-MATERIALS-001 repaints it in flat colours as a plan for surfaces.js)
  const fill=(img,size,c)=>{if(!img){gx.fillStyle=c;return}const t=document.createElement("canvas");t.width=t.height=Math.max(8,size*GS|0);t.getContext("2d").drawImage(img,0,0,t.width,t.height);gx.fillStyle=gx.createPattern(t,"repeat")};
  const rect=(x,z,w,d)=>gx.fillRect(gp(x-w/2),gp(z-d/2),w*GS,d*GS);
  fill(grass,7,"#5f7d3c");rect(0,0,200,200);
  gx.globalAlpha=.3;gx.fillStyle="#35581f";for(let i=0;i<260;i++){gx.beginPath();gx.arc(R(gc.width),R(gc.width),R(20,130)*GS/20,0,7);gx.globalAlpha=R(.05,.16);gx.fill()}gx.globalAlpha=1;
  gx.fillStyle="#8f9294";rect(0,-72,190,56);gx.strokeStyle="#777b7e";gx.lineWidth=GS*.06;for(let x=-94;x<96;x+=6){gx.beginPath();gx.moveTo(gp(x),gp(-100));gx.lineTo(gp(x),gp(-44));gx.stroke()}for(let z=-98;z<-44;z+=6){gx.beginPath();gx.moveTo(gp(-95),gp(z));gx.lineTo(gp(95),gp(z));gx.stroke()}
  const hz=[-37,1,40,80],vx=[-44,0,44,-88,88];
  gx.fillStyle="#999587";hz.forEach(z=>rect(0,z,z>0?200:196,12.6));vx.forEach(x=>rect(x,30.5,12.6,147));
  fill(asphalt,6,"#4b4d50");hz.forEach(z=>rect(0,z,z>0?200:196,8.6));vx.forEach(x=>rect(x,30.5,8.6,139));rect(0,-44,9,10);
  gx.fillStyle="#e9c23c";hz.forEach(z=>{for(let x=-96;x<96;x+=4)if(!vx.some(v=>Math.abs(v-x)<6))rect(x,z,2,.16)});vx.forEach(x=>{for(let z=-32;z<100;z+=4)if(!hz.some(v=>Math.abs(v-z)<6))rect(x,z,.16,2)});
  gx.fillStyle="#efefe8";hz.forEach(z=>vx.forEach(x=>{for(let k=-3;k<=3;k++){rect(x+k*1.1,z-5.4,.55,1.5);rect(x-5.4,z+k*1.1,1.5,.55)}}));
  S.filter(s=>s.type==="house").forEach(s=>{gx.fillStyle="#a9a59b";rect(s.x+.4,s.z+s.face*5.6,2,4.2)});
  // Saw cuts, aggregate, curb returns, and a worn strip along each gutter.
  const edge=(x,z,axis,dist)=>{
    const line=(along,off,length,width,c)=>{
      gx.fillStyle=c;
      if(axis)rect(x+off,z+along,width,length);else rect(x+along,z+off,length,width);
    };
    for(const s of [-1,1]){
      line(0,s*4.19,dist,.28,"rgba(21,28,31,.46)");
      line(0,s*4.39,dist,.16,"#ccc3ae");line(0,s*4.56,dist,.06,"#777363");
      line(0,s*6.21,dist,.14,"#888578");
      for(let i=-dist/2;i<dist/2;i+=1.74){
        line(i,s*5.31,.052,1.91,"rgba(18,22,25,.54)");
        line(i+.08,s*5.31,.06,1.91,"rgba(255,247,222,.4)");
      }
      for(let i=-dist/2+1;i<dist/2;i+=18){
        line(i,s*4.085,1.15,.43,"#282a2c");
        for(let j=-.48;j<=.49;j+=.12)line(i+j,s*4.085,.061,.35,"#696964");
      }
    }
  };
  for(const z of hz)for(let i=1;i<5;i++)edge(i*44-110,z,false,31.34);
  for(const x of vx)for(let i=1;i<hz.length;i++)edge(x,(hz[i-1]+hz[i])/2,true,hz[i]-hz[i-1]-12.66);
  gx.globalAlpha=.34;gx.fillStyle="#222d36";
  if(asphalt){hz.forEach(z=>rect(0,z,z>0?200:196,8.36));vx.forEach(x=>rect(x,30.5,8.36,139))}
  else{gx.beginPath();hz.forEach(z=>{const w=z>0?200:196;gx.rect(gp(-w/2),gp(z-4.18),w*GS,8.36*GS)});vx.forEach(x=>gx.rect(gp(x-4.18),gp(-39),8.36*GS,139*GS));gx.fill()} // as a plan: one shape, so a crossing is not shaded twice
  for(const x of vx)edge(x,96,true,20);for(const s of[-1,1])for(const z of hz)if(z>0)edge(s*97.2,z,false,5.6);
  gx.globalAlpha=1;
  for(const s of S)if(["house","shop","hall","civic"].includes(s.type)){
    const slabs=s.ids.map(i=>C[i]).filter(c=>c.sy<=.61&&c.y<=.3&&c.kind===K.concrete);
    if(!slabs.length)continue;
    const x0=Math.min(...slabs.map(c=>c.x-c.sx/2)),x1=Math.max(...slabs.map(c=>c.x+c.sx/2));
    const z0=Math.min(...slabs.map(c=>c.z-c.sz/2)),z1=Math.max(...slabs.map(c=>c.z+c.sz/2));
    gx.fillStyle="rgba(26,26,24,.085)";
    for(let j=0;j<7;j++)rect((x0+x1)/2,(z0+z1)/2,x1-x0+j*.24,z1-z0+j*.24);
  }

  gtex.needsUpdate=true;if(again)outland.again?.(grass,asphalt);else outland(grass,asphalt,fill,rect);
}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:gtex,roughness:.95}));ground.material.onBeforeCompile=s=>{
  s.vertexShader="varying vec2 asphalt;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nasphalt=position.xz;");
  s.fragmentShader="varying vec2 asphalt;\n"+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    vec2 cell=floor(asphalt*49.);
    vec3 n=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
    n+=dot(n,n.yzx+33.33);
    float grit=fract((n.x+n.y)*n.z)-.5;
    float aa=1.-smoothstep(.015,.07,length(fwidth(asphalt)));
    diffuseColor.rgb*=.86+.35*grit*aa;
  `);
  surf.ground(s,200,gc.width/200);
};surf.attach(ground.material);ground.receiveShadow=true;scene.add(ground);
// The rest of the map shares one picture of a street block, drawn from road center to road center, so it stays sharp everywhere.
function outland(grass,asphalt){
  const N=TOUCH?1024:2048,c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d"),M=44,k=N/M,box=(x,z,w,d,f)=>{g.fillStyle=f;g.fillRect((x-w/2)*k,(z-d/2)*k,w*k,d*k)};
  const pat=(img,size,f)=>{if(!img)return f;const t=document.createElement("canvas"),q=N/Math.round(M/size);t.width=t.height=Math.round(q);t.getContext("2d").drawImage(img,0,0,t.width,t.height);return g.createPattern(t,"repeat")};
  const block=(grass,asphalt)=>{ // GAME-MATERIALS-001: painted again in flat colours as a plan when surfaces.js takes over
  const pg=pat(grass,7.3,"#5f7d3c"),pa=pat(asphalt,5.5,"#4b4d50");box(22,22,44,44,pg);for(let i=0;i<60;i++){g.globalAlpha=R(.04,.13);g.fillStyle="#35581f";g.beginPath();g.arc(R(N),R(N),R(1,5)*k,0,7);g.fill()}g.globalAlpha=1;
  for(const e of[0,44]){box(e,22,12.6,44,"#999587");box(22,e,44,12.6,"#999587")}for(const e of[0,44]){box(e,22,8.6,44,pa);box(22,e,44,8.6,pa)}g.globalAlpha=.34;if(asphalt)for(const e of[0,44]){box(e,22,8.36,44,"#222d36");box(22,e,44,8.36,"#222d36")}else{g.fillStyle="#222d36";g.beginPath();for(const e of[0,44]){g.rect((e-4.18)*k,0,8.36*k,N);g.rect(0,(e-4.18)*k,N,8.36*k)}g.fill()}g.globalAlpha=1;
  for(const e of[0,44])for(const s of[-1,1])for(const v of[0,1]){const L=(a,o,l,w,f)=>v?box(e+s*o,a,w,l,f):box(a,e+s*o,l,w,f);L(22,4.19,31.3,.28,"rgba(21,28,31,.46)");L(22,4.39,31.3,.16,"#ccc3ae");L(22,6.21,31.3,.14,"#888578");for(let i=6.4;i<38;i+=1.74){L(i,5.31,.05,1.91,"rgba(18,22,25,.54)");L(i+.08,5.31,.06,1.91,"rgba(255,247,222,.4)")}}
  for(let i=8;i<37;i+=4)for(const e of[0,44]){box(i+1,e,2,.16,"#e9c23c");box(e,i+1,.16,2,"#e9c23c")}for(const e of[0,44])for(const f of[0,44])for(let i=-3;i<=3;i++)for(const s of[-1,1]){box(e+i*1.1,f+s*5.4,.55,1.5,"#efefe8");box(e+s*5.4,f+i*1.1,1.5,.55,"#efefe8")}
  };block(grass,asphalt);
  const tex=q=>{const t=new THREE.CanvasTexture(q);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t},flat=(quads,mat,y)=>{const P=[],U=[],I=[];quads.forEach(([a,b,x,z,u,v],i)=>{P.push(a,0,b,x,0,b,x,0,z,a,0,z);U.push(...(u?u:[0,0,1,0,1,1,0,1]).map((n,j)=>j%2?1-n:n));const o=i*4;I.push(o,o+2,o+1,o,o+3,o+2)});const f=new THREE.BufferGeometry();f.setAttribute("position",new THREE.Float32BufferAttribute(P,3));f.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));f.setIndex(I);f.computeVertexNormals();const m=new THREE.Mesh(f,mat);m.position.y=y;m.receiveShadow=true;m.renderOrder=2;scene.add(m);return m};
  const lc=document.createElement("canvas");lc.width=lc.height=512;const field=grass=>{const q=lc.getContext("2d");if(grass)q.drawImage(grass,0,0,512,512);else{q.fillStyle="#5f7d3c";q.fillRect(0,0,512,512)}};field(grass);
  const lt=tex(lc);lt.wrapS=lt.wrapT=THREE.RepeatWrapping;
  const lawn=new THREE.MeshStandardMaterial({map:lt,roughness:1,envMapIntensity:.48}),tile=new THREE.MeshStandardMaterial({map:tex(c),roughness:.95,envMapIntensity:.48});
  surf.plan(lawn,7,512/7);surf.plan(tile,M,k);
  outland.again=(grass,asphalt)=>{block(grass,asphalt);field(grass);tile.map.needsUpdate=lt.needsUpdate=true};
  // streets: every block between two roads, except what the painted town already covers
  const xs=[-220,...RX,220],zs=[1,40,80,124,168,212,256,300],quads=[];for(let a=0;a+1<xs.length;a++)for(let b=0;b+1<zs.length;b++){const x=xs[a],X=xs[a+1],z=zs[b],Z=zs[b+1];if(x>=-88&&X<=88&&Z<=80)continue;const u0=a?0:.5-0,u1=a+2<xs.length?1:.5;quads.push([x,z,X,Z,[a?0:0,0,u1===1?1:1,0,1,1,0,1]])}
  flat(quads.filter(q=>q[0]>=-176&&q[2]<=176&&q[3]<=256),tile,-.012);
  flat([[-420,-420,420,-100],[-420,-100,-100,1],[100,-100,420,1],[-420,1,-176,420],[176,1,420,420],[-176,256,176,420]].map(q=>[...q,[q[0]/7,q[1]/7,q[2]/7,q[1]/7,q[2]/7,q[3]/7,q[0]/7,q[3]/7]]),lawn,-.02);
  const pave=(cx,cz,w,d,f)=>{const q=document.createElement("canvas");q.width=1024;q.height=Math.round(1024*d/w);const h=q.getContext("2d"),j=1024/w;h.fillStyle=f;h.fillRect(0,0,1024,q.height);for(let i=0;i<900;i++){h.fillStyle=`rgba(${Math.random()<.5?"0,0,0":"255,255,255"},${R(.015,.05)})`;h.fillRect(R(1024),R(1024),R(4,70),R(4,60))}h.strokeStyle="rgba(0,0,0,.28)";h.lineWidth=2;for(let x=0;x<w;x+=5.3){h.beginPath();h.moveTo(x*j,0);h.lineTo(x*j,q.height);h.stroke()}for(let y=0;y<d;y+=5.3){h.beginPath();h.moveTo(0,y*j);h.lineTo(1024,y*j);h.stroke()}return[h,q,j]};
  for(const v of RIVALS){const w=76,d=68,[h,q,j]=pave(v.x,v.z,w,d,"#83888a");h.fillStyle="#3b3e42";h.fillRect((w/2-6)*j,0,12*j,30*j);h.fillRect(6*j,15*j,(w-12)*j,8*j);h.strokeStyle=v.color;h.lineWidth=.5*j;h.beginPath();h.arc(w/2*j,(d/2-8)*j,6*j,0,7);h.stroke();h.lineWidth=.15*j;h.beginPath();h.arc(w/2*j,(d/2-8)*j,7*j,0,7);h.stroke();for(let i=0;i<14;i++){h.fillStyle=i%2?"#e9c23c":"#1c1d1f";h.fillRect((w/2-6+i*.86)*j,2*j,.86*j,1*j)}flat([[v.x-w/2,v.z-d/2,v.x+w/2,v.z+d/2]],new THREE.MeshStandardMaterial({map:tex(q),roughness:.9,envMapIntensity:.48}),.004)}
  PLAN.forEach((row,r)=>[...row].forEach((t,i)=>{const x=COLS[i],z=ROWS[r];if(t==="A"){const q=document.createElement("canvas");q.width=q.height=512;const h=q.getContext("2d");h.fillStyle="#5d4a30";h.fillRect(0,0,512,512);for(let a=0;a<30;a++){h.fillStyle=["#8a9a3c","#77892f","#a3a048"][(a+r+i)%3];h.fillRect(0,a*17+3,512,8);for(let b=0;b<90;b++){h.fillStyle=pick(["#9db04a","#5f7327","#c0b355"]);h.fillRect(R(512),a*17+R(1,11),3,3)}}flat([[x-15.6,z-15.2,x+15.6,z+15.2]],new THREE.MeshStandardMaterial({map:tex(q),roughness:1,envMapIntensity:.4}),.002)}
    if(t==="D"||t==="C"||t==="P"){const[h,q]=pave(x,z,31.4,31.4,t==="D"?"#8f8d86":t==="C"?"#a19a88":"#9a9484");if(t!=="D"){h.globalCompositeOperation="destination-out";h.fillStyle="#000";const n=q.width;if(t==="P"){for(let a=0;a<4;a++){h.save();h.translate(n/2,n/2);h.rotate(a*Math.PI/2);h.beginPath();h.moveTo(n*.07,n*.16);h.lineTo(n*.07,n*.6);h.lineTo(n*.6,n*.6);h.lineTo(n*.6,n*.07);h.lineTo(n*.16,n*.07);h.arc(0,0,n*.17,.42,1.15);h.fill();h.restore()}}else for(const[a,b,w,e]of[[0,0,.44,1],[.56,0,.44,1]])h.fillRect(a*n,b*n,w*n,e*n)}flat([[x-15.7,z-15.7,x+15.7,z+15.7]],new THREE.MeshStandardMaterial({map:tex(q),roughness:.95,envMapIntensity:.48,transparent:t!=="D",depthWrite:t==="D"}),.003)}}));
}
const far=new THREE.Mesh(new THREE.CircleGeometry(900,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x465839,roughness:1}));far.position.y=-.09;scene.add(far);
// Three layered ridgelines beyond the playable grid, with tree cover between them.
function valley(){
  const points=[],colors=[],indices=[];
  const vertex=(a,r,y,c)=>{points.push(Math.cos(a)*r,y,Math.sin(a)*r);colors.push(c.r,c.g,c.b)};
  const hash=i=>{const k=935.736*Math.sin(i*13.951);return k-Math.floor(k)};
  const ridge=(a,k)=>.68+.21*Math.sin(a*7+k)+.11*Math.cos(a*13+8*k)+.075*Math.sin(a*26+k)+.035*Math.cos(a*49+k*9)+.019*Math.cos(a*137+k);
  for(let k=0;k<3;k++){
    const start=points.length/3;
    for(let i=0;i<=1600;i++){
      const a=2*Math.PI*i/1600, r=[640,500,372][k];
      const y=[96,60,24][k]*ridge(a,k)+hash(i%1600)*[.8,.95,1.8][k];
      const tone=new THREE.Color([0x7f99aa,0x4c6e76,0x374e40][k]).multiplyScalar(.82+.07*Math.sin(28*a)+.11*Math.cos(14*a));
      vertex(a,r-44,-3,tone.clone().multiplyScalar(1.5));vertex(a,r,y,tone);
      if(i){const j=start+2*i;indices.push(j-2,j-1,j,j,j-1,j+1)}
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(indices);geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
  material.onBeforeCompile=s=>{
    s.vertexShader="varying vec3 ridge;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nridge=position;");
    s.fragmentShader="varying vec3 ridge;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
      vec2 p=vec2(atan(ridge.z,ridge.x)*125.,ridge.y);
      float height=0.;
      for(int j=0;j<5;j++){
        p=mat2(1.76,-1.33,1.33,1.76)*p+vec2(12.,5.);
        vec2 uv=p*.14,b=floor(uv),a=smoothstep(vec2(0.),vec2(1.),fract(uv));
        vec4 n=fract(sin(dot(b,vec2(76.4,132.1))+vec4(0.,76.4,132.1,208.5))*43758.54);
        height+=mix(mix(n.x,n.y,a.x),mix(n.z,n.w,a.x),a.y)-.5;
      }
      float haze=.11+.38*smoothstep(320.,660.,length(ridge.xz));
      outgoingLight=mix(outgoingLight*clamp(.91+.20*height,.3,1.6),vec3(.49,.55,.60),haze);
      #include <opaque_fragment>
    `);
  };
  surf.dim(material,.1);
  {const m=new THREE.Mesh(geo,material);m.position.z=96;scene.add(m)}
  // Silhouette of a fir, with individually tapered and irregular whorls.
  const paper=document.createElement("canvas");paper.width=192;paper.height=384;
  const g=paper.getContext("2d");g.fillStyle=g.strokeStyle="#fff";g.fillRect(94,9,4,375);
  for(let i=0;i<189;i++){
    const y=14+1.7*i,s=i%2?-1:1,w=(4+y*.27)*(.4+.6*hash(i));
    g.fillStyle="rgb("+[1,1,1].map(()=>Math.floor(110+140*hash(i+719))).join(",")+")";
    g.lineWidth=2;g.beginPath();g.moveTo(96,y);g.lineTo(96+s*w,y+w*.4);g.stroke();
    for(let j=0;j<18;j++){
      const t=j/18,x=96+s*w*t,b=y+w*t*.4;
      g.beginPath();g.moveTo(x,b);g.lineTo(x+s*10,b-4-hash(i*j)*13);g.lineTo(x+s*5,b+4);g.fill();
    }
  }
  const pines=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(paper),alphaTest:.41,fog:false});
  pines.onBeforeCompile=s=>s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`
    vec4 sprig=texture2D(map,vMapUv);
    diffuseColor.a=sprig.a;
    float sunlit=1.1+vMapUv.y*.7+vMapUv.x*.6;
    diffuseColor.rgb=mix(diffuseColor.rgb*sunlit*(.42+.72*sprig.g),vec3(.32,.42,.52),.17);
  `);
  const trees=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),pines,TOUCH?1100:2100);
  for(let i=0;i<trees.count;i++){
    const a=i*2.399963,r=300+hash(i)*46,h=1.5*(4.5+6.5*hash(2*i+1)+1.9*Math.sin(25*a));
    dummy.position.set(r*Math.sin(a),h*.46,96+r*Math.cos(a));dummy.rotation.set(0,a+Math.PI,0);
    dummy.scale.set(h*(.39+.21*hash(i+712)),h,1);dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);
    trees.setColorAt(i,col.set(0x394f44).multiplyScalar(.75+.56*hash(i+831)));
  }
  scene.add(trees);
}
valley();


// ---------------------------------------------------------------- props
function merged(list){ // [geometry,color]
  let n=0;const gs=list.map(([g,c])=>{g=g.index?g.toNonIndexed():g;n+=g.attributes.position.count;return[g,new THREE.Color(c)]});
  const P=new Float32Array(n*3),N=new Float32Array(n*3),CC=new Float32Array(n*3);let o=0;
  for(const[g,c]of gs){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);for(let i=0;i<g.attributes.position.count;i++){const k=.82+.3*Math.abs(Math.sin(i/3|0));CC.set([c.r*k,c.g*k,c.b*k],(o+i)*3)}o+=g.attributes.position.count}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("normal",new THREE.BufferAttribute(N,3));g.setAttribute("color",new THREE.BufferAttribute(CC,3));return g;
}
const tr=(g,x,y,z)=>g.translate(x,y,z),propGeo={
  tree:()=>{
    const wood=[[tr(new THREE.CylinderGeometry(.096,.24,4.35,8),0,2.175,0),0x534032]];
    for(let i=0;i<9;i++){
      const a=i*2.4,h=1.65+i*.25;
      const b=new THREE.CylinderGeometry(.035,.10,2.26,5).translate(0,1.13,0).rotateZ(.78).rotateY(a);
      wood.push([tr(b,0,h,0),0x4e4033]);
    }
    return merged(wood)
  },
  lamp:()=>merged([[tr(new THREE.CylinderGeometry(.07,.11,5.2,8),0,2.6,0),0x34414c],[tr(new THREE.BoxGeometry(.12,.1,1.7),0,5.2,.75),0x34414c],[tr(new THREE.BoxGeometry(.32,.12,.6),0,5.15,1.5),0xfff2cc],[tr(new THREE.CylinderGeometry(.2,.24,.4,8),0,.2,0),0x34414c]]),
  hydrant:()=>merged([[tr(new THREE.CylinderGeometry(.17,.2,.72,10),0,.36,0),0xc9301e],[tr(new THREE.SphereGeometry(.18,10,6),0,.74,0),0xe0452f],[tr(new THREE.BoxGeometry(.56,.15,.15),0,.52,0),0xe8c34a]])};
const propMesh={},vmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
for(const k in propGeo){const l=props.filter(p=>p.kind===k);propMesh[k]=new THREE.InstancedMesh(propGeo[k](),vmat,l.length);propMesh[k].castShadow=true;propMesh[k].frustumCulled=false;l.forEach((p,i)=>p.i=i);scene.add(propMesh[k])}
for(const p of props){if(p.kind==="lamp"){const road=[-37,1,40,80].reduce((a,b)=>Math.abs(b-p.z)<Math.abs(a-p.z)?b:a);p.ry=-Math.sign(p.z-road)*Math.PI/2}p.yaw=p.ry}
function setProp(p){dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,p.ry,p.rz,"YXZ");if(p.kind==="lamp")dummy.rotateY(p.yaw-p.ry);dummy.scale.setScalar(p.sc);dummy.updateMatrix();propMesh[p.kind].setMatrixAt(p.i,dummy.matrix);propMesh[p.kind].instanceMatrix.needsUpdate=true;if(p.kind==="tree")grove.stale=true}
const grove={sets:[],stale:false,old:[]}; // the detailed trees that stand in for the simple ones, see plantTrees
props.forEach(setProp);
// A forked trunk and crossed leaf clusters share the prop's exact transform.
function canopy(){
  const sheet=document.createElement("canvas");sheet.width=sheet.height=256;
  const b=sheet.getContext("2d");
  let state=623;
  const variation=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  b.lineWidth=2;b.strokeStyle="#514b29";
  for(let i=0;i<58;i++){
    const t=2.4*i,r=100*Math.sqrt(variation()),x=128+Math.cos(t)*r,y=128+Math.sin(t)*r;
    b.beginPath();b.moveTo(128,150);b.quadraticCurveTo(x,158,x,y);b.stroke();
    for(let j=0;j<35;j++){
      const a=variation()*Math.PI*2,d=24*variation();
      b.fillStyle=["#37502b","#a0ac58","#5f7338","#7c8d49","#3f5729"][Math.floor(variation()*5)];
      b.beginPath();b.ellipse(x+d*Math.cos(a),y+d*Math.sin(a),2.4+variation()*3,1.6+variation()*2,a,0,7);b.fill();
    }
  }
  const tex=new THREE.CanvasTexture(sheet);tex.colorSpace=THREE.SRGBColorSpace;
  const coords=[],uv=[],colors=[],index=[];
  for(let i=0;i<55;i++){
    const t=i*2.4,r=Math.sqrt(variation()),y=2.5+variation()*3.9;
    const span=r*(2.24-.36*Math.abs(y-4.15)),cx=span*Math.cos(t),cz=span*Math.sin(t);
    const a=variation()*Math.PI,w=.78+variation()*.52,tilt=variation()*1.6-.8;
    const tone=.55+.51*(y-2.5)/3.9+.32*variation();
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      coords.push(cx+w*u*Math.cos(a)-v*tilt*Math.sin(a),y+v*w*.89,cz+w*u*Math.sin(a)+v*tilt*Math.cos(a));
      uv.push(.5+.5*u,.5+.5*v);colors.push(tone,tone,tone);
    }
    const j=i*4;index.push(j,j+1,j+2,j,j+2,j+3);
  }
  const g=new THREE.BufferGeometry();g.setIndex(index);
  for(const [k,v,n] of [["position",coords,3],["uv",uv,2],["color",colors,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(v,n));
  const leaf=new THREE.MeshBasicMaterial({vertexColors:true,map:tex,alphaTest:.37,side:THREE.DoubleSide});
  const m=new THREE.InstancedMesh(g,leaf,propMesh.tree.count);
  m.instanceMatrix=propMesh.tree.instanceMatrix;m.frustumCulled=false;m.castShadow=!TOUCH;
  for(let i=0;i<m.count;i++)m.setColorAt(i,col.set([0xcee67b,0x9bb695,0xeebc56,0xc7c79b][i%4]));
  scene.add(m);grove.old=[propMesh.tree,m];
}
canopy();

const springs=[];
function hitProp(p,dx,dz,f=6,mine=true){if(p.down)return;p.down=.01;const a=Math.atan2(dx,dz);p.ry=a;p.vx=Math.sin(a)*f*.5;p.vz=Math.cos(a)*f*.5;p.vy=f*.35;if(p.kind==="tree")leaves(p.x,3,p.z);if(p.kind==="lamp"){sparks(p.x,.4,p.z,TOUCH?8:18,0x9fd8ff);sound("clang",p.x,p.z)}if(p.kind==="hydrant")springs.push({x:p.x,z:p.z,t:14});if(mine)cash(p.kind==="tree"?300:900,p.x,1,p.z);sound("crack",p.x,p.z)}

// ---------------------------------------------------------------- particles
const PN=TOUCH?900:2600,pp=new Float32Array(PN*3),pc=new Float32Array(PN*4),ps=new Float32Array(PN*2),parts=Array.from({length:PN},()=>({t:9,d:0}));let pi=0;
const pg=new THREE.BufferGeometry();pg.setAttribute("position",new THREE.BufferAttribute(pp,3));pg.setAttribute("aC",new THREE.BufferAttribute(pc,4));pg.setAttribute("aS",new THREE.BufferAttribute(ps,2));
// GAME-023C: the particle picture (lit smoke, stretched sparks, glowing fire) lives in look.js. px holds each particle's velocity and age.
const pm=gfx.particles(),px=gfx.particleData(pg,PN);
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
// kind g: 0 smoke, 1 glow, -1 solid drop
function puff(x,y,z,vx,vy,vz,size,grow,life,c,a,g=0,grav=0,o){const p=parts[pi],i=pi;pi=(pi+1)%PN;col.set(c);Object.assign(p,{x,y,z,vx,vy,vz,size,grow,d:life,t:0,r:col.r,g:col.g,b:col.b,a,k:g,grav,i,stain:o});}
function dust(x,y,z,n,s=1,c=0xb9a88f){noticeDust(x,z,n);for(let i=0;i<n;i++)puff(x+R(-s,s),y+R(0,s),z+R(-s,s),R(-2,2)*s,R(.5,2.4)*s,R(-2,2)*s,R(.8,1.8)*s,2.4*s,R(.7,1.5),c,R(.12,.28))}
function sparks(x,y,z,n,c=0xffc266,f=7){for(let i=0;i<n;i++)puff(x,y,z,R(-f,f),R(0,f),R(-f,f),R(.05,.12),0,R(.25,.7),c,1,1,14)}
function leaves(x,y,z){for(let i=0;i<22;i++)puff(x+R(-1,1),y+R(-1,1),z+R(-1,1),R(-3,3),R(0,4),R(-3,3),R(.12,.24),0,R(1,2),pick([0x5e8f3a,0x446f2d,0x7fa648]),1,-1,5)}
function gore(x,y,z,dx,dz,n=26){if(!opt.blood){dust(x,y,z,5,.5);return}
  // fine drops in a fast cone along the shot, a little back-spray, and a mist that is gone at once
  for(let i=0;i<n;i++){const k=i%4?R(2,8.5):-R(.5,2),w=Math.abs(k)*.3+.4;puff(x,y,z,dx*k+R(-w,w),R(-.4,2.6)+Math.abs(k)*.12,dz*k+R(-w,w),R(.016,.055),0,1.6,pick([0x8a0508,0x6a0205,0xa80a0c]),1,-1,13,i%3?0:"blood")}
  for(let i=0;i<3;i++)puff(x,y,z,dx*R(1,3)+R(-.6,.6),R(0,.9),dz*R(1,3)+R(-.6,.6),.18,1.5,.26,0x7a0406,.42)}
function oil(x,y,z,n=16){for(let i=0;i<n;i++)puff(x,y,z,R(-3,3),R(0,4),R(-3,3),R(.05,.15),0,1.6,0x0b0a08,1,-1,13,i%3?0:"oil");sparks(x,y,z,n)}
// ground stains
const blot=document.createElement("canvas");blot.width=blot.height=128;{const g=blot.getContext("2d");g.fillStyle="#fff";g.beginPath();for(let i=0;i<40;i++){const a=i/40*6.283,r=34+11*Math.sin(i*2.3)+8*Math.sin(i*5.1);g.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}g.fill();for(let i=0;i<24;i++){const a=R(6.28),r=R(42,60);g.beginPath();g.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,R(1,4.5),0,7);g.fill()}}
const DN=TOUCH?500:2400,dec=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(blot),transparent:true,depthWrite:false,roughness:.75,envMapIntensity:.12,polygonOffset:true,polygonOffsetFactor:-4}),DN);dec.setColorAt(0,col);dec.frustumCulled=false;dec.count=0;dec.renderOrder=1;scene.add(dec);let di=0;
function stain(x,z,s,c,sx=1){dummy.position.set(x,.02+(di%40)*.0008,z);dummy.rotation.set(0,sx===1?R(6.28):dozer.ry,0);dummy.scale.set(s*sx,1,s);dummy.updateMatrix();const i=di++%DN;dec.setMatrixAt(i,dummy.matrix);dec.setColorAt(i,col.set(c));dec.count=Math.min(DN,di);dec.instanceMatrix.addUpdateRange(i*16,16);dec.instanceColor.addUpdateRange(i*3,3);dec.instanceMatrix.needsUpdate=dec.instanceColor.needsUpdate=true}
const tc=document.createElement("canvas");tc.width=tc.height=64;{const g=tc.getContext("2d");g.fillStyle="#fff";for(let i=0;i<4;i++)g.fillRect(4,3+i*16,56,9)}
const TN=600,treads=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(tc),transparent:true,opacity:.6,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3}),TN);treads.setColorAt(0,col);treads.frustumCulled=false;treads.count=0;scene.add(treads);let tn=0;
function tread(x,z,c,ry=dozer.ry){dummy.position.set(x,.018,z);dummy.rotation.set(0,ry,0);dummy.scale.set(.78,1,.64);dummy.updateMatrix();const i=tn++%TN;treads.setMatrixAt(i,dummy.matrix);treads.setColorAt(i,col.set(c));treads.count=Math.min(TN,tn);treads.instanceMatrix.needsUpdate=treads.instanceColor.needsUpdate=true}
function stepParts(dt){
  for(let i=0;i<PN;i++){const p=parts[i];if(p.t>=p.d){if(ps[i*2]){ps[i*2]=0}continue}
    p.t+=dt;p.vy-=p.grav*dt;const dr=p.k===0?Math.exp(-dt*1.9):1;p.vx*=dr;p.vz*=dr;if(p.k===0)p.vy*=dr;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.y<.03&&p.grav){if(p.stain==="blood")stain(p.x,p.z,R(.12,.62),0x6a0205);else if(p.stain==="oil")stain(p.x,p.z,R(.3,.9),0x090807);p.t=p.d}
    const f=1-p.t/p.d;pp[i*3]=p.x;pp[i*3+1]=p.y;pp[i*3+2]=p.z;px[i*4]=p.vx;px[i*4+1]=p.vy;px[i*4+2]=p.vz;px[i*4+3]=p.t/p.d;pc[i*4]=p.r;pc[i*4+1]=p.g;pc[i*4+2]=p.b;pc[i*4+3]=p.a*(p.k<0?1:f);ps[i*2]=p.t>=p.d?0:p.size+p.grow*p.t;ps[i*2+1]=p.k}
  pm.uniforms.h.value=renderer.domElement.height*.9;for(const k in pg.attributes)pg.attributes[k].needsUpdate=true;
}

// ---------------------------------------------------------------- debris
const rubble=createRubble({THREE,scene,mesh:(n,g)=>chunkMesh(n,matBits,g),paint,touch:TOUCH,puff,dust,C,bounds:[X0-4,X1+4,Z0-4,Z1+4]});
const spawnBit=(c,x,y,z,sx,sy,sz,vx,vy,vz)=>rubble.piece(c,x,y,z,sx,sy,Math.max(sz,.2),vx,vy,vz);
let staticDirty=false;const falls=[];
// A door or window that loses its wall goes with it, in one piece, while you are near enough to see.
const fittings={};
const doors=createDoors({THREE,scene,C,S,marks,place:i=>{place(i);staticDirty=true},hide:i=>{statics.setMatrixAt(i,ZERO);staticDirty=true},fittings,touch:TOUCH,sound:(k,x,z)=>k==='hinge'?(run&&opt.sound&&mix?.hinge(x,z)):sound(k==="slide"?"slide":"creak",x,z),LANDMARKS});
function flingPart(c,vx,vy,vz){const q=c.fling,f=fittings[q.kind];if(!f||Math.hypot(c.x-cam.position.x,c.z-cam.position.z)>(TOUCH?22:55)||q.kind==="window"&&Math.random()>.5)return;const m=new THREE.Mesh(f.g,f.loose);m.scale.set(q.w,q.h,q.t);m.castShadow=!TOUCH;m.position.set(q.x+Math.sin(q.a)*.3,q.y,q.z+Math.cos(q.a)*.3);m.rotation.y=q.a;scene.add(m);const s=Math.min(1,9/(Math.hypot(vx,vz)||1));gibs.push({g:m,hard:true,v:V(vx*s+Math.sin(q.a)*R(1,3),Math.min(7,Math.abs(vy)*.6+R(1.5,4)),vz*s+Math.cos(q.a)*R(1,3)),ax:V(R(-1,1),R(-.3,.3),R(-1,1)).normalize(),w:R(2,7),t:13,low:.1});trimGibs()}
function breakChunk(i,vx=0,vy=0,vz=0,mine=true){
  const c=C[i];if(!c.alive)return;c.alive=false;statics.setMatrixAt(i,ZERO);staticDirty=true;
  if(c.mark?.mesh){const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);if(!c.mark.whole&&d<(TOUCH?30:90)&&c.len<2400){const k=Math.min(1,10/(Math.hypot(vx,vz)||1));for(const[g,own,low]of pieceMesh(c,d<(TOUCH?14:42)?TOUCH?2:4:1)){scene.add(g);gibs.push({g,own,hard:true,v:V(vx*k*.6+(g.position.x-c.x)*1.6+R(-1,1),Math.abs(vy)*.4+R(0,2.5),vz*k*.6+(g.position.z-c.z)*1.6+R(-1,1)),ax:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),w:R(.5,3),low})}trimGibs()}showPiece(c,false);if(c.mark.whole)dust(c.x,1,c.z,TOUCH?4:12,2.2,0x57504a)}
  const s=S[c.s];s.gone+=c.val;if(!s.dirty)s.dirty=.06;
  if(c.kind===4){for(let k=0;k<(TOUCH?4:10);k++)puff(c.x+R(-c.hx,c.hx),c.y+R(-c.hy,c.hy),c.z+R(-c.hz,c.hz),vx*.5+R(-2,2),vy+R(0,2),vz*.5+R(-2,2),R(.05,.14),0,R(.6,1.2),0xd4f1ff,.9,-1,12);sound("glass",c.x,c.z)}
  else{rubble.shatter(c,vx,vy,vz,Math.hypot(c.x-cam.position.x,c.z-cam.position.z)>(TOUCH?35:85));
    if(Math.random()<.4)dust(c.x,c.y,c.z,1,.9,c.kind===1?0xa07a68:0xbcb2a2);if(c.kind===7)sparks(c.x,c.y,c.z,8,0x6fdcff)}
  if(c.fling)flingPart(c,vx,vy,vz);sound("crash",c.x,c.z);if(mine)cash(c.val);
  if(c.boom)setTimeout(()=>run&&explode(c.x,c.y,c.z,c.boom),R(40,160));
  if(!s.down&&s.gone>s.value*.55){s.down=true;if(!s.quiet){if(mine){const b=Math.round(s.value*.6/100)*100;cash(b);label(s.name+" down  +"+money(b),c.x,Math.max(3,c.y),c.z,"pop");stats.down++;heat(s.type==="house"?5:9)}
    dust(s.x,1,s.z,TOUCH?9:18,3.4);shake=Math.max(shake,.5)}if(s.water)for(let k=0;k<160;k++)puff(s.x+R(-3,3),R(3,13),s.z+R(-3,3),R(-7,7),R(-2,3),R(-7,7),R(.3,.8),.4,2,0xbfe4f5,.6,0,9)}
}
function settle(s){ // drop anything no longer connected to the ground
  s.dirty=0;const ok=new Set(),q=[];let base=0,left=0;
  for(const i of s.ids){const c=C[i];if(c.ground)base++;if(c.alive&&c.ground&&c.y+c.hy>.45){left++}if(c.alive&&c.ground){ok.add(i);q.push(i)}}
  while(q.length)for(const j of C[q.pop()].nb)if(C[j].alive&&!ok.has(j)){ok.add(j);q.push(j)}
  // a building that has lost most of its standing walls gives way completely
  const wallsAll=s.ids.filter(i=>C[i].ground&&C[i].y+C[i].hy>.45),weak=!s.quiet&&wallsAll.length>3&&left<wallsAll.length*.8;
  let n=0;for(const i of s.ids){const c=C[i];if(!c.alive||c.y+c.hy<=.45)continue;if(!ok.has(i)||weak){falls.push({i,t:.02+c.y*.035+R(.12)});n++}}
  if(n>30){sound("collapse",s.x,s.z);shake=Math.max(shake,.7);dust(s.x,2,s.z,TOUCH?6:11,3);rubble.cloud(s.x,s.z,clamp(Math.sqrt(s.ids.length)*.9,8,26))}
}
function stepBits(dt){
  for(let k=falls.length;k--;){const f=falls[k];if((f.t-=dt)<=0){falls.splice(k,1);breakChunk(f.i,R(-.8,.8),-1,R(-.8,.8),!duringEnemy)}}
  for(const s of S)if(s.dirty&&(s.dirty-=dt)<=0)settle(s);
  if(staticDirty){statics.instanceMatrix.needsUpdate=true;staticDirty=false}
  const p=driving?seat:dozer,v=p.v||0;if(p===dozer&&Math.abs(v)>.4){const s=Math.sin(p.ry),c=Math.cos(p.ry);for(const q of[-1.2,0,1.2])rubble.crush(p.x+c*q+s*2,p.z-s*q+c*2,s,c,dt)}
  rubble.step(dt,Math.abs(v)>.6&&(p.y||0)<1.5?{x:p.x,z:p.z,y:p.y||0,s:Math.sin(p.ry),c:Math.cos(p.ry),v,l:p.id==="ifv"?4:3.7,w:p===dozer?2.3:1.9}:null);
}
let duringEnemy=false;
// A big blast blows out the whole screen for an instant: brighter when close, or when you are looking at it. Never more than two a second, and only a faint tint with reduced motion.
const whiteEl=document.createElement("div");whiteEl.id="whiteout";whiteEl.setAttribute("aria-hidden","true");document.body.append(whiteEl);let whiteV=0,whiteAt=-9;
function whiteout(x,y,z,r){if(TT-whiteAt<.5)return;const d=Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z);wt.set(x-cam.position.x,y-cam.position.y,z-cam.position.z).normalize();const facing=wt.dot(cam.getWorldDirection(wd)),k=clamp(r/6.6,0,1.25)*clamp(1.25-d/58,0,1)*(facing>.3?1:.45);if(k<.08)return;whiteAt=TT;whiteV=Math.min(.94,k)*(STILL?.18:1)}
function explode(x,y,z,r,by="me",soft=false){ // soft: the dozer shrugs off cars it rams
  const mine=by==="me";sound("boom",x,z);shake=Math.max(shake,clamp(r/9-Math.hypot(x-cam.position.x,z-cam.position.z)/48,0,.9));flash.position.set(x,y+1.5,z);flash.intensity=900;
  const n=TOUCH?.4:1;for(let i=0;i<34*n;i++){const v=V(R(-1,1),R(-.2,1),R(-1,1)).normalize().multiplyScalar(R(2,r*1.5));puff(x,y,z,v.x,v.y,v.z,r*.22,r*.35,R(.25,.6),pick(HOT),.9,1)}
  for(let i=0;i<22*n;i++){const v=V(R(-1,1),R(-.1,1),R(-1,1)).normalize().multiplyScalar(R(1,r*1.2));puff(x,y,z,v.x,v.y,v.z,r*.2,r*.42,R(.3,.75),pick(FIRE),.9,0)}
  for(let i=0;i<(r>3.2?9:26)*n;i++)puff(x+R(-r,r)*.45,y+R(0,r)*.3,z+R(-r,r)*.45,R(-r,r)*.7,R(1,r*.8),R(-r,r)*.7,r*.2,r*.34,R(1.2,2.8),pick([0x3a3633,0x544e49,0x6b635b]),.4);sparks(x,y,z,40*n,0xffb04a,r*1.7);stain(x,z,r*1.1,0x14110f);
  duringEnemy=!mine;near(x,z,r,(c,i)=>{const dx=c.x-x,dy=c.y-y,dz=c.z-z,d=Math.hypot(Math.max(0,Math.abs(dx)-c.hx),Math.max(0,Math.abs(dy)-c.hy),Math.max(0,Math.abs(dz)-c.hz));if(d<r*.72){const k=(1-d/r)*r*1.5/(Math.hypot(dx,dy,dz)||1);breakChunk(i,dx*k,Math.abs(dy)*k*.7+3,dz*k,mine)}});duringEnemy=false;
  for(const p of props)if(Math.hypot(p.x-x,p.z-z)<r)hitProp(p,p.x-x,p.z-z,9);
  for(const c of cars){const d=Math.hypot(c.x-x,c.z-z);if(d<r&&d>.01)hitCar(c,(c.x-x)/d,(c.z-z)/d,12*(1-d/r)+4,true,by)}
  visitorHazard(x,z,r);
  for(const p of folk){const d=Math.hypot(p.x-x,p.z-z);if(d<r*1.1)bonk(p,(p.x-x)/(d||1),(p.z-z)/(d||1),9)}
  for(const f of foes)if(f.on){const d=Math.max(0,Math.hypot(f.x-x,f.y+1-y,f.z-z)-(f.type==="tank"?1.8:0));if(d<r*1.05&&mine)BLOW.push=8,BLOW.cut=1,hurtFoe(f,150*(geared?driving?1+(gear.state.level-1)*.021:guns[8].boost:1)*(1-d/(r*1.25)),(f.x-x)/(d||1),(f.z-z)/(d||1),null,true)}
  if(mode==="camp")camp.blast(x,z,r);dolls.blast(x,y,z,r,r*2.4);for(const g of gibs){const p=g.g.position,d=Math.hypot(p.x-x,p.y-y,p.z-z);if(d<r&&d>.01){const k=(1-d/r)*r*1.8/d;g.v.set(g.v.x+(p.x-x)*k,g.v.y+4,g.v.z+(p.z-z)*k);g.w=9;p.y=Math.max(p.y,.16)}}arms.blast(x,y,z,r);if(r>3.2)whiteout(x,y,z,r);
  const me=who(),d=Math.hypot(me.x-x,me.z-z,(me.y||0)+1-y);if(d<r*.8&&!(soft&&driving))hurtMe((mine?22:34)*(1-d/r),x,z,true);
}
// ray against chunks; returns {t,i}
const ro=V(),rd=V();
function rayChunks(o,d,max){
  let best=max,hit=-1;stampN++;const steps=Math.ceil(max/1.2);
  for(let s=0;s<=steps;s++){const t=s*1.2;if(t>best+2)break;const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(y<-1||y>24&&d.y>=0)break;if(y>24)continue;
    for(const i of grid[gk(z)*NC+gi(x)]){if(seen[i]===stampN)continue;seen[i]=stampN;const c=C[i];if(!c.alive||c.open)continue;
      let a=0,b=best;for(const[p,v,m,h]of[[o.x,d.x,c.x,c.hx],[o.y,d.y,c.y,c.hy],[o.z,d.z,c.z,c.hz]]){if(Math.abs(v)<1e-6){if(Math.abs(p-m)>h){b=-1;break}continue}let u=(m-h-p)/v,w=(m+h-p)/v;if(u>w)[u,w]=[w,u];a=Math.max(a,u);b=Math.min(b,w)}
      if(a<=b&&a<best&&!(c.mark&&c.mark.room&&doors.pass(c,o.x+d.x*(a+.05),o.z+d.z*(a+.05)))){best=a;hit=i}}}
  return{t:best,i:hit};
}
function raySphere(o,d,x,y,z,r){const a=x-o.x,b=y-o.y,c=z-o.z,t=a*d.x+b*d.y+c*d.z;if(t<0)return 1e9;const q=a*a+b*b+c*c-t*t;return q>r*r?1e9:t-Math.sqrt(r*r-q)}

// ---------------------------------------------------------------- townspeople (never bleed, always get up)
// Ambient residents are presentation only. Keep them out of the legacy interaction list.
const visitors=[],smallCrowd=TOUCH||gfx.tier==="low";
const CALM=/[?&]calm\b/.test(location.search),folk=[],folkMesh={},roles=["activist","neighbor","organizer","planner","chair","councilor"];
const lines={hit:["MY LAWYER WILL HEAR ABOUT THIS!","That was my good jacket!","I'm fine! I'm FINE!","One star!","I have it all on video!","Rude!","Is that thing insured?!","My sandwich!"],run:["Dozer!!","RUN!","Not again!","He's got the keys!","Permit! Where's your permit?!"]};
function makeFolk(){
  let k=0;for(const role of roles){const n=role==="activist"||role==="neighbor"?9:6;for(let i=0;i<n;i++){
    const pro=role==="activist"||role==="neighbor"||role==="organizer"&&i<3;let x,z;
    if(pro){x=-14+(k%7)*4.4+R(-.5,.5);z=-32.4+(k/7|0)*1.7;k++;if(Math.abs(x)<3)x+=5}else{const v=Math.random()<.4;x=v?pick([-44,0,44])+pick([-5.6,5.6]):R(-85,85);z=v?R(-25,80):pick([-37,1,40])+pick([-5.6,5.6])}
    folk.push({role,i,x,z,y:0,home:[x,z],home0:[x,z],pro,ry:pro?Math.PI:R(6.28),st:"idle",t:R(4),vx:0,vy:0,vz:0,rx:0,rz:0,w:0,ph:R(6),sc:R(.95,1.08)})}}
}
if(CALM)makeFolk();
else {
  // Alternating sidewalk pockets leave the road, crossings and mission entrances clear.
  const bays=[11,16,22,27,32,49,55,61,67,73,-29,-17];
  const crew=[[-13.1,-49.1],[12,-48],[-16.4,-48.1],[-10,-49.9],[-24,-48],[-19.7,-49.3]];
  const plaza=[[9,6.5],[15,-4.5],[19,6.5],[24,6.5],[29,-4.5],[34,6.5]];
  let lane=0;
  for(const [j,role] of roles.entries()){
    const sign=j<2,n=smallCrowd?4:sign?9:6;
    for(let i=0;i<n;i++){
      const atSite=j>=3&&i<2,slot=atSite?0:(lane++*7)%(smallCrowd?18:36),side=slot%2?1:-1;
      const [x,z]=atSite?crew[(j-3)*2+i]:plaza[slot]||[(slot>=24?(side*44):0)+side*5.55,bays[(slot>>1)%bays.length]];
      const phase=(j*11+i*17)*.73;
      visitors.push({role,i,x,z,home:[x,z],st:"idle",pro:sign,ph:phase,sc:.96+.07*Math.sin(phase),
        y:0,ry:atSite?.45:side*-1.55,sp:0,it:fracSeed(phase),gait:fracSeed(phase*3),beat:1+.1*Math.cos(phase),
        clip:sign?"protest":"move",mix:1,ct:0,walk:!atSite&&slot>=6&&!sign,site:atSite,age:0});
    }
  }
}
function fracSeed(x){return x-Math.floor(x)}
const residents=CALM?folk:visitors;
// Everyone has a skeleton (cast/town-*.glb). Walk and Run are motion capture; each step is tied to the
// distance covered, so planted feet stay planted. Poses are blended here and sent to the instanced meshes.
const crowd={},CLIP={idle:"Idle",protest:"Protest",air:"Air",flat:"Flat",up:"GetUp"};
function makeCrowd(role,g){
  let mesh;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isSkinnedMesh&&!mesh)mesh=o});const sk=mesh.skeleton,nb=sk.bones.length,mix=new THREE.AnimationMixer(g.scene),clips={},m=new THREE.Matrix4(),ex=Object.fromEntries(g.parser.json.animations.map(a=>[a.name,a.extras]));
  for(const c of g.animations){const n=Math.max(2,Math.round(c.duration*30)+1),d=new Float32Array(n*nb*12),act=mix.clipAction(c);act.play();
    for(let f=0;f<n;f++){mix.setTime(Math.min(c.duration*.99999,c.duration*f/(n-1)));g.scene.updateMatrixWorld(true);for(let b=0;b<nb;b++){const e=m.multiplyMatrices(sk.bones[b].matrixWorld,sk.boneInverses[b]).elements,o=(f*nb+b)*12;for(let r=0;r<3;r++)for(let k=0;k<4;k++)d[o+r*4+k]=e[k*4+r]}}
    act.stop();clips[c.name]={d,n,dur:c.duration,stride:ex[c.name]?.stride||0,lead:ex[c.name]?.lead||0}}
  const people=residents.filter(p=>p.role===role),geo=new THREE.BufferGeometry();geo.setIndex(mesh.geometry.index);for(const k of["position","normal","uv"])if(mesh.geometry.attributes[k])geo.setAttribute(k,mesh.geometry.attributes[k]);geo.setAttribute("bi",mesh.geometry.attributes.skinIndex);geo.setAttribute("bw",mesh.geometry.attributes.skinWeight);geo.setAttribute("who",new THREE.InstancedBufferAttribute(Float32Array.from(people,(_,i)=>i),1)); // whose pose row to read
  const data=new Float32Array(nb*12*people.length),tex=new THREE.DataTexture(data,nb*3,people.length,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
  const pose=mat=>{const was=mat.onBeforeCompile,key=mat.customProgramCacheKey?.()||"";mat.onBeforeCompile=(q,rr)=>{was?.call(mat,q,rr);q.uniforms.bones={value:tex};q.vertexShader=`attribute vec4 bi;attribute vec4 bw;attribute float who;uniform highp sampler2D bones;
mat4 boneOf(float b){int x=int(b+.5)*3,y=int(who+.5);vec4 a=texelFetch(bones,ivec2(x,y),0),c=texelFetch(bones,ivec2(x+1,y),0),d=texelFetch(bones,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 posed(){return boneOf(bi.x)*bw.x+boneOf(bi.y)*bw.y+boneOf(bi.z)*bw.z+boneOf(bi.w)*bw.w;}
`+q.vertexShader.replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=mat3(posed())*objectNormal;").replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed=(posed()*vec4(transformed,1.)).xyz;")};mat.customProgramCacheKey=()=>"posed"+key;return mat};
  let mat=mesh.material;const letter=m=>role==="activist"?placard(m,"1.046",0):role==="neighbor"?placard(m,"1.15",9):m.clone();mat=letter(mat);
  const im=new THREE.InstancedMesh(geo,pose(mat),people.length);im.customDepthMaterial=pose(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));im.castShadow=!smallCrowd;im.frustumCulled=false;folkMesh[role]=im;scene.add(im);
  const z=sk.boneInverses[0].elements,h=V(-z[12],-z[13],-z[14]);crowd[role]={clips,data,tex,nb,dress:m=>pose(letter(m)),depth:im.customDepthMaterial};
  for(const p of people){p.off=p.i*nb*12;p.pose=data.subarray(p.off,p.off+nb*12);p.from=new Float32Array(nb*12);p.hip=h;p.hh=h.y*p.sc}
}
function blendClip(c,t,w,out,first){ // add one frame of a clip, in-between frames included
  const n=c.n-1,f=clamp(t,0,1)*n,i=Math.min(n-1,f|0),u=f-i,L=out.length,a=i*L,b=a+L,wa=w*(1-u),wb=w*u,d=c.d;
  if(first)for(let k=0;k<L;k++)out[k]=d[a+k]*wa+d[b+k]*wb;else for(let k=0;k<L;k++)out[k]+=d[a+k]*wa+d[b+k]*wb;
}
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),frac=x=>x-Math.floor(x);
function change(p,clip,over=.25){if(p.clip===clip)return;if(p.pose)p.from.set(p.pose);p.clip=clip;p.ct=0;p.mix=p.pose?0:1;p.over=over}
function posePerson(p,dt){
  const c=crowd[p.role];if(!c)return;const o=p.pose,C1=c.clips;p.ct+=dt;
  if(p.clip==="move"){ // idle, walk and run melt into each other with real speed
    const run=p.runK=(p.runK||0)+clamp((p.sp>2.6?1:p.sp<2.1?0:p.runK||0)-(p.runK||0),-dt*3.5,dt*3.5),r=sm(run),w=sm(p.sp/.85)*(1-r),amp=Math.max(.45,w+r),stride=(C1.Walk.stride*(1-r)+C1.Run.stride*r)*p.sc*amp;
    p.gait=frac(p.gait+p.sp*dt/stride);p.it=frac(p.it+dt/C1.Idle.dur);const id=1-w-r;
    blendClip(C1.Idle,p.it,Math.max(0,id),o,true);if(w>.001)blendClip(C1.Walk,frac(p.gait+C1.Walk.lead),w,o);if(r>.001)blendClip(C1.Run,frac(p.gait+C1.Run.lead),r,o)}
  else{const q=C1[CLIP[p.clip]];blendClip(q,p.clip==="up"?Math.min(1,p.ct/q.dur):frac(p.ct/q.dur*(p.beat||1)+(p.clip==="protest"?p.ph:0)),1,o,true)}
  if(p.mix<1){p.mix=Math.min(1,p.mix+dt/p.over);const k=sm(p.mix),f=p.from;for(let i=0;i<o.length;i++)o[i]=f[i]+(o[i]-f[i])*k}
}
function local(p,x,z){const s=Math.sin(p.ry),c=Math.cos(p.ry);p.x+=(c*x+s*z)*p.sc;p.z+=(c*z-s*x)*p.sc}
function calm(p){[p.x,p.z]=p.home;p.st="idle";p.y=p.rx=p.rz=p.sp=p.lean=0;p.t=R(4);p.wait=R(.5,6);p.gait=R(1);p.it=R(1);p.runK=0;p.beat=R(.85,1.15);p.pace=R(1.12,1.5);p.ry=p.pro?R(-.25,.25):R(6.28);p.clip="";change(p,p.pro?"protest":"move");p.mix=1}
folk.forEach(calm);
function bonk(p,dx,dz,f){if(p.st==="air")return;const low=p.st==="down";if(!low&&p.hip)local(p,p.hip.x,p.hip.z);p.y=low?.35:p.hh||.92;p.st="air";p.vx=dx*f+R(-1,1);p.vz=dz*f+R(-1,1);p.vy=R(5,8);p.w=R(5,9)*pick([-1,1]);p.wr=R(-4,4);p.t=0;p.sp=0;change(p,"air",.12);label(pick(["BONK!","BOING!","WHOOPS!","OOF!"]),p.x,2.4,p.z,"pop");heat(4);stats.bonk++;sound("bonk",p.x,p.z);for(let i=0;i<8;i++)puff(p.x,1.4,p.z,R(-3,3),R(1,4),R(-3,3),.22,0,.7,0xffe14d,1,1,6)}
// Visual only. Scrub the authored GetUp pose backwards into a fall, then recover
// in place. No displacement, collision response, points, or changes to saves.
// A short visual brace for nearby scenery dust. Never move the visitor's world position.
const startles=new WeakMap();
function noticeDust(x,z,n){
  if(STILL||n<2||!run)return;
  for(const p of visitors){
    if(!p.drawn||p.reaction||Math.abs(x-p.x)>5||Math.abs(z-p.z)>5)continue;
    const old=startles.get(p);
    if(old&&TT-old.at<1.35)continue;
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<5)startles.set(p,{at:TT,sign:x<p.x?1:-1});
  }
}
function drawVisitor(p){
  const old=startles.get(p),age=old?TT-old.at:2;
  const t=STILL?0:p.reaction?Math.sin(Math.PI*Math.min(1,p.reaction/.36)):
    age>=0&&age<.86?sm(Math.min(1,age/.14))*(1-sm(clamp((age-.14)/.72,0,1))):0;
  const side=old?.sign||1;
  dummy.position.set(p.x,0,p.z);
  dummy.rotation.set(.17*t,p.ry+.31*t*side,.065*t*side,"YXZ");
  dummy.scale.set(p.sc,p.sc*(1-.085*t),p.sc);
  dummy.updateMatrix();
  const m=folkMesh[p.role];m.setMatrixAt(p.i,dummy.matrix);
  m.instanceMatrix.needsUpdate=true;
  crowd[p.role].tex.needsUpdate=true;
}

function visitorHazard(x,z,r){
  for(const p of visitors)if(p.drawn&&!p.reaction&&!p.rest&&(p.x-x)**2+(p.z-z)**2<r*r){
    p.st="down";p.sp=0;p.reaction=.001;p.age=0;change(p,"up",.14);
  }
}
function endReaction(p){
  p.st="idle";p.reaction=0;p.rest=1.5;change(p,p.pro?"protest":"move",.24);
}
// Decorative site staff never enter the gameplay actor pools.
const siteStaff=[{key:"morgan",name:"Morgan",x:15,t:0,line:"I’ll meet the crew at the hall."},
 {key:"leena",name:"Leena",x:20,t:2,line:"One last review and we can sign off."}];
const investigators=fieldTeam(26,-41.94);
function walkInvestigators(dt,me){
 for(const a of investigators){
  const near=(mode==="camp"||mode==="free")&&Math.hypot(me.x-a.x,me.z-a.z)<19;
  if(run&&near&&!a.requested){
   a.requested=true;
   const request=lite=>L.load("cast/"+a.key+(lite?"-lod1":"")+".glb",g=>{
    const clips=["Idle","Walk"].map(n=>g.animations.find(c=>c.name===n));if(!clips.every(Boolean))return;
    a.root=g.scene;a.root.name=a.name;a.root.visible=false;
    a.mix=new THREE.AnimationMixer(a.root);
    [a.idle,a.walk]=clips.map(c=>a.mix.clipAction(c).play());
    scene.add(a.root);fitCostume(THREE,L,a.root,a.key);
   },undefined,()=>{if(!lite)request(true)});
   request(TOUCH||innerWidth<650||gfx.tier==="low");
  }
  if(!a.root)continue;
  a.root.visible=near;if(!near||!run)continue;
  const {x,angle,w}=fieldPose(a,dt);
  a.root.position.set(x,.04,a.z);a.root.rotation.y=pi+angle;
  a.idle.weight=1-w;a.walk.weight=w;a.mix.update(dt);
 }
}
function staffWalk(dt){
 walkInvestigators(dt,who());
 const me=who();
 for(const a of siteStaff){
  const near=(mode==="camp"||mode==="free")&&Math.hypot(a.x-me.x,me.z+41.9)<26;
  if(run&&near&&!a.requested){
   a.requested=true;
   L.load("cast/"+a.key+".glb",g=>{
    const clip=g.animations.find(c=>c.name==="Walking");if(!clip)return;
    a.root=g.scene;a.root.name=a.name;a.root.visible=false;
    a.mix=new THREE.AnimationMixer(a.root);a.mix.clipAction(clip).play();scene.add(a.root);
   },undefined,()=>{});
  }
  if(!a.root)continue;
  a.root.visible=near;if(!run||!near)continue;
  a.mix.update(dt);const t=a.t+=dt*1.28/Math.hypot(1.65*Math.cos(a.t),.48*Math.sin(a.t));
  a.root.position.set(a.x+1.65*Math.sin(t),.04,-41.9+.48*Math.cos(t));a.root.rotation.y=Math.atan2(1.65*Math.cos(t),-.48*Math.sin(t));
  if(!a.spoke&&Math.hypot(me.x-a.root.position.x,me.z-a.root.position.z)<3&&!driving&&!document.querySelector("dialog[open]")){
   a.spoke=true;say(a.name+" · "+a.line);
  }
 }
}
function stepVisitors(dt,T){
  const me=who();
  if(driving&&Math.abs(me.v)>1.6)visitorHazard(me.x,me.z,2);
  for(const p of visitors){
    if(!p.pose)continue;
    p.age+=dt;
    const dist=(p.x-me.x)**2+(p.z-me.z)**2;
    if(!p.reaction&&p.drawn&&p.age<(dist>1600?.15:smallCrowd?.05:.033))continue;
    const elapsed=Math.min(.18,p.age);p.age=0;p.drawn=true;
    if(p.rest)p.rest=Math.max(0,p.rest-elapsed);
    if(p.reaction){
      const t=p.reaction+=elapsed,d=crowd[p.role].clips.GetUp.dur;
      p.ct=(t<.55?d*(1-sm(t/.55)):Math.max(0,t-.85))-elapsed;
      if(t>=.85+d)endReaction(p);
      posePerson(p,elapsed);drawVisitor(p);
      continue;
    }
    const u=T*.86+p.ph,[x,z]=p.home;
    let heading=p.site?.55:(x>8&&x<35?(z>0?3.55:-.65):-Math.sign(x)*1.55);
    if(p.walk){
      const dest=z+Math.sin(u)*1.08,clear=!solid(x,dest,0,.34,1.8,.4);
      const prev=p.z;
      if(clear)p.z+=clamp(dest-p.z,-elapsed,elapsed);
      p.sp=Math.abs(p.z-prev)/Math.max(elapsed,.001);p.st=p.sp>.2?"walk":"idle";
      if(p.st==="walk")heading=p.z>prev?0:Math.PI;
    }else if(p.pro)change(p,Math.sin(u*.4)>.62?"move":"protest",.52);
    p.ry+=clamp(wrap(heading+.19*Math.sin(u)-p.ry),-elapsed*3,elapsed*3);
    posePerson(p,elapsed);
    drawVisitor(p);
  }
  voiceAmbient(dt,visitors,me,mode==="camp"?camp.state:null);
}
function stepFolk(dt,T){
  if(!CALM)return stepVisitors(dt,T);
  const me=who();for(const p of folk){p.t+=dt;const dx=p.x-me.x,dz=p.z-me.z,d=Math.hypot(dx,dz)||1,hh=p.hh||.92,lie=.155*p.sc*(hh/.95);
    if(p.st==="air"){p.vy-=17*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rx+=p.w*dt;p.rz+=p.wr*dt;if(p.y<=.32&&p.vy<0){p.y=.32;if(p.vy<-4){p.vy*=-.38;p.vx*=.55;p.vz*=.55;p.w*=.6;p.wr*=.4;dust(p.x,.1,p.z,2,.5)}else{p.st="settle";p.t=0;p.a0=[p.rx,p.rz,p.y];const q=Math.PI*2;p.a1=[Math.round((p.rx+Math.PI/2)/q)*q-Math.PI/2,Math.round(p.rz/q)*q,lie];change(p,"flat",.22)}}}
    else if(p.st==="settle"){const k=sm(p.t/.32);p.rx=lerp(p.a0[0],p.a1[0],k);p.rz=lerp(p.a0[1],p.a1[1],k);p.y=lerp(p.a0[2],p.a1[2],k);p.x+=p.vx*dt*(1-k);p.z+=p.vz*dt*(1-k);if(p.t>=.32){p.st="down";p.t=0;p.rx=p.rz=p.y=0;p.stun=R(.35,1);local(p,-(p.hip?.x||0),.55*hh/.97-(p.hip?.z||0));p.clip="";change(p,"up");p.mix=1}}
    else if(p.st==="down"){if(p.t<p.stun)p.ct=0;else if(p.ct>1.78){p.st="run";p.t=0;p.vx=dx/d;p.vz=dz/d;change(p,"move",.2);label(pick(lines.hit),p.x,2.3,p.z,"")}}
    else{
      const scary=driving?Math.abs(dozer.v)>2&&d<11:firedAt>T-1.2&&d<16;
      if(scary&&p.st!=="run"){p.st="run";p.t=0;const side=pick([-1,1]);p.vx=dx/d-dz/d*side*.8;p.vz=dz/d+dx/d*side*.8;p.fast=R(4.1,5.2);if(Math.random()<.22)label(pick(lines.run),p.x,2.3,p.z,"")}
      let want=0,head=p.ry;
      if(p.st==="run"){head=Math.atan2(p.vx,p.vz);want=p.fast||4.6;if(p.t>2.6){p.st="idle";p.t=0;p.wait=R(.4,1.6)}}
      else{const hx=p.home[0]-p.x,hz=p.home[1]-p.z,h=Math.hypot(hx,hz);
        if(h>(p.sp>.05?.22:1)&&!scary&&(p.t>p.wait||p.sp>.05)){head=Math.atan2(hx,hz);want=Math.min(p.pace,.25+h*1.1);p.arrived=false}
        else{if(!p.arrived){p.arrived=true;p.t=0;p.wait=p.pro?0:R(2,8)}if(p.pro)head=0;else if(p.t>p.wait){p.t=0;p.wait=0;p.home=[clamp(p.x+R(6,22)*pick([-1,1]),-88,88),p.home[1]]}}}
      const off=wrap(head-p.ry),turn=clamp(off*5,-1,1)*Math.min(Math.abs(off)*5,p.st==="run"?7.5:3.2);if(Math.abs(off)>1.1)want*=.25;
      p.sp+=clamp(want-p.sp,-dt*(p.st==="run"?9:3),dt*(p.st==="run"?8:1.9));p.ry+=turn*dt;p.lean+=(clamp(-turn*p.sp*.018,-.16,.16)-p.lean)*Math.min(1,dt*7);p.rz=p.lean;p.rx=0;p.y=0;
      if(p.sp>.01){const s=Math.sin(p.ry)*p.sp*dt,c=Math.cos(p.ry)*p.sp*dt,bx=solid(p.x+s,p.z,0,.35),bz=solid(p.x,p.z+c,0,.35);if(!bx)p.x+=s;if(!bz)p.z+=c;
        if(bx||bz){if(p.st==="run"){if(bx)p.vx*=-1;if(bz)p.vz*=-1;p.sp*=.6}else{p.bump=(p.bump||0)+dt;if(p.bump>.35){p.bump=0;if(bx&&bz||!p.pro)p.home=[clamp(p.x-Math.sign(s||1)*R(4,14),-88,88),p.z];else p.home=[p.x,p.z]}}}else p.bump=0;
        for(const o of folk)if(o!==p&&o.st!=="air"&&o.st!=="settle"){const ax=p.x-o.x,az=p.z-o.z,q=ax*ax+az*az;if(q<.55&&q>1e-4){const l=Math.sqrt(q),u=(.74-l)*Math.min(1,dt*5);if(!solid(p.x+ax/l*u-az/l*u*.6,p.z+az/l*u+ax/l*u*.6,0,.3)){p.x+=ax/l*u-az/l*u*.6;p.z+=az/l*u+ax/l*u*.6}}}}
      change(p,p.pro&&p.st!=="run"&&p.arrived&&p.sp<.06&&Math.abs(wrap(p.ry))<.5?"protest":"move",.35);
      if(driving&&Math.abs(dozer.v)>1.6&&d<5){const s=Math.sin(dozer.ry),c=Math.cos(dozer.ry),f=-(-dx*s-dz*c),sd=dx*c-dz*s;if(Math.abs(f)<3.5&&Math.abs(sd)<2)bonk(p,s*Math.sign(dozer.v)+sd*.25*c,c*Math.sign(dozer.v)-sd*.25*s,Math.abs(dozer.v)*.9+3)}}
    p.x=inX(p.x);p.z=inZ(p.z);posePerson(p,dt);const m=folkMesh[p.role];if(m){const fly=p.st==="air"||p.st==="settle";dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,p.ry,p.rz,"YXZ");dummy.scale.setScalar(p.sc);dummy.updateMatrix();if(fly)dummy.matrix.multiply(M4.makeTranslation(-p.hip.x,-p.hip.y,-p.hip.z));m.setMatrixAt(p.i,dummy.matrix)}}
  voiceAmbient(dt,folk,me,mode==="camp"?camp.state:null);
  for(const k in folkMesh){folkMesh[k].instanceMatrix.needsUpdate=true;crowd[k].tex.needsUpdate=true}
}
let camp=null;const SITE={x:0,z:0,hp:9};
function solid(x,z,y,r,h=1.7,step=.5){let hit=null;if(y<1.4&&camp?.blocks(x,z,r))return SITE;near(x,z,r+.1,c=>{if(!hit&&c.y+c.hy>y+step&&c.y-c.hy<y+h&&Math.abs(c.x-x)<c.hx+r&&Math.abs(c.z-z)<c.hz+r&&!(c.mark&&doors.pass(c,x,z)))hit=c});return hit}

// ---------------------------------------------------------------- cars
// One hit is enough: a car blows up, flips, throws wheels and panels, then burns as a charred wreck.
let carMesh=null;const CARH=1.5,CHAR=0x1b1613;
const tires=Array.from({length:TOUCH?24:64},()=>null);let ti=0;
const tireMesh=new THREE.InstancedMesh(merged([[new THREE.CylinderGeometry(.36,.36,.25,16).rotateZ(Math.PI/2),0x141414],[new THREE.CylinderGeometry(.19,.19,.27,10).rotateZ(Math.PI/2),0x777b80]]),vmat,tires.length);
tireMesh.count=0;tireMesh.castShadow=true;tireMesh.frustumCulled=false;scene.add(tireMesh);
const embers=[];
// The particle shader writes colors straight to the screen, so these are lighter than the orange they show as.
const FIRE=[0xffa044,0xffbd58,0xffd684,0xff8f36],HOT=[0xffe9a8,0xfff3c8,0xffd98a];
function flame(x,y,z,s=1,up=3){puff(x,y,z,R(-.35,.35),R(up*.6,up*1.3),R(-.35,.35),R(.75,1.3)*s,-.55*s,R(.35,.7),pick(FIRE),1,2);if(Math.random()<.55)puff(x,y-.1,z,R(-.2,.2),R(up*.5,up),R(-.2,.2),R(.5,.85)*s,-.5*s,R(.22,.42),pick(HOT),.8,1)}
function hitCar(c,dx,dz,f,boom,by="me"){
  if(c.dead){c.vx=dx*f*.6;c.vz=dz*f*.6;if(boom&&c.y<.1){c.vy=R(3,6);c.sr=R(-4,4)}return}
  if(c.fuse)return;
  if(c.ride&&(c.ride.hp-=boom?90:f*f*.9)>0){sparks(c.x,1,c.z,TOUCH?3:7);return}
  if(boom){c.fuse=R(.1,.42);c.fx=dx;c.fz=dz;c.by=by;return} // caught in someone else's blast: a beat later, so rows go off in a chain
  blowCar(c,dx,dz,f,by);
}
function blowCar(c,dx,dz,f,by){
  const mine=by==="me",n=TOUCH?.45:1,x=c.x,z=c.z;c.dead=1;c.fuse=0;c.burn=mode==="free"?26:20;c.crush=.66;c.vx=dx*f*.75+R(-1,1);c.vz=dz*f*.75+R(-1,1);c.vy=R(7.5,11);c.spin=R(-3,3);c.sr=R(4,8)*pick([-1,1]);c.sp=R(-1.6,1.6);
  paintCar(c,CHAR);if(carMesh)carMesh.instanceColor.needsUpdate=true;
  if(mine){cash(35000,x,1.5,z);label(pick(["KABOOM!","BOOM!","TOTALED!"]),x,3,z,"pop");heat(3)}
  explode(x,.9,z,5.2,by,true);
  for(let k=0;k<30*n;k++){const a=R(6.28),q=R(.2,1.7);puff(x+Math.cos(a)*q,R(.4,1.6),z+Math.sin(a)*q,Math.cos(a)*R(1,4),R(5,13),Math.sin(a)*R(1,4),R(1.5,2.6),R(1.2,2.8),R(.5,1.15),pick(FIRE),.95,0)}
  for(let k=0;k<16*n;k++)puff(x+R(-1,1),R(.6,2.2),z+R(-1,1),R(-3,3),R(3,8),R(-3,3),R(1.6,2.8),R(.5,2),R(.25,.6),pick(HOT),.8,1)
  for(let k=0;k<20*n;k++)puff(x+R(-1,1),R(2,4),z+R(-1,1),R(-1.5,1.5),R(4,9),R(-1.5,1.5),R(1.3,2.2),R(1.3,2.3),R(2,4),pick([0x2a2522,0x3a332e,0x4a413a]),.55);
  for(let k=0;k<22*n;k++)puff(x,1.2,z,R(-8,8),R(3,9),R(-8,8),R(.05,.13),0,R(.8,1.5),0xd4f1ff,.95,-1,13);
  const s=Math.sin(c.ry),o=Math.cos(c.ry);
  for(const[a,b]of[[-.85,1.35],[.85,1.35],[-.85,-1.35],[.85,-1.35]]){const wx=x+o*a+s*b,wz=z-s*a+o*b;tires[ti]={x:wx,y:.6,z:wz,vx:(wx-x)*R(2,5)+dx*f*.4,vy:R(6,12),vz:(wz-z)*R(2,5)+dz*f*.4,ry:R(6.28),rx:0,w:R(8,18),fire:R(2.5,5),rest:0};ti=(ti+1)%tires.length}
  for(const[w,h,d]of[[1.5,.07,1.2],[.08,.95,1.15],[.08,.95,1.15],[1.5,.07,.9],[1.6,.32,.16]])spawnBit({x,y:1,z,color:Math.random()<.5?c.color:0x2a2523,kind:K.plain,rx:0,rz:0},x+R(-.7,.7),R(.9,1.6),z+R(-.7,.7),w,h,d,R(-7,7)+dx*f*.4,R(7,13),R(-7,7)+dz*f*.4);
  for(let k=0;k<(TOUCH?3:7);k++){const a=R(6.28),q=R(4,10);embers.push({x,y:1.3,z,vx:Math.cos(a)*q,vy:R(7,13),vz:Math.sin(a)*q,t:R(1.3,2.6)})}if(embers.length>60)embers.splice(0,embers.length-60);
}
function stepCars(dt){
  const near=[];
  for(const c of cars){if(c.driven&&!c.dead&&!c.fuse)continue;
    if(c.fuse&&!c.dead&&(c.fuse-=dt)<=0){c.fuse=0;blowCar(c,c.fx,c.fz,7,c.by)}
    if(c.vx||c.vz||c.y>0||c.vy>0){c.vy-=17*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.ry+=c.spin*dt;if(c.y>0){c.roll+=(c.sr||0)*dt;c.pitch+=(c.sp||0)*dt}
      if(c.y<=0){c.y=0;if(c.vy<-6){dust(c.x,.2,c.z,TOUCH?2:6,1.2,0x6d6258);sparks(c.x,.4,c.z,TOUCH?8:22);sound("crash",c.x,c.z);shake=Math.max(shake,.2);c.vy*=-.24;c.sr*=.3;c.sp*=.3}else c.vy=0;const f=Math.exp(-dt*3);c.vx*=f;c.vz*=f;c.spin*=f;if(Math.hypot(c.vx,c.vz)<.1&&!c.vy)c.vx=c.vz=c.spin=0}}
    if(c.dead){if(c.y<.05){const flat=Math.round(c.roll/Math.PI)*Math.PI,k=Math.min(1,dt*9);c.roll+=(flat-c.roll)*k;c.pitch+=(0-c.pitch)*k}if(c.burn>0){c.burn-=dt;near.push(c)}else if(Math.random()<dt*1.5)puff(c.x,1,c.z,R(-.3,.3),1.6,R(-.3,.3),.7,1,2.2,0x26221f,.35)}
    setCar(c)}
  // only the closest fires get full flames, so a burning street stays smooth
  near.sort((a,b)=>Math.hypot(a.x-cam.position.x,a.z-cam.position.z)-Math.hypot(b.x-cam.position.x,b.z-cam.position.z));
  near.forEach((c,q)=>{const lim=TOUCH?4:9,k=Math.min(1,c.burn/5),rate=(q<lim?TOUCH?16:34:6)*k,s=Math.sin(c.ry),o=Math.cos(c.ry),h=c.y+CARH*c.crush*.75;for(let m=rate*dt;m>0;m--)if(Math.random()<m){const a=R(-.7,.7),b=R(-1.7,1.7);flame(c.x+o*a+s*b,h*R(.5,1.1),c.z-s*a+o*b,.6+.6*k,3.2)}
    if(Math.random()<dt*(q<lim?11:3))puff(c.x+R(-.5,.5),h+1.2,c.z+R(-.5,.5),R(-.4,.4)+.5,R(2.6,4),R(-.4,.4),R(1,1.6),R(1.2,2),R(2.4,4.2),pick([0x2a2522,0x37302b,0x463d37]),.42*k+.1)});
  if(near[0]&&flash.intensity<90){const c=near[0];flash.position.set(c.x,2.2,c.z);flash.intensity=(60+22*Math.sin(TT*23)+16*Math.sin(TT*41))*Math.min(1,c.burn/5)}
  for(let q=embers.length;q--;){const e=embers[q];e.t-=dt;e.vy-=13*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;if(e.y<.15){e.y=.15;e.vx=e.vz=e.vy=0}puff(e.x,e.y,e.z,0,.6,0,.42,-.45,R(.2,.42),pick(FIRE),.9,0);puff(e.x,e.y,e.z,0,.4,0,.26,-.4,.2,0xffe9a8,.8,1);if(Math.random()<.25)puff(e.x,e.y,e.z,0,1,0,.28,.7,.8,0x2a2522,.4);if(e.t<=0)embers.splice(q,1)}
  let live=false;for(let q=0;q<tires.length;q++){const w=tires[q];if(!w)continue;tireMesh.count=Math.max(tireMesh.count,q+1);if(w.fire>0){w.fire-=dt;if(Math.random()<dt*22)flame(w.x,w.y,w.z,.42,1.6)}if(w.rest>.6)continue;live=true;w.vy-=17*dt;w.x+=w.vx*dt;w.y+=w.vy*dt;w.z+=w.vz*dt;w.rx+=w.w*dt;if(w.y<.36){w.y=.36;w.vy=w.vy<-2?-w.vy*.5:0;const f=Math.exp(-dt*1.3);w.vx*=f;w.vz*=f;w.w*=f;if(Math.hypot(w.vx,w.vz)<.25&&!w.vy)w.rest+=dt}dummy.position.set(w.x,w.y,w.z);dummy.rotation.set(w.rx,w.ry,0,"YXZ");dummy.scale.setScalar(1);dummy.updateMatrix();tireMesh.setMatrixAt(q,dummy.matrix)}
  if(live)tireMesh.instanceMatrix.needsUpdate=true;if(carMesh)carMesh.instanceMatrix.needsUpdate=true;
}
function resetCars(){for(const c of cars){[c.x,c.z]=c.home;c.ry=c.ry0;c.ride=c.trip=null;c.driven=0;c.hp=100;c.y=c.vx=c.vy=c.vz=c.spin=c.dead=c.fuse=c.burn=c.roll=c.pitch=c.sr=c.sp=0;c.crush=1;if(c.spare)c.y=-60;paintCar(c,c.color)}if(carMesh)carMesh.instanceColor.needsUpdate=true;tires.fill(null);tireMesh.count=0;embers.length=0}
cars.forEach((c,i)=>{c.i=i;c.ry0=c.ry;c.roll=c.pitch=0});
// ---------------------------------------------------------------- driving
// A path is a list of points along the streets. Cars ease off for corners and stop for whatever is in front of them.
function park(c){c.ride=c.trip=null;c.x=c.z=0;c.y=-60;c.vx=c.vy=c.vz=c.dead=c.fuse=c.burn=c.roll=c.pitch=0;c.crush=1;paintCar(c,c.color);setCar(c)}
function drive(c,m,dt,top){const[tx,tz]=m.path[m.i],dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz),last=m.i===m.path.length-1,want=Math.atan2(dx,dz),off=wrap(want-c.ry);let v=last?Math.min(top,1+d*.9):d<12?Math.min(top,7):top;if(Math.abs(off)>.5)v=Math.min(v,5.5);
  const s=Math.sin(c.ry),o=Math.cos(c.ry);for(const q of cars)if(q!==c&&q.y>-1&&!q.dead){const a=q.x-c.x,b=q.z-c.z,f=a*s+b*o;if(f>0&&f<8&&Math.abs(a*o-b*s)<1.9){if(q.ride||q.trip)v=Math.min(v,Math.max(0,(f-6)*3))}}
  if(m.civil){for(const q of[who(),...foes.filter(f=>f.on&&!f.dead)]){const a=q.x-c.x,b=q.z-c.z,f=a*s+b*o;if(f>0&&f<11&&Math.abs(a*o-b*s)<2.4)v=0}}
  m.v+=clamp(v-m.v,-dt*17,dt*8);c.ry+=clamp(off,-dt*2.4,dt*2.4)*Math.min(1,m.v/3);c.x+=Math.sin(c.ry)*m.v*dt;c.z+=Math.cos(c.ry)*m.v*dt;if(d<(last?1.4:4.5)){if(last)return true;m.i++}return false}
function run_over(c,v){const me=who(),d=Math.hypot(me.x-c.x,me.z-c.z);if(v>4&&!driving&&d<2.3&&man.y<1.4){
    const {x,z}=man, priorSafe=safeT;
    hurtMe(20,c.x,c.z);
    // A recovery may have moved the player. Never apply the old impact to the new position.
    if(run&&!driving&&safeT===priorSafe&&man.x===x&&man.z===z&&d>1e-5){
      const dx=(x-c.x)/d,dz=(z-c.z)/d;
      for(let i=1;i<=11;i++){
        const u=inX(x+dx*i*.2),w=inZ(z+dz*i*.2);
        if(solid(u,w,man.y,.36))break;
        man.x=u;man.z=w;
      }
    }
  }
  if(v>4)visitorHazard(c.x,c.z,2);
  if(v>4)for(const p of folk)if(p.st!=="air"&&Math.abs(p.x-c.x)<2&&Math.hypot(p.x-c.x,p.z-c.z)<2)bonk(p,Math.sin(c.ry),Math.cos(c.ry),7)}
// Raiders come by road. One rides on top and shoots on the way; the rest jump out when it stops.
function convoy(q,load){const v=q.v,c=rideCars.find(c=>!c.ride&&c.y<-1&&c.body===v.rides[0])||rideCars.find(c=>!c.ride&&c.y<-1);if(!c)return false;const[gx,gz]=v.gate,tx=pick([-44,0,44]);Object.assign(c,{x:v.x+R(-3,3),z:v.z-22,y:0,ry:Math.PI,dead:0,burn:0,crush:1,roll:0,pitch:0,vx:0,vz:0,vy:0});paintCar(c,c.color);c.ride={load:[...load],path:[[v.x,gz],[tx,gz],[tx+R(-2,2),R(-31,-24)]],i:0,v:0,hp:110*threat,from:q,t:0,out:0};top_gun(c);return true}
function top_gun(c){const m=c.ride,k=m.load.findIndex(t=>["raider","agent","officer","rioter","rocketeer","rusher"].includes(t)),t=k<0?null:m.load.splice(k,1)[0];if(!t)return;const f=spawn(t,c.x,c.z);if(f){f.mount=c;f.goal=null}else m.load.push(t)}
const riding=()=>rideCars.some(c=>c.ride&&!c.dead&&c.ride.out<2);
function stepRides(dt){
  for(const c of rideCars){const m=c.ride;if(!m)continue;m.t+=dt;
    if(c.dead){if(!m.paid){m.paid=1;for(const t of m.load){stats.kills++;slain({type:t,x:c.x+R(-2,2),z:c.z+R(-2,2)},true)}m.load.length=0;m.t=0}if(m.t>34&&Math.hypot(c.x-who().x,c.z-who().z)>40)park(c);continue}
    if(m.out===0){run_over(c,m.v);if(drive(c,m,dt,15.5)){m.out=1;m.v=0;m.t=0;sound("clang",c.x,c.z)}}
    else if(m.out===1){if(m.t>.32){m.t=0;const f=foes.find(f=>f.on&&!f.dead&&f.mount===c);if(m.load.length){const t=m.load.shift(),a=c.ry+(m.load.length%2?1:-1)*Math.PI/2,e=spawn(t,c.x+Math.sin(a)*2.1,c.z+Math.cos(a)*2.1);if(e){e.ry=a;e.goal=camp.aimFor()}else if(foes.filter(f=>f.on&&!f.dead).length<CROWD)m.load.length=0;else m.load.unshift(t)}else{if(f){f.mount=null;f.y=0;f.x+=1.9;f.goal=camp.aimFor()}m.out=2;m.t=0;const[gx,gz]=m.path[1];m.path=[[c.x,c.z+9],[gx,gz],[m.path[0][0],gz],[m.from.v.x,m.from.v.z-20]];m.i=0}}}
    else if(m.t>1.5){run_over(c,m.v);if(drive(c,m,dt,13)||m.t>90)park(c)}
    if(c.ride)setCar(c)}
  // ordinary traffic keeps to the outer streets and gives way
  if(mode==="camp"||mode==="free")for(const c of trafficCars){let m=c.trip;if(!m){const me=who();if(c.y>-1||Math.random()>dt*.4)continue;const x=pick(RX),z=pick(RZ.slice(1));if(Math.hypot(x-me.x,z-me.z)<70||!open(x,z)||Math.abs(x)<100&&z<90)continue;Object.assign(c,{x,z,y:0,ry:0,dead:0,burn:0,crush:1});c.trip=m={path:[[x,z]],i:0,v:0,civil:1,at:[RX.indexOf(x),RZ.indexOf(z)],from:null};paintCar(c,c.color)}
    if(c.dead){if((m.gone=(m.gone||0)+dt)>40)park(c);continue}
    if(m.i>=m.path.length-1&&Math.hypot(m.path[m.i][0]-c.x,m.path[m.i][1]-c.z)<9){const[a,b]=m.at,ways=[[1,0],[-1,0],[0,1],[0,-1]].map(([p,q])=>[a+p,b+q]).filter(([p,q])=>RX[p]!==undefined&&q>0&&RZ[q]!==undefined&&!(m.from&&m.from[0]===p&&m.from[1]===q)&&open((RX[a]+RX[p])/2,(RZ[b]+RZ[q])/2)&&!(Math.abs(RX[p])<=88&&RZ[q]<=80&&Math.abs(RX[a])<=88&&RZ[b]<=80)),n=pick(ways)||m.from;if(n){m.from=[a,b];m.at=n;const dx=Math.sign(RX[n[0]]-RX[a]),dz=Math.sign(RZ[n[1]]-RZ[b]);m.path.push([RX[n[0]]-dz*2.2-dx*2,RZ[n[1]]+dx*2.2-dz*2]);if(m.path.length>6){m.path.splice(0,3);m.i-=3}}}
    run_over(c,m.v);drive(c,m,dt,9);setCar(c)}
}
// Rolling onto the roof lifts the body by its own height so it never sinks into the road.
// A van or truck has its paint in its picture, so its own tint stays white until it burns.
const fleetTint=[];function paintCar(c,v){carMesh?.setColorAt(c.i,col.set(v));for(const t of fleetTint)col.set(c.dead?CHAR:0xffffff).toArray(t.array,c.i*3)}
function setCar(c){if(!carMesh)return;dummy.position.set(c.x,c.y+(c.high||CARH)*c.crush*(1-Math.cos(c.roll))/2,c.z);dummy.rotation.set(c.pitch,c.ry,c.roll,"YXZ");dummy.scale.set(1.02+(1-c.crush)*.2,c.crush,1);dummy.updateMatrix();carMesh.setMatrixAt(c.i,dummy.matrix)}

// ---------------------------------------------------------------- dozer
const dozer={x:0,z:3,ry:Math.PI/2,v:0,hp:100,node:new THREE.Group(),tr:0,red:0};scene.add(dozer.node);
let driving=true,camYaw=0,shake=0,run=false,mode="",firedAt=-9,time=0,TT=0,score=0,comboN=0,comboT=0,heatV=0,uptime=100;const stats={down:0,bonk:0,kills:0};
const keys={};let seat=dozer,vehicles=null;const who=()=>driving?seat:man;
function stepDozer(dt){
  const drv=driving&&run&&seat===dozer,th=drv?axis().y:0,st=drv?axis().x:0,boost=keys.ShiftLeft?1.45:1;
  dozer.v+=((th>0?12*boost:th<0?-7:0)*Math.abs(th)-dozer.v)*Math.min(1,dt*(th?2.4:4));dozer.ry-=st*dt*(1.55+Math.abs(dozer.v)*.02)*(dozer.v<-1?-1:1);
  const s=Math.sin(dozer.ry),c=Math.cos(dozer.ry);dozer.x=inX(dozer.x+s*dozer.v*dt);dozer.z=inZ(dozer.z+c*dozer.v*dt);let broke=0;
  if(Math.abs(dozer.v)>.5)near(dozer.x,dozer.z,4.6,(k,i)=>{if(k.y-k.hy>3||k.y+k.hy<.42)return;const dx=k.x-dozer.x,dz=k.z-dozer.z,f=dx*s+dz*c,sd=dx*c-dz*s,ex=Math.min(k.hx,.8);if(f<3.5+ex&&f>-2.5-ex&&Math.abs(sd)<1.95+ex){broke+=k.hp0;breakChunk(i,s*dozer.v*1.05+c*sd*.6,R(1,4),c*dozer.v*1.05-s*sd*.6)}});
  if(broke){dozer.v*=Math.max(.72,1-broke*.02);shake=Math.max(shake,Math.min(.34,.08+broke*.02))}
  for(const p of props)if(!p.down&&Math.abs(p.x-dozer.x)<4&&Math.hypot(p.x-dozer.x-s*1.4,p.z-dozer.z-c*1.4)<2.5&&Math.abs(dozer.v)>.6)hitProp(p,s*dozer.v,c*dozer.v,Math.abs(dozer.v));
  for(const k of cars){const dx=k.x-dozer.x,dz=k.z-dozer.z,f=dx*s+dz*c,sd=dx*c-dz*s;if(f>-2.8&&f<4.6&&Math.abs(sd)<2.7&&Math.abs(dozer.v)>.8)hitCar(k,s*Math.sign(dozer.v)+c*sd*.2,c*Math.sign(dozer.v)-s*sd*.2,Math.abs(dozer.v)+2)}
  for(const f of foes)if(f.on&&!f.fly){const dx=f.x-dozer.x,dz=f.z-dozer.z,a=dx*s+dz*c,sd=dx*c-dz*s;if(Math.abs(a)<3.4&&Math.abs(sd)<1.9&&Math.abs(dozer.v)>2){if(f.human)dozer.red=3;hurtFoe(f,f.type==="boss"||f.type==="tank"?dt*420:400,s*2,c*2,null,f.type!=="boss"&&f.type!=="tank"||Math.random()<.1);if(f.type==="boss"||f.type==="tank")dozer.v*=.9;shake=Math.max(shake,.3)}}
  dozer.tr+=Math.abs(dozer.v)*dt;if(dozer.tr>.62){dozer.tr=0;const b=dozer.red>0&&opt.blood;for(const q of[-1.05,1.05])tread(dozer.x+c*q-s*1.6,dozer.z-s*q-c*1.6,b?0x780407:0x241c14);dozer.red-=.3;if(Math.abs(dozer.v)>5)dust(dozer.x-s*2.5,.2,dozer.z-c*2.5,1,.8,0x9c8a70)}
  const n=dozer.node;n.position.set(dozer.x,Math.abs(dozer.v)>.4?Math.sin(TT*38)*.018:0,dozer.z);n.rotation.set(clamp(-(th*12-dozer.v)*.006,-.06,.06),dozer.ry,Math.sin(TT*23)*.004*Math.min(8,Math.abs(dozer.v))*.4);
  if(dozer.hp<45&&Math.random()<dt*9)puff(dozer.x,2.8,dozer.z,0,2,0,.6,1.3,1.6,0x222222,.5);
}

// ---------------------------------------------------------------- on foot
const man={x:0,y:0,z:-34,yaw:0,pitch:0,vy:0,hp:100,last:0,bob:0,air:false,kick:0,sway:0,rel:0,aim:0,bloom:0,climb:0};
const guns=GUNS;for(const g of guns){g.ammo=g.mag;g.own={dmg:g.dmg,cd:g.cd,re:g.re,mag:g.mag,radius:g.radius,brk:g.brk}}
// ---------------------------------------------------------------- the character: gear, talents and levels change these numbers
const saves=createSaves({rules:RULES,startingSite}),gear=RULES.createGear({storage:saves.character}),BIG=new Set([5,6,7,8]);let geared=false,streak=0,streakT=0,windT=0,threat=1,lastBy=null;
if(!gear.recall()&&!gear.state.bag.length)starter();
function starter(){for(const k of["helmet","vest","gun0"])gear.take(gear.make({kind:k,r:k==="vest"?1:0,l:1}));gear.state.record.loot=0;gear.state.found.fill(0)}
const playing=()=>mode!==""&&mode!=="demo"&&!window.__lab?.lab?.on;
function tune(){geared=playing();threat=geared?1+(gear.state.level-1)*.021:1;guns.forEach((g,i)=>{const o=g.own,w=g.w=geared?gear.weapon(i):null;g.boost=w?(1+w.dmg/100)*(BIG.has(i)?1+w.heavy/100:1):1;const full=g.ammo>=g.mag;g.dmg=o.dmg&&o.dmg*g.boost;g.brk=o.brk&&o.brk*Math.sqrt(g.boost);g.cd=w?o.cd/(1+w.rate/100):o.cd;g.re=w?o.re/(1+w.reload/100):o.re;g.mag=w?Math.round(o.mag*(1+w.mag/100)):o.mag;if(o.radius)g.radius=o.radius*(w?1+w.boom/100:1);g.ammo=full?g.mag:Math.min(g.ammo,g.mag)})}
gear.on(()=>tune());
const xp=n=>{if(!geared)return;const q=gear.gain(n);if(q.ups)levelUp(q.ups)};
function levelUp(n){const l=gear.state.level;say("Level "+l);mix&&opt.sound&&run&&mix.cue("level");toast({text:"Level "+l,note:n+" Security point"+(n>1?"s":"")+", "+n+" Engineer point"+(n>1?"s":""),color:"#ffd065",big:true});if(!driving)man.hp=100;for(let i=0;i<(TOUCH?14:46);i++){const a=R(6.283),q=R(.6,1.3),w=who();puff(w.x+Math.cos(a)*q,R(0,.6),w.z+Math.sin(a)*q,0,R(1.5,5),0,R(.03,.07),0,R(.6,1.4),pick([0xffd065,0xfff0c0]),1,1)}}
// Someone went down: experience, loot, and whatever your gear does on a kill.
function slain(f,blast){if(!geared)return;const L=gear.state.level,b=RULES.BOUNTY[f.type]||[15],w=gear.weapon(gi2);xp(b[0]*(1+(L-1)*.06));if(!run)return;
  loot.spill(f.x,f.z,gear.drops(f.type));if(!driving){const s=w.special;man.hp=Math.min(100,man.hp+(w.heal+(s.has("leech")?6:0))*100/w.maxhp);if(s.has("refill")){const g=guns[gi2];g.ammo=Math.min(g.mag,g.ammo+Math.ceil(g.mag*.2))}if(s.has("storm")){streak=Math.min(10,streak+1);streakT=6}if(blast&&s.has("chain")&&!f.chained)setTimeout(()=>run&&explode(f.x,.8,f.z,2.6),140)}}
const toastEl=document.createElement("ol");toastEl.id="got";toastEl.setAttribute("aria-live","polite");$("hud").append(toastEl);
function toast({text,note,color,up,big}){const li=document.createElement("li"),b=document.createElement("b");li.style.setProperty("--c",color);if(big){for(const e of toastEl.querySelectorAll(".big"))e.remove();li.className="big"}b.textContent=text;li.append(b);if(note){const s=document.createElement("span");s.textContent=note;li.append(s)}if(up){const u=document.createElement("em");u.textContent="Better";li.append(u)}toastEl.prepend(li);while(toastEl.children.length>(TOUCH?3:6))toastEl.lastChild.remove();setTimeout(()=>li.classList.add("gone"),big?4200:2900);setTimeout(()=>li.remove(),big?4700:3400)}
let gi2=0,cool=0;const hand=new THREE.Group();cam.add(hand);
// The gun's flash light hangs on the hand, and the hand is hidden at the main menu and in a vehicle. three.js builds a separate shader for
// each number of lights in the picture, so every material needed a second shader the first time it was drawn with the hand showing: a
// stall at the start of a game on foot whenever the menu had not yet drawn it that way (a slow line, layers that came on late). A dark
// light stands in for the flash light while the hand is hidden, so the number never changes and the shader the menu builds is the one a
// game uses. Not on touch, whose lights are left as they were until it can be measured on a phone: there ?steady=1 asks for it. ?steady=0 keeps it off anywhere.
const spare=STEADY==="1"||!TOUCH&&STEADY!=="0"?new THREE.PointLight(0,0,1):null;if(spare){scene.add(spare);scene.onBeforeRender=()=>{spare.visible=!hand.visible}}
let smawMesh=null;const rockets=[],tracers=[];const tracerMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.018,.018,1),new THREE.MeshBasicMaterial({color:0xffe0a0,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}),60);tracerMesh.frustumCulled=false;tracerMesh.count=0;scene.add(tracerMesh);
const rocketMesh=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.09,.4,4,8).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0x4b5258,emissive:0xff5a10,emissiveIntensity:.8}),20);rocketMesh.frustumCulled=false;rocketMesh.count=0;scene.add(rocketMesh);
function trace(a,b,t=.07){tracers.push({a:a.clone(),b:b.clone(),t})}
function launch(o,d,sp,by,r,more){rockets.push({p:o.clone(),d:d.clone(),sp,by,r,t:4,...more})}
function dirOf(yaw,pitch,out=V()){return out.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))}
function fire(){
  if(!run||!driving&&camp?.engineer||cool>0&&!(driving&&seat!==dozer))return;if(!driving||seat===dozer)firedAt=TT;
  if(driving&&seat!==dozer){vehicles.fire();return}
  if(driving){cool=1.05;const s=Math.sin(dozer.ry),c=Math.cos(dozer.ry),o=V(dozer.x+s*1.2,3.5,dozer.z+c*1.2);cam.getWorldDirection(rd);ro.copy(cam.position).addScaledVector(rd,16);const h=rayChunks(ro,rd,110),tg=ro.clone().addScaledVector(rd,h.i<0&&rd.y<-.02?Math.min(110,-ro.y/rd.y):h.t);launch(o,tg.sub(o).normalize(),52,"me",6.2);puff(o.x,o.y,o.z,s*3,1,c*3,.8,2,.5,0xffc070,.9,1);sound("rocket",o.x,o.z);shake=Math.max(shake,.22);return}
  const g=guns[gi2];if(man.rel>0||!g.node)return;if(g.ammo<=0)return reload();if(!(g.w&&Math.random()*100<g.w.ammo))g.ammo--;cool=g.cd/(1+streak*.04);if(geared)gear.note("shots");const steady=1-.45*man.aim;man.kick=Math.min(1.5,man.kick*.6+1);
  dirOf(man.yaw,man.pitch,rd);ro.copy(cam.position);if(hero.active())ro.addScaledVector(rd,Math.max(0,(man.x-ro.x)*rd.x+(man.y+1.6-ro.y)*rd.y+(man.z-ro.z)*rd.z)+.35);const vx=man.mx||0,vz=man.mz||0,mz=arms.flashAt(g,man,vx,vz);if(hero.active()&&(g.rocket||g.flame)){const h=rayChunks(ro,rd,120);rd.copy(wt.copy(ro).addScaledVector(rd,h.i<0&&rd.y<-.02?Math.min(120,-ro.y/rd.y):h.t)).sub(mz).normalize()}
  if(g.flame){arms.spray(mz,rd,vx,vz);arms.roar(g.cd)}
  else if(g.rocket){launch(mz,rd,24,"me",g.radius,{smaw:true,acc:95,max:74,roll:0});arms.backblast();arms.bang(g);if(!mix?.has("launch"))sound("rocket");shake=Math.max(shake,.42)}
  else{arms.bang(g);const wide=(g.spread+(man.bloom||0))*(man.aim>.5?.38:1)*(1+(man.moving?.5:0)+(man.air?.8:0)),bright=g.tracer&&g.ammo%g.tracer===0;
    for(let n=0;n<(g.n||1);n++){const a=R(6.283),q=wide*Math.sqrt(R(1)),d=rd.clone();d.addScaledVector(side.setFromMatrixColumn(cam.matrixWorld,0),Math.cos(a)*q).addScaledVector(side.setFromMatrixColumn(cam.matrixWorld,1),Math.sin(a)*q).normalize();arms.shot(ro,d,g,!!bright);if(g.w?.special.has("twin")&&Math.random()<.125)arms.shot(ro,d.clone().addScaledVector(V(R(-1,1),R(-1,1),R(-1,1)),.012).normalize(),g,true)}
    shake=Math.max(shake,g.dmg>100?.24:g.n||g.dmg>70?.16:.05)}
  // the gun climbs and wanders; most of the climb settles again when you let go
  const [climb,wander]=g.kick,up=climb*steady*R(.8,1.2);man.pitch=clamp(man.pitch+up,-1.45,1.45);man.climb=Math.min(.22,(man.climb||0)+up*.72);man.yaw+=R(-wander,wander)*steady;man.twist=R(-1,1);man.bloom=Math.min(.05,(man.bloom||0)+(g.bloom||0));if(!g.ammo)reload();
}
const side=V();
function reload(){const g=guns[gi2];if(man.rel>0||g.ammo===g.mag)return;man.rel=g.re;sound("reload");setTimeout(()=>run&&man.rel>0&&sound("reload"),g.re*620)}
const hitN=V(),BLOW={push:3,cut:1};
// One shot, one frame of travel. It can stop, pass through, glance off, or carry on.
function fly(s,d,go){
  let left=go,ran=0;const g=s.g;
  for(let n=0;n<4&&left>1e-3;n++){
    const w=rayChunks(s.p,d,left);let t=w.t,f=null,part=null,body=null,car=null;if(d.y<0){const q=-s.p.y/d.y;if(q>=0&&q<t){t=q;w.i=-2}}
    for(const e of foes)if(e.on&&e!==s.last){if(!e.dead){for(const h of hitballs(e)){const q=raySphere(s.p,d,h[0],h[1],h[2],h[3]);if(q<t){t=q;f=e;part=h[4];body=null}}}else if(e.rag&&!e.rag.sink){const h=dolls.hit(e,s.p,d,t);if(h){t=h.t;f=e;part=h.part;body=e}}}
    for(const c of cars){const q=raySphere(s.p,d,c.x,.85+c.y,c.z,1.35);if(q<t&&c!==s.last){t=q;car=c;f=null}}
    if(!f&&!car&&w.i===-1&&t>=left){s.p.addScaledVector(d,left);return ran+left}
    s.p.addScaledVector(d,t);ran+=t;left-=t;const p=s.p;BLOW.push=g.push;BLOW.cut=g.cut;
    if(f){s.last=f;const basePower=s.dmg*(part==="head"&&!body?2.6:1);
      if(body)shootBody(f,part,s.dmg,d,p,g);else{const w=g.w,crit=w&&Math.random()*100<w.crit,power=basePower*(crit?1+w.critd/100:1)*(w?.special.has("hunter")&&f.hp<f.hp0/3?1.4:1)*(w?.raider&&camp.trespass?.()?1+w.raider/100:1);if(w)gear.note("hits");if(crit){gear.note("crits");label(String(Math.round(power)),p.x,p.y+.25,p.z,"crit");if(w.special.has("arc")){let to=null,q=8;for(const e of foes)if(e!==f&&e.on&&!e.dead){const l=Math.hypot(e.x-f.x,e.z-f.z);if(l<q){q=l;to=e}}if(to){const a=p.clone(),b2=V(to.x,(to.y||0)+1.1*(to.k||1),to.z);for(let i=0;i<4;i++)trace(a.clone().lerp(b2,i/4).add(V(R(-.2,.2),R(-.2,.2),R(-.2,.2))),a.clone().lerp(b2,(i+1)/4),.12);hurtFoe(to,power*.5,0,0,null,false,b2)}}}hurtFoe(f,power,d.x,d.z,f.human?limbNear(f,p,d)||part:part,false,p);$("cross").className="on";setTimeout(()=>$("cross").className="",70)}
      if(s.pen>0&&f.type!=="tank"){s.pen-=f.human?1:2;s.dmg*=.66;s.p.addScaledVector(d,.25);left-=.25;continue}return -1}
    if(car){sparks(p.x,p.y,p.z,4+g.push|0);if(!car.dead)hitCar(car,d.x,d.z,2.5+g.push*.45);else{car.vx+=d.x*g.push*.12;car.vz+=d.z*g.push*.12}return -1}
    if(w.i===-2){hitN.set(0,1,0);chips(p,hitN,0x9b8a6d,g,false);if(d.y>-.2&&Math.random()<.35)return glance(s,d,hitN);return -1}
    const c=C[w.i],k=[(p.x-c.x)/c.hx,(p.y-c.y)/c.hy,(p.z-c.z)/c.hz].map(Math.abs),m=k.indexOf(Math.max(...k));hitN.set(m===0?Math.sign(p.x-c.x):0,m===1?Math.sign(p.y-c.y):0,m===2?Math.sign(p.z-c.z):0);
    const metal=c.kind===K.ribs||c.kind===K.rack,into=-(d.x*hitN.x+d.y*hitN.y+d.z*hitN.z);chips(p,hitN,c.kind===K.glass?0xd4f1ff:c.kind===K.brick?0xa5705a:c.kind===K.shingle?0x6d6258:0xc9c1b2,g,metal);
    c.hp-=g.brk*(s.dmg/g.dmg);const down=c.hp<=0;if(down)breakChunk(w.i,d.x*(3+g.push*.5),1,d.z*(3+g.push*.5));else if(c.kind!==K.glass)arms.hole(p,hitN,c,.07+Math.min(.13,g.dmg*.0011));
    if(metal&&into<.45&&!down&&Math.random()<.6)return glance(s,d,hitN);
    if(s.pen>0&&(down||s.pen>1)){s.pen-=down?1:2;s.dmg*=.6;const go2=Math.min(1.4,Math.max(.3,m===0?c.hx*2:m===1?c.hy*2:c.hz*2));s.p.addScaledVector(d,go2);left-=go2;continue}return -1}
  return ran+Math.max(0,left)*0;
}
function glance(s,d,n){ // off a hard surface at a shallow angle, spent and glowing
  const q=2*(d.x*n.x+d.y*n.y+d.z*n.z);s.v.set(d.x-n.x*q+R(-.09,.09),d.y-n.y*q+R(-.02,.12),d.z-n.z*q+R(-.09,.09)).normalize();s.p.addScaledVector(n,.05);s.sp*=.55;s.dmg*=.4;s.fall=0;s.left=Math.min(s.left,38);s.bright=true;s.pen=0;s.gone=0;s.off.set(0,0,0);sound("ping",s.p.x,s.p.z);return 0}
function chips(p,n,c,g,metal){const k=TOUCH?.5:1,big=Math.min(2.6,.7+g.dmg*.013);
  if(metal){for(let i=0;i<9*k*big;i++)puff(p.x,p.y,p.z,n.x*R(1,7)+R(-3,3),n.y*R(1,7)+R(-1,4),n.z*R(1,7)+R(-3,3),R(.02,.055),0,R(.15,.45),pick([0xffd58a,0xffb04a,0xfff0c8]),1,1,12);sound("clang",p.x,p.z)}
  else{for(let i=0;i<4*k*big;i++)puff(p.x,p.y,p.z,n.x*R(1,5)+R(-1.6,1.6),n.y*R(1,5)+R(0,2.4),n.z*R(1,5)+R(-1.6,1.6),R(.03,.08),0,R(.4,.9),c,1,-1,13);puff(p.x+n.x*.1,p.y+n.y*.1,p.z+n.z*.1,n.x*R(1,2.4),n.y*R(1,2.4)+.4,n.z*R(1,2.4),.16*big,1.1*big,R(.4,.8),c,.42)}}
// Which limb of a raider a shot really went through, from where the arms and legs are at that moment
const la=V(),lb=V();
function limbNear(f,p,d){let best=.13,name=null;for(const l in LIMBS){const q=LIMBS[l];for(let i=0;i+1<q.length;i++){const A=f.bones[q[i]],B=f.bones[q[i+1]];if(!A||!B)continue;la.setFromMatrixPosition(A.matrixWorld);lb.setFromMatrixPosition(B.matrixWorld);for(const t of[.15,.4,.65,.9]){const x=la.x+(lb.x-la.x)*t-p.x,y=la.y+(lb.y-la.y)*t-p.y,z=la.z+(lb.z-la.z)*t-p.z,u=x*d.x+y*d.y+z*d.z,m=Math.sqrt(Math.max(0,x*x+y*y+z*z-u*u));if(m<best){best=m;name=l}}}}return name}
const LIMBS={head:["Head","HeadTop_End"],armL:["LeftArm","LeftForeArm","LeftHand"],armR:["RightArm","RightForeArm","RightHand"],legL:["LeftUpLeg","LeftLeg","LeftFoot"],legR:["RightUpLeg","RightLeg","RightFoot"]};
function shootBody(f,part,n,d,p,g){
  const man1=f.human;dolls.shove(f,p.x,p.y,p.z,d.x*g.push*1.3,Math.max(.6,g.push*.2),d.z*g.push*1.3);if(man1){gore(p.x,p.y,p.z,d.x,d.z,8);sound("splat",p.x,p.z)}else{sparks(p.x,p.y,p.z,5);sound("clang",p.x,p.z)}
  if(f.limb[part]!==undefined&&!f.lost[part]&&(f.limb[part]-=n*g.cut)<=0)takeOff(f,part,d.x,d.z)}
function takeOff(f,l,dx,dz,hush){ // robots shed machinery; raiders only come apart with Blood switched on
  if(f.lost[l])return;if(!f.human){if(f.p?.[l])sever(f,l,dx,dz);return}if(!opt.blood)return;
  const g=dolls.piece(f,l);f.lost[l]=true;if(!g)return;g.children[0].material=remains.paint(g.children[0].material);scene.add(g);const p=g.position,k=Math.min(9,BLOW.push);gibs.push({g,own:g.userData.own,meat:g.userData.dir,v:V(dx*k*.55+R(-1.6,1.6),R(2.4,4.6)+k*.12,dz*k*.55+R(-1.6,1.6)),ax:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),w:R(5,13),t:14,low:l==="head"?.12:.07});trimGibs();
  gore(p.x,p.y,p.z,dx,dz,TOUCH?24:64);sound("splat",p.x,p.z);sound("crack",p.x,p.z);if(!hush)label(l==="head"?"Head off":l[0]==="a"?"Arm off":"Leg off",p.x,p.y+.9,p.z,"pop");if(f.rag)dolls.stump(f,l)}
function trimGibs(){while(gibs.length>(TOUCH?26:110)){const o=gibs.shift();scene.remove(o.g);o.own?.dispose()}}
// Fire: what a jet touches, and what a patch of flame does to whatever it is sitting on
const jd=V(),jo=V();
const fireHook={move:fly,
  jet(j,x,y,z){jo.set(j.x,j.y,j.z);jd.set(x-j.x,y-j.y,z-j.z);const L=jd.length();if(L<1e-4)return false;jd.divideScalar(L);const wide=.35+j.t*1.3;
    for(const f of foes)if(f.on&&!f.dead&&Math.hypot(f.x-x,(f.y||0)+1.1*(f.k||1)-y,f.z-z)<wide+.75*(f.k||1)){f.burn=Math.max(f.burn||0,5);BLOW.push=1.6;BLOW.cut=0;hurtFoe(f,3.2*guns[9].boost,jd.x*.4,jd.z*.4,null,false,jo);BLOW.cut=1;if(Math.random()<.25)return true}
    for(const c of cars)if(!c.dead&&!c.fuse&&Math.hypot(c.x-x,c.y+.8-y,c.z-z)<wide+1.2&&(c.cook=(c.cook||0)+.05)>1.1){c.cook=0;hitCar(c,jd.x,jd.z,3,true)}
    const w=rayChunks(jo,jd,L+.1);if(w.i>=0){const c=C[w.i];arms.ignite(jo.x+jd.x*w.t,jo.y+jd.y*w.t,jo.z+jd.z*w.t,c,R(5,8),.9);return true}if(y<.08){arms.ignite(x,.04,z,null,R(3.5,6),1.1);return true}return false},
  burn(f){const c=f.c;if(c?.alive){const soft=c.kind===K.siding||c.kind===K.shingle||c.kind===K.plain;c.hp-=soft?.34:c.kind===K.glass?.3:.05;if(soft&&f.t<f.life*.8&&Math.random()<.22){const near2=c.nb.filter(i=>C[i].alive);if(near2.length){const n=C[pick(near2)];arms.ignite(n.x+R(-.4,.4),n.y+n.hy*.4,n.z+R(-.4,.4),n,R(4,7),.9)}}if(c.hp<=0)breakChunk(C.indexOf(c),R(-1,1),.5,R(-1,1))}
    for(const e of foes)if(e.on&&!e.dead&&e.y<2&&Math.hypot(e.x-f.x,e.z-f.z)<1.3)e.burn=Math.max(e.burn||0,2.5);if(!driving&&f.y<man.y+1.5&&Math.hypot(man.x-f.x,man.z-f.z)<.9)hurtMe(4,f.x,f.z)}};
function burning(f,dt){ // anyone set alight keeps burning for a few seconds
  f.burn-=dt;const k=(f.k||1),h=f.rag?.4:1.7*k;for(let m=dt*(TOUCH?12:30);m>0;m--)if(Math.random()<m)flame(f.x+R(-.28,.28)*k,(f.y||0)+R(.1,h),f.z+R(-.28,.28)*k,.5*k,2.8);if(Math.random()<dt*7)puff(f.x,(f.y||0)+h+.4,f.z,R(-.3,.3),2,R(-.3,.3),.5*k,1,1.4,0x201c1a,.4);
  if(!f.dead&&(f.sear=(f.sear||0)-dt)<0){f.sear=.35;BLOW.push=1.4;BLOW.cut=0;f.hp-=0;hurtFoe(f,(f.human?9:7)*guns[9].boost,R(-.3,.3),R(-.3,.3),null,false,null,true);BLOW.cut=1}}
// Never leave you inside something: a unit you built, a wall that was just rebuilt, a respawn point that is taken.
function clearSpot(x,z,y=0){if(!solid(x,z,y,.36))return[x,z];for(let d=.5;d<14;d+=.5)for(let i=0;i<16;i++){const a=i/16*6.283,u=inX(x+Math.sin(a)*d),v=inZ(z+Math.cos(a)*d);if(!solid(u,v,y,.45))return[u,v]}return[0,-31]}
let safeT=0,hurtT=0,hurtN=0;
// Opt-in only. Sweep the same walking envelope as solid() above its step lip.
// Native floors, door passages, moving site blockers and camera remain authoritative.
let walkCarry=0,walkSolver=null;
if(new URLSearchParams(location.search).get("walk")==="rapier"){
  const status=document.body.dataset;
  status.walk="loading";
  import("./inspection/physicsLoader.js").then(m=>m.loadRapierModule()).then(R=>{
    if(R.version()!=="0.19.3")throw Error("Unexpected walking backend");
    const agent=new R.Cuboid(.36,.599,.36),still={x:0,y:0,z:0},q={...still,w:1};
    walkSolver=(x,z,dx,dz)=>{
      const y=man.y,origin={x,y:y+1.1,z},delta={x:dx,y:0,z:dz};
      let fraction=1;
      near(x,z,.46+Math.abs(dx)+Math.abs(dz),b=>{
        if(b.y+b.hy<=y+.5||b.y-b.hy>=y+1.7||
           Math.abs(b.x-x)>b.hx+.37+Math.abs(dx)||Math.abs(b.z-z)>b.hz+.37+Math.abs(dz)||
           (b.mark&&doors.pass(b,x+dx,z+dz)))return;
        const wall=new R.Cuboid(b.hx,b.hy,b.hz);
        const hit=agent.castShape(origin,q,delta,wall,b,q,still,.001,1,false);
        if(hit&&hit.normal1.x*dx+hit.normal1.z*dz>1e-6)
          fraction=Math.min(fraction,Math.max(0,hit.time_of_impact));
      });
      if(!Number.isFinite(fraction))throw Error("Invalid sweep");
      return fraction;
    };
    status.walk="rapier";
  }).catch(()=>{status.walk="native"});
}
function walkArchitect(dt,mx,mz){
  if(!walkSolver||!(mode==="free"||mode==="camp"&&camp?.engineer)||
      man.air||keys.Space||tJump||!dt||(!mx&&!mz)){walkCarry=0;return false}
  const tick=1/120,dx=mx*tick/dt,dz=mz*tick/dt;
  let x=man.x,z=man.z;
  walkCarry+=Math.min(dt,.1);
  try{
    while(walkCarry>=tick){
      walkCarry-=tick;
      if(dx){const nx=inX(x+dx*walkSolver(x,z,dx,0));if(!solid(nx,z,man.y,.36))x=nx}
      if(dz){const nz=inZ(z+dz*walkSolver(x,z,0,dz));if(!solid(x,nz,man.y,.36))z=nz}
    }
  }catch{walkSolver=null;walkCarry=0;document.body.dataset.walk="native";return false}
  man.x=x;man.z=z;return true;
}
function stepMan(dt){
  if(solid(man.x,man.z,man.y,.3))[man.x,man.z]=clearSpot(man.x,man.z,man.y);
  const a=axis(),sp=footRate*(keys.ShiftLeft||a.l>.98&&TOUCH?7.4:5)*(a.l?1:0)*(camp?.engineer?1.1:guns[gi2].move||1)*(1+(guns[gi2].w?.speed||0)/100)*(1-.35*man.aim),s=Math.sin(man.yaw),c=Math.cos(man.yaw);let mx=(-s*a.y+c*a.x)*sp*dt,mz=(-c*a.y-s*a.x)*sp*dt;
  if(!walkArchitect(dt,mx,mz)){
  if(!solid(man.x+mx,man.z,man.y,.36))man.x+=mx;if(!solid(man.x,man.z+mz,man.y,.36))man.z+=mz;man.x=inX(man.x);man.z=inZ(man.z);
  }
  let floor=doors.floor(man.x,man.z);if(floor>man.y+.7)floor=0;{const h=rubble.height(man.x,man.z);if(h>floor&&h<man.y+1.1)floor=h}near(man.x,man.z,.4,k=>{const top=k.y+k.hy;if(!(k.mark&&doors.pass(k,man.x,man.z))&&top<=man.y+.55&&top>floor&&Math.abs(k.x-man.x)<k.hx+.25&&Math.abs(k.z-man.z)<k.hz+.25)floor=top});
  if((keys.Space||tJump)&&man.y<=floor+.02&&man.vy<=0){man.vy=6.6;tJump=false}
  man.vy-=18*dt;man.y+=man.vy*dt;if(man.vy>0&&solid(man.x,man.z,man.y+.2,.3,1.7,1.1))man.vy=0;man.air=man.y>floor+.05;if(man.y<=floor){if(man.y<floor-.02)man.y=Math.min(floor,man.y+6*dt+Math.abs(man.vy*dt));else man.y=floor;man.vy=0}
  man.mx=mx/dt||0;man.mz=mz/dt||0;man.moving=Math.hypot(mx,mz)>.01;man.bob+=Math.hypot(mx,mz)*1.9;{const w=guns[gi2].w,low=w&&man.hp<33&&w.special.has("laststand");if(TT-man.last>4||low)man.hp=Math.min(100,man.hp+dt*9*(w?1+w.regen/100:1)*(low?TT-man.last>4?5:1.6:1))}if(streakT>0&&(streakT-=dt)<=0)streak=0;
  if(man.rel>0&&(man.rel-=dt)<=0)guns[gi2].ammo=guns[gi2].mag;
  if(firing&&!camp?.engineer&&(guns[gi2].auto||!man.held)){fire();man.held=true}if(!firing)man.held=false;
  man.kick*=Math.exp(-dt*13);const want=aiming&&!camp?.engineer&&man.rel<=0&&!STILL_AIM?1:0;man.aim+=(want-man.aim)*(1-Math.exp(-dt*14));man.bloom=(man.bloom||0)*Math.exp(-dt*(firing?1.6:6));
  if(man.climb>0){const back=man.climb*(1-Math.exp(-dt*(firing?2.2:7)));man.climb-=back;man.pitch=clamp(man.pitch-back,-1.45,1.45)}
  const g=guns[gi2],at=g.at||[.21,-.215,-.42],e=man.aim*man.aim*(3-2*man.aim),to=g.aim||[0,-(g.sight||.08)-.012],shove2=(g.kick?.[2]||.05)*man.kick,rel=man.rel>0?Math.sin(Math.min(1,man.rel/.45,(g.re-man.rel)/.35)*1.57):0,calm=1-.8*e,lag=man.lag=(man.lag||0)+((man.sway||0)-(man.lag||0))*(1-Math.exp(-dt*9));man.sway*=Math.exp(-dt*8);
  hand.position.set(at[0]+(to[0]-at[0])*e+(Math.sin(man.bob)*.012-lag*.05)*calm,at[1]+(to[1]-at[1])*e+Math.abs(Math.cos(man.bob))*.014*calm-rel*.035+Math.sin(TT*1.7)*.0022*calm,at[2]+shove2*(1-.35*e));
  arms.grasp(g,man.rel>0?1-man.rel/g.re:0,!!camp?.engineer||hero.active());
  hand.rotation.set((g.kick?.[0]||.01)*5.5*man.kick*(1-.6*e)+rel*.2,.03*(1-e)-lag*.05*calm,(man.twist||0)*.028*man.kick+rel*.42);
}
let aiming=false;const STILL_AIM=false;
function swapGun(i){if(driving)return;if(camp?.engineer){camp.pickTool(i);rack();return}gi2=(i+guns.length)%guns.length;man.rel=0;man.bloom=0;cool=.3;fetchGun(guns[gi2]);showGun();rack();sound("reload")}
// Guns load after the game is playable; on a phone each one loads the first time it is picked.
function fetchGun(g){if(g.node||g.wait)return g.wait;return g.wait=L.loadAsync("cast/"+g.file+".glb").then(m=>{g.node=arms.place(g,m.scene);g.node.visible=guns[gi2]===g&&!camp?.engineer;hand.add(g.node)}).catch(()=>{g.wait=null;scenery.failed.push(g.file)})}
function showGun(){guns.forEach((g,k)=>{if(g.node)g.node.visible=k===gi2&&!camp?.engineer})}
let rackT=0;const rackEl=document.createElement("ol");rackEl.id="rack";rackEl.setAttribute("aria-label","Weapons");let rackOf="";function fillRack(){const tools=!!camp?.engineer,k=tools?"t":"g";if(k===rackOf)return;rackOf=k;rackEl.replaceChildren(...(tools?TOOLS:guns).map((g,i)=>{const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.tabIndex=-1;b.innerHTML="<i>"+(i+1)%10+"</i>"+g.name+(g.cost?"<s>"+money(g.cost)+"</s>":"");b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();swapGun(i)});li.append(b);return li}))}
$("hud").append(rackEl);
function rack(){fillRack();const at=camp?.engineer?camp.state.tool:gi2;[...rackEl.children].forEach((e,i)=>e.className=i===at?"now":"");rackEl.classList.add("open");clearTimeout(rackT);rackT=setTimeout(()=>rackEl.classList.remove("open"),2600)}
// In and out of whatever is nearest: the dozer, the armored vehicle, the helicopter, or somebody's parked car.
function getOut(force){
  walkCarry=0;
  if(mode!=="free"&&mode!=="camp"&&!force)return;
  if(driving){const v=seat;if(v!==dozer&&!vehicles.leave(force))return;stepOut(v)}
  else{const v=vehicles?.nearest(),q=Math.hypot(man.x-dozer.x,man.z-dozer.z),near=q<6&&(!v||q<Math.hypot(v.x-man.x,v.z-man.z)+1);if(v&&!near){vehicles.enter(v);seat=v}else{if(q>6&&!force)return say("Nothing to drive here. Walk up to a vehicle");seat=dozer}driving=true;camYaw=0;firing=false}
  hand.visible=!driving;$("tSwap").textContent=driving?"Get out":"Drive";tips();
}
function stepOut(v){const w=v===dozer?3.4:v.id?3.6:2.1;driving=false;seat=dozer;dozer.v=0;[man.x,man.z]=clearSpot(inX(v.x+Math.cos(v.ry)*w),inZ(v.z-Math.sin(v.ry)*w));man.y=v.id==="heli"?Math.max(0,v.floor||0):0;man.vy=0;man.yaw=v.ry+Math.PI;man.pitch=0;hand.visible=true;$("tSwap").textContent="Drive";tips()}
// Blown out of a wreck: hurt, on your feet, a moment to get clear.
function thrown(){man.vy=5;safeT=TT+1.6;man.hp=Math.max(25,man.hp-35);$("hurt").style.opacity=.9;say("You got out alive")}
function hurtMe(n,x,z,boom){if(!run||!(n>0)||!driving&&TT<safeT)return;
  if(geared&&!driving){const w=guns[gi2].w;n*=threat*100/w.maxhp*(1-w.armor/100);if(boom)n*=(1-w.flak/100)*(w.special.has("bulwark")?.5:1);if(man.hp<33&&w.special.has("laststand"))n*=.67}
  // However many are shooting, you lose at most 34 health a second.
  if(driving&&seat!==dozer){vehicles.hurt(n);sound("hurt");sparks(x===undefined?seat.x:lerp(seat.x,x,.12),(seat.y||0)+1.6,z===undefined?seat.z:lerp(seat.z,z,.12),TOUCH?3:7);if(n>=12)shake=Math.max(shake,.12);return}
  if(!driving){if(TT-hurtT>1){hurtT=TT;hurtN=0}n=Math.min(n,34-hurtN);if(n<=0)return;hurtN+=n}
  sound("hurt");
  if(driving){dozer.hp-=n*.5;sparks(dozer.x,2,dozer.z,6)}else{man.hp-=n;man.last=TT;$("hurt").style.opacity=Math.min(1,.35+n/50)}if(n>=12)shake=Math.max(shake,.12);if(who().hp<=0){if(!driving&&geared){if(guns[gi2].w.special.has("wind")&&TT>windT){windT=TT+60;man.hp=50;safeT=TT+1.5;say("Second wind");return}gear.note("downs")}if(!driving)safeT=TT+3;if(mode==="camp"&&!driving){who().hp=100;const[u,v]=clearSpot(3,-46);Object.assign(man,{x:u,z:v,y:0,vy:0});camp.hit()}else if(mode==="free"||mode==="camp"){who().hp=100;say("Patched up. Try that again.")}else over(driving?"The dozer is wrecked":"You're down")}}

// ---------------------------------------------------------------- enemies
const foes=[],gibs=[];// Who can turn up. "human" bleeds (Blood on), everything else sheds parts and oil.
const HPS={raider:62,rusher:78,rocketeer:70,agent:88,robot:210,gunner:420,marksman:110,drone:46,bomber:95,stalker:80,hound:120,mite:18,sprinter:125,rioter:48,pyro:120,riot:360,scrap:190,boss:1500,tank:1000},SIZE={boss:1.75,sprinter:1.05,marksman:1.12,gunner:1.22,riot:1.08,scrap:1.05,tank:3.2},LM={boss:5.5,sprinter:.62,marksman:.6,gunner:1.8,tank:5,raider:.8,rusher:.9,rocketeer:.8,agent:.95,rioter:.8,pyro:1,riot:1.7,scrap:.7},BOT={robot:"breaker",gunner:"breaker",sprinter:"sprinter",marksman:"sprinter",riot:"bot-riot",scrap:"bot-scrap",boss:"overlord"},
  HUMAN={raider:{gun:"gun-ak47-lite",k:.47,tint:0x8a4a3c},rusher:{gun:"gun-shotgun",k:1,tint:0xa08048},rocketeer:{gun:"gun-launcher",k:.62,tint:0x5f7548},agent:{gun:"gun-m4-lite",k:.44,bodies:["foe-agent-a","foe-agent-b"]},pyro:{gun:"gun-flame-lite",k:.5,bodies:["foe-pyro"]},rioter:{tint:0x15161b,mask:true}},
  SPEED={rioter:5.1,pyro:3.1,riot:2.7,scrap:4,raider:3.6,rusher:4.7,rocketeer:3,agent:4,robot:1.9,gunner:1.45,marksman:3,drone:6,bomber:4.4,stalker:6.4,hound:7.4,mite:7,sprinter:6,boss:2.5,tank:3.3},KEEP={rioter:1.35,pyro:5.5,riot:2.1,scrap:1.7,raider:11,rusher:4.5,rocketeer:20,agent:14,robot:7,gunner:12,marksman:34,drone:9,bomber:2,stalker:1.6,hound:1.7,mite:1,sprinter:1.5,boss:4,tank:15},
  RANGE={rioter:2.2,pyro:9,riot:3.1,scrap:2.7,raider:30,rusher:9,rocketeer:44,agent:36,robot:24,gunner:32,marksman:60,drone:26,bomber:4.5,stalker:2.8,hound:2.9,mite:1.7,sprinter:2.6,boss:42,tank:50},WORTH={rioter:3000,pyro:12000,riot:22000,scrap:11000,raider:4000,rusher:5000,rocketeer:7000,agent:6000,robot:15000,gunner:24000,marksman:12000,drone:5000,bomber:9000,stalker:7000,hound:9000,mite:1200,sprinter:9000,boss:400000,tank:250000},
  FLY=new Set(["drone","bomber"]),PETS=new Set(["stalker","hound","mite"]),MANY=TOUCH?{raider:5,rioter:6,rusher:2,rocketeer:2,agent:4,pyro:2,riot:2,scrap:2,robot:3,gunner:2,marksman:2,sprinter:4,boss:1,tank:1,drone:4,bomber:2,stalker:3,hound:2,mite:6}:{raider:10,rioter:15,rusher:4,rocketeer:3,agent:8,pyro:3,riot:3,scrap:4,robot:4,gunner:3,marksman:3,sprinter:5,boss:1,tank:1,drone:6,bomber:3,stalker:4,hound:4,mite:14},CROWD=TOUCH?11:22,
  // Everyone who may come, by how rough things are (1 calm to 6 everything). Squads stick to one kind.
  ROSTER=[["raider",1,4,3],["rioter",1,3,4],["agent",1,3,3],["scrap",2,3,2],["pyro",2,3,1],["riot",3,3,1],["drone",1,2,2],["mite",1,2,5],["rusher",2,3,2],["sprinter",2,3,2],["hound",2,3,2],["robot",2,3,1],["stalker",3,3,2],["rocketeer",3,2,1],["bomber",3,2,1],["marksman",3,2,1],["gunner",4,3,1]];
// A squad list for one attack: every kind that is due at this level appears before any repeats.
function squads(level,total){const kinds=ROSTER.filter(k=>k[1]<=level&&foes.some(f=>f.type===k[0])),q=[],left={...MANY};let bag=[];while(q.length<total){if(!bag.length)bag=kinds.filter(k=>left[k[0]]>0).sort(()=>Math.random()-.5);if(!bag.length)break;const k=bag.shift(),n=Math.min(k[3],left[k[0]],total-q.length);left[k[0]]-=n;for(let i=0;i<n;i++)q.push(k[0])}return q}
const limbHP={armL:45,armR:45,legL:60,legR:60,head:55},limbsOf=f=>f.type==="tank"?["turret"]:Object.keys(limbHP);
// New clothes for the same man: skin stays skin, the uniform and cap take the color.
const wardrobe={};
function outfit(map,key,tint,mask){if(wardrobe[key])return wardrobe[key];const im=map.image,c=document.createElement("canvas");c.width=im.width;c.height=im.height;const g=c.getContext("2d");g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data,T=[tint>>16&255,tint>>8&255,tint&255];
  for(let i=0;i<p.length;i+=4){const a=p[i],b=p[i+1],e=p[i+2],skin=mask?0:clamp((a-e*1.18-8)/22,0,1),l=(a*.3+b*.55+e*.15)/255;for(let k=0;k<3;k++){const dyed=l>.45?p[i+k]*(.55+.45*T[k]/255):Math.min(255,T[k]*(l*2.5+.02));p[i+k]=lerp(dyed,p[i+k],skin)}}
  g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=map.flipY;t.colorSpace=map.colorSpace;t.wrapS=map.wrapS;t.wrapT=map.wrapT;t.anisotropy=map.anisotropy;return wardrobe[key]=t}
// A protester's hands: a pocket knife in the right, an angry sign on a stick in the left. No guns.
let bottle=null;function riotKit(g){bottle??=merged([[new THREE.BoxGeometry(.026,.115,.034),0x5a1f1a],[new THREE.BoxGeometry(.03,.014,.038).translate(0,.06,0),0xb9b2a0],[new THREE.BoxGeometry(.007,.1,.026).translate(0,.115,0),0xdfe5ea],[new THREE.ConeGeometry(.0165,.045,4).rotateY(.785).scale(.3,1,1.1).translate(0,.187,0),0xdfe5ea]]);const b=new THREE.Mesh(bottle,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.75}));b.name="knife";b.scale.setScalar(1.25);b.position.set(.1,0,.1);g.add(b);
  const n=riotKit.n=(riotKit.n??-1)+1,s=new THREE.Group(),card=new THREE.PlaneGeometry(.74,.46),u=card.attributes.uv,c=SIGNS.length+n%RAGE.length;for(let i=0;i<4;i++)u.setXY(i,(c%SC+u.getX(i))/SC,1-((c/SC|0)+1-u.getY(i))/SR);
  const face=new THREE.Mesh(card,new THREE.MeshStandardMaterial({map:board(),roughness:.85})),back=new THREE.Mesh(new THREE.BoxGeometry(.76,.48,.012),new THREE.MeshStandardMaterial({color:0xb99a6b,roughness:.9})),pole=new THREE.Mesh(new THREE.BoxGeometry(.035,1.25,.03),back.material);face.position.set(0,.72,.02);back.position.set(0,.72,.01);pole.position.set(0,.12,-.012);s.add(face,back,pole);s.rotation.set(-.12,Math.PI,.14);s.position.set(-.56,.12,-.12);g.add(s)}
// The four-legged robot came as one solid piece, so its legs are swung in the shader: opposite corners step together.
function trot(m,f){const u={leg:f.leg,go:f.go};m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader="uniform float leg,go;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    {float w=smoothstep(.78,.34,transformed.y)*smoothstep(.1,.2,abs(transformed.x)),front=step(0.,transformed.z),ph=leg+3.1416*abs(front-step(0.,transformed.x)),sw=sin(ph)*.5*go*w,hz=front>.5?.62:-.62;
    vec2 q=vec2(transformed.z-hz,transformed.y-.8);transformed.z=hz+q.x*cos(sw)-q.y*sin(sw);transformed.y=.8+q.x*sin(sw)+q.y*cos(sw)+max(0.,cos(ph))*.16*go*w;}`)};m.customProgramCacheKey=()=>"trot";return m}
const gltf={},remains=createRemains({THREE,scene,touch:TOUCH,puff});
function newFoe(type,file){
  const f={type,on:false,node:new THREE.Group(),x:0,y:0,z:0,ry:0};f.node.visible=false;scene.add(f.node);
  f.human=!!HUMAN[type];f.pet=PETS.has(type);f.fly=FLY.has(type);if(f.human){const H=HUMAN[type],src=gltf[file||"lite-security"],b=clone(src.scene);f.body=b;f.node.add(b);b.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(!file)o.material.map=outfit(o.material.map,type,H.tint,H.mask);else o.material.envMapIntensity=.7;f.rot=remains.rotting(o.material);o.frustumCulled=false;o.castShadow=true}if(o.isBone&&/RightHand$/.test(o.name))f.hand=o;if(o.isBone)(f.bones??={})[o.name.replace(/^mixamorig[:_]?/,"")]=o});f.mix=new THREE.AnimationMixer(b);[f.wa,f.ra]=src.animations.map(a=>{const c=f.mix.clipAction(a);c.play();return c});f.gait=R(1);f.mvs=0;f.gun=new THREE.Group();if(type==="rioter")riotKit(f.gun);else{const g=gltf[H.gun].scene.clone();g.scale.setScalar(H.k);if(type==="raider"||type==="agent"||type==="pyro")g.rotation.y=-Math.PI/2;g.position.set(0,-.03,-.12);g.traverse(o=>{if(o.isMesh)o.castShadow=true});f.gun.add(g)}f.node.add(f.gun)}
  if(BOT[type]){const b=gltf[BOT[type]].scene.clone(true);b.scale.setScalar(SIZE[type]||1);f.body=b;f.node.add(b);f.p={};for(const n of["torso","head","armL","armR","foreL","foreR","legL","legR","shinL","shinR"]){f.p[n]=b.getObjectByName(n);f.p[n].userData.home=f.p[n].position.clone()}b.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  if(type==="tank"){const b=f.body=gltf.tank.scene.clone(true);b.scale.setScalar(SIZE.tank);f.node.add(b);const t=b.getObjectByName("turret");t.userData.home=t.position.clone();f.p={turret:t};b.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  if(type==="marksman"){f.body.traverse(o=>{if(o.isMesh){const m=o.material=o.material.clone();m.onBeforeCompile=gltf.sprinter.scene.getObjectByProperty("isMesh",true).material.onBeforeCompile;m.color.set(0xe9dcc4).multiplyScalar(2.1)}});const g=gltf["gun-m240-lite"].scene.clone();g.scale.setScalar(.62);g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,1,0),V(0,0,1),V(1,0,0)));g.position.set(0,-.42,.07);f.p.foreR.add(g);const m=f.beam=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,5,1,true).translate(0,.5,0).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xff2a18,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}));m.frustumCulled=false;m.visible=false;scene.add(m)}
  if(type==="hound"){f.leg={value:0};f.go={value:0};f.body=gltf["lite-stalker"].scene.clone();f.body.traverse(o=>{if(o.isMesh){o.castShadow=!TOUCH;o.material=trot(o.material.clone(),f)}});f.node.add(f.body)}
  if(type==="mite")f.node.add(f.body=new THREE.Group());
  if(f.fly){f.body=gltf["raider-drone"].scene.clone();if(type==="bomber")f.body.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.multiply(col.set(0xff5a48))}});f.body.scale.setScalar(type==="bomber"?1.7:1);f.body.traverse(o=>{if(o.isMesh)o.castShadow=true});f.node.add(f.body)}
  if(type==="stalker"){f.body=gltf["lite-stalker"].scene.clone();f.body.traverse(o=>{if(o.isMesh)o.castShadow=true});f.node.add(f.body)}
  foes.push(f);return f;
}
function spawn(type,x,z,relayOnly=false){
  let f=pick(foes.filter(q=>q.type===type&&!q.on&&(!relayOnly||!q.title)));if(!f){const old=foes.filter(q=>q.type===type&&q.on&&q.rag&&q.dead>1.5);if(!old.length)return;f=old.reduce((a,b)=>a.dead>b.dead?a:b);layDown(f)}dolls.stop(f);victor.forget(f);f.burn=0;f.mount=f.home=null;f.remains=null;if(f.rot)f.rot.value=0;
  Object.assign(f,{on:true,dead:0,hp:HPS[type]*(1+wave*.05)*threat,x,z,y:FLY.has(type)?R(7,11):0,lock:0,vx:0,vz:0,vy:0,t:R(2),cd:R(1.5,3),turn:0,ry:0,ph:R(6),crawl:false,lost:{},limb:type==="tank"?{turret:420}:Object.fromEntries(Object.entries(limbHP).map(([k,v])=>[k,v*(LM[type]||1)])),k:SIZE[type]||1,goal:Math.random()<(mode==="guard"?.6:0)?pick(critical.filter(s=>!s.down))||null:null});
  f.node.visible=true;f.node.rotation.set(0,0,0);f.body.rotation.set(0,0,0);f.body.position.set(0,0,0);if(f.gun)f.gun.visible=true;
  if(f.p)for(const k in f.p){f.p[k].visible=true;f.p[k].rotation.set(0,0,0);f.p[k].position.copy(f.p[k].userData.home)}f.hp0=f.hp;return f;
}
function hitballs(f){
  const s=Math.sin(f.ry),c=Math.cos(f.ry),at=(x,y,z,r,n)=>[f.x+c*x+s*z,f.y+y,f.z-s*x+c*z,r,n];
  if(f.human)return[at(0,1.6,0,.2,"head"),at(0,1.15,0,.36),at(0,.6,0,.34),at(0,.25,0,.28)];
  if(f.fly)return[[f.x,f.y,f.z,f.type==="bomber"?1:.62]];if(f.type==="mite")return[at(0,.3,0,.42)];if(f.pet)return[at(0,.75,0,.6),at(0,.7,.6,.45)];
  if(f.type==="tank"){const o=[at(0,1.25,-1.9,1.25),at(0,1.25,0,1.35),at(0,1.25,1.9,1.25)];if(!f.lost.turret)o.push(at(0,3.05,-.2,1,"turret"),at(0,2.95,1.2,.8,"turret"));return o}
  const k=f.k,at2=(x,y,z,r,n)=>at(x*k,y*k,z*k,r*k,n),o=bot(f,at2);if(f.type==="riot"&&!f.lost.armR&&!f.crawl)for(const[x,y]of[[-.1,1.75],[.2,1.5],[-.3,1.4],[0,1.15],[-.15,.8],[.12,.75]])o.unshift(at2(x,y,.95,.3,"shield"));return o}
function bot(f,at){const y=f.crawl?-.72:0,l=f.lost,o=[at(0,1.6+y,0,.42),at(0,1.15+y,0,.32)];if(!l.head)o.push(at(0,2.05+y,0,.21,"head"));if(!l.armL)o.push(at(.52,1.68+y,0,.22,"armL"),at(.52,1.15+y,.05,.2,"armL"));if(!l.armR)o.push(at(-.52,1.68+y,0,.22,"armR"),at(-.52,1.15+y,.05,.2,"armR"));
  if(!l.legL)o.push(at(.21,.75+y,0,.2,"legL"),at(.21,.35+y,0,.18,"legL"));if(!l.legR)o.push(at(-.21,.75+y,0,.2,"legR"),at(-.21,.35+y,0,.18,"legR"));return o;
}
function sever(f,n,dx,dz){ // robots only
  if(f.lost[n])return;f.lost[n]=true;const src=f.p[n],g=src.clone(true);src.updateWorldMatrix(true,false);const pos=V(),q=new THREE.Quaternion(),sc=V();src.matrixWorld.decompose(pos,q,sc);src.visible=false;g.visible=true;g.position.copy(pos);g.quaternion.copy(q);g.scale.copy(sc);scene.add(g);
  gibs.push({g,v:V(dx*4+R(-2,2),R(3,6),dz*4+R(-2,2)).addScaledVector(V(dx,0,dz),Math.min(7,BLOW.push*.5)),ax:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),w:R(5,12),t:16});trimGibs();
  oil(pos.x,pos.y,pos.z,TOUCH?12:30);sound("clang",f.x,f.z);label(n==="turret"?"Turret off":n==="head"?"Head off":n[0]==="a"?"Arm off":"Leg off",f.x,f.y+2.3,f.z,"pop");if(n[0]==="l")f.crawl=true;cash(2500);
}
function hurtFoe(f,n,dx,dz,part,blast,at,quiet){
  if(!f.on||f.dead)return;if(part==="shield"){part=null;sparks(at?.x??f.x,at?.y??1.2,at?.z??f.z,TOUCH?4:9);sound("ping",f.x,f.z);n*=.1}f.hp-=n;const x=at?at.x:f.x,y=at?at.y:f.y+1.1,z=at?at.z:f.z;f.goal=Math.random()<.4?null:f.goal;const human=f.human;
  if(!quiet&&!(BLOW.cut===0)){if(human){gore(x,y,z,dx,dz,f.hp<=0?TOUCH?24:60:16);sound("splat",f.x,f.z)}else{sparks(x,y,z,TOUCH?4:9);sound("clang",f.x,f.z)}}
  if(f.p){if(part&&f.limb[part]!==undefined&&(f.limb[part]-=n*(f.type==="tank"?1:Math.max(.2,BLOW.cut)))<=0)sever(f,part,dx,dz);if(blast)for(const l of limbsOf(f))if(!f.lost[l]&&Math.random()<n/(190*(LM[f.type]||1)))sever(f,l,dx,dz)}
  // losing a limb puts a raider down
  let off=null;if(human&&opt.blood&&part&&f.limb[part]!==undefined&&(f.limb[part]-=n*BLOW.cut*(part==="head"?.5:1))<=0){off=[part];f.hp=0}if(human&&opt.blood&&blast&&f.hp<=0)off=Object.keys(limbHP).filter(()=>Math.random()<n/230);
  if(f.hp<=0){f.dead=.001;f.vx=dx*4;f.vz=dz*4;f.vy=3;f.fall=pick([-1,1]);stats.kills++;slain(f,blast);const w=guns[gi2].w,v=Math.round(WORTH[f.type]*(w?(1+w.bounty/100)*(w.special.has("dividend")?2:1):1));if(f.beam)f.beam.visible=false;cash(v);if(mode==="camp")camp.earn(v);label((f.title?f.title+" ":"")+"+"+money(v),f.x,f.y+2,f.z,"hit");
    if(f.type==="boss"){say("Overlord destroyed");setTimeout(()=>run&&explode(f.x,2,f.z,8),500)}if(f.type==="tank"){say("Tank destroyed");explode(f.x,1.6,f.z,7);for(let i=1;i<4;i++)setTimeout(()=>run&&explode(f.x+R(-2,2),1.5,f.z+R(-2,2),3.4),i*330)}
    if(f.p){for(const l of limbsOf(f))if(!f.lost[l]&&Math.random()<(f.type==="tank"?.65:blast?.3:.07*BLOW.cut))sever(f,l,dx+R(-1,1),dz+R(-1,1));puff(f.x,1.5,f.z,0,2,0,2,5,.4,0xffa040,1,1);if(f.type!=="tank")oil(f.x,f.y+1.2*f.k,f.z,16)}
    if(f.fly||f.pet)oil(f.x,f.y+.5,f.z,f.type==="mite"?7:20);
    if(human||f.p&&f.type!=="tank"){ // hand the body over to physics, thrown by whatever hit it
      const run2=f.mv?2.2:0,big=human?1:f.type==="boss"?.45:.75;dolls.start(f,{x,y,z,dx,dz,push:(blast?R(6,10)*Math.min(1.4,n/90+.4):BLOW.push)*big,up:blast?R(4.5,7.5)*big:undefined,blast,vx:Math.sin(f.ry)*run2,vz:Math.cos(f.ry)*run2})}
    if(human&&opt.blood){remains.add(f,Math.random()<.5);remains.guts(f.x,f.y+1.1,f.z,dx,dz,(blast?R(7,14):off?R(4,8):R(1,4))*(TOUCH?.4:1)|0,blast?1.3:.8)}
    if(off)off.forEach((l,i)=>takeOff(f,l,dx,dz,i>0||blast));
    if(human&&opt.blood)setTimeout(()=>{if(run&&f.rag){stain(f.x,f.z,1.7,0x5e0204);stain(f.x+R(-.5,.5),f.z+R(-.5,.5),1.1,0x6a0205)}},900);
    if(f.gun){f.node.updateWorldMatrix(true,true);const g=f.gun.clone(true);g.position.set(f.x-Math.cos(f.ry)*.17,1.24,f.z+Math.sin(f.ry)*.17);g.rotation.set(0,f.ry+Math.PI,0);scene.add(g);gibs.push({g,hard:true,v:V(dx*2+R(-1,1),R(1.5,3),dz*2+R(-1,1)),ax:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),w:R(3,8),t:12,low:.05});trimGibs();f.gun.visible=false}}
}
const dolls=createRagdolls({THREE,scene,near,touch:TOUCH,fx:{thud:(x,z,k,metal)=>{dust(x,.1,z,TOUCH?1:3,.5*k);sound(metal?"clang":"thud",x,z)},spurt:(x,y,z,vx,vy,vz)=>{if(opt.blood)puff(x,y,z,vx*1.4+R(-.4,.4),vy*1.6+R(.2,1.2),vz*1.4+R(-.4,.4),R(.04,.1),0,1.4,pick([0x8a0508,0x6a0205]),1,-1,13,Math.random()<.4?"blood":0)}}});
const eye=V(),fd=V();
// A body lies there as itself for a while, so it can still be shot at. When its place is needed for someone new it is
// frozen where it lies and stays as part of the ground.
function layDown(f){if(f.rag&&!(f.remains?.f===f&&!f.remains.keep))remains.lay(f);if(f.remains?.f===f)f.remains.f=null;dolls.stop(f);f.burn=0;f.on=f.node.visible=false}
function tidy(){const q=foes.filter(f=>f.on&&f.rag&&f.dead>5&&!(f.remains?.f===f&&!f.remains.keep));if(q.length>(TOUCH?4:14))layDown(q.reduce((a,b)=>a.dead>b.dead?a:b))}
function stepFoe(f,dt){
  f.t+=dt;const n=f.node,me=who(),my=driving?(seat.y||0)+1.6:man.y+1.35,high=driving&&(seat.y||0)>2.6;if(f.burn>0){burning(f,dt);if(!f.on)return}
  if(f.dead&&f.rag){f.dead+=dt;dolls.step(f,dt);if(f.remains?.f===f&&!f.remains.keep){const k=(f.remains.t-ROT.start)/(ROT.end-ROT.start);f.rot.value=clamp(k,0,1);if(k>=1){f.remains.f=null;dolls.stop(f);f.on=n.visible=false;return}}return}
  if(f.dead){f.dead+=dt;const big=f.fly;f.vy-=16*dt;f.y=Math.max(0,f.y+f.vy*dt);f.x+=f.vx*dt;f.z+=f.vz*dt;f.vx*=Math.exp(-dt*3);f.vz*=Math.exp(-dt*3);
    if(f.type==="tank"){n.position.set(f.x,0,f.z);if(Math.random()<dt*22)puff(f.x+R(-1.4,1.4),1.8,f.z+R(-1.4,1.4),0,R(2,4),0,1.1,1.4,1.7,0x1d1a18,.6);if(Math.random()<dt*26)puff(f.x+R(-1.2,1.2),1.8,f.z+R(-1.2,1.2),0,R(1,3),0,.9,-.4,.5,0xff7a20,.9,1);if(f.dead>16){remains.lay(f);f.on=n.visible=false}return}
    if(big){n.rotation.x+=dt*5;n.rotation.z+=dt*4;if(f.y<=.1){explode(f.x,.4,f.z,f.type==="bomber"?4.6:2.6);f.on=n.visible=false;return}}else{const k=Math.min(1,f.dead*2.6);n.rotation.set(0,f.ry,0);f.body.rotation.x=-f.fall*k*k*1.5;f.body.position.y=k*.16;if(f.crawl)f.body.position.y=(-.72+k*.2)*f.k}
    n.position.set(f.x,f.y-(f.type==="hound"?0:Math.max(0,f.dead-9)*.4),f.z);if(f.dead>(f.type==="hound"?6:11)){if(f.type==="hound")remains.lay(f);f.on=n.visible=false}return}
  if(mode==="guard"&&f.t>40&&Math.hypot(me.x-f.x,me.z-f.z)>34&&f.type!=="boss"&&f.type!=="tank"){f.t=0;const x=R(-50,50);if(!solid(x,-37,0,1)){f.x=x;f.z=-37}} // never leave a straggler lost in town
  let tx=me.x,tz=me.z,ty=my;const pd=Math.hypot(me.x-f.x,me.z-f.z);let g=f.goal&&!f.goal.down&&pd>13?f.goal:null;if(g){tx=clamp(f.x,g.x-(g.w||11),g.x+(g.w||11));tz=g.z+(g.unit?1.4:6);ty=g.unit?1.2:3}
  const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz)||1,want=Math.atan2(dx,dz);
  if(f.mount){const c=f.mount;if(c.dead||!c.ride){f.mount=null;f.y=0;if(c.dead){hurtFoe(f,9999,R(-1,1),R(-1,1),null,true);return}}else{f.x=c.x-Math.sin(c.ry)*.35;f.z=c.z-Math.cos(c.ry)*.35;f.y=(c.high||1.5)*.72}}
  const speed=(f.mount?0:1)*(f.lost.turret?6:SPEED[f.type])*(f.crawl?.42:1),keep=(f.lost.turret?1:f.type==="robot"&&g?3:KEEP[f.type])*(g&&f.human?1.3:1);
  let h=want;if(f.fly){const w=d>keep?1:-.3;f.vx+=(dx/d*speed*w+Math.cos(want)*3*Math.sin(f.t*.6+f.ph)-f.vx)*dt*1.6;f.vz+=(dz/d*speed*w-Math.sin(want)*3*Math.sin(f.t*.6+f.ph)-f.vz)*dt*1.6;f.x+=f.vx*dt;f.z+=f.vz*dt;f.y+=((f.type==="bomber"?7.5:g?6:5)+Math.sin(f.t*1.3+f.ph)*1.2-f.y)*dt;if(solid(f.x,f.z,f.y-.4,.6,.8,0))f.y+=dt*7}
  else if(f.type==="tank"){ // drives straight through whatever is in the way
    const a=Math.atan2(Math.sin(want-f.ry),Math.cos(want-f.ry));f.mv=d>keep?1:0;f.head=f.ry+clamp(a,-dt*1.1,dt*1.1);f.ry=f.head;if(f.mv&&Math.abs(a)<1){const s=Math.sin(f.ry),c=Math.cos(f.ry);f.x=inX(f.x+s*speed*dt);f.z=inZ(f.z+c*speed*dt);duringEnemy=true;near(f.x,f.z,3.6,(k,i)=>{if(k.y-k.hy>2.6||k.y+k.hy<.42)return;const u=k.x-f.x,v=k.z-f.z,fw=u*s+v*c,sd=u*c-v*s,e=Math.min(.7,k.hx);if(fw<3.2+e&&fw>-1&&Math.abs(sd)<1.9+e)breakChunk(i,s*4,R(1,3),c*4,false)});duringEnemy=false;
      for(const p of props)if(!p.down&&Math.hypot(p.x-f.x,p.z-f.z)<2.8)hitProp(p,s*4,c*4,4,false);for(const k of cars)if(Math.hypot(k.x-f.x-s*2,k.z-f.z-c*2)<2.4)hitCar(k,s,c,5,false,"foe");f.tr=(f.tr||0)+speed*dt;if(f.tr>.62){f.tr=0;for(const q of[-1.55,1.55])tread(f.x+c*q,f.z-s*q,0x1c1712,f.ry)}if(f.lost.turret&&pd<4&&TT-(f.ram||0)>1){f.ram=TT;hurtMe(26,f.x,f.z)}}
    const t=f.p.turret,ta=Math.atan2(me.x-f.x,me.z-f.z),q=g&&!(pd<30)?want:ta,e=Math.atan2(Math.sin(q-f.ry-t.rotation.y),Math.cos(q-f.ry-t.rotation.y));t.rotation.y+=clamp(e,-dt*1.3,dt*1.3);f.lay=Math.abs(e)}
  else if(d>keep){f.turn-=dt;if(f.turn<=0){f.turn=.35;let ok=false;for(const a of[0,.6,-.6,1.2,-1.2,1.9,-1.9,2.7]){const b=want+a*(f.ph>3?1:-1);if(!solid(f.x+Math.sin(b)*1.5,f.z+Math.cos(b)*1.5,0,.45)){f.head=b;ok=true;break}}if(!ok)f.head=want}
    h=f.head??want;const mx=Math.sin(h)*speed*dt,mz=Math.cos(h)*speed*dt,k=solid(f.x+mx,f.z+mz,0,.42);
    if(!k){f.x+=mx;f.z+=mz}else if(f.type==="robot"||f.type==="gunner"||f.type==="boss"){duringEnemy=true;const i=C.indexOf(k);if(i<0){f.turn=0;duringEnemy=false}else if((k.hp-=dt*(f.type==="boss"?16:3))<=0)breakChunk(i,mx*60,2,mz*60,false);duringEnemy=false}else f.turn=0;f.mv=1}else f.mv=0;
  if(f.type!=="tank"){const da=Math.atan2(Math.sin((d>keep?h:want)-f.ry),Math.cos((d>keep?h:want)-f.ry));f.ry+=clamp(da,-dt*5,dt*5)}
  for(const o of foes)if(o!==f&&o.on&&!o.dead&&!o.fly&&!f.fly&&f.type!=="tank"){const ax=f.x-o.x,az=f.z-o.z,q=Math.hypot(ax,az);if(q<1.1&&q>.01){f.x+=ax/q*dt*2;f.z+=az/q*dt*2}}
  // attack
  f.cd-=dt;const armed=!(f.p&&f.lost.armR);const range=f.lost.turret||high&&RANGE[f.type]<5?0:RANGE[f.type];if(f.beam&&f.lock<=0)f.beam.visible=false;
  if(f.cd<=0&&d<range+(g?6:0)){eye.set(f.x+Math.sin(f.ry)*.6,f.y+(f.fly?-.2:f.crawl?.6:1.3),f.z+Math.cos(f.ry)*.6);fd.set(tx-eye.x,ty-eye.y,tz-eye.z);const L=fd.length();fd.divideScalar(L);
    const block=rayChunks(eye,fd,L),clear=g||block.t>L-1.2;
    if(f.type==="tank"){if(f.lay>.16){f.cd=.15}else{f.burst=(f.burst||0)+1;f.cd=f.burst%2?.5:3;const a=f.ry+f.p.turret.rotation.y,s=Math.sin(a),c=Math.cos(a),q=f.burst%2?.95:-.95;eye.set(f.x+s*3.4+c*q,2.95,f.z+c*3.4-s*q);const m=g&&pd>30?[tx,3,tz]:[me.x,my-.5,me.z];fd.set(m[0]+R(-1.5,1.5)-eye.x,m[1]-eye.y,m[2]+R(-1.5,1.5)-eye.z).normalize();launch(eye,fd,34,"foe",4.8);if(g)harm(g,1.5);for(let i=0;i<6;i++)puff(eye.x,eye.y,eye.z,s*R(2,9),R(0,1),c*R(2,9),1,2,.35,i%2?0xffb050:0x8a837c,.8,i%2);sound("boom",f.x,f.z)}}
    else if(f.type==="bomber"){f.cd=2.4;launch(V(f.x,f.y-.7,f.z),V(Math.sin(f.ry)*.12,-1,Math.cos(f.ry)*.12).normalize(),9,"foe",3.4);sound("rocket",f.x,f.z);if(g)harm(g,1.2)}
    else if(f.type==="marksman"&&armed){ // the red line shows for a second before the shot, so you can break it
      if(!clear){f.cd=.5;f.lock=0}else{f.lock=1.15;f.cd=99}}
    else if(f.type==="rocketeer"){f.cd=clear?R(3.4,5):.6;if(clear){launch(eye.clone().addScaledVector(fd,.8),fd.set(tx+R(-1.2,1.2)-eye.x,ty-.5-eye.y,tz+R(-1.2,1.2)-eye.z).normalize(),17,"foe",3.2);puff(eye.x,eye.y,eye.z,0,0,0,1.2,1,.16,0xffb060,1,1);sound("rocket",f.x,f.z);if(g)harm(g,1)}}
    else if(f.type==="rusher"){f.cd=clear?R(1.1,1.6):.4;if(clear){for(let i=0;i<5;i++)trace(eye,eye.clone().addScaledVector(fd,Math.max(.5,L-1)).add(V(R(-.5,.5),R(-.4,.4),R(-.5,.5))));puff(eye.x,eye.y,eye.z,0,0,0,1,0,.08,0xffc070,1,1);sound("boom",f.x,f.z);if(g)harm(g,2);else hurtMe(13*clamp(1.3-pd/11,.2,1),f.x,f.z)}}
    else if(f.type==="scrap"||f.type==="riot"){f.cd=f.type==="riot"?1.25:.85;f.swing=.4;const n=f.type==="riot"?24:15;if(g)harm(g,n*.2);else hurtMe(n,f.x,f.z);sound("clang",f.x,f.z);if(f.type==="riot"&&pd<4)shake=Math.max(shake,.2)}
    else if(f.type==="rioter"){f.cd=R(.75,1.15);f.swing=.42;if(g)harm(g,1.2);else if(pd<2.4&&Math.abs((me.y||0)-(f.y||0))<2.4)hurtMe(8,f.x,f.z);sound("swish",f.x,f.z)}
    else if(f.type==="pyro"){f.cd=.07;f.burst=(f.burst||0)+1;if(f.burst%34===0)f.cd=1.3;const m=V(f.x+Math.sin(f.ry)*.95-Math.cos(f.ry)*.12,1.22,f.z+Math.cos(f.ry)*.95+Math.sin(f.ry)*.12);for(let i=0;i<(TOUCH?1:3);i++){const v=R(9,14);puff(m.x,m.y,m.z,fd.x*v+R(-.8,.8),fd.y*v+R(-.3,1),fd.z*v+R(-.8,.8),R(.14,.3),R(1.6,2.8),R(.4,.62),pick([0xffb648,0xff7a22,0xff5c12]),.9,2)}if(Math.random()<.25)arms.roar(.1);if(Math.random()<.06)arms.ignite(m.x+fd.x*Math.min(L,6),.04,m.z+fd.z*Math.min(L,6),null,3,.9);if(g)harm(g,.35);else if(clear&&L<8.5)hurtMe(1.5,f.x,f.z)}
    else if(f.type==="sprinter"){f.cd=.75;f.swing=.35;const n=(f.lost.armL?0:7)+(f.lost.armR?0:7)+3;if(g)harm(g,n*.2);else hurtMe(n,f.x,f.z);sound("clang",f.x,f.z)}
    else if(f.pet){f.cd=.9;const n=f.type==="mite"?4:f.type==="hound"?15:12;f.leap=.3;if(g)harm(g,n/4);else hurtMe(n,f.x,f.z);sparks(tx,1,tz,6);sound("clang",f.x,f.z)}
    else if(f.p&&!armed&&!(f.type==="boss"&&!f.lost.armL)){f.cd=1.2;if(d<4){if(g)harm(g,4);else hurtMe(16,f.x,f.z)}}
    else if(f.type==="boss"){f.burst=(f.burst||0)+1;f.cd=f.burst%4?.55:2.6;f.swing=.4;eye.y=f.y+(f.crawl?1.4:2.5);fd.set(tx+R(-1.6,1.6)-eye.x,ty-.6-eye.y,tz+R(-1.6,1.6)-eye.z).normalize();launch(eye.clone().addScaledVector(fd,1.6),fd,23,"foe",4.4);puff(eye.x,eye.y,eye.z,0,0,0,2.4,0,.14,0xff2a1a,1,1);sound("rocket",f.x,f.z);if(g)harm(g,1.5)}
    else if(clear||f.type==="robot"||f.type==="gunner"){f.burst=(f.burst||0)+1;const heavy=f.type==="robot"&&f.burst%7===0;f.cd=f.burst%({agent:3,robot:7,gunner:22,drone:3}[f.type]||4)?(f.type==="gunner"?.075:f.type==="agent"?.1:.14):R(1.1,2.3);
      const e=f.type==="agent"?.03:f.type==="gunner"?.07:.045;fd.x+=R(-e,e);fd.y+=R(-e,e);fd.z+=R(-e,e);
      if(heavy&&mode!=="demo"){launch(eye,fd.normalize(),19,"foe",3.6);sound("rocket",f.x,f.z)}else{trace(eye,eye.clone().addScaledVector(fd,Math.max(.5,Math.min(L-3,block.t))));puff(eye.x,eye.y,eye.z,0,0,0,.6,0,.07,0xffc070,1,1);sound("rifle",f.x,f.z);if(g){if(Math.random()<.35)harm(g,.55);if(block.i>=0){C[block.i].hp-=.3;if(C[block.i].hp<=0){duringEnemy=true;breakChunk(block.i,fd.x*3,1,fd.z*3,false);duringEnemy=false}}}else if(clear&&Math.random()<clamp(1-pd/46,.12,.6))hurtMe(f.type==="robot"?6:f.type==="gunner"?3:5,f.x,f.z)}}
    else f.cd=.4}
  if(f.lock>0){f.lock-=dt;const b=f.beam,o=f.p.foreR;eye.set(0,-.5,.1);o.localToWorld(eye);wt.set(tx,ty-.35,tz);const L=eye.distanceTo(wt);b.visible=f.lock>0&&armed;b.position.copy(eye);b.lookAt(wt);b.scale.set(1,1,L);b.material.opacity=f.lock<.3?.95:.4+.15*Math.sin(TT*30);
    if(!armed){f.lock=0;f.cd=1}else if(f.lock<=0){f.cd=R(2.6,4);fd.copy(wt).sub(eye).divideScalar(L);const hit=rayChunks(eye,fd,L);trace(eye,wt);puff(eye.x,eye.y,eye.z,0,0,0,1.3,0,.08,0xffd9a0,1,1);sound("boom",f.x,f.z);if(g){harm(g,3);if(hit.i>=0){duringEnemy=true;breakChunk(hit.i,fd.x*4,1,fd.z*4,false);duringEnemy=false}}else if(hit.t>L-1.2){const run=driving?0:Math.hypot(man.vx||0,man.vz||0);if(Math.random()<(run>4?.45:.85))hurtMe(19,f.x,f.z)}}}
  n.position.set(f.x,f.y+(f.fly||f.mount?0:Math.max(doors.floor(f.x,f.z),rubble.height(f.x,f.z))),f.z);n.rotation.set(0,f.ry,0);const ph=f.t*speed*({robot:1.9,sprinter:1.9,marksman:2,gunner:2,boss:1.25}[f.type]||1.6),mv=f.mv?1:0;
  if(f.human){{const u=clamp(speed/3.4-.42,0,1);f.mvs+=clamp((f.mv?1:0)-f.mvs,-dt*4,dt*4);const w=sm(f.mvs);f.gait=frac(f.gait+speed*w*dt/((1.55*(1-u)+3.3*u)*Math.max(.5,w)));f.wa.time=f.gait*f.wa.getClip().duration;f.ra.time=f.gait*f.ra.getClip().duration;f.wa.setEffectiveWeight(w*(1-u));f.ra.setEffectiveWeight(w*u);f.mix.update(0)}f.gun.position.set(-.17,1.24,.24);f.gun.rotation.set(0,Math.PI,0);const b=f.bones;if(b&&f.type==="rioter"){f.swing=Math.max(0,(f.swing||0)-dt);const w=Math.sin(f.swing/.42*3.14),sh=Math.sin(f.t*5)*.05,o=f.gun.children;o[0].visible=true;o[0].position.set(.17-.12*w,.05+.24*w,-.12-.42*w);o[0].rotation.set(-1.1-.4*w,0,.15);o[1].position.y=.2+sh;aim(b.RightArm,f.node,V(-.33,1.18+.2*w,.06+.2*w));aim(b.RightForeArm,f.node,V(-.3+.1*w,1.27+.2*w,.36+.4*w));aim(b.LeftArm,f.node,V(.32,1.3,.18));aim(b.LeftForeArm,f.node,V(.39,1.42+sh,.38))}else if(b){aim(b.RightArm,f.node,V(-.12,1.1,.05));aim(b.RightForeArm,f.node,V(-.17,1.2,.24));aim(b.LeftArm,f.node,V(.1,1.1,.16));aim(b.LeftForeArm,f.node,V(-.1,1.24,.5))}}
  if(f.type==="tank"){f.body.position.y=f.mv?Math.sin(f.t*31)*.015:0;if(f.lost.turret&&Math.random()<dt*14)puff(f.x,2.4,f.z,0,2,0,.7,1.2,1.3,0x25211e,.6)}
  else if(f.p){const p=f.p,s=Math.sin(ph)*(f.type==="sprinter"?.95:.55)*mv;f.body.position.y=f.crawl?-.72*f.k:f.k*Math.abs(Math.sin(ph))*.04*mv;if(f.crawl){p.torso.rotation.x=.35;p.torso.rotation.y=0;for(const q of["legL","legR"])p[q].rotation.x=1.1;for(const q of["shinL","shinR"])p[q].rotation.x=.5}else{p.legL.rotation.x=-s;p.legR.rotation.x=s;p.shinL.rotation.x=Math.max(0,s)*1.1;p.shinR.rotation.x=Math.max(0,-s)*1.1;p.torso.rotation.y=s*.08;p.torso.rotation.x=f.type==="sprinter"?.22*mv:0;if(f.type==="boss"&&mv){const b=Math.floor(ph/Math.PI);if(b!==f.step){f.step=b;dust(f.x,.1,f.z,3,.9);shake=Math.max(shake,clamp(.3-pd/120,0,.3));sound("clang",f.x,f.z)}}}
    p.armL.rotation.x=s*.7-.15;p.foreL.rotation.x=-.5;if(f.type==="riot"){const w=f.swing>0?Math.sin(f.swing/.4*3.14):0;f.swing-=dt;p.armR.rotation.order="ZYX";p.armR.rotation.set(0,1.2,.33+s*.04);p.foreR.rotation.x=0;p.armL.rotation.x=-.5-w*1.7-s*.3;p.foreL.rotation.x=-1.2+w*.9;p.torso.rotation.y=.18-w*.5}else if(f.type==="marksman"){p.armR.rotation.x=-.75;p.foreR.rotation.x=-.82;p.armL.rotation.x=-.9;p.foreL.rotation.x=-.9}else if(f.type==="robot"||f.type==="gunner"){p.armR.rotation.x=-.55;p.foreR.rotation.x=-1-(ty<1?.1:-.05)}else{const w=f.swing>0?Math.sin(f.swing/.4*3.14):0;f.swing-=dt;p.armR.rotation.x=-s*.7-.15-w*1.5;p.foreR.rotation.x=-.5-w*.3;if(f.type==="sprinter"){p.armL.rotation.x-=w*1.2;p.foreL.rotation.x=-1.1;p.foreR.rotation.x=-1.1+w*.6}}p.head.rotation.y=Math.sin(f.t*1.2)*.25;for(const l in f.lost)if(Math.random()<dt*5){p[l].getWorldPosition(eye);sparks(eye.x,eye.y,eye.z,3);puff(eye.x,eye.y,eye.z,0,-1,0,.09,0,1,0x0b0a08,1,-1,9,"oil")}}
  if(f.fly){n.rotation.x=.18;n.rotation.z=Math.sin(f.t*2)*.16}
  if(f.type==="hound"){f.leg.value=f.t*speed*1.75;f.go.value+=(mv-f.go.value)*Math.min(1,dt*8);f.leap=Math.max(0,(f.leap||0)-dt);f.body.rotation.x=-Math.sin(f.leap/.3*3.14)*.35;f.body.position.y=Math.sin(f.leap/.3*3.14)*.35+Math.abs(Math.sin(f.leg.value))*.05*f.go.value}
  if(f.type==="stalker"){f.body.position.y=Math.abs(Math.sin(ph*2))*.09*mv;f.body.rotation.z=Math.sin(ph*2)*.06*mv}
}
const wq=new THREE.Quaternion(),wp=V(),wt=V(),wd=V(),wc=V();
function aim(bone,root,target){ // swing a bone so its child points at a target in the soldier's space
  if(!bone||!bone.children[0])return;root.updateWorldMatrix(true,false);bone.updateWorldMatrix(true,true);bone.getWorldPosition(wp);bone.children[0].getWorldPosition(wc);wt.copy(target).applyMatrix4(root.matrixWorld);wd.copy(wt).sub(wp).normalize();wc.sub(wp).normalize();
  Q.setFromUnitVectors(wc,wd);bone.getWorldQuaternion(wq);wq.premultiply(Q);bone.parent.getWorldQuaternion(Q).invert();bone.quaternion.copy(Q.multiply(wq));bone.updateMatrixWorld(true)}
function harm(s,n){if(mode==="camp")return camp.harm(s,n);if(mode!=="guard")return;uptime=Math.max(0,uptime-n*2.2);if(uptime<=0)over("The data center went dark")}
let wave=0,wavePause=0,queue=[],trouble=6;
function edge(){const a=R(4);return a<1?[-92,R(-34,82)]:a<2?[92,R(-34,82)]:[pick([-44,0,44]),88]}
// Pulse Arena borrows Security's world and existing actors. Scores stay local to this run.
let arena=null;
function openArena(){
 const units=new Map(),types={
  rival_scrapper:["raider","rusher"],rival_rammer:["rusher","raider"],rival_aegis_warden:["raider","rusher"],
  robo_hopper_drone:["drone","robot","mite"],robo_magnet_strider:["robot","stalker","mite"],robo_crusher_goliath:["stalker","robot","mite"]
 };
 const d=createWaveDirector({config:{maxWaves:8,baseWaveBudget:9,maxWaveBudget:22,isMobile:smallCrowd,
  desktopMaxActive:10,mobileMaxActive:5,spawnCadenceMs:420,interWaveDelayMs:4500},adapter:{
  onWaveCountChanged({waveNumber}){
   wave=waveNumber;uptime=Math.min(100,uptime+8);man.hp=100;say("Pulse Arena · "+wave+" / 8")
  },
  spawnEnemy({instanceId,roleId}){
   const type=types[roleId]?.find(t=>foes.some(f=>f.type===t&&!f.on&&!f.title));
   if(!type)return {accepted:false};
   const x=R(-60,60),z=pick([-24,4,4]);
   if(solid(x,z,0,1))return {accepted:false};
   const f=spawn(type,x,z,true);
   if(!f)return {accepted:false};
   units.set(instanceId,f);return {accepted:true}
  }
 }});
 d.start({mode:"arena"});
 return {
  tick(dt){
   if(!run||document.hidden)return;
   for(const [id,f] of units)if(f.dead||!f.on){units.delete(id);d.notifyDefeated(id)}
   const a=d.update(dt*1000);
   if(a.state==="COMPLETED")over("All eight waves clear")
  },
  hud(){
   const a=d.getStatus();
   $("score").textContent=a.totalScoreGranted+" pts";$("sub").textContent="Pulse Arena";
   $("clock").textContent=a.phaseRemainingMs>0?"Next · "+Math.ceil(a.phaseRemainingMs/1000)+"s":"Wave "+wave+"/8";
   $("goal").textContent=a.activeCount+" active · "+a.pendingCount+" queued"
  },
  close(){
   const a=d.getStatus();d.exit();
   for(const f of units.values())if(f.on&&!f.dead)layDown(f);
   units.clear();arena=null;return a.totalScoreGranted
  }
 }
}
function stepWaves(dt){
  if(arena){arena.tick(dt);return}
  if(mode==="camp")return;const alive=foes.filter(f=>f.on&&!f.dead).length;
  if(mode==="guard"){if(!queue.length&&!alive){wavePause-=dt;if(wavePause<=0){wave++;wavePause=5;uptime=Math.min(100,uptime+(wave>1?8:0));man.hp=100;queue=squads(Math.min(6,wave+1),TOUCH?6+wave*2:9+wave*4);if(wave%3===0)queue.push("boss");if(wave%3===2)queue.unshift("tank");say(wave%3===2?"Wave "+wave+": tank incoming":wave%3===0?"Wave "+wave+": the Overlord":"Wave "+wave);sound("alarm")}}
    else if(queue.length&&(trouble-=dt)<0){trouble=alive<CROWD?.55:1.2;if(alive>=CROWD)return;const[x,z]=wave<2||Math.random()<.5?[R(-60,60),pick([-24,4,4])]:edge();if(!solid(x,z,0,1)&&spawn(queue[0],x,z))queue.shift()}return}
  if(mode==="demo"||heatV>25){if((trouble-=dt)<0){trouble=mode==="demo"?4:5;if(alive<CROWD*.7){const a=R(6.28),me=who(),x=inX(me.x+Math.cos(a)*32),z=Math.max(-36,inZ(me.z+Math.sin(a)*32));if(!solid(x,z,0,1)){const boss=heatV>70&&!foes.some(f=>f.on&&(f.type==="boss"||f.type==="tank")),k=boss?pick(["boss","tank"]):null,q=k?[k]:squads(clamp(1+(heatV/18|0)+(mode==="demo"?1:0),1,6),TOUCH?3:heatV>50?7:5);q.forEach((t,i)=>{const u=x+(i%3-1)*1.6,v=z+(i/3|0)*1.6;if(!solid(u,v,0,.5))spawn(t,u,v)});if(boss){heatV=35;say(k==="tank"?"Tank!":"The Overlord is here");sound("alarm")}}}}}
}

// ---------------------------------------------------------------- sound (synthesised)
let ac=null,nb=null,eng=null,mix=null;
// Which recordings each sound can use. Anything missing falls back to the synthesised one below.
const takes=k=>[1,2,3].map(i=>"snd-"+k+"-"+i+".mp3");
const RECORDINGS={body:["foley-body.mp3"],steel:["foley-steel.mp3"],stone:["foley-stone1.mp3","foley-stone2.mp3"],blast:["snd-blast-1.mp3","snd-blast-2.mp3","snd-blast-3.mp3","snd-blast-4.mp3"],launch:["snd-launch-1.mp3"],r556:takes("r556"),r762:takes("r762"),smg:takes("smg"),pistol:takes("pistol"),shotgun:takes("shotgun"),heavy:takes("heavy")};
const REC={rifle:["r762",.42],boom:["blast",1],rocket:["launch",.7]};
const lastS={};
function audio(){if(ac||!opt.sound)return;try{ac=new AudioContext();nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;mix=createSoundscape({ac,noise:nb,touch:TOUCH,recordings:RECORDINGS,fetchFile:f=>fetch(new URL("cast/"+f,location.href)).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()})});mix.volume(opt.vol);mix.load();const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type="sawtooth";o2.type="square";f.type="lowpass";f.frequency.value=190;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(mix.fx);o.start();o2.start();eng={o,o2,g,f}}catch{}}
function burst(t,f0,f1,v,type="lowpass",q=.8){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(f1,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0008,n+t);s.connect(f);f.connect(g);g.connect(mix.fx);s.start(n,Math.random());s.stop(n+t)}
function tone(t,f0,f1,v,type="sine"){const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0008,n+t);o.connect(g);g.connect(mix.fx);o.start(n);o.stop(n+t)}
const contactsFX=new Set(["hurt","ping","clang","thud","crack","crash","bonk"]);
const gap={crash:55,glass:80,collapse:300,clang:60,splat:70,boom:60,crack:90,bonk:80,rifle:45,weld:70};
function sound(k,x,z){if(!ac||!opt.sound||!run)return;const n=performance.now();if(n-(lastS[k]||0)<(gap[k]||20))return;lastS[k]=n;const v=x===undefined?1:clamp(1.1-Math.hypot(x-cam.position.x,z-cam.position.z)/70,0,1);if(k==="boom")mix.loud(v);if(v<.03)return;if(contactsFX.has(k))return mix?.feedback(k,x,z);const rec=REC[k];if(rec&&mix.play(rec[0],rec[1],{x,z,wetness:k==="boom"?.9:.5}))return;
  ({creak:()=>{burst(.28,900,260,.16*v,"bandpass",5);tone(.34,170,120,.03*v,"sawtooth");burst(.05,2600,900,.12*v)},slide:()=>burst(.5,1500,500,.12*v,"bandpass",1.2),swish:()=>burst(.16,3200,900,.16*v,"bandpass",1.4),glass:()=>burst(.3,6500,3000,.16*v,"highpass"),collapse:()=>{burst(1.8,420,50,.6*v);tone(1.1,70,30,.4*v)},splat:()=>burst(.2,700,160,.32*v,"bandpass",1.5),boom:()=>{burst(1.4,1300,40,.85*v);tone(.9,95,24,.7*v)},weld:()=>{burst(.09,7000,3500,.05*v,"highpass");burst(.12,1800,700,.05*v,"bandpass",2)},rifle:()=>{burst(.13,3800,350,.26*v);tone(.08,180,60,.2*v)},shot:()=>{burst(.36,2600,120,.6);tone(.18,130,40,.5)},rocket:()=>burst(.7,500,1900,.3*v,"bandpass"),reload:()=>{burst(.05,3000,2500,.12,"bandpass",5);setTimeout(()=>ac&&burst(.06,2300,1800,.14,"bandpass",5),240)},alarm:()=>{tone(.35,620,900,.14,"square");setTimeout(()=>ac&&tone(.35,620,900,.14,"square"),420)}})[k]?.()}

const ending=(how,v)=>{say(how==="won"?"AGI achieved":v.short+" reached AGI first");mix&&opt.sound&&mix.cue(how==="won"?"legend":"alarm");if(how==="won"){xp(5000);for(let i=0;i<14;i++)setTimeout(()=>run&&puff(R(-40,40),R(8,20),-66+R(-8,8),0,R(4,12),0,R(2,5),4,R(1,2),pick([0x54e0a0,0xbfe9ff,0xffd065]),.8,1),i*140)}
  setTimeout(()=>{if(!run)return;camp.store();gear.store();freeze();paused=true;menu(how==="won"?"You reached AGI first":v.short+" reached AGI",how==="won"?"Your data center won the race. Carry on to keep building, or start a new race from Saved games.":"They finished first this time. Carry on and take the lead back, or load an earlier save.");document.getElementById("resume").addEventListener("click",()=>camp.rivals.again(),{once:true})},3200)};
// A bomb: the ordinary blast, then a second, slower one out of its middle, a tall column, fires that keep burning and a hole in the road.
const craters=[];const pit=new THREE.CircleGeometry(1,22);{const p=pit.attributes.position;for(let i=1;i<p.count;i++){const k=.82+Math.random()*.3;p.setXY(i,p.getX(i)*k,p.getY(i)*k)}pit.rotateX(-Math.PI/2)}
const pitMat=new THREE.MeshStandardMaterial({color:0x14110e,roughness:1,transparent:true,opacity:.93,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
function bigBoom(x,y,z,r,by="me"){explode(x,y,z,r,by);const n=TOUCH?.35:1;setTimeout(()=>{if(!run)return;for(let i=0;i<26*n;i++){const a=R(6.28),q=R(0,r*.3);puff(x+Math.cos(a)*q,y+R(.5,2),z+Math.sin(a)*q,Math.cos(a)*R(1,5),R(7,17),Math.sin(a)*R(1,5),r*.24,r*.3,R(.5,1.2),pick(FIRE),.95,0)}},90);
  for(let i=0;i<30*n;i++)puff(x+R(-r,r)*.3,y+R(1,4),z+R(-r,r)*.3,R(-1.4,1.4),R(4,10),R(-1.4,1.4),r*.25,r*.24,R(3.5,7),pick([0x1f1c1a,0x2e2a27,0x413b36]),.5);
  for(let i=0;i<18*n;i++){const a=R(6.28),q=R(5,13);embers.push({x,y:y+1,z,vx:Math.cos(a)*q,vy:R(8,16),vz:Math.sin(a)*q,t:R(1.4,3)})}if(embers.length>60)embers.splice(0,embers.length-60);
  for(let i=0;i<(TOUCH?2:6);i++){const a=R(6.28),q=R(.3,r*.6);arms.ignite(x+Math.cos(a)*q,.05,z+Math.sin(a)*q,null,R(9,18),R(.9,1.5))}
  if(y<3){const m=craters.length>=(TOUCH?6:24)?craters.shift():new THREE.Mesh(pit,pitMat);m.position.set(x,.03+craters.length*.0006,z);m.rotation.y=R(6.28);m.scale.setScalar(r*.42);scene.add(m);craters.push(m);const lip=TOUCH?8:22;for(let i=0;i<lip;i++){const a=i/lip*6.283+R(.2),q=r*R(.36,.62);rubble.pile(x+Math.cos(a)*q,z+Math.sin(a)*q,R(.05,.22),pick([0x4a4137,0x5a5046,0x3a342e]))}}}
const noise={};function engineNoise(){if(!ac||noise.on)return;noise.on=1;const src=(f,q,type="bandpass")=>{const b=ac.createBufferSource();b.buffer=nb;b.loop=true;const l=ac.createBiquadFilter();l.type=type;l.frequency.value=f;l.Q.value=q;const g=ac.createGain();g.gain.value=0;b.connect(l).connect(g).connect(ac.destination);b.start();return[g,l]};
  const[g,l]=src(190,.8,"lowpass"),beat=ac.createOscillator(),depth=ac.createGain(),mid=ac.createGain();beat.type="sawtooth";beat.frequency.value=11;g.disconnect();g.connect(mid).connect(ac.destination);mid.gain.value=.5;beat.connect(depth).connect(mid.gain);depth.gain.value=.5;beat.start();const[w,wl]=src(2600,6),[j,jl]=src(700,.5,"lowpass");
  noise.chop=(v,push)=>{const k=run&&opt.sound?v:0,t=ac.currentTime;g.gain.setTargetAtTime(k*(1.1+push*.05),t,.08);w.gain.setTargetAtTime(k*.045,t,.1);beat.frequency.setTargetAtTime(4+v*8,t,.1);l.frequency.setTargetAtTime(150+push*9,t,.1)};noise.jet=v=>{const k=run&&opt.sound?v:0;j.gain.setTargetAtTime(k*k*1.5,ac.currentTime,.05);jl.frequency.setTargetAtTime(400+k*2600,ac.currentTime,.05)}}
camp=createCampaign({saves,rivals:h=>createRivals({...h,gear,C,S,foes,man,spawn:(...a)=>spawn(...a),say:t=>say(t),cue:k=>k==="alarm"?sound("alarm"):mix&&opt.sound&&run&&mix.cue(k),explode,reward:(x,z,l)=>loot.spill(x,z,l),solid,money:n=>money(n),touch:TOUCH,crowd:CROWD,pick,crewOf:t=>crewOf(t),bonus:()=>guns[0].w||gear.totals(),xp,running:()=>run,driving:()=>driving,crush:i=>{const c=C[i];c.alive=false;S[c.s].gone+=c.val;if(c.mark?.mesh)showPiece(c,false);statics.setMatrixAt(i,ZERO);staticDirty=true},mend:i=>{C[i].alive=true;C[i].hp=C[i].hp0;place(i)},dirty(){staticDirty=true},ending}),convoy:(...a)=>convoy(...a),riding,crewOf:t=>crewOf(t),squads,crowd:CROWD,THREE,scene,cam,hand,touch:TOUCH,$,man,C,S,foes,place,solid,cue:k=>{if(mix&&opt.sound&&run)mix.cue(k);if(run)voiceScene(k,camp.state.contract)},spawn:(...a)=>spawn(...a),hurtFoe:(...a)=>hurtFoe(...a),BLOW,explode,puff,sparks,dust,sound,say:t=>say(t),label:(...a)=>label(...a),money:n=>money(n),trace,rayChunks,dirty(){staticDirty=true},gear,xp,bonus:()=>guns[0].w||gear.totals(),reward:(x,z,l)=>loot.spill(x,z,l),driving:()=>driving,load:u=>L.loadAsync(u),roleChanged(){showGun();rack();man.aim=0;aiming=false;tips()}});
// What there is to hear around you right now.
const ears={halls:[],coolers:[],diesels:[],drones:[],tanks:[],fires:[]};let earT=0,stride=0;
// Read the on-stage cast at the soundscape refresh. Pooled models are silent.
const castHere=new Set(),introduced=new Set();
let siteVoice=null,agentCheck=0;
function presentCast(){
  const role=camp.state.on?camp.state.role:null;
  if(siteVoice&&role!==siteVoice&&(role==="security"||role==="engineer"))
    void voicePresentation(role,"site-"+role);
  siteVoice=role;
  castHere.clear();
  for(const f of foes)if(f.on&&f.node.visible&&!f.dead)castHere.add(f.type);
  for(const type of introduced)if(!castHere.has(type))introduced.delete(type);
  if(document.hidden||!opt.vol){for(const type of castHere)introduced.add(type);return}
  // Only the two documented fictional federal-agent models use the agent type.
  // Recheck a still-present speaker after a busy channel. Never queue departed speakers.
  const agent=castHere.has("agent")&&!introduced.has("agent");
  if(agent&&performance.now()>=agentCheck){
    agentCheck=performance.now()+500;
    introduced.add("agent");
    void voicePresentation("federal-agent-fictional","cast-agent").then(played=>{
      if(!played&&run&&opt.sound&&opt.vol&&!document.hidden)introduced.delete("agent");
    });
  }
  let offered=agent;
  for(const type of castHere){
    if(type==="agent"||introduced.has(type))continue;
    introduced.add(type);
    if(!offered){offered=true;void voicePresentation("entity-"+type,"cast-"+type)}
  }
}
function listen(dt){
  if((earT-=dt)<0){earT=.12;presentCast();const me=who(),site=mode==="camp"?camp.state.units.filter(u=>u.rise>=1):[];Object.assign(ears,{x:cam.position.x,z:cam.position.z,yaw:driving?(seat===dozer?camYaw+dozer.ry:seat.ly||0)+Math.PI:man.yaw,quiet:TT-firedAt>9&&!foes.some(f=>f.on&&!f.dead),
    halls:[...critical.filter(s=>s.type==="hall").map(s=>({x:s.x,z:s.z,level:clamp(1.1-s.gone/s.value*1.7,0,1)})),...site.filter(u=>u.kind==="pod").map(u=>({x:u.x,z:u.z,level:u.fault?.2:.8}))],
    coolers:site.filter(u=>u.kind==="cool"&&!u.fault),diesels:site.filter(u=>u.kind==="power"&&!u.fault),drones:foes.filter(f=>f.on&&!f.dead&&f.fly).map(f=>({x:f.x,z:f.z,v:Math.hypot(f.vx,f.vz)})),tanks:foes.filter(f=>f.on&&!f.dead&&f.type==="tank"),
    fires:arms.fires,fault:site.find(u=>u.fault)||null,train:scenery.train?.visible&&!STILL?{x:scenery.train.position.x,z:scenery.train.position.z}:null,trees:clamp(props.reduce((n,p)=>n+(p.kind==="tree"&&!p.down&&Math.hypot(p.x-me.x,p.z-me.z)<16?1:0),0)/3,.25,1)})}
  mix.step(dt,ears);
  if(!driving&&man.moving&&!man.air){stride+=Math.hypot(man.mx,man.mz)*dt;const fast=Math.hypot(man.mx,man.mz)>6.4;if(stride>(fast?2.25:1.7)){stride=0;const road=Math.min(...[-37,1,40,80].map(z=>Math.abs(man.z-z)),...[-88,-44,0,44,88].map(x=>Math.abs(man.x-x)))<6.5||man.z<-40;mix.boot(road?"road":"grass",fast)}}
}
const loot=createLoot({THREE,scene,touch:TOUCH,still:STILL,gear,rules:RULES,solid,say:t=>say(t),cue:k=>{if(mix&&opt.sound&&run)mix.cue(k)},puff,sparks,load:u=>L.loadAsync(u),place:i=>guns[i].node||null,feed:toast,
  onCash(n){if(mode==="camp")camp.earn(n);else cash(n);return money(n).replace("$0K","$"+n)},
  onHealth(n){const w=who();if(w.hp>=100)return false;w.hp=Math.min(100,w.hp+n);return true}});
const arms=createArsenal({contactSound:()=>sound("ping"),shotSound:g=>{if(!mix||!opt.sound||!run)return false;mix.loud(.35+.2*g.snd[1]);return g.rec?mix.play(g.rec,g.vol??.8,{wetness:.55}):false},THREE,scene,cam,hand,touch:TOUCH,still:STILL,puff,sparks,dust,flame,pick,burst:(...a)=>{if(ac&&opt.sound&&run)burst(...a)},tone:(...a)=>{if(ac&&opt.sound&&run)tone(...a)}});
// ---------------------------------------------------------------- score, labels, HUD
const opt={blood:true,sound:true,look:10,vol:.8,shake:true},money=n=>n>=1e6?"$"+(n/1e6).toFixed(2)+"M":"$"+Math.round(n/1000)+"K";
function cash(n,x,y,z){if(!run||mode==="camp")return;comboT=1.6;comboN+=n;score+=n*mult()}
const mult=()=>comboN>1.6e6?5:comboN>8e5?4:comboN>3e5?3:comboN>9e4?2:1;
function heat(n){heatV=clamp(heatV+n,0,100)}
const labs=[];
function label(text,x,y,z,cls){if(labs.length>16)labs.shift().e.remove();const e=document.createElement("b");e.textContent=text;e.className=cls;$("labels").append(e);labs.push({e,p:V(x,y,z),t:cls?1.3:2.2,cls})}
function stepLabels(dt){for(let i=labs.length;i--;){const l=labs[i];l.t-=dt;l.p.y+=dt*(l.cls?1.4:.3);if(l.t<=0){l.e.remove();labs.splice(i,1);continue}wt.copy(l.p).project(cam);l.e.style.display=wt.z>1?"none":"";l.e.style.opacity=Math.min(1,l.t*2.5);l.e.style.transform=`translate(${(wt.x*.5+.5)*innerWidth}px,${(-wt.y*.5+.5)*innerHeight}px) translate(-50%,-50%)`}}
let sayT=0;function say(t){$("feed").textContent=t;$("feed").style.opacity=1;clearTimeout(sayT);sayT=setTimeout(()=>$("feed").style.opacity=0,2200)}
// The same hints, drawn with the buttons of the controller in your hands.
const PADTIPS=()=>{if(mode==="camp"&&camp?.building)return [["left","Move"],["surge","Review / confirm"],["role","Close"]];const free=mode==="free"||mode==="camp";if(driving&&seat!==dozer)return seat.id==="heli"?[["left","Lean"],["right","Heading"],["jump","Up"],["down","Down"],["fire","Fire"],["next","Weapon"],["view","Cockpit"],["enter","Get out"]]:seat.id?[["left","Drive"],["right","Aim"],["fire","Fire"],["next","Weapon"],["sprint","Faster"],["view","Inside"],["enter","Get out"]]:[["left","Steer"],["fire","Gas"],["aim","Brake"],["jump","Handbrake"],["enter","Get out"]];
  if(driving)return[["left","Drive"],["right","Aim"],["fire","Cannon"],["sprint","Faster"],...(free?[["enter","Get out"]]:[])];if(camp?.engineer)return[["left","Move"],["fire","Use"],["next","Tool"],["reload","Turn"],["role","Weapons"],["enter","Drive"]];
  return[["left","Move"],["fire","Shoot"],["aim","Aim"],["next","Gun"],["reload","Reload"],["jump","Jump"],["view","View"],...(mode==="camp"?[["role","Tools"]]:[]),...(free?[["enter","Drive"]]:[])]};
function tips(){if(pad?.active)pad.hint($("tip"),PADTIPS());else $("tip").textContent=driving&&seat!==dozer?vehicles.hud().tip:driving?"WASD drive · Mouse aim · Click cannon · Shift boost"+(mode==="free"||mode==="camp"?" · V get out":""):camp?.engineer?"H build · Tab cursor · Q weapons · 1-7 tools · Click use · R turn · V drive":"WASD move · Click shoot · Right click aim · 1-0 guns · R reload · T view"+(mode==="camp"?" · Q tools":"")+(geared?" · C character":"")+(mode==="free"||mode==="camp"?" · V drive":"");$("mBoard").hidden=mode!=="camp";$("upl").hidden=mode!=="guard"&&mode!=="camp";$("htl").hidden=mode==="guard"||mode==="camp";$("tJump").hidden=driving;$("tGun").hidden=driving&&!seat.id;$("tView").hidden=driving&&!seat.id;$("tUp").hidden=$("tDown").hidden=!(driving&&seat.id==="heli");$("tSwap").hidden=mode!=="free"&&mode!=="camp"}
let ntT=0,ntWas=null;function nearTip(dt){if((ntT-=dt)>0)return;ntT=.3;const v=!driving&&(mode==="free"||mode==="camp")?vehicles?.nearest():null,n=v?v.name||"car":null;if(n!==ntWas){ntWas=n;const what=n==="helicopter"?"fly the helicopter":"drive the "+n;if(!n)tips();else if(pad?.active)pad.hint($("tip"),[["enter",what]]);else $("tip").textContent=(TOUCH?"Tap Drive":"V")+": "+what}}
const mapc=$("map").getContext("2d");let hudT=0;
function hud(){
  $("score").textContent=mode==="guard"?stats.kills+" down":money(score);$("sub").textContent=mode==="guard"?money(score)+" score":"in damage";const bs=foes.find(f=>f.on&&!f.dead&&(f.type==="boss"||f.type==="tank"));$("combo").textContent=mult()>1?"x"+mult()+" combo":"";$("bossbar").hidden=!bs;if(bs)$("bossname").textContent=bs.type==="tank"?"Terminator tank":"Overlord";if(bs)$("bosshp").style.width=clamp(bs.hp/bs.hp0*100,0,100)+"%";
  $("clock").textContent=mode==="demo"?Math.floor(Math.max(0,time)/60)+":"+String(Math.floor(Math.max(0,time)%60)).padStart(2,"0"):mode==="guard"?"Wave "+wave:Math.round(S.reduce((n,s)=>n+s.gone,0)/TOTAL*100)+"%";
  $("goal").textContent=mode==="demo"?"Flatten everything":mode==="guard"?"Protect the data center":"of the town destroyed";arena?.hud();
  $("hp").style.width=clamp(who().hp,0,100)+"%";$("up").style.width=uptime+"%";$("heat").style.width=heatV+"%";
  const g=guns[gi2],vh=driving&&seat!==dozer?vehicles.hud():null;$("gun").textContent=driving?vh?vh.gun:"Cannon":g.name;$("ammo").textContent=driving?vh?vh.ammo:cool>0?"Loading":"Ready":man.rel>0?"Reloading":g.ammo+" / "+g.mag;$("cross").style.setProperty("--g",driving?"12px":man.aim>.6?"3px":Math.round(5+((g.spread||.02)+(man.bloom||0))*340)+"px");
  {const c=gear.state,pts=c.points.security+c.points.engineer,n=c.bag.filter(i=>i.new).length;$("lvl").textContent="Level "+c.level;$("xp").style.width=(c.level>=RULES.MAXLEVEL?100:c.xp/RULES.need(c.level)*100)+"%";$("xpl").hidden=$("kit").hidden=!geared;$("kitn").textContent=pts?pts:n||"";$("kitn").hidden=!pts&&!n;$("kitn").className=pts?"pts":""}$("cross").hidden=driving&&seat!==dozer&&!seat.id||!driving&&!!camp?.engineer&&!!TOOLS[camp.state.tool].cost;if(mode==="camp")camp.hud();
  const c=mapc,me=who(),k=1.15;c.clearRect(0,0,150,150);c.save();c.translate(75,75);c.rotate(driving?seat.ry+Math.PI:me.yaw);c.translate(-me.x*k,-me.z*k);c.fillStyle="#3a4754";for(const z of RZ)c.fillRect((z<0?-96:X0)*k,(z-4)*k,(z<0?192:X1-X0)*k,8*k);for(const x of RX)c.fillRect((x-4)*k,(Math.abs(x)>90?-3:-41)*k,8*k,(Math.abs(x)>90?Z1+3:Z1+41)*k);for(const v of RIVALS){c.fillStyle="#26313b";c.fillRect((v.x-37)*k,(v.z-32)*k,74*k,64*k)}
  for(const s of S)if(!s.quiet){c.fillStyle=s.down?"#5a3a2c":s.critical?"#38c7ff":s.rival!==undefined?RIVALS[s.rival].color:"#b9c6d2";const w=s.wide||s.type==="rival"?s.wide||31:s.type==="hall"?36:s.type==="civic"?20:s.type==="house"||s.type==="shop"?9:4,d=s.deep||s.type==="rival"?s.deep||18:s.type==="hall"?20:s.type==="house"||s.type==="shop"?8:s.type==="civic"?12:4;c.fillRect((s.x-w/2)*k,(s.z-d/2)*k,w*k,d*k)}
  c.fillStyle="#ff3b30";for(const f of foes)if(f.on&&!f.dead){c.beginPath();c.arc(f.x*k,f.z*k,3.2,0,7);c.fill()}if(mode==="camp")camp.map(c,k),missions?.map(c,k);loot.map(c,k);vehicles?.map(c,k);if(seat===dozer&&!driving&&(mode==="free"||mode==="camp")){c.fillStyle="#ffb52b";c.fillRect(dozer.x*k-3,dozer.z*k-3,6,6)}c.restore();c.fillStyle="#fff";c.beginPath();c.moveTo(75,67);c.lineTo(81,82);c.lineTo(69,82);c.fill();
}

// ---------------------------------------------------------------- input
let pad=null,missions=null,firing=false,tJump=false,drag=null;const stick={x:0,y:0};
function axis(){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x+(pad?.move.x||0),y=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+stick.y+(pad?.move.y||0);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}return{x,y,l:Math.min(1,l)}}
addEventListener("keydown",e=>{if(!run)return;keys[e.code]=true;if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"].includes(e.code))e.preventDefault();if(e.repeat)return;if(/^Digit\d$/.test(e.code)){const n=(+e.code[5]+9)%10;if(driving&&seat!==dozer)vehicles.pick(n);else swapGun(n)}if(e.code==="KeyB")vehicles?.strike();if(e.code==="KeyM"&&mode==="camp"){e.preventDefault();e.stopImmediatePropagation();missions.open();return}if(e.code==="KeyT"&&!driving)say(hero.toggle()?"Third person":"First person");if(e.code==="KeyF"&&driving&&seat!==dozer)vehicles.inside();if(e.code==="KeyR")camp?.engineer&&!driving?camp.turn():reload();if(mode==="camp"&&!driving&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(e.code==="Tab"||e.code==="KeyH"){
      e.preventDefault();
      if(document.pointerLockElement===view){wasLocked=false;document.exitPointerLock()}
      if(e.code==="KeyH")camp.buildMode();
      return;
    }
    if(e.code==="Enter"&&camp.building){e.preventDefault();camp.advanceBuild();return}
  }
  if(e.code==="KeyQ"&&mode==="camp"&&!driving)camp.flip();if(e.code==="KeyV"||e.code==="KeyE")getOut();if(e.code==="KeyP"||e.code==="Escape")pause();if((e.code==="KeyC"||e.code==="KeyI"||e.code==="Tab")&&geared){e.preventDefault();e.stopImmediatePropagation();panel.open()}if(e.code==="Space"&&driving&&seat===dozer)fire()});
addEventListener("keyup",e=>keys[e.code]=false);addEventListener("blur",()=>{for(const k in keys)keys[k]=false;firing=aiming=false;drag=null;stick.x=stick.y=0;tJump=false});
function look(dx,dy,k=1){const s=.00024*opt.look*k*(driving?1:1-.42*man.aim);man.sway=clamp(man.sway*.7+dx*.02,-1,1);if(driving&&seat!==dozer)vehicles.look(dx*s,dy*s);else if(driving){camYaw-=dx*s;aimPitch=clamp(aimPitch-dy*s,-.75,.35)}else{man.yaw-=dx*s;man.pitch=clamp(man.pitch-dy*s,-1.45,1.45)}lookT=TT}
let aimPitch=-.27,lookT=-9;const view=$("view");
view.addEventListener("pointerdown",e=>{if(!run)return;if(e.pointerType==="touch"||TOUCH){drag={id:e.pointerId,x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId);return}
  if(e.button===2){aiming=true;return}
  if(e.button===0){firing=true;if(driving)fire();if(document.pointerLockElement!==view){try{view.requestPointerLock()?.catch?.(()=>{})}catch{}drag={id:e.pointerId,x:e.clientX,y:e.clientY}}}});
addEventListener("pointermove",e=>{if(!run)return;if(document.pointerLockElement===view)look(e.movementX,e.movementY);else if(e.pointerType!=="touch"&&!TOUCH&&e.target===view)look(e.movementX,e.movementY);else if(drag&&drag.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y,TOUCH?3:1);drag.x=e.clientX;drag.y=e.clientY}});
addEventListener("pointerup",e=>{if(e.pointerType!=="touch"){if(e.button===2){aiming=false;return}firing=false}if(drag?.id===e.pointerId)drag=null});addEventListener("pointercancel",e=>{if(drag?.id===e.pointerId)drag=null;if(e.pointerType!=="touch")firing=aiming=false});
addEventListener("wheel",e=>{if(run&&driving&&seat!==dozer&&seat.id)vehicles.pick(seat.sel+Math.sign(e.deltaY));if(run&&!driving)swapGun((camp?.engineer?camp.state.tool:gi2)+Math.sign(e.deltaY))},{passive:true});addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("pointerlockchange",()=>{if(run&&!TOUCH&&wasLocked&&document.pointerLockElement!==view)pause();wasLocked=document.pointerLockElement===view});let wasLocked=false;
{const s=$("stick"),k=s.firstElementChild;let id=null;const mv=e=>{const r=s.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=Math.abs(x)<.12?0:x;stick.y=Math.abs(y)<.12?0:-y;k.style.transform=`translate(${x*38}px,${y*38}px)`};
  s.addEventListener("pointerdown",e=>{id=e.pointerId;s.setPointerCapture(id);mv(e)});s.addEventListener("pointermove",e=>{if(e.pointerId===id)mv(e)});for(const n of["pointerup","pointercancel"])s.addEventListener(n,()=>{id=null;stick.x=stick.y=0;k.style.transform=""});
  const f=$("tFire");let fx=0,fy=0;f.addEventListener("pointerdown",e=>{firing=true;fx=e.clientX;fy=e.clientY;f.setPointerCapture(e.pointerId);if(driving)fire()});f.addEventListener("pointermove",e=>{if(firing){look(e.clientX-fx,e.clientY-fy,3);fx=e.clientX;fy=e.clientY}});for(const n of["pointerup","pointercancel"])f.addEventListener(n,()=>firing=false);
  $("tJump").onpointerdown=()=>tJump=true;for(const k of["tUp","tDown"]){const b=$(k);b.addEventListener("pointerdown",e=>{keys[k]=true;b.setPointerCapture(e.pointerId)});for(const q of["pointerup","pointercancel"])b.addEventListener(q,()=>keys[k]=false)}$("tGun").onpointerdown=()=>driving&&seat.id?vehicles.pick(seat.sel+1):swapGun((camp?.engineer?camp.state.tool:gi2)+1);$("tSwap").onpointerdown=()=>getOut();$("tView").onpointerdown=()=>{if(!driving)hero.toggle();else if(seat!==dozer)vehicles.inside()}}

// ---------------------------------------------------------------- rounds
function reset(m=mode){
  victor.clearRelay();
  walkCarry=0;
  doors.shut();  for(let i=0;i<C.length;i++){const c=C[i];if(!c.alive){c.alive=true;place(i)}c.hp=c.hp0}statics.instanceMatrix.needsUpdate=true;for(const s of S){s.gone=s.dirty=0;s.down=false}
  falls.length=0;rubble.clear();vehicles?.begin(m==="free"||m==="camp");di=0;dec.count=0;tn=0;treads.count=0;springs.length=0;rockets.length=0;for(const p of props){p.down=p.rx=p.rz=p.y=0;p.ry=p.yaw;p.smash=0;[p.x,p.z]=p.home;setProp(p)}
  for(const p of visitors){startles.delete(p);if(p.reaction){endReaction(p);p.mix=1}p.rest=0}
  resetCars();for(const p of folk){p.home=[...p.home0];calm(p)}for(const f of foes){f.on=f.node.visible=false;f.burn=0;if(f.beam)f.beam.visible=false}dolls.clear();arms.clear();remains.clear();for(const g of gibs){scene.remove(g.g);g.own?.dispose()}gibs.length=0;loot.clear();streak=streakT=windT=0;toastEl.replaceChildren();labs.forEach(l=>l.e.remove());labs.length=0;
}
function start(m){
  arena?.close();
  const challenge=m==="arena";if(challenge)m="guard";
  mode=m;reset();score=comboN=comboT=heatV=wave=0;uptime=100;queue=[];wavePause=1.5;trouble=m==="demo"?9:2;camp.stop();Object.assign(stats,{down:0,bonk:0,kills:0});time=180;driving=m!=="guard"&&m!=="camp";tune();gear.store();
  Object.assign(dozer,{x:0,z:3,ry:Math.PI/2,v:0,hp:100,red:0});Object.assign(man,{x:0,y:0,z:-40,yaw:Math.PI,pitch:0,vy:0,hp:100,rel:0,aim:0,bloom:0,climb:0,kick:0});aiming=false;guns.forEach(g=>g.ammo=g.mag);camYaw=0;aimPitch=-.27;hand.visible=!driving;let back=false;if(m==="camp"){Object.assign(dozer,{x:30,z:-44,ry:0});Object.assign(man,{x:-9,z:-46,yaw:.75});back=camp.begin();[man.x,man.z]=clearSpot(man.x,man.z)}safeT=TT+1.5;$("tSwap").textContent=driving?"Get out":"Drive";swapGun(0);showGun();
  if(challenge)arena=openArena();
  audio();engineNoise();resume();if(m==="camp"&&!back)voiceScene("opening");say(challenge?"Pulse Arena · Eight waves":m==="demo"?"Flatten everything":m==="guard"?"Hold the gate":m==="camp"?back?"Welcome back to the site":"Two halls, two pods. Build it up":"It's all yours");
}
function resume(){run=true;voiceSync({running:true,opted:opt.sound,volume:opt.vol});ac?.resume?.();mix?.hush(false);$("menu").hidden=true;$("hud").hidden=false;$("pause").hidden=false;$("touch").hidden=!TOUCH;tips();if(!TOUCH)try{view.requestPointerLock()?.catch?.(()=>{})}catch{}}
let paused=false;
function keepProgress(){
  if(camp?.state.on)camp.store();
  else gear.store();
}
addEventListener("pagehide",()=>{if(run)keepProgress()});
function freeze(){run=false;camp?.suspendDisplay?.();voiceStop();wasLocked=false;keepProgress();firing=aiming=false;for(const k in keys)keys[k]=false;document.exitPointerLock?.();if(eng)eng.g.gain.value=0;mix?.hush(true)}
// The character screen stops the world. It opens from the game or from the menu, and goes back to where it came from.
const panel=createPanel({THREE,touch:TOUCH,still:STILL,gear,rules:RULES,saves,loot,money,load:u=>L.loadAsync(u),guns,gunNow:()=>gi2,setGun:i=>{gi2=i;man.rel=0;fetchGun(guns[i]);showGun()},camp,cue:k=>{if(mix&&opt.sound)mix.cue(k)},toast,
  opened(from){if(from==="game"){freeze();$("hud").hidden=$("touch").hidden=$("pause").hidden=true}mix?.hush(false)},closed(from){if(from==="game")resume();else{mix?.hush(true);bests()}},
  keep:keepProgress,
  swap(why){mode="";paused=false;$("resume")?.remove();$("mBench")?.remove();$("mPlot")?.remove();if(!gear.recall()){gear.wipe();starter()}camp.drop();if(why==="play")start("camp");else{$("hud").hidden=true;menu("Total Demolition","Everything in this town breaks.")}}});
$("kit").onclick=()=>{if(run)panel.open()};$("mChar").onclick=()=>panel.open("menu","gear");$("mSave").onclick=()=>panel.open("menu","saves");
function pause(){if(!run)return;freeze();paused=true;menu("Paused","Pick a mode to start over, or carry on.")}
function menu(h,l){voiceStop();$("menu").hidden=false;$("touch").hidden=$("pause").hidden=true;document.querySelector("h1").textContent=h;$("lead").textContent=l;let r=$("resume");if(paused&&!r){r=document.createElement("button");r.id="resume";r.textContent="Carry on";r.style.cssText="background:#0a84ff;border:0;border-radius:8px;padding:12px 22px;font-weight:700;margin-bottom:14px";r.onclick=()=>{paused=false;r.remove();$("mBench")?.remove();$("mPlot")?.remove();resume()};$("modes").before(r)}let wb=$("mBench");if(paused&&mode==="camp"&&camp.state.on){if(!wb){wb=document.createElement("button");wb.type="button";wb.id="mBench";wb.dataset.tr="pause-workbench";wb.textContent="Hardware Workbench (U)";wb.style.cssText="background:linear-gradient(135deg,#0d3b5c,#07223a);color:#eaf9ff;border:1px solid #6be8ff;border-radius:8px;padding:12px 20px;font-weight:700;margin:0 0 14px 10px;cursor:pointer";wb.onclick=()=>camp.openWorkbench();const plot=wb.cloneNode(false);plot.id="mPlot";plot.removeAttribute("data-tr");plot.textContent="Site construction";plot.onclick=()=>camp.openPlot();$("modes").before(wb,plot)}}else{wb?.remove();$("mPlot")?.remove()}bests()}
function over(why){
  if(arena){
   const points=arena.close();freeze();paused=false;
   menu("Pulse Arena · "+points+" pts",why+". Choose Pulse Arena to replay.");$("hud").hidden=true;return
  }
  freeze();paused=false;const k=mode,v=Math.round(k==="guard"?wave:score),old=store.get(k);if(v>old)store.set(k,v);
  menu(k==="guard"?"Held "+(wave-1)+" wave"+(wave===2?"":"s"):money(score)+" in damage",why+". "+(k==="guard"?stats.kills+" enemies down.":stats.down+" buildings flattened, "+stats.kills+" enemies down, "+stats.bonk+" townspeople bounced.")+(v>old?" New best.":""));$("hud").hidden=true;
}
function bests(){const a=store.get("demo"),b=store.get("guard");$("bdemo").textContent=a?"Best "+money(a):"";$("bguard").textContent=b?"Best: wave "+b:"";const q=camp.recall();$("bcamp").textContent=q?"Saved: "+money(q.cash)+", "+q.units.length+" built":"";$("newSite").hidden=!q;$("newSite").textContent="Start a new site"}
$("newSite").onclick=()=>{const b=$("newSite");if(b.dataset.sure){delete b.dataset.sure;if(!camp.wipe()){b.textContent="Could not reset site";return}if(mode==="camp")mode="";paused=false;$("resume")?.remove();$("mBench")?.remove();$("mPlot")?.remove();bests()}else{b.dataset.sure=1;b.textContent="Press again to clear the saved site"}};
$("pause").onclick=pause;document.querySelectorAll("[data-mode]").forEach(b=>{b.disabled=true;b.onclick=()=>{$("resume")?.remove();$("mBench")?.remove();$("mPlot")?.remove();paused=false;start(b.dataset.mode)}});
$("oShake").onchange=e=>opt.shake=e.target.checked;$("oBlood").onchange=e=>opt.blood=e.target.checked;$("oSound").onchange=e=>{opt.sound=e.target.checked;if(eng)eng.g.gain.value=0;mix?.volume(opt.sound?opt.vol:0);voiceSync({opted:opt.sound,volume:opt.vol})};$("oVol").oninput=e=>{opt.vol=e.target.value/100;if(opt.sound)mix?.volume(opt.vol);voiceSync({volume:opt.vol})};$("oLook").oninput=e=>opt.look=+e.target.value;
// GAME-MATERIALS-001: "Enhanced visuals" (photographed materials, rooms behind the windows) is the player's choice: off until ticked, kept
// between visits. Once ticked, the mode buttons wait at the main menu while the layers (13.6 MB) load, switch on and have their shaders
// built, so none of that lands in a game. A slow download stops holding them after LIMIT: the game starts with the standard look and the
// layers switch on the next time the main menu is up. Unticked, none of this runs and the game is the one it was.
const enh=(()=>{const lab=document.createElement("label"),box=document.createElement("input"),txt=document.createTextNode(" Enhanced visuals"),LIMIT=45000,PREP=20000;let open=false,until=0,timer=0,warming=0;
  box.type="checkbox";box.id="oEnh";box.checked=ENHANCED;lab.append(box,txt);$("oPad").before(lab);
  // due: something is still to do before a game can start with the layers (fetch, switch on, draw a frame, draw everyone once more).
  const due=i=>i.wanted&&!i.failed&&(i.loading||!i.settled||warming>0),holds=i=>open&&due(i)&&!run&&!paused&&performance.now()<until;
  function show(){clearTimeout(timer);if(!open)return;const i=surf.info(),d=due(i),hold=holds(i),going=!i.enabled&&i.on;
    if(!run){txt.textContent=" Enhanced visuals"+(i.enabled&&!i.wanted&&!i.on?" (needs Medium graphics or higher)":"");document.querySelectorAll("[data-mode]").forEach(b=>b.disabled=hold);
      $("load").textContent=hold?(i.loading&&!i.waiting?"Loading enhanced visuals… "+Math.round(i.progress*100)+"%":"Preparing enhanced visuals…"):i.enabled&&i.failed?"Enhanced visuals did not load. The standard look is in use."
        :d?(paused?"Enhanced visuals "+(i.on?"update":"switch on")+" after this game.":"Enhanced visuals are still loading. You can play now; they switch on at this menu.")
        :going?"Enhanced visuals switch off after this game.":""}
    if(d||going)timer=setTimeout(show,run?1000:200)}
  async function rewarm(){warming++;until=Math.max(until,performance.now()+PREP);show();
    try{const t=performance.now();while(!scenery.done&&performance.now()-t<PREP)await new Promise(q=>setTimeout(q,100));await warm()}catch(e){console.error(e)}finally{warming--;show()}}
  const again=()=>{until=performance.now()+LIMIT;show()};box.onchange=()=>{store.set("enhanced",box.checked?1:2);surf.enable(box.checked);again()};gfx.onChange(again);
  return{open(){open=true;again()},show,rewarm,get holding(){return holds(surf.info())}}})();
// GAME-ASSET-FIDELITY-002: Data hall A's server room stands in the measured racks of the kit. Each rack block there becomes a bay of four
// ORv3 racks, fully fitted, drawn by cast/kit-rows.js: five instanced meshes for the whole room, nearer racks in more detail.
// GAME-RACK-VISUAL-COVERAGE-001: and so does every other room of rack blocks in town: Data hall B, Overlord Systems HQ and the two halls of
// each rival campus (Bureau Nine Cloud, Backlot Compute). One set of rows per room, all sharing the kit's geometry, materials and shadow
// material, so the room count adds no shader. A rack is scaled down where its block is smaller than the rack (depth, and height in the rival
// halls) and centred on it, so nothing pokes out of the block that is hit. Only the room the camera is nearest gets near and mid detail, with
// the tier's budget, the others wear the far version: the whole town never costs more than one room in detail did.
// Looks only: the blocks stay what is hit, walked round, broken, scored and saved, and a bay shows exactly while its block stands.
// Not on Low graphics or touch, where nothing of it is fetched; ?racks=0 keeps it off anywhere and ?racks=1 asks for it anywhere. There, and
// whenever the kit is missing, the blocks themselves are painted as racks by the chunk shader (RACK_F above).
// Everything happens at the main menu and nowhere else: the three kit files (265 KB) are asked for there once the rest of the scenery is
// in, the drawn versions are made there a slice a frame, their shaders are built there without stopping the picture, and every version is
// drawn once there. A game asks for nothing, builds nothing and sends nothing new to the card; it only chooses which version each rack wears.
// Cosmetic close LOD. hall-aisle.glb combines our kit-rack-orv3, kit-chassis-4u-orv3,
// kit-gpu-fhfl and the network_switch and cooling_manifold from tools/conduit_media.
// .60 x 2.286 x 1.068 m, bottom centre, front +Z. Never register as a game object.
const aisle=(()=>{
  let template=null,tried=false,blocks=[],previous=null,next=0,site=null,plot=null,fit=null;
  const matrix=new THREE.Matrix4(),at=new THREE.Vector3(),scale=new THREE.Vector3(),rot=new THREE.Quaternion();
  // Reuse triangle runs from hall-aisle GLB e2e7f7e4904a. Each source triangle
  // was baked once per copy in sequence. Keep one chassis, four cards and one switch.
  let parts;
  let bladeSource,bladeStarted=false,lowerCount;
  // Poly Haven CC0, 1K. Shared GPU resources survive hall rebuilds.
  const furnishings=new Map();
  let contact;
  function prop(name){
    if(!furnishings.has(name)){
      furnishings.set(name,null);
      L.load("cast/"+name+".glb",g=>{
        const m=g.scene.children[0];
        if(!m?.isMesh)return;
        if(name==="service-cart"){
          // A little diffuse fill for the recessed drawers under the worktop.
          m.material.emissiveMap=m.material.map;
          m.material.emissive.setRGB(.18,.18,.18);
        }
        furnishings.set(name,m);
      },undefined,()=>{});
    }
    return furnishings.get(name);
  }
  function shade(parent,x,y,z,w,d){
    if(!contact){
      const c=document.createElement("canvas");c.width=c.height=64;
      const ctx=c.getContext("2d"),a=ctx.createRadialGradient(32,32,4,32,32,32);
      a.addColorStop(0,"rgba(0,0,0,.69)");a.addColorStop(.72,"rgba(0,0,0,.44)");a.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=a;ctx.fillRect(0,0,64,64);
      contact=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
      contact.rotation.x=-Math.PI/2;contact.userData.sharedStock=true;
    }
    const o=contact.clone();o.scale.set(w,d,1);o.position.set(x,y,z);parent.add(o);
  }
  // Display models only. The textured screens are artwork, not site telemetry.
  const exhibits=[
    ["ups",1.1,.252,.252,.252,0,.11444,.2395],
    ["liquid",.3,.288,.325,.305,0,.08727,.26492],
    ["cdu",-.5,.263,.263,.263,0,.16983,.23014]
  ];
  function serviceWall(bins,dx,dz,near){
    let wall=bins.getObjectByName("Systems display");
    const close=near&&Math.hypot(dx+3.3,dz-.3)<4.4;
    if(wall)wall.visible=close;
    if(!close||dx< -3.8||dx>-.6||Math.abs(dz) > 2.78)return;
    if(!wall){
      wall=new THREE.Group();wall.name="Systems display";
      wall.userData.started=performance.now();bins.add(wall);
    }
    for(let i=0;i<exhibits.length;i++){
      if(performance.now()-wall.userData.started<400*i)break;
      const [id,z,sx,sy,sz,angle,base,face]=exhibits[i];
      if(wall.getObjectByName("Display "+id))continue;
      const m=prop("hall-"+id);
      if(!m)continue;
      const unit=m.clone();unit.name="Display "+id;unit.userData.sharedStock=true;
      unit.rotation.y=Math.PI/2+angle;unit.scale.set(sx,sy,sz);
      unit.position.set(-2.968-face,1.172+base,z);
      wall.add(unit);shade(wall,-2.968-face,1.174,z,.72,.64);
      break;
    }
  }
  function furnish(bins,near){
    const h=bins.parent;
    serviceWall(bins,man.x-h.position.x,man.z-h.position.z,near);
    if(bins.userData.stockNear!==near){
      bins.userData.stockNear=near;
      for(const o of bins.children)if(o.userData.sharedStock)o.visible=near;
      if(bins.userData.cartons)bins.count=bins.instanceMatrix.count-(near?6:0);
    }
    if(!near||Math.abs(man.x-h.position.x)>3.85||Math.abs(man.z-h.position.z)>2.85)return;
    const cart=prop("service-cart"),box=prop("stock-carton");
    if(cart&&!h.userData.cart&&man.z-h.position.z<1.1){
      const o=cart.clone();o.name="Service cart";o.userData.sharedStock=true;
      o.rotation.y=Math.PI;o.scale.setScalar(.86);o.position.set(2.78,.063,2.22);
      bins.add(o);shade(bins,2.78,.068,2.22,1.71,1.14);h.userData.cart=true;
    }
    if(box&&!bins.userData.cartons){
      const pair=new THREE.InstancedMesh(box.geometry,box.material,2);
      pair.name="Packed spares";pair.userData.sharedStock=true;
      for(let i=0;i<2;i++){
        const x=2.96+.37*i;
        pair.setMatrixAt(i,new THREE.Matrix4().makeRotationY(i?Math.PI:.04).scale(new THREE.Vector3(.86,.86,.86)).setPosition(x,1.873,-2.14));
        shade(bins,x,1.718,-2.14,.48,.66);
      }
      bins.count-=6; // Replace the last two blue bins, their handles and labels.
      bins.add(pair);bins.userData.cartons=true;
    }
  }
  function shelf(bins,stock,near){
    const close=near&&cam.position.distanceTo(at)<6;
    if(close&&!bladeStarted){
      bladeStarted=true;
      L.load("cast/gpu-blade.glb",g=>{
        const m=g.scene.children[0];
        if(m?.isMesh)bladeSource=m;
      },undefined,()=>{});
    }
    let batch=bins.getObjectByName("GPU blade shelf");
    if(close&&bladeSource&&!batch){
      batch=new THREE.InstancedMesh(bladeSource.geometry,bladeSource.material,3);
      batch.name="GPU blade shelf";
      const transform=new THREE.Matrix4().makeRotationY(Math.PI/2).scale(new THREE.Vector3(.394,.394,.394));
      for(let i=0;i<3;i++)batch.setMatrixAt(i,transform.setPosition(2.28+i*.5,1.3098,-2.2));
      bins.add(batch);
    }
    if(batch)batch.visible=close;
    // Swap only the lower display. The original assembly remains available
    // when either texture is missing or the viewer leaves the stockroom.
    const detail=close&&Math.hypot(man.x-at.x-2.78,man.z-at.z+2.2)<3.7;
    let tray=bins.getObjectByName("Bench hardware");
    if(detail&&!tray){
      const server=prop("hall-four"),sw=prop("hall-switch");
      if(server&&sw){
        tray=new THREE.Group();tray.name="Bench hardware";
        const unit=server.clone(),ether=sw.clone();
        unit.name="GPU 4U";ether.name="Ethernet 1U";
        unit.userData.sharedStock=ether.userData.sharedStock=true;
        unit.scale.set(.3105,.252,.32);unit.position.set(2.4,.8206,-2.135);
        // Tiny stand-by indicators, drawn in one batch without illuminating the room.
        const points=[],colors=[];
        function dot(x,y,z,c){points.push(x,y,z);colors.push(...c)}
        for(let i=0;i<24;i++)if(i%3!==1)dot(3.16+(i-11.5)*.0108,.771,-1.846,[.24,.82,.39]);
        for(let i=0;i<4;i++)dot(2.53,.865+i*.007,-1.829,[.19,.75,.95]);
        const board=new THREE.BufferGeometry();
        board.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
        board.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
        tray.add(new THREE.Points(board,new THREE.PointsMaterial({size:.004,vertexColors:true,toneMapped:false})));
        ether.scale.set(.232,.176,.232);ether.position.set(3.16,.7557,-1.97);
        tray.add(unit,ether);
        shade(tray,2.4,.738,-2.14,.62,.74);
        shade(tray,3.16,.738,-1.97,.54,.34);
        bins.add(tray);
      }
    }
    if(tray)tray.visible=detail;
    const skip=tray&&detail?lowerCount:0;
    stock.geometry.setDrawRange(skip,batch&&close?lowerCount-skip:Infinity);
  }
  function samples(g){
    if(parts)return parts;
    const pos=g.attributes.position,col=g.attributes.color,idx=g.index;
    if(!idx||idx.count!==79119||pos.count!==20113||!col)return null;
    const xyz=[],rgb=[];
    function part(first,end,stride,x,y,z,side=false){
      for(let i=first;i<end;i+=stride)for(let j=0;j<3;j++){
        const k=idx.getX(i*3+j);
        if(side)xyz.push(pos.getZ(k)-.308+x,pos.getY(k)+y,-pos.getX(k)-.205+z);
        else xyz.push(pos.getX(k)+x,pos.getY(k)+y,pos.getZ(k)+z);
        rgb.push(col.getX(k),col.getY(k),col.getZ(k));
      }
    }
    part(1132,11582,5,2.4,.615,-2.30);
    part(14990,20432,2,3.16,-1.0677,-2.29);
    lowerCount=xyz.length/3;
    for(let i=0;i<4;i++)part(11582,14990,24,2.25+i*.35,.1682,-1.84,true);
    part(14990,20432,2,2.78,-.5777,-2.58);
    parts=new THREE.BufferGeometry();
    parts.setAttribute("position",new THREE.Float32BufferAttribute(xyz,3));
    parts.setAttribute("color",new THREE.Float32BufferAttribute(rgb,3));
    parts.computeVertexNormals();
    return parts;
  }
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  let sequence=0;
  function indicators(n=1){
    const pts=[],seeds=[];
    function led(x,y,z){pts.push(x,y,z);seeds.push((++sequence*.61803398875)%1)}
    for(let r=0;r<n;r++){
      const offset=(r-(n-1)/2)*.6;
      for(let i=0;i<5;i++)for(let j=0;j<16;j++)led(offset-.225+j*.03,.233+i*.18,.496);
      for(let i=0;i<3;i++)for(let j=0;j<8;j++)led(offset-.21+j*.06,1.144+i*.255,.466);
      for(let i=0;i<2;i++)for(let j=0;j<16;j++)for(let k=0;k<2;k++)led(offset-.204+j*.025,1.848+i*.13+k*.053,.487);
    }
    const g=new THREE.BufferGeometry(),colors=new THREE.BufferAttribute(new Float32Array(seeds.length*3),3);
    g.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));g.setAttribute("color",colors);
    const o=new THREE.Points(g,new THREE.PointsMaterial({size:.009,vertexColors:true,toneMapped:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    o.name="Rack activity";
    let due=0,was="";
    o.onBeforeRender=()=>{
      const now=performance.now(),standby=o.parent?.userData.standby===true;
      const mode=standby?"standby":reduce.matches||gfx.tier==="low"?"steady":"active";
      if(mode===was&&(mode!=="active"||now<due||!run))return;
      was=mode;due=now+98;
      for(let i=0;i<seeds.length;i++){
        const f=seeds[i],t=Math.floor(now/(110+f*420)+f*40);
        const a=f<.23?.88:mode!=="active"?.58:Math.sin(t*17.3+i*9.2)>f-.35?.96:.16;
        if(standby)colors.setXYZ(i,a,.38*a,.028*a);
        else colors.setXYZ(i,.05*a,(f>.7?.58:1)*a,(f>.7?1:.31)*a);
      }
      colors.needsUpdate=true;
    };
    return o;
  }
  let rowLights;
  function detail(){
    const o=template.clone();o.add(indicators());
    import("./rack-finish.js").then(({cabinet})=>{
      if(plot===o&&o.parent?.parent===site)o.add(cabinet(THREE,true,smallCrowd));
    }).catch(()=>{}); // Keep measured equipment visible if trim is unavailable.
    return o;
  }
  function load(){
    tried=true;
    L.load("cast/hall-aisle.glb",g=>{
      const mesh=g.scene.getObjectByName("Equipment");
      if(!mesh?.isMesh)return;
      mesh.name="Aisle equipment";
      mesh.material.roughness=.65;
      mesh.material.emissive.setHex(0x090c10);
      const batch=new THREE.InstancedMesh(mesh.geometry,mesh.material,4);
      batch.name="Close rack row";batch.visible=false;batch.frustumCulled=false;
      const ready=()=>{template=mesh;scene.add(batch);fit=batch};
      if(renderer.compileAsync)renderer.compileAsync(batch,cam,scene).then(ready).catch(()=>{});
      else ready();
    },undefined,()=>{});
  }
  function reset(){
    if(previous&&previous.c.alive&&!previous.c.mark){place(previous.i);statics.instanceMatrix.needsUpdate=true}
    if(fit)fit.visible=false;if(rowLights)rowLights.visible=false;
    previous=null;
  }
  function index(){
    blocks=[];
    for(const h of S){
      const row=h.ids.map(i=>({c:C[i],i})).filter(({c})=>c.kind===K.rack&&!c.rx&&!c.rz&&
        [[2.5,2.3,.95],[2.9,2.2,.9]].some(a=>Math.abs(a[0]-c.sx)<.01&&Math.abs(a[1]-c.sy)<.01&&Math.abs(a[2]-c.sz)<.01));
      if(!row.length)continue;
      const mean=row.reduce((t,r)=>t+r.c.z,0)/row.length,side=Math.sign(h.z-mean)||-1;
      const lines=[...new Set(row.map(r=>+r.c.z.toFixed(2)))].sort((a,b)=>(b-a)*side);
      for(const r of row){r.turn=(lines.indexOf(+r.c.z.toFixed(2))%2?Math.PI:0)+(side<0?Math.PI:0);blocks.push(r)}
    }
  }
  function frame(){
    if(previous&&(!previous.c.alive||previous.c.mark||(!run&&!paused)))reset();
    if(plot&&plot.parent?.parent!==site){plot=null;next=0}
    if(!run||performance.now()<next||/[?&]racks=0\b/.test(location.search))return;
    next=performance.now()+120;
    if(!blocks.length)index();
    site??=scene.children.find(o=>o.name==="Site");
    const anchor=site?.getObjectByName("Fitted rack");
    const eye=cam.position;
    const bins=site?.getObjectByName("Stockroom");
    if(bins){
      bins.getWorldPosition(at);
      const near=eye.distanceTo(at)<9;
      furnish(bins,near);
      if(near&&!tried)load();
      let stock=bins.getObjectByName("Display stock");
      if(near&&template&&!stock&&samples(template.geometry)){
        stock=new THREE.Mesh(parts,template.material);stock.name="Display stock";bins.add(stock);
      }
      if(stock){stock.visible=near;shelf(bins,stock,near)}
    }
    if(anchor){
      anchor.getWorldPosition(at);
      if(eye.distanceTo(at)<8){
        if(!tried)load();
        if(template&&plot?.parent!==anchor.parent){
          plot=detail();
          plot.scale.set(.997,2.06/2.286,1.098/1.068);
          plot.position.copy(anchor.position);
          anchor.parent.add(plot);
        }
      }
      if(plot){plot.userData.standby=anchor.parent.userData.standby;plot.visible=eye.distanceTo(at)<9;anchor.visible=!plot.visible}
    }
    let closest=null,best=6;
    for(const r of blocks){
      const c=r.c;if(!c.alive)continue;
      const d=Math.hypot(eye.x-c.x,eye.z-c.z,eye.y-c.y);
      if(d<best){best=d;closest=r}
    }
    if(!closest){reset();return}
    if(!tried)load();
    if(!template)return;
    if(closest.c.mark?.rack){
      reset();
      const h=racks.halls?.find(h=>h.ids.includes(closest.i));
      if(!h||closest.owner===h)return;
      const c=closest.c;
      const o=detail();
      o.scale.set(.997,Math.min(1,c.sy/2.286),c.sz/1.068);
      h.rows.special(h.ids.indexOf(closest.i)*4+2,o);closest.owner=h;
      return;
    }
    if(closest.c.mark||previous===closest)return;
    reset();
    const {c,i,turn}=closest;
    statics.setMatrixAt(i,ZERO);statics.instanceMatrix.needsUpdate=true;
    scale.set(.997,Math.min(1,c.sy/2.286),c.sz/1.068);
    rot.setFromAxisAngle(at.set(0,1,0),turn);
    for(let j=0;j<4;j++)fit.setMatrixAt(j,matrix.compose(at.set(c.x+(j-1.5)*.6,c.y-c.sy/2,c.z),rot,scale));
    if(!rowLights){rowLights=indicators(4);scene.add(rowLights)}
    rowLights.position.set(c.x,c.y-c.sy/2,c.z);rowLights.quaternion.copy(rot);rowLights.scale.copy(scale);rowLights.visible=true;
    fit.instanceMatrix.needsUpdate=true;fit.visible=true;previous=closest;
  }
  return frame;
})();


const racks=(()=>{const q=location.search,ASK=/[?&]racks=1\b/.test(q),OFF=/[?&]racks=0\b/.test(q),HALL="Data hall A",STD="orv3",PITCH=.6,st={state:"off",blocks:0,racks:0,kb:0,ms:{}};let M=null,bufs=null,halls=null,built=false,busy=false,near=-1;
  const wanted=()=>!OFF&&(ASK||!TOUCH&&gfx.tier!=="low"),still=()=>!run&&!paused&&!$("menu").hidden,dressed=()=>{try{return!!scenery.done}catch{return false}};
  const FIT=[[2.5,2.3,.95],[2.9,2.2,.9]],fits=c=>!c.rx&&!c.rz&&FIT.some(([x,y,z])=>Math.abs(c.sx-x)<.01&&Math.abs(c.sy-y)<.01&&Math.abs(c.sz-z)<.01);
  // every room of rack blocks: the standing, unmarked blocks of one structure. Data hall A first, so rows and the tests' room stay the same.
  const rooms=()=>{const out=[];S.forEach((s,k)=>{const ids=s.ids.filter(i=>{const c=C[i];return c.kind===K.rack&&!c.mark&&fits(c)});if(ids.length)out.push({name:s.name||s.type,s:k,ids})});
    return out.sort((a,b)=>(b.name===HALL)-(a.name===HALL))};
  const FAR={near:[0,0],mid:[0,0]},tier=()=>M.BUDGET[gfx.tier]||M.BUDGET.high;
  async function get(){st.state="fetching";const t=performance.now();M=await import("./cast/kit-rows.js");
    bufs=await Promise.all(Object.values(M.files(STD)).map(f=>fetch("cast/"+f).then(r=>{if(!r.ok)throw new Error(f+" "+r.status);return r.arrayBuffer()})));
    st.kb=Math.round(bufs.reduce((n,b)=>n+b.byteLength,0)/1024);st.ms.fetch=Math.round(performance.now()-t);st.state="fetched"}
  // one room's rows. The row nearest its doors faces them; the row behind turns its back to it, so the aisle between is the hot one.
  function room(h,v,shade){const b=v.box,bw=b.max.x-b.min.x,bh=b.max.y-b.min.y,bd=b.max.z-b.min.z,mx=(b.min.x+b.max.x)/2,mz=(b.min.z+b.max.z)/2,ids=h.ids;
    const mean=ids.reduce((a,i)=>a+C[i].z,0)/ids.length,side=Math.sign(S[h.s].z-mean)||-1,line=[...new Set(ids.map(i=>+C[i].z.toFixed(2)))].sort((a,b)=>(b-a)*side);
    h.rows=M.createRows(THREE,v,{count:ids.length*4,tier:gfx.tier,shadows:!TOUCH,range:(scene.fog?.far||255)+5,shadeMaterial:shade}); // past the fog nothing shows
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
    ids.forEach((i,n)=>{const c=C[i],turn=(line.indexOf(+c.z.toFixed(2))%2?Math.PI:0)+(side<0?Math.PI:0),sc=new THREE.Vector3(Math.min(1,PITCH/bw),Math.min(1,c.sy/bh),Math.min(1,c.sz/bd)),
        cs=Math.cos(turn),sn=Math.sin(turn),ox=-mx*sc.x,oz=-mz*sc.z;
      for(let j=0;j<4;j++)h.rows.place(n*4+j,c.x+(j-1.5)*PITCH+ox*cs+oz*sn,c.y-c.sy/2-b.min.y*sc.y,c.z-ox*sn+oz*cs,turn,sc);
      x0=Math.min(x0,c.x-c.sx/2);x1=Math.max(x1,c.x+c.sx/2);z0=Math.min(z0,c.z-c.sz/2);z1=Math.max(z1,c.z+c.sz/2)});
    Object.assign(h,{cx:(x0+x1)/2,cz:(z0+z1)/2,hx:(x1-x0)/2,hz:(z1-z0)/2});return h.rows.shadeMaterial}
  // Everything up to the moment the rooms change: read the files, make the drawn versions, build their shaders. A game that begins meanwhile stops it until the next main menu.
  async function make(){let t=performance.now(),k=0;const parts={},ms=st.ms,lap=name=>{const n=performance.now(),d=n-t;ms[name]=Math.round(((ms[name]||0)+d)*10)/10;ms.slice=Math.max(ms.slice||0,Math.round(d));t=n},
      rest=async()=>{await new Promise(r=>{const late=setTimeout(r,250);requestAnimationFrame(()=>{clearTimeout(late);setTimeout(r,0)})});t=performance.now();return still()}; // let a frame be drawn, then go on
    if(!halls){for(const key of["read","fill","versions","rows","slice"])delete ms[key];
      for(const key of Object.keys(M.files(STD)))parts[key]=(await new Promise((res,rej)=>new GLTFLoader().parse(bufs[k++],"",res,rej))).scene;lap("read");if(!await rest())return false;
      const full=M.populate(THREE,parts);lap("fill");if(!await rest())return false;
      const work=M.stages(THREE,full);let v;for(;;){const s=work.next();lap("versions");if(!await rest())return false;if(s.done){v=s.value;break}}
      const found=rooms();if(!found.length){st.state="none";return false}
      let shade;for(const h of found){shade=room(h,v,shade);lap("rows");if(!await rest())return false}halls=found;bufs=null}
    // Shaders differ by where the picture goes and by the number of lights in it. The look's own target behaves as the screen does (look.js),
    // so they are built as for the screen. And the game has two numbers of lights: the gun's flash light hangs on the hand, which is hidden at
    // the menu and in a vehicle. Both sets are started here, the menu's last so it is the one in use, and waited for without stopping the picture.
    // The scene is told before each, as it is before a frame, so anything that evens the number of lights out has its say: then both are one.
    // Every room shares the same materials, so the first room's shaders are every room's.
    const keep=renderer.getRenderTarget(),had=renderer.info.programs.length,shown=hand.visible,wait=new Set(),as=on=>{hand.visible=on;scene.onBeforeRender(renderer,scene,cam,null)};renderer.setRenderTarget(null);
    try{for(const on of[!shown,shown]){as(on);for(const m of renderer.compile(halls[0].rows.group,cam,scene))wait.add(renderer.properties.get(m).currentProgram)}}finally{as(shown);renderer.setRenderTarget(keep)}lap("compile");
    for(const until=t+20000;performance.now()<until&&[...wait].some(p=>!p.isReady());)await new Promise(r=>setTimeout(r,20));
    ms.shaders=Math.round(performance.now()-t);st.built=renderer.info.programs.length-had;built=true;return still()}
  function attach(){const t=performance.now();
    for(const h of halls){const rows=h.rows;scene.add(rows.group);
      h.ids.forEach((i,n)=>{const c=C[i];c.mark={whole:true,rack:true,ids:[i],mesh:{get visible(){return rows.shown(n*4)},set visible(on){for(let j=0;j<4;j++)rows.show(n*4+j,on)}}};if(c.alive)place(i);else c.mark.mesh.visible=false})}
    statics.instanceMatrix.needsUpdate=true;near=-1;look();const had=renderer.info.programs.length,t1=performance.now();
    halls.reduceRight((draw,h)=>()=>h.rows.warm(draw),()=>renderer.render(scene,cam))(); // every room's every version in one frame
    st.ms.warm=Math.round(performance.now()-t1);st.late=renderer.info.programs.length-had;look();
    st.blocks=halls.reduce((a,h)=>a+h.ids.length,0);st.racks=st.blocks*4;st.ms.attach=Math.round(performance.now()-t);st.state="on"}
  // the camera as this frame will have it; the room it is nearest (or in) takes the tier's budget, the rest show far versions only
  function look(){cam.updateWorldMatrix(true,false);const e=cam.position;let k=0,best=1e9;
    halls.forEach((h,i)=>{const d=Math.hypot(Math.max(0,Math.abs(e.x-h.cx)-h.hx),Math.max(0,Math.abs(e.z-h.cz)-h.hz));if(d<best){best=d;k=i}});
    if(k!==near){near=k;halls.forEach((h,i)=>h.rows.setTier(i===k?tier():FAR))}for(const h of halls)h.rows.update(e,cam)}
  function detach(){for(const h of halls){for(const i of h.ids){const c=C[i];delete c.mark;if(c.alive)place(i)}h.rows.group.removeFromParent()}statics.instanceMatrix.needsUpdate=true;built=false;st.state="fetched"}
  async function tick(){if(busy||st.state==="failed"||st.state==="none")return;busy=true;
    try{if(!wanted()){if(st.state==="on"&&still())detach();return}
      if(!M){if(!dressed()||!still())return;await get()}
      if(st.state!=="on"&&still()&&(built||await make())&&still())attach()}
    catch(e){console.error(e);st.state="failed";st.error=String(e&&e.message||e);try{scenery.failed.push("racks")}catch{}}finally{busy=false}}
  setInterval(tick,400);gfx.onChange(()=>{near=-1});
  const on=()=>!!halls&&st.state==="on";
  return{tick,frame(){if(st.state==="on")look()},get rows(){return halls?halls[0].rows:null},get halls(){return halls},get budget(){return M?tier():null},
    info:()=>({...st,wanted:wanted(),rows:on()?halls[0].rows.info():null,
      halls:halls?halls.map((h,i)=>{const r=on()?h.rows.info():null;return{name:h.name,blocks:h.ids.length,racks:h.ids.length*4,detail:on()&&i===near,...(r?{on:r.on,visible:r.visible,near:r.near,mid:r.mid,far:r.far,draws:r.draws,triangles:r.triangles}:{})}}):[]})}})();
$("keys").textContent=TOUCH?"Left stick moves. Drag the right side to look. Turn your phone sideways.":"WASD to drive or move, mouse to aim, click to fire. P pauses.";bests();

// A light that comes on when you are under a roof, so rooms are never a black box.
const roomLamp=TOUCH?null:new THREE.PointLight(0xffe6c4,0,15,1.3);if(roomLamp)scene.add(roomLamp);let lampT=0,lampOn=0;
function lampIn(dt){if(!roomLamp)return;if((lampT-=dt)<0){lampT=.25;lampOn=0;if(!driving&&man.y<5){const h=rayChunks(V(man.x,man.y+1.7,man.z),V(0,1,0),9);if(h.i>=0){lampOn=1;roomLamp.userData.y=man.y+Math.min(3.4,1.7+h.t-.35)}}}roomLamp.intensity+=((lampOn?9:0)-roomLamp.intensity)*Math.min(1,dt*6);roomLamp.position.set(man.x-Math.sin(man.yaw)*1.4,roomLamp.userData.y||3,man.z-Math.cos(man.yaw)*1.4)}
// The town itself is hostile. Wherever you go, people come out of the nearest doors and at you: protesters with pocket knives,
// and the neighbors in their work clothes with whatever they own. On your own site only a few turn up at the fence.
const LOCAL={},MOB=TOUCH?6:13;let mobT=3;
function locals(dt){if(CALM||mode!=="free"&&mode!=="camp"||(mobT-=dt)>0)return;const me=who(),home=mode==="camp"&&me.z<-34,mine=foes.filter(f=>f.on&&!f.dead&&f.home===LOCAL);
  for(const f of mine)if(Math.hypot(f.x-me.x,f.z-me.z)>95){f.on=f.node.visible=false}
  mobT=home?R(16,30):R(.6,1.7);if(home&&(camp.state.raid||camp.state.raids<1)||camp.trespass?.())return;const cap=home?3:Math.min(MOB,4+gear.state.level*.4+heatV*.08),alive=foes.filter(f=>f.on&&!f.dead).length;
  if(mine.length>=cap||alive>=CROWD)return;const type=()=>Math.random()<.68?"rioter":pick(["raider","rusher","rioter","rocketeer","pyro","agent"]);
  if(home){for(let i=0;i<2;i++){const x=R(-60,60),z=R(-30,-26);if(!solid(x,z,0,.6)){const f=spawn("rioter",x,z);if(f)f.home=LOCAL}}return}
  const d=pick(doors.exits(me.x,me.z,9,46));if(d){d.hold=2.2;const x=d.x+d.nx*1.3,z=d.z+d.nz*1.3;if(!solid(x,z,0,.4)){const f=spawn(type(),x,z);if(f){f.home=LOCAL;f.ry=Math.atan2(d.nx,d.nz)}return}}
  const a=R(6.28),q=R(24,42),x=inX(me.x+Math.sin(a)*q),z=inZ(me.z+Math.cos(a)*q);if(!solid(x,z,0,.6)){const f=spawn(type(),x,z);if(f)f.home=LOCAL}}
// ---------------------------------------------------------------- frame
let last=performance.now(),slow=0,frames=0;
function frame(now){
  requestAnimationFrame(frame);let dt=clamp((now-last)/1000,0,.05);last=now;if(!directory.open()&&!victor.controls())pad?.poll(dt);if(panel.on){directory.begin();directory.end();panel.step(dt);return}step(dt)
}
// Independent street vendor. Stock and prices come exclusively from the Workbench.
const victor=(()=>{
  // Presentation only. This companion has no collision, trading or save state.
  // Independent presentation rigs, outside actors, physics and trade.
  function streetGuest(gala=false){
    let requested=false,actor,mixer,clips,current,previousX,turnSign=0,welcomed=false;
    // Retain a small set of heel and toe samples to correct cross-fade floor drift.
    const sole=[],point=new THREE.Vector3();
    let skin;
    function plant(){
      actor.updateMatrixWorld(true);
      const positions=skin.geometry.attributes.position;
      let y=Infinity;
      for(const i of sole){
        point.fromBufferAttribute(positions,i);
        skin.applyBoneTransform(i,point);
        y=Math.min(y,point.applyMatrix4(skin.matrixWorld).y);
      }
      if(Number.isFinite(y))actor.position.y-=Math.max(-.08,Math.min(.08,y));
    }
    const quarter=Math.PI/2;
    function play(name,speed=1,fade=.12){
      const next=clips[name];
      if(current!==next){
        if(current){if(fade)current.fadeOut(fade);else current.stop()}
        next.reset();
        if(fade)next.fadeIn(fade);
        next.play();current=next;
      }
      next.timeScale=speed;
    }
    function load(){
      requested=true;
      const lite=TOUCH||navigator.connection?.saveData;
      const url=gala?(lite?'cast/companion-evening-lod1.glb':'cast/companion-evening.glb'):
        (lite?'cast/companion-tang-lod1.glb':'cast/companion-tang.glb');
      L.load(url,g=>{
        const m=new THREE.AnimationMixer(g.scene),actions={};
        for(const clip of g.animations){
          const a=m.clipAction(clip);
          if(clip.name!=='Walk'&&clip.name!=='Idle'){
            a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;
          }
          actions[clip.name]=a;
        }
        if(!['Walk','Idle','Greet','TurnLeft','TurnRight'].every(k=>actions[k]))return;
        g.scene.traverse(o=>{if(o.isSkinnedMesh)skin=o});
        if(!skin)return;
        const pos=skin.geometry.attributes.position, samples=new Map();
        for(let i=0;i<pos.count;i++){
          if(pos.getY(i)>.045)continue;
          const key=Math.floor(pos.getZ(i)*20)*100+Math.floor(pos.getX(i)*16);
          if(!samples.has(key)||pos.getY(i)<pos.getY(samples.get(key)))samples.set(key,i);
        }
        sole.push(...samples.values());
        mixer=m;clips=actions;actor=g.scene;
        actor.name=gala?"Gala companion":"Street colleague";actor.visible=false;
        actor.traverse(o=>{if(o.isSkinnedMesh)o.castShadow=!lite});
        scene.add(actor);if(!gala)fitCostume(THREE,L,actor,"companion-tang");
      },undefined,()=>{});
    }
    function step(dt,range){
      if(!requested&&root.visible&&run&&range<(gala?12:15))load();
      if(!actor)return;
      if(!root.visible||range>20){
        actor.visible=false;previousX=undefined;return;
      }
      if(!run)return;
      const speed=previousX===undefined||!dt?0:Math.min(.86,Math.abs(x-previousX)/dt);
      if(previousX===undefined){
        mixer.stopAllAction();current=null;turnSign=0;welcomed=false;
        actor.rotation.y=dir*quarter;
      }
      previousX=x;
      actor.position.set(x-(gala?1.65:.91),0,gala?-38.76:-37.55);
      if(!near)welcomed=false;
      if(turnSign&&current.paused){
        actor.rotation.y+=turnSign*quarter;
        turnSign=0;play('Idle',1,0);
      }
      const target=near?Math.atan2(man.x-actor.position.x,man.z-actor.position.z):dir*quarter;
      const d=target-actor.rotation.y,delta=Math.atan2(Math.sin(d),Math.cos(d));
      if(!turnSign){
        if(speed>.001){
          actor.rotation.y=Math.sign(x-root.position.x||dir)*quarter;
          play('Walk',speed/(gala?1.125:1.644));
        }else if(Math.abs(delta)>1.04){
          turnSign=Math.sign(delta);
          play(turnSign>0?'TurnLeft':'TurnRight',near?1.9:3.8,.075);
        }else{
          actor.rotation.y+=delta*Math.min(1,dt*6);
          if(near&&!welcomed){play('Greet',gala?.88:1);welcomed=true}
          else if(!near||current!==clips.Greet||current.paused)play('Idle');
        }
      }
      mixer.update(dt);
      plant();
      actor.visible=true;
    }
    step.visible=()=>actor?.visible?actor:null;
    return step;
  }
  const colleague=streetGuest(),galaGuest=streetGuest(true);
  let guest,requested=false,bones,time=0,gait=0,energy=0,hello=0,lastX;
  function companion(dt,distance,walk){
    if(!requested&&distance<18){
      requested=true;
      L.load("cast/associate.glb",g=>{
        const actor=g.scene,skin=actor.getObjectByName("Associate");
        if(!skin?.isSkinnedMesh||skin.skeleton.bones.length!==13)return;
        bones=skin.skeleton.bones;
        guest=actor;guest.visible=false;guest.name="Business associate";
        guest.scale.setScalar(.96);guest.rotation.y=angle;
        skin.castShadow=!TOUCH;
        scene.add(guest);fitCostume(THREE,L,guest,"associate");
      },undefined,()=>{});
    }
    if(!guest)return;
    if(distance>24){guest.visible=false;lastX=undefined;return}
    const dx=lastX==null?0:Math.min(.05,Math.abs(x-lastX));lastX=x;
    time+=dt;gait=(gait+dx/1.02)%1;
    energy+=((walk?1:0)-energy)*Math.min(1,dt*11);
    hello=near?hello+dt:0;
    const nod=hello<2?Math.sin(Math.PI*hello/2)**2:0;
    const u=x+.82,v=-37.48;
    const yaw=near?Math.atan2(man.x-u,man.z-v):dir*Math.PI/2;
    const delta=yaw-guest.rotation.y;
    guest.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6);
    const sway=Math.sin(gait*2*Math.PI)*energy;
    const dip=.012+.043*energy*Math.cos(gait*2*Math.PI)**2;
    guest.position.set(u,.96*(.952-dip),v);
    bones[0].position.x=.014*sway;
    bones[1].rotation.set(.014*Math.sin(time*2.3),sway*.076,0);
    bones[2].rotation.set(.10*nod,.11*Math.sin(time*1.6)-sway*.07,0);
    for(let k=0;k<2;k++){
      const i=3+5*k,s=1-2*k,p=(gait+.5*k)%1,t=Math.max(0,2*p-1);
      const stride=(p<.5?.255-p*1.02:-.255+.51*t*t*(3-2*t))*energy/.96;
      const lift=.078*energy*Math.sin(t*Math.PI)**2;
      const down=.781-dip-lift;
      const bend=Math.acos(Math.min(1,Math.hypot(down,stride)/.781));
      const thigh=-Math.atan2(stride,down)-bend+.03;
      bones[i+2].rotation.set(thigh,0,-s*.115,'ZXY');
      bones[i+3].rotation.x=2*bend+.05;
      bones[i+4].rotation.set(-thigh-2*bend-.05,0,s*.115);
      bones[i].rotation.set(.84*stride+.035,.025*s,-s*.315);
      bones[i+1].rotation.x=-.17-(k?0:.82*nod);
    }
    // Plant the lower heel using the two fitted foot bones, without changing the street collider.
    guest.updateMatrixWorld(true);
    let sole=Infinity;
    for(const index of [7,12]){
      const m=bones[index].matrixWorld.elements;
      sole=Math.min(sole,m[13]+m[1]*(index===7?.00355:.02777)-m[5]*.09184-m[9]*.05917);
    }
    guest.position.y-=sole;
    guest.visible=true;
  }

  const root=new THREE.Group();root.name="Victor Wang";scene.add(root);root.visible=false;
  const prompt=document.createElement("button");prompt.id="victorShop";prompt.hidden=true;
  prompt.style.cssText="position:fixed;z-index:32;left:50%;top:62%;transform:translateX(-50%);background:#061c28ed;color:#bdf6ff;border:1px solid #26d6ff;border-radius:12px;font:bold 14px system-ui;padding:12px;min-height:46px;white-space:nowrap;pointer-events:auto";
  prompt.textContent=TOUCH?"Victor Wang · Trade":"Victor Wang · Trade [J]";
  document.body.append(prompt);
  let mesh,loading=false,near=false,shop=null,x=-13,dir=1,phase=0,turn=0,angle=Math.PI/2;
  let sold=false,rest=0;
  // Optional street story. No merchant, companion or pedestrian is in the rival pool.
  const banner=document.createElement("div");banner.id="nightRelay";banner.hidden=true;
  banner.style.cssText="position:fixed;top:32%;left:50%;transform:translateX(-50%);padding:7px 13px;background:#06141fef;color:#ffda8a;border:1px solid #987844;border-radius:9px;font:bold 13px system-ui;z-index:31;pointer-events:none;text-align:center;width:max-content;max-width:91vw";
  document.body.append(banner);
  let relay=false,cycle=0,wait=0,age=0,suv=null;
  const roster=new Set();
  function endRelay(){
    for(const f of roster)if(f.on&&!f.dead)layDown(f);
    roster.clear();if(suv)suv.visible=false;banner.hidden=true;
  }
  const relayKey="odc.night-relay.v1";
  let left=0;
  function saveRelay(){
    try{localStorage.setItem(relayKey,JSON.stringify({left,wait,cycle}));return true}
    catch{return false}
  }
  tick.clearRelay=()=>{
    endRelay();relay=false;left=cycle=wait=0;
    try{
      const s=JSON.parse(localStorage.getItem(relayKey));
      if(!s||!Number.isFinite(s.left)||s.left<=0||s.left>600||
        !Number.isFinite(s.wait)||s.wait<0||s.wait>120||
        !Number.isInteger(s.cycle)||s.cycle<0||s.cycle>5)return;
      ({left,wait,cycle}=s);relay=true;
    }catch{}
  };
  tick.isRelay=f=>roster.has(f);
  tick.forget=f=>roster.delete(f);
  function street(dt,active){
    banner.hidden=true;
    if(!active||!relay||!run||document.hidden)return;
    const prev=Math.ceil(left);
    left=Math.max(0,left-dt);wait=Math.max(0,wait-dt);
    if(left<=.00001){
      endRelay();relay=false;left=wait=cycle=rest=0;sold=false;saveRelay();
      say("Victor is back · Trade open");return;
    }
    if(prev!==Math.ceil(left))saveRelay();
    const local=Math.hypot(man.x+11,man.z+38.4)<26&&!camp.building&&!driving&&!panel?.on;
    if(!suv?.visible){
      if(!local||rest||document.querySelector("dialog[open]"))return;
      if(wait>0||cycle>=5){
        banner.hidden=false;banner.textContent="TRIAD   /   Victor returns in "+Math.ceil(left)+"s"+(wait<left&&cycle<5?" · SUV in "+Math.ceil(wait)+"s":"");return;
      }
      if(shop)finish(shop);
      if(!suv){
        const [geometry,source]=firstMesh(gltf["lite-crossover"]),paint=source.clone();
        paint.color.setHex(0x292e38);paint.roughness=.38;
        suv=new THREE.Mesh(geometry,paint);suv.name="Night Relay SUV";suv.rotation.y=Math.PI/2;suv.castShadow=true;scene.add(suv);
      }
      suv.visible=true;age=0;cycle++;wait=120;saveRelay();
    }
    const arriving=age<3;age+=dt;
    if(age>=35||!local){endRelay();say("Triad withdrew · Victor away");return}
    const u=Math.min(1,age/3);
    suv.position.set(-17+8*(1-(1-u)**3),0,-34.8);
    if(age>=3&&arriving){
      for(const [type,x] of [["raider",-12],["robot",-6]]){
        if(!foes.some(f=>f.type===type&&!f.on&&!f.title))continue;
        const f=spawn(type,x,-33,true);if(f)roster.add(f);
      }
    }
    const activeCount=[...roster].filter(f=>f.on&&!f.dead).length;
    if(age>=3&&!activeCount){endRelay();say("Triad clear · Victor away");return}
    banner.hidden=false;
    banner.textContent="TRIAD  /  "+cycle+"   ·   "+(age<3?"Black SUV arriving":activeCount+" rivals · "+Math.ceil(35-age)+"s")+"   ·   Trade on hold";
  }

  function load(){
    loading=true;
    L.load("cast/victor.glb",g=>{
      const m=g.scene.children[0];if(!m?.isMesh||m.morphTargetInfluences?.length!==4)return;
      mesh=m;mesh.name="Merchant walk";mesh.position.y=.951;mesh.castShadow=true;
      root.add(mesh);
    },undefined,()=>{});
  }
  function tick(dt){
    const active=mode==="camp"&&camp?.state.on;
    if(!active){sold=false;rest=0}
    street(dt,active);
    // Session-only trading break. Never interrupt the shop, a pause or a nearby visit.
    if(active&&run&&!shop){
      if(sold&&Math.hypot(man.x-x,man.z+38.4)>20){sold=false;rest=12}
      if(rest>0&&(rest=Math.max(0,rest-dt))===0){
        x=man.x<-11?-7:-15;dir=x===-7?-1:1;
        phase=turn=0;angle=dir*Math.PI/2;
      }
    }
    const distance=Math.hypot(man.x-x,man.z+38.4);
    if(active&&run&&!loading&&distance<35)load();
    root.visible=!!(active&&!relay&&!suv?.visible&&!rest&&mesh&&distance<48&&(run||paused));
    near=root.visible&&run&&!camp?.building&&!driving&&distance<3.6&&man.y<2;
    prompt.hidden=!near||!!shop;
    if(!root.visible&&guest){guest.visible=false;lastX=undefined}
    if(!root.visible||!run){colleague(dt,distance);galaGuest(dt,distance);return}
    const walk=!near&&turn<=0;
    if(walk){
      const dx=Math.min(dt*.86,dir>0?-7-x:x+15);
      x+=dir*dx;phase=(phase+dx/1.04)%1;
      if(x>=-7||x<=-15){turn=1;dir=-dir}
    }else if(!near)turn-=dt;
    const target=near?Math.atan2(man.x-x,man.z+38.4):dir*Math.PI/2;
    angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*Math.min(1,dt*8);
    colleague(dt,distance);galaGuest(dt,distance);
    companion(dt,distance,walk);
    root.position.set(x,0,-38.4);root.rotation.y=angle;
    const weights=mesh.morphTargetInfluences;
    for(let k=0;k<2;k++){
      const p=(phase+k*.5)%1,t=p*2-1;
      // Planted foot moves back exactly as far as the walk advances.
      const stride=p<.5?.26-p*1.04:-.26+.52*t*t*(3-2*t);
      const lift=p<.5?0:Math.sin(Math.PI*t);
      weights[k*2]=walk?stride:weights[k*2]*Math.max(0,1-dt*12);
      weights[k*2+1]=walk?lift:weights[k*2+1]*Math.max(0,1-dt*12);
    }
  }
  let controlsHeld=false,lastPad=null,down=[],locked=false;
  const heldKeys=new Set();
  const inRange=()=>root.visible&&run&&mode==="camp"&&camp.state.on&&!camp.building&&!driving&&man.y<2&&Math.hypot(man.x-x,man.z+38.4)<3.6;
  function clearInput(){
    pad?.letGo();drag=null;stick.x=stick.y=0;tJump=false;firing=aiming=false;
    for(const k in keys)keys[k]=false;
    $("stick").firstElementChild.style.transform="";
  }
  function finish(d,next="street"){
    if(shop!==d)return;
    tradeVoice(null);shop=null;controlsHeld=true;clearInput();d.close();d.remove();
    if(!run||mode!=="camp")return;
    if(next==="pause"){pause();return}
    if(next==="bench"){camp.openWorkbench();return}
    view.focus({preventScroll:true});
    if(locked&&!TOUCH)try{view.requestPointerLock()?.catch?.(()=>{})}catch{}
  }
  // Consume modal controls until sticks and buttons have returned to neutral.
  tick.controls=()=>{
    if(!shop&&!controlsHeld)return false;
    const p=Array.from(navigator.getGamepads?.()||[]).find(v=>v?.connected&&v.mapping==="standard");
    const pressed=p?p.buttons.map(b=>b.pressed||b.value>.35):[];
    const id=p?p.index+"/"+p.id:null;
    const hit=i=>id===lastPad&&pressed[i]&&!down[i];
    const close=hit(1),pauseKey=hit(9),go=hit(0),dir=hit(12)?-1:hit(13)?1:0;
    const tab=hit(4)||hit(14)?-1:hit(5)||hit(15)?1:0;
    lastPad=id;down=pressed;
    if(!shop){
      controlsHeld=pressed.some(Boolean)||!!p?.axes.some(v=>Math.abs(v)>.2);
      return true;
    }
    if(!inRange()||close||pauseKey){finish(shop,pauseKey?"pause":"street");return true}
    if(tab&&shop.services){shop.services.move(tab);return true}
    const buttons=Array.from(shop.querySelectorAll("button:enabled"));
    if(dir)buttons[(Math.max(0,buttons.indexOf(document.activeElement))+dir+buttons.length)%buttons.length]?.focus();
    else if(go&&buttons.includes(document.activeElement))document.activeElement.click();
    return true;
  };
  window.addEventListener("keydown",e=>{
    if(!shop){
      if(heldKeys.has(e.code)&&e.repeat){e.preventDefault();e.stopImmediatePropagation()}
      return;
    }
    heldKeys.add(e.code);e.stopImmediatePropagation();
    if(!e.repeat&&shop.services?.key(e.code)){e.preventDefault();return}
    if(e.repeat||!["Tab","Enter","Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();
    if(!e.repeat&&(e.code==="Escape"||e.code==="KeyP"))finish(shop,e.code==="KeyP"?"pause":"street");
  },true);
  window.addEventListener("keyup",e=>heldKeys.delete(e.code),true);
  for(const key of ["wheel","pointermove"])window.addEventListener(key,e=>{
    if(shop&&!shop.contains(e.target))e.stopImmediatePropagation();
    if(shop&&key==="wheel")e.stopImmediatePropagation();
  },true);
  let data;
  async function open(){
    if(!near||!inRange()||shop)return;
    locked=document.pointerLockElement===view;wasLocked=false;
    if(locked)document.exitPointerLock();
    for(const code in keys)if(keys[code])heldKeys.add(code);
    clearInput();prompt.hidden=true;lastPad=null;down=[];
    const d=shop=document.createElement("dialog");d.id="victor";
    d.style.cssText="position:fixed;inset:auto 3vw 4dvh auto;margin:0;width:min(352px,94vw);max-height:66dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:14px 16px;background:linear-gradient(155deg,#10394a,#06141f 55%);color:#e9fbff;border:1px solid #289eb7;border-radius:16px;font:14px/1.3 system-ui";
    d.innerHTML='<small style="color:#60e6ff;letter-spacing:2px">STREET EXCHANGE</small><h2 style="margin:4px 0">Victor Wang</h2><div role="status">Checking Workbench inventory…</div><section></section><button type="button">Return to street</button>';
    const body=d.querySelector("section"),status=d.querySelector("div"),exit=d.querySelector("button");
    const style="display:block;width:100%;text-align:left;min-height:44px;margin:5px 0;padding:7px 10px;font:bold 13px system-ui;border-radius:10px;border:1px solid #33657a;background:#133345;color:#ecfcff;cursor:pointer";
    exit.style.cssText=style+";text-align:center;background:transparent";exit.onclick=()=>finish(d);
    d.setAttribute("aria-label","Trade with Victor Wang");
    const pauseButton=exit.cloneNode();pauseButton.textContent="Pause";pauseButton.onclick=()=>finish(d,"pause");
    exit.style.width="64%";pauseButton.style.width="33%";pauseButton.style.marginLeft="3%";
    pauseButton.style.display=exit.style.display="inline-block";d.append(pauseButton);
    const eventButton=document.createElement("button");eventButton.type="button";eventButton.id="relayJoin";
    eventButton.style.cssText=style+";color:#ffda8a";
    eventButton.textContent="Challenge Victor · Triad signal duel";
    eventButton.onclick=()=>{
      if(!inRange()||shop!==d||relay)return;
      tradeVoice(null);d.services=null;d.classList.remove("vs");d.setAttribute("aria-label","Triad signal duel with Victor");
      d.replaceChildren();
      const h=document.createElement("h2");h.textContent="Victor Wang · Triad";
      const intro=document.createElement("p");
      intro.textContent="Match three signals to defeat Victor. Two misses end the duel. Win and he leaves for 10 minutes of Campaign play. Rival SUVs visit this block every 2 minutes. No credits at stake.";
      const meter=document.createElement("progress");meter.max=3;meter.style.cssText="width:100%;accent-color:#00c7f6";meter.setAttribute("aria-label","Victor shield");
      status.id="duel";status.style.cssText="padding:10px 0;color:#75e8ff;font-weight:bold";
      body.replaceChildren();body.hidden=false;
      d.append(h,intro,meter,status,body,exit,pauseButton);
      d.scrollTop=0;
      const signals=["Flux","Ion","Arc"];
      let shield=3,miss=0,code=-1;
      function round(){
        code=(code+1+Math.floor(Math.random()*(code<0?3:2)))%3;
        meter.value=shield;status.dataset.code=code;
        status.textContent="Shield "+shield+"/3 · Match "+signals[code]+" · Misses "+miss+"/2";
      }
      signals.forEach((label,i)=>{
        const button=item(label,()=>{
          if(shop!==d||!inRange()||relay||!button.isConnected)return;
          if(i!==code)miss++;else shield--;
          if(miss===2){finish(d);say("Victor wins · Trade open");return}
          if(shield){round();return}
          left=600;cycle=wait=0;
          if(!saveRelay()){left=0;body.replaceChildren();status.textContent="Cannot save duel. Trade remains open.";exit.focus();return}
          relay=true;sold=false;rest=0;near=false;
          finish(d);say("Victor defeated · Back in 10 active minutes");
        });
        button.id="duel"+i;
      });
      round();body.firstChild.focus({preventScroll:true});
    };
    d.insertBefore(eventButton,exit);
    d.oncancel=e=>{e.preventDefault();finish(d)};
    d.onclose=()=>finish(d);
    document.body.append(d);d.showModal();
    function item(label,fn,id){
      const b=document.createElement("button");b.type="button";b.style.cssText=style;
      b.textContent=label;b.onclick=fn;b.dataset.offer=id||"";body.append(b);return b;
    }
    // Briefings only. Leave the optional quest provider disconnected.
    let relist=null;
    tradeVoice(d);
    d.services=mountVictorServices(d,{status,section:body,onShop(){try{relist?.()}catch{status.textContent="Workbench unavailable. No order placed."}}});
    try{
      const m=await import("./tech-race-adapter.js");
      data??=camp.techRace?{catalog:camp.techRace.catalog,contractsPack:camp.techRace.contractsPack,assets:camp.techRace.assets}:await m.loadTechRacePackageData();
      if(shop!==d||!d.services||!d.open||!inRange())return;
      const a=camp.techRace||m.createNativeTechRaceAdapter({...data,campaign:camp});
      const {computePreC01BudgetReserve}=await import('./tech-race/js/tech_race_engine.mjs')
      function list(){
        const state=a.getState();body.replaceChildren();
        status.textContent="“The good parts never stay on the shelf.”";
        const h=document.createElement("p");h.style.color="#66ecff";h.textContent=state.credits.toLocaleString("en-US")+" Workbench credits · Site cash separate";body.append(h);
        try{
          const prev=a.exportExt(),budget=computePreC01BudgetReserve(prev,a.catalog)
          const seen=JSON.stringify(camp.rush)
          rushOffer(body,camp.rush,prev.credits,budget.applies?budget.discretionaryHeadroom:prev.credits,'Workbench cr',r=>{
            if(shop!==d||!d.open||!inRange()||JSON.stringify(a.exportExt())!==JSON.stringify(prev)||seen!==JSON.stringify(camp.rush))throw Error()
            const next={...prev,credits:prev.credits-rushPrice}
            if(!camp.orderRush(a,prev,next,r))throw Error()
            list();status.textContent='Rush saved · 30 seconds on foot after closing Trade.'
          })
        }catch{status.textContent='Rush unavailable. Existing parts are still available.'}
        for(const sku of state.procurement.filter(s=>["gpu_tensor_a4","chassis_4u_gpu","psu_plat_2400","switch_tor_1u","ssd_nvme_4t"].includes(s.skuId))){
          const b=item((sku.skuId==="chassis_4u_gpu"?"4U GPU blade chassis":sku.name)+"  ·  "+sku.costDisplay,()=>review(sku),sku.skuId);
          if(!sku.affordable){b.disabled=true;b.style.opacity=".65";b.textContent+=" · Insufficient credits"}
        }
      }
      function review(sku){
        const prev=a.exportExt();body.replaceChildren();
        status.textContent="One "+sku.name+" · "+sku.costDisplay+". Balance after purchase "+(prev.credits-sku.cost).toLocaleString("en-US")+" cr. "+(sku.skuId==="chassis_4u_gpu"?"Bare chassis. Add a GPU and other parts in Workbench. Mounted blade is illustrative. ":"")+(sku.reserveWarning||"");
        const cancel=item("Cancel",list);cancel.focus();
        const buy=item("Confirm purchase",()=>{
          if(buy.disabled||!buy.isConnected||shop!==d||!d.open||!inRange()||camp.techRace!==a)return;
          buy.disabled=true;
          try{
            if(JSON.stringify(a.exportExt())!==JSON.stringify(prev))throw Error();
            const draft=m.createNativeTechRaceAdapter({...data});draft.begin(prev);
            const result=draft.procurePart({skuId:sku.skuId,qty:1});
            const next=draft.exportExt();
            if(!result.ok||next.credits!==prev.credits-sku.cost)throw Error();
            try{a.begin(next);if(!camp.store())throw Error()}catch(e){a.begin(prev);throw e}
            sold=true;
            body.replaceChildren();status.textContent=sku.name+" saved to Workbench inventory. "+next.credits.toLocaleString("en-US")+" cr remaining.";
            item("Install in Hardware Workbench",()=>finish(d,"bench"),"bench").focus();
            item("Browse more parts",list);
          }catch{body.replaceChildren();status.textContent="Order unavailable. No credits spent.";item("Refresh listings",list)}
        },"confirm");
        buy.style.background="#00c7f6";buy.style.color="#041922";
      }
      relist=list;list();
    }catch{if(d.services)status.textContent="Workbench unavailable. No order placed."}
  }
  tick.galaGuest=galaGuest.visible;
  tick.colleague=colleague.visible;
  tick.associate=()=>guest?.visible?guest:null;
  tick.clearForProfile=clearInput;
  tick.status=()=>shop?null:root.visible?root:false;
  prompt.onclick=open;
  window.addEventListener("keydown",e=>{if(e.code==="KeyJ"&&!e.repeat&&near&&run&&!shop){e.preventDefault();open()}});
  return tick;
})();

// World-space status cards. Ordinary scene depth hides them behind opaque walls.
// No screen-space tracker, health simulation or interaction handlers.
let restoreMouse=false;
const directory=dossiers(opening=>{
  victor.clearForProfile();
  if(opening){
    restoreMouse=document.pointerLockElement===view;
    if(restoreMouse){wasLocked=false;document.exitPointerLock()}
  }else if(restoreMouse&&run&&!TOUCH)view.requestPointerLock()?.catch(()=>{});
});
const characterStatus=(()=>{
  const cards=[],pos=new THREE.Vector3(),choices=[];
  function make(){
    const canvas=document.createElement("canvas");canvas.width=256;canvas.height=64;
    const ctx=canvas.getContext("2d"),map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;
    const o=new THREE.Sprite(new THREE.SpriteMaterial({map,sizeAttenuation:false,depthTest:true,depthWrite:false,toneMapped:false,fog:false}));
    o.name="Character status";o.renderOrder=4;scene.add(o);
    return {o,paint(text,hp){
      const key=text+":"+hp;
      if(o.userData.status===key)return;
      o.userData.status=key;ctx.clearRect(0,0,256,64);
      ctx.fillStyle="rgba(4,17,27,.94)";ctx.beginPath();ctx.roundRect(1,1,254,62,13);ctx.fill();
      ctx.font="bold 34px system-ui";ctx.textAlign="center";ctx.fillStyle="#f1faff";
      ctx.fillText(text,128,hp==null?44:36,226);
      if(hp!=null){
        ctx.fillStyle="#3c505e";ctx.fillRect(14,44,228,11);
        ctx.fillStyle=hp<=25?"#ffba59":"#47e3b4";ctx.fillRect(14,44,Math.round(228*hp/100),11);
      }else{ctx.fillStyle="#42daff";ctx.fillRect(9,16,5,32)}
      map.needsUpdate=true;
    }};
  }
  return ()=>{
    for(const c of cards)c.o.visible=false;
    directory.begin();
    const merchant=victor.status();
    if(!run||merchant===null||panel?.open===true||camp?.building||document.querySelector("dialog[open]:not(#cvSheet)"))return directory.end();
    const w=view.clientWidth,h=view.clientHeight,limit=w<600?3:6;
    if(!w||!h)return directory.end();
    cam.updateMatrixWorld();choices.length=0;
    function add(p,height,label,hp=null,key=null,state="On site"){
      const y=(p.y||0)+height,d=(p.x-cam.position.x)**2+(p.z-cam.position.z)**2+(y-cam.position.y)**2;
      if(d>18*18||d<1)return;
      pos.set(p.x,y,p.z).project(cam);
      const x=(1+pos.x)*w/2,t=(1-pos.y)*h/2;
      if(pos.z<0||pos.z>1||x<51||x>w-51||t<Math.min(h*.29,145)||t>h*.73)return;
      choices.push({p,y,label,hp,d,x,t,key,state});
    }
    for(const a of investigators)if(a.root?.visible)add(a.root.position,2.05,a.name,null,a.key,a.moving?"Walking · Inquiry":"Available · Inquiry");
    for(const a of siteStaff)if(a.root?.visible)add(a.root.position,1.98,a.name,null,a.key,"On rounds");
    if(merchant)add(merchant.position,2.04,"Victor Wang",null,"victor",document.getElementById("victorShop").hidden?"Move closer to trade":"Trade available · J");
    const colleague=victor.colleague();if(colleague)add(colleague.position,1.94,"Phillip Tong",null,"companion-tang");
    const gala=victor.galaGuest();if(gala)add(gala.position,1.84,"Mei Ying",null,"companion-evening");
    const visitor=victor.associate();if(visitor)add(visitor.position,1.98,"Sammy Ying",null,"associate");
    for(const p of CALM?folk:visitors){
      if(!p.pose||(!CALM&&!p.drawn)||p.st==="air"||p.st==="settle")continue;
      add(p,2.09*p.sc,p.reaction?"Recovering":p.st==="run"?"Running":p.sp>.2?"Walking":p.site?"On site":"Visitor",null,p.role,p.reaction?"Recovering":p.st==="run"?"Running":p.sp>.2?"Walking":"Present");
    }
    for(const f of foes)if(f.on&&!f.dead&&f.node.visible&&(!f.mount||(!f.mount.dead&&f.mount.ride))&&f.hp>0&&f.hp0>0&&Number.isFinite(f.hp/f.hp0)){
      const hp=Math.min(100,Math.ceil(100*f.hp/f.hp0));
      const height=f.human?(f.crawl?1.05:2.16):FLY.has(f.type)?1.05:
        f.type==="tank"?3.1:f.type==="mite"?.85:f.type==="hound"?1.35:2.45*f.k;
      const role=victor.isRelay(f)?"Triad":f.human?"Rival":f.type==="tank"?"Armor":FLY.has(f.type)?"Drone":f.type==="boss"?"Boss":"Bot";
      add(f,height,role+" "+hp+"%",hp);
    }
    choices.sort((a,b)=>(b.label==="Victor Wang")-(a.label==="Victor Wang")||a.d-b.d);
    let n=0;
    const unit=(w<600?22:24)*2/(h*cam.projectionMatrix.elements[5]);
    for(const a of choices){
      if(a.key){
        const v=V(a.p.x,a.y-.45,a.p.z).sub(cam.position),length=v.length();
        if(rayChunks(cam.position,v.normalize(),length-.12).i<0)
          directory.tag(a.key,a.x,a.t-10,a.state);
        continue;
      }
      if(cards.some(c=>c.o.visible&&Math.abs(c.x-a.x)<100&&Math.abs(c.y-a.t)<29))continue;
      const c=cards[n]??(cards[n]=make());c.x=a.x;c.y=a.t;
      c.o.position.set(a.p.x,a.y,a.p.z);c.o.scale.set(unit*4,unit,1);
      c.paint(a.label,a.hp);c.o.visible=true;
      if(++n===limit)break;
    }
    directory.end();
  };
})();

function step(dt,draw=true){
  footRate=rushClock(mode==='camp'&&camp?.state.on?camp.rush:null,dt,!run||!!document.querySelector('dialog[open]'));
  victor(dt);staffWalk(dt);
  TT+=dt;clockU.value=TT;frames++;
  if(run){
    cool-=dt;if(comboT>0&&(comboT-=dt)<=0)comboN=0;heatV=Math.max(0,heatV-dt*.7);if(mode==="demo"&&(time-=dt)<=0){over("Time's up");}
    stepDozer(dt);vehicles?.step(dt);if(!driving)stepMan(dt);else if(firing)fire();nearTip(dt);stepWaves(dt);if(mode==="camp")camp.step(dt,firing&&!driving),missions?.step(dt);stepRides(dt);doors.step(dt,who(),!driving,foes);lampIn(dt);locals(dt);for(const f of foes)if(f.on)stepFoe(f,dt);tidy();spinners(dt);if(geared!==playing())tune();if(geared)loot.step(dt,who(),driving,cam);else if(loot.live.length)loot.clear();
    for(let i=rockets.length;i--;){const r=rockets[i];r.t-=dt;if(r.acc&&r.t<3.94)r.sp=Math.min(r.max,r.sp+r.acc*dt);const st=r.sp*dt,h=rayChunks(r.p,r.d,st+.2);let hit=h.i>=0||r.p.y<.1||r.t<=0;if(r.by==="me"){for(const f of foes)if(f.on&&!f.dead&&Math.hypot(f.x-r.p.x,f.y+(f.type==="boss"&&!f.crawl?1.8:1)-r.p.y,f.z-r.p.z)<(f.type==="tank"?2.5:f.type==="boss"?2:1.4))hit=true;for(const c of cars)if(Math.hypot(c.x-r.p.x,c.z-r.p.z)<1.8&&r.p.y<1.9)hit=true}else{const m=who();if(Math.hypot(m.x-r.p.x,m.z-r.p.z)<1.5&&r.p.y<3)hit=true}
      if(hit&&r.lob)for(let k=0;k<4;k++)arms.ignite(r.p.x+R(-1,1),Math.max(.04,r.p.y-.4),r.p.z+R(-1,1),null,R(4,7),1.1);if(hit){rockets.splice(i,1);explode(r.p.x,Math.max(.4,r.p.y),r.p.z,r.r,r.by);continue}r.p.addScaledVector(r.d,st);if(r.lob){r.d.multiplyScalar(r.sp);r.d.y-=r.lob*dt;r.sp=r.d.length();r.d.divideScalar(r.sp);puff(r.p.x,r.p.y,r.p.z,0,.2,0,.17,-.2,.13,pick([0xffc04a,0xff8a26]),.95,2);if(Math.random()<.4)puff(r.p.x,r.p.y,r.p.z,0,.5,0,.07,.25,.45,0x2a2622,.35);continue}if(r.by==="me")r.d.y-=dt*(r.smaw?.02:.04);{const to=r.guide?.();if(to&&r.t<3.7){wd.copy(to).sub(r.p);if(wd.length()>4)r.d.lerp(wd.normalize(),Math.min(1,dt*4.2)).normalize()}}if(r.smaw){r.roll+=dt*9;const w=1.2*(1-Math.min(1,(4-r.t)*1.2));r.p.x+=Math.cos(r.roll)*dt*w;r.p.y+=Math.sin(r.roll)*dt*w;for(let k=0;k<(TOUCH?2:5);k++){const u=k/5*st;puff(r.p.x-r.d.x*(u+.5),r.p.y-r.d.y*(u+.5),r.p.z-r.d.z*(u+.5),R(-.5,.5)-r.d.x*3,R(-.2,.7),R(-.5,.5)-r.d.z*3,.2,R(1.1,1.9),R(1.1,2.1),pick([0xd6d0c6,0xb4ada3,0x938c84]),.4)}for(let k=0;k<4;k++)puff(r.p.x-r.d.x*(.45+k*.2),r.p.y-r.d.y*(.45+k*.2),r.p.z-r.d.z*(.45+k*.2),0,0,0,.42-k*.08,-1.6,.1,k?0xff9230:0xfff0c4,1,1);continue}puff(r.p.x,r.p.y,r.p.z,R(-.4,.4),R(-.2,.6),R(-.4,.4),.35,1,.8,0x9a9490,.45);puff(r.p.x,r.p.y,r.p.z,0,0,0,.7,-1,.12,0xffa040,1,1)}
    stepBits(dt);stepFolk(dt,TT);stepCars(dt);
    for(const p of props)if(p.down&&p.down<3){p.down+=dt;if(p.kind==="lamp"&&p.down<2.2&&Math.random()<dt*14){sparks(p.x,.3,p.z,4,0x9fd8ff,4);if(p.rx>1.4&&!p.smash){p.smash=1;const s=Math.sin(p.ry)*5.2,c=Math.cos(p.ry)*5.2;for(let i=0;i<14;i++)puff(p.x+s,.3,p.z+c,R(-2,2),R(1,4),R(-2,2),R(.03,.08),0,R(.5,1),0xe8f6ff,.9,-1,12);sparks(p.x+s,.3,p.z+c,12,0xfff0c0);sound("glass",p.x+s,p.z+c)}}p.vy-=17*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(0,p.y+p.vy*dt);const e=Math.exp(-dt*2);p.vx*=e;p.vz*=e;p.rx=Math.min(1.52,p.rx+dt*(1.2+p.rx*4));setProp(p)}
    for(let i=springs.length;i--;){const s=springs[i];if((s.t-=dt)<0){springs.splice(i,1);continue}for(let k=0;k<3;k++)puff(s.x,.3,s.z,R(-1,1),R(9,12),R(-1,1),.22,.25,1.3,0xc8ebfa,.6,0,6)}
    for(let i=gibs.length;i--;){const g=gibs[i],p=g.g.position,low=g.low||.14;if(p.y>low||g.v.y>0){g.v.y-=16*dt;p.addScaledVector(g.v,dt);g.g.quaternion.premultiply(Q.setFromAxisAngle(g.ax,g.w*dt));
        if(solid(p.x,p.z,p.y-.3,.1,.5,.2)){g.v.x*=-.3;g.v.z*=-.3;p.addScaledVector(g.v,dt*2)}
        if(g.meat&&opt.blood&&Math.random()<dt*46)puff(p.x,p.y,p.z,R(-.8,.8),R(-.5,1),R(-.8,.8),R(.05,.12),0,1.2,pick([0x8a0508,0x6a0205]),1,-1,13,Math.random()<.5?"blood":0);
        if(p.y<low){p.y=low;g.v.y=g.v.y<-2.4?-g.v.y*.3:0;g.v.x*=.55;g.v.z*=.55;g.w*=.45;if(g.v.y){if(g.meat){if(opt.blood)stain(p.x,p.z,R(.7,1.3),0x7a0306);sound("splat",p.x,p.z)}else if(g.hard)sound("clang",p.x,p.z);else oil(p.x,.2,p.z,5)}}}
      }
    if(mix&&opt.sound&&run)listen(dt);
    if(eng&&opt.sound){const v=Math.abs(driving?seat.v||0:0)*(seat===dozer?1:seat.id?.8:1.5);eng.g.gain.value=driving&&seat.id!=="heli"?.075+v*.004:.012;eng.o.frequency.value=31+v*3.6;eng.o2.frequency.value=15.5+v*1.9;eng.f.frequency.value=150+v*16}
  }
  if(run)remains.step(dt,cam.position,(x,z,s)=>stain(x,z,s,0x6a0205));stepParts(dt);flash.intensity*=Math.exp(-dt*9);shake*=Math.exp(-dt*6.5);$("hurt").style.opacity=Math.max(0,$("hurt").style.opacity-dt*1.3);if(whiteV>0){whiteV=Math.max(0,whiteV*Math.exp(-dt*11)-dt*.2);whiteEl.style.opacity=whiteV}
  let n=0;for(let i=tracers.length;i--;){const t=tracers[i];if((t.t-=dt)<0||n>=60){tracers.splice(i,1);continue}dummy.position.copy(t.a).lerp(t.b,.5);dummy.lookAt(t.b);dummy.scale.set(1,1,t.a.distanceTo(t.b));dummy.updateMatrix();tracerMesh.setMatrixAt(n++,dummy.matrix)}tracerMesh.count=n;tracerMesh.instanceMatrix.needsUpdate=true;
  n=0;let sr=0;for(const r of rockets)if(r.smaw&&smawMesh&&sr<8){dummy.position.copy(r.p);dummy.scale.set(1,1,1);dummy.lookAt(wt.copy(r.p).add(r.d));dummy.rotateZ(r.roll||0);dummy.updateMatrix();smawMesh.setMatrixAt(sr++,dummy.matrix)}else if(!r.lob&&n<20){dummy.position.copy(r.p);dummy.scale.set(1,1,1);dummy.lookAt(wt.copy(r.p).add(r.d));dummy.updateMatrix();rocketMesh.setMatrixAt(n++,dummy.matrix)}rocketMesh.count=n;rocketMesh.instanceMatrix.needsUpdate=true;if(smawMesh){smawMesh.count=sr;smawMesh.visible=sr>0;smawMesh.instanceMatrix.needsUpdate=true}
  arms.step(run?dt:0,driving||camp?.engineer?null:guns[gi2],firing&&run&&!driving&&guns[gi2].ammo>0&&man.rel<=0,fireHook);
  // camera
  if(!mode){const a=TT*.05+.6;cam.position.set(Math.cos(a)*62,30,Math.sin(a)*62+6);cam.lookAt(0,0,2)}
  else if(driving&&seat!==dozer)vehicles.camera(dt,innerHeight>innerWidth?1.35:1);
  else if(driving){if(TT-lookT>1.8&&Math.abs(dozer.v)>1)camYaw*=Math.exp(-dt*1.4);const a=dozer.ry+camYaw,k=1-Math.exp(-dt*7),tall=innerHeight>innerWidth?1.35:1,D=12*tall;wt.set(dozer.x-Math.sin(a)*D*Math.cos(aimPitch),4.2-Math.sin(aimPitch)*D*1.15,dozer.z-Math.cos(a)*D*Math.cos(aimPitch));if(cam.position.distanceTo(wt)>40)cam.position.copy(wt);else cam.position.lerp(wt,k);cam.position.y=Math.max(1.2,cam.position.y);cam.lookAt(dozer.x+Math.sin(a)*7,2.6+Math.max(0,aimPitch)*16,dozer.z+Math.cos(a)*7)}
  else if(hero.camera(dt,true));
  else{cam.position.set(man.x,man.y+1.62+Math.abs(Math.sin(man.bob))*.045,man.z);cam.rotation.set(man.pitch,man.yaw,0,"YXZ")}
  {const out=!!mode&&!driving&&hero.active();if(!out)hero.node.visible=false;hero.grip(out);if(out)hero.pose(run?dt:0,camp?.engineer?null:guns[gi2])}
  {const f=driving||!mode?62:62+((guns[gi2].zoom||52)-62)*man.aim;if(Math.abs(cam.fov-f)>.02){cam.fov=f;cam.updateProjectionMatrix()}}
  // A shake is a quick sway, the same at any frame rate, and small knocks do not move the view at all.
  if(shake>.05&&!STILL&&opt.shake){const s=(shake-.05)*(driving?.3:.075);cam.position.x+=Math.sin(TT*61)*s;cam.position.y+=Math.sin(TT*47+1.3)*s;cam.rotation.z+=Math.sin(TT*39+.7)*s*.06}
  const w=mode?who():{x:0,z:0},sx=Math.round(w.x/3)*3,sz=Math.round(w.z/3)*3;sun.target.position.set(sx,0,sz);sun.position.set(sx-58,50,sz+48);
  stepTrain();botT+=dt;if(draw){stepSkyline();stepTrees();stepRobots(botT);botT=0}stepLabels(dt);if(run&&(hudT-=dt)<0){hudT=.09;hud()}
  seeU.value.set(who().x,2+(who().y||0),who().z,mode&&driving?1:0);if(draw){drawLounge();drawTown?.();drawService();surf.frame(cam.position,!run&&!paused&&!$("menu").hidden);aisle();racks.frame();characterStatus();renderer.render(scene,cam)}
}


// Architectural skins use the existing standing panels as their sole owners.
// Neither the model nor any mesh in this pass participates in the simulation.
// One walk-in model home. Retain the original wall and furnishing collision cells.
const isLounge=s=>s.type==="house"&&s.face===1&&Math.abs(s.x+57.27)<.2&&Math.abs(s.z+11.7)<.1;
const loungePane=(s,c)=>isLounge(s)&&c.kind===K.glass&&c.y<3;
function loungeScene(){
  const home=S.find(isLounge);
  if(!home)return ()=>{};
  const trim=new THREE.MeshStandardMaterial({color:0xf6e7c9,roughness:.58});
  const bronze=new THREE.MeshStandardMaterial({color:0x27343b,roughness:.47});
  const glass=new THREE.MeshBasicMaterial({color:0x8fcdda,side:THREE.DoubleSide,transparent:true,opacity:.115,depthWrite:false});
  const room=new THREE.Group();room.name="Model home";scene.add(room);
  const cube=new THREE.BoxGeometry(),frame=[],props=[],floor=[];
  function box(parent,material,x,y,z,w,h,d){
    const m=new THREE.Mesh(cube,material);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  for(const i of home.ids){
    const c=C[i];
    if(c.y<.3&&c.kind===6)floor.push(c);
    if(loungePane(home,c)){
      const g=new THREE.Group(),w=Math.max(c.sx,c.sz),h=c.sy;
      g.position.set(c.x,c.y,c.z);
      if(c.sz>c.sx)g.rotation.y=c.x>home.x?Math.PI/2:-Math.PI/2;
      else if(c.z<home.z)g.rotation.y=Math.PI;
      for(const sign of [-1,1]){
        box(g,trim,sign*(w/2-.035),0,0,.074,h,.312);
        box(g,trim,0,sign*(h/2-.035),0,w-.068,.074,.32);
        box(g,bronze,sign*(w/2-.089),0,0,.031,h-.15,.12);
        box(g,bronze,0,sign*(h/2-.089),0,w-.18,.031,.12);
      }
      box(g,bronze,0,0,0,.038,h-.17,.128);
      box(g,bronze,0,h*.18,0,w-.17,.026,.118);
      box(g,trim,0,-h/2-.035,.08,w+.145,.066,.46);
      const pane=new THREE.Mesh(new THREE.PlaneGeometry(w-.16,h-.16),glass);g.add(pane);
      for(const mat of [trim,bronze]){
        const bars=g.children.filter(b=>b.material===mat);
        const batch=new THREE.InstancedMesh(cube,mat,bars.length);
        bars.forEach((b,i)=>{b.updateMatrix();batch.setMatrixAt(i,b.matrix);g.remove(b)});
        g.add(batch);
      }
      scene.add(g);frame.push({g,i,c});
    }
  }
  const layout=[
    ["Sofa",-2.7,-1.6,0,0],["Chair",-2.6,1.4,Math.PI,.22],
    ["Lamp",-2.6,1.4,0,-.55],["Console",2.6,1.5,Math.PI,0],["Shelf",2.8,-1.8,0,0]
  ];
  let tried=false,ready=false;
  room.visible=false;
  function load(){
    tried=true;
    L.load("cast/lounge.glb",({scene:model})=>{
      for(const [name,x,z,turn,dx] of layout){
        const i=home.ids.find(i=>Math.abs(C[i].x-home.x-x)<.01&&Math.abs(C[i].z-home.z-z)<.01&&C[i].sx===1.5);
        const o=model.getObjectByName(name);
        if(i===undefined||!o?.isMesh)return;
        o.material.emissiveMap=o.material.map;
        o.material.emissive.setRGB(.44,.315,.21);
        o.rotation.y=turn;o.position.set(home.x+x+dx,.317,home.z+z);
        room.add(o);props.push({i,c:C[i],g:o});
        if(name==="Lamp"){
          const bulb=new THREE.Mesh(new THREE.SphereGeometry(.073,10,6),new THREE.MeshBasicMaterial({color:0xffd597}));
          bulb.position.set(0,1.23,0);o.add(bulb);
        }
      }
      const felt=new THREE.MeshStandardMaterial({color:0x884d31,emissive:0x28160f,roughness:1});
      box(room,felt,home.x-2.6,.314,home.z-.1,2.2,.005,3.8);
      const seam=new THREE.MeshBasicMaterial({color:0xd8ad7b});
      for(const sign of [-1,1]){
        box(room,seam,home.x-2.6+sign*.99,.317,home.z-.1,.02,.002,3.58);
        box(room,seam,home.x-2.6,.317,home.z-.1+sign*1.79,2,.002,.02);
      }
      box(room,trim,home.x,3.211,home.z,9.54,.065,7.58);
      const warm=new THREE.MeshBasicMaterial({color:0xffe4b5});
      for(const x of [-2.3,2.3])box(room,warm,home.x+x,3.155,home.z,.84,.05,.39);
      // Local contact shade. No dynamic lights or additional shadow pass.
      const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
      const ctx=canvas.getContext("2d"),fade=ctx.createRadialGradient(32,32,4,32,32,32);
      fade.addColorStop(0,"#241508bc");fade.addColorStop(.56,"#23160784");fade.addColorStop(1,"#23160700");
      ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
      const shade=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false});
      for(const {g} of props){
        const shadow=new THREE.Mesh(new THREE.PlaneGeometry(g.name==="Lamp"?.5:2.03,1.18),shade);
        shadow.rotation.x=-Math.PI/2;shadow.position.y=.004;g.add(shadow);
      }
      ready=true;
    },undefined,()=>{});
  }
  return ()=>{
    const d=Math.hypot(cam.position.x-home.x,cam.position.z-home.z);
    if(!tried&&run&&d<24)load();
    const show=ready&&!home.down&&floor.every(c=>c.alive)&&d<(TOUCH?17:23);
    room.visible=show;
    for(const set of [frame,props])for(const p of set){
      const on=p.c.alive&&(set===frame?d<55:show);
      if(on===p.on)continue;
      p.g.visible=p.on=on;
      if(on){statics.setMatrixAt(p.i,ZERO);statics.instanceMatrix.needsUpdate=true}
      else if(p.c.alive){place(p.i);statics.instanceMatrix.needsUpdate=true}
    }

  };
}


let drawTown=null;const drawLounge=loungeScene();
// A supplied model turned into plain metres. 0: unit box standing on its back face. 1: unit box about its middle. 2: a light pole, 5.4 m tall, foot at zero.
function fitting(gl,mode){
  let m;gl.scene.updateMatrixWorld(true);gl.scene.traverse(o=>{if(o.isMesh&&!m)m=o});const from=m.geometry,n=from.attributes.position.count,P=new Float32Array(n*3),N=new Float32Array(n*3),v=V(),nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
  for(let i=0;i<n;i++){v.fromBufferAttribute(from.attributes.position,i).applyMatrix4(m.matrixWorld).toArray(P,i*3);v.fromBufferAttribute(from.attributes.normal,i).applyMatrix3(nm).normalize().toArray(N,i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("normal",new THREE.BufferAttribute(N,3));if(from.attributes.uv){const U=new Float32Array(n*2);for(let i=0;i<n;i++){U[i*2]=from.attributes.uv.getX(i);U[i*2+1]=from.attributes.uv.getY(i)}g.setAttribute("uv",new THREE.BufferAttribute(U,2))}g.setIndex(from.index);g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(V()),c=b.getCenter(V());
  if(mode===2){const k=5.4/s.y;let x=0,q=0;for(let i=0;i<n;i++)if(P[i*3+1]<b.min.y+s.y*.05){x+=P[i*3];q++}g.translate(-x/q,-b.min.y,-c.z);g.scale(k,k,k)}
  else{g.translate(-c.x,-c.y,mode?-c.z:-b.min.z);g.scale(1/s.x,1/s.y,1/s.z)}
  return{g,map:m.material.map,normalMap:m.material.normalMap,loose:m.material}}
function townSkin(kit){
  const shapes=new Map(), placements=new Map(), facade=new THREE.Object3D();
  const ink=document.createElement("canvas");ink.width=2048;ink.height=1024;
  const ctx=ink.getContext("2d");
  const shops=[
    ["Grocery","CEDAR  MARKET","GROCERY   /   PRODUCE","#154941","#edd6a6"],
    ["Diner","WAYFARER","CAFÉ    •    DINER","#722a25","#ffe3af"],
    ["Hardware store","BRICK & BEAM","HARDWARE   /   SUPPLY","#233e56","#f6bf65"],
    ["Data hall A","NORTH   /   01","COMPUTE   HALL","#143a54","#a8ebff"],
    ["Data hall B","NORTH   /   02","COMPUTE   HALL","#143a54","#a8ebff"],
    ["Town hall","CIVIC  HALL","CEDAR   VALLEY","#24453e","#dfc28d"]
  ];
  shops.forEach(([,title,sub,bg,fg],i)=>{
    ctx.save();ctx.translate(i%2*1024,Math.floor(i/2)*256);
    ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256);
    ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(16,16,992,224);
    ctx.textAlign="center";ctx.fillStyle=fg;ctx.font="bold 100px Georgia,serif";
    ctx.fillText(title,512,135,890);
    ctx.font="bold 34px Arial,sans-serif";ctx.fillText(sub,512,197,640);
    for(const x of [66,798])ctx.fillRect(x,184,160,3);
    ctx.restore();
  });
  const signs=new THREE.CanvasTexture(ink); signs.colorSpace=THREE.SRGBColorSpace;signs.anisotropy=4;
  const atlas=kit.scene.getObjectByName("Bay").material.map;
  atlas.anisotropy=4;
  // Surface codes: 0 atlas, 1 glazed, 2 painted, 3 sign, 4 clapboard, 5 distant panes.
  const finish=new THREE.MeshStandardMaterial({map:atlas,roughness:.79,envMapIntensity:.39});
  finish.onBeforeCompile=shader=>{
    shader.uniforms.uSee=seeU;shader.uniforms.uSign={value:signs};
    shader.vertexShader="attribute float part;varying float surface;varying vec3 front;\n"+shader.vertexShader
      .replace("#include <begin_vertex>","#include <begin_vertex>\nsurface=part; front=(instanceMatrix*vec4(position,1.)).xyz; if(part>2.5&&part<3.5){vMapUv=instanceColor.xy+uv*vec2(instanceColor.z,.25);vColor.rgb=vec3(1.);}");
    shader.fragmentShader="varying float surface;varying vec3 front;uniform sampler2D uSign;uniform vec4 uSee;\n"+shader.fragmentShader
      .replace("#include <map_fragment>",`
        if(uSee.w>.5){
          vec3 sd=uSee.xyz-cameraPosition;
          float su=dot(front-cameraPosition,sd)/max(.001,dot(sd,sd));
          float sq=length(front-cameraPosition-sd*clamp(su,0.,1.));
          if(su<.93&&front.y>.5&&sq<mix(2.4,3.6,su)&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>smoothstep(2.,3.6,sq)*.9+.1)discard;
        }
        vec3 ray=normalize(cameraPosition-front);
        if(surface<.5){
          vec3 finish=texture2D(map,vMapUv).rgb;
          diffuseColor.rgb*=finish*1.24+vec3(.075,.065,.055);
        }
        else if(surface<1.5){
          // Sky reflected above the eaves, darker neighbouring facades below.
          float across=front.x+front.z+3.5*(ray.x+ray.z);
          float slope=front.y+10.*ray.y;
          float roofline=3.7+1.3*abs(fract(across*.155)-.5)+.52*sin(across*2.);
          float sky=smoothstep(roofline-.13,roofline+.13,slope);
          sky*=.55+.23*sin(across*1.4);
          float shade=step(.73,fract(dot(floor(front.xz/3.),vec2(.391,.713))));
          diffuseColor.rgb*=mix(vec3(.028,.075,.085),vec3(.26,.43,.61),sky)+shade*vec3(.052,.03,.01);
        }
        else if(surface>4.5){
          vec2 pane=abs(vMapUv-.5);
          float rail=min(min(pane.x,pane.y),.5-max(pane.x,pane.y));
          diffuseColor.rgb=mix(vec3(.29,.26,.21),vec3(.044,.09,.123)+pow(vMapUv.y,3.)*vec3(.09,.14,.16),smoothstep(.012,.036,rail));
        }
        else if(surface>3.5){
          float lap=fract(front.y/.165);
          diffuseColor.rgb*=.78+.22*smoothstep(.01,.21,lap);
          diffuseColor.rgb*=mix(.6,1.,smoothstep(.02,.17,.5-abs(vMapUv.x)-vMapUv.y*.5));
        }
        else if(surface>2.5)diffuseColor.rgb*=texture2D(uSign,vMapUv).rgb;
        diffuseColor.rgb*=mix(.45,1.,smoothstep(0.,1.,front.y));
      `)
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nif(surface>.5&&surface<1.5)roughnessFactor=.16;")
      .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nif(surface>.5&&surface<1.5)metalnessFactor=.44;");
    surf.fitting(shader);
  };
  function addShape(name,g,kind=2){
    const n=g.attributes.position.count;
    g.setAttribute("part",g.attributes._glass||new THREE.BufferAttribute(new Float32Array(n).fill(kind),1));
    if(!g.attributes.uv)g.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(2*n),2));
    shapes.set(name,g);placements.set(name,[]);
  }
  kit.scene.traverse(o=>{if(o.isMesh)addShape(o.name,o.geometry,0)});
  // John's door, window and porch use the same finish, so they fade and shade with the wall they sit on.
  const skins={};for(const[name,k]of[["OakDoor","door"],["ShutterWindow","window"],["PlainWindow","window"],["ShutterWindowFar","window-far"],["PlainWindowFar","window-far"],["Porch","porch"]]){const f=fittings[k],m=finish.clone();m.map=f.map;m.normalMap=f.normalMap;m.map.anisotropy=TOUCH?1:4;m.onBeforeCompile=finish.onBeforeCompile;skins[name]=m;let g=f.g;
    // Beside a door there is no room for shutters, so keep the frame alone.
    if(/^Plain/.test(name)){g=f.g.clone();const at=f.g.index.array,x=f.g.attributes.position,keep=[];for(let i=0;i<at.length;i+=3)if([0,1,2].every(q=>{const n=at[i+q],w=Math.abs(x.getX(n));return w<.3||w<.36&&Math.abs(x.getY(n))>.4}))keep.push(at[i],at[i+1],at[i+2]);g.setIndex(keep)}
    addShape(name,g,0)}
  surf.attach(finish,...Object.values(skins));
  // Profile in depth / height, extruded along the span. Local +Z faces the street.
  function profile(name,outline){
    const shape=new THREE.Shape(outline.map(([z,y])=>new THREE.Vector2(-z,y)));
    const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2);
    addShape(name,g);
  }
  profile("Sill",[[0,-.5],[.62,-.5],[.65,-.15],[1,-.08],[1,.22],[.94,.32],[0,.5]]);
  profile("Casing",[[0,-.5],[.88,-.5],[1,-.39],[1,.39],[.88,.5],[0,.5]]);
  profile("Cap",[[0,-.5],[1,-.5],[1,-.2],[.5,.5],[0,-.2]]);
  const triangle=new THREE.Shape([[-.5,-.5],[.5,-.5],[0,.5]].map(([x,y])=>new THREE.Vector2(x,y)));
  addShape("Pediment",new THREE.ExtrudeGeometry(triangle,{depth:1,bevelEnabled:false}),4);
  addShape("Pane",new THREE.PlaneGeometry(1,1),5);
  addShape("Downpipe",new THREE.CylinderGeometry(.5,.5,1,8).translate(0,0,.5));
  // Each arc follows one of the original eight tower segments in each course.
  function band(name,outline){
    const points=outline.map(([radius,y])=>new THREE.Vector2(radius,y));
    addShape(name,new THREE.LatheGeometry(points,6,-Math.PI/8,Math.PI/4));
  }
  band("Cistern",[[0,-.69],[3.35,-.69],[3.43,-.61],[3.43,.61],[3.35,.69],[0,.69]]);
  band("Strap",[[3.26,-.06],[3.49,-.055],[3.49,.055],[3.26,.06]]);
  band("Canopy",[[3.13,-.08],[3.59,-.05],[3.59,.07],[.32,.91],[.26,1.18],[0,1.22]]);
  function put(c,key,x,y,z,w,h,t,angle=0,color=0xffffff,far=58,other=null,roll=0,offset=0){
    facade.position.set(x+Math.sin(angle)*offset,y,z+Math.cos(angle)*offset);
    facade.rotation.set(0,angle,roll,"YXZ");facade.scale.set(w,h,t);facade.updateMatrix();
    const m=facade.matrix.clone();
    const spot={c,other,m,tint:new THREE.Color(color),far:far*far,
      bounds:new THREE.Sphere(facade.position.clone(),Math.hypot(w/2,h/2,t)+(key==="Cistern"||key==="Strap"||key==="Canopy"?3.6:0))};placements.get(key).push(spot);return spot;
  }
  addShape("Letter",new THREE.PlaneGeometry(1,1),3);
  // Cut the painted sign into independent panels so it comes apart with the wall.
  function signBand(s,panels,y,height,face){
    const ix=shops.findIndex(row=>row[0]===s.name);
    if(ix<0||!panels.length)return;
    panels.sort((a,b)=>face*(a.x-b.x));
    panels.forEach((c,i)=>{
      const tile=new THREE.Color((ix%2+i/panels.length)/2,.75-Math.floor(ix/2)/4,.5/panels.length);
      const a=face>0?0:Math.PI, backing=s.type==="hall"?.25:.13;
      put(c,"Casing",c.x,y,c.z,c.sx,height+.12,.18,a,0x3b3027,80,null,0,backing);
      put(c,"Letter",c.x,y,c.z,c.sx,height,.01,a,tile,80,null,0,backing+.19);
    });
  }
  const stone=0xd2bd9e,ivory=0xe3dac3,iron=0x263637;
  for(const s of S){
    if(!["house","shop","hall","rival","civic","fence","tower"].includes(s.type)||C[s.ids[0]].mark)continue;
    const parts=s.ids.map(id=>C[id]),house=s.type==="house",shop=s.type==="shop",hall=s.type==="hall"||s.type==="rival";
    const entry=parts.find(c=>c.color===0x5b2f1f);
    if(shop&&(!entry||s.name==="Security office"))continue; // detached booth has a different origin
    const face=entry?Math.sign(entry.z-s.z):1;
    const finishColor=[0xe6d9c1,0xc0c8bd,0xe0c1a2,0xc6ced1][s.ids[0]%4];
    const glass=parts.filter(c=>c.kind===K.glass);
    const top=house?(glass.some(c=>c.y>3)?5.92:3.22):shop?5.52:hall?8.32:7.6;
    for(const c of parts){
      const side=c.sx<c.sz, dir=side?Math.sign(c.x-s.x):Math.sign(c.z-s.z);
      const a=side?dir*Math.PI/2:dir>0?0:Math.PI,w=side?c.sz:c.sx;
      const out=(key,y,width,h,t,color=0xffffff,off=.13,far=55,other=null)=>
        put(c,key,c.x,y,c.z,width,h,t,a,color,far,other,0,off);
      if(s.type==="fence"){
        if(c.color===0xf1eee6){
          for(const x of [-.58,.58])put(c,"Casing",c.x+x,.53,c.z-.076,.115,1.06,.152,0,ivory,32);
          put(c,"Sill",c.x,.95,c.z-.09,w,.095,.18,0,ivory,40);
        }
        continue;
      }
      if(s.type==="tower"){
        if(c.y>13.4){
          const angle=Math.atan2(c.x-s.x,c.z-s.z);
          put(c,"Cistern",s.x,c.y,s.z,1,1,1,angle,c.color,105);
          put(c,"Strap",s.x,c.y-.69,s.z,1,1,1,angle,0x475861,105);
          if(c.y>17.5)put(c,"Canopy",s.x,c.y+.70,s.z,1,1,1,angle,0x53636b,105);
        }
        if(c.y>13.4&&c.y<14.1){
          const ang=Math.atan2(c.x-s.x,c.z-s.z);
          put(c,"Casing",c.x,13.98,c.z,3.05,.085,.08,ang,iron,90,null,0,1.73);
          for(const dx of [-.93,0,.93])put(c,"Downpipe",c.x+dx*Math.cos(ang),13.59,c.z-dx*Math.sin(ang),.07,.9,.07,ang,iron,90,null,0,1.73);
        }
        continue;
      }
      const store=shop&&!side&&dir===face;
      const next=()=>parts.find(p=>p.x===c.x&&p.z===c.z&&Math.abs(p.y-c.y-c.sy)<.01);
      if(c.kind===K.glass){
        if(loungePane(s,c)||store&&c.y>1.5)continue;
        const height=store?2.48:house?1.52:shop?1.95:hall?1.91:2.1;
        const y=store?1.62:c.y,width=w*(store?.99:house?1.10:1.02);
        const variant=store?"Store":house?(s.ids[0]%3?"Bay":"Sash"):"Mill";
        const second=store?next():null;
        const fitted=house&&s.ids[0]%3>0;
        out("Casing",y,width+.125,height+.13,.07,house?finishColor:stone,.128,65,second);
        out("Pane",y,width,height,.02,0xffffff,.233,82,second);
        if(fitted){const W=(width+.1)*1.6,H=height+.24,tight=entry&&Math.abs(entry.y-c.y)<2&&Math.hypot(entry.x-c.x,entry.z-c.z)<W/2+1;out(tight?"PlainWindow":"ShutterWindow",y,W,H,.3,0xffffff,.12,TOUCH?8:15);{const l=out(tight?"PlainWindowFar":"ShutterWindowFar",y,W,H,.3,0xffffff,.12,TOUCH?24:44);l.min=(TOUCH?8:15)**2}c.fling={kind:"window",x:c.x,y,z:c.z,a,w:W,h:H,t:.3};continue}
        out(variant,y,width,height,house?.31:.245,0xffffff,.251,house?37:45,second);
        out("Sill",y-height/2-.024,width+.21,.14,.48,house?finishColor:stone,.117,52,second);
        out("Cornice",y+height/2+.05,width+.22,.16,.31,ivory,.132,44,second);
        if(store||house){
          for(const q of [-1,1]){
            const dx=q*(width/2+.02);
            put(c,"Casing",c.x+dx*Math.cos(a),y,c.z-dx*Math.sin(a),.092,height,.24,a,store?0x35453c:finishColor,41,second,0,.15);
          }
        }
        if(house&&s.ids[0]%2){
          for(const q of [-1,1])put(c,"Casing",c.x+q*Math.cos(a)*(width/2+.23),y,c.z-q*Math.sin(a)*(width/2+.23),.32,height,.11,a,0x284745,38,null,0,.148);
        }
      }else if(c===entry){
        const base=c.y-c.sy/2, height=house?2.34:2*c.sy, other=next();
        out("Casing",base+height/2,w*1.04,height,.05,0x293332,.14,58,other).leaf=1;
        if(house){out("OakDoor",base+height/2,w*1.04,height,.22,0xffffff,.13,60,other).leaf=1;c.fling={kind:"door",x:c.x,y:base+height/2,z:c.z,a,w:w*1.04,h:height,t:.22};
          const deck=parts.filter(p=>p.sy===.2&&p.color===0xb8a88a).sort((p,q)=>Math.hypot(p.x-c.x,p.z-c.z)-Math.hypot(q.x-c.x,q.z-c.z))[0]||c;put(deck,"Porch",c.x,.56,c.z+face*1.12,2.15,1.12,1.95,a,0xffffff,60)}
        else out("Portal",base+height/2,w*1.04,height,.39,0xffffff,.195,52,other).leaf=1;
        out("Sill",base+height+.04,w+.32,.18,.48,stone,.15,52,other);
        out("Sill",.15,w+.4,.29,.76,stone,.11,50);
      }
      if(house&&c.kind===K.brick&&c.sx===.95&&!next()){
        put(c,"Casing",c.x,c.y+.50,c.z-.49,1.19,.18,.98,0,stone);
        for(const x of [-.25,.25])put(c,"Downpipe",c.x+x,c.y+.77,c.z-.16,.32,.42,.32,0,0x924835);
      }
      if((house||shop||hall||s.type==="civic")&&Math.abs(c.y+c.sy/2-top)<.01){
        out(house?"Belt":"Crown",top-.06,w+.025,house?.19:.37,house?.12:.38,ivory,.116,73);
        if(shop){
          out("Cornice",3.32,w,.16,.25,stone,.12);
          if(side||(dir===face&&Math.abs(c.x-s.x)>6&&s.name==="Grocery"))out("Transom",4.30,w*.80,.91,.25,0xffffff,.154,48);
        }
        if(hall){
          out("Belt",3.94,w,.19,.22,0x8cbccd,.158,75);
          if(side||dir<0)out("Transom",5.53,w*.89,1.35,.26,0xffffff,.16);
        }
      }
      if(shop&&c.rx){
        // Folded valance and canopy struts let the cloth cast a shadow over the shop.
        for(const q of [-1,1])put(c,"Casing",c.x+q*c.sx*.45,2.68,c.z,.06,.06,1.35,face>0?0:Math.PI,iron,34,null,0,-.64);
        put(c,"Casing",c.x,2.73,c.z+face*.73,c.sx,.20,.058,face>0?0:Math.PI,c.color,47);
      }
      if(shop&&c.kind===0&&c.y>6){
        out("Casing",6.26,w+.018,1.16,.405,shops.find(r=>r[0]===s.name)[3],-.17,73);
        out("Belt",6.24,w,.117,.13,stone,.232,70);
        out("Crown",6.8,w+.025,.24,.56,stone,-.04,67);
        out("Cornice",5.81,w+.02,.14,.26,stone);
      }
    }
    const extent=[0,0];
    for(const p of parts){
      const side=Number(p.sx<p.sz),t=side?p.sx:p.sz;
      if(t===.24||t===.30)extent[side]=Math.max(extent[side],side?Math.abs(p.z-s.z):Math.abs(p.x-s.x));
    }
    // Tie porch trim, stone footings and clerestory ribs to individual wall bays.
    for(const c of parts){
      const side=c.sx<c.sz,w=side?c.sz:c.sx;
      const normal=side?Math.sign(c.x-s.x):Math.sign(c.z-s.z);
      const a=side?normal*Math.PI/2:normal>0?0:Math.PI;
      const depth=side?c.sx:c.sz;
      if((depth===.24||depth===.3)&&c.y<top){
        const edge=side?Math.abs(c.z-s.z):Math.abs(c.x-s.x);
        const outside=edge+.01>=extent[Number(side)];
        const end=Math.sign(side?c.z-s.z:c.x-s.x)*(w*.5-(side?0:.02));
        if(outside){
          put(c,"Casing",c.x+(side?0:end),c.y,c.z+(side?end:0),.255,c.sy,.166,a,house?finishColor:stone,62,null,0,.10);
        }
        if(c.color!==0x5b2f1f&&c.y<1.5){
          put(c,"Sill",c.x,.405,c.z,w,.18,.245,a,house?0xa6a297:stone,52,null,0,.104);
        }
        if(hall&&side&&c.y<4.32){
          put(c,"Casing",c.x,c.y,c.z-w*.46,.14,c.sy,.34,a,0x495765,64,null,0,.07);
          if(c.y>2.3)put(c,"Transom",c.x,2.94,c.z,w*.69,1.12,.24,a,0x7f9193,47,null,0,.155);
        }
      }
      if(house&&c.sx===.18&&c.sz===.18){
        for(const y of [.47,2.56])put(c,"Sill",c.x,y,c.z-.185,.37,.26,.37,0,ivory,38);
        put(c,"Casing",c.x,.58,c.z-.154,.308,.64,.308,0,stone,38);
      }
      if(house&&c.kind===K.shingle&&!c.rx&&!c.rz){
        put(c,"Belt",c.x,c.y-.075,c.z+face*c.sz/2,c.sx,.24,.11,face>0?0:Math.PI,ivory,50);
      }
      if(hall&&c.kind===5&&c.y>top&&c.sy>1){
        for(const dir of [-1,1]){
          put(c,"Transom",c.x,c.y,c.z+dir*c.sz/2,c.sx*.91,c.sy*.78,.22,dir<0?Math.PI:0,0x939da4,65);
          put(c,"Casing",c.x,c.y+.86,c.z+dir*c.sz/2,c.sx+.12,.15,.14,dir<0?Math.PI:0,iron,62);
        }
      }
    }
    if(house){
      const slopes=parts.filter(c=>c.kind===K.shingle&&(c.rx||c.rz));
      const across=!!slopes[0].rz;
      const halfWidth=(Math.max(...slopes.map(c=>c.y))-top-.07)*1.2/.62;
      const facing=across?Math.sign(-s.x):face;
      const candidates=slopes.filter(c=>Math.abs(facing*(across?c.x-s.x:c.z-s.z)-halfWidth/2)<.02);
      if(s.ids[0]%4!==1&&candidates.length){
        const c=candidates[Math.floor(candidates.length/2)];
        const a=across?facing*Math.PI/2:facing>0?0:Math.PI;
        const h=top+halfWidth*.31;
        const x=across?s.x+facing*(halfWidth*.5+.46):c.x,z=across?c.z:s.z+facing*(halfWidth*.5+.46);
        put(c,"Casing",x,h+.32,z,1.63,1.23,1.92,a,finishColor,65,null,0,-1.92);
        put(c,"Pediment",x,h+1.19,z,1.65,.56,1.94,a,finishColor,65,null,0,-1.91);
        put(c,"Transom",x,h+.43,z,1.22,.81,.15,a,0xffffff,48,null,0,.01);
        put(c,"Sill",x,h+.02,z,1.34,.105,.22,a,ivory,50);
        for(const q of [-1,1]){
          put(c,"Casing",x+Math.cos(a)*q*.47,h+1.24,z-Math.sin(a)*q*.47,
            1.23,.12,2.22,a,c.color,65,null,-q*.553,-2.04);
        }
      }
    }
    if(shop){
      const band=parts.filter(c=>c.kind===1&&c.y>4.6&&c.sz===.24&&Math.sign(c.z-s.z)===face);
      signBand(s,band.slice(1,-1),4.38,1.65,face);
      for(const q of [-1,1]){
        const wall=parts.filter(c=>c.sx===.24&&(c.x-s.x)*q>0);
        const anchor=wall.find(c=>c.z>s.z&&c.y>4.5);
        if(!anchor)continue;
        if(q===-face)put(anchor,"Escape",anchor.x,3.42,s.z,5.8,6.16,1.44,q*Math.PI/2,0xffffff,44,
          wall.find(c=>c.y<1.4&&c.z<s.z&&c.z>s.z-2),0,.122);
        for(const c of wall){
          if(Math.abs(c.z-s.z)>4.15)put(c,"Downpipe",c.x,c.y,c.z,.133,c.sy,.133,q*Math.PI/2,iron,58,null,0,.19);
          if(c.y>4.6){
            put(c,"Casing",c.x,c.y+.91,c.z,c.sz,.46,.19,q*Math.PI/2,stone,60);
            put(c,"Crown",c.x,c.y+1.15,c.z,c.sz,.19,.32,q*Math.PI/2,ivory,60);
          }
        }
      }
      const rear=parts.filter(c=>c.sz===.24&&(c.z-s.z)*face<0);
      const garage=rear.find(c=>c.x>s.x&&c.y<1.5);
      if(garage)put(garage,"Garage",s.x,1.89,garage.z,4.2,3.18,.31,face>0?Math.PI:0,0xffffff,52,rear.find(c=>c.x<s.x&&c.y<1.5),0,.13);
    }
    if(hall){
      for(const c of parts){
        if(c.sz!==.3||c.z<s.z)continue;
        const x=c.x+c.sx*.46;
        put(c,"Casing",x,c.y,c.z,.14,c.sy,.22,0,0x647380,72,null,0,.15);
        if(c.y<2&&Math.abs(c.x-s.x)>8){
          put(c,"Sill",c.x,.58,c.z,c.sx,.70,.48,0,0x79848a,65,null,0,.13);
          put(c,"Transom",c.x,1.61,c.z,1.74,.94,.37,0,0x6b7c83,43,null,0,.16);
        }
      }
    }
    if(hall||s.type==="civic"){
      const band=parts.filter(c=>Math.abs(c.y+c.sy/2-top)<.01&&c.z>s.z&&c.sz<.31);
      const b=Math.floor(band.length/2);
      signBand(s,band.slice(b-2,b+2),top-1.13,1.28,1);
    }
    if(house){
      const roof=parts.filter(c=>c.kind===K.shingle&&(c.rx||c.rz)),ax=!!roof[0].rz;
      const peak=Math.max(...roof.map(c=>c.y)),rise=(peak-top-.07)*1.2,span=rise/.62;
      const ends=parts.filter(c=>c.y>top&&c.y<top+rise&&Math.min(c.sx,c.sz)===.2);
      for(const q of [-1,1]){
        const gable=ends.filter(c=>q*(ax?c.z-s.z:c.x-s.x)>0);
        const anchor=gable.sort((a,b)=>b.y-a.y)[0];
        if(!anchor)continue;
        const x=ax?s.x:anchor.x,z=ax?anchor.z:s.z,a=ax?(q>0?0:Math.PI):q*Math.PI/2;
        put(anchor,"Pediment",x,top+rise/2,z,span*2,rise,.173,a,anchor.color,75);
        put(anchor,"Belt",x,top,z,span*2,.16,.24,a,finishColor,70,null,0,.101);
        put(anchor,"Transom",x,top+rise*.38,z,1.03,.67,.21,a,0xffffff,46,null,0,.182);
        for(const p of [-1,1]){
          const dx=p*span*.5;
          put(anchor,"Casing",x+Math.cos(a)*dx,top+rise*.5,z-Math.sin(a)*dx,
            Math.hypot(span,rise)+.16,.20,.17,a,finishColor,71,null,-p*Math.atan(.62),.248);
        }
      }
      for(const c of roof){
        const y=top+.02,q=Math.sign(ax?c.x-s.x:c.z-s.z),w=ax?c.sz:c.sx;
        if(c.y<top+rise/3){
          const x=ax?s.x+q*span:c.x,z=ax?c.z:s.z+q*span,a=ax?q*Math.PI/2:q<0?Math.PI:0;
          put(c,"Casing",x,y,z,w,.225,.255,a,finishColor,75,null,0,-.204);
          put(c,"Sill",x,y+.055,z,w,.142,.134,a,iron,62,null,0,.05);
        }
        if(Math.abs(c.y-peak)<.01&&q>0)put(c,"Cap",ax?s.x:c.x,top+rise+.15,ax?c.z:s.z,w,.17,.49,ax?Math.PI/2:0,c.color,68,null,0,-.245);
      }
    }
  }
  // Keep vehicles and pedestrians grounded on touch devices without another shadow pass.
  const shade=document.createElement("canvas");shade.width=shade.height=96;
  const brush=shade.getContext("2d"),falloff=brush.createRadialGradient(48,48,0,48,48,48);
  falloff.addColorStop(0,"#050d16ec");falloff.addColorStop(.51,"#070d18a0");falloff.addColorStop(1,"#06081000");
  brush.fillStyle=falloff;brush.fillRect(0,0,96,96);
  const tint=new THREE.CanvasTexture(shade);tint.colorSpace=THREE.SRGBColorSpace;
  const contacts=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:tint,transparent:true,depthWrite:false,opacity:.79}),
    1+cars.length+residents.length+props.length);
  contacts.frustumCulled=false;contacts.name="Town/Contact";scene.add(contacts);
  function shadow(o,w,h){
    if(o.y>1||o.y<-.25)return;
    facade.position.set(o.x,.023,o.z);facade.rotation.set(0,o.ry||0,0);facade.scale.set(w,1,h);
    facade.updateMatrix();contacts.setMatrixAt(contacts.count++,facade.matrix);
  }
  function shadeGround(){
    contacts.count=0;
    shadow(dozer,4.6,6.45);if(vehicles?.on)for(const v of vehicles.list)if(v.ok&&v.y<1)shadow(v,v.id==="heli"?3.4:4.9,v.id==="heli"?11:8);
    for(const c of cars)shadow(c,3.4,5.68);
    for(const p of residents)shadow(p,1.22,.91);
    for(const p of props)if(!p.down)shadow(p,p.kind==="tree"?3.1:1.2,p.kind==="tree"?3.1:1.2);
    contacts.instanceMatrix.needsUpdate=true;
  }
  // Keep a single draw per visible profile; never instantiate an Object3D per window.
  const batches=[];
  for(const [name,items] of placements){
    if(!items.length)continue;
    const mesh=new THREE.InstancedMesh(shapes.get(name),skins[name]||finish,items.length);
    mesh.name="Town/"+name;mesh.frustumCulled=false;
    mesh.receiveShadow=true;mesh.castShadow=["Sill","Casing","Pediment","Crown","Cap","Porch"].includes(name);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0,col);mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);batches.push({mesh,items,slots:[]});
  }
  // One compact visual buffer. Keep stable simulation indices in statics, including resets.
  const visible=chunkMesh(C.length);statics.visible=false;
  const districts=S.map(s=>{
    const box=new THREE.Box3();
    for(const id of s.ids){const c=C[id];box.expandByPoint(V(c.x,c.y,c.z))}
    box.expandByScalar(2);
    if(!TOUCH){
      // Project the conservative building bounds toward its cast shadow.
      box.max.x+=box.max.y*1.17;box.min.z-=box.max.y;
    }
    return {box,ids:Array.from({length:s.ids.at(-1)+1-s.ids[0]},(_,i)=>s.ids[0]+i),active:false};
  });
  const attributes=m=>[m.instanceMatrix,m.instanceColor,m.geometry.attributes.aOrig,m.geometry.attributes.aSize];
  const dst=attributes(visible),src=attributes(statics);
  const frustum=new THREE.Frustum(),pv=new THREE.Matrix4();
  let version=-1;
  // Nearest buildings first, so walls hidden behind them are skipped rather than painted over.
  const sortedAt=V(1e9,0,0);
  return ()=>{
    shadeGround();
    let resort=false;
    if(sortedAt.distanceToSquared(cam.position)>16){
      resort=true;sortedAt.copy(cam.position);
      for(const d of districts){d.near=d.box.distanceToPoint(cam.position);if(d.near<70)d.ids.sort((a,b)=>cam.position.distanceToSquared(C[a])-cam.position.distanceToSquared(C[b]))}
      districts.sort((a,b)=>a.near-b.near);
      for(const {items} of batches){for(const p of items)p.near=p.bounds.center.distanceToSquared(cam.position);items.sort((a,b)=>a.near-b.near)}
    }
    cam.updateMatrixWorld();pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    for(const {mesh,items,slots} of batches){
      // A parked camera should not stream the same instance buffers every frame.
      let count=0,changed=false;
      for(const p of items){
        if(p.near>17000)break;
        if(!p.c.alive||p.leaf&&p.c.open||(p.other&&!p.other.alive)||cam.position.distanceToSquared(p.bounds.center)>p.far||p.min&&cam.position.distanceToSquared(p.bounds.center)<p.min||!frustum.intersectsSphere(p.bounds))continue;
        if(slots[count]!==p){
          slots[count]=p;mesh.setMatrixAt(count,p.m);mesh.setColorAt(count,p.tint);changed=true;
        }
        count++;
      }
      mesh.visible=!!count;mesh.count=count;
      if(changed)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
    // Reserve a metre around projected shadow bounds to avoid edge flicker.
    for(const plane of frustum.planes)plane.constant+=1;
    let rebuild=resort||version!==statics.instanceMatrix.version;
    for(const d of districts){
      const active=d.near<(TOUCH?150:235)&&frustum.intersectsBox(d.box);
      if(d.active!==active){d.active=active;rebuild=true}
    }
    if(!rebuild)return;
    let at=0;
    for(const {active,ids} of districts){
      if(!active)continue;
      for(let i=0;i<src.length;i++){
        const n=src[i].itemSize,from=src[i].array,to=dst[i].array;
        for(let k=0,o=at*n;k<ids.length;k++)for(let j=0,f=ids[k]*n;j<n;j++)to[o++]=from[f+j];
      }
      at+=ids.length;
    }
    visible.count=at;
    for(const a of dst)a.needsUpdate=true;
    version=statics.instanceMatrix.version;
  };
}

// ---------------------------------------------------------------- load
const L=new GLTFLoader(),names=["town-facades","town-door","town-window","town-window-far","town-porch","town-light","lite-crawler","lite-crossover",...roles.map(r=>"town-"+r),"lite-security","lite-stalker","breaker","sprinter","overlord","tank","raider-drone","gun-ak47-lite","gun-shotgun","gun-launcher","gun-m4","gun-m4-lite","gun-m240-lite"];let got=0;
const img=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
// Everyone paints their own sign. One sheet holds them all; a person's number picks the cell.
const SIGNS=["NO AI","NO DATA|CENTERS","PUBLIC|HEARING","SAVE OUR|OAKS","HUMANS|FIRST","UNPLUG|IT","ROBOTS|GO HOME","STOP|THE HUM","OUR WATER|NOT YOUR|CHATBOT","KEEP IT|RURAL","WHO PAYS|THE POWER|BILL?","FARMS NOT|SERVER|FARMS","HONK IF|YOU'RE|HUMAN","NOT IN MY|BACKYARD","AI ATE MY|HOMEWORK","SAVE THE|CREEK","I MISS|THE QUIET","TREES|NOT TOKENS"],RAGE=["BURN IT|DOWN","SMASH THE|MACHINES","NO MORE|MACHINES","DEATH TO|THE CLOUD","KILL THE|SERVERS","PULL THE|PLUG"],SC=5,SR=5;
let signs=null,boards=null;const INK=["#a81d18","#15233f","#111111","#0d5a2b","#5a1470"];
function lettering(g,x,y,w,h,text,n){const l=text.split("|"),r=(q=>()=>(q=(q*16807)%2147483647)/2147483647)(n*977+13);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2);g.rotate((r()-.5)*.07);g.textAlign="center";g.textBaseline="middle";g.fillStyle=INK[n%INK.length];const lh=h*.88/l.length;l.forEach((t,i)=>{let z=lh*.98;g.font="900 "+z+"px "+(n%3===1?"Impact, 'Arial Narrow', Arial":"Arial, sans-serif");const m=g.measureText(t).width;if(m>w*.9){z*=w*.9/m;g.font="900 "+z+"px "+(n%3===1?"Impact, 'Arial Narrow', Arial":"Arial, sans-serif")}g.save();g.translate((r()-.5)*w*.03,(i-(l.length-1)/2)*lh);g.rotate((r()-.5)*.05);g.fillText(t,0,z*.04);g.restore()});g.restore()}
function sheet(paper){const W=TOUCH?1280:2560,H=W*.62,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");[...SIGNS,...RAGE].forEach((t,i)=>{const x=i%SC*W/SC,y=(i/SC|0)*H/SR;if(paper){g.fillStyle=["#ece4d2","#d9c49a","#e9e9e4"][i%3];g.fillRect(x,y,W/SC,H/SR)}lettering(g,x,y,W/SC,H/SR,t,paper?i*5:i)});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=TOUCH?2:8;return t}
function board(){return boards??=sheet(true)}
function placard(m,y,first){signs??=sheet(false);m=m.clone();m.onBeforeCompile=s=>{s.uniforms.ink={value:signs};s.vertexShader="varying vec3 sl;varying float cell;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>\nsl=position;cell=mod(who+${first}.,${SIGNS.length}.);`);s.fragmentShader="varying vec3 sl;varying float cell;uniform sampler2D ink;\n"+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>\nvec2 st=(sl.xy-vec2(0.,${y}))/vec2(.45,.27)+.5;if(sl.z>.16&&all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)))){float cn=floor(cell+.5);vec4 p=texture2D(ink,vec2((mod(cn,${SC}.)+st.x)/${SC}.,1.-(floor(cn/${SC}.)+1.-st.y)/${SR}.));diffuseColor.rgb=mix(diffuseColor.rgb,p.rgb,p.a);}`)};m.customProgramCacheKey=()=>"sign"+y+first;return m}
function firstMesh(g){let m;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});const geo=m.geometry.clone().applyMatrix4(m.matrixWorld);return[geo,m.material]}
(async()=>{
  const [grass,asphalt]=await Promise.all([img("cast/grass_ground_Diffuse.jpg"),img("cast/asphalt_02_Diffuse.jpg")]);paintGround(grass,asphalt);surf.load();surf.onChange(on=>{paintGround(on?null:grass,on?null:asphalt,true);enh.show();if(on&&!TOUCH)enh.rewarm()}); // layers come on behind the menu; everyone is then drawn once more there, so the new shaders are built before play needs them
  {const m=new URLSearchParams(location.search).get("mood")||"";if(m)surf.mood(/wet/.test(m)?1:0,/night/.test(m)?1:0)} // for review: ?mood=wet, night or night-wet
  await Promise.all(names.map(async n=>{for(let k=0;k<3&&!gltf[n];k++)try{gltf[n]=await L.loadAsync("cast/"+n+".glb")}catch(e){if(k===2){if(!CALM&&roles.some(r=>n==="town-"+r))break;throw e;}await new Promise(r=>setTimeout(r,500))}$("load").textContent="Loading the town… "+Math.round(++got/names.length*100)+"%"}));
  for(const[k,mode]of[["door",0],["window",0],["porch",1],["window-far",0]])fittings[k]=fitting(gltf["town-"+k],mode);
  {const f=fitting(gltf["town-light"],2),p=f.g.attributes.position,n=f.g.attributes.normal,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const lit=p.getX(i)<-.55&&p.getY(i)>4.9&&n.getY(i)<-.35;col.set(lit?0xfff3d0:p.getY(i)<.45?0x4c565e:0x77838c).toArray(c,i*3)}f.g.setAttribute("color",new THREE.BufferAttribute(c,3));propMesh.lamp.geometry=f.g;propMesh.lamp.material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.45,envMapIntensity:.7});surf.glow(propMesh.lamp.material)}
  drawTown=townSkin(gltf["town-facades"]);
  new RGBELoader().loadAsync("cast/kloofendal_48d_partly_cloudy_puresky_hdri.hdr").then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;scene.background=t;scene.backgroundIntensity=.71;const p=new THREE.PMREMGenerator(renderer),dark=scene.environment;scene.environment=p.fromEquirectangular(t).texture;dark?.dispose();hemi.intensity=.63;for(const m of[mat,matBits,ground.material,far.material,vmat])m.envMapIntensity=.48}).catch(()=>{});
  const d=gltf["lite-crawler"].scene;d.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});d.scale.setScalar(1.12);dozer.node.add(d);
  {const g=gltf["gun-launcher"].scene.clone();g.scale.setScalar(1.7);g.position.set(0,3.55,0);g.rotation.y=Math.PI;dozer.node.add(g)}
  for(const r of roles)if(gltf["town-"+r])makeCrowd(r,gltf["town-"+r]);
  {const[g,m]=firstMesh(gltf["lite-crossover"]);carMesh=new THREE.InstancedMesh(g,m,cars.length);cars.forEach((c,i)=>{carMesh.setColorAt(i,col.set(c.color));setCar(c)});carMesh.castShadow=true;carMesh.frustumCulled=false;scene.add(carMesh)}
  for(const k of["sprinter","overlord","tank"])gltf[k].scene.traverse(o=>{if(!o.isMesh||!o.material.map)return;if(k==="tank"){o.material.metalness=.35;o.material.envMapIntensity=.8}else o.material.envMapIntensity=1.6;o.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.09,.04)*smoothstep(.12,.45,diffuseColor.r-max(diffuseColor.g,diffuseColor.b))*2.4;")}});
  for(const g of guns)if(gltf[g.file]){g.node=arms.place(g,gltf[g.file].scene.clone());hand.add(g.node)}hand.visible=false;
  for(const t in MANY)if(!HUMAN[t]?.bodies&&!/^bot-/.test(BOT[t]||""))for(let i=0;i<(t==="raider"?Math.ceil(MANY[t]/2):MANY[t]);i++)newFoe(t);
  stepFolk(.016,0);$("load").textContent="";document.querySelectorAll("[data-mode]").forEach(b=>b.disabled=false);document.body.dataset.ready="1";enh.open();
})().catch(e=>{$("load").textContent="The game files didn't load. Reload the page to try again.";console.error(e)});
requestAnimationFrame(frame);

// ---------------------------------------------------------------- scenery beyond the fence
// Looks only: nothing here is read by movement, aiming, damage or scoring. It loads after the
// game is playable, and a file that fails to load just leaves that piece out.
const scenery={towers:0,train:null,failed:[]};
// Each tower is photographed from where the camera stands and shown as that photo, then photographed
// again once the view of it has turned by about a degree. Same tower, same light, far less to draw.
const stage=new THREE.Scene(),stageSun=new THREE.DirectionalLight(sun.color,sun.intensity),stageSky=new THREE.HemisphereLight(hemi.color,hemi.groundColor,hemi.intensity),hoards=[],lens=new THREE.PerspectiveCamera(20,.5,20,700),toBoard=V();
stageSun.position.set(-58,50,48);stage.add(stageSun,stageSky);gfx.follow(stageSun);
function skyBoard(g){
  const box=new THREE.Box3().setFromObject(g),mid=box.getCenter(V()),s=box.getSize(V()),wide=Math.hypot(s.x,s.z)*.5+1,tall=s.y*.5+1,H=TOUCH?512:1024,W=Math.max(64,Math.ceil(H*wide/tall/4)*4);
  const shot=new THREE.WebGLRenderTarget(Math.min(W,H*2),H,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shot.texture,transparent:true,depthWrite:false,fog:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,premultipliedAlpha:true}));
  // The photo is already multiplied by its own coverage, so the edge must not be multiplied again.
  m.material.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace("#include <map_fragment>","diffuseColor*=texture2D(map,vMapUv,-.8);").replace("#include <premultiplied_alpha_fragment>","").replace("#include <tonemapping_fragment>","float cover=max(gl_FragColor.a,1e-4);gl_FragColor.rgb/=cover;\n#include <tonemapping_fragment>").replace("#include <colorspace_fragment>","#include <colorspace_fragment>\ngl_FragColor.rgb*=cover;")};
  m.position.copy(mid);m.renderOrder=-10;m.visible=false;scene.add(m);hoards.push({g,m,shot,mid,wide,tall,from:null,env:null});
}
function photograph(b){
  const d=toBoard.copy(b.mid).sub(cam.position).length(),near=d-b.wide,half=Math.atan(b.tall/near),keep=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
  lens.position.copy(cam.position);lens.up.set(0,1,0);lens.lookAt(b.mid);lens.fov=2*half*180/Math.PI;lens.aspect=b.wide/b.tall;lens.near=Math.max(5,near*.6);lens.far=d+b.wide*2+20;lens.updateProjectionMatrix();
  stage.environment=scene.environment;stageSky.intensity=hemi.intensity;stage.add(b.g);renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,0);renderer.setRenderTarget(b.shot);renderer.clear();renderer.render(stage,lens);
  renderer.setRenderTarget(keep);renderer.setClearColor(clear,alpha);renderer.shadowMap.autoUpdate=auto;stage.remove(b.g);
  b.m.quaternion.copy(lens.quaternion);b.m.position.lerpVectors(cam.position,b.mid,near/d);b.m.scale.set(2*near*Math.tan(half)*lens.aspect,2*near*Math.tan(half),1);b.m.visible=true;b.from=(b.from||V()).copy(cam.position);b.env=scene.environment;
}
function stepSkyline(){
  let worst=null,most=.018;
  for(const b of hoards){
    if(!b.from||b.env!==scene.environment){photograph(b);continue}
    const off=cam.position.distanceTo(b.from)/b.mid.distanceTo(cam.position);
    if(off>.12)photograph(b);else if(off>most){most=off;worst=b}
  }
  if(worst)photograph(worst);
}
async function backdrop(){
  const load=async n=>{try{const g=await L.loadAsync("cast/"+n+".glb");let m;g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});m.geometry.computeBoundingBox();m.whole=g.scene;return m}catch(e){scenery.failed.push(n);return null}};
  // [model, bearing in degrees from straight behind the data center, distance, height, turn]; phones draw the first five
  const spots=[["sky-deco",-7,205,72,.2],["sky-glass",5,196,80,-.5],["sky-black",-19,200,55,.5],["sky-round",16,208,58,0],["sky-concrete",27,198,46,-.4],
    ["sky-glass",-28,216,62,.9],["sky-concrete",-13,232,60,.3],["sky-black",10.5,236,72,-.2],["sky-round",-36,224,44,1.2],["sky-deco",35,226,50,-.6],["sky-concrete",-1,238,66,1.6]].slice(0,TOUCH?5:11);
  for(const n of new Set(spots.map(s=>s[0]))){
    const m=await load(n);if(!m)continue;
    const whole=m.whole,b=new THREE.Box3().setFromObject(whole),tall=b.max.y-b.min.y;
    whole.traverse(o=>{
      if(!o.isMesh)return;const mat=o.material;mat.fog=false;mat.envMapIntensity=.7;if(mat.map)mat.map.anisotropy=4;
      mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>","outgoingLight=mix(outgoingLight,vec3(.42,.52,.62),clamp(length(vViewPosition)/620.,.0,.55));\n#include <opaque_fragment>")};
    });
    for(const[k,deg,r,h,turn]of spots){
      if(k!==n)continue;
      const a=deg*Math.PI/180,g=new THREE.Group();g.add(whole.clone());g.scale.setScalar(h/tall);
      g.position.set(Math.sin(a)*r,-1-b.min.y*h/tall,-Math.cos(a)*r);g.rotation.y=-a+turn;g.updateMatrixWorld(true);g.traverse(o=>o.matrixAutoUpdate=false);skyBoard(g);scenery.towers++;
    }
    await new Promise(r=>setTimeout(r,60));
  }
  // Freight line: runs behind the data center lot and into the hills at both ends.
  const engine=await load("train-loco");if(!engine)return;
  const Z=-117,LONG=330,geo=[[tr(new THREE.BoxGeometry(2*LONG,.35,5.2),0,.1,Z),0x6d6860]];
  for(const d of[-.95,.95])geo.push([tr(new THREE.BoxGeometry(2*LONG,.2,.14),0,.5,Z+d),0x8b8580]);
  for(let x=-LONG;x<LONG;x+=TOUCH?2.4:1.2)geo.push([tr(new THREE.BoxGeometry(.34,.14,3.1),x,.34,Z),0x4a3b2d]);
  scene.add(new THREE.Mesh(merged(geo),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})));
  const b=engine.geometry.boundingBox,q=engine.getWorldScale(new THREE.Vector3()).x,k=21/((b.max.x-b.min.x)*q),t=new THREE.Group();
  engine.position.set(0,0,0);engine.material.envMapIntensity=.7;t.add(engine);t.scale.setScalar(k);t.position.set(STILL?-20:-LONG,.6-b.min.y*q*k,Z);scene.add(t);scenery.train=t;
  // The cars follow on the same rails, coupled end to end. The caboose is always last.
  let end=10.5;scenery.cars=0;
  for(const[n,long]of[["train-tank",12.4],["train-blue",12.6],["train-wood",12.2],["train-caboose",11.6]]){
    const car=await load(n);if(!car)continue;
    const c=car.geometry.boundingBox,w=car.getWorldScale(new THREE.Vector3()).x,z=long/((c.max.x-c.min.x)*w)/k,h=new THREE.Group();
    car.position.set(0,0,0);car.material.envMapIntensity=.7;h.add(car);h.scale.setScalar(z);h.position.set((end+.4+long/2)/k,b.min.y*q-c.min.y*w*z,0);end+=.4+long;t.add(h);scenery.cars++;
  }
  scenery.long=end;
}
// Street trees. Each keeps its place, size, lean and every rule it had; only the drawing changes.
// Trunk and branches are real geometry up close and a light version farther out. The crown is leaf
// clusters photographed from the full model.
const KINDS={ // height scale, how far the root ball sits in the ground, leaf color balance
  oak:[3.7,.13,.64,.72,.6],maple:[3.7,.05,.54,.6,.66],birch:[4.1,.17,.57,.64,.6],pine:[4.9,.03,1.25,1.3,1.4],cherry:[3.25,.03,.64,.68,.78]};
async function plantTrees(){
  const all=props.filter(p=>p.kind==="tree"),order=TOUCH?["oak","maple","pine","oak","pine"]:["oak","maple","birch","oak","pine","maple","cherry","birch","oak","maple","pine"],pack={};
  for(const n of new Set(order)){
    try{const g=(await L.loadAsync("cast/tree-"+n+".glb")).scene,o=k=>g.getObjectByName(k);if(!o("wood")||!o("woodFar")||!o("leaf"))throw 0;pack[n]=[o("wood"),o("woodFar"),o("leaf")]}catch(e){scenery.failed.push("tree-"+n)}
    await new Promise(r=>setTimeout(r,40));
  }
  const have=order.filter(n=>pack[n]);if(!have.length)return;
  const sets={};
  all.forEach((p,i)=>{const n=have[(i*7+(i/5|0)*3)%have.length];(sets[n]=sets[n]||[]).push(p)});
  for(const n in sets){
    const[near,far,leaf]=pack[n],[k,sink,r,g,b]=KINDS[n],list=sets[n];
    const map=leaf.material.map;
    if(TOUCH){const c=document.createElement("canvas");c.width=c.height=1024;c.getContext("2d").drawImage(map.image,0,0,1024,1024);map.image=c}else map.anisotropy=2;
    const lm=new THREE.MeshLambertMaterial({map,vertexColors:true,alphaTest:.4,side:THREE.DoubleSide,color:new THREE.Color(r,g,b)});
    lm.onBeforeCompile=s=>{
      s.uniforms.uT=clockU;
      s.vertexShader="uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        float gust=${STILL?"0.":"(position.y+.9)*.011"};vec2 spot=instanceMatrix[3].xz;
        transformed.x+=gust*(sin(uT*1.25+spot.x*.21+position.y*2.6)+.45*sin(uT*3.1+position.z*7.+spot.y));
        transformed.z+=gust*(cos(uT*1.05+spot.y*.19+position.y*2.2)+.45*sin(uT*2.7+position.x*7.+spot.x));`);
      // Mip levels thin out small leaves, so opacity rises with distance. Normals follow the crown, not each card.
      s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`
        vec4 lf=texture2D(map,vMapUv,-.6);vec2 tx=vMapUv*2048.;
        lf.a*=1.+.22*max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));
        lf.rgb*=.5+1.25*smoothstep(0.,.55,sqrt(max(lf.r,max(lf.g,lf.b))));diffuseColor*=lf;`)
        .replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;")
        .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.42,.52);");
    };
    surf.dim(lm,.3);
    near.material.envMapIntensity=far.material.envMapIntensity=.48;
    const mk=(m,mat,shade)=>{const i=new THREE.InstancedMesh(m.geometry,mat,list.length);i.count=0;i.frustumCulled=false;i.castShadow=shade&&!TOUCH;i.receiveShadow=true;const lead=m.userData.lead||Infinity;i.onBeforeShadow=()=>{i.count=i.userData.cast;m.geometry.setDrawRange(0,lead)};i.onBeforeRender=()=>{i.count=i.userData.seen;m.geometry.setDrawRange(0,Infinity)};scene.add(i);return i};
    grove.sets.push({list,size:k,base:new THREE.Matrix4().makeTranslation(0,k*(.95-sink),0).scale(new THREE.Vector3(k,k,k)),near:mk(near,near.material,true),far:mk(far,far.material,true),leaf:mk(leaf,lm,true),
      // Four leaf orders, one per side of the tree, each starting with the leaves nearest that side. Leaves
      // behind them are then skipped instead of painted over. The plain list above only casts the shadow.
      sides:(TOUCH?[]:[0,1,2,3]).map(d=>{
        const from=leaf.geometry,g=new THREE.BufferGeometry(),P=from.attributes.position,I=from.index.array,x=Math.sin(d*Math.PI/2),z=Math.cos(d*Math.PI/2),t=[];
        for(const k in from.attributes)g.setAttribute(k,from.attributes[k]);
        for(let i=0;i<I.length;i+=3){let f=0;for(let j=0;j<3;j++)f+=P.getX(I[i+j])*x+P.getZ(I[i+j])*z;t.push([f,i])}
        t.sort((a,b)=>b[0]-a[0]);g.setIndex(t.flatMap(q=>[I[q[1]],I[q[1]+1],I[q[1]+2]]));
        return mk({geometry:g,material:lm,userData:{}},lm,false);
      })});
  }
  for(const m of grove.old)m.visible=false;
  grove.stale=true;scenery.trees=all.length;scenery.kinds=Object.keys(sets);
}
const eyeM=new THREE.Matrix4(),eyeF=new THREE.Frustum(),ball=new THREE.Sphere(),slid=new THREE.Sphere();
// A shadow slides away from the sun as it falls. True if any of that path, to the ground, is in view.
function castsIn(b){
  slid.radius=b.radius+.5;const drop=b.center.y+b.radius,n=Math.ceil(drop/b.radius);
  for(let i=1;i<=n;i++){const t=drop*i/n;slid.center.set(b.center.x+t*1.16,b.center.y-t,b.center.z-t*.96);if(eyeF.intersectsSphere(slid))return true}
  return false;
}
// Only trees in view are drawn. Trees out of view still cast shadows into it: they sit after the
// visible ones in each list, and only the shadow pass counts that far. Crown shadows use one card
// per leaf cluster, since the crossed ones land on the same spot.
function stepTrees(){
  cam.updateMatrixWorld();eyeF.setFromProjectionMatrix(eyeM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert()));
  const reach=TOUCH?11:26,q=sun.target.position,ks=TOUCH?1:2;
  for(const s of grove.sets){
    for(const p of s.list)p.away=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);s.list.sort((a,b)=>a.away-b.away);
    for(const m of s.sides)m.count=0;
    if(grove.stale)for(const p of s.list){
      dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,p.ry,p.rz,"YXZ");dummy.scale.setScalar(p.sc);dummy.updateMatrix();
      p.look=(p.look||new THREE.Matrix4()).multiplyMatrices(dummy.matrix,s.base);p.mid=(p.mid||V()).set(0,0,0).applyMatrix4(p.look);p.wide=s.size*p.sc*1.35;
    }
    const n=[0,0,0],put=(m,i,p)=>m.setMatrixAt(n[i]++,p.look);
    for(let k=0;k<ks;k++){
      for(const p of s.list){
        ball.center.copy(p.mid);ball.radius=p.wide;const seen=eyeF.intersectsSphere(ball);
        if(k?seen||Math.hypot(p.x-q.x,p.z-q.z)>78||!castsIn(ball):!seen)continue;
        put(s.leaf,0,p);if(!k&&!TOUCH){const m=s.sides[Math.round((Math.atan2(cam.position.x-p.x,cam.position.z-p.z)-p.ry)/(Math.PI/2)+8)&3];m.setMatrixAt(m.count++,p.look)}
        if(!k&&p.away<reach)put(s.near,1,p);else put(s.far,2,p);
      }
      [s.leaf,s.near,s.far].forEach((m,i)=>{m.userData[k?"cast":"seen"]=n[i];if(!k)m.userData.cast=n[i]});
    }
    for(const m of s.sides){m.userData.seen=m.userData.cast=m.count;m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
    
    for(const m of[s.leaf,s.near,s.far]){m.count=m.userData.cast;m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
    if(!TOUCH)s.leaf.userData.seen=0;
  }
  grove.stale=false;
  stepClose();
  for(const{src,twin,wide,up,keep,who}of crowds){
    const from=src.instanceMatrix.array,to=twin.instanceMatrix.array,tint=src.instanceColor?.array;let n=0,seen=0;
    for(let k=0;k<ks;k++){
      for(let i=0;i<src.count;i++){
        if(keep&&!keep(i))continue;const o=i*16,x=from[o+12],z=from[o+14];ball.center.set(x,from[o+13]+up,z);ball.radius=wide;const s=eyeF.intersectsSphere(ball);
        if(k?s||Math.hypot(x-q.x,z-q.z)>78||!castsIn(ball):!s)continue;
        for(let j=0;j<16;j++)to[n*16+j]=from[o+j];if(tint)for(let j=0;j<3;j++)twin.instanceColor.array[n*3+j]=tint[i*3+j];if(who)who.array[n]=i;n++;
      }
      if(!k)seen=n;
    }
    twin.userData.seen=seen;twin.userData.cast=twin.count=n;twin.visible=n>0;twin.instanceMatrix.needsUpdate=true;if(tint)twin.instanceColor.needsUpdate=true;if(who)who.needsUpdate=true;
  }
}
// Cars and townspeople get the same treatment: the game keeps writing every one to its own list, and
// a twin draws the ones that matter.
const crowds=[];
// Whoever is close enough to look in the eye is drawn from the detailed original instead.
const close={},NEAR=TOUCH?[7.5,3]:[13,7];
async function closeUps(){if(smallCrowd&&!CALM)return;for(const r in folkMesh)try{
  const g=await L.loadAsync("cast/near-"+r+".glb");let m;g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});const from=m.geometry.attributes,geo=new THREE.BufferGeometry(),n=NEAR[1];geo.setIndex(m.geometry.index);for(const k of["position","normal","uv"])geo.setAttribute(k,from[k]);geo.setAttribute("bi",from._bi);geo.setAttribute("bw",from._bw);const who=new THREE.InstancedBufferAttribute(new Float32Array(n),1);who.setUsage(THREE.DynamicDrawUsage);geo.setAttribute("who",who);
  m.material.map.anisotropy=TOUCH?2:8;m.material.envMapIntensity=.55;const im=new THREE.InstancedMesh(geo,crowd[r].dress(m.material),n);im.customDepthMaterial=crowd[r].depth;im.castShadow=!TOUCH;im.frustumCulled=false;im.count=0;scene.add(im);close[r]={im,who,on:new Set()};const c=crowds.find(c=>c.src===folkMesh[r]);if(c)c.keep=i=>!close[r].on.has(i)}catch(e){scenery.failed.push("near-"+r)}}
function stepClose(){const all=[];for(const r in close){close[r].on.clear();const a=folkMesh[r].instanceMatrix.array;for(let i=0;i<folkMesh[r].count;i++){const d=Math.hypot(a[i*16+12]-cam.position.x,a[i*16+14]-cam.position.z);if(d<NEAR[0])all.push([d,r,i])}}
  all.sort((a,b)=>a[0]-b[0]).slice(0,NEAR[1]).forEach(([,r,i])=>{const c=close[r],n=c.on.size;c.on.add(i);for(let j=0;j<16;j++)c.im.instanceMatrix.array[n*16+j]=folkMesh[r].instanceMatrix.array[i*16+j];c.who.array[n]=i});
  for(const r in close){const c=close[r];c.im.count=c.on.size;c.im.visible=c.on.size>0;c.im.instanceMatrix.needsUpdate=c.who.needsUpdate=true}}
// The supplied buildings and the machines on each campus. Until a file is here its pieces show as plain blocks.
const turning=[];
function spinners(dt){for(const[o,v,m]of turning)if(m.mesh.visible)o.rotation.y+=v*dt}
async function estates(){
  const files={};for(const m of marks)(files[m.file||"bld-"+m.name]??=[]).push(m);
  for(const n in files){let g=null;try{g=(await L.loadAsync("cast/"+n+".glb")).scene}catch(e){if(!n.startsWith("dc-"))scenery.failed.push(n);continue}
    if(!files[n][0].whole){let src;g.traverse(o=>{if(o.isMesh&&!src)src=o});src.material.envMapIntensity=.5;if(n==="bld-hq"||n==="bld-giga"){const evil=n==="bld-hq";src.material.metalness=.35;src.material.roughness=.42;src.material.envMapIntensity=evil?.9:.6;src.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>",evil?"#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.05,.03)*smoothstep(.08,.3,diffuseColor.r-diffuseColor.g)*2.4;":"#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.05,.75,1.)*smoothstep(.2,.42,diffuseColor.b-diffuseColor.r)*step(.55,diffuseColor.g)*1.5;")};src.material.customProgramCacheKey=()=>n}src.material.map.anisotropy=TOUCH?2:8;const raw=src.geometry.index.array,full=Uint32Array.from(raw);for(const d of LANDMARKS[files[n][0].name].doors)full.fill(0,d[5],d[5]+d[6]);
      for(const m of files[n]){const q=new THREE.BufferGeometry();for(const k in src.geometry.attributes)q.setAttribute(k,src.geometry.attributes[k]);q.setIndex(new THREE.BufferAttribute(full.slice(),1));q.boundingSphere=src.geometry.boundingSphere||(src.geometry.computeBoundingSphere(),src.geometry.boundingSphere);q.boundingBox=src.geometry.boundingBox;const o=new THREE.Mesh(q,src.material);o.position.set(m.x,0,m.z);o.rotation.y=m.q*Math.PI/2;o.castShadow=!TOUCH;o.receiveShadow=true;o.matrixAutoUpdate=false;o.updateMatrix();o.updateMatrixWorld(true);m.mesh=o;m.full=full;doors.hang(m,src.geometry,raw,src.material);scene.add(o);for(const i of m.ids){if(!C[i].alive)showPiece(C[i],false);statics.setMatrixAt(i,ZERO)}}}
    else{g.traverse(o=>{if(o.isMesh){o.castShadow=!TOUCH&&o.material.name!=="glow";o.receiveShadow=true;if(o.material.name==="glow"){o.material.toneMapped=false}else o.material.envMapIntensity=.7}});
      for(const m of files[n]){const o=g.clone(true),c=C[m.ids[0]];o.position.set(m.x,c.y-c.sy/2,m.z);o.rotation.y=m.q*Math.PI/2;m.mesh=o;o.visible=c.alive;scene.add(o);statics.setMatrixAt(m.ids[0],ZERO);o.traverse(k=>{if(/^fan/.test(k.name))turning.push([k,9+Math.random()*3,m]);if(/^ring/.test(k.name))turning.push([k,k.name==="ring1"?.5:-.8,m])})}}
    statics.instanceMatrix.needsUpdate=true;await new Promise(q=>setTimeout(q,30))}
}
// New faces for the other side. The older ones stand in until these have loaded.
// The costume crew: they look like the neighbors, they are armed, and each one fights in his own way.
const COSTUMES=[["foe-beekeeper","rioter","Beekeeper"],["foe-chef","rioter","Chef"],["foe-nurse","rioter","Nurse"],["foe-mail","raider","Mailman"],["foe-ranger","raider","Ranger"],["foe-hazmat","raider","Hazmat"],["foe-lumber","rusher","Lumberjack"],["foe-officer","rusher","Riot officer"],["foe-fisher","rocketeer","Ice fisherman"],["foe-welder","pyro","Welder"],["foe-operator","agent","Drone operator"]];
// A rival asks for someone by trade; the game answers with a kind it can field.
const crewOf=t=>t==="costume"?pick(["rioter","raider","rusher","pyro","rocketeer"]):t==="officer"?"rusher":t;
async function recruits(){for(const n of["foe-agent-a","foe-agent-b","foe-wasteland","foe-pyro",...COSTUMES.map(c=>c[0]),"gun-flame-lite","bot-riot","bot-scrap"])await L.loadAsync("cast/"+n+".glb").then(g=>gltf[n]=g).catch(()=>scenery.failed.push(n));
  const add=(t,files,n)=>{const have=files.filter(f=>gltf[f]);if(have.length)for(let i=0;i<n;i++)newFoe(t,HUMAN[t]?have[i%have.length]:undefined)};
  add("agent",HUMAN.agent.bodies,MANY.agent);add("raider",["foe-wasteland"],MANY.raider>>1);if(gltf["gun-flame-lite"])add("pyro",["foe-pyro"],MANY.pyro);
  for(const[file,t,n]of COSTUMES)if(gltf[file]&&(t!=="pyro"||gltf["gun-flame-lite"]))for(let i=0;i<(TOUCH?1:2);i++)newFoe(t,file).title=n;
  for(const t of["riot","scrap"])if(gltf[BOT[t]]){gltf[BOT[t]].scene.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=1.1;if(t==="riot")o.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.12,.75,1.)*smoothstep(.12,.4,diffuseColor.b-diffuseColor.r)*2.2;")}}});add(t,[BOT[t]],MANY[t])}}
function drawSeen(src,wide,up,keep){
  // A person's pose is looked up by number, so the shorter list has to carry the numbers along.
  let shape=src.geometry,who=null;if(shape.attributes.who){shape=new THREE.BufferGeometry();shape.setIndex(src.geometry.index);for(const k in src.geometry.attributes)shape.setAttribute(k,src.geometry.attributes[k]);who=new THREE.InstancedBufferAttribute(new Float32Array(src.count),1);who.setUsage(THREE.DynamicDrawUsage);shape.setAttribute("who",who)}
  const twin=new THREE.InstancedMesh(shape,src.material,src.count);if(src.customDepthMaterial)twin.customDepthMaterial=src.customDepthMaterial;twin.count=0;twin.castShadow=src.castShadow;twin.receiveShadow=src.receiveShadow;twin.frustumCulled=false;
  if(src.instanceColor)twin.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(src.count*3),3);
  twin.onBeforeShadow=()=>{twin.count=twin.userData.cast};twin.onBeforeRender=()=>{twin.count=twin.userData.seen};
  src.visible=false;scene.add(twin);crowds.push({src,twin,wide,up,keep,who});return twin;
}
function stepTrain(){const t=scenery.train;if(!t||STILL)return;t.position.x=330-(TT*9)%780;t.visible=t.position.x>-330-(scenery.long||0)}
// A few parked cars are drawn as a graffiti van or a dump truck. They are still the same cars to the
// game: same spot, same hit area, same score, and they flatten the same way.
async function fleet(){
  const body=new Map(),jobs=[["van-graffiti",5.5,TOUCH?[3,14]:[3,9,14],"van"],["truck-dump",6.3,TOUCH?[6]:[6,17],"truck"],["car-suv",5.3,TOUCH?[1]:[1,8,12],"suv"]];
  for(const[n,long,at0,kind]of jobs){const at=[...at0,...cars.map((c,i)=>c.body===kind?i:-1).filter(i=>i>=0)];
    let m=null;try{const g=(await L.loadAsync("cast/"+n+".glb")).scene;g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh&&!m)m=o})}catch(e){}
    if(!m){scenery.failed.push(n);continue}
    // Un-quantize into metres, wheels on the ground, nose along the car's own forward axis.
    const from=m.geometry,P=from.attributes.position,N=from.attributes.normal,g=new THREE.BufferGeometry(),b=new THREE.Box3().setFromObject(m),k=long/(b.max.x-b.min.x),M=new THREE.Matrix4().makeRotationY(Math.PI/2).multiply(new THREE.Matrix4().makeScale(k,k,k)).multiply(new THREE.Matrix4().makeTranslation(0,-b.min.y,0)).multiply(m.matrixWorld);
    const p=new Float32Array(P.count*3),q=new Float32Array(P.count*3),R3=new THREE.Matrix3().getNormalMatrix(M),v=V();
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M).toArray(p,i*3);if(N)v.fromBufferAttribute(N,i).applyMatrix3(R3).normalize().toArray(q,i*3)}
    g.setAttribute("position",new THREE.BufferAttribute(p,3));if(N)g.setAttribute("normal",new THREE.BufferAttribute(q,3));g.setAttribute("uv",from.attributes.uv);g.setIndex(from.index);if(!N)g.computeVertexNormals();
    m.material.envMapIntensity=.7;if(m.material.map)m.material.map.anisotropy=TOUCH?1:4;
    const own=new Set(at.filter(i=>i<cars.length));own.forEach(i=>{body.set(i,n);cars[i].high=(b.max.y-b.min.y)*k});const tint=new THREE.InstancedBufferAttribute(new Float32Array(cars.length*3).fill(1),3);fleetTint.push(tint);for(const c of cars)if(c.dead)col.set(CHAR).toArray(tint.array,c.i*3);
    const src={geometry:g,material:m.material,count:cars.length,castShadow:true,receiveShadow:false,instanceMatrix:carMesh.instanceMatrix,instanceColor:tint};
    drawSeen(src,4.6,1.2,i=>own.has(i));
  }
  crowds.find(c=>c.src===carMesh).keep=i=>!body.has(i);scenery.fleet=body.size;
}
// Robots. The rack robot is drawn in place of the orange gunner, and the spider in place of the crawler.
// Where they go, what they do and where they can be hit is still decided by the game's own code.
let botT=0;const bots={spiders:null};
async function robots(){
  const {robotRig}=await import("./cast/robot-rig.js"),rig=robotRig(THREE,{still:STILL});
  try{
    const g=await L.loadAsync("cast/bot-spider-mid.glb"),list=foes.filter(f=>f.type==="stalker");
    bots.spiders={kit:rig.spiders(g,list.length,{detail:"_mid",shadow:!TOUCH}),list};scene.add(bots.spiders.kit.group);for(const f of list)f.body.visible=false;
  }catch(e){scenery.failed.push("bot-spider-mid")}
  try{
    const g=await L.loadAsync("cast/bot-spider-mini.glb"),list=foes.filter(f=>f.type==="mite");
    bots.mites={kit:rig.spiders(g,list.length,{detail:"_mid",shadow:false}),list,size:.3};scene.add(bots.mites.kit.group);
  }catch(e){scenery.failed.push("bot-spider-mini")}
  try{
    const parts=rig.rackParts(await L.loadAsync("cast/bot-rack-mid.glb"),"_mid");
    for(const f of foes)if(f.type==="robot"&&f.p){
      const limbs=new Set(Object.values(f.p));
      for(const n in parts){const o=f.p[n],m=new THREE.Mesh(parts[n].geometry,parts[n].material);m.castShadow=m.receiveShadow=true;for(const c of o.children)if(!limbs.has(c))c.visible=false;if(o.isMesh)o.geometry=new THREE.BufferGeometry();o.add(m);o.userData.home.copy(parts[n].at);o.position.copy(parts[n].at)}
    }
  }catch(e){scenery.failed.push("bot-rack-mid")}
}
// Mechanical shutdown dressing. Read the existing defeat clock, with no simulation
// particles, gameplay random numbers, new sounds, persistent debris or callbacks.
const shutdownFX=(()=>{
  if(STILL)return ()=>{};
  const limit=TOUCH?36:96,per=TOUCH?12:24;
  const bits=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),limit);
  bits.name="Shutdown flecks";bits.visible=false;bits.frustumCulled=false;
  scene.add(bits);
  const part=new THREE.Object3D(),tint=new THREE.Color();
  return ()=>{
    let count=0;
    for(const f of foes){
      if(!f.on||!f.node.visible||!f.dead)continue;
      const rig=!f.human&&["robot","riot","scrap","boss"].includes(f.type),small=f.type==="mite"||f.type==="stalker";
      if(!rig&&!small)continue;
      const t=f.dead;
      if(rig&&f.p&&t<1.6){
        const fold=sm(Math.min(1,t/.42)),settle=Math.sin(Math.min(1,t/.68)*Math.PI);
        f.p.head.rotation.x=.58*fold;
        f.p.torso.rotation.z=.14*settle*f.fall;
        f.p.armL.rotation.z=.16*fold+.24*settle;
        f.p.foreL.rotation.x=-.9*fold;
        f.p.armR.rotation.z=-.24*fold-.08*settle;
        f.p.foreR.rotation.x=-.54*fold;
        f.p.shinL.rotation.x=.35*fold;f.p.shinR.rotation.x=.17*fold;
      }
      if(t>=1.25||count>=limit||Math.hypot(f.x-cam.position.x,f.z-cam.position.z)>32)continue;
      const scale=small?(f.type==="mite"?.28:.62):SIZE[f.type]||1;
      for(let j=0;j<per&&count<limit;j++){
        const chip=j%3===0,u=(t-(j%4)*.029)/(chip?1.12:.42+.05*(j%5));
        if(u<0||u>=1)continue;
        const a=j*2.39996+f.ry,r=(.2+u*(1.1+.26*(j%4)))*scale;
        const h=(small?.7:1.28)*(1-u)+Math.sin(u*Math.PI)*(.32+.12*(j%5));
        part.position.set(f.x+Math.cos(a)*r,f.y+.045+h*scale,f.z+Math.sin(a)*r);
        const size=scale*(1-sm(clamp((u-.53)/.47,0,1)));
        if(chip){
          part.rotation.set(a+u*9,u*7,j+u*4);
          part.scale.set(.115,.046,.17).multiplyScalar(size);
          tint.setHex(j%2?0x506579:0xb0bbbf);
        }else{
          part.rotation.set(0,-a,.55-1.5*u,"YXZ");
          part.scale.set(.24+.04*(j%3),.021,.021).multiplyScalar(size);
          tint.setHex(j%2?0xffac44:0x91eaff).multiplyScalar(1.38-u);
        }
        part.updateMatrix();bits.setMatrixAt(count,part.matrix);bits.setColorAt(count++,tint);
      }
    }
    bits.visible=count>0;bits.count=count;
    if(count){bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true}
  };
})();


function stepRobots(dt){
  shutdownFX();
  for(const s of[bots.spiders,bots.mites])if(s){let any=false;s.list.forEach((f,i)=>{if(!f.on||!f.node.visible){s.kit.remove(i);return}any=true;const k=f.dead?Math.min(1,f.dead*2.6):0;s.kit.place(i,{x:f.x,z:f.z,ry:f.ry,y:f.y-Math.max(0,f.dead-9)*.4,size:s.size||.62,fold:k,roll:k*.35*(f.fall||1)})});if(any||s.was)s.kit.step(dt);s.was=any}
}
const dress=()=>{drawSeen(carMesh,4.2,.9);for(const r in folkMesh)drawSeen(folkMesh[r],2.6,1);return plantTrees()}
// The rest of the rack, the launcher's round and the explosion. Desktop fetches them quietly; a phone waits until they are wanted.
async function armoury(){
  for(const k of[...(TOUCH?[]:["pool","pile","bones"]),"pool-lite","pile-lite","bones-lite","scrap"])await L.loadAsync("cast/gore-"+k+".glb").then(g=>{let m;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});remains.setModel(k,m)}).catch(()=>scenery.failed.push("gore-"+k));
  await L.loadAsync("cast/hero-john.glb").catch(()=>gltf["lite-security"]).then(g=>hero.dress(g,clone)).catch(e=>scenery.failed.push("hero"));await L.loadAsync("cast/hands.glb").then(g=>{arms.setHands(g.scene);showGun()}).catch(()=>scenery.failed.push("hands"));
  await camp.prepare();
  await L.loadAsync("cast/blast-core.glb").then(g=>{let m;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});arms.setCore(m)}).catch(()=>scenery.failed.push("blast-core"));
  await L.loadAsync("cast/smaw-rocket.glb").then(g=>{let m;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});smawMesh=new THREE.InstancedMesh(straighten(THREE,m,.95),m.material,8);smawMesh.count=0;smawMesh.frustumCulled=false;smawMesh.castShadow=true;scene.add(smawMesh)}).catch(()=>scenery.failed.push("smaw-rocket"));
  if(!TOUCH)for(const g of guns)await fetchGun(g);
}
// The first sight of anything new costs a graphics card a third of a second. So everyone is drawn once, unseen, behind the menu:
// each batch is painted and painted over again before the screen is shown.
async function warm(){
  const beat=()=>new Promise(q=>setTimeout(q,30)),front=V(),was=new Map(),show=o=>{for(let q=o;q;q=q.parent)if(!was.has(q)){was.set(q,q.visible);q.visible=true}o.traverse(q=>{if(!was.has(q)){was.set(q,q.visible);q.visible=true}})};
  const pass=list=>{if(run)return;cam.getWorldDirection(front).multiplyScalar(14).add(cam.position);const put=[];for(const o of list){if(!o)continue;put.push([o,o.position.clone()]);show(o)}for(const f of foes)if(list.includes(f.node))f.node.position.copy(front);cam.updateMatrixWorld();renderer.render(scene,cam);for(const[o,p]of put)o.position.copy(p);for(const[o,v]of was)o.visible=v;was.clear();renderer.render(scene,cam)};
  const kinds=[...new Set(foes.map(f=>f.type))].map(k=>foes.find(f=>f.type===k)).filter(Boolean),extra=foes.filter(f=>f.human).slice(-1);
  const all=[...kinds,...extra];for(let i=0;i<all.length;i+=5){pass(all.slice(i,i+5).flatMap(f=>[f.node,f.beam]));await beat()}
  pass([...hand.children])
}
const dressAll=()=>dress().catch(()=>scenery.failed.push("trees")).then(estates).catch(e=>{console.error(e);scenery.failed.push("estates")}).then(()=>vehicles.prepare()).then(()=>vehicles.begin(mode==="free"||mode==="camp")).catch(e=>{console.error(e);scenery.failed.push("vehicles")}).then(robots).catch(()=>scenery.failed.push("robots")).then(recruits).catch(e=>{console.error(e);scenery.failed.push("recruits")}).then(closeUps).then(fleet).catch(()=>scenery.failed.push("fleet")).then(armoury).catch(()=>scenery.failed.push("armoury")).then(backdrop).catch(()=>{}).then(()=>{for(const m of[ground,far])m.renderOrder=2;scene.traverse(o=>{if(o.isMesh&&!o.renderOrder&&o.material.isMeshBasicMaterial&&o.material.fog===false&&!o.material.transparent)o.renderOrder=3});scenery.done=true;if(!TOUCH)return warm()}).catch(()=>{}) // ground and hills last: the town hides most of them;
if(document.body.dataset.ready)dressAll();else new MutationObserver((_,o)=>{if(document.body.dataset.ready){o.disconnect();dressAll()}}).observe(document.body,{attributes:true,attributeFilter:["data-ready"]});
// test hook used by tools/rampage.test.cjs
const hero=createHero({THREE,scene,cam,hand,man,aim,rayChunks,touch:TOUCH});
vehicles=createVehicles({THREE,scene,cam,touch:TOUCH,still:STILL,C,near,solid,rayChunks,raySphere,breakChunk,explode,bigBoom,hurtFoe:(...a)=>hurtFoe(...a),foes,cars,props,hitCar,hitProp,setCar,launch,arms:{shot:(...a)=>arms.shot(...a),bang:g=>arms.bang(g)},guns,puff,sparks,dust,flame,sound,tread,say:t=>say(t),rubble,inX,inZ,shakeBy:n=>{shake=Math.max(shake,n)},axis,keys,man,load:u=>L.loadAsync(u),scenery,noise,fired(){firedAt=TT},out(){const v=seat;if(driving&&v!==dozer){vehicles.leave(true);stepOut(v)}},thrown});
// Controllers. Each button does what its key does, through the same functions.
pad=createPad({$,keys,look:(x,y)=>look(x,y),running:()=>run,shake:()=>opt.shake?shake:0,say:t=>say(t),
  ride:()=>!driving?null:seat===dozer?"dozer":seat.id||"car",screen:()=>missions&&!missions.sheet.hidden?missions.sheet:panel.on?$("panel"):$("menu").hidden?null:$("menu"),onTarget:()=>$("cross").classList.contains("on")||overFoe(),
  fire(on){if(on&&!firing&&driving){firing=true;fire()}firing=on},aim(on){aiming=on},changed(){ntWas=null;tips();missions?.repaint()},
  back(){if(!missions.sheet.hidden)missions.close();else if(panel.on)panel.close();else if($("resume"))$("resume").click()},
  act(k){if(k==="pause")pause();else if(k==="enter")getOut();else if(k==="reload")camp?.engineer&&!driving?camp.turn():reload();else if(k==="prev"||k==="next"){const d=k==="next"?1:-1;if(driving){if(seat!==dozer&&seat.id)vehicles.pick(seat.sel+d)}else swapGun((camp?.engineer?camp.state.tool:gi2)+d)}
    else if(k==="view"){if(!driving)say(hero.toggle()?"Third person":"First person");else if(seat!==dozer)vehicles.inside()}else if(k==="role"){if(mode==="camp"&&!driving){if(camp.building)camp.buildMode();else camp.flip()}}else if(k==="jet")vehicles.strike();else if(k==="character"){if(geared)panel.open()}else if(k==="surge"){if(mode==="camp"&&!driving){if(camp.building)camp.advanceBuild();else camp.buildMode();return}const b=$("labSurge");if(b&&!b.hidden&&b.offsetParent)b.click()}}});
$("oPad").onclick=()=>pad.open();
// Is an enemy close to the middle of the view? Used to slow the aim for controllers, never to move it.
function overFoe(){cam.getWorldDirection(wd);for(const f of foes)if(f.on&&!f.dead){wt.set(f.x,f.y+1.1,f.z).sub(cam.position);const l=wt.length();if(l<60&&l>1&&wt.multiplyScalar(1/l).dot(wd)>1-.0022-.9/(l*l))return true}return false}
// The story chapter. It lives inside Campaign and is saved with the site.
missions=createMissions({voiceScene,THREE,scene,touch:TOUCH,still:STILL,man,cam,$,load:u=>L.loadAsync(u),camp,gear,xp,say:t=>say(t),sound,puff,toast,money:n=>money(n),label,who,driving:()=>driving,running:()=>run,pad:()=>pad,cue:k=>{if(mix&&opt.sound&&run)mix.cue(k)},reward:(x,z,l)=>loot.spill(x,z,l),
  using:()=>!driving&&!!(keys.KeyX||keys.tUse),sync(){if(camp.state.on)camp.store()},hold(){freeze();$("touch").hidden=$("pause").hidden=true},go(){resume()}});camp.story=missions;
$("mBoard").onclick=()=>{if(run&&mode==="camp")missions.open()};{const b=$("tUse");b.addEventListener("pointerdown",e=>{keys.tUse=true;b.setPointerCapture(e.pointerId)});for(const q of["pointerup","pointercancel"])b.addEventListener(q,()=>keys.tUse=false)}
window.__demo={missions,pad,hero,vehicles,rubble,bigBoom,get seat(){return seat},doors,locals,props,scenery,cars,step,start,S,C,foes,visitors,folk,dozer,man,keys,spawn,explode,hurtFoe,sever,breakChunk,fire,getOut,swapGun,say,hitCar,camp,remains,guns,arms,dolls,gibs,takeOff,gear,loot,saves,panel,RULES,tune,reload,squads,get white(){return whiteV},get gun(){return guns[gi2]},set firing(v){firing=v},set aiming(v){aiming=v},get mix(){return mix},get ac(){return ac},get state(){return{score,wave,uptime,heatV,driving,run,mode,stats,falls:falls.length,bits:rubble.count,chunks:C.length,cars:cars.length,time}},renderer,cam,gfx,surf,racks};
