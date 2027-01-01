// node rowsbytes.mjs REPO : bytes of vertex and instance data the room puts on the card
import {readFileSync} from "node:fs";import {pathToFileURL} from "node:url";import path from "node:path";
const REPO=process.argv[2],imp=p=>import(pathToFileURL(path.join(REPO,p)).href);
const THREE=await imp("vendor/three.module.min.js"),{factory}=await imp("cms/cast/loader.js"),K=await imp("cms/cast/kit.js"),ROWS=await imp("cms/cast/kit-rows.js"),{GLTFLoader}=factory(THREE);
const lib={};for(const[k,p]of Object.entries(K.KIT.parts)){const b=readFileSync(path.join(REPO,"cms/cast",p.file));lib[k]=(await new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej))).scene}
const full=ROWS.populate(THREE,{rack:lib["rack-orv3"],chassis:lib["chassis-4u-orv3"],gpu:lib["gpu-fhfl"]}),v=ROWS.versions(THREE,full),rows=ROWS.createRows(THREE,v,{count:88,tier:"high"});
let geo=0,inst=0;const seen=new Set(),per={};rows.group.traverse(o=>{if(!o.isMesh)return;let b=0;if(!seen.has(o.geometry)){seen.add(o.geometry);for(const k in o.geometry.attributes)b+=o.geometry.attributes[k].array.byteLength;if(o.geometry.index)b+=o.geometry.index.array.byteLength}geo+=b;inst+=o.instanceMatrix.array.byteLength;per[o.name]=[b,o.instanceMatrix.array.byteLength]});
console.log(JSON.stringify(v.triangles),JSON.stringify(per),"geometry",geo,"instances",inst,"total",geo+inst,((geo+inst)/1048576).toFixed(2)+" MB");
