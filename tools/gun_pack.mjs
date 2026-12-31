// node gun_pack.mjs in.glb out.glb tris colourSize [quality]: hand-held model for close viewing. Keeps the colour, normal and metal/roughness maps.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {quantize,weld,simplify,dedup,prune,textureCompress,flatten,join} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
const [,,i,o,T,X,Q='84']=process.argv;await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(i),R=d.getRoot();
const tris=()=>R.listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+p.getIndices().getCount()/3,0),was=tris();
for(const m of R.listMaterials()){m.setOcclusionTexture(null).setDoubleSided(false).setAlphaMode('OPAQUE');m.getBaseColorTexture()?.setName('color');m.getNormalTexture()?.setName('normal');m.getMetallicRoughnessTexture()?.setName('mr')}
await d.transform(prune(),dedup(),flatten(),join(),weld());
// CUT=0.06 keeps only the part ahead of that x, in the model's own units. Used to take the tank off the flame projector for the hand-held view.
if(process.env.CUT)for(const m of R.listMeshes())for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),I=p.getIndices().getArray(),K=[],v=[];for(let t=0;t<I.length;t+=3){let x=0;for(let k=0;k<3;k++)x+=P.getElement(I[t+k],v)[0];if(x/3<+process.env.CUT)K.push(I[t],I[t+1],I[t+2])}p.getIndices().setArray(new Uint32Array(K))}
for(let k=0;k<6&&tris()>T*1.05;k++)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:T/tris(),error:[.001,.003,.01,.03,.1,.5][k],lockBorder:false}));
// Area-weighted normals with a crease angle: big flat panels stay flat, small parts stay round.
for(const m of R.listMeshes())for(const p of m.listPrimitives()){
  const P=p.getAttribute('POSITION').getArray(),I=p.getIndices().getArray(),n=I.length/3,F=new Float32Array(n*3),W=new Float32Array(n),at=new Map(),key=v=>P[v*3].toFixed(5)+','+P[v*3+1].toFixed(5)+','+P[v*3+2].toFixed(5);
  for(let t=0;t<n;t++){const[a,b,c]=[I[t*3]*3,I[t*3+1]*3,I[t*3+2]*3],u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...x)||1e-12;W[t]=l;for(let k=0;k<3;k++)F[t*3+k]=x[k]/l;for(let k=0;k<3;k++){const q=key(I[t*3+k]);if(!at.has(q))at.set(q,[]);at.get(q).push(t)}}
  const cos=Math.cos((+process.env.CREASE||38)*Math.PI/180),names=p.listSemantics().filter(z=>z!=='NORMAL'),out=Object.fromEntries(names.map(z=>[z,[]])),N=[],J=[],seen=new Map();
  for(let t=0;t<n;t++)for(let k=0;k<3;k++){const v=I[t*3+k];let s=[0,0,0];for(const o of at.get(key(v))){const d=F[t*3]*F[o*3]+F[t*3+1]*F[o*3+1]+F[t*3+2]*F[o*3+2];if(d>cos)for(let j=0;j<3;j++)s[j]+=F[o*3+j]*W[o]}const l=Math.hypot(...s)||1;s=s.map(z=>z/l);const id=v+'|'+s.map(z=>z.toFixed(2));if(!seen.has(id)){seen.set(id,N.length/3);N.push(...s);for(const z of names){const A=p.getAttribute(z),e=[];A.getElement(v,e);out[z].push(...e)}}J.push(seen.get(id))}
  const b=R.listBuffers()[0];for(const z of names)p.setAttribute(z,d.createAccessor().setType(p.getAttribute(z).getType()).setArray(new Float32Array(out[z])).setBuffer(b));p.setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(new Float32Array(N)).setBuffer(b));p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(J)).setBuffer(b));
}
await d.transform(textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[+X,+X],quality:+Q,pattern:/^(color|normal)$/}),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[X/2,X/2],quality:80,pattern:/^mr$/}),prune({keepAttributes:false}),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
await io.write(o,d);console.log(JSON.stringify({out:o.split('/').pop(),was:Math.round(was),tris:Math.round(tris()),kb:fs.statSync(o).size>>10,tex:R.listTextures().map(t=>t.getName()+t.getSize()+t.getMimeType().slice(6))}))
