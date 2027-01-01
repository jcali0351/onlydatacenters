// node rack-visual-coverage.test.mjs : GAME-RACK-VISUAL-COVERAGE-001, checked without a browser.
// Every rack block in town is drawn as racks: kit rows where the kit is in, and the chunk shader's own rack paint everywhere else.
// Here: the shader's rack paint is wired in without disturbing the surfaces patch, it adds no texture and no material, and a kit rack
// scaled to its block stays inside the block in every room size, while any number of rooms share one shadow material.
import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {fileURLToPath} from "node:url";
import * as THREE from "../../../vendor/three.module.min.js";
import {factory} from "../../cast/loader.js";
import {KIT} from "../../cast/kit.js";
import {populate,versions,createRows} from "../../cast/kit-rows.js";
import {CHUNK_ANCHORS,patchChunk} from "../surfaces.js";
let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url)),src=readFileSync(here("../rampage.js"),"utf8");

// ---- the shader
{for(const[k,a]of Object.entries(CHUNK_ANCHORS))if(!/^#include/.test(a))assert.equal(src.split(a).length-1,1,k+" anchor once");
  assert(src.includes("const RACK_F=`"),"the rack paint");assert(/roughnessFactor=\.5;\}"\+RACK_F\)/.test(src),"it runs after the roughness, with surfaces on or off");
  assert(src.includes("if(rkM>=0.)metalnessFactor=rkM;"));assert(src.includes("totalEmissiveRadiance+=led*vec3(.1,.8,1.)*2.6+ledC;"));
  assert(!src.includes("else if(vK>6.5){float row=floor(q.y/.16)"),"the old stripes of blown-out dots are gone from the game's own formulas");
  assert(src.includes("vL=position*aSize.xyz;vSz=aSize.xyz;")&&src.includes("varying vec3 vL;varying vec3 vSz;"));
  const rack=src.slice(src.indexOf("const RACK_F=`"),src.indexOf("`;",src.indexOf("const RACK_F=`")));
  assert(!/texture\(|sampler/.test(rack),"no texture: pure arithmetic");assert(/lc\*=min\(1\.,pow\(\.008\/px,2\.\)\)/.test(rack),"lights dim with distance instead of blowing out");
  // the surfaces patch still finds every anchor in the shader as the game builds it
  const frag=src.slice(src.indexOf("float e=an.y>.5"),src.indexOf("surf.chunk(s);"));
  const fake="#include <normal_fragment_maps>\n#include <emissivemap_fragment>\n#include <common>\n"+frag.replace(/\\n/g,"\n");
  const vert="#include <begin_vertex>\nvP=position*aSize.xyz+aOrig;vE=(.5-abs(position))*aSize.xyz;vN2=normal;vK=aSize.w;\nvL=position*aSize.xyz;vSz=aSize.xyz;";
  assert(patchChunk(vert,fake),"surfaces still patch the chunk shader");
  ok("rack blocks are painted as racks by the chunk shader after its roughness, so with surfaces on or off; no texture; the anchors the surfaces patch needs are each there once")}

// ---- kit racks fitted to their blocks
const {GLTFLoader}=factory(THREE),lib={};
for(const[k,p]of Object.entries(KIT.parts)){const b=readFileSync(here("../../cast/"+p.file));lib[k]=(await new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej))).scene}
const v=versions(THREE,populate(THREE,{rack:lib["rack-orv3"],chassis:lib["chassis-4u-orv3"],gpu:lib["gpu-fhfl"]}));
{const b=v.box,bw=b.max.x-b.min.x,bh=b.max.y-b.min.y,bd=b.max.z-b.min.z,mx=(b.min.x+b.max.x)/2,mz=(b.min.z+b.max.z)/2,PITCH=.6;
  let shade=null;const rooms=[];
  for(const[sx,sy,sz]of[[2.5,2.3,.95],[2.9,2.2,.9]])for(const turn of[0,Math.PI]){
    const c={x:3,y:1.42,z:-7,sx,sy,sz},rows=createRows(THREE,v,{count:4,shadeMaterial:shade});shade??=rows.shadeMaterial;rooms.push(rows);
    const sc=new THREE.Vector3(Math.min(1,PITCH/bw),Math.min(1,c.sy/bh),Math.min(1,c.sz/bd)),cs=Math.cos(turn),sn=Math.sin(turn),ox=-mx*sc.x,oz=-mz*sc.z;
    const block=new THREE.Box3(new THREE.Vector3(c.x-sx/2,c.y-sy/2,c.z-sz/2),new THREE.Vector3(c.x+sx/2,c.y+sy/2,c.z+sz/2)).expandByScalar(1e-4),all=new THREE.Box3();
    for(let j=0;j<4;j++){rows.place(j,c.x+(j-1.5)*PITCH+ox*cs+oz*sn,c.y-c.sy/2-b.min.y*sc.y,c.z-ox*sn+oz*cs,turn,sc);}
    rows.update(new THREE.Vector3(c.x,1.7,c.z+4));
    for(const im of rows.group.children)for(let k=0;k<im.count;k++){const m=new THREE.Matrix4();im.getMatrixAt(k,m);const g=im.geometry;g.computeBoundingBox();all.union(g.boundingBox.clone().applyMatrix4(m))}
    assert(block.containsBox(all),`a ${sx}x${sy}x${sz} block turned ${turn.toFixed(2)} holds its racks: `+JSON.stringify([all.min,all.max]));
    assert(Math.abs(all.min.y-(c.y-sy/2))<.01,"stood on the floor");assert(Math.abs((all.min.z+all.max.z)/2-c.z)<.01,"centred on the block")}
  const shades=new Set(rooms.map(r=>r.group.children.find(m=>m.name==="kit_rows_shade").material));assert.equal(shades.size,1,"one shadow material for every room");
  for(const r of rooms)r.group.removeFromParent();
  ok("kit racks scaled to Data hall and rival-hall blocks, either way round, stay inside the block they stand for, on its floor and centred; every room shares one shadow material (rack "+bw.toFixed(3)+" x "+bh.toFixed(3)+" x "+bd.toFixed(3)+" m)")}
console.log(n+" passed");
