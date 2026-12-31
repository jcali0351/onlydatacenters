// Robot visuals shared by the game and the Robot Bay preview. Looks only: callers decide where a robot
// is and which way it faces, and this draws it there, walking. Nothing here reads or changes game state.
// Files: bot-spider.glb and bot-rack.glb are the full versions (parts named "body", "torso"...).
// bot-spider-mid, bot-spider-mini and bot-rack-mid are light versions with the full model's color and
// surface detail baked on (parts named "body_mid"..., so pass detail "_mid").
export function robotRig(THREE,{still=false}={}){
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp,UP=V(0,1,0);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // red optics and wiring glow; everything else keeps its own paint
  function glow(m,color=[1,.07,.03],gain=1.5,test="c.r-max(c.g,c.b)*1.9",lo=.10,hi=.42){
    m=m.clone();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 c=diffuseColor.rgb;totalEmissiveRadiance+=vec3(${color.map(x=>x.toFixed(2)).join()})*smoothstep(${lo.toFixed(2)},${hi.toFixed(2)},${test})*${gain.toFixed(1)};}`)};
    m.customProgramCacheKey=()=>"glow"+test+gain;return m;
  }

  // ---------------------------------------------------------------- four-legged spider
  // Model units: 1.5 tall, feet at y -.75. Joints of one leg in its own plane, X outward.
  const HIP=[.356,-.085],KNEE=[.722,.262],ANKLE=[1.085,-.53],SOLE=-.75,AZ=Math.atan2(.653,.757),L1=Math.hypot(KNEE[0]-HIP[0],KNEE[1]-HIP[1]),L2=Math.hypot(ANKLE[0]-KNEE[0],ANKLE[1]-KNEE[1]);
  const A1=Math.atan2(KNEE[1]-HIP[1],KNEE[0]-HIP[0]),A2=Math.atan2(ANKLE[1]-KNEE[1],ANKLE[0]-KNEE[0]);
  const YAW=[AZ,Math.PI-AZ,-AZ,Math.PI+AZ].map(a=>a); // front left, front right, back left, back right (angle from +X toward +Z)
  const NAMES=["body","turret","femur","shin","foot"];
  function spiders(gltf,count,{detail="",shadow=true,capacity=count}={}){
    const group=new THREE.Group(),mesh={},mats=new Map();
    for(const n of NAMES){
      const src=gltf.scene.getObjectByName(n+detail);if(!mats.has(src.material))mats.set(src.material,glow(src.material));
      const g=src.geometry.clone();src.updateMatrix();g.applyMatrix4(src.matrix);if(n==="turret")g.translate(0,0,0);
      const i=new THREE.InstancedMesh(g,mats.get(src.material),capacity*(n==="body"||n==="turret"?1:4));i.castShadow=shadow;i.receiveShadow=true;i.frustumCulled=false;i.count=0;mesh[n]=i;group.add(i);
    }
    const all=Array.from({length:capacity},(_,i)=>({on:false,x:0,y:0,z:0,ry:0,size:1,lift:.30,vx:0,vz:0,spin:0,aim:0,t:i*.37,duty:0,legs:YAW.map((a,k)=>({at:V(),from:V(),to:V(),p:1,pair:k===0||k===3?0:1})),fold:0,ready:false}));
    const M=new THREE.Matrix4(),B=new THREE.Matrix4(),T=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=V(),P=V(),inv=new THREE.Matrix4(),f=V(),home=V();
    const events=[]; // feet that landed this step: {x,z,size}, for dust or sound
    function restFoot(s,k,out){const a=YAW[k]-s.ry,r=ANKLE[0]*s.size*(1+.04*Math.sin(s.t+k));return out.set(s.x+Math.cos(a)*r,s.y,s.z+Math.sin(a)*r)}
    // place(i,{x,z,ry,...}) moves one; step(dt) walks and draws all.
    function place(i,o){const s=all[i];if(!s.on&&o.on!==false)s.ready=false;Object.assign(s,{on:true},o);return s}
    function step(dt){
      events.length=0;let n=0,l=0;
      for(const s of all){
        if(!s.on)continue;s.t+=dt;
        if(!s.ready){s.px=s.x;s.pz=s.z;s.pr=s.ry;s.vx=s.vz=s.spin=0;s.legs.forEach((g,k)=>{restFoot(s,k,g.at);g.p=1});s.ready=true}
        if(dt>0){const e=1-Math.exp(-dt*9);s.vx+=((s.x-s.px)/dt-s.vx)*e;s.vz+=((s.z-s.pz)/dt-s.vz)*e;s.spin+=(wrap(s.ry-s.pr)/dt-s.spin)*e;s.px=s.x;s.pz=s.z;s.pr=s.ry}
        const speed=Math.hypot(s.vx,s.vz),stride=.30*s.size,swing=clamp(stride*1.55/(speed+Math.abs(s.spin)*s.size*.9+.25*s.size),.07,.34);
        // Gait: diagonal pairs take turns. A foot lifts once its pair has the turn and the body has left it behind.
        const air=[0,0];for(const g of s.legs)if(g.p<1)air[g.pair]++;
        s.legs.forEach((g,k)=>{
          restFoot(s,k,home);home.x+=s.vx*swing*.95;home.z+=s.vz*swing*.95;
          const off=Math.hypot(home.x-g.at.x,home.z-g.at.z);
          if(g.p>=1&&!air[1-g.pair]&&off>stride*(air[g.pair]?.35:.62)||off>stride*4.5){if(off>stride*7){g.at.copy(home);g.p=1}else{g.from.copy(g.at);g.p=0;air[g.pair]++}}
          if(g.p<1){g.p=Math.min(1,g.p+dt/swing);const u=g.p*g.p*(3-2*g.p);g.at.lerpVectors(g.from,home,u);g.at.y=s.y+Math.sin(Math.PI*Math.min(1,g.p))*.24*s.size*(1+.5*Math.min(1,speed/(4*s.size)));if(g.p>=1){g.at.y=s.y;events.push({x:g.at.x,z:g.at.z,size:s.size})}}
        });
        // Body rides on its feet: height and tilt follow them, with a slow breathing sway.
        const F=s.legs.map(g=>g.at),fr=(F[0].y+F[1].y)/2,bk=(F[2].y+F[3].y)/2,lf=(F[0].y+F[2].y)/2,rt=(F[1].y+F[3].y)/2;
        const ride=(-SOLE-.05*(speed>.2*s.size?1:0))*s.size*(1-s.fold*.62)+(fr+bk-2*s.y)*.10+(still?0:Math.sin(s.t*1.7)*.012*s.size);
        E.set((bk-fr)*.10/s.size+clamp(-speed*.012,-.08,0)*-1+(s.tilt||0),s.ry,(lf-rt)*.10/s.size+(s.roll||0),"YXZ");Q.setFromEuler(E);S.setScalar(s.size);P.set(s.x,s.y+ride,s.z);B.compose(P,Q,S);
        mesh.body.setMatrixAt(n,B);
        T.makeRotationY(s.aim+(still?0:Math.sin(s.t*.8)*.10));T.setPosition(0,.478,-.17);mesh.turret.setMatrixAt(n,M.multiplyMatrices(B,T));n++;
        inv.copy(B).invert();
        s.legs.forEach((g,k)=>{
          // two-joint reach from hip to ankle, in body space
          f.copy(g.at);f.y+=(ANKLE[1]-SOLE)*s.size;f.applyMatrix4(inv);const a=YAW[k];
          const hx=Math.cos(a)*HIP[0],hz=Math.sin(a)*HIP[0],dx=f.x-hx,dz=f.z-hz,yaw=Math.atan2(dz,dx),out=Math.hypot(dx,dz),dy=f.y-HIP[1];
          const d=clamp(Math.hypot(out,dy),Math.abs(L1-L2)+.02,L1+L2-.004),base=Math.atan2(dy,out),bend=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),t1=base+bend,kx=Math.cos(t1)*L1,ky=Math.sin(t1)*L1,t2=Math.atan2(Math.sin(base)*d-ky,Math.cos(base)*d-kx);
          M.makeRotationY(-yaw);M.setPosition(hx,HIP[1],hz);M.premultiply(B);                   // leg plane at the hip
          T.makeRotationZ(t1-A1);mesh.femur.setMatrixAt(l,inv2.multiplyMatrices(M,T));
          T.makeRotationZ(t2-A2);T.setPosition(kx,ky,0);mesh.shin.setMatrixAt(l,inv2.multiplyMatrices(M,T));
          T.makeRotationZ(-base*0+(g.p<1?Math.sin(Math.PI*g.p)*-.5:0));T.setPosition(kx+Math.cos(t2)*L2,ky+Math.sin(t2)*L2,0);mesh.foot.setMatrixAt(l,inv2.multiplyMatrices(M,T));l++;
        });
      }
      for(const k of NAMES){const m=mesh[k];m.count=k==="body"||k==="turret"?n:l;m.visible=n>0;m.instanceMatrix.needsUpdate=true}
      return events;
    }
    const inv2=new THREE.Matrix4();
    return{group,all,place,step,events,mesh,remove(i){all[i].on=false}};
  }

  // ---------------------------------------------------------------- server-rack robot
  // Ten limbs with the same names and parents as the game's own robots, so it can stand in for one.
  const PIVOT={torso:[0,-.02,-.1],head:[0,.66,-.09],armL:[.235,.52,-.12],armR:[-.235,.52,-.12],legL:[.2,-.03,-.09],legR:[-.2,-.03,-.09],shinL:[.2,-.4,-.06],shinR:[-.2,-.4,-.06]},UPPER=.165,HANG=1.12;
  PIVOT.foreL=[.235+UPPER*Math.cos(HANG),.52-UPPER*Math.sin(HANG),-.12];PIVOT.foreR=[-PIVOT.foreL[0],PIVOT.foreL[1],-.12];
  const PARENT={head:"torso",armL:"torso",armR:"torso",legL:"torso",legR:"torso",foreL:"armL",foreR:"armR",shinL:"legL",shinR:"legR"};
  const K=1.2;
  // Geometry and joint positions in metres, for "" (full) or "_mid".
  function rackParts(gltf,detail=""){
    const out={};let mat=null;
    for(const n in PIVOT){
      const src=gltf.scene.getObjectByName(n+detail);mat??=glow(src.material,[.12,1,.32],1.6,"c.g-max(c.r,c.b)*1.15",.05,.28);src.updateMatrix();const g=src.geometry.clone().applyMatrix4(src.matrix).scale(K,K,K),q=PARENT[n],a=PIVOT[n],b=q?PIVOT[q]:[0,-.951,-.09];
      out[n]={geometry:g,material:mat,at:V((a[0]-b[0])*K,(a[1]-b[1])*K,(a[2]-b[2])*K),parent:q};
    }
    return out;
  }
  function rack(gltf,{shadow=true}={}){
    const root=new THREE.Group(),p={},parts=rackParts(gltf);
    for(const n in parts){const m=p[n]=new THREE.Mesh(parts[n].geometry,parts[n].material);m.name=n;m.castShadow=shadow;m.receiveShadow=true;m.position.copy(parts[n].at)}
    for(const n in parts)(parts[n].parent?p[parts[n].parent]:root).add(p[n]);
    return{root,p};
  }
  return{spiders,rack,rackParts,glow};
}
