// Weapons of Total Demolition: how each one feels, and everything you see and hear when it fires.
// Every number here is an arcade setting chosen for play, in game units. None of it describes a real weapon.
//   vel, drop   how fast shots cross the town and how much they sag      pen    how many things a shot can pass through
//   brk         damage to walls                                         push   how hard a body is thrown
//   rec, vol    which recorded shot it uses and how loud; without the file it falls back to snd
//   hold        where the right hand and the left hand sit on the model, x and height; "fist" and "cup" are other left-hand grips
//   cut         how readily it takes a limb off                         kick   climb, wander and shove per shot
// Model: len metres, grip and bore in the model's own units (it lies along x, muzzle at -0.95; flip for one modelled the other way round, grip then counted from its own muzzle end), eye is its sight height.
export const GUNS=[
  {name:"M4 carbine",file:"gun-m4",rec:"r556",vol:0.62,hold:[[.345,.02],[-.36,.165]],len:.86,grip:[.36,-.06],bore:.17,eye:.335,port:.13,cd:.076,dmg:21,spread:.006,bloom:.0024,kick:[.0062,.0036,.055],mag:30,re:1.7,auto:true,vel:250,drop:5,pen:1,brk:.38,push:3.4,cut:1,tracer:4,flash:[.3,0],shell:[.045,.0062],hot:.03,smoke:.5,snd:[1,1,.26],zoom:44},
  {name:"AK-47",file:"gun-ak47",rec:"r762",vol:0.68,hold:[[.33,.085],[-.3,.165]],len:.9,grip:[.33,-.06],bore:.165,eye:.31,port:.16,cd:.098,dmg:29,spread:.009,bloom:.0042,kick:[.0105,.006,.075],mag:30,re:1.9,auto:true,vel:215,drop:6,pen:2,brk:.55,push:4.4,cut:1.35,tracer:5,flash:[.36,0],shell:[.04,.0066],hot:.036,smoke:.8,snd:[.82,1.25,.3],zoom:46},
  {name:"MP5",file:"gun-mp5",rec:"smg",vol:0.55,hold:[[.33,.06],[-.5,.27]],len:.68,grip:[.36,-.06],bore:.33,eye:.5,port:.1,cd:.068,dmg:15,spread:.011,bloom:.0013,kick:[.0045,.003,.034],mag:30,re:1.5,auto:true,vel:150,drop:7,pen:0,brk:.2,push:2.6,cut:.7,tracer:0,flash:[.2,0],shell:[.024,.0058],hot:.022,smoke:.3,snd:[1.35,.7,.2],zoom:48,move:1.12},
  {name:"Desert Eagle",file:"gun-deagle",rec:"pistol",vol:0.85,hold:[[.55,.17],[.5,.05,"cup"]],len:.3,grip:[.55,-.12],bore:.46,eye:.63,port:.35,cd:.27,dmg:78,spread:.006,bloom:.017,kick:[.05,.012,.15],mag:7,re:1.35,vel:190,drop:6,pen:2,brk:1.4,push:9,cut:2.6,tracer:0,flash:[.27,1],shell:[.034,.0082],hot:.07,smoke:1.6,snd:[.7,1.8,.42],zoom:48,move:1.1,at:[.17,-.17,-.52]},
  {name:"Shotgun",file:"gun-shotgun",rec:"shotgun",vol:0.92,hold:[[0,-.015],[-.44,-.005]],old:.82,cd:.72,dmg:16,n:9,spread:.04,kick:[.04,.01,.16],mag:8,re:2,vel:140,drop:8,pen:0,brk:.9,push:3.6,cut:1.15,tracer:0,flash:[.32,1],shell:[.062,.011,0xa3241c],hot:.08,smoke:1.8,snd:[.6,2,.5],zoom:52},
  {name:"M249 SAW",file:"gun-m249",rec:"r556",vol:0.64,hold:[[.365,.01],[-.28,.1]],len:1.06,grip:[.36,-.06],bore:.155,eye:.33,port:.1,cd:.066,dmg:24,spread:.009,bloom:.0009,kick:[.0036,.005,.05],mag:150,re:4.2,auto:true,vel:250,drop:5,pen:1,brk:.42,push:3.6,cut:1.1,tracer:3,flash:[.36,0],shell:[.045,.0062],hot:.016,smoke:.8,snd:[.92,1.1,.27],zoom:52,move:.84,at:[.24,-.25,-.4]},
  {name:"M240",file:"gun-m240",rec:"r762",vol:0.74,hold:[[.42,.06],[-.4,.19]],len:1.24,grip:[.42,-.04],bore:.22,eye:.36,port:.1,cd:.092,dmg:36,spread:.01,bloom:.0016,kick:[.006,.006,.075],mag:100,re:4.6,auto:true,vel:260,drop:5,pen:3,brk:.8,push:5.6,cut:1.7,tracer:3,flash:[.44,0],shell:[.052,.0076],hot:.022,smoke:1,snd:[.74,1.5,.33],zoom:52,move:.76,at:[.25,-.26,-.4]},
  {name:"M2 .50 cal",file:"gun-m2",rec:"heavy",vol:0.9,hold:[[.88,.29],[.88,.29,"fist"]],len:1.66,grip:[.78,.12],bore:.205,eye:.33,port:.4,cd:.125,dmg:115,spread:.007,bloom:.003,kick:[.0125,.0085,.11],mag:100,re:5.2,auto:true,vel:300,drop:4,pen:5,brk:3.6,push:14,cut:9,tracer:2,flash:[.5,1],shell:[.1,.0125],hot:.03,smoke:1.8,snd:[.5,2.6,.5],zoom:50,move:.42,at:[.0,-.3,-.42],aim:[0,-.02]},
  {name:"SMAW launcher",file:"gun-smaw",rec:"launch",vol:1,hold:[[-.58,0],[-.29,-.06,"fist"]],flip:true,len:1.36,grip:[-.6,-.12],bore:.1,eye:.4,rocket:true,cd:1.1,mag:4,re:2.8,kick:[.03,.012,.2],smoke:4,snd:[.5,2,.5],zoom:40,move:.82,at:[.27,-.24,-.62],radius:6.6},
  {name:"Flamethrower",file:"gun-flame",hold:[[-.09,.09],[-.55,.235]],len:1.5,grip:[-.12,.04],bore:.235,eye:.3,flame:true,auto:true,cd:.045,mag:180,re:3.4,kick:[0,.0008,.012],zoom:58,move:.9,at:[.24,-.26,-.5]}
];
export const HEAVY=new Set(["gun-m249","gun-m240","gun-m2"]);

export function createArsenal({shotSound,THREE,scene,cam,hand,touch,still,clockR,puff,sparks,dust,burst,tone,flame,pick,col,ground}){
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),D=new THREE.Object3D(),K=new THREE.Color(),t1=V(),t2=V(),t3=V(),N=touch?.45:1;
  const canvas=(s,f)=>{const c=document.createElement("canvas");c.width=c.height=s;f(c.getContext("2d"),s);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false};

  // ------------------------------------------------------------ muzzle flash: a new burst every shot, gone in two or three frames
  const petals=(count,long,wide)=>canvas(256,(g,s)=>{g.filter="blur(5px)";g.translate(s/2,s/2);g.globalCompositeOperation="lighter";let r=g.createRadialGradient(0,0,0,0,0,s*.24);r.addColorStop(0,"rgba(255,250,225,1)");r.addColorStop(.35,"rgba(255,196,96,.85)");r.addColorStop(1,"rgba(255,96,16,0)");g.fillStyle=r;g.fillRect(-s/2,-s/2,s,s);
    for(let i=0;i<count;i++){g.save();g.rotate(i/count*Math.PI*2+Math.sin(i*5)*.12);const L=s*.47*long*(.42+.58*Math.abs(Math.sin(i*2.7+count))),w=s*wide;for(const[k,c]of[[1,"rgba(255,104,20,.55)"],[.72,"rgba(255,178,70,.7)"],[.45,"rgba(255,246,214,.95)"]]){g.beginPath();g.moveTo(0,-w*k);g.bezierCurveTo(L*.3*k,-w*1.5*k,L*.62*k,-w*.5*k,L*k,0);g.bezierCurveTo(L*.62*k,w*.5*k,L*.3*k,w*1.5*k,0,w*k);g.fillStyle=c;g.fill()}g.restore()}});
  const plume=canvas(256,(g,s)=>{g.filter="blur(6px)";g.globalCompositeOperation="lighter";for(const[k,c]of[[1,"rgba(255,92,14,.5)"],[.78,"rgba(255,160,52,.6)"],[.5,"rgba(255,242,205,.95)"]]){g.beginPath();g.moveTo(0,s/2);g.bezierCurveTo(s*.1,s/2-s*.3*k,s*.42*k,s/2-s*.22*k,s*.98*k,s/2);g.bezierCurveTo(s*.42*k,s/2+s*.22*k,s*.1,s/2+s*.3*k,0,s/2);g.fillStyle=c;g.fill()}});
  const stars=[petals(7,.9,.035),petals(9,.95,.045)],fl=new THREE.Group(),face=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({...add,map:stars[0]})),tongue=[0,1].map(i=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.42).translate(.5,0,0).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({...add,map:plume,side:THREE.DoubleSide}));m.rotation.z=i*Math.PI/2;return m});
  fl.add(face,...tongue);fl.visible=false;hand.add(fl);for(const m of fl.children)m.renderOrder=7;let flT=0,flL=1;
  const light=new THREE.PointLight(0xffb45e,0,17,1.7);hand.add(light);

  // ------------------------------------------------------------ shots in flight
  const BN=touch?60:160,shots=[],streaks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({...add,color:0xffffff}),BN);streaks.setColorAt(0,K);streaks.count=0;streaks.frustumCulled=false;streaks.renderOrder=6;scene.add(streaks);
  // ------------------------------------------------------------ brass
  const SN=touch?18:70,brass=Array.from({length:SN},()=>null);let si=0;
  const caseGeo=new THREE.CylinderGeometry(1,1,1,9,1).rotateX(Math.PI/2),cases=new THREE.InstancedMesh(caseGeo,new THREE.MeshStandardMaterial({color:0xffffff,metalness:.85,roughness:.28}),SN);cases.setColorAt(0,K);cases.count=0;cases.frustumCulled=false;cases.castShadow=!touch;scene.add(cases);
  function eject(g,from,right,up,fwd,vx,vz){const[l,r,c]=g.shell,p=t1.copy(from);brass[si]={x:p.x,y:p.y,z:p.z,vx:right.x*R(1.7,2.9)+up.x*1.2-fwd.x*R(.2,.9)+vx,vy:R(1.6,2.8),vz:right.z*R(1.7,2.9)-fwd.z*R(.2,.9)+vz,l,r,a:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),w:R(14,34),q:new THREE.Quaternion().setFromUnitVectors(V(0,0,1),fwd),rest:0,rung:0};cases.setColorAt(si,K.set(c||0xd9a441));cases.instanceColor.needsUpdate=true;si=(si+1)%SN;cases.count=Math.max(cases.count,si||SN)}
  const qq=new THREE.Quaternion();
  function stepBrass(dt){let any=false;for(let i=0;i<cases.count;i++){const b=brass[i];if(!b||b.rest>.4)continue;any=true;b.vy-=15*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<b.r){b.y=b.r;if(b.vy<-1){b.vy*=-.36;if(!b.rung++)ting(b.l)}else b.vy=0;b.vx*=.6;b.vz*=.6;b.w*=.55;if(b.w<1)b.rest+=dt*4}b.q.premultiply(qq.setFromAxisAngle(b.a,b.w*dt));D.position.set(b.x,b.y,b.z);D.quaternion.copy(b.q);D.scale.set(b.r,b.r,b.l);D.updateMatrix();cases.setMatrixAt(i,D.matrix)}if(any)cases.instanceMatrix.needsUpdate=true}
  let tingT=0;function ting(l){const n=performance.now();if(n-tingT<55)return;tingT=n;tone(.09,l>.07?2300:3900+R(900),l>.07?1700:3000,.022,"triangle")}
  // ------------------------------------------------------------ bullet holes
  const HN=touch?40:180,marks=Array.from({length:HN},()=>null);let hi=0;
  const holeMap=canvas(64,(g,s)=>{g.translate(s/2,s/2);g.fillStyle="rgba(40,34,30,.35)";g.beginPath();for(let i=0;i<18;i++){const a=i/18*6.283,r=s*(.3+.16*Math.sin(i*4.1)*Math.sin(i*2.3));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();const r=g.createRadialGradient(0,0,0,0,0,s*.2);r.addColorStop(0,"rgba(4,4,5,1)");r.addColorStop(.6,"rgba(12,11,11,.95)");r.addColorStop(1,"rgba(60,54,48,0)");g.fillStyle=r;g.fillRect(-s/2,-s/2,s,s)});
  const holes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:holeMap,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),HN);holes.count=0;holes.frustumCulled=false;holes.renderOrder=1;scene.add(holes);
  function hole(p,n,c,size){marks[hi]=c;D.position.copy(p).addScaledVector(n,.012);D.quaternion.setFromUnitVectors(V(0,0,1),n);D.rotateZ(R(6.28));D.scale.setScalar(size*R(.8,1.2));D.updateMatrix();holes.setMatrixAt(hi,D.matrix);holes.instanceMatrix.needsUpdate=true;hi=(hi+1)%HN;holes.count=Math.max(holes.count,hi||HN)}
  const none=new THREE.Matrix4().makeScale(0,0,0);
  function tidyHoles(){let ch=false;for(let i=0;i<holes.count;i++)if(marks[i]&&!marks[i].alive){marks[i]=null;holes.setMatrixAt(i,none);ch=true}if(ch)holes.instanceMatrix.needsUpdate=true}
  // ------------------------------------------------------------ blast wave: a ring over the ground and a bright skin that swells and fades
  const ringMap=canvas(256,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,s*.3,s/2,s/2,s*.5);r.addColorStop(0,"rgba(255,220,180,0)");r.addColorStop(.72,"rgba(255,226,190,.16)");r.addColorStop(.9,"rgba(255,244,226,.75)");r.addColorStop(1,"rgba(255,220,180,0)");g.fillStyle=r;g.fillRect(0,0,s,s)});
  const waves=Array.from({length:touch?2:5},()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({...add,map:ringMap})),b=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),new THREE.ShaderMaterial({...add,uniforms:{a:{value:0}},vertexShader:"varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",fragmentShader:"varying vec3 n,v;uniform float a;void main(){float r=pow(1.-abs(dot(n,v)),3.);gl_FragColor=vec4(vec3(1.,.86,.68)*r*a,1.);}"}));m.visible=b.visible=false;m.renderOrder=b.renderOrder=6;scene.add(m,b);return{m,b,t:9,r:1}});let wi=0;
  function blast(x,y,z,r){const w=waves[wi++%waves.length];w.t=0;w.r=r;w.m.position.set(x,Math.max(.08,Math.min(y,.12)),z);w.b.position.set(x,y,z);if(r>3.2)fireball(x,y,z,r);
    // dust thrown flat along the street, clods in arcs, and a column that hangs around
    const n=Math.round(r*4.5*N);for(let i=0;i<n;i++){const a=i/n*6.283+R(.2),s=r*R(1.7,2.5);puff(x+Math.cos(a)*r*.25,.35,z+Math.sin(a)*r*.25,Math.cos(a)*s,R(.2,1.1),Math.sin(a)*s,r*.12,r*.3,R(.7,1.3),pick([0x9c8f7c,0x857a6b,0xb0a48f]),.34)}
    for(let i=0;i<r*5*N;i++){const a=R(6.28),s=R(.5,r*1.5);puff(x,y+.2,z,Math.cos(a)*s,R(r*.7,r*2.1),Math.sin(a)*s,R(.05,.17),0,R(1.2,2.2),pick([0x2c2620,0x4a4036,0x15110e]),1,-1,14)}
    for(let i=0;i<r*2.2*N;i++)puff(x+R(-r,r)*.2,y+R(.4,r*.4),z+R(-r,r)*.2,R(-.7,.7),R(1.4,3.4),R(-.7,.7),r*.2,r*.17,R(2.6,4.6),pick([0x2a2725,0x3b3734,0x4c4641]),.42)}
  // John's modelled explosion. It bursts out of a point, churns, cools from white to orange to soot, then burns away from the outside in.
  let core=null,ci=0;
  function setCore(src){
    src.updateWorldMatrix(true,false);const geo=src.geometry.clone().applyMatrix4(src.matrixWorld),map=src.material.map;
    core=Array.from({length:touch?2:4},()=>{const u={t:{value:9},map:{value:map},seed:{value:0},sun:{value:V(-.6,.55,.55)}},m=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,vertexShader:`uniform float t,seed;varying vec2 u2;varying vec3 vp,vn;varying float far;
      float h(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){u2=uv;vp=position;float r=length(position);vec3 d=position/max(r,.001);
        float open=1.-pow(1.-min(t/.26,1.),3.),late=max(0.,t-.2),n=n3(d*3.4+vec3(seed,t*1.7,0.))-.5;
        vec3 p=position*(.16+.84*open)*(1.+.3*late)*mix(1.,1.16,smoothstep(.75,1.,r)*open);p+=d*n*(.10+.26*late)*open;p.y+=late*late*.42+late*.12*smoothstep(-.4,.8,position.y);
        vn=normalize(mat3(modelMatrix)*normalize(normal+d*.6+n));far=r;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float t,seed;uniform sampler2D map;uniform vec3 sun;varying vec2 u2;varying vec3 vp,vn;varying float far;
      float h(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 q=vp*3.6+vec3(seed,-t*1.9,seed);float n=n3(q)*.6+n3(q*2.7)*.28+n3(q*6.1)*.12;
        float gone=smoothstep(.6,1.65,t)*1.25-(1.-far)*.18;if(n<gone)discard;
        vec3 base=texture2D(map,u2).rgb;float fire=smoothstep(.08,.34,base.r-base.b),cool=exp(-t*1.55),young=1.-smoothstep(.08,.62,t),heat=clamp(fire*1.15+(1.-far)*.4+young*(.35+.9*(n-.3)),0.,1.25)*cool+(n-.45)*1.1*max(fire,young)*cool;
        vec3 soot=mix(vec3(.032,.028,.026),vec3(.13,.118,.108),n*n+.25*t)*(.42+.95*max(0.,dot(normalize(vn),normalize(sun))));
        vec3 flame=mix(vec3(.62,.045,.004),vec3(1.6,.42,.05),smoothstep(.12,.5,heat));flame=mix(flame,vec3(2.6,1.75,.8),smoothstep(.5,.95,heat));
        vec3 c=mix(soot,flame,smoothstep(.12,.40,heat+fire*.2*cool));c+=vec3(1.3,.32,.04)*smoothstep(.09,0.,n-gone)*cool*2.2;c+=vec3(1.,.36,.07)*(1.-far)*cool*.5;c=mix(c,vec3(3.,2.5,1.7),smoothstep(.09,0.,t)*.85);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));m.visible=false;m.frustumCulled=false;scene.add(m);return m})}
  function fireball(x,y,z,r){if(!core)return;const m=core[ci++%core.length],u=m.material.uniforms;u.t.value=0;u.seed.value=R(40);m.position.set(x,Math.max(y,r*.3),z);m.scale.setScalar(r*.92*R(.94,1.08));m.rotation.set(R(-.15,.15),Math.atan2(cam.position.x-x,cam.position.z-z)+R(-.35,.35),R(-.5,.5),"YXZ");m.visible=true}
  function stepWaves(dt){if(core)for(const m of core)if(m.visible){const u=m.material.uniforms.t;u.value+=dt*(m.scale.x>4.5?.85:1);m.rotation.y+=dt*.12;if(u.value>1.66)m.visible=false}
    for(const w of waves){if(w.t>1)continue;w.t+=dt;const u=w.t/.34,v=w.t/.2;w.m.visible=u<1;w.b.visible=v<1;if(u<1){w.m.scale.setScalar(w.r*(.3+2.1*Math.sqrt(u)));w.m.material.opacity=(1-u)*(still?.35:.8)}if(v<1){w.b.scale.setScalar(w.r*(.35+1.1*Math.sqrt(v)));w.b.material.uniforms.a.value=(1-v)*(still?.25:.75)}}}

  // ------------------------------------------------------------ fire: burning fuel in the air, then flames that cling, spread and die down
  const jets=[],fires=[],JN=touch?26:70,FN=touch?14:46;
  function spray(from,d,vx,vz){for(let k=0;k<(touch?1:2);k++){if(jets.length>=JN)jets.shift();const s=R(17,25);jets.push({x:from.x,y:from.y,z:from.z,vx:d.x*s+R(-.9,.9)+vx,vy:d.y*s+R(-.5,.9),vz:d.z*s+R(-.9,.9)+vz,t:0,life:R(.75,1.05),s:R(.7,1.2)})}}
  function ignite(x,y,z,c,life=6,size=1){for(const f of fires)if(Math.hypot(f.x-x,f.y-y,f.z-z)<.75){f.t=Math.min(f.t,.6);f.life=Math.max(f.life,life);return f}if(fires.length>=FN)fires.shift();const f={x,y,z,c,t:0,life,size,tick:R(.3)};fires.push(f);return f}
  function stepFire(dt,hook){
    for(let i=jets.length;i--;){const j=jets[i];j.t+=dt;const u=j.t/j.life;if(u>=1){jets.splice(i,1);continue}const dr=Math.exp(-dt*1.1);j.vx*=dr;j.vz*=dr;j.vy-=5.5*dt;const nx=j.x+j.vx*dt,ny=j.y+j.vy*dt,nz=j.z+j.vz*dt;
      if(hook.jet(j,nx,ny,nz)){jets.splice(i,1);continue}j.x=nx;j.y=ny;j.z=nz;
      const w=(.12+u*1.7)*j.s,hot=u<.3;for(let k=0;k<(touch?1:2);k++)puff(j.x+R(-.5,.5)*w-j.vx*dt*k*.5,j.y+R(-.4,.4)*w-j.vy*dt*k*.5,j.z+R(-.5,.5)*w-j.vz*dt*k*.5,j.vx*.3,j.vy*.2+u*2.2,j.vz*.3,w*R(.9,1.4),w*2,R(.14,.3),hot?0xffb648:pick([0xff7a22,0xff5c12,0xff9130]),.92,2);if(Math.random()<.35)puff(j.x,j.y,j.z,j.vx*.3,j.vy*.3+1,j.vz*.3,w*.5,w*.5,.1,hot?0xffcf7a:0xff7a20,hot?.35:.22,1);
      if(u>.55&&Math.random()<.16)puff(j.x,j.y+.3,j.z,j.vx*.12,1.8,j.vz*.12,w*.9,1.7,R(.9,1.6),0x1c1816,.34)}
    for(let i=fires.length;i--;){const f=fires[i];f.t+=dt;if(f.t>f.life||f.c&&!f.c.alive){fires.splice(i,1);continue}const k=Math.min(1,f.t*3,(f.life-f.t)*.7)*f.size;
      for(let m=dt*(touch?9:20);m>0;m--)if(Math.random()<m)flame(f.x+R(-.35,.35)*k,f.y+R(.05,.3),f.z+R(-.35,.35)*k,.75*k+.15,3);if(Math.random()<dt*3)puff(f.x,f.y+1,f.z,R(-.3,.3)+.4,R(1.6,2.8),R(-.3,.3),.6*k,1.3,R(1.4,2.4),0x25211f,.36);
      if((f.tick-=dt)<0){f.tick=.3;hook.burn(f)}}
  }

  // ------------------------------------------------------------ sound: a crack, a body, a thump and a tail, tuned per weapon
  function bang(g){if(shotSound?.(g))return;const[p,b,v]=g.snd;burst(.045,9500*p,2600*p,v*.55,"highpass");burst(.1+.06*b,3900*p,240*p,v*1.05);tone(.09+.05*b,175*p,42,v*.95);burst(.42+.16*b,950*p,110,v*.2);if(b>1.7)tone(.3,70,28,v*.8)}
  let hiss=0;function roar(dt){if((hiss-=dt)>0)return;hiss=.085;burst(.24,1500,320,.15,"lowpass",.7);burst(.2,240,90,.2)}

  // ------------------------------------------------------------ holding one
  const loaded=new Map();
  function place(g,node){ // stands the model in the hand: muzzle forward, grip at the hand's own origin
    if(g.old){node.scale.setScalar(g.old);g.tip=V(0,.03,-.85);g.portAt=V(.05,.05,-.2);g.sight=.075;return node}
    const s=g.len/1.9,o=new THREE.Group();node.scale.setScalar(s);node.rotation.y=g.flip?Math.PI/2:-Math.PI/2;node.position.set(0,-g.grip[1]*s,-g.grip[0]*s);
    if(g.file==="gun-flame")node.position.x=-.19*s; // this one was modelled off its centre line
    o.add(node);g.tip=V(0,(g.bore-g.grip[1])*s,(-.95-g.grip[0])*s);if(g.port!==undefined)g.portAt=V(.025,(g.bore-g.grip[1])*s,(g.port-g.grip[0])*s);g.sight=(g.eye-g.grip[1])*s;
    g.glow={value:0};node.traverse(m=>{if(!m.isMesh)return;m.castShadow=false;m.frustumCulled=false;const a=m.material;a.envMapIntensity=.95;a.metalness=.62;a.roughness=1.25;if(a.normalScale)a.normalScale.set(.7,.7);if(!g.hot)return;m.geometry.computeBoundingBox();const mw=new THREE.Matrix4();m.updateWorldMatrix(true,false);mw.copy(node.matrixWorld).invert().multiply(m.matrixWorld);
      a.onBeforeCompile=q=>{q.uniforms.hotness=g.glow;q.uniforms.toModel={value:mw};q.vertexShader="uniform mat4 toModel;varying vec3 vHot;\n"+q.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvHot=(toModel*vec4(position,1.)).xyz;");
        q.fragmentShader="uniform float hotness;varying vec3 vHot;\n"+q.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>\n{float h=clamp(hotness-.35,0.,1.)*smoothstep(${(-.3).toFixed(2)},-.62,vHot.x)*(1.-smoothstep(.05,.09,abs(vHot.y-${g.bore.toFixed(3)})));totalEmissiveRadiance+=vec3(1.,.16,.02)*h*h*2.6;}`)};a.customProgramCacheKey=()=>"hot"+g.file});
    return o}

  // Fires the picture of a shot. Returns where the muzzle is.
  const mz=V(),rt=V(),up=V(),fw=V(),pt=V();
  function flashAt(g,man,vx,vz){
    hand.updateWorldMatrix(true,false);mz.copy(g.tip);hand.localToWorld(mz);rt.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1);fw.setFromMatrixColumn(cam.matrixWorld,2).negate();
    if(g.flash){const[size,kind]=g.flash,s=size*R(.82,1.25)*(1-.3*(man.aim||0));fl.position.copy(g.tip);fl.visible=true;face.material.map=stars[kind];face.rotation.z=R(6.28);face.scale.setScalar(s*(kind?1.35:1.15));for(const t of tongue)t.scale.set(1,s*1.1,s*R(1.1,1.9));flT=flL=kind?.055:.042;light.position.copy(g.tip);light.intensity=touch?0:(still?22:52)*(size/.34);
      const n=Math.round(g.smoke*2*N)+1;for(let i=0;i<n;i++)puff(mz.x,mz.y,mz.z,fw.x*R(1,5)+R(-.5,.5)+vx,fw.y*R(1,5)+R(.1,.7),fw.z*R(1,5)+R(-.5,.5)+vz,size*.2,size*1.5,R(.25,.6),0xb9b4ac,.16);
      if(kind)for(let i=0;i<7*N;i++)puff(mz.x,mz.y,mz.z,fw.x*R(4,13)+R(-2.4,2.4),fw.y*R(4,13)+R(-2,2.4),fw.z*R(4,13)+R(-2.4,2.4),R(.018,.04),0,R(.1,.26),0xffc977,.95,1,6)}
    if(g.shell){pt.copy(g.portAt);hand.localToWorld(pt);eject(g,pt,rt,up,fw,vx,vz)}
    g.heat=Math.min(1.25,(g.heat||0)+(g.hot||0));return mz}
  function backblast(){ // the launcher empties out of its back end too
    for(let i=0;i<34*N;i++){const s=R(3,17);puff(mz.x-fw.x*1.5+R(-.1,.1),mz.y-fw.y*1.5,mz.z-fw.z*1.5+R(-.1,.1),-fw.x*s+R(-2,2),-fw.y*s+R(-.6,1.8),-fw.z*s+R(-2,2),R(.3,.6),R(1.6,3),R(.6,1.7),i<8?0xffb060:pick([0xcfc8bd,0xaea79c,0x8f8880]),i<8?.8:.42,i<8?1:0)}
    for(let i=0;i<20*N;i++){const s=R(2,9);puff(mz.x,mz.y,mz.z,fw.x*s+R(-1.6,1.6),fw.y*s+R(-1,1.6),fw.z*s+R(-1.6,1.6),R(.12,.3),R(1.2,2.4),R(.35,.9),pick([0xd8d2c8,0xb5aea4]),.3)}
    light.position.set(0,0,-.6);light.intensity=touch?0:still?30:90}
  function shot(p,d,g,bright){shots.push({p:p.clone(),v:d.clone(),sp:g.vel*R(.98,1.02),fall:0,drop:g.drop,left:150,gone:0,dmg:g.dmg,pen:g.pen,g,off:V().copy(mz).sub(p),bright});if(shots.length>BN)shots.shift()}
  // hook.move(shot, distance) flies one shot for this frame and says how far it got, or -1 when it is finished
  function stepShots(dt,hook){
    let n=0;for(let i=shots.length;i--;){const s=shots[i];if(dt>0){s.fall+=s.drop*dt;const go=s.sp*dt;t1.copy(s.v).multiplyScalar(s.sp);t1.y-=s.fall;s.dir=(s.dir||V()).copy(t1).normalize();s.born=s.born||0;const ran=hook.move(s,s.dir,go);if(ran<0){s.end=true}else s.gone+=ran;s.left-=go;s.born++;if(s.left<0)s.end=true}
      const long=Math.min(s.gone,s.bright?6.5:2.6);if(long>.25&&n<BN){const k=Math.exp(-s.gone/7);t2.copy(s.p).addScaledVector(s.off,k);t3.copy(s.p).addScaledVector(s.dir,-long).addScaledVector(s.off,Math.exp(-Math.max(0,s.gone-long)/7));D.position.copy(t2).lerp(t3,.5);D.lookAt(t2);const w=Math.max(s.bright?.022:.009,Math.min(.09,t2.distanceTo(cam.position)*(s.bright?.0011:.0005)))*(s.g.dmg>100?1.7:1);D.scale.set(w,w,Math.max(.05,t2.distanceTo(t3)));D.updateMatrix();streaks.setMatrixAt(n,D.matrix);streaks.setColorAt(n,s.bright?K.setRGB(1.9,.62,.2):K.setRGB(.5,.42,.3));n++}
      if(s.end)shots.splice(i,1)}
    streaks.count=n;streaks.visible=n>0;if(n){streaks.instanceMatrix.needsUpdate=true;streaks.instanceColor.needsUpdate=true}}
  let cur=null;
  function step(dt,g,firing,hook){
    stepShots(dt,hook);stepBrass(dt);stepWaves(dt);stepFire(dt,hook);if(dt>0&&holes.count)tidyHoles();
    if(fl.visible){flT-=dt;if(flT<=0)fl.visible=false;else for(const m of fl.children)m.material.opacity=(still?.4:1)*(.35+.65*flT/flL)}light.intensity*=Math.exp(-dt*34);
    for(const q of GUNS)if(q.heat>0){q.heat=Math.max(0,q.heat-dt*(q===g&&firing?.12:.2));if(q.glow)q.glow.value=q.heat}
    // a hot barrel smokes once you let go
    if(g&&hand.visible&&g.tip&&g.heat>.28&&!firing&&Math.random()<dt*26*g.heat){hand.updateWorldMatrix(true,false);pt.copy(g.tip);hand.localToWorld(pt);puff(pt.x,pt.y,pt.z,R(-.06,.06),R(.35,.6),R(-.06,.06),.025,.22,R(.7,1.3),0xc9c4bc,.2)}
    if(g?.flame&&hand.visible&&g.tip&&Math.random()<dt*40){hand.updateWorldMatrix(true,false);pt.copy(g.tip);pt.y-=.03;hand.localToWorld(pt);puff(pt.x,pt.y,pt.z,0,.35,0,.045,-.05,.12,pick([0x6fb4ff,0xffb04a]),.8,1)}
  }
  // ------------------------------------------------------------ your own hands: one pair for every weapon, moved to where that weapon is held
  const mitts=new THREE.Group();mitts.visible=false;hand.add(mitts);let hr=null,hl=null,hf=null,held=null;
  function setHands(root){
    const cloth=m=>{const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0,envMapIntensity:.55});mat.onBeforeCompile=q=>{q.vertexShader="varying vec3 hp;varying float hk;\n"+q.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nhp=position*"+m.toFixed(6)+";hk=color.a;");q.fragmentShader="varying vec3 hp;varying float hk;\n"+q.fragmentShader.replace("#include <color_fragment>",`diffuseColor.rgb*=vColor.rgb;
      {float far=smoothstep(.9,.35,length(vViewPosition));vec3 w=hp*(hk>.5?950.:1500.);float weave=hk>.5?sin(w.x+w.z*.35)*sin(w.y+w.z*.35):sin(w.x*.7)*sin(w.y*.7)*sin(w.z*.7);diffuseColor.rgb*=1.+weave*.16*far;}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=hk>.5?.93:.68;")};mat.customProgramCacheKey=()=>"cloth"+m;return mat};
    root.updateMatrixWorld(true);const get=n=>{let m;root.getObjectByName(n).traverse(o=>{if(o.isMesh&&!m)m=o});const o=new THREE.Mesh(m.geometry,cloth(m.matrixWorld.getMaxScaleOnAxis()));o.applyMatrix4(m.matrixWorld);o.frustumCulled=false;o.userData.skin=true;const g=new THREE.Group();g.add(o);mitts.add(g);return[g,m]};
    let m;[hr,m]=get("handR");[hl]=get("handL");hf=hr.clone();hf.scale.x=-1;mitts.add(hf);held=null}
  function grasp(g,rel=0,bare=false){ // rel 0..1: how far into a reload
    mitts.visible=!!(hr&&g.node&&g.hold&&!bare);if(!mitts.visible)return;
    const s=g.old||g.len/1.9,o=g.old?[0,0]:g.grip,at=(p)=>[(p[1]-o[1])*s,(p[0]-o[0])*s];const[R0,L0]=g.hold,[ry,rz]=at(R0),[ly,lz]=at(L0),k=L0[2],spade=g.file==="gun-m2";
    if(held!==g){held=g;hl.visible=!k;hf.visible=!!k}
    hr.position.set(spade?.085:0,ry,rz);hr.rotation.set(0,0,0);
    const dip=Math.sin(Math.PI*Math.min(1,rel*1.05)),pull=dip*(k==="fist"?.05:.22);
    if(k==="fist"){hf.rotation.set(0,0,0);hf.position.set(spade?-.085:0,ly-pull,lz+pull*.4)}
    else if(k==="cup"){hf.position.set(-.012-pull*.3,ly-.016-pull,lz-.014+pull*.5);hf.rotation.set(-.08,-.12,.06)}
    else{hl.position.set(-pull*.2,ly-pull,lz+pull*.9);hl.rotation.set(-dip*.35,0,dip*.2)}
  }
  return{GUNS,loaded,place,setHands,grasp,setCore,flashAt,backblast,shot,spray,ignite,step,blast,hole,bang,roar,shots,jets,fires,light,get muzzle(){return mz},
    clear(){shots.length=jets.length=fires.length=0;brass.fill(null);marks.fill(null);cases.count=holes.count=0;if(core)for(const m of core)m.visible=false;for(const w of waves)w.t=9,w.m.visible=w.b.visible=false;fl.visible=false;for(const g of GUNS){g.heat=0;if(g.glow)g.glow.value=0}}};
}
// The launcher's round was modelled at an angle. This finds its long axis and lays it along +z, nose first.
export function straighten(THREE,mesh,len){
  const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),p=g.attributes.position,c=new THREE.Vector3(),v=new THREE.Vector3(),q=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).toArray(q,i*3);c.add(v)}c.divideScalar(p.count);
  const m=[0,0,0,0,0,0];for(let i=0;i<p.count;i++){const x=q[i*3]-c.x,y=q[i*3+1]-c.y,z=q[i*3+2]-c.z;m[0]+=x*x;m[1]+=x*y;m[2]+=x*z;m[3]+=y*y;m[4]+=y*z;m[5]+=z*z}const a=new THREE.Vector3(1,1,.1);for(let k=0;k<60;k++){v.set(m[0]*a.x+m[1]*a.y+m[2]*a.z,m[1]*a.x+m[3]*a.y+m[4]*a.z,m[2]*a.x+m[4]*a.y+m[5]*a.z);a.copy(v).normalize()}if(a.x+a.y<0)a.negate();
  const o=new THREE.BufferGeometry();o.setAttribute("position",new THREE.BufferAttribute(q,3));const N=g.attributes.normal,n=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)v.fromBufferAttribute(N,i).normalize().toArray(n,i*3);o.setAttribute("normal",new THREE.BufferAttribute(n,3));o.setAttribute("uv",g.attributes.uv);o.setIndex(g.index);
  o.translate(-c.x,-c.y,-c.z);o.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(a,new THREE.Vector3(0,0,1)));o.computeBoundingBox();const s=len/(o.boundingBox.max.z-o.boundingBox.min.z);o.scale(s,s,s);return o;
}
