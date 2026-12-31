// What is left of a raider, with Blood on: a pool spreads under the body, the flesh eats away about four seconds after the
// fall, and bones are left lying in it. Each kind is one instanced draw. Townspeople and robots never leave any.
const NOISE=`float rh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5);}
float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export const ROT={start:3.5,end:5};
export function createRemains({THREE,scene,touch,puff}){
  const N=touch?4:9,D=new THREE.Object3D(),R=(a,b)=>a+Math.random()*(b-a),ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},list=[],kinds={};
  function setModel(kind,mesh){
    const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),m=mesh.material.clone();g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0);
    m.metalness=0;m.metalnessMap=null;m.envMapIntensity=kind==="bones"?1:kind==="pool"?.28:.6;if(kind!=="bones"){m.roughnessMap=null;m.roughness=kind==="pool"?.3:.38;m.color.set(kind==="pool"?0xd48a86:0xd8b4b0)}else m.color.setRGB(1.9,1.8,1.6);
    const im=new THREE.InstancedMesh(g,m,N);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.castShadow=kind!=="pool"&&!touch;
    if(kind==="bones"){const show=new THREE.InstancedBufferAttribute(new Float32Array(N*2),2);show.setUsage(THREE.DynamicDrawUsage);g.setAttribute("show",show);im.userData.show=show;
      // show.x: how much has come through. show.y: limbs that were already shot off, one bit each.
      m.onBeforeCompile=s=>{s.vertexShader="attribute vec2 show;varying vec2 vShow;varying vec3 vAt;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvShow=show;vAt=position;");
        s.fragmentShader="varying vec2 vShow;varying vec3 vAt;\n"+NOISE+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
          float bits=floor(vShow.y+.5);bool off=(mod(bits,2.)>.5&&vAt.z<-.6)||(mod(floor(bits/2.),2.)>.5&&vAt.x<-.17&&vAt.z<.08)||(mod(floor(bits/4.),2.)>.5&&vAt.x>.17&&vAt.z<.08)||(mod(floor(bits/8.),2.)>.5&&vAt.x<0.&&vAt.z>.12)||(mod(floor(bits/16.),2.)>.5&&vAt.x>0.&&vAt.z>.12);
          float grain=rn(vAt*16.)*.65+rn(vAt*41.)*.35;if(off||grain>vShow.x*1.15)discard;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.012,.012),smoothstep(.35,.8,rn(vAt*7.+3.))*.34+(1.-vShow.x)*.4);`)};m.customProgramCacheKey=()=>"bones"}
    scene.add(im);kinds[kind]=im}
  // The raider's own material, able to eat itself away
  function rotting(mat){const u={value:0},was=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{was?.call(mat,s,r);s.uniforms.rot=u;s.vertexShader="varying vec3 vRot;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvRot=position;");
      s.fragmentShader="varying vec3 vRot;uniform float rot;\n"+NOISE+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        if(rot>0.){float k=rn(vRot*9.)*.6+rn(vRot*23.)*.4,e=rot*1.2-.06;if(k<e)discard;diffuseColor.rgb=mix(vec3(.34,.012,.01),diffuseColor.rgb*(1.-rot*.6),smoothstep(0.,.16,k-e));}`)};mat.customProgramCacheKey=()=>"rot";return u}
  function add(f){if(!kinds.pool)return;if(list.length>=N)list.shift();const lost=f.lost||{},q={f,t:0,x:f.x,z:f.z,ry:0,turn:R(0,6.28),size:R(.95,1.2),pile:R(.27,.36),px:R(-.25,.25),pz:R(-.2,.2),bits:0};list.push(q);f.remains=q;return q}
  const BIT={head:1,armR:2,armL:4,legR:8,legL:16};
  function step(dt){
    let n=0;for(let i=list.length;i--;){const q=list[i];q.t+=dt;if(q.t>34)list.splice(i,1);else if(q.f){const f=q.f,r=f.rag;if(f.remains!==q||!r)q.f=null;else{const P=r.P;q.bits=Object.keys(f.lost).reduce((n,l)=>n|(BIT[l]||0),0);if(q.t<ROT.start){const hx=(P.hiL.x+P.hiR.x)/2,hz=(P.hiL.z+P.hiR.z)/2,cx=(P.shL.x+P.shR.x)/2,cz=(P.shL.z+P.shR.z)/2;q.x=hx*.55+cx*.45;q.z=hz*.55+cz*.45;q.ry=Math.atan2(hx-cx,hz-cz)}
          if(q.t>ROT.start&&q.t<ROT.end&&Math.random()<dt*26)puff(q.x+R(-.6,.6),.25,q.z+R(-.6,.6),R(-.15,.15),R(.4,1),R(-.15,.15),.16,.7,R(.5,1),0x5a1512,.22)}}}
    for(const k in kinds)kinds[k].count=list.length;if(!list.length){for(const k in kinds)kinds[k].visible=false;return}
    for(const q of list){const sink=Math.max(0,q.t-29)*.05,grow=.12+.88*ease((q.t-.35)/3.4),put=(k,x,y,z,ry,s,sy)=>{const m=kinds[k];if(!m)return;D.position.set(x,y,z);D.rotation.set(0,ry,0);D.scale.set(s,sy,s);D.updateMatrix();m.setMatrixAt(n,D.matrix)};
      put("pool",q.x,.012+n*.0012-sink,q.z,q.turn,q.t<.35?.0001:q.size*grow,.35+.45*grow);
      const c=Math.cos(q.ry),s=Math.sin(q.ry),g=ease((q.t-1.1)/2.6);put("pile",q.x+c*q.px+s*q.pz,.015-sink*3,q.z-s*q.px+c*q.pz,q.turn*2,Math.max(.0001,q.pile*g),Math.max(.0001,q.pile*g*.72));
      put("bones",q.x,.075-sink*2,q.z,q.ry,.9,.9);const b=kinds.bones?.userData.show;if(b)b.setXY(n,ease((q.t-ROT.start+.25)/(ROT.end-ROT.start-.1)),q.bits);n++}
    for(const k in kinds){kinds[k].visible=true;kinds[k].instanceMatrix.needsUpdate=true}if(kinds.bones)kinds.bones.userData.show.needsUpdate=true}
  return{setModel,rotting,add,step,list,clear(){list.length=0;for(const k in kinds)kinds[k].visible=false}};
}
