// node kit2.test.mjs : the KIT-002 server parts, measured. No browser and no graphics card.
// Every file in cast/kit2.json is checked byte for byte against what the builder wrote down, read by the game's own loader, and measured:
// size, triangles at each of its three levels, anchors, materials, normals, shade, UVs. Parts that join the live KIT-001 kit are joined to it.
import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {createHash} from "node:crypto";import {fileURLToPath} from "node:url";
import * as THREE from "../../../vendor/three.module.min.js";
import {factory} from "../../cast/loader.js";
import {KIT,MM,partOf,anchors,seat} from "../../cast/kit.js";
let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url)),{GLTFLoader}=factory(THREE),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const near=(a,b,what="",tol=.02)=>assert(Math.abs(a-b)<=tol,`${what}: ${a} is not ${b}`);
// The labels are pictures inside the files. Node has no picture decoder, and none is needed to measure: stand in a blank one.
globalThis.self??=globalThis;globalThis.createImageBitmap??=async()=>({width:4,height:4,close(){}});
const LIST=JSON.parse(readFileSync(here("../../cast/kit2.json"),"utf8")),BUILT=JSON.parse(readFileSync(here("../../../tools/td-kit2.built.json"),"utf8"));
const load=async f=>{const b=readFileSync(here("../../cast/"+f));return{bytes:b,gltf:await new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej))}};
const lib={};for(const[k,p]of Object.entries(LIST.parts)){lib[k]=[];for(const f of p.files)lib[k].push(await load(f))}
const root=(k,l=0)=>{const r=partOf(lib[k][l].gltf.scene.clone(true));r.removeFromParent();r.updateMatrixWorld(true);return r};
// a part's own frame in millimetres: x right, d behind its front plane, z up
const mm=v=>({x:v.x/MM,d:-v.z/MM,z:v.y/MM});
const meshes=r=>{const a=[];r.traverse(o=>{if(o.isMesh)a.push(o)});return a};
const tris=r=>meshes(r).reduce((s,m)=>s+m.geometry.index.count/3,0);
const box=r=>{const b=new THREE.Box3().setFromObject(r,true),lo=mm(b.min),hi=mm(b.max);return{lo:[lo.x,hi.d,lo.z],hi:[hi.x,lo.d,hi.z]}};

{assert.equal(LIST.version,"KIT-002");assert.equal(BUILT.version,"KIT-002");assert.deepEqual(Object.keys(LIST.parts).sort(),Object.keys(BUILT.parts).sort());let files=0;
  for(const[k,p]of Object.entries(LIST.parts)){assert.equal(p.files.length,3,k+" has three levels");assert.equal(BUILT.parts[k].problems.length,0,k+" was built with no finding");
    p.files.forEach((f,l)=>{const w=BUILT.parts[k].levels[l],b=lib[k][l].bytes;files++;assert.equal(w.file,f);assert.equal(b.length,w.bytes,f+" size");assert.equal(createHash("sha256").update(b).digest("hex"),w.sha256,f+" is the file that was built");
      assert.equal(w.flicker,0,f+" has no two faces in one plane");assert(/^kit2-[a-z0-9-]+\.glb$/.test(f))})}
  ok(`${files} files of ${Object.keys(LIST.parts).length} parts are byte for byte what the builder recorded, built with no finding`)}

{for(const[k,p]of Object.entries(LIST.parts)){const budget=p.spec&&BUILT.parts[k].levels.map(l=>l.triangles);
    for(let l=0;l<3;l++){const g=lib[k][l].gltf,json=g.parser.json,r=root(k,l),u=r.userData;
      assert.equal(json.asset.version,"2.0");assert(!json.extensionsUsed&&!json.extensionsRequired,k+" needs no extension");assert.equal(g.scenes.length,1);assert.equal(g.animations.length,0);
      assert.equal(u.kit_version,"KIT-002");assert.equal(u.kit_part,k);assert.equal(u.kit_lod,l);assert.equal(u.kit_kind,p.spec.kind);assert.equal(r.name,p.root);
      assert.equal(tris(r),p.triangles[l],`${k} level ${l} triangles`);assert.equal(tris(r),budget[l]);
      for(const c of r.children)assert(/^(part_|snap_)/.test(c.name),`${k}: ${c.name} is neither a part nor an anchor`);
      assert.deepEqual(Object.keys(anchors(r)).sort(),Object.keys(p.anchors).sort(),`${k} level ${l} anchors`);
      for(const[a,at]of Object.entries(p.anchors)){const q=mm(anchors(r)[a].position);near(q.x,at[0],a,.001);near(q.d,at[1],a,.001);near(q.z,at[2],a,.001)}}
    assert(p.triangles[0]>p.triangles[1]&&p.triangles[1]>p.triangles[2],k+": each level is lighter than the one before");
    assert(p.triangles[1]<=p.triangles[0]*.4&&p.triangles[2]<=p.triangles[0]*.08,k+": the middle level is at most 40% and the far one at most 8% of the close one");
    const a=box(root(k,0));for(let i=0;i<3;i++){near(a.lo[i],p.low[i],k+" low",.01);near(a.hi[i],p.high[i],k+" high",.01);near(a.hi[i]-a.lo[i],p.size[i],k+" size",.01)}
    for(const l of[1,2]){const b=box(root(k,l));for(let i=0;i<3;i++){near(b.lo[i],a.lo[i],`${k} level ${l} keeps its outline`,1.6);near(b.hi[i],a.hi[i],`${k} level ${l} keeps its outline`,1.6)}}}
  ok("each part loads through the game's loader at three levels: its numbers on its root, its anchors where the list says, its outline kept at every level")}

{let count=0;const names=new Set;
  for(const k of Object.keys(LIST.parts))for(let l=0;l<3;l++)for(const m of meshes(root(k,l))){const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,I=g.index,mat=m.material;count++;
      assert(/^k2_[a-z0-9_]+$/.test(mat.name),mat.name);names.add(mat.name);assert(mat.isMeshStandardMaterial);assert.equal(mat.side,THREE.FrontSide,"closed pieces: one side is drawn");
      assert(I&&I.count%3===0);assert.equal(P.count,N.count);let worst=0;
      for(let i=0;i<P.count;i++){assert(Number.isFinite(P.getX(i)+P.getY(i)+P.getZ(i)));worst=Math.max(worst,Math.abs(Math.hypot(N.getX(i),N.getY(i),N.getZ(i))-1))}
      assert(worst<.002,`${k} ${m.name}: a normal is not of length one (${worst})`);
      const a=V(),b=V(),c=V(),t=new THREE.Triangle();let flat=0;
      for(let i=0;i<I.count;i+=3){assert(I.getX(i)<P.count&&I.getX(i+1)<P.count&&I.getX(i+2)<P.count);a.fromBufferAttribute(P,I.getX(i));b.fromBufferAttribute(P,I.getX(i+1));c.fromBufferAttribute(P,I.getX(i+2));if(t.set(a,b,c).getArea()<1e-13)flat++}
      assert.equal(flat,0,`${k} ${m.name}: ${flat} triangles with no area`);
      const pic=!!mat.map,C=g.attributes.color,U=g.attributes.uv;
      if(pic){assert(U,"a label has UVs");assert(/^k2_label_/.test(mat.name));for(let i=0;i<U.count;i++)assert(U.getX(i)>=0&&U.getX(i)<=1&&U.getY(i)>=0&&U.getY(i)<=1,"a label's UVs stay on its picture")}
      else{assert.equal(!!U,l===0,`${k} ${m.name} level ${l}: UVs on the close level only`);if(C){assert.equal(C.itemSize,4);assert(C.normalized);assert(mat.vertexColors);for(let i=0;i<C.count;i++)assert(C.getX(i)>=.29&&C.getX(i)<=1.001&&C.getX(i)===C.getY(i)&&C.getW(i)===1,"shade is a grey between 0.3 and 1")}}}
  ok(`${count} meshes in ${names.size} materials: unit normals, no empty triangle, one-sided, shade as grey vertex colour, UVs where they belong`)}

{const k="gpu-fhfl",p=LIST.parts[k],s=p.spec,old=KIT.parts["gpu-fhfl"];
  for(const f of["length","height","contacts","bracket","tab","slots","pitch","thickness"])assert.equal(s[f],old[f],"the new card keeps KIT-001's "+f);
  near(p.size[0],s.thickness,"two slots thick",.001);assert(p.size[0]<=39.04,"inside the two-slot limit");near(p.low[1],-s.length,"length",.001);near(p.high[1],s.tab,"tab",.001);
  near(p.low[2],-s.contacts,"fingers",.001);near(p.high[2],s.bracket-6,"bracket top",.001);near(p.size[2],s.bracket+2.25,"bracket and fingers",.001);
  // it seats in the live chassis exactly where the plain card does, in every position, and neighbours do not touch
  const chassis=await load(KIT.parts["chassis-4u-eia"].file),c=partOf(chassis.gltf.scene);c.updateMatrixWorld(true);const hold=new THREE.Group();hold.add(c);hold.position.set(3,1,-2);hold.rotation.y=.7;hold.updateMatrixWorld(true);
  const cards=[];for(let i=1;i<=8;i++){const g=root(k,0);seat(THREE,c,g,i);cards.push(g)}hold.updateMatrixWorld(true);
  const wp=o=>o.getWorldPosition(V());cards.forEach((g,i)=>{assert(wp(anchors(g).mount).distanceTo(wp(anchors(c)["gpu"+(i+1)]))<1e-6,"card "+(i+1)+" sits on its anchor");assert.equal(anchors(g).power.parent,g)});
  near(wp(cards[1]).distanceTo(wp(cards[0]))/MM,s.pitch,"neighbours are one double slot apart",.001);assert(p.size[0]<s.pitch,"a card is thinner than the pitch, so neighbours do not touch");
  const inner=KIT.parts["chassis-4u-eia"].inner;assert(s.length<inner[2]-218-12,"the card ends behind the fan wall");
  ok("the detailed card keeps KIT-001's measures, stays inside two slots, and kit.js seats it on all eight anchors of the live chassis")}

console.log(n+" passed");
