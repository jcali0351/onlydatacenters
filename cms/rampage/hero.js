// You, seen from outside. T switches between looking through your own eyes and over your shoulder.
// The gun in the picture is the real one, moved from the camera into the hero's hands, so its flash, shells and glow all still work.
export function createHero({THREE,scene,cam,hand,man,aim,rayChunks,touch,look}){
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),node=new THREE.Group(),fwd=V(),side=V(),up=V(),head=V(),t=V(),u=V(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));node.visible=false;scene.add(node);
  let on=false,body=null,mix=null,wa=null,ra=null,gait=0,mv=0,run=0,turn=0,far=3,bones={},held=false,rest=0,tablet;const extra=[],q0=new THREE.Quaternion(),q1=new THREE.Quaternion();try{on=localStorage.getItem("td-view")==="third"}catch{}
  function dress(gltf,clone){if(body){node.remove(body);extra.length=0;mix.stopAllAction()}body=clone(gltf.scene);node.add(body);bones={};body.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.material.envMapIntensity=.6;if(o.material.map)o.material.map.anisotropy=8}if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,"")]=o});mix=new THREE.AnimationMixer(body);[wa,ra]=gltf.animations.map(a=>{const c=mix.clipAction(a);c.play();return c})}
  const active=()=>on&&!!body;
  function toggle(){on=!on;try{localStorage.setItem("td-view",on?"third":"first")}catch{}return on}
  // The camera sits behind the right shoulder and pulls in when a wall is in the way. Aiming brings it closer.
  function camera(dt,shown){node.visible=shown&&active();if(!node.visible)return false;
    cam.rotation.set(man.pitch,man.yaw,0,"YXZ");fwd.set(0,0,-1).applyQuaternion(cam.quaternion);side.set(1,0,0).applyQuaternion(cam.quaternion);head.set(man.x,man.y+1.62,man.z);
    const a=man.aim||0,D=3.1-1.25*a,S=.62-.1*a;t.copy(head).addScaledVector(side,S);u.copy(side);let r=rayChunks(head,u,S+.2);const off=r.i>=0?Math.max(0,r.t-.2):S;t.copy(head).addScaledVector(side,off);r=rayChunks(t,u.copy(fwd).negate(),D+.3);const want=r.i>=0?Math.max(.5,r.t-.28):D;far=want<far?want:far+(want-far)*Math.min(1,dt*5);
    cam.position.copy(t).addScaledVector(fwd,-far);cam.position.y=Math.max(.25,cam.position.y+.1*(1-a));cam.updateMatrixWorld();return true}
  function pose(dt,gun){if(!node.visible)return;const sp=Math.hypot(man.mx||0,man.mz||0),s=Math.sin(man.yaw),c=Math.cos(man.yaw),ahead=-(s*(man.mx||0)+c*(man.mz||0)),right=c*(man.mx||0)-s*(man.mz||0),moving=sp>.4;
    // hips follow the feet, the chest follows the eyes
    const back=ahead<-.3,want=moving?clamp(Math.atan2(back?-right:right,Math.abs(ahead)+.01),-1,1):0;turn+=(want-turn)*Math.min(1,dt*9);node.position.set(man.x,man.y,man.z);node.rotation.set(0,man.yaw+Math.PI-turn,0);
    for(const[b,q]of extra)b.quaternion.copy(q);extra.length=0;
    mv+=((moving?1:0)-mv)*Math.min(1,dt*9);const k=clamp(sp/3.4-.42,0,1);run+=(k-run)*Math.min(1,dt*7);gait=(gait+(back?-1:1)*sp*dt/(1.55*(1-run)+3.3*run)+10)%1;
    if(wa){wa.time=gait*wa.getClip().duration;ra.time=gait*ra.getClip().duration;wa.setEffectiveWeight(mv*(1-run));ra.setEffectiveWeight(mv*run);mix.update(0)}
    body.position.y=man.air?.06:0;node.updateMatrixWorld(true);
    // GAME-MATERIALS-001: standing still he breathes and shifts his weight above the hips, so the feet stay planted.
    rest+=dt;const still=1-mv,breath=Math.sin(rest*1.7)*.016*still,sway=Math.sin(rest*.61)*.012*still;
    const spine=bones.Spine1||bones.Spine||bones.Spine2;if(spine){extra.push([spine,spine.quaternion.clone()]);spine.rotation.y+=turn*.8;spine.rotation.x+=-man.pitch*.3+breath;spine.rotation.z+=sway;spine.updateMatrixWorld(true)}
    // both hands on the gun
    const L=(v,out)=>node.worldToLocal(out.copy(v)),kick=man.kick||0,rel=man.rel>0?1:0,heavy=(gun?.len||.8)>1.1;t.set(man.x,man.y+(heavy?1.2:1.36)-rel*.12,man.z).addScaledVector(side,.17).addScaledVector(fwd,.36-kick*.06);hand.position.copy(t);hand.quaternion.copy(cam.quaternion);if(rel)hand.rotateX(-.35);hand.updateMatrixWorld(true);
    if(gun){const grip=t.clone(),fore=t.clone().addScaledVector(fwd,Math.min(.42,(gun.len||.8)*.4)).addScaledVector(side,-.03),R1=grip.clone().addScaledVector(side,.07).addScaledVector(fwd,-.19);R1.y-=.34;const L1=fore.clone().addScaledVector(side,-.09).addScaledVector(fwd,-.2);L1.y-=.32;
      aim(bones.RightArm,node,L(R1,V()));aim(bones.RightForeArm,node,L(grip,V()));aim(bones.LeftArm,node,L(L1,V()));aim(bones.LeftForeArm,node,L(fore,V()))}
    // GAME-MATERIALS-001: without a gun the skeleton used to fall back to its arms-out rest pose. The engineer now carries the tablet in
    // both hands at the waist. With nothing in hand the arms hang at his sides while he stands, and the walk takes them over as he moves.
    else{tablet??=hand.children.find(o=>o.children.some(c=>c.geometry?.type==="PlaneGeometry"))||null;const tool=hand.visible&&tablet?.visible?tablet:null,ARMS=[[1,bones.RightArm,bones.RightForeArm],[-1,bones.LeftArm,bones.LeftForeArm]];u.set(-Math.sin(man.yaw),0,-Math.cos(man.yaw));
      if(tool){hand.position.set(man.x,man.y+1.1+Math.sin(rest*1.7)*.004*still,man.z).addScaledVector(u,.3).addScaledVector(side,.015);hand.rotation.set(-.55,man.yaw,0,"YXZ");hand.updateMatrixWorld(true);
        for(const[s,a,f]of ARMS){if(!a||!f)continue;const g=tool.localToWorld(V(s*.19,-.03,-.012)),e=g.clone().addScaledVector(side,s*.12).addScaledVector(u,-.25);e.y-=.19;aim(a,node,L(e,V()));aim(f,node,L(g,V()))}}
      else if(still>.01)for(const[s,a,f]of ARMS){if(!a||!f)continue;
        q0.copy(a.quaternion);a.getWorldPosition(t).addScaledVector(side,s*.07).addScaledVector(u,.03);t.y-=.3;aim(a,node,L(t,V()));a.quaternion.slerpQuaternions(q0,q1.copy(a.quaternion),still);a.updateMatrixWorld(true);
        q0.copy(f.quaternion);f.getWorldPosition(t).addScaledVector(side,s*.015).addScaledVector(u,.09);t.y-=.26;aim(f,node,L(t,V()));f.quaternion.slerpQuaternions(q0,q1.copy(f.quaternion),still);f.updateMatrixWorld(true)}}
    if(bones.Head){extra.push([bones.Head,bones.Head.quaternion.clone()]);bones.Head.rotation.x+=-man.pitch*.35;bones.Head.updateMatrixWorld(true)}}
  // Hand the gun over, or take it back.
  function grip(outside){if(outside===held)return;held=outside;if(outside){scene.add(hand)}else{cam.add(hand);hand.quaternion.identity()}}
  return{dress,toggle,camera,pose,grip,active,node,get on(){return on},set on(v){on=v},get bones(){return bones}};
}
