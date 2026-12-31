// node shrink.mjs in.glb out.glb tris texSize [quality]
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {quantize,weld,simplify,dedup,prune,textureCompress,flatten,join} from '@gltf-transform/functions';import {MeshoptSimplifier,MeshoptDecoder} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
const [,,i,o,T,X,Q='82']=process.argv;await MeshoptSimplifier.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});const d=await io.read(i),R=d.getRoot();
const tris=()=>R.listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3,0);
const info={in:i.split('/').pop(),inTris:tris(),meshes:R.listMeshes().length,tex:R.listTextures().map(t=>t.getURI()||t.getName()||t.getMimeType()).length,sizes:R.listTextures().map(t=>(t.getSize()||[]).join('x')).join(' ')};
for(const m of R.listMaterials()){m.setNormalTexture(null);m.setOcclusionTexture(null);m.setMetallicRoughnessTexture(null);m.setMetallicFactor(+(process.env.MET||.1));m.setRoughnessFactor(+(process.env.ROU||.6));m.setDoubleSided(false)}
await d.transform(prune(),dedup(),flatten(),join(),weld());
for(let k=0;k<6&&tris()>T*1.05;k++)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:T/tris(),error:[.004,.01,.03,.08,.2,1][k],lockBorder:false}));
// Area-weighted normals with a crease angle: big flat panels stay flat, small parts stay round.
for(const m of R.listMeshes())for(const p of m.listPrimitives()){
  const P=p.getAttribute('POSITION').getArray(),I=p.getIndices().getArray(),n=I.length/3,F=new Float32Array(n*3),W=new Float32Array(n),at=new Map(),key=v=>P[v*3].toFixed(5)+','+P[v*3+1].toFixed(5)+','+P[v*3+2].toFixed(5);
  for(let t=0;t<n;t++){const[a,b,c]=[I[t*3]*3,I[t*3+1]*3,I[t*3+2]*3],u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...x)||1e-12;W[t]=l;for(let k=0;k<3;k++)F[t*3+k]=x[k]/l;for(let k=0;k<3;k++){const q=key(I[t*3+k]);if(!at.has(q))at.set(q,[]);at.get(q).push(t)}}
  const cos=Math.cos((+process.env.CREASE||38)*Math.PI/180),names=p.listSemantics().filter(z=>z!=='NORMAL'),out=Object.fromEntries(names.map(z=>[z,[]])),N=[],J=[],seen=new Map();
  for(let t=0;t<n;t++)for(let k=0;k<3;k++){const v=I[t*3+k];let s=[0,0,0];for(const o of at.get(key(v))){const d=F[t*3]*F[o*3]+F[t*3+1]*F[o*3+1]+F[t*3+2]*F[o*3+2];if(d>cos)for(let j=0;j<3;j++)s[j]+=F[o*3+j]*W[o]}const l=Math.hypot(...s)||1;s=s.map(z=>z/l);const id=v+'|'+s.map(z=>z.toFixed(2));if(!seen.has(id)){seen.set(id,N.length/3);N.push(...s);for(const z of names){const A=p.getAttribute(z),e=[];A.getElement(v,e);out[z].push(...e)}}J.push(seen.get(id))}
  const b=R.listBuffers()[0];for(const z of names)p.setAttribute(z,d.createAccessor().setType(p.getAttribute(z).getType()).setArray(new Float32Array(out[z])).setBuffer(b));p.setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(new Float32Array(N)).setBuffer(b));p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(J)).setBuffer(b));info.verts=N.length/3;
}
await d.transform(textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[+X,+X],quality:+Q}),prune({keepAttributes:false}),quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:12}));
await io.write(o,d);let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const m of R.listMeshes())for(const p of m.listPrimitives()){const a=p.getAttribute('POSITION');a.getMin([]).forEach((v,k)=>mn[k]=Math.min(mn[k],v));a.getMax([]).forEach((v,k)=>mx[k]=Math.max(mx[k],v))}
console.log(JSON.stringify({...info,outTris:Math.round(tris()),kb:fs.statSync(o).size>>10,min:mn.map(v=>+v.toFixed(3)),max:mx.map(v=>+v.toFixed(3))}))
