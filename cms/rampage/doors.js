// Every building opens. Walk up to a door and it swings (or, on shops and data halls, slides) out of your way, and shuts
// behind you. Two kinds: the built houses, shops and halls, whose door is a pair of ordinary pieces in the wall, and the
// finished models, whose own door leaves were cut free of the model so they can turn on their hinges.

// The room behind each model's door: left, right, back, front, height, and what it is furnished as.
export const ROOMS={
  barn:[-5.4,5.4,-7.8,7.7,4.4,"barn"],church:[-3.7,3.7,-5.7,5.75,4.6,"church"],civic:[-6.4,6.4,-7.2,.85,3.6,"civic"],
  diner:[-7.4,7.4,-6.6,4.2,2.9,"diner"],firehouse:[-7,7,-5.6,2.85,3.5,"garage"],hardware:[-4.4,4.4,-4.9,1.9,3,"store"],
  office:[-6.2,6.2,-5.3,4.9,2.9,"office"],station:[-5.6,5.6,-7.8,-2.25,2.8,"store"],theater:[-5.1,5.1,-5.9,2.4,3.6,"theater"],
  giga:[-16.4,16.4,-5.9,4.9,4.4,"servers"],hq:[-11,11,-6.2,5.5,4,"servers"]};
const RED=0x5b2f1f;

// Doors that share a frame open together: the two halves of a double door are one opening.
export function openings(L){const a=[];for(const d of L.doors){const g=a.find(g=>Math.abs(g.x1-d[0])<.02&&Math.abs(g.z-d[4])<.1);if(g){g.x1=d[1];g.leaves.push(d)}else a.push({x0:d[0],x1:d[1],y0:d[2],y1:d[3],z:d[4],leaves:[d]})}return a}

// The inside of a finished model, made of the same breakable pieces as everything else. box(x,y,z,w,h,d,color,kind) is in the model's own space.
export function furnish(name,L,box,K,lean){
  const[x0,x1,zb,zf,h,use]=ROOMS[name],doors=openings(L),y=doors[0].y0,w=x1-x0,d=zf-zb,cx=(x0+x1)/2,cz=(zb+zf)/2;
  const tone={barn:[0x9b7a50,0x7d5a38],church:[0xe9e2d0,0x8a6238],civic:[0xe6dfcc,0xa9a297],diner:[0xe8dcc0,0xb9b2a4],garage:[0xc9ccc9,0x85898a],store:[0xdcd8ca,0x9a9080],office:[0xe4e6e4,0x5e6a74],theater:[0x6b2a2c,0x4a2024],servers:name==="hq"?[0x1b1d21,0x24262b]:[0xe9eef2,0x8d979e]}[use];
  const grid=(len,p)=>Math.max(1,Math.round(len/p)),P=lean?3.4:2.3;
  {const n=grid(w,P),m=grid(d,P);for(let i=0;i<n;i++)for(let j=0;j<m;j++){box(x0+w/n*(i+.5),y-.06,zb+d/m*(j+.5),w/n,.12,d/m,tone[1],K.plain);box(x0+w/n*(i+.5),y+h+.06,zb+d/m*(j+.5),w/n,.12,d/m,0xe8e6df,K.plain)}}
  const rows=h>3.8?3:2,rh=h/rows;
  const run=(len,put)=>{const n=grid(len,P);for(let i=0;i<n;i++)for(let j=0;j<rows;j++)put(-len/2+len/n*(i+.5),y+rh*(j+.5),len/n)};
  run(d,(u,v,s)=>{box(x0,v,cz+u,.12,rh,s,tone[0],K.plain);box(x1,v,cz+u,.12,rh,s,tone[0],K.plain)});run(w,(u,v,s)=>box(cx+u,v,zb,s,rh,.12,tone[0],K.plain));
  // the wall with the doorways in it
  let at=x0;for(const o of[...doors].sort((a,b)=>a.x0-b.x0)){const g=o.x0-at-.06;if(g>.15){const n=grid(g,P);for(let i=0;i<n;i++)for(let j=0;j<rows;j++)box(at+g/n*(i+.5),y+rh*(j+.5),zf,g/n,rh,.12,tone[0],K.plain)}const top=y+h-o.y1;if(top>.1)box((o.x0+o.x1)/2,o.y1+top/2,zf,o.x1-o.x0+.12,top,.12,tone[0],K.plain);at=o.x1+.06}
  {const g=x1-at;if(g>.15){const n=grid(g,P);for(let i=0;i<n;i++)for(let j=0;j<rows;j++)box(at+g/n*(i+.5),y+rh*(j+.5),zf,g/n,rh,.12,tone[0],K.plain)}}
  // what is in it. aisle: keep clear of the doorways
  const clear=(x,r=.9)=>doors.every(o=>x+r<o.x0-.1||x-r>o.x1+.1),wood=0x7a5233,put=(x,b,z,a,c,e,col,k=K.plain)=>box(x,y+b+c/2,z,a,c,e,col,k);
  if(use==="church"){for(let r=0;r<(lean?4:6);r++)for(const s of[-1,1]){const z=zf-2.6-r*1.25;put(s*2.1,0,z,2.3,.46,.5,wood);put(s*2.1,.46,z+.24,2.3,.5,.08,wood)}put(0,0,zb+1.5,1.7,1,.8,0xe6dcc6);put(0,0,zb+.5,5.6,.24,1.1,0x9a7044);put(0,1.7,zb+.16,.16,1.9,.1,0xc9a24a);put(0,2.75,zb+.16,.95,.16,.1,0xc9a24a)}
  if(use==="theater")for(let r=0;r<(lean?3:5);r++)for(const s of[-1,1])for(let i=0;i<(lean?2:3);i++){const x=s*(1.5+i*1.15),z=zf-2.6-r*1.05;put(x,0,z,.95,.45,.5,0xa5262a);put(x,.45,z+.24,.95,.55,.1,0x8c1f23)}
  if(use==="theater"){put(0,0,zb+.8,w-1,.6,1.3,0x3a2a20);put(0,1.05,zb+.14,7,2.1,.08,0xf4f4ee)}
  if(use==="barn"){for(const[a,b,n]of[[-4,-6.4,2],[-4,-4.9,1],[4,-6.4,2],[4,-4.8,2],[4,-3.2,1],[-4,1.4,1]])for(let i=0;i<n;i++)put(a,i*.85,b,1.9,.84,1.2,0xd2ac54);for(const z of[-3.2,0])for(const s of[-1,1])put(s*2.6,0,z,.24,h,.24,wood);put(4.4,0,2.2,1.2,1.05,1.9,0x9c3527);put(-4.6,0,4,.7,1.2,.7,0x3e6b8a)}
  // (the diner model came with its own counter and booths)
  if(use==="office"||use==="civic"){for(let r=0;r<2;r++)for(let i=0;i<(lean?2:3);i++){const x=x0+2+i*(w-4)/2,z=zb+1.7+r*2.6;put(x,.7,z,1.7,.07,.85,use==="civic"?wood:0xcfd3d4);put(x-.7,0,z,.1,.7,.7,0x5a6167);put(x+.7,0,z,.1,.7,.7,0x5a6167);put(x,.77,z-.2,.62,.42,.07,0x101418);put(x,0,z+.8,.55,.5,.5,0x2c3640);put(x,.5,z+1.02,.55,.55,.08,0x2c3640)}put(x0+.45,0,cz+.6,.6,1.9,1.5,0x6d6256);put(x1-.45,0,cz+.6,.6,1.9,1.5,0x6d6256);if(use==="civic")put(0,0,zf-2.6,3.4,1.05,.7,0x7a4f2e)}
  if(use==="store"){for(const s of[-1,0,1]){const x=s*(w/2-2);if(Math.abs(x)<.4&&!lean&&w<9)continue;for(let k=0;k<2;k++){put(x,0,zb+1.8+k*2.5,.12,1.75,1.9,0x8a8f90);for(let j=0;j<3;j++)for(const q of[-1,1])put(x+q*.26,.12+j*.55,zb+1.8+k*2.5,.38,.4,1.8,[0xb5482f,0x2f6b8c,0xc79a2c,0x3d7d55,0x7b4f8f][(j+k*2+s+q+6)%5])}}const c=clear(x1-1.6,1)?x1-1.6:x0+1.6;put(c,0,zf-1.5,1.9,1,.7,wood);put(c,1,zf-1.5,.45,.35,.4,0x20262c)}
  if(use==="servers"){const evil=name==="hq";for(let x=x0+2;x<x1-1.4;x+=2.7)for(const z of lean?[zb+2.2]:[zb+1.4,zb+4.1]){box(x,y+1.15,z,2.5,2.3,.95,0x0f1216,K.rack);if(!lean)put(x,2.3,z,2.5,.12,.95,evil?0x8a1512:0x1d8fd0)}
    put(x0+4,0,zf-2.2,3.2,1.05,.75,evil?0x0d0e10:0xf4f7f9);put(x0+4,1.05,zf-2.2,3.3,.05,.85,evil?0xb3201a:0x22b8f0);for(const s of[-1,1])put(x1-3+s*1.1,0,zf-1.6,1.6,.8,.7,evil?0x2a2c31:0x3b4b57)}
  if(use==="garage"){for(let i=0;i<4;i++){put(x0+.4,0,zb+.8+i*1.5,.5,1.9,1.2,0x8c1f1c);}for(const s of[-1,1])put(s*2.4,0,zb+.5,3,.95,.7,0x59636a,K.ribs);put(0,0,zb+.45,.9,2.1,.6,0xc7a02c);for(let i=0;i<3;i++)put(x1-.7,.02+i*.3,zb+3.2,.95,.28,.95,0x1b1d1f)}
}

export function createDoors({THREE,scene,C,S,marks,place,hide,fittings,touch,sound,LANDMARKS}){
  const list=[],TURN=1.75,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // ------------------------------------------------------------ doors in built walls
  for(const s of S){const p=s.ids.map(i=>[C[i],i]).filter(([c])=>c.color===RED);const by=new Map();for(const q of p){const k=q[0].x.toFixed(2)+","+q[0].z.toFixed(2);by.has(k)?by.get(k).push(q):by.set(k,[q])}
    for(const v of by.values()){const c=v[0][0],face=Math.sign(c.z-s.z)||1,lo=Math.min(...v.map(q=>q[0].y-q[0].sy/2)),hi=Math.max(...v.map(q=>q[0].y+q[0].sy/2));list.push({kind:s.type==="house"?"swing":"slide",at:v,x:c.x,z:c.z,y0:lo,h:hi-lo,w:c.sx,a:face>0?0:Math.PI,nx:0,nz:face,open:0,hold:0,leaves:[],s})}}
  // ------------------------------------------------------------ doors cut from the finished models
  const TR=[[1,0],[0,1],[-1,0],[0,-1]];
  for(const m of marks)if(!m.whole){const L=LANDMARKS[m.name],[c,n]=TR[m.q];m.room=ROOMS[m.name];m.c=c;m.n=n;m.gaps=[];m.reach=Math.hypot(L.size[0],L.size[2])/2+2;m.y0=L.doors[0][2];
    for(const o of openings(L)){const cx=(o.x0+o.x1)/2,d={kind:"leaf",m,o,x:m.x+cx*c+o.z*n,z:m.z-cx*n+o.z*c,y0:o.y0,h:o.y1-o.y0,w:o.x1-o.x0,a:m.q*Math.PI/2,nx:n,nz:c,open:0,hold:0,leaves:[],s:S[C[m.ids[0]].s],out:L.size[2]/2+.7};
      let best=1e9;for(const i of m.ids){const e=C[i],q=Math.hypot(e.x-d.x,e.z-d.z)+Math.abs(e.y-o.y0-1.2);if(e.mark&&q<best){best=q;d.wall=e}}m.gaps.push(d);list.push(d)}}
  // Called once a model has loaded: lift the door leaves out of the shell and hang them.
  function hang(m,src,full,mat){const L=LANDMARKS[m.name],G=src.attributes,loose=mat.userData.leaf??=Object.assign(mat.clone(),{side:THREE.DoubleSide});
    for(const d of m.gaps)for(const[x0,x1,,,z,at,len]of d.o.leaves){const key=m.name+at,left=d.o.leaves.length<2||x0===d.o.x0,hx=left?x0:x1;let g=hung[key];if(!g){g=hung[key]=new THREE.BufferGeometry();for(const k of["position","normal","uv"]){const A=G[k],n=A.itemSize,a=new Float32Array(len*n);for(let i=0;i<len;i++){const v=full[at+i];a[i*n]=A.getX(v)-(k==="position"?hx:0);a[i*n+1]=A.getY(v);if(n>2)a[i*n+2]=A.getZ(v)-(k==="position"?z-.06:0)}g.setAttribute(k,new THREE.BufferAttribute(a,n))}}
      const o=new THREE.Mesh(g,loose),r=new THREE.Group();o.castShadow=o.receiveShadow=!touch;r.position.set(m.x+hx*m.c+(z-.06)*m.n,0,m.z-hx*m.n+(z-.06)*m.c);r.rotation.y=d.a;r.add(o);scene.add(r);d.leaves.push([r,left?1:-1])}}
  const hung={};
  // ------------------------------------------------------------ a leaf for a built door, made the first time it opens
  let glass=null,steel=null,slab=null;
  function leaf(d){if(d.kind==="swing"){const f=fittings.door;if(!f)return;const r=new THREE.Group(),o=new THREE.Mesh(f.g,f.loose),h=2.34;o.scale.set(d.w*1.04,h,.22);o.position.set(d.w/2,h/2,0);o.castShadow=!touch;r.add(o);r.position.set(d.x-Math.cos(d.a)*d.w/2,d.y0,d.z+Math.sin(d.a)*d.w/2+d.nz*.06);r.rotation.y=d.a;scene.add(r);d.leaves.push([r,1]);return}
    glass??=new THREE.MeshStandardMaterial({color:0x7fa6b4,roughness:.06,metalness:.55,transparent:true,opacity:.38});steel??=new THREE.MeshStandardMaterial({color:0x2b3338,roughness:.45,metalness:.7});slab??=new THREE.BoxGeometry(1,1,1);
    for(const q of[-1,1]){const r=new THREE.Group(),w=d.w/2,box=(x,y,a,b,t,m)=>{const o=new THREE.Mesh(slab,m);o.position.set(x,y,0);o.scale.set(a,b,t);r.add(o)};box(0,d.h/2,w-.1,d.h-.16,.03,glass);for(const s of[-1,1])box(s*(w/2-.04),d.h/2,.08,d.h,.08,steel);for(const y of[.09,d.h*.36,d.h-.05])box(0,y,w,y<.2?.18:.08,.08,steel);box(-q*(w/2-.13),d.h*.36+.02,.04,.7,.16,steel);r.rotation.y=d.a;scene.add(r);d.leaves.push([r,q])}}
  const whole=d=>d.at?d.at.every(([c])=>c.alive):d.wall.alive;
  function pose(d){const e=d.open*d.open*(3-2*d.open);for(const[r,q]of d.leaves){r.visible=true;if(d.kind==="slide"){const u=q*(d.w/4+e*d.w*.47);r.position.set(d.x+Math.cos(d.a)*u,d.y0,d.z-Math.sin(d.a)*u-d.nz*.2*e)}else r.rotation.y=d.a+q*e*TURN}}
  const drop=d=>{for(const[r]of d.leaves)r.visible=false};
  function shut(d){d.open=d.hold=0;if(d.at){for(const[c,i]of d.at)if(c.open){c.open=false;if(c.alive)place(i)}drop(d)}else if(whole(d))pose(d)}
  let near=[],tick=0;
  function step(dt,me,walking,foes){if((tick-=dt)<0){tick=.4;near=list.filter(d=>d.open>0||d.hold>0||Math.hypot(d.x-me.x,d.z-me.z)<(touch?45:80));for(const d of list)if(d.leaves.length&&!whole(d))drop(d)}
    for(const d of near){if(!whole(d)){if(d.open||d.leaves.length){d.open=0;drop(d)}continue}
      if(d.hold>0)d.hold-=dt;const r=d.open>0?3.9:2.9+d.y0*.6;let want=d.hold>0||walking&&Math.hypot(me.x-d.x,me.z-d.z)<r&&(me.y||0)<d.y0+2;
      if(!want)for(const f of foes)if(f.on&&!f.dead&&!f.fly&&Math.abs(f.x-d.x)<1.9&&Math.abs(f.z-d.z)<1.9){want=true;break}
      const was=d.open;if(want===was>=1&&(want||was<=0))continue;
      if(was<=0&&want){if(!d.leaves.length&&d.at)leaf(d);if(!d.leaves.length)continue;if(d.at)for(const[c,i]of d.at){c.open=true;hide(i)}sound(d.kind,d.x,d.z)}
      d.open=clamp(was+(want?dt*2.6:-dt*1.8),0,1);if(d.open<=0&&!want){
        shut(d)
        if(was>0&&d.kind!=='slide'&&d.leaves.length)sound('hinge',d.x,d.z)
      }else pose(d)}}
  // ------------------------------------------------------------ getting through. In the model's own space:
  const local=(m,x,z)=>[(x-m.x)*m.c-(z-m.z)*m.n,(x-m.x)*m.n+(z-m.z)*m.c];
  // 1 inside the room, 2 on the way through an open door or up to one, 0 neither
  function inside(m,x,z,pad=0){if(!m.room||Math.abs(x-m.x)>m.reach||Math.abs(z-m.z)>m.reach)return 0;const[u,v]=local(m,x,z),R=m.room;if(u>R[0]-pad&&u<R[1]+pad&&v>R[2]-pad&&v<R[3]+pad)return 1;
    for(const d of m.gaps){const o=d.o;if(v>R[3]-.2&&v<d.out+.6){const jamb=v<o.z+.5;if(jamb?d.open>.3&&u>o.x0+.12-pad&&u<o.x1-.12+pad:u>o.x0-.7&&u<o.x1+.7)return 2}}return 0}
  let last=null;const lot=(x,z)=>{if(last&&Math.abs(x-last.x)<last.reach&&Math.abs(z-last.z)<last.reach)return last;for(const m of marks)if(m.room&&Math.abs(x-m.x)<m.reach&&Math.abs(z-m.z)<m.reach)return last=m;return null};
  // Should this piece of a model be ignored by someone standing here?
  const pass=(c,x,z)=>!!c.mark&&!!c.mark.room&&inside(c.mark,x,z)>0;
  // The ground under a doorway: level with the room, then down to the street.
  function floor(x,z){const m=lot(x,z);if(!m)return 0;const k=inside(m,x,z,.1);if(!k)return 0;if(k===1)return m.y0;const v=local(m,x,z)[1],o=m.gaps[0],from=Math.max(o.o.z+.5,o.out-m.y0*1.9);return m.y0*clamp(1-(v-from)/Math.max(.4,o.out-from),0,1)}
  // Somewhere for a person to step out of.
  function exits(x,z,a,b){return list.filter(d=>{const q=Math.hypot(d.x-x,d.z-z);return q>a&&q<b&&whole(d)&&!d.s.down})}
  return{list,hang,step,shut:()=>list.forEach(shut),pass,floor,inside,exits,lot}
}
