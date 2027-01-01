// node kit.test.mjs : the rack, chassis and GPU kit, measured. No browser and no graphics card.
// Each file is read by the game's own loader and then checked with a ruler made of rays: outer sizes, unit pitch, every mounting hole,
// what mounts where and what is refused, the room a card has, and the inside of each chassis against the numbers it carries.
import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {createHash} from "node:crypto";import {fileURLToPath} from "node:url";
import * as THREE from "../../../vendor/three.module.min.js";
import {factory} from "../../cast/loader.js";
import {KIT,KIT_VERSION,MM,partOf,anchors,refusal,mount,seat} from "../../cast/kit.js";
let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url)),{GLTFLoader}=factory(THREE),P=KIT.parts,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const near=(a,b,what="",tol=.02)=>assert(Math.abs(a-b)<=tol,`${what}: ${a} is not ${b}`),pad=k=>String(k).padStart(2,"0"),CHASSIS=["chassis-4u-eia","chassis-4u-orv3"];

const bytes={},lib={};
for(const[k,p]of Object.entries(P)){const b=readFileSync(here("../../cast/"+p.file));bytes[k]=b;
  lib[k]=await new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej))}
const make=k=>{const r=partOf(lib[k].scene.clone(true));r.removeFromParent();r.updateMatrixWorld(true);return r};

// A part's own frame, in millimetres: x to the right, d behind its front plane, z up. These go between it and the world.
const d0=r=>r.userData.kit_kind==="rack"?r.userData.kit_depth/2:0;
const at=(r,x,d,z)=>V(x*MM,z*MM,-(d-d0(r))*MM).applyMatrix4(r.matrixWorld);
const mm=(r,o)=>{const p=r.worldToLocal(o.getWorldPosition(V()));return{x:p.x/MM,d:d0(r)-p.z/MM,z:p.y/MM}};
// a part's own pieces, without whatever is mounted in it
const own=(r,...names)=>{const o=r.children.filter(o=>o.name.startsWith("part_")&&(!names.length||names.includes(o.name)));assert(o.length>=Math.max(1,names.length),r.name+" lacks "+names);return o};
const AX={x:V(1,0,0),d:V(0,0,-1),z:V(0,1,0)},caster=new THREE.Raycaster();
// how far (mm) from a point of r's frame, along one of its axes, until any of the things is met; Infinity if none is. The parts here are moved but never turned.
function reach(r,things,x,d,z,axis,sign=1,far=4000){caster.set(at(r,x,d,z),AX[axis].clone().multiplyScalar(sign));caster.near=0;caster.far=far*MM;
  const h=caster.intersectObjects([].concat(things),true);return h.length?h[0].distance/MM:Infinity}
// the place between a and b where f changes its answer: an edge, to far less than a hundredth of a millimetre
const edge=(f,a,b)=>{const fa=f(a);assert.notEqual(fa,f(b),`no edge between ${a} and ${b}`);for(let i=0;i<30;i++){const m=(a+b)/2;f(m)===fa?a=m:b=m}return(a+b)/2};
// the box around some things, in r's frame
const span=(r,things)=>{const b=new THREE.Box3();for(const t of[].concat(things))b.expandByObject(t,true);const lo=r.worldToLocal(b.min.clone()),hi=r.worldToLocal(b.max.clone()),k=d0(r);
  return{x:[lo.x/MM,hi.x/MM],z:[lo.y/MM,hi.y/MM],d:[k-hi.z/MM,k-lo.z/MM]}};
// how many triangles of the things pass through the plane at depth d of r's frame, between xlo and xhi out from the centre on either side
function cuts(r,things,d,xlo,xhi){let k=0;const v=V();for(const t of[].concat(things))t.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index;
  for(let i=0;i<ix.count;i+=3){const xs=[],ds=[];for(let j=0;j<3;j++){r.worldToLocal(v.fromBufferAttribute(p,ix.getX(i+j)).applyMatrix4(o.matrixWorld));xs.push(Math.abs(v.x)/MM);ds.push(d0(r)-v.z/MM)}
    if(Math.min(...ds)<d-.01&&Math.max(...ds)>d+.01&&Math.max(...xs)>xlo&&Math.min(...xs)<xhi)k++}});return k}

// ---- the files: small, plain, and the ones the build recorded
{const built=JSON.parse(readFileSync(here("../../../tools/td-kit.built.json"),"utf8")),BUDGET={rack:[8000,6e5],chassis:[3000,2.5e5],gpu:[400,24e3]};let size=0,tris=0;
  assert.equal(built.version,KIT_VERSION);assert.deepEqual(Object.keys(built.files).sort(),Object.values(P).map(p=>p.file).sort());
  for(const[k,p]of Object.entries(P)){const b=bytes[k],rec=built.files[p.file];
    assert.equal(createHash("sha256").update(b).digest("hex"),rec.sha256,p.file+" is not the file the build recorded: run tools/td_kit.py again");
    assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
    const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString("utf8"));
    for(const key of["images","textures","samplers","animations","skins","cameras","extensionsUsed","extensionsRequired"])assert(!(key in j),p.file+" has "+key);
    assert(j.materials.length<=2&&j.materials.every(m=>/^kit_(matte|metal)$/.test(m.name)&&!m.pbrMetallicRoughness.baseColorTexture&&!m.normalTexture));
    let t=0;for(const m of j.meshes)for(const pr of m.primitives){assert.deepEqual(Object.keys(pr.attributes).sort(),["COLOR_0","NORMAL","POSITION"]);
      for(const a of Object.values(pr.attributes))assert.equal(j.accessors[a].componentType,5126,"plain floats, which every loader reads");
      assert.equal(j.accessors[pr.indices].componentType,5123);assert(pr.mode===undefined||pr.mode===4);t+=j.accessors[pr.indices].count/3}
    assert.equal(t,rec.triangles);assert(t<=BUDGET[p.kind][0],p.file+" has "+t+" triangles");assert(b.length<=BUDGET[p.kind][1],p.file+" is "+b.length+" bytes");size+=b.length;tris+=t}
  assert(size<1e6);ok(`five files, ${tris} triangles and ${Math.round(size/1024)} KB in all: no pictures, no extensions, two materials, and each is the file the build recorded`)}

// ---- through the game's loader: the parts, their numbers and their anchors
{const list=(k,to)=>Array.from({length:to},(_,i)=>k+(to>9?pad(i+1):i+1)),gpus=list("gpu",8);
  const WANT={"rack-eia":[...list("u",42),"rear"],"rack-orv3":[...list("ou",44),"busbar"],"chassis-4u-eia":[...gpus,"mount","rail_rear"],"chassis-4u-orv3":[...gpus,"mount","busbar"],"gpu-fhfl":["mount"]};
  for(const[k,p]of Object.entries(P)){const g=lib[k],root=partOf(g.scene);assert.equal(root.name,p.root);assert.equal(g.scene.children.length,1);assert.equal(root.userData.kit_version,KIT_VERSION);
    assert(root.position.length()===0&&root.quaternion.equals(Q())&&root.scale.equals(V(1,1,1)),"a part's root is its origin");
    for(const[key,v]of Object.entries(p))if(key!=="file"&&key!=="root"){const u=root.userData["kit_"+key];assert.deepEqual(typeof v==="object"?JSON.parse(u):u,v,`${p.file} carries its own ${key}`)}
    let meshes=0;root.traverse(o=>{if(o===root)return;assert(/^(part|snap)_[a-z0-9_]+$/.test(o.name),o.name);
      if(o.isMesh){meshes++;const m=o.material;assert(m.isMeshStandardMaterial&&m.vertexColors&&!m.map&&m.side===THREE.DoubleSide,o.name);assert(o.geometry.index&&o.geometry.attributes.normal&&o.geometry.attributes.color)}
      else if(o.name.startsWith("snap_"))assert(!o.children.length&&o.parent===root&&o.quaternion.equals(Q())&&o.scale.equals(V(1,1,1)),o.name+" is a bare point under the root")});
    assert(meshes>=1);assert.deepEqual(Object.keys(anchors(root)).sort(),WANT[k].slice().sort(),p.file+" anchors")}
  // metres, +Y up, fronts to +Z: a rack's units are on its front half, a chassis has its cards at the rear, a card reaches forward from its bracket
  const e=make("rack-eia"),c=make("chassis-4u-eia"),g=make("gpu-fhfl"),b=new THREE.Box3().setFromObject(e);
  near(b.max.y,2,"a rack is two metres tall, so the unit is the metre",1e-5);assert(anchors(e).u01.position.z>0&&anchors(e).rear.position.z<0&&anchors(e).u42.position.y>anchors(e).u01.position.y);
  assert(anchors(c).gpu1.position.z<-.7&&anchors(c).gpu8.position.x>anchors(c).gpu1.position.x&&anchors(c).mount.position.length()===0);assert(new THREE.Box3().setFromObject(g).max.z>.26);
  ok("the game's loader reads all five: each carries the numbers the kit states, vertex colours and no pictures, exactly the anchors it should, and faces +Z in metres")}

// ---- outer sizes
{for(const k of["rack-eia","rack-orv3"]){const r=make(k),S=P[k],s=span(r,own(r));near(s.x[0],-S.width/2,k+" left");near(s.x[1],S.width/2,k+" right");near(s.z[0],0,k+" floor");near(s.z[1],S.height,k+" top");near(s.d[0],0,k+" front");near(s.d[1],S.depth,k+" rear")}
  for(const k of CHASSIS){const c=make(k),S=P[k],b=span(c,own(c,"part_body","part_cover")),x=S.body[0]/2-.6;
    near(b.x[0],-S.body[0]/2,k+" left");near(b.x[1],S.body[0]/2,k+" right");near(b.z[0],S.body_z,k+" underside");near(b.z[1]-b.z[0],S.body[1],k+" body height");
    // length along a side wall, clear of what sticks out at either end
    const front=-200+reach(c,own(c,"part_body"),x,-200,100,"d"),rear=1200-reach(c,own(c,"part_body"),x,1200,100,"d",-1);near(front,S.front,k+" body front");near(rear-front,S.body[2],k+" body length");
    near(S.pitch,S.units*P["rack-"+(S.standard==="ORv3"?"orv3":"eia")].unit,k+" pitch",1e-9);assert.equal(S.units,4);near(S.body[1],174,"the 174 mm body");assert(S.body_z+S.body[1]<=S.pitch,"the body fits its units");
    assert.deepEqual(S.inner,[S.body[0]-2*S.wall,S.body[1]-2*S.wall,S.body[2]-2*S.wall].map(v=>+v.toFixed(3)))}
  const E=P["chassis-4u-eia"],ears=span(make("chassis-4u-eia"),own(make("chassis-4u-eia"),"part_mount"));near(E.pitch,177.8,"4U pitch",1e-9);
  near(ears.x[1]-ears.x[0],E.panel[0],"19 inch panel");near(ears.z[1]-ears.z[0],E.panel[1],"panel height");near((ears.z[0]+ears.z[1])/2,E.pitch/2,"panel centred in its units");near(E.panel[0],19*25.4,"19 inches",1e-9);
  const g=make("gpu-fhfl"),G=P["gpu-fhfl"],s=span(g,own(g)),top=300-reach(g,own(g),-16.7,-100,300,"z",-1),low=-100+reach(g,own(g),-16.7,-100,-100,"z");
  near(-s.d[0],G.length,"card length");near(s.d[1],G.tab,"bracket tab");near(s.x[1]-s.x[0],G.thickness,"card thickness");near(top-low,G.height,"card height with its contacts");near(-low,G.contacts,"contacts below the seat");
  near(s.z[1],G.bracket-6+.86,"bracket top");near(G.pitch,G.slots*20.32,"slot pitch",1e-9);assert(G.thickness<G.pitch&&G.length<=312&&G.height===111.15);
  ok("outer sizes match the numbers: racks 600 x 1200 x 2000 and 600 x 1068 x 2286 mm; chassis bodies 438 and 533.4 wide, 174 tall in a 177.8 or 192 mm pitch, 800 and 770 deep; card 267 x 111.15 x 39")}

// ---- the 19 inch rack: its units, every hole, the opening, and the two pairs of rails
{const r=make("rack-eia"),S=P["rack-eia"],a=anchors(r),rails=own(r,"part_rails"),U=S.unit,hc=S.hole_centres/2,F=S.rail_face_depth,B=F+S.rail_depth;
  assert.equal(U,44.45);assert.deepEqual(S.hole_offsets,[6.35,22.225,38.1]);assert.equal(S.units,42);assert(!r.children.some(o=>o.name==="part_busbar"||o.name==="part_posts"));
  for(let u=1;u<=S.units;u++){const p=mm(r,a["u"+pad(u)]);near(p.x,0,"unit "+u);near(p.d,F,"unit "+u+" on the rail face");near(p.z,S.first_unit_z+(u-1)*U,"unit "+u+" height");assert.equal(a["u"+pad(u)].userData.kit_unit,u)}
  near(mm(r,a.rear).d,B,"rear anchor on the rear rails");const rz=span(r,rails).z;assert(rz[0]<=S.first_unit_z&&rz[1]>=S.first_unit_z+S.units*U&&rz[1]<S.height,"the rails run past every unit");
  let holes=0;for(const face of[F,B])for(const s of[-1,1])for(let u=0;u<S.units;u++){const z=S.first_unit_z+u*U;
    for(const c of S.hole_offsets){assert.equal(reach(r,rails,s*hc,face-30,z+c,"d",1,60),Infinity,`the hole ${c} mm up unit ${u+1}`);holes++}
    near(reach(r,rails,s*hc,face-30,z,"d",1,60),30,"the web between two units");near(reach(r,rails,s*hc,face-30,z+14.2875,"d",1,60),30,"the web between two holes")}
  assert.equal(holes,504);
  const z=S.first_unit_z+19*U+S.hole_offsets[0],open=(x,q)=>reach(r,rails,x,F-30,q,"d",1,60)===Infinity;
  const x0=edge(x=>open(x,z),hc,hc-6),x1=edge(x=>open(x,z),hc,hc+6),z0=edge(q=>open(hc,q),z,z-6.35),z1=edge(q=>open(hc,q),z,z+8);
  near(x1-x0,S.hole,"hole width");near(z1-z0,S.hole,"hole height");near(x0+x1,S.hole_centres,"hole centres, side to side");near((z0+z1)/2,z,"hole height in its unit");
  // the opening between the rails and the width a panel covers, measured across a web
  const zw=S.first_unit_z+19*U,solid=x=>reach(r,rails,x,F-30,zw,"d",1,60)!==Infinity;
  near(2*edge(solid,230,200),S.opening,"opening");near(2*edge(solid,240,246),S.panel,"panel width");assert(S.opening>=450,"EIA-310 asks for 450 mm or more");
  near(reach(r,rails,hc+6,-50,zw,"d")-50,F,"front rail face");near(1000-reach(r,rails,hc+6,1000,zw,"d",-1),B,"rear rail face");near(S.rail_depth,29*25.4,"29 inches rail to rail",1e-9);
  ok("EIA-310 rack: 42 units of 44.45 mm, all 504 square holes open at 6.35, 22.225 and 38.1 mm in each unit, 9.5 mm holes 465.12 mm apart, a 450.85 mm opening, rails 736.6 mm front to rear")}

// ---- a 19 inch chassis in the 19 inch rack
{const r=make("rack-eia"),R=P["rack-eia"],S=P["chassis-4u-eia"],F=R.rail_face_depth,B=F+R.rail_depth,hc=R.hole_centres/2,rails=own(r,"part_rails"),placed=[];r.position.set(3,0,-2);r.updateMatrixWorld(true);
  for(const u of[1,5,9,20,39]){const c=make("chassis-4u-eia");assert.equal(refusal(r,c,u),"");mount(THREE,r,c,u);r.updateMatrixWorld(true);placed.push(c);const a=anchors(c),z=R.first_unit_z+(u-1)*R.unit,gear=own(c,"part_mount");
    assert(a.mount.getWorldPosition(V()).distanceTo(anchors(r)["u"+pad(u)].getWorldPosition(V()))<1e-7);
    // a bolt goes through each ear hole and the rail hole behind it
    for(const s of[-1,1])for(const h of S.ear_holes){assert.equal(reach(r,[...rails,...gear],s*hc,F-40,z+h,"d",1,80),Infinity,`a bolt at unit ${u}, ${h} mm up`);
      assert(R.hole_offsets.some(o=>[0,1,2,3].some(k=>Math.abs(k*R.unit+o-h)<1e-9)),"an ear hole is at the height of a rail hole")}
    // the ears lie on the front of the rails, and nothing of the chassis cuts through a rail
    near(reach(r,gear,hc+6,F-40,z+90,"d",1,80),40+S.front,"the ear's face");for(const s of[-1,1])for(const h of S.ear_holes)near(reach(r,own(c,"part_bolts"),s*hc,F-40,z+h,"d",1,80),40+S.front-3,"a bolt head in each ear hole");assert.equal(cuts(r,own(c),F,R.opening/2,R.panel/2),0,"through a front rail");assert.equal(cuts(r,own(c),B,R.opening/2,R.panel/2),0,"through a rear rail");
    const b=span(r,own(c,"part_body","part_cover")),all=span(r,own(c));assert(b.x[0]>-R.opening/2&&b.x[1]<R.opening/2,"the body passes the opening");assert(all.d[0]>=0&&all.d[1]<=R.depth-50,"inside the frame, front to rear");
    // its slide rails end on the inside of the rear rails, whose steel is 2 mm
    near(mm(r,a.rail_rear).d,B,"slide rail anchor on the rear rail");near(mm(r,a.rail_rear).z,z,"at its own height");
    for(const s of[-1,1])near(B-(F+760-reach(r,gear,s*(hc+6),F+760,z+88,"d",-1)),2,"slide rail bracket against the rear rail")}
  near(span(r,own(placed[1])).z[0]-span(r,own(placed[0])).z[1],.8,"the gap between two stacked panels");assert(span(r,own(placed[2])).z[0]>span(r,own(placed[1])).z[1]);
  const c=make("chassis-4u-eia");for(const u of[0,40,43,2.5])assert(refusal(r,c,u),"unit "+u+" is refused");assert.throws(()=>mount(THREE,r,c,40),/not all in a 42 unit rack/);assert.equal(c.parent,null);
  ok("19 inch chassis: mounts at units 1, 5, 9, 20 and 39; all eight ear holes meet rail holes and carry a bolt; the 438 mm body passes the 450.85 mm opening; its slide rails reach the rear rails; stacked panels leave 0.8 mm")}

// ---- the 21 inch Open Rack: taller units, slotted posts, an open bay and a busbar
{const r=make("rack-orv3"),S=P["rack-orv3"],a=anchors(r),posts=own(r,"part_posts"),bars=own(r,"part_busbar"),sc=(S.bay+S.width)/4;
  assert.equal(S.unit,48);assert.equal(S.units,44);assert(!r.children.some(o=>o.name==="part_rails"),"no cage-nut rails");
  for(let u=1;u<=S.units;u++){const p=mm(r,a["ou"+pad(u)]);near(p.x,0,"unit "+u);near(p.d,0,"unit "+u+" on the post fronts");near(p.z,S.first_unit_z+(u-1)*48,"unit "+u+" height");assert.equal(a["ou"+pad(u)].userData.kit_unit,u)}
  for(const s of[-1,1])for(let u=0;u<S.units;u++){const z=S.first_unit_z+u*48;
    assert(reach(r,posts,s*sc,-50,z+24,"d",1,200)>90,"a slot opens into the post at unit "+(u+1));near(reach(r,posts,s*sc,-50,z,"d",1,200),50,"the post face between two slots")}
  const z=S.first_unit_z+19*48+24,open=(x,q)=>reach(r,posts,x,-50,q,"d",1,200)>60,zw=z-24;
  near(edge(x=>open(x,z),sc,sc+12)-edge(x=>open(x,z),sc,sc-12),S.slot[0],"slot width");near(edge(q=>open(sc,q),z,z+20)-edge(q=>open(sc,q),z,z-20),S.slot[1],"slot height");
  near(2*edge(x=>!open(x,zw),280,255),S.bay,"clear bay");assert(S.bay>21*25.4&&S.bay<S.width,"21 inch gear passes between the posts");
  const mid=(S.busbar_bars[0]+S.busbar_bars[1])/2,bar=x=>reach(r,bars,x,700,zw,"d",1,110)!==Infinity,bz=span(r,bars).z;
  for(const s of[-1,1]){near(700+reach(r,bars,s*mid,700,zw,"d"),S.busbar_depth,"busbar contact plane");near(Math.abs(edge(bar,s*mid,s*.5)),S.busbar_bars[0],"bar inner edge");near(Math.abs(edge(bar,s*mid,s*20)),S.busbar_bars[1],"bar outer edge")}
  near(mm(r,a.busbar).d,S.busbar_depth,"busbar anchor");near(bz[0],S.first_unit_z,"busbar foot");near(bz[1],S.first_unit_z+S.units*48,"busbar head");
  ok("ORv3 rack: 44 units of 48 mm, a latch slot in each post at every unit, a 538 mm bay clear between the posts, and two busbar bars 800 mm behind the post fronts, past every unit")}

// ---- a 21 inch chassis in the Open Rack
{const r=make("rack-orv3"),R=P["rack-orv3"],S=P["chassis-4u-orv3"],sc=(R.bay+R.width)/4,posts=own(r,"part_posts"),placed=[];r.position.set(-1,0,5);r.updateMatrixWorld(true);
  for(const u of[1,5,9,20,41]){const c=make("chassis-4u-orv3");assert.equal(refusal(r,c,u),"");mount(THREE,r,c,u);r.updateMatrixWorld(true);placed.push(c);const z=R.first_unit_z+(u-1)*48,a=anchors(c),gear=own(c,"part_mount");
    // what goes between the posts is narrower than the bay, and nothing cuts through a post face
    const b=span(r,own(c,"part_body","part_cover")),all=span(r,own(c));assert(b.x[0]>-R.bay/2&&b.x[1]<R.bay/2);near(b.x[1]-b.x[0],S.body[0],"21 inch body");near(S.body[0],21*25.4,"21 inches",1e-9);
    assert.equal(cuts(r,own(c),0,R.bay/2,R.width/2),0,"through a post face");assert(all.z[0]>=z-.001&&all.z[1]<=z+S.pitch+.001,"it stands in its own four units");
    // each latch hooks the slot of its lowest unit: the hook stands 8 mm into the post, through the slot and not through the steel
    for(const s of[-1,1]){near(reach(r,gear,s*sc,30,z+S.latch_z,"d",-1,60),22,"latch hook");
      for(const dx of[-5,5])for(const dz of[-5,5])assert(reach(r,posts,s*(sc+dx),-50,z+S.latch_z+dz,"d",1,80)>60,"the hook is inside a slot")}
    // the clip at its rear meets the busbar
    const bb=mm(r,a.busbar);near(bb.d,R.busbar_depth,"clip on the contact plane");near(bb.x,0,"clip centred");near(bb.z,z,"clip at its own height");
    for(const s of[-1,1])near(R.busbar_depth+50-reach(r,own(c,"part_body"),s*9,R.busbar_depth+50,z+23,"d",-1,100),R.busbar_depth,"the clip's contacts end on the busbar");
    assert(all.d[1]<=R.busbar_depth+.001,"nothing passes the busbar plane")}
  assert(span(r,own(placed[1])).z[0]>span(r,own(placed[0])).z[1]&&span(r,own(placed[2])).z[0]>span(r,own(placed[1])).z[1]);
  const c=make("chassis-4u-orv3");for(const u of[0,42,45,2.5])assert(refusal(r,c,u),"unit "+u+" is refused");assert.throws(()=>mount(THREE,r,c,42),/not all in a 44 unit rack/);
  ok("21 inch chassis: mounts at units 1, 5, 9, 20 and 41; the 533.4 mm body passes the 538 mm bay; its latches hook post slots; its clip meets the busbar at every position")}

// ---- the two mountings do not mix
{const re=make("rack-eia"),ro=make("rack-orv3"),ce=make("chassis-4u-eia"),co=make("chassis-4u-orv3");
  assert.match(refusal(ro,ce,5),/EIA-310 gear does not mount in an ORv3 rack/);assert.match(refusal(re,co,5),/ORv3 gear does not mount in an EIA-310 rack/);assert.throws(()=>mount(THREE,ro,ce,5));assert.throws(()=>mount(THREE,re,co,5));
  assert(ce.parent===null&&co.parent===null,"a refused chassis is left where it was");
  assert(P["chassis-4u-orv3"].body[0]>P["rack-eia"].opening,"a 21 inch body is wider than the 19 inch opening");assert(P["chassis-4u-eia"].panel[0]<P["rack-orv3"].bay,"19 inch ears reach nothing in a 21 inch bay");
  assert(!anchors(ce).busbar&&!anchors(co).rail_rear&&!anchors(re).busbar&&!anchors(ro).rear);assert.equal(refusal(ce,co,1),"a chassis goes in a rack");
  assert.throws(()=>seat(THREE,ce,co,1));assert.throws(()=>seat(THREE,ce,make("gpu-fhfl"),9));assert.throws(()=>seat(THREE,ce,make("gpu-fhfl"),0));
  ok("the mountings are told apart: a 19 inch chassis is refused by the Open Rack and a 21 inch chassis by the EIA rack, each with its reason")}

// ---- eight cards in each chassis
for(const key of CHASSIS){const c=make(key),S=P[key],G=P["gpu-fhfl"],a=anchors(c),body=own(c,"part_body"),back=S.front+S.body[2]-S.wall,cards=[];assert.equal(S.gpu_slots,8);near(S.gpu_pitch,G.pitch,"slot pitch",1e-9);
  // room for a card, measured on the empty chassis: forward from the rear panel, at every height a card has and across its width
  let clear=Infinity;for(let k=1;k<=8;k++){const p=mm(c,a["gpu"+k]);near(p.d,back,"slot "+k+" on the inside of the rear panel");near(p.z,S.gpu_seat_z,"slot "+k+" seat");near(p.x,S.gpu_first_x+(k-1)*S.gpu_pitch,"slot "+k);assert.equal(a["gpu"+k].userData.kit_slot,k);
    for(const dx of[-19,-10,0,10,19])for(let h=2;h<=G.height-G.contacts;h+=10)clear=Math.min(clear,reach(c,body,p.x+dx,back-1,p.z+h,"d",-1)+1)}
  assert(clear>=S.gpu_bay_min&&S.gpu_bay_min>=312,"a full-length card has room: "+clear);assert(G.length<=S.gpu_bay_min);
  const up=reach(c,own(c),a.gpu1.position.x/MM,back-200,S.gpu_seat_z+1,"z")+1;assert(up>G.bracket-6+.86,"room above the seat for the bracket: "+up);
  for(let k=1;k<=8;k++){const g=make("gpu-fhfl");seat(THREE,c,g,k);c.updateMatrixWorld(true);cards.push(g);assert(anchors(g).mount.getWorldPosition(V()).distanceTo(a["gpu"+k].getWorldPosition(V()))<1e-7)}
  for(let k=0;k<8;k++){const card=own(cards[k]),s=span(c,card),p=mm(c,a["gpu"+(k+1)]),from=back+100,lip=S.front+S.body[2]+6;
    if(k)assert(s.x[0]-span(c,own(cards[k-1])).x[1]>1.5,"air between neighbours");
    assert(s.x[0]>-S.inner[0]/2&&s.x[1]<S.inner[0]/2,"between the side walls");assert(s.z[0]>S.body_z+S.wall&&s.z[1]<S.body_z+S.body[1]-S.wall,"above the floor and under the cover");
    near(s.d[0],back-G.length,"the card's front end");assert(s.d[0]>back-clear,"clear of what is in front of it");near(s.d[1],back+G.tab,"its tab, out over the lip");
    // the bracket closes the opening in the rear panel, and its tab lies on the lip
    near(from-reach(c,card,p.x+17.5,from,p.z+50,"d",-1),back,"bracket on the inside of the rear panel");assert(reach(c,body,p.x+17.5,from,p.z+50,"d",-1)>100+S.wall,"the panel is open where the bracket is");
    near(300-reach(c,body,p.x,lip,300,"z",-1),p.z+G.bracket-6,"the lip's top");near(reach(c,body,p.x,lip,300,"z",-1)-reach(c,card,p.x,lip,300,"z",-1),.86,"the tab lies on the lip",.03);
    // its contacts are in the slot connector
    near(reach(c,card,p.x-16.7,back-100,p.z-10,"z"),10-G.contacts,"contacts");near(reach(c,body,p.x-16.7,back-100,p.z-10,"z"),10,"inside the connector")}
  ok(`${key}: eight cards seat 40.64 mm apart with air between them, brackets closing the rear openings and tabs on the lip; ${clear.toFixed(1)} mm clear for a card (312 needed), ${up.toFixed(1)} mm above the seat`)}

// ---- the inside of each chassis against the numbers it carries: across and along from a point over the drive cage, up and down just behind the fans
for(const key of CHASSIS){const c=make(key),S=P[key],all=own(c),zc=S.body_z+S.body[1]-S.wall-2;
  const w=reach(c,all,0,100,100,"x")+reach(c,all,0,100,100,"x",-1),h=reach(c,all,0,224,100,"z")+reach(c,all,0,224,100,"z",-1),l=reach(c,all,0,100,zc,"d")+reach(c,all,0,100,zc,"d",-1);
  near(w,S.inner[0],"inside width");near(h,S.inner[1],"inside height");near(l,S.inner[2],"inside length");
  ok(`${key}: usable inside measures ${w.toFixed(1)} x ${h.toFixed(1)} x ${l.toFixed(1)} mm (width, height, length), as it states`)}

// ---- cutaway: the cover and the side panels come off on their own
{for(const key of CHASSIS){const c=make(key),S=P[key],s=span(c,own(c,"part_cover")),top=S.body_z+S.body[1],back=S.front+S.body[2]-S.wall;
    near(s.z[0],top-S.wall,"cover underside");near(s.z[1],top,"cover top");near(s.x[1]-s.x[0],S.body[0],"cover width");near(s.d[1]-s.d[0],S.body[2],"cover length");
    near(400-reach(c,own(c),-100,back-200,400,"z",-1),top,"from above, the cover");near(400-reach(c,own(c,"part_body"),-100,back-200,400,"z",-1),42,"with it off, the GPU board")}
  for(const k of["rack-eia","rack-orv3"]){const r=make(k),S=P[k],s=span(r,own(r,"part_sides"));near(s.x[1],S.width/2-1,"side panel");near(s.x[0],-S.width/2+1,"side panel");
    near(reach(r,own(r),400,S.depth/2,1000,"x",-1),101,"from the side, the panel");assert.equal(reach(r,own(r).filter(o=>o.name!=="part_sides"),400,S.depth/2,1000,"x",-1),Infinity,"with the panels off, the rack is open from the side")}
  ok("cutaway: each chassis cover and each rack's side panels are a piece of their own, and what is under them is open to view when they are left out")}

// ---- snapping holds when the rack has been moved and turned
{const r=make("rack-eia"),c=make("chassis-4u-eia"),g=make("gpu-fhfl"),hold=new THREE.Group(),wp=o=>o.getWorldPosition(V()),wq=o=>o.getWorldQuaternion(Q());
  hold.position.set(12,.5,-7);hold.rotation.set(0,1.1,0);hold.add(r);r.position.set(.3,0,.2);r.rotation.y=-.4;hold.updateMatrixWorld(true);
  mount(THREE,r,c,17);seat(THREE,c,g,3);hold.updateMatrixWorld(true);
  assert(wp(anchors(c).mount).distanceTo(wp(anchors(r).u17))<1e-6);assert(wq(c).angleTo(wq(r))<1e-6);assert(wp(anchors(g).mount).distanceTo(wp(anchors(c).gpu3))<1e-6);assert(wq(g).angleTo(wq(r))<1e-6);
  mount(THREE,r,c,21);hold.updateMatrixWorld(true);assert(wp(anchors(c).mount).distanceTo(wp(anchors(r).u21))<1e-6);near(wp(c).distanceTo(wp(anchors(r).u17))/MM,4*44.45,"four units up",.001);
  assert(wp(anchors(g).mount).distanceTo(wp(anchors(c).gpu3))<1e-6,"its card came with it");assert.deepEqual(Object.keys(anchors(r)).length,43,"a rack's anchors are its own, whatever is mounted in it");assert.equal(Object.keys(anchors(c)).length,10);
  ok("snap anchors hold in a rack that has been moved and turned, a chassis can be moved to another unit, and its cards go with it")}

console.log(n+" passed");
