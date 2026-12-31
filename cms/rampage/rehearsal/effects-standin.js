// STAND-IN for the Impact Lab effects, written from its summary only. Swap this file for an adapter with
// the same shape: createEffects({THREE,scene,camera,reduced,random}) -> {cues,caps,cue(name,at),step(dt),stats(),dispose()}
// "at" is {x,y,z,size,to:{x,y,z}}. Pictures only: nothing here hits, hurts or aims at anything.
export const CUES=["footfall","charge","bolt","impact","heat","sparks","rubble","pulse","flyover"];
export function createEffects({THREE,scene,camera,reduced=false,random=Math.random}){
  const caps={particles:reduced?54:180,chunks:reduced?6:16,swarmGroups:reduced?4:8},R=(a,b)=>a+random()*(b-a),group=new THREE.Group(),V=()=>new THREE.Vector3();group.name="Rehearsal effects";scene.add(group);
  // Soft camera-facing puffs. Light (glow 1) adds; smoke and dust (glow 0) cover.
  const N=caps.particles,quad=new THREE.InstancedBufferGeometry();quad.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3]);
  const A={at:new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),tint:new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),mix:new THREE.InstancedBufferAttribute(new Float32Array(N*4),4)};for(const k in A){A[k].setUsage(THREE.DynamicDrawUsage);quad.setAttribute(k,A[k])}quad.instanceCount=0;
  const puffs=new THREE.Mesh(quad,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 at,tint,mix;varying vec2 q;varying vec4 c;varying vec4 m;varying float far;
      void main(){q=position.xy;c=tint;m=mix;vec4 v=viewMatrix*vec4(at.xyz,1.);float s=sin(mix.z),k=cos(mix.z);vec2 p=mat2(k,s,-s,k)*position.xy*vec2(1.,mix.w);v.xy+=p*at.w;far=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying vec4 c;varying vec4 m;varying float far;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(q);if(r>1.)discard;float soft=1.-smoothstep(0.,1.,r),t=n(q*2.4+m.y*17.)*.6+n(q*5.5+m.y*31.)*.4;
        float a=c.a*mix(smoothstep(.12,.75,soft*(.35+t*1.25)),soft*soft*(1.+2.2*soft*soft),m.x);vec3 col=c.rgb*mix(.62+.5*t+.18*q.y,1.,m.x);
        col=mix(col,vec3(.62,.68,.72),(1.-m.x)*clamp((far-28.)/260.,0.,.6));col+=vec3(1.,.9,.75)*m.x*smoothstep(.9,2.6,a)*1.4;gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*min(a,1.),clamp(a*(1.-m.x),0.,1.));
      }`}));puffs.frustumCulled=false;puffs.renderOrder=6;group.add(puffs);
  const live=[];
  function puff(x,y,z,o){if(live.length>=N)live.shift();live.push({x,y,z,vx:0,vy:0,vz:0,g:0,drag:1.6,size:1,grow:0,life:1,t:0,color:[1,1,1],a:1,glow:0,seed:random(),turn:R(-3,3),spin:R(-.6,.6),tall:1,...o})}
  // Tumbling debris
  const rock=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.5,0),new THREE.MeshStandardMaterial({roughness:.95,color:0xffffff}),caps.chunks);rock.frustumCulled=false;rock.count=0;rock.castShadow=!reduced;rock.setColorAt(0,new THREE.Color());group.add(rock);
  const rocks=[],D=new THREE.Object3D(),K=new THREE.Color();
  // Energy lines, rings and the flyover craft are a few reused meshes
  const line=()=>{const g=new THREE.CylinderGeometry(1,1,1,10,1,true).rotateX(Math.PI/2),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xffffff,fog:false}));m.visible=false;m.frustumCulled=false;group.add(m);return m};
  const lines=Array.from({length:reduced?2:5},()=>({core:line(),halo:line(),t:9,life:1}));
  const rings=Array.from({length:3},()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{u:{value:0},tint:{value:new THREE.Color()}},vertexShader:"varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 q;uniform float u;uniform vec3 tint;void main(){float r=length(q),w=.05+.10*(1.-u),b=smoothstep(u-w*2.,u,r)*(1.-smoothstep(u,u+w*.35,r)),spokes=.75+.25*sin(atan(q.y,q.x)*36.);gl_FragColor=vec4(tint*b*spokes*(1.-u)*(1.-u)*2.4,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}));m.visible=false;m.renderOrder=6;group.add(m);return{m,t:9,life:1,size:1}});
  const craftShape=()=>{ // an invented paper-dart silhouette, not a real aircraft
    const g=new THREE.BufferGeometry(),p=[[0,.1,3.4],[-2.6,-.1,-2],[-.7,.55,-1.5],[0,.7,-1.2],[.7,.55,-1.5],[2.6,-.1,-2],[0,-.35,-1.6]],f=[[0,1,2],[0,2,3],[0,3,4],[0,4,5],[0,6,1],[0,5,6],[1,6,2],[2,6,3],[3,6,4],[4,6,5]];g.setAttribute("position",new THREE.Float32BufferAttribute(f.flat().flatMap(i=>p[i]),3));g.computeVertexNormals();return g};
  const craftM=new THREE.MeshStandardMaterial({color:0x2b3440,metalness:.7,roughness:.35,emissive:0x0a3a55,side:THREE.DoubleSide}),shape=craftShape(),wing=[0,1,2].map(()=>{const m=new THREE.Mesh(shape,craftM);m.visible=false;m.frustumCulled=false;group.add(m);return m});let fly=null;
  const flash=scene.children.find(o=>o.isPointLight),count=Object.fromEntries(CUES.map(c=>[c,0]));
  const light=(at,n,color)=>{if(reduced||!flash)return;flash.position.set(at.x,at.y+1,at.z);flash.color.set(color);flash.intensity=Math.max(flash.intensity,n)};
  function zap(a,b,w,color,life){const l=lines.reduce((x,y)=>x.t/x.life>y.t/y.life?x:y);l.t=0;l.life=life;l.w=w;l.core.position.copy(a).lerp(b,.5);l.core.lookAt(b);l.len=a.distanceTo(b);l.halo.position.copy(l.core.position);l.halo.quaternion.copy(l.core.quaternion);l.halo.material.color.set(color);l.core.material.color.set(0xffffff).lerp(new THREE.Color(color),.25)}
  const CY=[.12,.75,1],AM=[1,.42,.10],RED=[1,.10,.04],few=n=>reduced?Math.ceil(n*.35):n;
  const act={
    footfall({x,y=0,z,size:s=1}){for(let i=0;i<few(9);i++){const a=i/few(9)*6.283+R(-.3,.3),v=R(1.6,3.4)*Math.sqrt(s);puff(x+Math.cos(a)*.3*s,y+.15*s,z+Math.sin(a)*.3*s,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R(.2,.9),size:.32*s,grow:.55*s,life:R(.7,1.3),color:[.30,.265,.225],a:.5,drag:2.6})}},
    charge({x,y,z,size:s=1}){for(let i=0;i<few(8);i++){const a=R(0,6.28),b=R(-1,1),r=R(.8,1.6)*s,c=Math.sqrt(1-b*b);puff(x+Math.cos(a)*c*r,y+b*r,z+Math.sin(a)*c*r,{vx:-Math.cos(a)*c*r*2.4,vy:-b*r*2.4,vz:-Math.sin(a)*c*r*2.4,size:.13*s,life:.4,color:RED,glow:1,a:1.4,drag:0})}puff(x,y,z,{size:.7*s,grow:.5*s,life:.42,color:RED,glow:1,a:1.1})},
    bolt({x,y,z,to,size:s=1}){const a=V().set(x,y,z),b=V().set(to.x,to.y,to.z);zap(a,b,.07*s,0xff3a1c,.22);puff(x,y,z,{size:1.1*s,life:.16,color:[1,.45,.22],glow:1,a:1.6});light({x,y,z},reduced?0:26,0xff5a30)},
    impact({x,y,z,size:s=1}){puff(x,y,z,{size:1.5*s,grow:3*s,life:.22,color:[1,.72,.42],glow:1,a:reduced?.6:1.5});for(let i=0;i<few(12);i++){const a=R(0,6.28),v=R(1,5)*s,u=R(.3,1);puff(x,y,z,{vx:Math.cos(a)*v,vy:u*v,vz:Math.sin(a)*v,size:R(.35,.8)*s,grow:1.1*s,life:R(.35,.75),color:[1,R(.25,.5),.07],glow:1,a:.75,drag:3})}for(let i=0;i<few(10);i++)puff(x+R(-.5,.5)*s,y+R(0,.6)*s,z+R(-.5,.5)*s,{vx:R(-1.4,1.4)*s,vy:R(1,2.8),vz:R(-1.4,1.4)*s,size:.7*s,grow:1.2*s,life:R(1.3,2.4),color:[.055,.052,.05],a:.7,drag:1.4});light({x,y,z},38*s,0xffa050)},
    heat({x,y,z,size:s=1}){for(let i=0;i<few(3);i++)puff(x+R(-.6,.6)*s,y+R(-.2,.4)*s,z+R(-.6,.6)*s,{vy:R(.8,1.9),vx:R(-.3,.3),size:.42*s,grow:.4*s,life:R(.7,1.4),color:random()<.5?AM:RED,glow:1,a:.32,drag:.4});puff(x,y,z,{vy:1.6,size:.6*s,grow:.8*s,life:1.8,color:[.05,.047,.045],a:.42})},
    sparks({x,y,z,size:s=1}){for(let i=0;i<few(16);i++){const a=R(0,6.28),v=R(3,9);puff(x,y,z,{vx:Math.cos(a)*v,vy:R(1,7),vz:Math.sin(a)*v,g:15,size:R(.045,.10)*s,life:R(.3,.8),color:random()<.6?[1,.72,.3]:CY,glow:1,a:2.2,drag:.5})}},
    rubble({x,y=.3,z,size:s=1}){for(let i=0;i<few(6);i++){if(rocks.length>=caps.chunks)rocks.shift();const a=R(0,6.28),v=R(2,5);rocks.push({x,y,z,vx:Math.cos(a)*v,vy:R(3,7),vz:Math.sin(a)*v,s:R(.16,.5)*s,rx:R(0,6),ry:R(0,6),wx:R(-8,8),wy:R(-8,8),t:0,c:[0x8d857a,0xa35f49,0x6f7276][i%3]})}act.footfall({x,y,z,size:s*1.2})},
    pulse({x,y=.1,z,size:s=1,tone="cyan"}){const r=rings.reduce((a,b)=>a.t/a.life>b.t/b.life?a:b);r.t=0;r.life=1.15;r.size=14*s;r.m.position.set(x,y+.12,z);r.m.material.uniforms.tint.value.setRGB(...(tone==="red"?RED:CY));puff(x,y+1,z,{size:3*s,grow:4*s,life:.35,color:tone==="red"?RED:CY,glow:1,a:reduced?.35:.8});light({x,y,z},30,tone==="red"?0xff4020:0x40c8ff)},
    flyover({x=0,z=0}){fly={t:0,x,z};for(const w of wing)w.visible=true},
  };
  function step(dt){
    let n=0;for(let i=live.length;i--;){const p=live[i];if((p.t+=dt)>=p.life){live.splice(i,1);continue}const d=Math.exp(-dt*p.drag);p.vx*=d;p.vz*=d;p.vy=p.vy*d-p.g*dt;p.x+=p.vx*dt;p.y=Math.max(.03,p.y+p.vy*dt);p.z+=p.vz*dt;p.turn+=p.spin*dt;p.size+=p.grow*dt}
    // far first, so near smoke covers far smoke
    const c=camera.position;live.sort((a,b)=>((b.x-c.x)**2+(b.y-c.y)**2+(b.z-c.z)**2)-((a.x-c.x)**2+(a.y-c.y)**2+(a.z-c.z)**2));
    for(const p of live){const u=p.t/p.life,fade=p.glow?1-u*u:Math.min(1,u*8)*(1-u);A.at.setXYZW(n,p.x,p.y,p.z,p.size);A.tint.setXYZW(n,...p.color,p.a*fade);A.mix.setXYZW(n,p.glow,p.seed,p.turn,p.tall);n++}
    quad.instanceCount=n;puffs.visible=n>0;for(const k in A)A[k].needsUpdate=true;
    for(let i=rocks.length;i--;){const r=rocks[i];r.t+=dt;if(r.t>4.5){rocks.splice(i,1);continue}r.vy-=17*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;r.rx+=r.wx*dt;r.ry+=r.wy*dt;const f=r.s*.4;if(r.y<f){r.y=f;r.vy=r.vy<-2?-r.vy*.32:0;r.vx*=.6;r.vz*=.6;r.wx*=.5;r.wy*=.5}}
    rocks.forEach((r,i)=>{D.position.set(r.x,r.y-Math.max(0,r.t-3.6)*.5,r.z);D.rotation.set(r.rx,r.ry,0);D.scale.set(r.s,r.s*.8,r.s*1.15);D.updateMatrix();rock.setMatrixAt(i,D.matrix);rock.setColorAt(i,K.set(r.c))});rock.count=rocks.length;rock.visible=rocks.length>0;rock.instanceMatrix.needsUpdate=true;if(rock.instanceColor)rock.instanceColor.needsUpdate=true;
    for(const l of lines){l.t+=dt;const u=l.t/l.life,on=u<1;l.core.visible=l.halo.visible=on;if(!on)continue;const w=l.w*(1-u*.7);l.core.scale.set(w*.4,w*.4,l.len);l.halo.scale.set(w*1.6,w*1.6,l.len);l.core.material.opacity=1-u;l.halo.material.opacity=.55*(1-u)}
    for(const r of rings){r.t+=dt;const u=r.t/r.life;r.m.visible=u<1;if(u<1){r.m.material.uniforms.u.value=1-(1-u)*(1-u);r.m.scale.setScalar(r.size)}}
    if(fly){fly.t+=dt;const u=fly.t/3.2,s=-190+u*400;wing.forEach((w,i)=>{const o=[0,-9,9][i],b=i?-9:0;w.position.set(fly.x+(s+b)*.86+o*.5,34+i*1.6+Math.sin(u*3.1)*5,fly.z-(s+b)*.5+o*.86);w.rotation.set(-.08,Math.atan2(.86,-.5),Math.sin(u*5+i)*.22,"YXZ");w.scale.setScalar(1.5);if(!reduced||i===0)puff(w.position.x-2,w.position.y,w.position.z+1.2,{size:.55,grow:.9,life:.9,color:CY,glow:1,a:.55,drag:0})});if(u>1){fly=null;for(const w of wing)w.visible=false}}
  }
  return{standin:true,cues:CUES,caps,cue(name,at={}){if(!act[name])throw new Error("Unknown cue "+name);count[name]++;act[name](at)},step,
    stats:()=>({particles:live.length,chunks:rocks.length,cues:{...count}}),
    clear(){live.length=rocks.length=0;fly=null;for(const w of wing)w.visible=false;for(const l of lines)l.t=9;for(const r of rings)r.t=9;step(0)},
    dispose(){scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}};
}
