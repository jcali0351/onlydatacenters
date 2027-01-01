// Things you can climb into. Each has its own handling, worked out from forces rather than from set speeds:
//   car         tires that grip up to a limit and then slide, weight that leans the body, a handbrake
//   ifv         tracks: slow to gather speed, turns on the spot, rides over heaps, a turret that has to swing round to where you look
//   helicopter  the rotor pushes along its own axis, so you lean it to go anywhere; rotor speed, drag, ground effect, hard landings
// Every number is an arcade setting in game units. None of it describes a real machine.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function carForces(o,dt,{gas,steer,hand}){ // o: x z ry vx vz w; returns how hard it is pulling forward and sideways
  const s=Math.sin(o.ry),c=Math.cos(o.ry);let f=o.vx*s+o.vz*c,l=o.vx*c-o.vz*s;const f0=f,l0=l,top=o.top||27,braking=gas*f<-.4;
  f+=(braking?gas*17:gas>0?gas*(o.pull||9.5)*Math.max(0,1-f/top):gas*6*Math.max(0,1+f/8))*dt;f-=(Math.sign(f)*Math.min(Math.abs(f),(.5+(gas?0:1.2)+(hand?6:0))*dt))+f*Math.abs(f)*.0022*dt;
  const lock=-steer*(.62-.44*Math.min(1,Math.abs(f)/24)),hold=hand?9:15/Math.max(3,Math.abs(f)),want=clamp(f*Math.tan(lock)/2.8,-hold,hold);o.w+=(want-o.w)*Math.min(1,dt*(hand?3:7));if(hand&&Math.abs(f)>5)o.w+=-steer*2.6*dt;
  const most=(hand?4.2:12.5)*dt;l-=clamp(l*Math.min(1,dt*9),-most,most);o.slip=Math.abs(l);
  o.vx=s*f+c*l;o.vz=c*f-s*l;o.ry+=o.w*dt;return{f,l,pull:(f-f0)/dt,side:(l-l0)/dt-o.w*f}}

export function trackForces(o,dt,{gas,steer,fast}){const top=gas<0?-7:fast?18:13.5,want=top*Math.abs(gas),v0=o.v;o.v+=clamp(want-o.v,-(gas*o.v<0?13:gas?7:5.5)*dt,(gas*o.v<0?13:4.6)*dt);
  const turn=-steer*(1.15-.035*Math.abs(o.v))*(o.v<-1?-1:1);o.w+=(turn-o.w)*Math.min(1,dt*4.5);o.ry+=o.w*dt;o.v*=1-Math.min(.5,Math.abs(o.w)*.22)*dt;return{pull:(o.v-v0)/dt}}

// The rotor's push acts along the tilted mast. Nothing here moves the helicopter directly: only thrust, weight and air.
export const G=9.8;
export function flyForces(o,dt,{ahead,side,lift,heading,boost},floor=0){
  const live=o.engine?1:0;o.rpm=clamp(o.rpm+(live?dt/3.2:-dt/7),0,1);const power=o.rpm*o.rpm,air=o.y-floor,down=air<.08;
  // you lean the machine; it lags behind the stick and settles level when you let go
  const lean=down?.12:1,tp=ahead*(boost?.52:.4)*lean,tr=side*.5*lean,s=Math.sin(o.ry),c=Math.cos(o.ry),f=o.vx*s+o.vz*c,l=o.vx*c-o.vz*s;
  o.pw+=((tp-o.pitch)*13-o.pw*5.6)*dt;o.rw+=((tr-o.roll)*13-o.rw*5.6)*dt;o.pitch+=o.pw*dt;o.roll+=o.rw*dt;
  const e=wrap(heading-o.ry),yaw=clamp(e*2.6,-1.5,1.5)-Math.sin(o.roll)*Math.max(0,f)*.026;o.w+=(yaw*power-o.w)*Math.min(1,dt*3.4);if(!down)o.ry+=o.w*dt;
  // mast direction: nose down pushes forward, right side down pushes right
  const cp=Math.cos(o.pitch),sp=Math.sin(o.pitch),cr=Math.cos(o.roll),sr=Math.sin(o.roll),up=cp*cr,fw=sp*cr,lt=-sr;
  const cushion=1+.22*clamp(1-air/7,0,1),bite=1+.1*clamp(Math.hypot(f,l)/12,0,1);
  const climb=lift*(lift>0?9:7.5),hold=G+(climb-o.vy)*2.1;let push=clamp(hold/Math.max(.6,up),0,G*1.95)*power;if(down&&lift<=0)push=Math.min(push,G*.45);push=Math.min(push*(lift>0?cushion*bite:1),G*2.1);
  o.push=push;const speed=Math.hypot(f,l),drag=.035+.0042*speed,side2=.16+.02*Math.abs(l);
  const af=push*fw-f*drag,al=push*lt-l*side2;o.vx+=(s*af+c*al)*dt;o.vz+=(c*af-s*al)*dt;o.vy+=(push*up-G-o.vy*.09)*dt;
  return{air,f,l,down}}

export function createVehicles(g){
  const{THREE,scene,cam,touch,still,C,near,solid,rayChunks,raySphere,breakChunk,explode,hurtFoe,foes,cars,props,hitCar,hitProp,setCar,launch,arms,guns,puff,sparks,dust,flame,sound,tread,say,rubble,inX,inZ,shakeBy,axis,keys,man,load,scenery,noise,CH}=g;
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),t1=V(),t2=V(),t3=V(),Q=new THREE.Quaternion(),E=new THREE.Euler();
  const WEAPONS={
    ifv:[{name:"Autocannon",cd:.27,note:"Explosive shells"},{name:"Machine gun",cd:.075},{name:"Missiles",cd:.9,mag:2,load:4.5}],
    heli:[{name:"Nose gun",cd:.085},{name:"Rocket pods",cd:.13,mag:14,load:.85},{name:"Guided missiles",cd:1,mag:4,load:4},{name:"Bombs",cd:.42,mag:4,load:3.5}]};
  const make=(id,name,home,o)=>({id,name,home,node:new THREE.Group(),x:0,y:0,z:0,ry:0,v:0,vx:0,vy:0,vz:0,w:0,pw:0,rw:0,pitch:0,roll:0,hp:100,sel:0,cool:0,ammo:WEAPONS[id].map(w=>w.mag||0),load:WEAPONS[id].map(()=>0),dead:0,ly:0,lp:-.12,rpm:0,...o});
  const ifv=make("ifv","armored vehicle",[62,-50,Math.PI],{armor:.13,r:3.4,tall:2.2,ty:0,te:0,kick:0,reach:6}),heli=make("heli","helicopter",[-62,-50,Math.PI],{armor:.3,r:3,tall:2.4,reach:7}),list=[ifv,heli];
  for(const v of list){v.node.visible=false;scene.add(v.node)}
  let ready=false,seat=null,pads=null,TT=0;const aimAt=V(),dir=V(),blur=[];
  // ------------------------------------------------------------ models
  async function prepare(){const get=n=>load("cast/"+n+".glb").then(m=>{m.scene.traverse(o=>{if(o.isMesh){o.castShadow=!touch;o.receiveShadow=true;o.material.envMapIntensity=.8}});return m.scene}).catch(()=>{scenery.failed.push(n);return null});
    const[a,b,j,ca,cb]=await Promise.all(["v-ifv","v-heli","v-jet","cab-tank","cab-heli"].map(get));
    for(const[v,c]of[[ifv,ca],[heli,cb]])if(c){v.cab=c;c.visible=false;c.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false;if(o.material.name==="glow")o.material.toneMapped=false;else o.material.envMapIntensity=1.5}});scene.add(c);v.parts={};for(const n of["yoke","breech","stick","lever","needle1","needle2","needle3"]){const q=c.getObjectByName(n);if(q)v.parts[n]=[q,q.position.clone()]}}
    if(a){ifv.node.add(a);ifv.turret=a.getObjectByName("turret");ifv.gun=a.getObjectByName("gun");ifv.gun.rotation.order="YXZ";ifv.gz=ifv.gun.position.z}
    if(b){heli.node.add(b);heli.rotor=b.getObjectByName("rotor");heli.tail=b.getObjectByName("tail");heli.blades=[];
      const disc=(r,o)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,40),new THREE.MeshBasicMaterial({color:0x14171a,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));o.add(m);blur.push(m);return m};disc(6,heli.rotor).rotation.x=-Math.PI/2;disc(1.05,heli.tail).rotation.y=Math.PI/2}
    if(j){jet.node.add(j);scene.add(jet.node);jet.node.visible=false;jet.ok=true}
    ifv.ok=!!a;heli.ok=!!b;ready=true;reset()}
  function rest(v){const[x,z,ry]=v.home;Object.assign(v,{x,z,ry,y:0,v:0,vx:0,vy:0,vz:0,w:0,pw:0,rw:0,pitch:0,roll:0,hp:100,dead:0,rpm:0,engine:false,ly:ry,lp:-.12,spin:0,ty:0,te:0,cool:0});v.ammo=WEAPONS[v.id].map(w=>w.mag||0);v.load=v.load.map(()=>0);v.node.visible=v.ok&&on;v.node.traverse(o=>{if(o.isMesh&&o.userData.was){o.material=o.userData.was;o.userData.was=null}});pose(v)}
  let on=false;function reset(){seat=null;for(const v of list)v.in=false;dress();for(const v of list)rest(v);jet.t=-1;jet.node.visible=false;for(const b of bombs)scene.remove(b.m);bombs.length=0}
  function begin(show){on=show;reset()}
  // ------------------------------------------------------------ in and out
  function nearest(){let b=null,d=1e9;for(const v of on?list:[]){const q=Math.hypot(v.x-man.x,v.z-man.z);if(v.ok&&!v.dead&&q<v.reach&&q<d){d=q;b=v}}for(const c of cars){if(c.dead||c.fuse||c.y<-1||c.ride||c.trip)continue;const q=Math.hypot(c.x-man.x,c.z-man.z);if(q<3.4&&q<d){d=q;b=c}}return b}
  function enter(v){seat=v;v.ly=v.ry;v.lp=-.14;if(v.id){v.engine=true;v.cool=.4}else Object.assign(v,{driven:1,name:v.name||"car",armor:.5,tall:1.2,w:0,vx:0,vz:0,hp:v.hp>0?v.hp:100,bp:0,br:0,bpv:0,brv:0,top:({truck:20,van:23,suv:27})[v.body]||30,pull:({truck:6,van:7.5})[v.body]||10.5});say(v.id==="heli"?"Space up, Shift down":v.id==="ifv"?"1 cannon, 2 machine gun, 3 missiles":"Space for the handbrake")}
  function leave(force){const v=seat;if(!v)return true;if(v.id==="heli"&&!force&&v.y-(v.floor||0)>1.6){say("Land first");return false}if(v.id)v.engine=false;else{v.driven=0;v.pitch=v.roll=0}seat=null;dress();return v}
  // ------------------------------------------------------------ running into things. Everything in the way takes the hit its weight and your speed deserve.
  function plow(v,len,wid,tall,mass,vx,vz){const sp=Math.hypot(vx,vz);if(sp<.35)return 0;const s=Math.sin(v.ry),c=Math.cos(v.ry);let lost=0,stop=false;
    near(v.x,v.z,len+1.4,(k,i)=>{if(k.y-k.hy>v.y+tall||k.y+k.hy<v.y+.45)return;const dx=k.x-v.x,dz=k.z-v.z,f=dx*s+dz*c,d=dx*c-dz*s,ex=Math.min(k.hx,k.hz,.8),ez=Math.min(Math.max(k.hx,k.hz),1.2);if(Math.abs(f)>len+ex||Math.abs(d)>wid+ex)return;if(f*(vx*s+vz*c)<-ez)return;const need=k.hp0*(k.boom?1.4:1)*(2.2/mass);if(sp>need){lost+=k.hp0/mass;breakChunk(i,vx*.95+c*d*.6,R(1,4),vz*.95-s*d*.6)}else stop=true});
    for(const p of props)if(!p.down&&Math.abs(p.x-v.x)<len+1&&Math.abs(p.z-v.z)<len+1){const dx=p.x-v.x,dz=p.z-v.z;if(Math.abs(dx*s+dz*c)<len+.4&&Math.abs(dx*c-dz*s)<wid+.4&&v.y<3){if(sp>2.5){hitProp(p,vx,vz,sp);lost+=(p.kind==="tree"?.9:.35)/mass}else stop=true}}
    for(const k of cars)if(k!==v&&k.y>-1&&Math.abs(k.x-v.x)<len+3&&Math.abs(k.z-v.z)<len+3&&v.y<1.6){const dx=k.x-v.x,dz=k.z-v.z,f=dx*s+dz*c,d=dx*c-dz*s;if(Math.abs(f)<len+1.7&&Math.abs(d)<wid+1&&(f*(vx*s+vz*c)>0)){if(mass>4||sp>13){hitCar(k,vx/sp,vz/sp,sp+2);lost+=1.6/mass}else if(sp>1.5){k.vx=vx*.6;k.vz=vz*.6;k.spin=R(-1,1);lost+=1.3/mass;sound("clang",k.x,k.z);sparks((k.x+v.x)/2,.7,(k.z+v.z)/2,8)}else stop=true}}
    for(const f of foes)if(f.on&&!f.dead&&!f.fly&&!f.mount){const dx=f.x-v.x,dz=f.z-v.z,a=dx*s+dz*c,d=dx*c-dz*s;if(Math.abs(a)<len+.3&&Math.abs(d)<wid+.35&&v.y<f.y+1.6&&sp>2.4){const big=f.type==="boss"||f.type==="tank";hurtFoe(f,big?sp*4:sp*mass*9,vx/sp*1.6,vz/sp*1.6,null,!big);lost+=(big?3:f.human?.12:.4)/mass;shakeBy(.12)}}
    return stop?-1:lost}
  function ram(v,sp,k){const n=Math.max(0,sp-6)*k;if(n>0){hurt(n*2,true);sound("crash",v.x,v.z);sparks(v.x,.8,v.z,14);shakeBy(Math.min(.5,sp*.03))}}
  // ------------------------------------------------------------ each kind of driving
  const input=()=>{const a=axis();return{x:a.x,y:a.y,up:(keys.Space?1:0)+(keys.tUp?1:0)-(keys.ShiftLeft||keys.ShiftRight||keys.tDown?1:0)}};
  function driveCar(v,dt){const i=input(),hand=!!keys.Space;v.w||=0;const r=carForces(v,dt,{gas:i.y,steer:i.x,hand}),ox=v.x,oz=v.z;v.x=inX(v.x+v.vx*dt);v.z=inZ(v.z+v.vz*dt);const sp=Math.hypot(v.vx,v.vz),hit=plow(v,2.35,.95,1.7,1.1,v.vx,v.vz);
    if(hit<0){ram(v,sp,1.1);v.x=ox;v.z=oz;v.vx*=-.22;v.vz*=-.22;v.w*=-.3}else if(hit>0){ram(v,sp*Math.min(1,hit),.8);const k=Math.max(.35,1-hit*.35);v.vx*=k;v.vz*=k}
    const gy=ground(v,1.4,.8,dt);v.bpv+=((-r.pull*.0085+gy.p-v.bp)*150-v.bpv*13)*dt;v.brv+=((-r.side*.0075+gy.r-v.br)*150-v.brv*13)*dt;v.bp+=v.bpv*dt;v.br+=v.brv*dt;v.pitch=v.bp;v.roll=v.br;v.y=gy.y;
    if(v.slip>2.2||hand&&sp>4){v.sk=(v.sk||0)+sp*dt;if(v.sk>.5){v.sk=0;const s=Math.sin(v.ry),c=Math.cos(v.ry);for(const q of[-.75,.75])tread(v.x-s*1.4+c*q,v.z-c*1.4-s*q,0x15130f,Math.atan2(v.vx,v.vz));if(Math.random()<.7)puff(v.x-s*1.8,.3,v.z-c*1.8,R(-1,1),R(.4,1),R(-1,1),.5,1.5,R(.7,1.3),0xcfcac2,.3)}}
    v.v=r.f;setCar(v)}
  function ground(v,l,w,dt){const s=Math.sin(v.ry),c=Math.cos(v.ry),h=(a,b)=>rubble.height(v.x+s*a+c*b,v.z+c*a-s*b),F=h(l,0),B=h(-l,0),A=h(0,w),D=h(0,-w),y=Math.max((F+B)/2,(A+D)/2)*.85;return{y:v.y+(y-v.y)*Math.min(1,dt*9),p:Math.atan2(B-F,l*2)*.8,r:Math.atan2(A-D,w*2)*.8}}
  function driveIfv(v,dt){const i=input(),r=trackForces(v,dt,{gas:i.y,steer:i.x,fast:!!keys.ShiftLeft}),s=Math.sin(v.ry),c=Math.cos(v.ry),ox=v.x,oz=v.z;v.vx=s*v.v;v.vz=c*v.v;v.x=inX(v.x+v.vx*dt);v.z=inZ(v.z+v.vz*dt);const sp=Math.abs(v.v),hit=plow(v,3.35,1.7,2.9,7,v.vx,v.vz);
    if(hit<0){v.x=ox;v.z=oz;v.v*=-.15;shakeBy(.15)}else if(hit>0){v.v*=Math.max(.72,1-hit*.16);shakeBy(Math.min(.32,.07+hit*.05))}
    const e=ground(v,2.6,1.3,dt);v.y=e.y;v.pw+=((-r.pull*.011+e.p-v.pitch)*62-v.pw*7.5)*dt;v.rw+=((v.w*v.v*.006+e.r-v.roll)*62-v.rw*7.5)*dt;v.pitch+=v.pw*dt;v.roll+=v.rw*dt;
    if(sp>.4||Math.abs(v.w)>.2)for(const q of[-1.35,1.35])for(const a of[-2,0,2])rubble.crush(v.x+s*a+c*q,v.z+c*a-s*q,c*Math.sign(q),-s*Math.sign(q),dt);
    v.tr=(v.tr||0)+(sp+Math.abs(v.w)*1.6)*dt;if(v.tr>.6){v.tr=0;for(const q of[-1.35,1.35])tread(v.x+c*q-s*1.8,v.z-s*q-c*1.8,0x1d1812,v.ry);if(sp>3.5)for(const q of[-1.4,1.4])puff(v.x-s*3+c*q,.3,v.z-c*3-s*q,-s*1.4+R(-.5,.5),R(.4,1.3),-c*1.4+R(-.5,.5),.55,1.6,R(.9,1.7),0x9c8a70,.3)}
    if(i.y>.2&&Math.random()<dt*14)puff(v.x+c*1.2,2.1+v.y,v.z-s*1.2,c*.8,R(1,2),-s*.8,.2,.9,R(.6,1.2),0x2a2825,.32)}
  function fly(v,dt){const i=input(),fl=padAt(v);v.floor=fl;const mine=seat===v,air0=v.vy,r=flyForces(v,dt,v.dead?{ahead:.3,side:.4,lift:-1,heading:v.ry+v.spin}:mine?{ahead:i.y,side:i.x,lift:i.up,heading:v.ly,boost:false}:{ahead:0,side:0,lift:-.3,heading:v.ry},fl);
    const ox=v.x,oz=v.z,oy=v.y;v.x=inX(v.x+v.vx*dt);v.z=inZ(v.z+v.vz*dt);v.y+=v.vy*dt;if(v.y>74){v.y=74;v.vy=Math.min(0,v.vy)}
    if(v.y<=fl){const slam=-v.vy;v.y=fl;v.vy=0;if(slam>5.5){dust(v.x,fl+.2,v.z,touch?6:16,1.6);sound("crash",v.x,v.z);shakeBy(Math.min(.7,slam*.06));if(v.dead)return wreck(v);hurt((slam-5)*13,true)}else if(slam>1.6)sound("clang",v.x,v.z);const k=Math.exp(-dt*3.2);v.vx*=k;v.vz*=k}
    const sp=Math.hypot(v.vx,v.vz);if(v.y<26&&sp>.4){let bad=0;near(v.x,v.z,6.2,(k,n)=>{const dx=Math.max(0,Math.abs(k.x-v.x)-k.hx),dz=Math.max(0,Math.abs(k.z-v.z)-k.hz),d=Math.hypot(dx,dz),t=k.y+k.hy,b=k.y-k.hy;const body=d<1.7&&t>v.y+.5&&b<v.y+3.6,disc=v.rpm>.4&&d<5.4&&t>v.y+4.1&&b<v.y+5.2;if(body||disc){bad=Math.max(bad,disc&&!body?1:2);if(k.hp0<sp*(body?.55:.3)||disc)breakChunk(n,v.vx*.7,R(1,4),v.vz*.7)}});
      if(bad){hurt((bad>1?4:7)+sp*(bad>1?1.5:1.1),true);sparks(v.x,v.y+(bad>1?1.5:4.6),v.z,touch?10:34,0xffd9a0,9);sound("clang",v.x,v.z);shakeBy(.35);v.x=ox;v.z=oz;v.vx*=-.45;v.vz*=-.45;v.vy+=1.5;v.w+=R(-1.6,1.6);v.rw+=R(-1.4,1.4)}}
    if(v.y<1.2&&sp>3)plow(v,3.4,1.3,2,1.6,v.vx,v.vz);
    // wind off the rotor: it flattens the smoke and lifts the dust in a ring
    if(v.rpm>.5&&r.air<13){const n=(1-r.air/13)*v.rpm;for(let k=(touch?8:26)*n*dt;k>0;k--)if(Math.random()<k){const a=R(6.283),q=R(2.4,5),u=R(7,13)*n;puff(v.x+Math.cos(a)*q,fl+R(.1,.4),v.z+Math.sin(a)*q,Math.cos(a)*u,R(.2,1.4),Math.sin(a)*u,.5,2.2,R(.8,1.6),0xb7a88e,.24)}}
    if(v.hp<45&&Math.random()<dt*(v.hp<22?26:12))puff(v.x-Math.sin(v.ry)*1.2,v.y+3.2,v.z-Math.cos(v.ry)*1.2,-v.vx*.1,1.4,-v.vz*.1,.6,1.8,R(1,2.2),0x211f1d,.5);if(v.hp<22&&Math.random()<dt*22)flame(v.x-Math.sin(v.ry)*1.2,v.y+3.1,v.z-Math.cos(v.ry)*1.2,.7,2)}
  // The highest thing under the skids: the ground, a heap, or a roof.
  function padAt(v){let h=rubble.height(v.x,v.z);near(v.x,v.z,1.6,k=>{const t=k.y+k.hy;if(t>h&&t<v.y+.55&&Math.abs(k.x-v.x)<k.hx+1.1&&Math.abs(k.z-v.z)<k.hz+1.1)h=t});return h}
  // ------------------------------------------------------------ taking damage
  function hurt(n,raw){const v=seat;if(!v)return;v.hp-=raw?n:n*v.armor;v.last=TT;if(v.hp<=0)die(v)}
  function die(v){if(v.dead)return;v.hp=0;if(v===heli&&v.y-(v.floor||0)>3){v.dead=1;v.engine=false;v.spin=R(2.4,3.4)*(Math.random()<.5?-1:1);say("Going down");explode(v.x,v.y+2.5,v.z,2.4,"foe",true);return}wreck(v)}
  const soot=new Map();function wreck(v){v.dead=2;v.gone=0;const was=seat===v;if(!v.id){g.out();hitCar(v,0,1,8,true);v.driven=0;if(was)g.thrown();return}
    explode(v.x,v.y+1.2,v.z,6.4,"foe",true);v.pitch=R(-.2,.2);v.roll=R(-.35,.35);v.rpm=0;v.vx=v.vz=v.v=0;v.node.traverse(o=>{if(o.isMesh&&!blur.includes(o)){let m=soot.get(o.material);if(!m){m=o.material.clone();m.color.setScalar(.09);m.roughness=1;soot.set(o.material,m)}o.userData.was=o.material;o.material=m}});if(was){g.out();g.thrown()}}
  // ------------------------------------------------------------ shooting
  function sight(){cam.getWorldDirection(dir);t1.copy(cam.position).addScaledVector(dir,seat.in&&seat.cab?1.2:CHASE[seat.id]||8);const h=rayChunks(t1,dir,190);let d=h.i<0&&dir.y<-.004?Math.min(190,-t1.y/dir.y):h.t;for(const f of foes)if(f.on&&!f.dead){const q=raySphere(t1,dir,f.x,f.y+(f.type==="tank"||f.type==="boss"?2:1),f.z,f.type==="tank"||f.type==="boss"?2.2:.75);if(q>0&&q<d)d=q}aimAt.copy(t1).addScaledVector(dir,Math.max(6,d));return aimAt}
  const CHASE={ifv:11,heli:15};
  const muzzle=(v,x,y,z,out)=>out.set(x,y,z).applyQuaternion(v.node.quaternion).add(v.node.position);
  function fire(held){const v=seat;if(!v?.id||v.dead||v.cool>0)return;const W=WEAPONS[v.id][v.sel];if(W.mag&&v.ammo[v.sel]<=0)return;if(v===heli&&v.rpm<.3)return;v.cool=W.cd;if(W.mag){v.ammo[v.sel]--;v.load[v.sel]=v.load[v.sel]||W.load}g.fired();sight();
    const s=Math.sin(v.ry),c=Math.cos(v.ry);
    if(v===ifv){if(v.sel===2){muzzle(v,1.25,3.3,.2,t2);t3.set(Math.sin(v.ry+v.ty),.32,Math.cos(v.ry+v.ty)).normalize();rocket(t2,t3,5.4,true);return}
      v.gun.updateWorldMatrix(true,false);t2.set(-.13,.08,1.95).applyMatrix4(v.gun.matrixWorld);const a=v.ry+v.ty,cp=Math.cos(v.te);t3.set(Math.sin(a)*cp,Math.sin(v.te),Math.cos(a)*cp);if(t3.dot(t1.copy(aimAt).sub(t2).normalize())>.997)t3.copy(t1);
      if(v.sel===0){launch(t2,t3,125,"me",2.05,{shell:1});v.kick=1;v.pw+=-.16*Math.cos(v.ty);v.rw+=.1*Math.sin(v.ty);flash(t2,t3,1);sound("boom",v.x,v.z);shakeBy(.13)}else bullet(t2,t3,guns[6],.006)}
    else{if(v.sel===0){muzzle(v,0,.9,4.3,t2);t3.copy(aimAt).sub(t2).normalize();bullet(t2,t3,guns[7],.01)}
      else if(v.sel===1||v.sel===2){const q=v.side=-(v.side||1);muzzle(v,q*1.75,1.35,1.1,t2);t3.copy(aimAt).sub(t2).normalize();const nose=t1.set(s,-Math.sin(v.pitch)*.6,c).normalize();if(v.sel===1){t3.lerp(nose,.25).normalize();t3.x+=R(-.018,.018);t3.y+=R(-.014,.014);t3.z+=R(-.018,.018)}else t3.lerp(nose,.6).normalize();rocket(t2,t3,v.sel===1?3.5:5.6,v.sel===2);v.vx-=t3.x*.12;v.vz-=t3.z*.12}
      else drop(muzzle(v,0,.5,.4,t2),v.vx,v.vy,v.vz,6.8)}}
  function flash(p,d,k){for(let i=0;i<(touch?3:8);i++)puff(p.x,p.y,p.z,d.x*R(3,14)+R(-1,1),d.y*R(3,14)+R(-1,1),d.z*R(3,14)+R(-1,1),.45*k,1.2,R(.07,.16),i%2?0xffc46a:0xfff0c8,.95,1);for(let i=0;i<(touch?2:5);i++)puff(p.x,p.y,p.z,d.x*R(1,6)+R(-1,1),R(0,1.2),d.z*R(1,6)+R(-1,1),.4*k,1.3,R(.5,1.1),0x8d8880,.3)}
  function bullet(p,d,gun,spread){d.x+=R(-spread,spread);d.y+=R(-spread,spread);d.z+=R(-spread,spread);d.normalize();arms.shot(p,d,gun,true);arms.bang(gun);puff(p.x,p.y,p.z,d.x*2,d.y*2,d.z*2,.6,0,.05,0xffd58a,1,1);shakeBy(.045)}
  function rocket(p,d,r,seek){launch(p,d,30,"me",r,{smaw:true,acc:80,max:seek?62:92,roll:R(6),guide:seek?()=>seat?.id&&!seat.dead?aimAt:null:null});for(let i=0;i<(touch?3:9);i++)puff(p.x,p.y,p.z,-d.x*R(3,9)+R(-1,1),R(-.5,1),-d.z*R(3,9)+R(-1,1),.4,1.8,R(.4,1.1),0xc9c4bc,.4);sound("rocket",p.x,p.z);shakeBy(.12)}
  // ------------------------------------------------------------ bombs, and the jet that drops them
  const bombs=[];let shape=null;const bombMat=new THREE.MeshStandardMaterial({color:0x3c4434,roughness:.55,metalness:.4});
  function drop(p,vx,vy,vz,r){if(!shape){const q=[[0,-1],[.1,-.93],[.19,-.7],[.21,-.2],[.19,.35],[.1,.8],[.06,1]].map(a=>new THREE.Vector2(...a));shape=new THREE.LatheGeometry(q,12)}const m=new THREE.Group(),b=new THREE.Mesh(shape,bombMat);m.add(b);for(let i=0;i<2;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.62,.42,.02),bombMat);f.position.y=.82;f.rotation.y=i*1.57;m.add(f)}m.scale.setScalar(.85);m.position.copy(p);scene.add(m);bombs.push({m,vx,vy,vz,r,t:0});sound("clang",p.x,p.z)}
  function stepBombs(dt){for(let i=bombs.length;i--;){const b=bombs[i],p=b.m.position;b.t+=dt;b.vy-=G*1.6*dt;t1.set(b.vx,b.vy,b.vz);const l=t1.length()*dt;t2.copy(t1).normalize();b.m.quaternion.setFromUnitVectors(t3.set(0,-1,0),t2);const h=p.y<25?rayChunks(p,t2,l+.4):{i:-1};if(h.i>=0||p.y+b.vy*dt<.3||b.t>12){scene.remove(b.m);bombs.splice(i,1);g.bigBoom(p.x,Math.max(.4,p.y),p.z,b.r);continue}p.addScaledVector(t2,l)}}
  const jet={node:new THREE.Group(),t:-1,wait:0,ok:false};
  // One pass over the spot you are looking at, low and fast, bombs in a line.
  function strike(){if(!on||!jet.ok||jet.t>=0)return false;if(jet.wait>0){say("Jet ready in "+Math.ceil(jet.wait)+" s");return false}cam.getWorldDirection(dir);t1.copy(cam.position).addScaledVector(dir,seat?14:1);const h=rayChunks(t1,dir,150),d=h.i<0&&dir.y<-.004?Math.min(150,-t1.y/dir.y):h.i<0?90:h.t;aimAt.copy(t1).addScaledVector(dir,d);const me=seat||man;if(Math.hypot(aimAt.x-me.x,aimAt.z-me.z)<22){say("Too close. Look farther away");return false}
    const a=Math.atan2(dir.x,dir.z)+(Math.random()<.5?1.35:-1.35);Object.assign(jet,{t:0,wait:35,a,x:aimAt.x,z:aimAt.z,left:7,cd:0});jet.node.visible=true;say("Jet inbound. Keep clear");return true}
  function stepJet(dt){jet.wait=Math.max(0,jet.wait-dt);if(jet.t<0)return;jet.t+=dt;const sp=88,u=(jet.t-3.6)*sp,s=Math.sin(jet.a),c=Math.cos(jet.a),y=24+Math.max(0,Math.abs(u)-40)*.1;jet.node.position.set(jet.x+s*u,y,jet.z+c*u);jet.node.rotation.set(-clamp(u,-60,160)*.0016,jet.a,Math.sin(jet.t*1.7)*.06+(u>60?(u-60)*.004:0),"YXZ");
    if(!touch||Math.random()<.5)for(const q of[-.9,.9])puff(jet.node.position.x-s*8+c*q,y+.1,jet.node.position.z-c*8-s*q,-s*20,0,-c*20,.55,-.4,.16,0xffb060,.95,1);if(Math.abs(u)<240)noise.jet?.(clamp(1.15-Math.hypot(jet.node.position.x-cam.position.x,jet.node.position.z-cam.position.z)/190,0,1));
    // let go early enough that the first one lands where you looked
    const fall=Math.sqrt(2*y/(G*1.6))*sp*.62;if(u>-fall-26&&jet.left>0&&(jet.cd-=dt)<=0){jet.cd=.1;jet.left--;drop(t2.copy(jet.node.position).add(t3.set(R(-1.4,1.4),-1.2,0)),s*sp*.62,-1,c*sp*.62,7.4)}
    if(u>330){jet.t=-1;jet.node.visible=false;noise.jet?.(0)}}
  // ------------------------------------------------------------ frame
  function pose(v){const n=v.node;n.position.set(v.x,v.y,v.z);if(v===heli)n.rotation.set(v.pitch,v.ry,-v.roll*-1,"YXZ");else n.rotation.set(v.pitch,v.ry,v.roll,"YXZ");if(v.turret){v.turret.rotation.y=v.ty;v.gun.rotation.x=-v.te;v.gun.position.z=v.gz-v.kick*.32}if(v.rotor){v.rotor.rotation.y=v.ra||0;v.tail.rotation.x=(v.ra||0)*2.3;const b=clamp((v.rpm-.35)*1.6,0,1);blur[0].material.opacity=b*.2;blur[1].material.opacity=b*.26}n.updateMatrixWorld(true)}
  function step(dt){TT+=dt;if(!on&&!seat)return;for(const v of list){if(!v.ok)continue;v.cool-=dt;for(let i=0;i<v.load.length;i++)if(v.load[i]>0&&(v.load[i]-=dt)<=0){const W=WEAPONS[v.id][i];v.ammo[i]++;v.load[i]=v.ammo[i]<W.mag?W.load:0}
      if(v.dead===2){v.gone+=dt;if(v.gone<34&&Math.random()<dt*16){flame(v.x+R(-1.2,1.2),v.y+R(.6,2),v.z+R(-1.6,1.6),R(.6,1.1),2.6);puff(v.x+R(-1,1),v.y+2.6,v.z+R(-1,1),R(-.4,.4)+.5,R(2,3.6),R(-.4,.4),1,1.8,R(2,4),0x272320,.42)}if(v.gone>45&&Math.hypot(v.x-man.x,v.z-man.z)>30||v.gone>120)rest(v);continue}
      if(v===ifv){if(seat===v){driveIfv(v,dt);const e=wrap(v.ly-v.ry-v.ty);v.ty+=clamp(e*7,-2.1,2.1)*dt;sight();v.gun.getWorldPosition(t2);const want=Math.atan2(aimAt.y-t2.y,Math.hypot(aimAt.x-t2.x,aimAt.z-t2.z));v.te+=clamp((clamp(want,-.16,.75)-v.te)*9,-1.5,1.5)*dt}else if(v.v){v.v*=Math.exp(-dt*3);if(Math.abs(v.v)<.1)v.v=0;v.x=inX(v.x+Math.sin(v.ry)*v.v*dt);v.z=inZ(v.z+Math.cos(v.ry)*v.v*dt)}v.kick=Math.max(0,v.kick-dt*7);
        if(v.hp<40&&Math.random()<dt*9)puff(v.x,v.y+2.4,v.z,0,2,0,.6,1.4,1.7,0x222222,.45)}
      else if(seat===v||v.rpm>0||v.y>(v.floor||0)+.01||v.dead){fly(v,dt);v.ra=(v.ra||0)+v.rpm*31*dt}
      if(seat!==v&&!v.dead&&v.hp<100&&Math.hypot(v.x-v.home[0],v.z-v.home[1])<26)v.hp=Math.min(100,v.hp+dt*4);pose(v)}
    if(seat&&!seat.id){if(seat.dead||seat.fuse){const v=seat;v.driven=0;g.out();g.thrown()}else driveCar(seat,dt)}
    noise.chop?.(heli.ok&&on?heli.rpm*clamp(1.2-Math.hypot(heli.x-cam.position.x,heli.y-cam.position.y,heli.z-cam.position.z)/110,0,1)*(seat===heli?.8:1):0,heli.push||0);stepBombs(dt);stepJet(dt)}
  // ------------------------------------------------------------ where you see it from
  const eye=V(),pivot=V(),flip=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI);let far=0,lamp=null;
  // The cab's lamp is in the picture from the start, dark until someone sits inside. It used to be added when the vehicle models had
  // arrived, which on a slow line is in the middle of a game: one light more made every material in view build its shader again.
  if(!touch){lamp=new THREE.PointLight(0xffe2c0,0,3,1.2);scene.add(lamp)}
  function inside(){const v=seat;if(!v?.cab)return;v.in=!v.in;sound("clang",v.x,v.z)}
  function dress(){for(const v of list){if(!v.cab)continue;const on=seat===v&&v.in&&!v.dead;v.cab.visible=on;for(const o of v.node.children[0]?.children||[])if(o!==v.rotor)o.visible=!on}if(lamp)lamp.intensity=seat?.in&&seat.cab?2.2:0}
  // Sitting in it. The helicopter's cockpit leans with the machine and you look around inside it; the turret turns with your eyes.
  function cockpit(v,dt){const P=v.parts,i=input();if(v===ifv){const a=v.ry+v.ty;eye.set(v.x-Math.cos(a)*.05,v.y+3.35,v.z+Math.sin(a)*.05)}else eye.set(0,2.55,2.7).applyQuaternion(v.node.quaternion).add(v.node.position);
    cam.position.copy(eye);cam.lookAt(t1.copy(eye).add(dir));if(v===ifv){cam.rotateZ(-v.roll*.7);v.cab.quaternion.copy(cam.quaternion)}else v.cab.quaternion.copy(v.node.quaternion).multiply(flip);v.cab.position.copy(eye);if(lamp)lamp.position.set(0,.38,.15).applyQuaternion(v.cab.quaternion).add(eye);
    const ease=(o,k,to)=>o[k]+=(to-o[k])*Math.min(1,dt*8);if(P.yoke){ease(P.yoke[0].rotation,"z",-i.x*.5);ease(P.yoke[0].rotation,"x",-v.te*.6)}if(P.breech)P.breech[0].position.z=P.breech[1].z+Math.min(.13,v.kick*.13);if(P.stick){ease(P.stick[0].rotation,"x",-i.y*.22);ease(P.stick[0].rotation,"z",-i.x*.22)}if(P.lever)ease(P.lever[0].rotation,"x",i.up*.3);
    const dial=(n,k)=>{if(P[n])ease(P[n][0].rotation,"z",2.35-4.7*clamp(k,0,1))};dial("needle1",Math.hypot(v.vx,v.vz)/28);dial("needle2",v.y/60);dial("needle3",v.rpm)}
  function camera(dt,tall){const v=seat,cp=Math.cos(v.lp);dir.set(Math.sin(v.ly)*cp,Math.sin(v.lp),Math.cos(v.ly)*cp);
    dress();if(v.in&&v.cab){cockpit(v,dt);return}
    const D=(CHASE[v.id]||7.5)*tall;pivot.set(v.x,v.y+(v===heli?3.6:v===ifv?3.5:2.1),v.z);const h=rayChunks(pivot,t2.copy(dir).negate(),D+.5),want=h.i>=0?Math.max(3.4,h.t-.5):D;far+=(want-far)*Math.min(1,dt*(want<far?14:3));if(!(far>1))far=want;
    cam.position.copy(pivot).addScaledVector(dir,-far);const low=rubble.height(cam.position.x,cam.position.z)+.55;if(cam.position.y<low)cam.position.y=low;cam.lookAt(t1.copy(cam.position).add(dir))}
  function look(dx,dy){const v=seat;v.ly=v.ly-dx;v.lp=clamp(v.lp-dy,v===heli?-1.2:-.6,v===heli?.6:.55)}
  function pick(i){const v=seat;if(!v?.id)return;const n=WEAPONS[v.id].length;v.sel=(i+n)%n;v.cool=Math.max(v.cool,.18);sound("clang",v.x,v.z)}
  const hud=()=>{const v=seat,W=v.id?WEAPONS[v.id][v.sel]:null,kmh=Math.round(Math.hypot(v.vx||0,v.vz||0)*3.6*.62);return{gun:W?W.name:kmh+" mph",ammo:W?W.mag?v.ammo[v.sel]+" / "+W.mag:v===heli?kmh+" mph · "+Math.round((v.y-(v.floor||0))*3.3)+" ft":kmh+" mph":"",tip:v===heli?"WASD lean · Mouse heading · Space up · Shift down · Click fire · 1-4 weapons · F cockpit · V out":v===ifv?"WASD drive · Mouse aim · Click fire · 1-3 weapons · Shift faster · F inside · V out":"WASD drive · Space handbrake · V get out"}};
  function map(c,k){for(const v of list)if(v.ok&&on&&v!==seat&&!v.dead){c.fillStyle=v===heli?"#8fe07a":"#e8c46a";c.fillRect(v.x*k-3.5,v.z*k-3.5,7,7)}}
  return{inside,list,ifv,heli,jet,bombs,WEAPONS,prepare,begin,reset,nearest,enter,leave,hurt,fire,pick,look,step,camera,hud,map,strike,wreck,get seat(){return seat},get ready(){return ready},get on(){return on}};
}
