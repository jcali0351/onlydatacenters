// Total Demolition · rows of populated racks from the rack kit, drawn cheaply.
// Owner: Fable (visual direction). Looks only. Nothing here is read by movement, aiming, damage, scoring or saves.
//
// A rack filled with the kit's real parts is about 36,600 triangles in 236 meshes: right for one rack seen close, wrong for a
// room of them. This module makes three drawn versions of one populated rack out of the kit's own geometry, when the files
// have loaded. No new model file is involved and the kit files are not changed.
//   near  the rack, and every face of the gear within SLAB of its front or its rear. What lies between cannot be seen in a
//         closed chassis standing in a rack, so it is left out, and a dark sheet stands behind each end.
//   mid   the same without the faces smaller than SMALL. Behind each chassis end stands a sheet in the average colour of the
//         faces left out of it, so a grille that is gone leaves its own grey behind, not a black hole. The status lights stay,
//         small as they are: they are what the eye picks out on a dark front.
//   far   one flat face for each chassis front and rear, in the average colour of what that end shows, and the rack's panels.
// Near and mid come as two halves, front and rear, because nobody sees both ends of a rack at once: a rack is drawn with the
// half on the eye's side of its middle. (Seen from beside, its side panel hides the other half.) Each version of every rack in
// a room is one instanced mesh, so a room of racks is five meshes and at most nine draws (two materials each, one for far),
// whatever the number of racks; a sixth mesh, which draws nothing, casts their shadows.
// Given the camera, only racks it can see compete for the near and mid versions: the ones behind the player wear the far one.
//
// Lengths are metres here, as in a loaded model: +X right, +Y up, the front faces +Z.
import {KIT,partOf,mount,seat,MM} from "./kit.js";
export const ROWS_VERSION="ROWS-001";
// The three kit files one populated rack is made of. std: "orv3" or "eia".
export const files=std=>({rack:KIT.parts["rack-"+std].file,chassis:KIT.parts["chassis-4u-"+std].file,gpu:KIT.parts["gpu-fhfl"].file});
// How far each version reaches, in metres, and how many racks may wear it at once. Nearest racks are served first.
export const BUDGET={low:{near:[0,0],mid:[6,8]},medium:{near:[4,6],mid:[10,16]},high:{near:[6,12],mid:[16,32]},ultra:{near:[8,18],mid:[22,52]}};
const SLAB=80,SMALL=400,KEEP=1.12,STEP=.25,SHIFT=.15,DARK=[.006,.007,.008],EDGE=.05,WIDE=1.12,LAMP=.2;

// A copy of a loaded kit file's part, free of its file.
const fresh=scene=>{const r=partOf(scene.clone(true));r.removeFromParent();r.updateMatrixWorld(true);return r};

// One rack filled with real kit parts: for a close look, and as what the drawn versions are made from.
// parts: {rack, chassis, gpu} as loaded. chassis: how many, from the bottom (as many as fit). leave: positions, 1 the lowest,
// to leave empty. open: positions whose cover is taken off. gpus: false for no cards.
export function populate(THREE,parts,o={}){
  const rack=fresh(parts.rack),per=partOf(parts.chassis).userData.kit_units,n=o.chassis??Math.floor(rack.userData.kit_units/per),leave=new Set(o.leave||[]),open=new Set(o.open||[]);
  for(let i=1;i<=n;i++){if(leave.has(i))continue;const c=mount(THREE,rack,fresh(parts.chassis),1+(i-1)*per);c.userData.rows_position=i;
    if(parts.gpu&&o.gpus!==false)for(let k=1;k<=c.userData.kit_gpu_slots;k++)seat(THREE,c,fresh(parts.gpu),k);
    if(open.has(i))for(const m of c.children)if(m.name==="part_cover")m.visible=false}
  rack.updateMatrixWorld(true);return rack}

// Every triangle that shows, in the rack's own frame: corners, normals, colours, which material, and which chassis it belongs to.
function soup(THREE,rack){rack.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(rack.matrixWorld).invert(),m=new THREE.Matrix4(),nm=new THREE.Matrix3(),T=[],p=[0,1,2].map(()=>new THREE.Vector3()),q=new THREE.Vector3(),e=new THREE.Vector3(),f=new THREE.Vector3();
  const shows=o=>{for(let k=o;k&&k!==rack.parent;k=k.parent)if(!k.visible)return false;return true};
  rack.traverse(o=>{if(!o.isMesh||!shows(o))return;let own=o;while(own&&!own.userData.kit_kind)own=own.parent;if(!own)return;
    let host=own;while(host&&host.userData.kit_kind!=="chassis")host=host.parent;
    const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,K=g.attributes.color,ix=g.index,n=ix?ix.count:P.count,metal=/metal/.test(o.material.name)?1:0;
    m.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(m);
    for(let i=0;i<n;i+=3){const t={kind:own.userData.kit_kind,host:host?host.id:0,metal,p:new Float32Array(9),n:new Float32Array(9),c:new Float32Array(9)};
      for(let j=0;j<3;j++){const v=ix?ix.getX(i+j):i+j;p[j].fromBufferAttribute(P,v).applyMatrix4(m).toArray(t.p,j*3);q.fromBufferAttribute(N,v).applyMatrix3(nm).normalize().toArray(t.n,j*3);
        if(K){t.c[j*3]=K.getX(v);t.c[j*3+1]=K.getY(v);t.c[j*3+2]=K.getZ(v)}else t.c.fill(1,j*3,j*3+3)}
      t.area=e.subVectors(p[1],p[0]).cross(f.subVectors(p[2],p[0])).length()/2;t.z0=Math.min(p[0].z,p[1].z,p[2].z);t.z1=Math.max(p[0].z,p[1].z,p[2].z);T.push(t)}});
  return T}
// A flat four-sided face as two triangles: corners in order round it, one normal, one colour.
const face=(a,b,c,d,n,col,metal=0)=>[[a,b,c],[a,c,d]].map(k=>({kind:"made",host:0,metal,area:0,p:Float32Array.from(k.flat()),n:Float32Array.from([...n,...n,...n]),c:Float32Array.from([...col,...col,...col])}));
// Triangles to one geometry, matte first and metal after, as two groups for the two kit materials.
function geometry(THREE,T){const list=[...T.filter(t=>!t.metal),...T.filter(t=>t.metal)],k=list.length,P=new Float32Array(k*9),N=new Float32Array(k*9),C=new Float32Array(k*9),matte=T.length-T.filter(t=>t.metal).length;
  list.forEach((t,i)=>{P.set(t.p,i*9);N.set(t.n,i*9);C.set(t.c,i*9)});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("normal",new THREE.BufferAttribute(N,3));g.setAttribute("color",new THREE.BufferAttribute(C,3));
  if(matte)g.addGroup(0,matte*3,0);if(k-matte)g.addGroup(matte*3,(k-matte)*3,1);g.computeBoundingBox();g.computeBoundingSphere();g.userData.triangles=k;return g}

// What shows along the depth, cell by cell: for each cell of a grid over x0..x0+nx*h, y0..y0+ny*h, the triangle nearest the eye
// (-1 if none). side 1 looks from the front, -1 from the rear. A plain depth buffer, so averages below count only what is seen.
function raster(T,side,x0,y0,nx,ny,h){const Z=new Float32Array(nx*ny).fill(-1e9),I=new Int32Array(nx*ny).fill(-1);
  for(let k=0;k<T.length;k++){const p=T[k].p,ax=p[0],ay=p[1],az=p[2]*side,bx=p[3],by=p[4],bz=p[5]*side,cx=p[6],cy=p[7],cz=p[8]*side,det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(det)<1e-12)continue; // edge on to the eye: it shows nothing
    const i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/h)),i1=Math.min(nx-1,Math.floor((Math.max(ax,bx,cx)-x0)/h)),j0=Math.max(0,Math.floor((Math.min(ay,by,cy)-y0)/h)),j1=Math.min(ny-1,Math.floor((Math.max(ay,by,cy)-y0)/h));
    for(let j=j0;j<=j1;j++){const y=y0+(j+.5)*h;for(let i=i0;i<=i1;i++){const x=x0+(i+.5)*h,u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,w=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,s=1-u-w;
        if(u<0||w<0||s<0)continue;const z=u*az+w*bz+s*cz,q=j*nx+i;if(z>Z[q]){Z[q]=z;I[q]=k}}}}
  return I}

// The drawn versions of one populated rack. slab: millimetres of gear kept at each end. small: square millimetres below which
// a face is left out of the mid version. cell: millimetres, the grain at which colours are averaged.
// The work takes a sixth of a second in a browser, so it comes in stages: stages() yields between them (a game lets a frame
// through at each yield) and returns what versions() returns in one go.
export const versions=(THREE,rack,o)=>{const g=stages(THREE,rack,o);for(;;){const s=g.next();if(s.done)return s.value}};
export function* stages(THREE,rack,o={}){
  const slab=(o.slab??SLAB)*MM,small=(o.small??SMALL)*MM*MM,h=(o.cell??2)*MM,T=soup(THREE,rack);yield"faces";
  const gear=T.filter(t=>t.kind!=="rack"),own=T.filter(t=>t.kind==="rack");
  if(!gear.length)throw new Error("an empty rack has nothing to draw in rows");
  const span=(list,k)=>{let a=1e9,b=-1e9;for(const t of list)for(let j=k;j<9;j+=3){a=Math.min(a,t.p[j]);b=Math.max(b,t.p[j])}return[a,b]};
  const[gx0,gx1]=span(gear,0),[gy0,gy1]=span(gear,1),[zr,zf]=span(gear,2),[rx0,rx1]=span(own,0),[ry0,ry1]=span(own,1),[rz0,rz1]=span(own,2);
  const front=t=>t.kind==="rack"||t.z1>zf-slab,rear=t=>t.kind==="rack"||t.z0<zr+slab,big=t=>t.area>=small;
  // the dark sheet behind each end: it spans the whole opening, so the gaps between chassis do not show the room behind
  const zs=zf-slab-MM,zt=zr+slab+MM,plate=(side,z,col)=>side>0?face([rx0,ry0,z],[rx1,ry0,z],[rx1,ry1,z],[rx0,ry1,z],[0,0,1],col):face([rx1,ry0,z],[rx0,ry0,z],[rx0,ry1,z],[rx1,ry1,z],[0,0,-1],col);
  const hosts=new Map();for(const t of gear){if(!hosts.has(t.host))hosts.set(t.host,[]);hosts.get(t.host).push(t)}
  const nx=Math.ceil((rx1-rx0)/h),ny=Math.ceil((ry1-ry0)/h),col=t=>[(t.c[0]+t.c[3]+t.c[6])/3,(t.c[1]+t.c[4]+t.c[7])/3,(t.c[2]+t.c[5]+t.c[8])/3],far=[];
  // a status light: a strongly coloured face that looks straight out of the end
  const lamp=(t,side)=>{const c=col(t);return Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2])>LAMP&&(t.n[2]+t.n[5]+t.n[8])*side>2.7};
  const end=function*(side,keep,z){const near=[...T.filter(keep),...plate(side,z,DARK)],kept=T.filter(t=>keep(t)&&(big(t)||lamp(t,side))),mid=[...kept,...plate(side,z,DARK)];
    // what the eye gets from this end, cell by cell, and which cells the mid version still covers with a real face
    const seen=raster(near,side,rx0,ry0,nx,ny,h);yield"seen";const covered=raster(kept,side,rx0,ry0,nx,ny,h);yield"covered";const tone=near.map(col),under=kept.map(col),rest=[0,0,0,0],taken=new Uint8Array(nx*ny);
    for(const list of hosts.values()){const part=list.filter(keep);if(!part.length)continue;const[x0,x1]=span(part,0),[y0,y1]=span(part,1),[z0,z1]=span(part,2),all=[0,0,0,0],lost=[0,0,0,0],off=[0,0,0];
      for(let j=Math.max(0,Math.floor((y0-ry0)/h));j<Math.min(ny,Math.ceil((y1-ry0)/h));j++)for(let i=Math.max(0,Math.floor((x0-rx0)/h));i<Math.min(nx,Math.ceil((x1-rx0)/h));i++){const q=j*nx+i,c=tone[seen[q]];if(!c)continue;taken[q]=1;
        all[0]+=c[0];all[1]+=c[1];all[2]+=c[2];all[3]++;const k=covered[q];
        if(k<0){lost[0]+=c[0];lost[1]+=c[1];lost[2]+=c[2];lost[3]++}else{const u=under[k];off[0]+=c[0]-u[0];off[1]+=c[1]-u[1];off[2]+=c[2]-u[2]}} // a small face gone from before a large one changes that cell
      const avg=s=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3]]:DARK,box=(zz,c)=>side>0?face([x0,y0,zz],[x1,y0,zz],[x1,y1,zz],[x0,y1,zz],[0,0,1],c):face([x1,y0,zz],[x0,y0,zz],[x0,y1,zz],[x1,y1,zz],[0,0,-1],c);
      // mid: a sheet in the colour of what this chassis end loses, shifted a little (at most SHIFT) so the whole end keeps its
      // average colour and does not change shade when a rack changes version. far: one face for the whole end, at its outermost plane.
      if(lost[3])mid.push(...box(z+side*MM,avg(lost).map((c,k)=>Math.min(1,Math.max(0,c+Math.min(SHIFT,Math.max(-SHIFT,off[k]/lost[3])))))));far.push(...box(side>0?z1:z0,avg(all)))}
    // far: whatever shows between and around the chassis (posts, gaps) is one sheet in its own average colour
    for(let q=0;q<nx*ny;q++){const c=tone[seen[q]];if(c&&!taken[q]){rest[0]+=c[0];rest[1]+=c[1];rest[2]+=c[2];rest[3]++}}
    far.push(...plate(side,z,rest[3]?[rest[0]/rest[3],rest[1]/rest[3],rest[2]/rest[3]]:DARK));return{near,mid}};
  const F=yield*end(1,front,zs);yield"front";const B=yield*end(-1,rear,zt);yield"rear";
  let sk=[0,0,0,0];for(const t of own){const c=col(t),a=t.area;sk[0]+=c[0]*a;sk[1]+=c[1]*a;sk[2]+=c[2]*a;sk[3]+=a}const skin=sk[3]?[sk[0]/sk[3],sk[1]/sk[3],sk[2]/sk[3]]:DARK;
  far.push(...face([rx0,ry0,rz0],[rx0,ry0,rz1],[rx0,ry1,rz1],[rx0,ry1,rz0],[-1,0,0],skin),...face([rx1,ry0,rz1],[rx1,ry0,rz0],[rx1,ry1,rz0],[rx1,ry1,rz1],[1,0,0],skin),...face([rx0,ry1,rz1],[rx1,ry1,rz1],[rx1,ry1,rz0],[rx0,ry1,rz0],[0,1,0],skin));
  let matte=null,metal=null;rack.traverse(x=>{if(!x.isMesh)return;if(/metal/.test(x.material.name))metal??=x.material;else matte??=x.material});
  const nf=geometry(THREE,F.near);yield"near front";const nr=geometry(THREE,B.near);yield"near rear";
  const G={near:{front:nf,rear:nr},mid:{front:geometry(THREE,F.mid),rear:geometry(THREE,B.mid)},far:geometry(THREE,far)},count=g=>g.userData.triangles;
  return{...G,materials:{matte,metal:metal||matte},
    box:new THREE.Box3(new THREE.Vector3(Math.min(rx0,gx0),Math.min(ry0,gy0),Math.min(rz0,zr)),new THREE.Vector3(Math.max(rx1,gx1),Math.max(ry1,gy1),Math.max(rz1,zf))),
    gear:{front:zf,rear:zr,left:gx0,right:gx1,bottom:gy0,top:gy1,chassis:hosts.size},slab,small,
    triangles:{full:T.length,near:[count(G.near.front),count(G.near.rear)],mid:[count(G.mid.front),count(G.mid.rear)],far:count(G.far)}}}

// A room of racks. count: how many places. tier: which BUDGET to start with. range: metres from the rows beyond which nothing
// at all is drawn. shadows: false for racks that cast none. shadeMaterial: another room's, to share it. place(i,x,y,z,turn,scale)
// stands rack i on the floor at x, y, z, turned about the vertical (0 faces +Z), optionally scaled (a Vector3) to fit its block. update(eye,camera) chooses each rack's version; call it every frame, it does nothing until
// something has moved. With a camera (its world matrix up to date), the racks it cannot see wear the far version and take
// no place in the budget, so the detail goes where the player looks; without one, every rack competes by distance alone.
// The drawn versions cast no shadow themselves: four plain boxes inside each rack cast it, so a room of racks costs the sun's
// shadow pass 48 triangles a rack.
export function createRows(THREE,v,o={}){
  const N=o.count|0,group=new THREE.Group(),M=[v.materials.matte,v.materials.metal],range=o.range??70;group.name="kit_rows";
  const set=(g,m)=>{const im=new THREE.InstancedMesh(g,m,Math.max(1,N));im.count=0;im.visible=false;im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(im);return{im,k:0,tris:g.userData.triangles}};
  const S={nearF:set(v.near.front,M),nearR:set(v.near.rear,M),midF:set(v.mid.front,M),midR:set(v.mid.rear,M),far:set(v.far,v.materials.matte)},sets=Object.values(S);
  for(const k in S)S[k].im.name="kit_rows_"+k;
  // the shadow caster: the block of gear between the two dark sheets, and the rack's side and top panels, each set a little
  // inside the real faces so those stay lit. Four boxes; they write nothing to the picture.
  let shade=null;if(o.shadows!==false){const b=v.box,zf=v.gear.front-v.slab-.02,zr=v.gear.rear+v.slab+.02,top=b.max.y-.02,back=b.min.z+.01,g=new THREE.BufferGeometry();
    const B=(x0,x1,y0,y1,z0,z1)=>{const q=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed();q.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return q};
    const parts=[B(b.min.x+.02,b.max.x-.02,b.min.y,top,zr,zf),B(b.min.x+.01,b.min.x+.03,b.min.y,top,back,zf),B(b.max.x-.03,b.max.x-.01,b.min.y,top,back,zf),B(b.min.x+.01,b.max.x-.01,top-.02,top,back,zf)];
    for(const k of["position","normal"]){const a=new Float32Array(parts.reduce((n,p)=>n+p.attributes[k].array.length,0));let at=0;for(const p of parts){a.set(p.attributes[k].array,at);at+=p.attributes[k].array.length}g.setAttribute(k,new THREE.BufferAttribute(a,3))}
    for(const p of parts)p.dispose();g.computeBoundingBox();g.computeBoundingSphere();g.userData.triangles=48;
    const m=o.shadeMaterial||v.materials.matte.clone();if(!o.shadeMaterial){m.name="kit_rows_shade";m.side=THREE.FrontSide;m.colorWrite=false;m.depthWrite=false}shade=set(g,m);shade.own=!o.shadeMaterial;shade.im.name="kit_rows_shade";shade.im.castShadow=true;shade.im.renderOrder=1;shade.tris=0;sets.push(shade)}
  const R=Array.from({length:N},(_,i)=>({i,m:new THREE.Matrix4(),box:new THREE.Box3(),x:0,y:0,z:0,sin:0,cos:1,on:false,put:false,level:2,next:2,d:0,rank:0,seen:false,slot:-1,special:null})),order=[],last=new THREE.Vector3(1e9,1e9,1e9),centre=new THREE.Vector3(),q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),ONE=new THREE.Vector3(1,1,1);
  const frustum=new THREE.Frustum(),wide=new THREE.Frustum(),vp=new THREE.Matrix4(),proj=new THREE.Matrix4(),grown=new THREE.Box3(),view=new Float64Array(18).fill(1e9),all=[...Object.values(S)];
  let budget=BUDGET[o.tier]||BUDGET.high,dirty=true,radius=0,drawn={near:0,mid:0,far:0,special:0,unseen:0};
  function place(i,x,y,z,turn=0,scale=ONE){const r=R[i];r.x=x;r.y=y;r.z=z;r.sin=Math.sin(turn);r.cos=Math.cos(turn);r.m.compose(new THREE.Vector3(x,y,z),q.setFromAxisAngle(UP,turn),scale);r.box.copy(v.box).applyMatrix4(r.m);r.put=r.on=true;
    if(r.special){r.special.position.set(x,y,z);r.special.quaternion.copy(q);r.special.updateMatrixWorld(true)}
    const put=R.filter(k=>k.put);centre.set(0,0,0);for(const k of put)centre.add(new THREE.Vector3(k.x,k.y,k.z));centre.divideScalar(put.length);radius=Math.max(...put.map(k=>Math.hypot(k.x-centre.x,k.z-centre.z)));dirty=true}
  // One rack may be real kit parts when it is near: a Group that replaces its near version, so an open chassis can be looked into.
  function special(i,object){const r=R[i];r.special=object;object.visible=false;object.position.set(r.x,r.y,r.z);object.quaternion.setFromAxisAngle(UP,Math.atan2(r.sin,r.cos));group.add(object);object.updateMatrixWorld(true);dirty=true}
  const show=(i,on)=>{const r=R[i];if(r.on!==!!on){r.on=!!on;dirty=true}},shown=i=>R[i].on;
  function update(eye,camera){
    if(Math.hypot(eye.x-centre.x,eye.z-centre.z)-radius>range){if(group.visible){group.visible=false;dirty=true}return false}
    if(!group.visible){group.visible=true;dirty=true}
    let moved=dirty,fresh=false;
    if(camera){const e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;fresh=view[0]===1e9;for(let k=0;k<18;k++){const n=k<16?e[k]:p[(k-16)*5];if(Math.abs(n-view[k])>1e-7){view[k]=n;moved=true}}
      // two views: the camera's own, and one WIDE times as broad and as tall that a rack must leave before it is out of the reckoning
      if(moved){frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));proj.copy(camera.projectionMatrix);proj.elements[0]/=WIDE;proj.elements[5]/=WIDE;wide.setFromProjectionMatrix(vp.multiplyMatrices(proj,camera.matrixWorldInverse))}}
    else{if(view[0]!==1e9){view.fill(1e9);moved=true}if(last.distanceToSquared(eye)>=STEP*STEP)moved=true}
    if(!moved)return false;last.copy(eye);
    // who competes: the standing racks the camera can see. A rack comes into the reckoning as its box touches the view and
    // leaves it a few degrees past the edge. Each version has its reach and its number of places, nearest first; a rack that
    // already wears a version keeps it KEEP times farther out, and ranks for its place as if it were KEEP times nearer, so
    // neither a line underfoot nor a trembling aim makes a rack flicker between versions.
    const[dn,cn]=budget.near,[dm,cm]=budget.mid,now={near:0,mid:0,far:0,special:0,unseen:0};order.length=0;
    for(const r of R){if(r.special)r.special.visible=false;r.next=2;if(!(r.put&&r.on))continue;
      r.d=Math.hypot(eye.x-r.x,eye.z-r.z);r.seen=!camera||(r.seen&&!fresh?wide:frustum).intersectsBox(grown.copy(r.box).expandByScalar(EDGE));
      if(!r.seen){r.level=2;now.unseen++}else if(r.d<(r.level===0?dn*KEEP:dn)){r.rank=r.d/(r.level===0?KEEP:1);order.push(r)}}
    order.sort((a,b)=>a.rank-b.rank||a.i-b.i);for(let k=0;k<order.length&&k<cn;k++)order[k].next=0;order.length=0;
    for(const r of R)if(r.put&&r.on&&r.seen&&r.next&&r.d<(r.level<=1?dm*KEEP:dm)){r.rank=r.d/(r.level<=1?KEEP:1);order.push(r)}
    order.sort((a,b)=>a.rank-b.rank||a.i-b.i);for(let k=0;k<order.length&&k<cm;k++)order[k].next=1;
    for(const s of all)s.k=0;let changed=dirty;
    for(const r of R){if(!(r.put&&r.on)){r.slot=-1;continue}const L=r.level=r.next;
      if(L===0&&r.special){r.special.visible=true;now.special++;if(r.slot!==-2){r.slot=-2;changed=true}continue}
      const ahead=(eye.x-r.x)*r.sin+(eye.z-r.z)*r.cos>=0,n=L===2?4:(L?2:0)+(ahead?0:1),s=all[n],slot=n*65536+s.k; // is the eye in front of the rack's middle
      if(slot!==r.slot){r.slot=slot;changed=true}s.im.setMatrixAt(s.k++,r.m);if(L===2)now.far++;else if(L)now.mid++;else now.near++}
    drawn=now;
    if(changed)for(const s of all){s.im.count=s.k;s.im.visible=s.k>0;s.im.instanceMatrix.needsUpdate=true;if(s.k)s.im.computeBoundingSphere()}
    if(dirty&&shade){shade.k=0;for(const r of R)if(r.put&&r.on)shade.im.setMatrixAt(shade.k++,r.m);shade.im.count=shade.k;shade.im.visible=shade.k>0;shade.im.instanceMatrix.needsUpdate=true;if(shade.k)shade.im.computeBoundingSphere()}
    dirty=false;return changed}
  // Every mesh drawn once, wherever the eye is, so its shader is built and its buffers are on the card before a game needs them.
  // draw: the game's own way of drawing a frame. The next update() puts everything back.
  function warm(draw){const was=group.visible;group.visible=true;for(const s of sets){if(!s.k&&R[0])s.im.setMatrixAt(0,R[0].m);s.im.count=Math.max(1,s.k);s.im.visible=true;s.im.frustumCulled=false;s.im.instanceMatrix.needsUpdate=true}
    try{draw()}finally{for(const s of sets){s.im.frustumCulled=true;s.im.count=s.k;s.im.visible=s.k>0}group.visible=was;dirty=true}}
  const info=()=>({version:ROWS_VERSION,racks:N,on:R.filter(r=>r.put&&r.on).length,visible:group.visible,...drawn,meshes:sets.filter(s=>s.im.visible).length,
    draws:group.visible?sets.reduce((a,s)=>a+(s.im.visible?Array.isArray(s.im.material)?s.im.geometry.groups.length:1:0),0):0, // one draw for each material of each mesh in use
    triangles:group.visible?sets.reduce((a,s)=>a+s.k*s.tris,0):0,instances:Object.fromEntries(Object.entries(S).map(([k,s])=>[k,s.k])),shadows:shade?shade.k:0,budget});
  return{group,place,special,show,shown,update,warm,info,level:i=>R[i].level,seen:i=>R[i].seen,
    setTier(t){budget=(t&&typeof t==="object"?t:BUDGET[t])||budget;dirty=true},get budget(){return budget}, // a tier's name, or {near:[metres,racks],mid:[metres,racks]}
    get shadeMaterial(){return shade?shade.im.material:null}, // pass as o.shadeMaterial to further rooms, so all of them share one
    dispose(){for(const s of sets){s.im.geometry.dispose();s.im.dispose()}if(shade?.own)shade.im.material.dispose();group.removeFromParent()}}}
