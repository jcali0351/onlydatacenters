// What is left when something breaks. Masonry shatters into uneven lumps, boards snap into splinters, steel tears into bent sheets
// and rods. Everything that comes to rest is added to a height map of the ground, so a fallen building leaves a real heap:
// later pieces land on top, slide down its sides, and you climb over it.

// ------------------------------------------------------------ shapes. A solid is a list of flat polygons, cut down by planes.
const cube=()=>{const h=.5,v=[[-h,-h,-h],[h,-h,-h],[h,h,-h],[-h,h,-h],[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]];return[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]].map(f=>f.map(i=>v[i]))};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function cut(polys,n,d){const out=[],rim=[];for(const p of polys){const q=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],u=dot(a,n)-d,w=dot(b,n)-d;if(u<=0)q.push(a);if(u*w<0){const t=u/(u-w),m=[0,1,2].map(k=>a[k]+(b[k]-a[k])*t);q.push(m);rim.push(m)}}if(q.length>2)out.push(q)}
  if(rim.length>2){const c=[0,1,2].map(k=>rim.reduce((s,p)=>s+p[k],0)/rim.length),x=Math.abs(n[0])<.8?[1,0,0]:[0,1,0],u=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]],w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],ang=p=>{const q=[p[0]-c[0],p[1]-c[1],p[2]-c[2]];return Math.atan2(dot(q,w),dot(q,u))};const s=rim.sort((a,b)=>ang(a)-ang(b)).filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1],p[2]-a[i-1][2])>1e-4);if(s.length>2)out.push(s)}return out}
function solid(THREE,polys){const P=[],N=[];for(const p of polys){const[a,b,c]=p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);for(let i=1;i<p.length-1;i++)for(const v of[p[0],p[i],p[i+1]]){P.push(...v);N.push(...n)}}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));return g}
function lump(rnd,cuts){let p=cube();for(let i=0;i<cuts;i++){const a=rnd()*6.283,z=rnd()*2-1,r=Math.sqrt(1-z*z),n=[Math.cos(a)*r,z,Math.sin(a)*r];p=cut(p,n,(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2]))*.5*(.52+rnd()*.24))}return p}
// Long and thin along y, broken off at a slant at both ends, with a few points left standing.
function splinter(rnd){let p=cube();for(const s of[-1,1])for(let i=0;i<2;i++){const n=[(rnd()-.5)*1.7,s*.55,(rnd()-.5)*.5],l=Math.hypot(...n),m=n.map(v=>v/l);p=cut(p,m,Math.abs(m[1])*.5*(.8+rnd()*.15)+Math.abs(m[0])*.1)}return p}
function sheet(THREE,rnd){const g=new THREE.BoxGeometry(1,1,1,5,5,1).toNonIndexed(),P=g.attributes.position,a=2+rnd()*2,b=rnd()*6,c=.5+rnd();for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i);P.setZ(i,P.getZ(i)*.16+Math.sin(x*a+b)*.32*c*(y+.6)+Math.max(0,x-.2)*c*.9);P.setX(i,x+Math.sin(y*7+b)*.05)}g.deleteAttribute("uv");g.computeVertexNormals();return g}
function rod(THREE,rnd){const p=[0,1,2,3].map(i=>new THREE.Vector3((rnd()-.5)*(i%3?.34:.12),-.5+i/3,(rnd()-.5)*(i%3?.34:.12))),g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),7,.013,5).toNonIndexed();g.deleteAttribute("uv");return g}

export function createRubble({THREE,scene,mesh,paint,touch,puff,dust,C,bounds}){
  const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const Q=new THREE.Quaternion(),D=new THREE.Object3D(),E=new THREE.Euler(),K=new THREE.Color(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const k=touch?.28:1,pool=(g,n)=>{const m=mesh(Math.round(n*k),g);m.count=0;m.receiveShadow=true;m.castShadow=!touch;return{m,n:Math.round(n*k),b:[],at:0,moved:false}};
  const lumps=[4,5,6,7,6].map(n=>pool(solid(THREE,lump(rnd,n)),420)),planks=[0,1,2].map(()=>pool(solid(THREE,splinter(rnd)),260)),sheets=[0,1].map(()=>pool(sheet(THREE,rnd),130)),rods=[pool(rod(THREE,rnd),220)],all=[...lumps,...planks,...sheets,...rods];
  // ------------------------------------------------------------ the ground, one metre at a time
  const[X0,X1,Z0,Z1]=bounds,W=X1-X0,H=Z1-Z0,heap=new Float32Array(W*H),base=new Float32Array(W*H),cell=(x,z)=>Math.max(0,Math.min(H-1,Math.floor(z-Z0)))*W+Math.max(0,Math.min(W-1,Math.floor(x-X0)));
  for(const c of C){const top=c.y+c.hy;if(c.y-c.hy<.2&&top>.1&&top<.7&&c.hx*c.hz>.2)for(let a=Math.ceil(c.x-c.hx-.5);a<=c.x+c.hx-.5+.01;a++)for(let b=Math.ceil(c.z-c.hz-.5);b<=c.z+c.hz-.5+.01;b++){const i=cell(a+.5,b+.5);base[i]=Math.max(base[i],top)}}
  // The body of the heap: one low broken lump per metre, sunk into its neighbors, colored by what fell there.
  const MN=touch?900:4200,mound=new THREE.InstancedMesh(solid(THREE,lump(rnd,9)),new THREE.MeshStandardMaterial({roughness:.97,metalness:0}),MN),slot=new Map(),tint=new Map();mound.count=0;mound.frustumCulled=false;mound.receiveShadow=true;mound.castShadow=!touch;mound.setColorAt(0,K.set(0x777777));mound.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mound.material.onBeforeCompile=s=>{s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 vW;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 q=vW.xz+vW.y*.7;float g1=nn(q*5.),g2=nn(q*17.+3.),g3=step(.62,nn(q*9.+7.));diffuseColor.rgb*=.42+.5*g1+.42*g2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.13,.09)*(.6+g2),g3*.45);')};scene.add(mound);const dirtyCells=new Set();
  {const g=mound.geometry.attributes.position;const c=new Float32Array(g.count*3);for(let i=0;i<g.count;i+=3){const v=.68+rnd()*.5;for(let j=0;j<9;j++)c[i*3+j]=v}mound.geometry.setAttribute("color",new THREE.BufferAttribute(c,3));mound.material.vertexColors=true}
  function pile(x,z,v,color){let i=cell(x,z);for(let n=0;n<14;n++){let low=i,m=heap[i];for(const j of[i-1,i+1,i-W,i+W])if(j>=0&&j<heap.length&&heap[j]<m){m=heap[j];low=j}if(low===i||heap[i]+v-m<.5)break;i=low}
    heap[i]=Math.min(2.6,heap[i]+v);const t=tint.get(i);K.set(color).lerp(new THREE.Color(0x6f675d),.62);if(t)t.lerp(K,.2);else tint.set(i,K.clone());dirtyCells.add(i)}
  const ground=(x,z)=>{const i=cell(x,z);return base[i]+heap[i]};
  // Smooth enough to walk and drive on.
  function height(x,z){const u=x-X0-.5,w=z-Z0-.5,a=Math.max(0,Math.min(W-2,Math.floor(u))),b=Math.max(0,Math.min(H-2,Math.floor(w))),p=Math.max(0,Math.min(1,u-a)),q=Math.max(0,Math.min(1,w-b)),i=b*W+a;return((heap[i]*(1-p)+heap[i+1]*p)*(1-q)+(heap[i+W]*(1-p)+heap[i+W+1]*p)*q)*.92}
  // Something heavy rolls over it: pressed down, and pushed out to the sides.
  function crush(x,z,sx,sz,dt){const i=cell(x,z);if(heap[i]<.12)return;const v=Math.min(heap[i],heap[i]*dt*2.2);heap[i]-=v;dirtyCells.add(i);const j=cell(x+sx*1.6,z+sz*1.6);if(j!==i){heap[j]=Math.min(2.6,heap[j]+v*.55);if(!tint.has(j))tint.set(j,tint.get(i)?.clone()||new THREE.Color(0x8b8378));dirtyCells.add(j)}}
  function skin(){let n=0;for(const i of dirtyCells){dirtyCells.delete(i);let s=slot.get(i);const h=heap[i];if(s===undefined){if(h<.07||slot.size>=MN)continue;s=slot.size;slot.set(i,s);mound.count=slot.size;mound.setColorAt(s,tint.get(i)||K.set(0x8b8378))}else mound.setColorAt(s,tint.get(i));
      const a=(i*7919)%628/100,q=(i*104729)%100/100;D.position.set(X0+i%W+.5+(q-.5)*.3,base[i]+h*.36-.03,Z0+Math.floor(i/W)+.5+((q*7)%1-.5)*.3);D.rotation.set((q-.5)*.5,a,((q*3)%1-.5)*.5);D.scale.set(1.5+q*.45,Math.max(.12,h*1.2+.06),1.5+((q*5)%1)*.45);D.updateMatrix();mound.setMatrixAt(s,D.matrix);if(++n>60)break}
    if(n){mound.instanceMatrix.needsUpdate=true;mound.instanceColor.needsUpdate=true}}
  // ------------------------------------------------------------ pieces
  function piece(p,c,x,y,z,sx,sy,sz,vx,vy,vz,turn){const i=p.at;p.at=(p.at+1)%p.n;p.m.count=Math.max(p.m.count,i+1);paint(p.m,i,c,sx,sy,sz);const A=p.m.geometry.attributes;A.aOrig.needsUpdate=A.aSize.needsUpdate=p.m.instanceColor.needsUpdate=true;
    p.b[i]={x,y,z,sx,sy,sz,vx,vy,vz,c:c.color,q:new THREE.Quaternion().setFromEuler(turn||E.set(c.rx||0,0,c.rz||0)),ax:V(R(-1,1),R(-1,1),R(-1,1)).normalize(),w:R(1,7),r:Math.max(.05,Math.min(sx,sy,sz)*.42+.06*Math.max(sx,sy,sz)),rest:0,vol:p===rods[0]?0:sx*sy*sz*(sheets.includes(p)?.12:.5)}}
  // Split a block into uneven parts: always across its longest side, never quite in the middle.
  function split(sx,sy,sz,size,max){let a=[[0,0,0,sx,sy,sz]];while(a.length<max){let b=-1,m=size;a.forEach((q,i)=>{const l=Math.max(q[3],q[4],q[5]);if(l>m){m=l;b=i}});if(b<0)break;const q=a.splice(b,1)[0],k=q[3]>=q[4]&&q[3]>=q[5]?0:q[4]>=q[5]?1:2,t=R(.3,.7),l=q[3+k],u=[...q],w=[...q];u[3+k]=l*t;u[k]=q[k]-l*(1-t)/2;w[3+k]=l*(1-t);w[k]=q[k]+l*t/2;a.push(u,w)}return a}
  const any=a=>a[Math.random()*a.length|0],RAW={color:0x9a948a,kind:0},rust={color:0x4a3226,kind:0};
  function shatter(c,vx,vy,vz,far){const kind=c.kind,thin=Math.min(c.sx,c.sy,c.sz),wood=kind===2||kind===3||kind===0&&thin<.3,steel=kind===5||kind===7,set=wood?planks:steel?sheets:lumps;
    // a finished model is a shell, so its pieces are bits of wall and floor, not solid blocks
    if(c.mark&&!c.mark.whole){const n=touch||far?3:9;for(let i=0;i<n;i++){const a=R(.35,1.15),b=R(.25,.8),t=R(.14,.34),w=Math.random()<.22;piece(any(w?planks:lumps),{...c,kind:w?2:Math.random()<.4?1:c.kind,color:w?0x7a5c3e:c.color},c.x+R(-.45,.45)*c.sx,c.y+R(-.45,.45)*c.sy,c.z+R(-.45,.45)*c.sz,w?.16:a,w?a*1.8:t,w?.06:b,vx*R(.5,1.1)+R(-2,2),vy+R(-.4,3),vz*R(.5,1.1)+R(-2,2),E.set(R(6),R(6),R(6)))}if(!touch&&!far&&Math.random()<.4){const l=R(1.2,2.4);piece(rods[0],{...rust,x:c.x,y:c.y,z:c.z},c.x,c.y,c.z,l,l,l,vx,vy+R(0,2),vz,E.set(R(-1,1),R(6),R(-1,1)))}
      pile(c.x+R(-.5,.5)*c.sx,c.z+R(-.5,.5)*c.sz,far?.5:.22,c.color);return}
    const parts=split(c.sx,c.sy,c.sz,(touch?1.9:wood?1:.82)*(far?1.6:1),touch||far?3:wood?7:8);
    for(const[a,b,d,w,h,e]of parts){const x=c.x+a,y=c.y+b,z=c.z+d,s=[vx*R(.7,1.15)+a*R(.5,2)+R(-1,1),vy+R(-.4,1.8),vz*R(.7,1.15)+d*R(.5,2)+R(-1,1)];
      if(wood){ // boards run along the longest side of the piece
        const l=Math.max(w,h,e)*1.12,t=Math.min(w,h,e),m=w+h+e-l/1.12-t,n=far?1:Math.max(1,Math.min(3,Math.round(m/.34)));for(let i=0;i<n;i++)piece(any(planks),c,x+R(-.1,.1),y+R(-.1,.1),z+R(-.1,.1),m/n*R(.75,1),l*R(.7,1),Math.max(.035,t*.5),s[0]+R(-1,1),s[1]+R(0,1),s[2]+R(-1,1),E.set(R(-.3,.3),w===Math.max(w,h,e)?0:1.57,h===Math.max(w,h,e)?R(-.2,.2):1.57))}
      else if(steel)piece(any(sheets),c,x,y,z,Math.max(w,e)*1.02,h*1.02,Math.max(.3,Math.min(w,e)),...s,E.set(0,e>w?1.57:0,0));
      else piece(any(lumps),c,x,y,z,w*1.06,h*1.06,e*1.06,...s)}
    if(touch||far)return;
    // crumbs, and the steel that was inside
    if(!wood){const n=steel?2:kind===1?7:5;for(let i=0;i<n;i++){const q=R(.07,.2);piece(any(lumps),Math.random()<.5&&!steel?{...RAW,x:c.x,y:c.y,z:c.z}:c,c.x+R(-.5,.5)*c.sx,c.y+R(-.5,.5)*c.sy,c.z+R(-.5,.5)*c.sz,kind===1?.21:q*R(1,1.6),kind===1?.07:q,kind===1?.1:q*R(.7,1.3),vx*1.3+R(-3,3),vy+R(0,4),vz*1.3+R(-3,3))}
      if((kind===6||kind===5||kind===0)&&Math.random()<.45){const l=R(1.1,2.3);piece(rods[0],{...rust,x:c.x,y:c.y,z:c.z},c.x,c.y,c.z,l,l,l,vx+R(-1,1),vy+R(0,2),vz+R(-1,1),E.set(R(-1,1),R(6),R(-1,1)))}}}
  function step(dt,plow){for(const p of all){p.moved=false;for(let i=0;i<p.m.count;i++){const b=p.b[i];if(!b)continue;
      if(plow&&b.rest>.1){const dx=b.x-plow.x,dz=b.z-plow.z,f=dx*plow.s+dz*plow.c,sd=dx*plow.c-dz*plow.s;if(f>0&&f<plow.l&&Math.abs(sd)<plow.w&&b.y<2.4+(plow.y||0)){b.rest=0;const k=plow.v*R(.7,1.15);b.vx=plow.s*k+plow.c*sd*.9;b.vz=plow.c*k-plow.s*sd*.9;b.vy=R(.4,2.2);b.w=R(1,5)}}
      if(b.rest>.4)continue;p.moved=true;b.vy-=19*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const g=ground(b.x,b.z)*.9;
      if(b.y<g+b.r){if(b.vy<-7&&Math.random()<.14)dust(b.x,g+.1,b.z,1,.8);b.y=b.y<g-.4?g+b.r:Math.max(b.y,g+b.r*.9);b.vy=b.vy<-2?-b.vy*R(.12,.3):0;
        const i=cell(b.x,b.z),gx=(heap[i-1]||0)-(heap[i+1]||0),gz=(heap[i-W]||0)-(heap[i+W]||0),fr=Math.exp(-dt*7);b.vx=b.vx*fr+gx*dt*7;b.vz=b.vz*fr+gz*dt*7;b.w*=Math.exp(-dt*6);
        if(Math.abs(b.vy)<.5&&b.vx*b.vx+b.vz*b.vz<.12){b.rest+=dt;if(b.rest>.4&&b.vol){pile(b.x,b.z,Math.min(.5,b.vol),b.c);b.vol=0;b.y=Math.max(b.y,ground(b.x,b.z)*.9+b.r*.45)}}else b.rest=0}
      if(b.w>.05)b.q.premultiply(Q.setFromAxisAngle(b.ax,b.w*dt));D.position.set(b.x,b.y,b.z);D.quaternion.copy(b.q);D.scale.set(b.sx,b.sy,b.sz);D.updateMatrix();p.m.setMatrixAt(i,D.matrix)}
    if(p.moved)p.m.instanceMatrix.needsUpdate=true}if(dirtyCells.size)skin()}
  // A building coming down pushes its air out along the street, and hangs over the place afterwards.
  function cloud(x,z,wide){const n=touch?16:44;for(let i=0;i<n;i++){const a=i/n*6.283+R(.15),s=R(6,12),q=wide*.4;puff(x+Math.cos(a)*q,R(.4,1.6),z+Math.sin(a)*q,Math.cos(a)*s,R(.1,1),Math.sin(a)*s,R(1,1.9),R(1.5,2.6),R(2,3.8),any([0xa79c8b,0x8f8677,0xb8ad9a]),R(.22,.38))}for(let i=0;i<n/2;i++)puff(x+R(-wide,wide)*.5,R(1,6),z+R(-wide,wide)*.5,R(-.6,.6),R(.5,1.8),R(-.6,.6),R(2,3.4),1.1,R(4,8),any([0x9b9182,0x82796c]),R(.14,.24))}
  function clear(){for(const p of all){p.b.length=0;p.at=p.m.count=0}heap.fill(0);slot.clear();tint.clear();dirtyCells.clear();mound.count=0}
  return{shatter,piece:(c,...a)=>piece(any(sheets),c,...a),step,cloud,clear,height,crush,pile,heap,mound,all,get count(){return all.reduce((n,p)=>n+p.m.count,0)}};
}
