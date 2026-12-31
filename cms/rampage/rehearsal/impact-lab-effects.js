// Draws the Impact Lab's nine cues in the game's 3D town. The numbers come from impact-lab-model.js; this file is new.
// createEffects({THREE,scene,camera,reduced,seed}) -> {cues,caps,cue(name,{x,y,z,size,share}),step(dt),stats(),clear(),dispose()}
// Pictures only: nothing here hits, hurts, moves or aims at anything.
import {createModel,CUES,LAB_SEED,smooth} from "./impact-lab-model.js";
export const NAMES=Object.keys(CUES);
const M=.05,GAP=.34; // metres per lab stage unit; shortest time between two glows, so never more than three a second
export function createEffects({THREE,scene,camera,reduced=false,seed=LAB_SEED}){
  const model=createModel({reduced,seed}),caps={particles:model.limits.particles,chunks:model.limits.chunks,swarm:model.limits.swarm},group=new THREE.Group(),K=new THREE.Color(),D=new THREE.Object3D(),X=new THREE.Vector3(),Y=new THREE.Vector3();group.name="Rehearsal effects";scene.add(group);
  const palette=new Map(),rgb=h=>{if(!palette.has(h)){const c=new THREE.Color(h);palette.set(h,[c.r,c.g,c.b])}return palette.get(h)},deep=h=>{const k="d"+h;if(!palette.has(k)){const c=new THREE.Color(h),m=Math.max(c.r,c.g,c.b);palette.set(k,[c.r,c.g,c.b].map(v=>Math.pow(v/m,2.1)*.8))}return palette.get(k)};
  // "deep" is the same hue, richer: added light on a sunlit street turns pale colours white.
  // One draw for every mote, spark, shard, dust puff and glow
  const GLOWS=reduced?2:4,N=caps.particles+GLOWS+3,quad=new THREE.InstancedBufferGeometry();quad.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3]);
  const A={at:4,tint:4,mix:4};for(const k in A){A[k]=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);A[k].setUsage(THREE.DynamicDrawUsage);quad.setAttribute(k,A[k])}quad.instanceCount=0;
  const motes=new THREE.Mesh(quad,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 at,tint,mix;varying vec2 q;varying vec4 c;varying vec4 m;varying float far;
      void main(){q=position.xy;c=tint;m=mix;vec4 v=viewMatrix*vec4(at.xyz,1.);float s=sin(mix.z),k=cos(mix.z);v.xy+=mat2(k,s,-s,k)*(position.xy*vec2(1.,mix.w))*at.w;far=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying vec4 c;varying vec4 m;varying float far;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(q);if(r>1.)discard;float a;vec3 col;
        if(m.x>.5){float s=1.-smoothstep(0.,1.,r);a=c.a*s*s*(1.+2.2*s*s);col=c.rgb*(1.+.5*smoothstep(1.,2.5,a));}
        else{float s=1.-smoothstep(0.,1.,r),t=n(q*2.4+m.y*17.)*.6+n(q*5.5+m.y*31.)*.4;a=c.a*smoothstep(.12,.75,s*(.35+t*1.25));col=mix(c.rgb*(.62+.5*t+.18*q.y),vec3(.62,.68,.72),clamp((far-28.)/260.,0.,.6));}
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*min(a,1.),clamp(a*(1.-m.x),0.,1.));
      }`}));motes.frustumCulled=false;motes.renderOrder=6;group.add(motes);
  // Facade tiles: broken slabs with a pale edge
  const slab=new THREE.BoxGeometry(1,1,.22,2,2,1),sp=slab.attributes.position;for(let i=0;i<sp.count;i++){const x=sp.getX(i),y=sp.getY(i),j=Math.sin(Math.round(x*2)*12.9+Math.round(y*2)*78.2)*.17;sp.setXY(i,x+j*Math.sign(y||1),y-j*.8)}slab.computeVertexNormals();
  const tiles=new THREE.InstancedMesh(slab,new THREE.MeshStandardMaterial({roughness:.82}),caps.chunks);tiles.frustumCulled=false;tiles.count=0;tiles.castShadow=!reduced;tiles.setColorAt(0,K);group.add(tiles);
  // Floor rings and marks
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide},tail="\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}";
  const flat=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),discs=Array.from({length:reduced?3:6},()=>{const m=new THREE.Mesh(flat,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{u:{value:0},a:{value:0},mark:{value:0},tint:{value:new THREE.Color()}},vertexShader:"varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 q;uniform float u,a,mark;uniform vec3 tint;void main(){float r=length(q),g=atan(q.y,q.x),line=smoothstep(.86,.95,r)*(1.-smoothstep(.96,1.,r)),haze=smoothstep(.35,.95,r)*(1.-smoothstep(.95,1.,r))*.22,cracks=pow(abs(sin(g*7.+sin(g*3.)*1.7)),26.)*(1.-smoothstep(.1,.75,r))*mark,inner=smoothstep(.30,.33,r)*(1.-smoothstep(.34,.37,r))*mark;gl_FragColor=vec4(tint*(line*(.7+.3*sin(g*36.))*1.5+haze+inner*.8+cracks*.35)*a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.a=mark*a*.55*(1.-smoothstep(.15,.6,r));}"}));m.visible=false;m.renderOrder=5;group.add(m);return m});
  // Plasma lattice: the lab's turning helix, given height
  const strands=reduced?2:4,helix=new THREE.Group();for(let j=0;j<strands;j++){const pts=Array.from({length:35},(_,i)=>{const v=i/34,a=v*Math.PI*2+j*1.8,r=(12+82*v)*M;return new THREE.Vector3(Math.cos(a)*r,(v-.35)*2.6*Math.sin(j*1.9+1),Math.sin(a)*r)});helix.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),44,.028,5),new THREE.MeshBasicMaterial({...add,color:j%2?"#3d7dff":"#18c8f0",fog:false})))}helix.visible=false;group.add(helix);
  // Thermal veil: rising ribbons that follow the lab's wave
  const rows=reduced?3:6,v=[],jj=[],ix=[];for(let j=0;j<rows;j++)for(let i=0;i<32;i++){for(const e of[-1,1]){v.push(i/31,e,0);jj.push(j)}if(i<31){const b=(j*32+i)*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}const rg=new THREE.BufferGeometry();rg.setAttribute("position",new THREE.Float32BufferAttribute(v,3));rg.setAttribute("j",new THREE.Float32BufferAttribute(jj,1));rg.setIndex(ix);
  const veilShape=rg,veils=Array.from({length:2},()=>{const m=new THREE.Mesh(veilShape,new THREE.ShaderMaterial({...add,uniforms:{t:{value:0},a:{value:0},s:{value:1}},vertexShader:"attribute float j;varying float e,w,k;uniform float t,s;void main(){float u=position.x;e=position.y;k=mod(j,2.);w=sin(u*3.14159);vec3 p=vec3((u-.5)*186.,j*10.+38.*w+sin(u*7.+t*5.+j)*6.+t*14.,sin(j*2.4+u*4.)*26.)*.05*s;vec4 q=modelViewMatrix*vec4(p,1.);q.y+=e*(.09+.05*j)*s;gl_Position=projectionMatrix*q;}",fragmentShader:"varying float e,w,k;uniform float a;void main(){float s=1.-e*e;gl_FragColor=vec4(mix(vec3(.9,.13,.02),vec3(1.,.34,.06),k)*s*s*w*a*.95,1.);"+tail}));m.visible=false;m.frustumCulled=false;m.renderOrder=6;m.t=9;group.add(m);return m});
  // Sky transition: an invented glider, not a real aircraft
  const gp=[[0,.1,3.4],[-2.6,-.1,-2],[-.7,.55,-1.5],[0,.7,-1.2],[.7,.55,-1.5],[2.6,-.1,-2],[0,-.35,-1.6]],gf=[[0,1,2],[0,2,3],[0,3,4],[0,4,5],[0,6,1],[0,5,6],[1,6,2],[2,6,3],[3,6,4],[4,6,5]],gg=new THREE.BufferGeometry();gg.setAttribute("position",new THREE.Float32BufferAttribute(gf.flat().flatMap(i=>gp[i]),3));gg.computeVertexNormals();
  const gm=new THREE.MeshStandardMaterial({color:0x76a1b5,metalness:.55,roughness:.32,emissive:0x1d4254,side:THREE.DoubleSide}),wing=Array.from({length:reduced?1:3},()=>{const m=new THREE.Mesh(gg,gm);m.visible=false;m.frustumCulled=false;group.add(m);return m});let fly=null,lattice=null;
  const glows=[];let time=0,lastGlow=-9;const starts=[],count=Object.fromEntries(NAMES.map(c=>[c,0]));
  // Soft light behind a cue. [radius, strength] are the lab's own.
  const LIGHT={plasma:[105,.6],thermal:[105,.3],flux:[55,.42],spider:[108,.25],flyover:[145,.32],impact:[60,.35],collapse:[40,.3],swarm:[50,.25]};
  function glow(name,at){const g=LIGHT[name];if(!g||time-lastGlow<GAP)return;lastGlow=time;starts.push(time);if(starts.length>400)starts.shift();if(glows.length>=GLOWS)glows.shift();glows.push({name,at,age:0,life:name==="impact"||name==="collapse"?.6:CUES[name].life,r:g[0]*M*at.size,a:g[1]*(reduced?.5:1),color:deep(CUES[name].color)})}
  function cue(name,{x=0,y=0,z=0,size=1,share=1,floor=0,quiet=false}={}){
    if(!CUES[name])throw new Error("Unknown cue "+name);count[name]++;const at={x,y,z,size,floor,anchor:CUES[name].anchor};model.cue(name,at,share);if(!quiet)glow(name,at);
    if(name==="plasma")lattice={age:0,at};if(name==="thermal"){const m=veils.reduce((a,b)=>a.t>b.t?a:b);m.t=0;m.position.set(x,y,z);m.material.uniforms.s.value=size;m.rotation.y=model.particles.length*.7}
    if(name==="flyover"){fly={age:0,at};for(const w of wing)w.visible=true}return true}
  let n=0;const put=(x,y,z,s,c,a,glowing,seed,turn,tall)=>{A.at.setXYZW(n,x,y,z,s);A.tint.setXYZW(n,c[0],c[1],c[2],a);A.mix.setXYZW(n,glowing,seed,turn,tall);n++};
  function step(dt){
    time+=dt;model.step(dt);n=0;const e=camera.matrixWorld.elements,c=camera.position;X.set(e[0],e[1],e[2]);Y.set(e[4],e[5],e[6]);
    // The lab is flat. Each mote keeps its lab path but gets its own compass direction, so a burst has depth.
    const list=model.particles;for(const p of list){const f=p.id*2.39996,s=M*p.at.size;p.ca??=Math.cos(f);p.sa??=Math.sin(f);const h=(p.x-p.at.anchor[0])*s;p.wx=p.at.x+h*p.ca;p.wz=p.at.z+h*p.sa;p.wy=Math.max(p.at.floor+.03,p.at.y-(p.y-p.at.anchor[1])*s);p.far=(p.wx-c.x)**2+(p.wy-c.y)**2+(p.wz-c.z)**2}
    for(let i=glows.length;i--;){const g=glows[i];g.age+=dt;const u=g.age/g.life;if(u>=1){glows.splice(i,1);continue}let a=g.a*(1-u),r=g.r*(1+.35*u);if(g.name==="flux"){const k=Math.max(0,Math.sin(g.age*11));a=g.a*(.25+.75*k)*(1-u);r=g.r*(1+.4*k)}if(g.name==="flyover")a=g.a*Math.max(0,1-Math.abs(g.age-1.45)/.5);put(g.at.x,g.at.y,g.at.z,r,g.color,a*.55*smooth(g.age/.12),1,0,0,1)}
    for(const p of[...list].sort((a,b)=>b.far-a.far)){const a=1-p.age/p.life,s=M*p.at.size,k=p.size*(.55+.45*a)*s,col=rgb(p.color),lit=deep(p.color),hot=p.kind==="dust"&&p.color==="#ffb36b";
      if(p.kind==="dust")hot?put(p.wx,p.wy,p.wz,k*4.2*(1+p.age*.5),[1,.17+.16*a,.025],a*.26,1,0,0,1):put(p.wx,p.wy,p.wz,k*4.4*(1+p.age*.7),[col[0]*.62,col[1]*.56,col[2]*.5],Math.min(1,p.age*9)*a*.5,0,(p.id%97)/97,p.id,.8);
      else if(p.kind==="spark"||p.kind==="flux"){const vh=p.vx*s,vx=vh*p.ca,vz=vh*p.sa,vy=-p.vy*s,l=k*1.5+Math.hypot(vh,vy)*.085;put(p.wx,p.wy,p.wz,l,lit,a*1.5,1,0,Math.atan2(vx*Y.x+vy*Y.y+vz*Y.z,vx*X.x+vy*X.y+vz*X.z),Math.min(1,k*.62/l))}
      else if(p.kind==="glass")put(p.wx,p.wy,p.wz,k*1.5,lit,a*1.5*(.45+.55*Math.abs(Math.sin(p.id+p.age*(reduced?1:5)))),1,0,.8,.45);
      else put(p.wx,p.wy,p.wz,k*1.35,lit,a*1.15,1,0,0,1)}
    // facade tiles tumble along the lab's arc, land, rest, then sink away
    let q=0;for(const t of model.chunks){const u=smooth(t.age/t.duration),s=M*t.at.size,f=t.id*2.39996,x0=(t.x-854)*s*.6,x1=(t.fx-820)*s*.75,h=x0+(x1-x0)*u,y0=Math.max(t.at.floor+.3,t.at.y-(t.y-193)*s*.6),rest=t.at.floor+.09*t.at.size,sink=Math.max(0,t.age-t.duration-2.6)*.6;D.position.set(t.at.x+h*Math.cos(f),y0+(rest-y0)*u+Math.sin(Math.PI*u)*t.arc*s-sink,t.at.z+h*Math.sin(f));D.rotation.set(-Math.PI/2*u,t.angle*u*2+f,t.angle*u*1.5,"YXZ");D.scale.set(t.w*s*.42,t.h*s*.42,Math.min(t.w,t.h)*s*.45);D.updateMatrix();tiles.setMatrixAt(q,D.matrix);tiles.setColorAt(q,K.set(t.color).lerp(new THREE.Color(0x8b7f70),(t.id%3)*.32));q++}
    tiles.count=q;tiles.visible=q>0;tiles.instanceMatrix.needsUpdate=true;if(tiles.instanceColor)tiles.instanceColor.needsUpdate=true;
    const show=model.rings.slice(-discs.length);discs.forEach((m,i)=>{const r=show[i];m.visible=!!r;if(!r)return;const u=r.age/r.life,w=m.material.uniforms;m.position.set(r.at.x,r.at.floor+.13+i*.004,r.at.z);m.scale.setScalar((12+r.radius*smooth(Math.min(1,r.age/1.1)*.5+u*.5))*M*r.at.size);w.u.value=u;w.a.value=(1-u)*.7;w.mark.value=r.kind==="mark"?1:0;w.tint.value.set(r.color)});
    helix.visible=!!lattice;if(lattice){lattice.age+=dt;const u=lattice.age/1.6;if(u>=1){lattice=null;helix.visible=false}else{helix.position.set(lattice.at.x,lattice.at.y,lattice.at.z);helix.rotation.y=-lattice.age*3;helix.scale.setScalar(lattice.at.size*(94+32*lattice.age)/94);for(const m of helix.children)m.material.opacity=.75*(1-u)}}
    for(const m of veils){m.t+=dt;const u=m.t/2.2;m.visible=u<1;if(u<1){m.material.uniforms.t.value=m.t*(reduced?.4:1);m.material.uniforms.a.value=(1-u)*.68*smooth(m.t/.2)}}
    if(fly){fly.age+=dt;const u=fly.age/2.7,s=-150+smooth(u)*330;wing.forEach((w,i)=>{const o=[0,-9,9][i],b=i?-9:0;w.position.set(fly.at.x+(s+b)*.86+o*.5,34+i*1.6-Math.sin(Math.PI*u)*4,fly.at.z-(s+b)*.5+o*.86);w.rotation.set(-.08,Math.atan2(.86,-.5),Math.sin(u*5+i)*.2,"YXZ");w.scale.setScalar(1.5);if(u<1)put(w.position.x-4,w.position.y+.2,w.position.z+2.3,1.5,deep("#b6eaff"),.4,1,0,Math.atan2(X.z*-.5+Y.z*0,1),.28)});if(u>=1){fly=null;for(const w of wing)w.visible=false}}
    quad.instanceCount=n;motes.visible=n>0;for(const k in A)A[k].needsUpdate=true;
  }
  return{source:"Impact Lab TD-FX-01 (ported)",cues:NAMES,caps,cue,step,stats:()=>({particles:model.particles.length,chunks:model.chunks.length,rings:model.rings.length,glows:glows.length,cues:{...count}}),glowStarts:()=>[...starts],
    clear(){model.clear();glows.length=0;fly=lattice=null;for(const w of wing)w.visible=false;for(const m of veils)m.t=9;step(0)},
    dispose(){scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}};
}
