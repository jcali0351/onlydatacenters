// What is left of a raider, with Blood on: a pool spreads under the body, the flesh eats away about four seconds after the
// fall, and bones are left lying in it. Others keep their flesh and stay where they fell. Everything stays until the town is reset or
// newer remains push the oldest out. Bones, pools, piles and scraps are one instanced draw each. Townspeople never leave any.
const NOISE=`float rh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5);}
float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export const ROT={start:3.5,end:5};
export function createRemains({THREE,scene,touch,puff}){
  const N=touch?16:64,NB=touch?8:40,NC=touch?48:260,D=new THREE.Object3D(),R=(a,b)=>a+Math.random()*(b-a),ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},list=[],kinds={};
  // ------------------------------------------------------------ bodies that stay: the pose they came to rest in, frozen into one plain model
  const bodies=[],paints=new Map(),v=new THREE.Vector3(),nv=new THREE.Vector3(),nm=new THREE.Matrix3();
  function paint(m){const k=(m.map?.uuid||m.color.getHex())+"|"+m.metalness;let p=paints.get(k);if(!p){p=new THREE.MeshStandardMaterial({map:m.map,normalMap:m.normalMap||null,color:m.color,metalness:m.metalness,roughness:Math.max(.45,m.roughness),metalnessMap:m.metalnessMap||null,roughnessMap:m.roughnessMap||null,vertexColors:m.vertexColors});p.envMapIntensity=m.envMapIntensity;paints.set(k,p)}return p}
  function freeze(root,extra=[]){
    const sets=new Map(),each=o=>{if(!o.isMesh||!o.geometry.attributes.position||o.isInstancedMesh)return;for(let q=o;q&&q!==scene;q=q.parent)if(!q.visible)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(m.transparent&&m.opacity<.9)return;const p=paint(m);if(!sets.has(p))sets.set(p,[]);sets.get(p).push(o)};
    root.updateWorldMatrix(true,true);root.traverse(each);for(const e of extra){e.updateWorldMatrix(true,true);e.traverse(each)}
    const g=new THREE.Group(),c=new THREE.Vector3().setFromMatrixPosition(root.matrixWorld);c.y=0;
    for(const[mat,list]of sets){let n=0,t=0;for(const o of list){const q=o.geometry;n+=q.attributes.position.count;t+=q.index?q.index.count:q.attributes.position.count}if(!t)continue;
      const P=new Float32Array(n*3),N2=new Float32Array(n*3),U=new Float32Array(n*2),K=mat.vertexColors?new Float32Array(n*3).fill(1):null,I=new Uint32Array(t);let a=0,b=0;
      for(const o of list){const q=o.geometry,p=q.attributes.position,w=o.matrixWorld;nm.getNormalMatrix(w);if(o.isSkinnedMesh)o.skeleton.update();
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(o.isSkinnedMesh)o.applyBoneTransform(i,v);v.applyMatrix4(w).sub(c).toArray(P,(a+i)*3);if(q.attributes.normal&&!o.isSkinnedMesh)nv.fromBufferAttribute(q.attributes.normal,i).applyMatrix3(nm).normalize().toArray(N2,(a+i)*3);if(q.attributes.uv){U[(a+i)*2]=q.attributes.uv.getX(i);U[(a+i)*2+1]=q.attributes.uv.getY(i)}if(K&&q.attributes.color){K[(a+i)*3]=q.attributes.color.getX(i);K[(a+i)*3+1]=q.attributes.color.getY(i);K[(a+i)*3+2]=q.attributes.color.getZ(i)}}
        const l=q.index?q.index.count:p.count,flip=w.determinant()<0;for(let i=0;i<l;i++){const j=flip?i-i%3+[0,2,1][i%3]:i;I[b+i]=a+(q.index?q.index.getX(j):j)}
        if(o.isSkinnedMesh)smooth(P,N2,q,a,I,b,l);a+=p.count;b+=l}
      const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(P,3));geo.setAttribute("normal",new THREE.BufferAttribute(N2,3));geo.setAttribute("uv",new THREE.BufferAttribute(U,2));if(K)geo.setAttribute("color",new THREE.BufferAttribute(K,3));geo.setIndex(new THREE.BufferAttribute(I,1));geo.computeBoundingSphere();
      const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;m.castShadow=!touch;g.add(m)}
    g.position.copy(c);g.updateMatrixWorld(true);g.traverse(o=>o.matrixAutoUpdate=false);return g}
  // normals of a posed body, joined across seams so the texture cuts do not show
  function smooth(P,N2,q,a,I,b,l){const p=q.attributes.position,ids=new Int32Array(p.count),seen=new Map();for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(4)+p.getY(i).toFixed(4)+p.getZ(i).toFixed(4);let j=seen.get(k);if(j===undefined)seen.set(k,j=i);ids[i]=j}
    for(let i=0;i<l;i+=3){const x=I[b+i],y=I[b+i+1],z=I[b+i+2],ax=P[y*3]-P[x*3],ay=P[y*3+1]-P[x*3+1],az=P[y*3+2]-P[x*3+2],bx=P[z*3]-P[x*3],by=P[z*3+1]-P[x*3+1],bz=P[z*3+2]-P[x*3+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const k of[x,y,z]){const o=(a+ids[k-a])*3;N2[o]+=nx;N2[o+1]+=ny;N2[o+2]+=nz}}
    for(let i=0;i<p.count;i++){const o=(a+ids[i])*3,w=(a+i)*3,x=N2[o],y=N2[o+1],z=N2[o+2],m=Math.hypot(x,y,z)||1;if(ids[i]===i){N2[w]=x/m;N2[w+1]=y/m;N2[w+2]=z/m}else{N2[w]=x/m;N2[w+1]=y/m;N2[w+2]=z/m}}}
  function lay(f){try{const g=freeze(f.node,(f.rag?.stumps||[]).map(s=>s.m));if(!g.children.length)return false;scene.add(g);bodies.push(g);if(bodies.length>NB)bury(0);return true}catch(e){console.warn("body",e);return false}}
  function bury(i){const g=bodies.splice(i,1)[0];scene.remove(g);for(const m of g.children)m.geometry.dispose()}
  // ------------------------------------------------------------ scraps: wet pieces that fly out, land, and stay where they land
  let scraps=null,si=0;const bitsOf=Array.from({length:NC},()=>null);
  function guts(x,y,z,dx,dz,n,k=1){if(!scraps)return;for(let i=0;i<n;i++){const o=bitsOf[si]={x,y,z,vx:dx*R(1,5)*k+R(-2.4,2.4)*k,vy:R(1.5,5.5)*k,vz:dz*R(1,5)*k+R(-2.4,2.4)*k,s:R(.05,.13)*(Math.random()<.15?1.5:1),a:R(0,6.28),b:R(0,6.28),w:R(-9,9),fly:true};D.position.set(o.x,o.y,o.z);D.rotation.set(o.a,o.b,0);D.scale.setScalar(o.s);D.updateMatrix();scraps.setMatrixAt(si,D.matrix);si=(si+1)%NC;scraps.count=Math.max(scraps.count,si||NC)}scraps.visible=true;scraps.instanceMatrix.needsUpdate=true}
  function stepScraps(dt,mark){let any=false;for(let i=0;i<NC;i++){const o=bitsOf[i];if(!o?.fly)continue;any=true;o.vy-=15*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.a+=o.w*dt;const low=o.s*.22;if(o.y<low){o.y=low;o.fly=false;o.a=R(-.3,.3);if(Math.random()<.6)mark?.(o.x,o.z,o.s*R(4,9))}D.position.set(o.x,o.y,o.z);D.rotation.set(o.a,o.b,0);D.scale.set(o.s,o.fly?o.s:o.s*.7,o.s);D.updateMatrix();scraps.setMatrixAt(i,D.matrix)}if(any)scraps.instanceMatrix.needsUpdate=true}
  // The closest few are drawn from the detailed models, the rest from light ones that look the same a few steps away.
  const HI=touch?2:5;
  function setModel(name,mesh){const kind=name.replace("-lite",""),lite=name!==kind;
    const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),m=mesh.material.clone();g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0);
    m.metalness=0;m.metalnessMap=null;m.envMapIntensity=kind==="bones"?1:kind==="pool"?.28:.6;if(kind!=="bones"){m.roughnessMap=null;m.roughness=kind==="pool"?.3:.38;m.color.set(kind==="pool"?0xd48a86:0xd8b4b0)}else m.color.setRGB(1.9,1.8,1.6);
    if(kind==="scrap"){scraps=new THREE.InstancedMesh(g,m,NC);scraps.count=0;scraps.visible=false;scraps.frustumCulled=false;scraps.receiveShadow=true;scene.add(scraps);return}const n=lite?N:HI,im=new THREE.InstancedMesh(g,m,n);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.castShadow=kind!=="pool"&&!touch;
    if(kind==="bones"){const show=new THREE.InstancedBufferAttribute(new Float32Array(n*2),2);show.setUsage(THREE.DynamicDrawUsage);g.setAttribute("show",show);im.userData.show=show;
      // show.x: how much has come through. show.y: limbs that were already shot off, one bit each.
      m.onBeforeCompile=s=>{s.vertexShader="attribute vec2 show;varying vec2 vShow;varying vec3 vAt;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvShow=show;vAt=position;");
        s.fragmentShader="varying vec2 vShow;varying vec3 vAt;\n"+NOISE+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
          float bits=floor(vShow.y+.5);bool off=(mod(bits,2.)>.5&&vAt.z<-.6)||(mod(floor(bits/2.),2.)>.5&&vAt.x<-.17&&vAt.z<.08)||(mod(floor(bits/4.),2.)>.5&&vAt.x>.17&&vAt.z<.08)||(mod(floor(bits/8.),2.)>.5&&vAt.x<0.&&vAt.z>.12)||(mod(floor(bits/16.),2.)>.5&&vAt.x>0.&&vAt.z>.12);
          float grain=rn(vAt*16.)*.65+rn(vAt*41.)*.35;if(off||grain>vShow.x*1.15)discard;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.012,.012),smoothstep(.35,.8,rn(vAt*7.+3.))*.34+(1.-vShow.x)*.4);`)};m.customProgramCacheKey=()=>"bones"}
    scene.add(im);im.visible=false;kinds[name]=im}
  // The raider's own material, able to eat itself away
  function rotting(mat){const u={value:0},was=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{was?.call(mat,s,r);s.uniforms.rot=u;s.vertexShader="varying vec3 vRot;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvRot=position;");
      s.fragmentShader="varying vec3 vRot;uniform float rot;\n"+NOISE+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        if(rot>0.){float k=rn(vRot*9.)*.6+rn(vRot*23.)*.4,e=rot*1.2-.06;if(k<e)discard;diffuseColor.rgb=mix(vec3(.34,.012,.01),diffuseColor.rgb*(1.-rot*.6),smoothstep(0.,.16,k-e));}`)};mat.customProgramCacheKey=()=>"rot";return u}
  function add(f,keep=false){if(!kinds.pool&&!kinds["pool-lite"])return;if(list.length>=N)list.shift();const lost=f.lost||{},q={f,keep,t:0,x:f.x,z:f.z,ry:0,turn:R(0,6.28),size:R(.95,1.2),pile:R(.27,.36),px:R(-.25,.25),pz:R(-.2,.2),bits:0};list.push(q);f.remains=q;return q}
  const BIT={head:1,armR:2,armL:4,legR:8,legL:16};
  function step(dt,eye,mark){
    stepScraps(dt,mark);let n=0;for(let i=list.length;i--;){const q=list[i];q.t+=dt;if(q.f){const f=q.f,r=f.rag;if(f.remains!==q||!r)q.f=null;else{const P=r.P;q.bits=Object.keys(f.lost).reduce((n,l)=>n|(BIT[l]||0),0);if(q.t<ROT.start){const hx=(P.hiL.x+P.hiR.x)/2,hz=(P.hiL.z+P.hiR.z)/2,cx=(P.shL.x+P.shR.x)/2,cz=(P.shL.z+P.shR.z)/2;q.x=hx*.55+cx*.45;q.z=hz*.55+cz*.45;q.ry=Math.atan2(hx-cx,hz-cz)}
          if(!q.keep&&q.t>ROT.start&&q.t<ROT.end&&Math.random()<dt*26)puff(q.x+R(-.6,.6),.25,q.z+R(-.6,.6),R(-.15,.15),R(.4,1),R(-.15,.15),.16,.7,R(.5,1),0x5a1512,.22)}}}
    if(!list.length){for(const k in kinds)kinds[k].visible=false;return}
    const used={},far=q=>eye?(q.x-eye.x)**2+(q.z-eye.z)**2:0,order=list.map(q=>[far(q),q]).filter(a=>a[0]<(touch?1200:4600)).sort((a,b)=>a[0]-b[0]);
    order.forEach(([d2,q],rank)=>{n=list.indexOf(q);const grow=.12+.88*ease((q.t-.35)/3.4),hi=rank<HI&&d2<230,put=(k,x,y,z,ry,s,sy)=>{const name=hi&&kinds[k]?k:kinds[k+"-lite"]?k+"-lite":k,m=kinds[name];if(!m)return null;const i=used[name]=(used[name]??-1)+1;if(i>=m.instanceMatrix.count)return null;D.position.set(x,y,z);D.rotation.set(0,ry,0);D.scale.set(s,sy,s);D.updateMatrix();m.setMatrixAt(i,D.matrix);return[m,i]};
      put("pool",q.x,.012+(n%30)*.0012,q.z,q.turn,q.t<.35?.0001:q.size*grow,.35+.45*grow);
      const c=Math.cos(q.ry),s=Math.sin(q.ry),g=ease((q.t-1.1)/2.6);if(g>0)put("pile",q.x+c*q.px+s*q.pz,.015,q.z-s*q.px+c*q.pz,q.turn*2,q.pile*g,q.pile*g*.72);
      if(!q.keep&&q.t>ROT.start-.25){const b=put("bones",q.x,.075,q.z,q.ry,.9,.9);b?.[0].userData.show.setXY(b[1],ease((q.t-ROT.start+.25)/(ROT.end-ROT.start-.1)),q.bits)}});
    for(const k in kinds){const m=kinds[k];m.count=Math.min(m.instanceMatrix.count,(used[k]??-1)+1);m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.userData.show)m.userData.show.needsUpdate=true}}
  return{setModel,rotting,paint,add,step,list,lay,guts,bodies,get scraps(){return bitsOf.filter(Boolean).length},clear(){list.length=0;for(const k in kinds)kinds[k].visible=false;while(bodies.length)bury(0);bitsOf.fill(null);si=0;if(scraps){scraps.count=0;scraps.visible=false}}};
}
