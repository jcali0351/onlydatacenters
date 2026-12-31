// Ragdolls for the armed raiders and the robots of Total Demolition. Townspeople never come here: they always get up.
// A body is 13 points joined by sticks. The points fall, bounce and slide; the model's own bones or parts then follow them.
const SEGS={uArmL:["shL","elL"],fArmL:["elL","haL"],uArmR:["shR","elR"],fArmR:["elR","haR"],thighL:["hiL","knL"],shinL:["knL","foL"],thighR:["hiR","knR"],shinR:["knR","foR"],head:["neck","head"]};
export const LIMB={armL:["uArmL","fArmL"],armR:["uArmR","fArmR"],legL:["thighL","shinL"],legR:["thighR","shinR"],head:["head"]};
const OWNER={};for(const l in LIMB)for(const s of LIMB[l])OWNER[s]=l;
const JOINT={armL:"shL",armR:"shR",legL:"hiL",legR:"hiR",head:"neck"};
const BONES={Hips:"torso",Spine:"torso",Spine1:"torso",Spine2:"torso",LeftShoulder:"torso",RightShoulder:"torso",Neck:"torso",Head:"head",HeadTop_End:"head",headfront:"head",
  LeftArm:"uArmL",LeftForeArm:"fArmL",LeftHand:"fArmL",LeftHandMiddle4:"fArmL",RightArm:"uArmR",RightForeArm:"fArmR",RightHand:"fArmR",RightHandMiddle4:"fArmR",
  LeftUpLeg:"thighL",LeftLeg:"shinL",LeftFoot:"shinL",LeftToeBase:"shinL",LeftToe_End:"shinL",RightUpLeg:"thighR",RightLeg:"shinR",RightFoot:"shinR",RightToeBase:"shinR",RightToe_End:"shinR"};
const PARTS={torso:"torso",head:"head",armL:"uArmL",foreL:"fArmL",armR:"uArmR",foreR:"fArmR",legL:"thighL",shinL:"shinL",legR:"thighR",shinR:"shinR"};
const G=-16,H=1/60;

export function createRagdolls({THREE,scene,near,fx,touch}){
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4(),R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
  const a3=V(),b3=V(),c3=V(),d3=V(),m1=M(),m2=M(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),one=V(1,1,1);
  const all=new Set();
  // Raw meat for a stump: a lumpy ball with a pale centre
  const flesh=new THREE.IcosahedronGeometry(1,2),col=[];{const p=flesh.attributes.position;for(let i=0;i<p.count;i++){a3.fromBufferAttribute(p,i);const n=.8+.22*Math.sin(a3.x*9+a3.y*7)*Math.cos(a3.z*8),bone=a3.y>.86;p.setXYZ(i,a3.x*n,a3.y*n*.62,a3.z*n);col.push(...(bone?[.62,.5,.4]:[.24+.1*n*Math.abs(Math.sin(i*7)),.006,.01]))}flesh.setAttribute("color",new THREE.Float32BufferAttribute(col,3));flesh.computeVertexNormals()}
  const wet=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.05});

  // ------------------------------------------------------------ building a body from whatever pose it died in
  function pose(f){
    f.node.updateWorldMatrix(true,true);const P={},at=(o,v=V())=>v.setFromMatrixPosition(o.matrixWorld),low=(o,skip)=>{ // far end of a rigid part, in its own space
      let y0=0;const inv=M().copy(o.matrixWorld).invert();(function walk(n){if(n!==o&&skip.includes(n))return;const g=n.geometry;if(g?.attributes?.position?.count&&n.visible){g.boundingBox||g.computeBoundingBox();const b=g.boundingBox.clone().applyMatrix4(m1.multiplyMatrices(inv,n.matrixWorld));if(b.min.y<y0)y0=b.min.y}n.children.forEach(walk)})(o);return V(0,y0,0).applyMatrix4(o.matrixWorld)};
    if(f.bones){const b=f.bones;for(const[k,n]of[["hiL","LeftUpLeg"],["hiR","RightUpLeg"],["shL","LeftArm"],["shR","RightArm"],["elL","LeftForeArm"],["elR","RightForeArm"],["haL","LeftHand"],["haR","RightHand"],["knL","LeftLeg"],["knR","RightLeg"],["foL","LeftFoot"],["foR","RightFoot"],["head","HeadTop_End"]])P[k]=at(b[n]||b.Head);
      return{P,parts:Object.entries(b).filter(([n])=>BONES[n]).map(([n,o])=>[o,BONES[n]])}}
    const p=f.p,parts=Object.values(p);for(const s of["L","R"]){P["hi"+s]=at(p["leg"+s]);P["kn"+s]=at(p["shin"+s]);P["fo"+s]=low(p["shin"+s],parts);P["sh"+s]=at(p["arm"+s]);P["el"+s]=at(p["fore"+s]);P["ha"+s]=low(p["fore"+s],parts)}
    {const o=p.head,inv=M().copy(o.matrixWorld).invert();let y=0;o.traverse(n=>{const g=n.geometry;if(g?.attributes?.position?.count){g.boundingBox||g.computeBoundingBox();y=Math.max(y,g.boundingBox.clone().applyMatrix4(m1.multiplyMatrices(inv,n.matrixWorld)).max.y)}});P.head=V(0,y||.3,0).applyMatrix4(o.matrixWorld)}
    return{P,parts:Object.entries(p).filter(([n])=>PARTS[n]).map(([n,o])=>[o,PARTS[n]])};
  }
  function start(f,k){ // k: {x,y,z,dx,dz,push,up,blast}
    if(f.rag)stop(f);const{P:at,parts}=pose(f),size=at.head.distanceTo(b3.copy(at.hiL).add(at.hiR).multiplyScalar(.5))/.85,P={},r={f,P,S:[],seg:{},parts:[],size,t:0,still:0,acc:0,sink:0,stumps:[],scale:Math.max(.6,Math.min(3,size)),tone:.16};
    const push=k.push||3,lift=k.up??push*.16,hit=V(k.x,k.y,k.z);
    for(const n in at){const v=at[n],w=k.blast?1:Math.exp(-v.distanceToSquared(hit)/(.13*r.scale*r.scale)),s=k.blast?push*R(.75,1.3):push*(.32+1.5*w);
      const vx=k.dx*s+(k.blast?R(-1.6,1.6):R(-.25,.25))+(k.vx||0),vy=(k.blast?lift*R(.7,1.35):lift*(.3+w)),vz=k.dz*s+(k.blast?R(-1.6,1.6):R(-.25,.25))+(k.vz||0);
      P[n]={x:v.x,y:v.y,z:v.z,px:v.x-vx*H,py:v.y-vy*H,pz:v.z-vz*H,r:(n==="head"?.09:n[0]==="h"&&n[1]==="i"||n[0]==="s"?.13:.075)*r.scale}}
    const len=(a,b)=>Math.hypot(P[a].x-P[b].x,P[a].y-P[b].y,P[a].z-P[b].z),stick=(a,b,k=1)=>r.S.push([P[a],P[b],len(a,b),k,0]),gap=(a,b,d,most=1e9)=>r.S.push([P[a],P[b],d,.6,1,most]);
    for(const[a,b]of[["hiL","hiR"],["shL","shR"],["hiL","shL"],["hiR","shR"],["hiL","shR"],["hiR","shL"],["head","shL"],["head","shR"]])stick(a,b);
    for(const s of["L","R"]){stick("sh"+s,"el"+s);stick("el"+s,"ha"+s);stick("hi"+s,"kn"+s);stick("kn"+s,"fo"+s);
      const arm=len("sh"+s,"el"+s)+len("el"+s,"ha"+s),leg=len("hi"+s,"kn"+s)+len("kn"+s,"fo"+s),torso=len("hi"+s,"sh"+s);
      gap("sh"+s,"ha"+s,arm*.38,arm*.985);gap("hi"+s,"fo"+s,leg*.42,leg*.99);gap("sh"+s,"kn"+s,torso*.62);gap("ha"+s,"hi"+s,.16*r.scale);gap("el"+s,"hi"+(s==="L"?"R":"L"),torso*.55)}
    gap("knL","knR",.17*r.scale);gap("foL","foR",.15*r.scale);const neckHip=(len("head","hiL")+len("head","hiR"))/2;gap("head","hiL",neckHip*.84,neckHip*1.03);gap("head","hiR",neckHip*.84,neckHip*1.03);
    r.neck=()=>{const a=P.shL,b=P.shR;return c3.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)};
    r.torsoQ=torso(r,new THREE.Quaternion());const T0=M().compose(mid(r),r.torsoQ,one).invert();
    r.seg.torso={q:r.torsoQ.clone(),inv:T0};
    for(const s in SEGS){const[a,b]=SEGS[s],A=a==="neck"?r.neck().clone():V(P[a].x,P[a].y,P[a].z);r.seg[s]={a,b,q:new THREE.Quaternion(),dir:V(P[b].x,P[b].y,P[b].z).sub(A).normalize(),inv:M().makeTranslation(-A.x,-A.y,-A.z)}}
    r.keep=parts.map(([o])=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);
    r.parts=parts.map(([o,s])=>({o,s,rel:M().multiplyMatrices(r.seg[s].inv,o.matrixWorld)}));f.rag=r;all.add(f);return r;
  }
  function mid(r){const p=r.P;return a3.set((p.hiL.x+p.hiR.x+p.shL.x+p.shR.x)/4,(p.hiL.y+p.hiR.y+p.shL.y+p.shR.y)/4,(p.hiL.z+p.hiR.z+p.shL.z+p.shR.z)/4)}
  function torso(r,q){const p=r.P;b3.set(p.shL.x-p.shR.x+p.hiL.x-p.hiR.x,p.shL.y-p.shR.y+p.hiL.y-p.hiR.y,p.shL.z-p.shR.z+p.hiL.z-p.hiR.z).normalize();c3.set(p.shL.x+p.shR.x-p.hiL.x-p.hiR.x,p.shL.y+p.shR.y-p.hiL.y-p.hiR.y,p.shL.z+p.shR.z-p.hiL.z-p.hiR.z).normalize();d3.crossVectors(b3,c3).normalize();c3.crossVectors(d3,b3).normalize();return q.setFromRotationMatrix(m1.makeBasis(b3,c3,d3))}

  // ------------------------------------------------------------ physics
  function solve(r){
    const P=r.P;let fast=0;for(const n in P){const p=P[n],vx=(p.x-p.px)*.992,vy=(p.y-p.py)*.995,vz=(p.z-p.pz)*.992;p.px=p.x;p.py=p.y;p.pz=p.z;p.x+=vx;p.y+=vy+G*H*H;p.z+=vz;fast=Math.max(fast,vx*vx+vy*vy+vz*vz)}
    for(let k=0;k<9;k++){
      for(const s of r.S){const[a,b,d,hard,lim,most]=s;let x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=Math.hypot(x,y,z)||1e-6,want=d;if(lim){if(l<d)want=d;else if(l>most)want=most;else continue}const c=(l-want)/l*.5*hard;x*=c;y*=c;z*=c;a.x+=x;a.y+=y;a.z+=z;b.x-=x;b.y-=y;b.z-=z}
      for(const n in P){const p=P[n];if(p.y<p.r){p.y=p.r;if(!k){p.px+=(p.x-p.px)*.42;p.pz+=(p.z-p.pz)*.42;if(p.py>p.y+.05)r.thud=Math.max(r.thud||0,p.py-p.y)}}}
    }
    // Knees and elbows only bend the right way
    torso(r,q1);d3.set(0,0,1).applyQuaternion(q1);
    for(const s of["L","R"])for(const[a,b,c,way]of[["hi"+s,"kn"+s,"fo"+s,1],["sh"+s,"el"+s,"ha"+s,-1]]){const A=P[a],B=P[b],C=P[c],x=B.x-(A.x+C.x)/2,y=B.y-(A.y+C.y)/2,z=B.z-(A.z+C.z)/2,o=(x*d3.x+y*d3.y+z*d3.z)*way*r.front;if(o<0){const k=-o*way*r.front*.35;B.x+=d3.x*k;B.y+=d3.y*k;B.z+=d3.z*k}}
    // Walls, rubble-free floors and steps
    if(fast>4e-7||r.t<.5)for(const n in P){const p=P[n];near(p.x,p.z,p.r,c=>{const ox=c.hx+p.r-Math.abs(p.x-c.x),oy=c.hy+p.r-Math.abs(p.y-c.y),oz=c.hz+p.r-Math.abs(p.z-c.z);if(ox<=0||oy<=0||oz<=0)return;if(oy<=ox&&oy<=oz){p.y+=Math.sign(p.y-c.y||1)*oy;p.px+=(p.x-p.px)*.4;p.pz+=(p.z-p.pz)*.4}else if(ox<oz){p.x+=Math.sign(p.x-c.x||1)*ox;p.px=p.x}else{p.z+=Math.sign(p.z-c.z||1)*oz;p.pz=p.z}})}
    return fast;
  }
  function apply(r){
    const f=r.f,P=r.P,W=new Map();q2.copy(r.torsoQ).invert();torso(r,r.torsoQ);q2.premultiply(r.torsoQ); // how far the chest turned since last time
    const F={torso:M().compose(mid(r),r.torsoQ,one)};
    for(const s in SEGS){const g=r.seg[s],A=g.a==="neck"?r.neck():c3.set(P[g.a].x,P[g.a].y,P[g.a].z),B=P[g.b];g.dir.applyQuaternion(q2);g.q.premultiply(q2);b3.set(B.x-A.x,B.y-A.y,B.z-A.z).normalize();g.q.premultiply(q1.setFromUnitVectors(g.dir,b3)).normalize();g.dir.copy(b3);F[s]=M().compose(A,g.q,one)}
    for(const p of r.parts){let w=M().multiplyMatrices(F[p.s],p.rel);const gone=f.lost?.[OWNER[p.s]];if(gone&&f.bones){const j=joint(r,OWNER[p.s],b3);w=M().makeScale(1e-4,1e-4,1e-4).setPosition(j)}if(r.sink)w.elements[13]-=r.sink;W.set(p.o,w)}
    f.node.position.set(0,0,0);f.node.rotation.set(0,0,0);f.node.updateWorldMatrix(true,true);
    for(const p of r.parts){let q=p.o.parent;const up=W.get(q);if(!up){let chain=[];while(q&&!W.has(q)){chain.push(q);q=q.parent}m2.copy(q?W.get(q):m2.identity());for(const c of chain.reverse())m2.multiply(c.matrix)}m1.copy(up||m2).invert().multiply(W.get(p.o)).decompose(p.o.position,p.o.quaternion,p.o.scale);p.o.updateMatrix()}
    for(const s of r.stumps){joint(r,s.limb,b3);s.m.position.copy(b3);s.m.position.y-=r.sink;s.m.quaternion.copy(r.torsoQ).multiply(s.q)}
    f.x=(P.hiL.x+P.hiR.x)/2;f.z=(P.hiL.z+P.hiR.z)/2;f.y=0;
  }
  function joint(r,l,v){const n=JOINT[l];if(n==="neck")return v.copy(r.neck());const p=r.P[n];return v.set(p.x,p.y,p.z)}
  function step(f,dt){
    const r=f.rag;r.t+=dt;if(!r.front){const p=r.P,d=(a,b)=>V(p[b].x-p[a].x,p[b].y-p[a].y,p[b].z-p[a].z);d3.set(0,0,1).applyQuaternion(r.torsoQ);b3.set(Math.sin(f.ry),0,Math.cos(f.ry));r.front=d3.dot(b3)<0?-1:1}
    if(r.still<.6){r.acc=Math.min(r.acc+dt,.1);while(r.acc>=H){r.acc-=H;const v=solve(r);r.still=v<9e-6&&r.t>.8?r.still+H:0}
      if(r.thud>.05){const p=r.P.hiL;fx.thud(p.x,p.z,r.scale,!f.human)}r.thud=0;apply(r)}
    else if(r.sink)apply(r);
    // a fresh stump keeps pumping for a moment
    for(const s of r.stumps)if((s.t-=dt)>0&&Math.random()<dt*34){s.m.getWorldPosition(b3);c3.set(0,1,0).applyQuaternion(s.m.quaternion);fx.spurt(b3.x,b3.y,b3.z,c3.x*s.t,c3.y*s.t,c3.z*s.t)}
    if(r.t>9)r.sink+=dt*.32*r.scale;
  }
  // ------------------------------------------------------------ shooting, blasting and taking apart a body on the ground
  function hit(f,o,d,max){const r=f.rag;let best=max,name=null;const test=(x,y,z,q,n)=>{const a=x-o.x,b=y-o.y,c=z-o.z,t=a*d.x+b*d.y+c*d.z;if(t<0)return;const m=a*a+b*b+c*c-t*t;if(m>q*q)return;const u=Math.max(0,t-Math.sqrt(q*q-m));if(u<best){best=u;name=n}},P=r.P,k=r.scale;
    {const m=mid(r);test(m.x,m.y,m.z,.26*k,"torso")}for(const s in SEGS){const l=OWNER[s];if(f.lost?.[l])continue;const g=SEGS[s],A=g[0]==="neck"?r.neck():P[g[0]],B=P[g[1]];for(const t of[.3,.75])test(A.x+(B.x-A.x)*t,A.y+(B.y-A.y)*t,A.z+(B.z-A.z)*t,.12*k,l)}
    return name?{t:best,part:name}:null}
  function shove(f,x,y,z,vx,vy,vz,wide=.12){const r=f.rag;r.still=0;for(const n in r.P){const p=r.P[n],w=Math.exp(-((p.x-x)**2+(p.y-y)**2+(p.z-z)**2)/(wide*r.scale));p.px-=vx*w*H;p.py-=vy*w*H;p.pz-=vz*w*H}}
  function blast(x,y,z,rad,pow){for(const f of all){const r=f.rag,m=mid(r),d=Math.hypot(m.x-x,m.y-y,m.z-z);if(d>rad*1.25)continue;r.still=0;const k=pow*(1-d/(rad*1.3));for(const n in r.P){const p=r.P[n],a=p.x-x,b=p.y-y+.5,c=p.z-z,l=Math.hypot(a,b,c)||1,q=k*R(.7,1.3)*H;p.px-=a/l*q;p.py-=(b/l+.55)*q;p.pz-=c/l*q}}}
  // The piece that comes off a raider is cut from the model itself, in the pose it had at that instant.
  const cuts=new WeakMap();
  function piece(f,limb){
    let src=null;f.body.traverse(o=>{if(o.isSkinnedMesh&&!src)src=o});if(!src)return null;const g=src.geometry,B=src.skeleton.bones,kept=cuts.get(g)||{};cuts.set(g,kept);let list=kept[limb];
    if(!list){const own=B.map(b=>OWNER[BONES[b.name.replace(/^mixamorig[:_]?/,"")]]===limb),si=g.attributes.skinIndex,sw=g.attributes.skinWeight,mine=i=>{let n=0;for(const k of["getX","getY","getZ","getW"])if(own[si[k](i)])n+=sw[k](i);return n>.5};list=[];const I=g.index;for(let t=0;t<I.count;t+=3){const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2);if(mine(a)+mine(b)+mine(c)>=2)list.push(a,b,c)}kept[limb]=list}
    f.body.updateWorldMatrix(true,true);const at=V().setFromMatrixPosition(f.bones[{armL:"LeftArm",armR:"RightArm",legL:"LeftUpLeg",legR:"RightUpLeg",head:"Head"}[limb]].matrixWorld),pos=[],uv=[],done=new Map(),idx=[];
    for(const i of list){if(!done.has(i)){a3.fromBufferAttribute(g.attributes.position,i);src.applyBoneTransform(i,a3);a3.applyMatrix4(src.matrixWorld).sub(at);done.set(i,pos.length/3);pos.push(a3.x,a3.y,a3.z);uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))}idx.push(done.get(i))}
    const n=new THREE.BufferGeometry();n.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));n.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));n.setIndex(idx);n.computeVertexNormals();
    const m=new THREE.Mesh(n,src.material),c=new THREE.Group();c.add(m);m.castShadow=true;const cap=new THREE.Mesh(flesh,wet);n.computeBoundingSphere();const k=limb==="head"?.075:limb[0]==="l"?.095:.07;cap.scale.set(k,k,k);
    a3.copy(n.boundingSphere.center).normalize();cap.quaternion.setFromUnitVectors(b3.set(0,1,0),a3.negate());cap.position.copy(a3).multiplyScalar(-.03);c.add(cap);c.position.copy(at);c.userData={own:n,dir:a3.clone().negate()};return c;
  }
  function stump(f,limb){const r=f.rag;if(!r)return;const m=new THREE.Mesh(flesh,wet),k=limb==="head"?.085:limb[0]==="l"?.105:.08;m.scale.setScalar(k);const s=r.seg[LIMB[limb][0]];const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),limb==="head"?b3.set(0,1,0).applyQuaternion(r.torsoQ):s.dir);q.premultiply(q1.copy(r.torsoQ).invert());scene.add(m);r.stumps.push({m,limb,q,t:2.2})}
  function stop(f){const r=f.rag;if(!r)return;for(const s of r.stumps)scene.remove(s.m);for(const[o,p,q,s]of r.keep){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}all.delete(f);f.rag=null}
  return{start,step,hit,shove,blast,piece,stump,stop,clear(){for(const f of[...all])stop(f)},get count(){return all.size}};
}
