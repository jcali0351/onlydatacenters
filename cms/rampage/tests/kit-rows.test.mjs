// node kit-rows.test.mjs : rows of populated racks, checked without a browser or a graphics card.
// A rack is filled with the kit's real parts by the kit's own snap anchors. Its three drawn versions are then held against it
// with rays: the near version must show exactly what the real parts show from outside, the others must never let the eye through,
// and each must stay inside its triangle budget. Last, a room of 88 racks is walked to see what is drawn from where, by
// distance alone and then with a camera, when only the racks in its view compete for detail.
import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {fileURLToPath} from "node:url";
import * as THREE from "../../../vendor/three.module.min.js";
import {factory} from "../../cast/loader.js";
import {KIT,MM,partOf,anchors} from "../../cast/kit.js";
import {ROWS_VERSION,BUDGET,files,populate,versions,stages,createRows} from "../../cast/kit-rows.js";
let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url)),{GLTFLoader}=factory(THREE),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const lib={};for(const[k,p]of Object.entries(KIT.parts)){const b=readFileSync(here("../../cast/"+p.file));lib[k]=(await new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej))).scene}
const ORV3={rack:lib["rack-orv3"],chassis:lib["chassis-4u-orv3"],gpu:lib["gpu-fhfl"]},EIA={rack:lib["rack-eia"],chassis:lib["chassis-4u-eia"],gpu:lib["gpu-fhfl"]};
const tris=o=>{let k=0;o.traverse(m=>{if(m.isMesh){let shows=true;for(let q=m;q;q=q.parent)if(!q.visible)shows=false;if(shows)k+=m.geometry.index.count/3}});return k};
const kinds=(o,kind)=>{const a=[];o.traverse(m=>{if(m.userData.kit_kind===kind)a.push(m)});return a},pieces=o=>{let k=0;o.traverse(m=>{if(m.isMesh)k++});return k};

// ---- a rack filled from the kit
assert(/^ROWS-\d+$/.test(ROWS_VERSION));assert.deepEqual(files("orv3"),{rack:"kit-rack-orv3.glb",chassis:"kit-chassis-4u-orv3.glb",gpu:"kit-gpu-fhfl.glb"});assert.equal(files("eia").rack,"kit-rack-eia.glb");
const full=populate(THREE,ORV3),chassis=kinds(full,"chassis"),cards=kinds(full,"gpu");
{assert.equal(chassis.length,11,"44 OU hold eleven 4 OU chassis");assert.equal(cards.length,88);assert.equal(tris(full),1132+11*2090+88*142);
  const a=anchors(full);chassis.forEach((c,i)=>{const want=a["ou"+String(1+i*4).padStart(2,"0")].getWorldPosition(V()),got=anchors(c).mount.getWorldPosition(V());assert(want.distanceTo(got)<1e-6,"chassis "+(i+1)+" sits on its unit");assert.equal(c.userData.rows_position,i+1)});
  for(const c of chassis)assert.equal(kinds(c,"gpu").length,8);
  assert.equal(partOf(ORV3.rack).children.filter(o=>o.userData.kit_kind).length,0,"the loaded files are left as they were");assert.equal(kinds(ORV3.rack,"chassis").length,0);
  const some=populate(THREE,ORV3,{chassis:10,leave:[7],open:[6],gpus:false});assert.equal(kinds(some,"chassis").length,9);assert.equal(kinds(some,"gpu").length,0);assert.equal(tris(some),1132+9*2090-12,"one cover is off");
  assert.deepEqual(kinds(some,"chassis").map(c=>c.userData.rows_position),[1,2,3,4,5,6,8,9,10]);
  const eia=populate(THREE,EIA);assert.equal(kinds(eia,"chassis").length,10,"42 U hold ten 4 U chassis");assert.equal(kinds(eia,"gpu").length,80);
  assert.throws(()=>populate(THREE,{rack:lib["rack-orv3"],chassis:lib["chassis-4u-eia"],gpu:lib["gpu-fhfl"]}),/EIA-310 gear does not mount in an ORv3 rack/);
  assert.equal(pieces(full),5+11*5+88*2,"a filled rack is 236 separate meshes");
  ok("a rack is filled through the kit's own anchors: 11 chassis and 88 cards in an ORv3 rack ("+tris(full)+" triangles in "+pieces(full)+" meshes), 10 and 80 in an EIA rack; places can be left empty or opened; the two standards still do not mix")}

// ---- the drawn versions: budgets, bounds, materials
const v=versions(THREE,full),T=v.triangles,box=new THREE.Box3().setFromObject(full);
{assert.equal(T.full,tris(full));assert.equal(v.gear.chassis,11);
  assert(T.near[0]<=10500&&T.near[1]<=15000,"near halves "+T.near);assert(T.mid[0]<=2200&&T.mid[1]<=4000,"mid halves "+T.mid);assert(T.far<=70,"far "+T.far);
  assert(T.mid[0]+T.mid[1]<=.3*(T.near[0]+T.near[1]),"mid is under a third of near");assert(T.near[0]+T.near[1]<.7*T.full,"near leaves out what cannot be seen");
  for(const g of[v.near.front,v.near.rear,v.mid.front,v.mid.rear,v.far]){const b=g.boundingBox;assert(b.min.x>=box.min.x-.002&&b.min.y>=box.min.y-.002&&b.min.z>=box.min.z-.002&&b.max.x<=box.max.x+.002&&b.max.y<=box.max.y+.002&&b.max.z<=box.max.z+.002,"a version stays inside the rack it stands for");
    assert.equal(g.attributes.position.count,g.userData.triangles*3);assert.equal(g.attributes.color.itemSize,3);const N=g.attributes.normal;for(let i=0;i<N.count;i+=97)assert(Math.abs(Math.hypot(N.getX(i),N.getY(i),N.getZ(i))-1)<1e-3);
    assert.equal(g.groups.reduce((a,q)=>a+q.count,0),g.attributes.position.count,"every triangle belongs to one of the two materials");assert(g.groups.length<=2&&g.groups.every(q=>q.materialIndex<2))}
  // the status lights are in the mid version too, every one of them: strongly coloured faces that look straight out of an end
  const lamps=(g,side)=>{const C=g.attributes.color.array,N=g.attributes.normal.array;let k=0;for(let t=0;t<C.length;t+=9){const c=[0,1,2].map(q=>(C[t+q]+C[t+3+q]+C[t+6+q])/3);if(Math.max(...c)-Math.min(...c)>.2&&(N[t+2]+N[t+5]+N[t+8])*side>2.7)k++}return k};
  const L={front:[lamps(v.near.front,1),lamps(v.mid.front,1)],rear:[lamps(v.near.rear,-1),lamps(v.mid.rear,-1)]};assert(L.front[0]>=200,"lights on the front: "+L.front[0]);assert.equal(L.front[1],L.front[0]);assert.equal(L.rear[1],L.rear[0]);
  assert.equal(v.materials.matte.name,"kit_matte");assert.equal(v.materials.metal.name,"kit_metal");assert(v.materials.matte.vertexColors&&v.materials.metal.vertexColors);
  assert(v.box.min.distanceTo(box.min)<.002&&v.box.max.distanceTo(box.max)<.002);
  assert.throws(()=>versions(THREE,populate(THREE,ORV3,{chassis:0})),/nothing to draw/);
  // the same work in stages, for a game that lets a frame through between them: same versions, to the last number
  {const work=stages(THREE,full),names=[];let s,t=performance.now(),longest=0;for(;;){s=work.next();const now=performance.now();longest=Math.max(longest,now-t);t=now;if(s.done)break;assert.equal(typeof s.value,"string");names.push(s.value)}
    const w=s.value;assert(names.length>=8,"the work comes in "+(names.length+1)+" slices");assert.deepEqual(w.triangles,T);assert.deepEqual(w.gear,v.gear);
    for(const[a,b]of[[w.near.front,v.near.front],[w.near.rear,v.near.rear],[w.mid.front,v.mid.front],[w.mid.rear,v.mid.rear],[w.far,v.far]])for(const k of["position","normal","color"]){const A=a.attributes[k].array,B=b.attributes[k].array;assert.equal(A.length,B.length);for(let q=0;q<A.length;q++)if(A[q]!==B[q])assert.fail(k+" differs at "+q)}
    if(process.env.ROWS_NUMBERS)console.log("stages",names.join(", "),"longest",longest.toFixed(1),"ms")}
  ok("three versions of one rack: near "+T.near.join(" + ")+" triangles (front half + rear half), mid "+T.mid.join(" + ")+", far "+T.far+", against "+T.full+" for the real parts; each stays inside the rack and uses the kit's two materials")}

// ---- held against the real parts with rays from outside
const ray=new THREE.Raycaster(),NX=29,NY=89,zs=v.gear.front-v.slab-MM,zt=v.gear.rear+v.slab+MM;
const solid=g=>{const m=new THREE.Mesh(g,[v.materials.matte,v.materials.metal]);m.updateMatrixWorld(true);return m};
// where a ray along the depth first lands, from the front (side 1) or from the rear (side -1), and the colour there; null if it goes through
const hit=(o,x,y,side)=>{ray.set(V(x,y,side*3),V(0,0,-side));const h=ray.intersectObject(o,true).filter(q=>{for(let k=q.object;k;k=k.parent)if(!k.visible)return false;return true})[0];if(!h)return null;
  const K=h.object.geometry.attributes.color,f=h.face;return{z:h.point.z,c:[0,1,2].map(k=>(K.getComponent(f.a,k)+K.getComponent(f.b,k)+K.getComponent(f.c,k))/3)}};
const apart=(a,b)=>Math.max(Math.abs(a.c[0]-b.c[0]),Math.abs(a.c[1]-b.c[1]),Math.abs(a.c[2]-b.c[2]));
// points spread evenly over the rack's face without lining up with anything on it (the R2 sequence), so averages are fair
const A1=1/1.32471795724474602596,A2=A1*A1,grid=f=>{for(let k=1;k<=NX*NY;k++)f(box.min.x+.004+(box.max.x-box.min.x-.008)*((.5+k*A1)%1),box.min.y+.004+(box.max.y-box.min.y-.008)*((.5+k*A2)%1))};
{const nf=solid(v.near.front),nr=solid(v.near.rear),mf=solid(v.mid.front),mr=solid(v.mid.rear),fa=solid(v.far);let rays=0,midOff=0,midBad=0;
  const tone={1:{near:[0,0,0],mid:[0,0,0],far:[0,0,0],k:0},[-1]:{near:[0,0,0],mid:[0,0,0],far:[0,0,0],k:0}},add=(a,h)=>{for(let k=0;k<3;k++)a[k]+=h.c[k]};
  grid((x,y)=>{for(const side of[1,-1]){const real=hit(full,x,y,side),sheet=side>0?zs:zt,inFront=z=>side>0?z>=sheet-1e-6:z<=sheet+1e-6;rays++;
      // near: what the real parts show this side of the sheet is shown exactly, place and colour; anything deeper, or nothing, is the sheet
      const shown=real!==null&&inFront(real.z),want=shown?real.z:sheet,got=hit(side>0?nf:nr,x,y,side);assert(got!==null,"near lets the eye through at "+x+","+y);assert(Math.abs(got.z-want)<2e-5,`near ${side>0?"front":"rear"} at ${x.toFixed(3)},${y.toFixed(3)}: ${got.z} is not ${want}`);
      if(shown)assert(apart(got,real)<1e-6,"near has the real colour");
      // mid: never see-through, never in front of what near shows nor behind the dark sheet (its coloured sheets stand a millimetre before it)
      const mid=hit(side>0?mf:mr,x,y,side);assert(mid!==null,"mid lets the eye through");assert(side>0?mid.z<=Math.max(want,sheet+MM)+2e-5&&mid.z>=sheet-2e-5:mid.z>=Math.min(want,sheet-MM)-2e-5&&mid.z<=sheet+2e-5,"mid stays between near and its sheet");
      const dm=apart(mid,got);midOff+=dm;if(dm>.25)midBad++;
      // far: never see-through, and this side of its sheet
      const far=hit(fa,x,y,side);assert(far!==null,"far lets the eye through");assert(side>0?far.z>=sheet-2e-5:far.z<=sheet+2e-5,"far stays this side of its sheet");
      const s=tone[side];s.k++;add(s.near,got);add(s.mid,mid);add(s.far,far)}});
  // seen from far enough to blur, each end of the rack has the same colour in all three versions
  const gap=(s,a,b)=>Math.max(...[0,1,2].map(k=>Math.abs(s[a][k]-s[b][k])/s.k)),G={midF:gap(tone[1],"near","mid"),midR:gap(tone[-1],"near","mid"),farF:gap(tone[1],"near","far"),farR:gap(tone[-1],"near","far")},f=x=>x.toFixed(3);
  if(process.env.ROWS_NUMBERS)console.log("rays",rays,"mid off",f(midOff/rays),"mid bad",(100*midBad/rays).toFixed(1)+"%","average colour apart",JSON.stringify(G),"near front average",tone[1].near.map(x=>f(x/tone[1].k)).join(" "),"rear",tone[-1].near.map(x=>f(x/tone[-1].k)).join(" "));
  assert(midOff/rays<.06,"mid colour is off by "+f(midOff/rays)+" on average, ray by ray");assert(midBad/rays<.06,"mid colour is far off on "+(100*midBad/rays).toFixed(1)+"% of rays");
  assert(G.midF<.02&&G.midR<.02,"mid's average colour: "+f(G.midF)+" front, "+f(G.midR)+" rear");assert(G.farF<.035&&G.farR<.035,"far's average colour: "+f(G.farF)+" front, "+f(G.farR)+" rear");
  ok(rays+" rays from the front and the rear: near shows exactly what the real parts show this side of its dark sheet, place and colour, on every one; mid and far are never see-through; mid is "+f(midOff/rays)+" off in colour ray by ray; averaged over an end of the rack, mid is within "+f(Math.max(G.midF,G.midR))+" and far within "+f(Math.max(G.farF,G.farR))+" of near")}

// ---- a room of racks: Data hall A's server room, two rows of eleven blocks of four, rears to the shared aisle
const ROOM={x:-30,z:-67.4,y:.05},spots=[];for(let b=0;b<11;b++)for(const[d,turn]of[[-1.8,0],[-4.5,Math.PI]])for(const s of[-.9,-.3,.3,.9])spots.push([ROOM.x-14.4+2.7*b+s,ROOM.y,ROOM.z+d,turn]);
const rows=createRows(THREE,v,{count:spots.length,tier:"high"});spots.forEach((p,i)=>rows.place(i,...p));
const eye=(x,d)=>V(ROOM.x+x,1.7,ROOM.z+d),HALF=v.near.front.userData.triangles,sum=i=>i.near+i.mid+i.far+i.special;
{assert.equal(spots.length,88);assert.equal(rows.group.children.length,6,"five instanced meshes for the whole room, and one that only casts its shadows");
  for(const m of rows.group.children){assert(m.isInstancedMesh);assert.equal(m.receiveShadow,true);const shade=m.name==="kit_rows_shade";assert.equal(m.castShadow,shade);if(shade){assert.equal(m.material.colorWrite,false);assert.equal(m.material.depthWrite,false);assert.equal(m.material.side,THREE.FrontSide,"closed boxes: one side is enough");assert.equal(m.renderOrder,1);
      const b=m.geometry.boundingBox||(m.geometry.computeBoundingBox(),m.geometry.boundingBox);assert(b.min.x>v.box.min.x&&b.max.x<v.box.max.x&&b.min.z>v.box.min.z&&b.max.z<v.gear.front-v.slab&&b.max.y<v.box.max.y&&b.min.y>v.box.min.y-1e-6,"the shadow boxes lie inside the rack, behind its front");assert.equal(m.geometry.attributes.position.count,48*3);
      // nothing of them stands behind the gear's rear faces, where it would shade them: only the thin side and top panels reach back
      const P=m.geometry.attributes.position;for(let k=0;k<P.count;k++)if(P.getZ(k)<v.gear.rear+v.slab)assert(Math.abs(P.getX(k))>v.box.max.x-.035||P.getY(k)>v.box.max.y-.045,"only panels behind the gear")}else assert.equal(m.material.length||1,m.name==="kit_rows_far"?1:2)}
  {const plain=createRows(THREE,v,{count:4,shadows:false});assert.equal(plain.group.children.length,5);plain.place(0,0,0,0);plain.update(V(0,1.7,3));assert.equal(plain.info().shadows,0);plain.dispose()}
  const DOOR=eye(0,3);assert.equal(rows.update(DOOR),true);let i=rows.info();assert.equal(i.racks,88);assert.equal(i.on,88);assert.equal(sum(i),88);assert.equal(i.shadows,88,"every standing rack casts its box");assert(i.near>0&&i.near<=BUDGET.high.near[1]);assert(i.mid<=BUDGET.high.mid[1]);
  // a few steps in from the door every rack near enough is in the front row, which faces the eye: front halves only
  assert.equal(i.instances.nearF,i.near);assert.equal(i.instances.nearR,0,"no rear half is drawn for a rack seen from the front");
  spots.forEach((p,k)=>{const d=Math.hypot(p[0]-DOOR.x,p[2]-DOOR.z),L=rows.level(k);if(d>BUDGET.high.mid[0]*1.13)assert.equal(L,2);if(L===0)assert(d<BUDGET.high.near[0])});
  const m=new THREE.Matrix4(),q=new THREE.Matrix4(),far=rows.group.children.find(o=>o.name==="kit_rows_far");assert.equal(far.count,i.far);far.getMatrixAt(0,m);
  assert(spots.some(p=>q.compose(V(p[0],p[1],p[2]),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),p[3]),V(1,1,1)).elements.every((e,k)=>Math.abs(e-m.elements[k])<1e-5)),"an instance stands where its rack was placed, turned as it was turned");
  assert.equal(rows.update(eye(.1,3)),false,"nothing is worked out again until the eye has moved a quarter of a metre");
  // in the aisle between the rows both rows show their rears, and nothing shows a front
  rows.update(eye(0,-3.15));i=rows.info();assert.equal(i.instances.nearF,0);assert.equal(i.instances.nearR,i.near);assert.equal(i.near,BUDGET.high.near[1],"as many as the tier allows, nearest first");assert.equal(sum(i),88);
  // every rack is drawn with exactly one half, wherever the eye stands: beside a row its side panels hide the rest
  for(const e of[eye(-16.2,-1.8),eye(-16.2,-1.6),eye(16.1,-4.5),eye(3,-.9),eye(-7,-5.5)]){rows.update(e);i=rows.info();assert.equal(i.instances.nearF+i.instances.nearR,i.near);assert.equal(i.instances.midF+i.instances.midR,i.mid);assert.equal(sum(i),88)}
  ok("a room of 88 racks is five instanced meshes: from the door the front row shows front halves only, in the aisle both rows show rears only, and every rack is drawn with one half wherever the eye stands")}

// ---- what a walk through the room costs, on each tier
{const walk=[];for(let x=-16;x<=16;x+=.5)for(const d of[4.5,3,1.5,0,-.6,-3.15,-5.45])walk.push(eye(x,d));for(let d=12;d<=60;d+=4)walk.push(eye(0,d));
  const worst={};let draws=0;for(const tier of["medium","high","ultra"]){rows.setTier(tier);let most=0,at=null,calls=0;for(const e of walk){rows.update(e);const i=rows.info();assert.equal(sum(i),88);assert(i.near<=BUDGET[tier].near[1]&&i.mid<=BUDGET[tier].mid[1]);if(i.triangles>most){most=i.triangles;at=e}calls=Math.max(calls,i.draws);assert(i.meshes<=6)}
    worst[tier]=most;draws=Math.max(draws,calls);assert(calls<=10,"draws "+calls);assert(most<=BUDGET[tier].near[1]*Math.max(...T.near)+BUDGET[tier].mid[1]*Math.max(...T.mid)+88*T.far,"never more than the tier's racks at their heavier half")}
  assert(worst.medium<=156000,"medium "+worst.medium);assert(worst.high<=305000,"high "+worst.high);assert(worst.ultra<=470000,"ultra "+worst.ultra);assert(worst.medium<worst.high&&worst.high<worst.ultra);
  assert(worst.ultra<88*T.full/6,"a room drawn in rows is under a sixth of the same room in real parts, at its most");assert(worst.high<88*T.full/10);
  rows.setTier("low");for(const e of walk){rows.update(e);const i=rows.info();assert.equal(i.near,0);assert(i.mid<=8)}
  rows.setTier("high");
  ok("the most a walk through the room draws: "+worst.medium+" triangles on Medium, "+worst.high+" on High, "+worst.ultra+" on Ultra, in at most "+draws+" draws (one of them the shadow boxes, which put nothing in the picture); the same room in real parts is "+88*T.full+" triangles in "+88*pieces(full)+" draws")}

// ---- with the camera: only the racks it can see compete for detail
{const cam=(e,yaw,fov=62)=>{const c=new THREE.PerspectiveCamera(fov,16/9,.05,1000);c.position.copy(e);c.rotation.set(0,yaw,0,"YXZ");c.updateMatrixWorld(true);return c},look=(e,yaw,fov)=>{rows.update(e,cam(e,yaw,fov));return rows.info()};
  const IN=0,ALONG=-Math.PI/2,BACK=Math.PI/2,AWAY=Math.PI,at=L=>spots.map((p,k)=>k).filter(k=>rows.level(k)===L),levels=()=>spots.map((p,k)=>rows.level(k)).join(""),CAP=BUDGET.high.near[1];rows.setTier("high");
  // in the aisle, looking along it: every rack in detail is ahead of the eye, as many on one side as on the other
  const A=eye(0,-3.15);let i=look(A,ALONG);assert.equal(sum(i),88);assert.equal(i.near,CAP);assert(i.unseen>=40,"half the room is behind the eye: "+i.unseen);
  for(const k of at(0)){assert(spots[k][0]>A.x,"a near rack is ahead of the eye");assert(rows.seen(k))}for(const k of at(1))assert(spots[k][0]>A.x);
  assert.equal(at(0).filter(k=>spots[k][3]===0).length,CAP/2,"the same on both sides of the aisle");assert.equal(i.instances.nearF,0);
  const ahead=Math.max(...at(0).map(k=>spots[k][0]-A.x));
  // by distance alone the same eight are spent in both directions, so detail reaches half as far
  rows.update(A);const blind=Math.max(...at(0).map(k=>Math.abs(spots[k][0]-A.x)));assert(ahead>=blind*1.8,"detail reaches "+ahead.toFixed(1)+" m ahead with the camera, "+blind.toFixed(1)+" m without");
  // turned round, the detail is on the other side at once; aiming down a sight (a narrow view) keeps it all inside the sight
  i=look(A,BACK);assert.equal(i.near,CAP);for(const k of at(0))assert(spots[k][0]<A.x);
  i=look(eye(0,3),IN,20);assert(i.near>0);for(const k of[...at(0),...at(1)])assert(Math.abs(spots[k][0]-ROOM.x)<4,"inside the sight");const narrow=i.unseen;
  // from the door, looking in: fronts only, and the racks off to the sides are out of the reckoning
  i=look(eye(0,3),IN);assert(i.near>=8&&i.near<=CAP,"every rack within reach is in detail, and the tier's limit is not what stops it: "+i.near);assert.equal(i.instances.nearR,0);for(const k of at(0))assert(Math.hypot(spots[k][0]-ROOM.x,spots[k][2]-ROOM.z-3)<BUDGET.high.near[0]);assert(i.unseen>20&&i.unseen<narrow,"racks off to the sides: "+i.unseen);assert.equal(sum(i),88);
  // looking away from the room, nothing competes: the whole room wears the far version
  i=look(eye(0,3),AWAY);assert.equal(i.near+i.mid,0);assert.equal(i.far,88);assert.equal(i.unseen,88);assert.equal(i.triangles,88*T.far);
  // nothing is sent to the card again while the choice stays the same
  assert.equal(rows.update(eye(0,3),cam(eye(0,3),AWAY)),false);assert.equal(rows.update(eye(0,3.1),cam(eye(0,3.1),AWAY+.01)),false,"a step and a small turn that change nothing");assert.equal(rows.update(eye(0,3),cam(eye(0,3),IN)),true);
  // a trembling aim does not make racks change version: a rack stays in the reckoning until it is well out of view
  let flips=0;for(let deg=-180;deg<180;deg+=3){const y=deg*Math.PI/180,D=Math.PI/180;for(const e of[A,eye(-9,1.5),eye(12,-.6)]){look(e,y+D);look(e,y-D);let was=levels();
      for(let s=0;s<6;s++){look(e,y+(s%2?D:-D));const now=levels();if(now!==was)flips++;was=now}}}
  assert.equal(flips,0,"a degree either way changes no rack's version, anywhere in the room");
  // and the cost of a walk is bounded the same way, whichever way the player looks
  let most=0;for(let x=-16;x<=16;x+=1)for(const d of[3,0,-3.15,-5.45])for(let yaw=0;yaw<6.28;yaw+=.785){const e=eye(x,d);i=look(e,yaw);assert.equal(sum(i),88);assert(i.near<=CAP&&i.mid<=BUDGET.high.mid[1]);most=Math.max(most,i.triangles);
      for(let k=0;k<88;k++)if(rows.level(k)<2)assert(rows.seen(k),"detail only where the camera sees")}
  assert(most<=305000,"most triangles "+most);rows.update(A);
  ok("with the camera, the racks it cannot see wear the far version: in the aisle the "+CAP+" in detail are all ahead, "+CAP/2+" a side, reaching "+ahead.toFixed(1)+" m against "+blind.toFixed(1)+" m by distance alone; looking away the room is "+88*T.far+" triangles; a trembling aim changes nothing; the most a walk draws is "+most+" triangles")}

// ---- a rack keeps its version a little past the line, racks can be hidden, and far away nothing is drawn
{const k=spots.findIndex(p=>p[3]===0&&Math.abs(p[0]-ROOM.x)<.01),[px,,pz]=spots[k],D=BUDGET.high.mid[0],out=d=>V(px,1.7,pz+d);let flips=0,was=null;
  rows.update(out(D+3));assert.equal(rows.level(k),2);for(let s=0;s<40;s++){rows.update(out(D+(s%2?.6:-.6)));const L=rows.level(k);if(was!==null&&L!==was)flips++;was=L}assert.equal(flips,0,"stepping back and forth over a line does not make a rack flicker");assert.equal(rows.level(k),1);
  rows.update(out(D*1.12+.5));assert.equal(rows.level(k),2);
  rows.update(out(2));assert.equal(rows.level(k),0);let i=rows.info();const before=i.near;rows.show(k,false);assert.equal(rows.shown(k),false);assert.equal(rows.update(out(2)),true,"hiding a rack is acted on at once");i=rows.info();assert.equal(i.on,87);assert.equal(sum(i),87);
  assert.equal(i.shadows,87,"a hidden rack casts nothing");rows.show(k,true);rows.update(out(2));assert.equal(rows.info().on,88);assert.equal(rows.info().near,before);
  // warming: every mesh is drawn once wherever the eye is, and the next update puts things back
  {rows.update(eye(0,95));let seen=null;rows.warm(()=>{seen=rows.group.children.filter(m=>m.isInstancedMesh).map(m=>[m.name,m.visible,m.count>0,m.frustumCulled,rows.group.visible])});
    assert.equal(seen.length,6);for(const s of seen)assert.deepEqual(s.slice(1),[true,true,false,true],s[0]+" is drawn while warming");
    assert.equal(rows.group.visible,false,"and hidden again afterwards, as it was");for(const m of rows.group.children)if(m.isInstancedMesh)assert.equal(m.frustumCulled,true);rows.update(out(2));assert.equal(rows.info().near,before)}
  // one rack as real parts while it is near
  const real=populate(THREE,ORV3,{leave:[7],open:[6]});rows.special(k,real);rows.update(out(2));i=rows.info();assert.equal(i.special,1);assert.equal(real.visible,true);assert(real.position.distanceTo(V(px,ROOM.y,pz))<1e-9);assert.equal(i.near,before-1,"it takes the place of its near version");
  rows.update(out(9));assert.equal(real.visible,false);assert.equal(rows.info().special,0);assert.equal(rows.level(k),1);rows.update(out(2));rows.show(k,false);rows.update(out(2.3));assert.equal(real.visible,false,"hidden with its rack");rows.show(k,true);
  // far from the hall
  assert.equal(rows.update(eye(0,95)),false);assert.equal(rows.group.visible,false);i=rows.info();assert.equal(i.triangles,0);assert.equal(i.visible,false);rows.update(eye(0,4.5));assert.equal(rows.group.visible,true);assert(rows.info().triangles>0);
  ok("a rack keeps its version 12% past the line it crossed, a hidden rack leaves every mesh at once, one rack can stand as real parts while it is near, and beyond 70 m of the rows nothing is drawn")}
console.log(n+" passed");
