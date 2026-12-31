// packtree.mjs name dir out.glb near far leafTex
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions';
import {weld,simplify,prune,quantize,textureCompress} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';import {execFileSync} from 'child_process';
const [,,n,dir,out,NEAR,FAR,LT='2048']=process.argv;await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const d=await io.read(`${dir}/${n}-wood-full.glb`),R=d.getRoot(),cnt=m=>m.listPrimitives()[0].getIndices().getCount()/3;await d.transform(weld());
const m0=R.listMeshes()[0];m0.setName('wood');const errs=[.004,.01,.03,.08,.2];
for(let k=0;k<5&&cnt(m0)>NEAR*1.05;k++)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:NEAR/cnt(m0),error:errs[k]}));
const near=cnt(m0),buf=R.listBuffers()[0],A=(arr,t)=>d.createAccessor().setArray(arr).setType(t).setBuffer(buf);
execFileSync('python3',['-c',`import numpy as np;z=np.load('${dir}/${n}-far.npz');[z[k].tofile('/tmp/far.'+k) for k in z]`]);const rd=(k,T)=>{const b=fs.readFileSync('/tmp/far.'+k);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
let fI=rd('I',Uint32Array);const fP=rd('P',Float32Array),fN=rd('N',Float32Array),fC=rd('C',Float32Array);for(const er of[.02,.05,.1,.25,.6])if(fI.length/3>FAR*1.1)fI=MeshoptSimplifier.simplify(fI,fP,3,Math.floor(FAR)*3,er)[0];
const mp=new Map(),ni=new Uint16Array(fI.length);fI.forEach((v,i)=>{if(!mp.has(v))mp.set(v,mp.size);ni[i]=mp.get(v)});const pick=X=>{const o=new Float32Array(mp.size*3);for(const[v,i]of mp)for(let c=0;c<3;c++)o[i*3+c]=X[v*3+c];return o};
const fp=d.createPrimitive().setMaterial(d.createMaterial('bark').setRoughnessFactor(.9).setMetallicFactor(0)).setAttribute('POSITION',A(pick(fP),'VEC3')).setAttribute('NORMAL',A(pick(fN),'VEC3')).setAttribute('COLOR_0',A(pick(fC),'VEC3')).setIndices(A(ni,'SCALAR'));
const S=R.listScenes()[0];S.addChild(d.createNode('woodFar').setMesh(d.createMesh('woodFar').addPrimitive(fp)));R.listNodes()[0].setName('wood');
await d.transform(textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[1024,1024],quality:84}));
const q=JSON.parse(execFileSync('python3',['-c',`import numpy as np,json;z=np.load('${dir}/${n}-leaf.npz');print(json.dumps({k:z[k].reshape(-1).round(5).tolist() for k in z}))`],{maxBuffer:1e8}));
const N=q.V.length/3,ix=[];for(let i=0;i<N;i+=4)ix.push(i,i+1,i+2,i,i+2,i+3);
const webp=await sharp(`${dir}/${n}-leaf.png`).resize(+LT,+LT).webp({quality:80,alphaQuality:90,effort:5}).toBuffer();d.createExtension(EXTTextureWebP).setRequired(true);
const lm=d.createMaterial('leaf').setBaseColorTexture(d.createTexture('leaf').setImage(webp).setMimeType('image/webp')).setAlphaMode('MASK').setAlphaCutoff(.4).setDoubleSided(true).setRoughnessFactor(1).setMetallicFactor(0);
const col=new Float32Array(N*3);for(let i=0;i<N;i++)col.fill(Math.min(1,q.AO[i]),i*3,i*3+3);
const lp=d.createPrimitive().setMaterial(lm).setAttribute('POSITION',A(new Float32Array(q.V),'VEC3')).setAttribute('NORMAL',A(new Float32Array(q.N),'VEC3')).setAttribute('TEXCOORD_0',A(new Float32Array(q.UV),'VEC2')).setAttribute('COLOR_0',A(col,'VEC3')).setIndices(A(new Uint16Array(ix),'SCALAR'));
S.addChild(d.createNode('leaf').setMesh(d.createMesh('leaf').addPrimitive(lp)));await d.transform(prune({keepAttributes:true}));await io.write(out,d);
console.log(n,'near',near,'far',fI.length/3,'leaf',N/2,'KB',fs.statSync(out).size>>10,'webpKB',webp.length>>10)
