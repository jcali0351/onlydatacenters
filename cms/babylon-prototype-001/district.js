import {parcel} from './parcel.js'
import {lot,parts} from './lot.js'
import {clock as makeRushClock} from '../cast/rush-024.js'
import {people,createWardrobe,dossiers,fieldTeam,fieldPose} from '../rampage/cast-profiles.js'
import {supplier} from './supplier.js'
import {brief,record} from './campaign.mjs'
import {key} from './route.js'

import * as B from '@babylonjs/core'
const V=B.Vector3,M=B.Matrix,C=B.Color3.FromHexString,pi=Math.PI
const matrix=(x,y,z,w,h,d,a=0)=>M.Compose(new V(w,h,d),B.Quaternion.RotationYawPitchRoll(a,0,0),new V(x,y,z))
export function district(scene,mat,addBox,load,travel,stop){
 const directory=dossiers(stop),identity=M.Identity(),blocks=[]
 // Public walking routes only. Costume files supply mesh and rig, never actor logic.
 const locals=[
  ['remy','chef',20.96,-29.78,1.48,0,'The pear tart just came out. Give it a minute.',
   ['Remy Bell','Chef',41,'Wayfarer Café','Pastry chef','Remy learned to bake on the night shift and keeps the reading room open late for second-shift regulars.','Wants later buses and a say for staff in automated scheduling.','Baking','☕']],
  ['jo','nurse',23.04,-29.78,1.34,2.9,'I get two chapters in before my shift.',
   ['Jo Lane','Nurse',32,'Valley Clinic','Clinic nurse','Jo trades detective novels with the morning crew and saves the last chapter for the walk home.','Supports a public library levy and privacy rules for health software.','Patient care','✚']],
  ['ben','mail',-24.7,-24.28,1.52,1.7,'The market gets two deliveries on Fridays.',
   ['Ben Reed','Courier',37,'Town post','Postal carrier','Ben grew up sorting parcels in the family shop. He knows every porch on Market Street.','Wants covered bus stops and better access for residents who order offline.','Local routes','✉']],
  ['lee','ranger',-20.4,-24.28,1.47,4.1,'Look for the new map by the trailhead.',
   ['Lee Moss','Ranger',48,'Valley Parks','Park ranger','Lee sketches birds on lunch breaks and leads weekend walks for first-time hikers.','Favors public trails and independent monitoring of water use.','Conservation','♣']]
 ].map(([id,asset,x,z,span,time,line,profile])=>{
  people[id]=profile
  return {id,asset,x,z,span,time,line,inside:x>0}
 })
 async function welcome(a){
  a.requested=true
  try{
   const {root,g}=await load('foe-'+a.asset)
   root.setEnabled(false)
   for(const clip of g.animationGroups)clip.stop()
   const walk=g.animationGroups.find(c=>c.name==='Walking')
   if(!walk){root.dispose();return}
   root.rotationQuaternion=null
   root.name=a.id
   walk.start(true,.8)
   Object.assign(a,{root,walk})
   ready.add(a.id)
  }catch{console.warn('Resident unavailable',a.id)}
 }
 function stroll(a,dt){
  const near=Math.hypot(here.x-a.x,here.z-a.z)<(touch?15:19)
  if(!a.root){
   if(near&&!a.requested)welcome(a)
   return
  }
  const visible=a.root.isEnabled()
  if(visible!==near){
   a.root.setEnabled(near)
   if(near)a.walk.restart();else a.walk.pause()
  }
  if(!near)return
  // Keep a clear central aisle. Slow the clip with travel at each turn.
  a.time=(a.time+dt)%7.2
  const t=a.time%3.6,sign=a.time<3.6?1:-1
  const turn=Math.min(1,Math.max(0,(t-2.74)/.86))
  const distance=sign*a.span*(2*Math.min(1,t/2.95)-1)
  a.root.position.set(a.x+(a.inside?0:distance),a.inside?.035:.01,a.z+(a.inside?distance:0))
  a.root.rotation.y=(a.inside?pi:-pi/2)+(sign<0?pi:0)+pi*turn*turn*(3-2*turn)
  a.walk.speedRatio=dt?(t<2.95?2*a.span/4.13:.27):0
 }
 function showPeople(group){
  directory.begin()
  if(!document.querySelector('dialog[open]:not(#cvSheet)')){
   const eye=scene.activeCamera.position,port=new B.Viewport(0,0,innerWidth,innerHeight)
   const list=[]
   function add(root,k,state){
    if(!root?.isEnabled())return
    const {x,z}=root.position,d=Math.hypot(x-eye.x,z-eye.z)
    if(d>17||d<.6)return
    const v=V.Project(new V(x,2.03,z),identity,scene.getTransformMatrix(),port)
    if(v.z<0||v.z>1)return
    list.push({x,z,d,k,state,v})
   }
   group?.forEach((a,i)=>add(a?.root,['victor','companion-tang','companion-evening'][i],i?'On site':document.getElementById('meet').hidden?'Move closer to trade':'Trade available · J'))
   for(const a of locals)add(a.root,a.id,'Walking · Community')
   for(const a of team)add(a.root,a.key,a.moving?'Walking · Inquiry':'Available · Inquiry')
   for(const a of residents.concat(walkers))add(a.root,a.root.name.replace(/^town-/,''),a.walking||a.side?'Walking':'Present')
   list.sort((a,b)=>(b.k==='victor')-(a.k==='victor')||a.d-b.d)
   for(const {x,z,d,k,state,v} of list){
    const obscured=blocks.some(([lo,hi])=>{
     let enter=0,leave=.99
     for(const [axis,end] of [['x',x],['z',z],['y',1.5]]){
      const o=eye[axis],r=end-o
      if(Math.abs(r)<1e-6){if(o<lo[axis]||o>hi[axis])return false;continue}
      const a=(lo[axis]-o)/r,b=(hi[axis]-o)/r
      enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b))
      if(enter>leave)return false
     }
     return true
    })
    if(!obscured)
     directory.tag(k,touch&&v.x>0&&v.x<innerWidth&&locals.some(a=>a.id===k)?Math.min(innerWidth-68,Math.max(68,v.x)):v.x,v.y-12,state)
   }
  }
  directory.end()
 }
 const xs=[-176,-132,-88,-44,0,44,88,132,176],zs=[-80,-45,-15.5,40,80,124,168,212,250]
 const touch=matchMedia('(pointer:coarse)').matches
 const lots=[],pending=new Map(),batches=new Map(),layers=[],walkers=[]
 const opaque=(name,hex,source)=>{
  const m=source?mat(source).clone(name):new B.PBRMaterial(name,scene)
  m.albedoColor=C(hex);m.roughness=.82;m.metallic=.05;return m
 }
 const lawn=opaque('park','#677954','Concrete'),pave=opaque('walk','#b2ac9e','Concrete'),road=opaque('avenue','#79797c','Asphalt'),cross=opaque('cross','#76767a','Asphalt')
 const dark=opaque('soffit','#263342','FacadeWall'),paint=opaque('paint','#e9dcb5'),rail=opaque('trim','#93b0bc'),slate=opaque('slate','#384956','FacadeWall')
 for(const [m,u,v] of [[road,3,2],[cross,2,3],[lawn,90,90],[pave,7,6]])for(const t of [m.albedoTexture,m.bumpTexture]){t.uScale=u;t.vScale=v}
 const shadows=[]
 const shade=(x,z,w,d)=>shadows.push(matrix(x,.022,z,w,1,d))
 const walls=['#bf876b','#dbceb3','#8da8a5','#ad7961','#989eaa'].map((c,i)=>opaque('masonry'+i,c,'Concrete'))
 function block(m,x,y,z,w,h,d){
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(matrix(x,y,z,w,h,d))
 }
 function solid(x,z,w,d,h){blocks.push([new V(x-w/2,0,z-d/2),new V(x+w/2,h,z+d/2)]);addBox('district wall',{x,y:h/2,z,w,d,h,visible:false,castShadow:false})}
 function place(id,x,y,z,w,h,d,a=0,dist=100){
  if(!pending.has(id))pending.set(id,[])
  pending.get(id).push({x,z,dist,m:matrix(x,y,z,w,h,d,a)})
 }
 function facade(id,...args){place('town-facades:'+id,...args)}
 function label(text,x,y,z,w,h,a){
  const t=new B.DynamicTexture(text,{width:1024,height:128},scene,true),ctx=t.getContext()
  ctx.fillStyle='#112a37';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#55ddec';ctx.fillRect(0,0,12,128)
  ctx.font='bold 69px Arial';ctx.textAlign='center';ctx.fillStyle='#fff1d4';ctx.fillText(text,512,88,970);t.update()
  const m=new B.StandardMaterial(text,scene);m.emissiveTexture=t;m.disableLighting=true
  const o=B.MeshBuilder.CreatePlane(text,{width:w,height:h},scene);o.material=m;o.rotation.y=a;o.position.set(x,y,z);o.isPickable=false
 }
 addBox('valley floor',{x:0,y:-.27,z:82,w:380,d:352,h:.5,visible:false,castShadow:false})
 block(lawn,0,-.117,82,650,.18,640)
 for(const x of [-190,190])solid(x,82,1,352,4)
 for(const z of [-94,258])solid(0,z,380,1,4)
 for(const z of zs){
  for(let k=0;k<32;k++)block(road,-190+(k+.5)*11.875,-.052,z,11.875,.089,9)
  for(let x=-186;x<190;x+=6)if(!xs.some(q=>Math.abs(x-q)<6)&&!(z===-15.5&&Math.abs(x)<21))block(paint,x,.001,z,2.4,.01,.113)
 }
 for(const x of xs)for(let j=0;j<zs.length-1;j++){
  const lo=zs[j],hi=zs[j+1],d=hi-lo,z=(hi+lo)/2
  if(x===0&&j===2)continue
  for(let k=0;k<3;k++)block(cross,x,-.053,z+(k-1)*(d-9)/3,9,.094,(d-9)/3)
  for(let k=lo+8;k<hi-6;k+=6)block(paint,x,.001,k,.11,.01,2.5)
 }
 function storefront(x,z,H,hardware=false){
  const cream=opaque('plaster','#fff0d4','Concrete'),oak=opaque('oak','#703614'),teal=opaque('velvet','#072628')
  const brass=opaque('brass','#f2ad58'),bulb=opaque('opal','#ffedcd'),tile=opaque('travertine','#dbbd99','Concrete')
  bulb.emissiveColor=new B.Color3(1,.72,.4)
  const pane=new B.StandardMaterial('clear glazing',scene)
  pane.alpha=.095;pane.diffuseColor=C('#97e8fc');pane.backFaceCulling=false;pane.disableDepthWrite=true
  // Local depth runs inward from the street. The permanent shell has a 2.12 m opening.
  const box=(m,u,y,v,w,h,d)=>block(m,x+u,y,z-v,w,h,d)
  const barrier=(u,v,w,d,h)=>solid(x+u,z-v,w,d,h)
  if(hardware){
   // Brick & Beam has a single baked exterior. Keep it intact behind the public annex.
   place('bld-hardware',x,6.025,z-13.34,10.13,12.05,11.99,0,124)
   barrier(0,13.34,10.13,11.99,12.05)
   lots.push([x,z-9.67,10.7,19.34,0])
   box(dark,0,3.66,3.47,10.98,.36,7.86)
   box(brass,0,3.82,3.47,11,.045,7.91)
   label('BRICK & BEAM   /   HARDWARE',x,3.55,z+.5,8.25,.84,pi)
  }else box(walls[1],0,(H+3.5)/2,5,26,H-3.5,10)
  const back=hardware?.16:2.8
  box(teal,0,1.75,7.2+back/2,10.4,3.5,back);barrier(0,7.2+back/2,10.4,back,H)
  box(tile,0,.009,3.6,10.4,.04,7.2)
  box(cream,0,3.35,3.6,10.4,.3,7.2)
  for(let k=-6;k<=6;k++)box(oak,k*.8,.03,3.6,.007,.002,7.2)
  for(let k=1;k<9;k++)box(oak,0,.031,k*.8,10.4,.002,.007)
  box(teal,0,2.86,0,2.12,.68,.28)
  for(const sign of [-1,1]){
   if(hardware){
    box(walls[2],sign*5.28,1.75,3.68,.2,3.5,7.36);barrier(sign*5.28,3.68,.2,7.36,H)
   }else box(walls[1],sign*9.1,1.75,5,7.8,3.5,10);if(!hardware)barrier(sign*9.1,5,7.8,10.44,H)
   box(cream,sign*5.17,1.6,3.6,.06,3.2,7.2)
   box(oak,sign*5.1,.48,3.6,.09,.96,7.2)
   box(brass,sign*5.1,.96,3.6,.11,.035,7.2)
   const u=sign*3.13
   barrier(u,0,4.14,.32,3.5)
   box(teal,u,.23,0,4.14,.46,.32)
   box(teal,u,2.99,0,4.14,.42,.32)
   for(const j of [-1,1]){
    box(cream,u+2*j,1.62,0,.14,2.32,.36)
    box(dark,u+1.90*j,1.62,0,.06,2.32,.2)
    box(cream,u,1.62+j*1.16,0,4.14,.1,.46)
    box(dark,u,1.62+j*1.08,0,3.75,.055,.19)
   }
   box(dark,u,1.62,0,.046,2.14,.11);box(dark,u,2.23,0,3.76,.053,.11)
   const sheet=B.MeshBuilder.CreatePlane('shop glass',{width:3.76,height:2.12},scene)
   sheet.position.set(x+u,1.62,z);sheet.material=pane
   // Door leaves folded back along the inner reveals.
   place('town-door',x+sign*1.23,1.26,z-.81,1.23,2.48,.26,-sign*pi/2,45)
   barrier(sign*1.23,.81,.26,1.23,2.5)
   for(let k=0;k<17;k++)box(oak,sign*(3.12+k*.12),1.6,7.14,.065,3.2,.09)
   box(teal,u,.039,4.01,3.27,.014,4.42)
   box(brass,u,.047,4.01,3.09,.004,4.24);box(teal,u,.05,4.01,3,.004,4.15)
   for(const v of [2.1,5.3]){
    box(dark,u,2.9,v,.024,.62,.024)
    box(brass,u,2.58,v,.61,.09,.61);box(bulb,u,2.5,v,.52,.075,.52)
   }
   box(bulb,sign*4.93,3.17,3.7,.065,.05,6.8)
   if(hardware){
    // Two open benches. Keep the centre clear all the way to the rear display.
    box(dark,u,.51,3.6,2.51,.92,1.14)
    box(oak,u,1.01,3.6,2.64,.08,1.25)
    box(bulb,u,.94,2.99,2.48,.024,.025)
    barrier(u,3.6,2.64,1.25,1.05)
    label(sign<0?'01   /   GPU CARDS':'02   /   4U SERVERS',x+u,.68,z-3,2.15,.29,pi)
    for(const dx of [-.62,.62]){
     if(sign<0){
      box(slate,u+dx,1.10,3.6,.86,.1,.26)
      place('kit2-gpu-fhfl',x+u+dx,1.33,z-3.6,.114,.36,.774,dx>0?-pi/2:pi/2,24)
     }else place('hall-four',x+u+dx,1.237,z-3.6,.85,.374,1.045,0,26)
    }
    for(const dx of [-1.36,1.36])box(rail,u+dx,1.21,6.53,.065,2.36,1.06)
    for(const y of [.4,1.03,1.66,2.29]){
     box(dark,u,y,6.53,2.68,.07,1.05)
     box(bulb,u,y-.038,6.08,2.49,.014,.035)
     if(y<2)for(const dx of [-.64,.64]){
      if(sign<0)place('gpu',x+u+dx,y+.176,z-6.42,.78,.281,.087,0,25)
      else place('hall-four',x+u+dx,y+.199,z-6.53,.74,.327,.91,pi,25)
     }
    }
    barrier(u,6.53,2.8,1.07,2.4)
    continue
   }
   box(oak,u,.47,4,1.33,.085,.76);barrier(u,4,1.33,.76,.51)
   for(const j of [-1,1])box(dark,u+j*.52,.24,4,.06,.38,.68)
   for(const [id,v,w,h,d,a,off] of [
    ['Sofa',5.54,2.094,1.148,1.176,0,0],['Chair',2.54,1.01,.86,.87,pi,0],
    ['Lamp',5.32,.35,1.48,.34,0,sign*1.42],['Shelf',6.91,1.36,1.68,.48,0,0]
   ]){
    place('lounge:'+id,x+u+off,(id==='Shelf'?.029:.053)+h/2,z-v,w,h,d,a,52)
    if(id!=='Shelf')box(dark,u+off,.052,v,w*.99,.002,d*.97)
    barrier(u+off,v,w,d,h)
   }
  }
  if(hardware){
   label('OPEN',x,2.86,z+.17,1.7,.4,pi)
   label('03   /   NETWORK',x,2.52,z-7.12,3.1,.4,pi)
   for(const u of [-1.4,1.4])box(oak,u,1.09,6.55,.08,2.12,1.12)
   for(const y of [.51,1.11,1.71]){
    box(rail,0,y,6.55,2.74,.06,1.12)
    place('hall-switch',x,y+.145,z-6.54,1.87,.23,1.036,0,28)
   }
   barrier(0,6.55,2.89,1.12,2.13)
   place('service-cart',x+3.1,.651,z-1.54,1.45,1.24,.99,pi,25)
   barrier(3.1,1.54,1.45,.99,1.27)
   return
  }
  place('lounge:Console',x,.69,z-6.8,1.45,1.32,.61,pi,52)
  barrier(0,6.8,1.45,.61,1.32)
  label('WAYFARER    /    READING ROOM',x,2.22,z-7.16,5.52,.66,pi)
  label('OPEN',x,2.86,z+.17,1.7,.4,pi)
 }
 function terrace(x,z,dir,i){
  const a=dir>0?pi:0,D=10,W=26,H=7.8+(i%3)*3.15
  if(i===2){storefront(x,-20.65,3.5,true);return}
  const front=z+dir*5
  lots.push([x,z,W,D,0])
  if(i===1)storefront(x,front,H)
  else {solid(x,z,W,D+.44,H);block(walls[i%5],x,H/2,z,W,H,D)}
  block(dark,x,H,z,W+.54,.38,D+.55)
  block(rail,x,3.68,z,W+.2,.19,D+.21)
  for(const side of [-1,1]){
   const f=z+side*5,r=side>0?pi:0
   for(let k=-3;k<=3;k++){
    if(i!==1||side<0||Math.abs(k)>1)facade(k===0?'Entry':'Store',x+k*3.54,1.63,f+side*.1,k===0?2.35:3.22,3.15,.3,r,78)
    for(let y=5.89;y<H-1;y+=3.15)facade(k%3?'Sash':'Bay',x+k*3.54,y,f+side*.15,2.02,2.45,.45,r,66)
   }
   block(slate,x,3.25,f+side*.48,W,.22,1.02)
  }
  for(const k of [-1,1])for(let y=2;y<H-1;y+=3.15)for(const q of [-2.4,2.4])facade('Mill',x+k*13.1,y,z+q,2.24,2.52,.32,-k*pi/2,62)
  if(i%2)facade('Escape',x+13.6,H*.5,z,5,H-.6,1.5,pi/2,42)
  if(i<8)label(['CEDAR  MARKET','WAYFARER   /   CAFÉ','BRICK & BEAM','CIVIC   /   01','VALLEY  CINEMA','CENTRAL  POST','MAPLE  HOUSE','UNION  SQUARE'][i],x,3.72,front+dir*.61,10,.91,a)
 }
 function house(x,z,i){
  solid(x,z,10,8.44,6);lots.push([x,z,10,8,1])
  block(walls[i%5],x,2.94,z,10,5.88,8)
  block(dark,x,.19,z,10.12,.38,8.12)
  for(const side of [-1,1]){
   const o=B.MeshBuilder.CreateBox('hip',{width:5.92,height:.24,depth:8.78},scene)
   o.position.set(x+side*2.65,6.91,z);o.rotation.z=-side*.397;o.material=slate
   const a=side>0?pi:0
   for(let k=0;k<12;k++)block(walls[i%5],x,5.96+k*.18,z+side*3.92,10-k*.85,.19,.14)
   place('town-door',x,1.22,z+side*4.12,1.37,2.39,.33,a,62)
   for(const k of [-3,0,3])for(const y of [1.63,4.45])if(k||y>2)place('town-window',x+k,y,z+side*4.12,1.75,1.52,.35,a,62)
   block(dark,x,2.79,z+side*4.49,3,.16,1.26)
   for(const q of [-2,2])for(const y of [1.63,4.45])place('town-window',x+side*5.1,y,z+q,1.55,1.48,.31,-side*pi/2,52)
   for(const k of [-1.28,1.28])block(rail,x,1.4,z+side*4.96,.13,2.8,.13)
  }
 }
 function depot(x,z,i){
  const w=26,d=17
  solid(x,z,w,d+.7,8);lots.push([x,z,w,d,2])
  block(slate,x,4,z,w,8,d);block(dark,x,8,z,26.6,.42,17.6)
  place('dc-hall-door',x,2.2,z-8.65,4.4,4.4,1.2,pi)
  for(const k of [-9,-5,5,9]){
   facade('Mill',x+k,3.4,z-8.66,3.54,4.78,.42)
   place('dc-chiller',x+k,9.4,z,3.22,2.4,6.4)
   place('dc-vent',x+k,3.8,z+8.65,3.02,2.2,1.2,pi)
  }
  label('NORTH   /   HALL  '+(i+1),x,6.6,z-8.61,11,1.4,0)
 }
 let shops=2,facilities=0
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const x=xs[i]+22,z=(zs[j]+zs[j+1])/2,d=zs[j+1]-zs[j]-9,seed=i+j*8
  if(j===2&&(i===3||i===4||i===5))continue
  block(pave,x,-.065,z,35,.124,d-.02)
  for(const sign of [-1,1]){
   block(rail,x,-.008,z+sign*(d/2-.15),34.98,.04,.22)
   block(rail,x+sign*17.35,-.009,z,.22,.04,d-.02)
  }
  if((j===3||j===6)&&i%3===0||j===5&&i===4)depot(x,z,facilities++)
  else if((i+j)%5===0&&j!==1||i===1&&j===1){
   const h=30+(i%3)*4
   place(seed%2?'sky-glass':'sky-deco',x,h/2,z,17,h,17,0,235)
   lots.push([x,z,17,17,3]);solid(x,z,16.8,16.8,h)
  }else if(j===1||j===3||j===5||j===7)terrace(x,z,1,j===1&&i===3?0:j===1&&i===4?1:shops++)
  else {
   block(lawn,x,-.043,z,28,.1,d-6)
   block(pave,x,-.025,z,3.5,.071,d-5.9)
   for(const k of [-8,8]){house(x+k,z,seed+(k>0?1:0));block(pave,x+k,-.022,z,3,.067,d-5.9)}
  }
  for(const k of [-1,1]){
   const X=x+k*14.84,Z=z+d/2-2.14
   shade(X,Z,5,5);place((i+j+k+1)%3?'tree-maple':'tree-pine',X,4.25,Z,5.7,8.5,5.7,0,82)
   place('town-light',x+k*11,2.71,z-d/2+1.1,1.76,5.42,.47,0,57)
  }
  if(seed%3===0||j===1){
   const parking=j===1&&i===0?9:7
   place('lite-crossover',x-parking,.86,z+d/2-1.68,2,1.7,4.52,pi/2,75)
   shade(x-parking,z+d/2-1.68,5.5,2.7);solid(x-parking,z+d/2-1.68,4.5,2,1.65)
  }
 }
 for(const x of [-28,28]){
  block(pave,x,-.07,12,22,.12,44)
  for(let i=0;i<4;i++)place('tree-pine',x,5,-4+i*11,6,10,6)
 }
 block(pave,0,-.082,13,35,.14,45)
 block(pave,66,-.081,12,35,.14,44)
 label('05B   /   EXPANSION',58,2,-5,9,1.1,0)
 for(const x of [54,62])block(dark,x,1,-4.9,.13,2,.13)
 // Each material gets one instanced draw. Only resubmit transforms after a change of cell.
 function upload(mesh,ms){
  if(!ms.length){mesh.setEnabled(false);return}
  const data=new Float32Array(ms.length*16)
  ms.forEach((m,i)=>m.copyToArray(data,i*16))
  mesh.thinInstanceSetBuffer('matrix',data,16,true);mesh.setEnabled(true)
 }
 for(const [material,ms] of batches){
  const mesh=B.MeshBuilder.CreateBox('streets',{size:1},scene)
  mesh.material=material;mesh.isPickable=false;upload(mesh,ms)
 }
 for(const [x,z,w,d] of lots)shade(x,z,w+4,d+4)
 const shadeMesh=B.MeshBuilder.CreateGround('street shadows',{width:1,height:1},scene)
 shadeMesh.isPickable=false;shadeMesh.material=scene.getMeshByName('ambient').material.clone('soft');shadeMesh.material.alpha=.52
 upload(shadeMesh,shadows)
 let here=new V(0,1,-15)
 const ready=new Set(),busy=new Set()
 function refresh(l){
  const ms=l.items.filter(o=>Math.hypot(o.x-here.x,o.z-here.z)<o.dist*(touch?.85:1))
  if(ms.length===l.old?.length&&ms.every((m,i)=>m===l.old[i]))return
  l.old=ms;upload(l.mesh,ms.map(o=>o.world))
 }
 const profiles={"morgan": [-22, -19, "Morgan", "I’ll meet the crew at the hall."], "leena": [22, -19, "Leena", "One last review and we can sign off."], "town-activist": [-24, -21, "Community advocate", "Please hear us out."], "town-organizer": [-20, -21, "Organizer", "Everyone gets a turn to speak."], "town-chair": [20, -21, "Chair", "Let’s open the floor for questions."], "town-councilor": [24, -21, "Councilor", "I’ll bring your questions to the council."], "associate": [-54, -21, "Sammy Ying", "Victor has the latest parts list."]};
 const wear=createWardrobe(B,load)
 const team=fieldTeam(-16.8,-21.25)
 async function loadAgent(a){
  a.requested=true
  try{
   const lite=()=>load(a.key+'-lod1')
   const {root,g}=await (touch||innerWidth<650?lite():load(a.key).catch(lite))
   root.setEnabled(false)
   for(const c of g.animationGroups)c.stop()
   const [idle,walk]=['Idle','Walk'].map(n=>g.animationGroups.find(c=>c.name===n))
   if(!idle||!walk)return
   idle.start(true);walk.start(true);walk.weight=0;idle.weight=1
   root.rotationQuaternion=null
   Object.assign(a,{root,idle,walk})
   wear(g,a.key);ready.add(a.key)
  }catch{console.warn('Visitor unavailable',a.key)}
 }
 const residents=[]
 async function stream(n){
  const {root,g}=await load(n)
  if(profiles[n]){
   const [x,z,name,line]=profiles[n],walking=n==='morgan'||n==='leena'
   for(const a of g.animationGroups)a.stop()
   const bones=g.skeletons[0]?.bones.map(b=>b.getTransformNode())
   if(n==='associate'){
    wear(g,n)
    for(const i of [3,8]){
     const sign=i===3?1:-1
     bones[i].rotationQuaternion=null;bones[i].rotation.set(.035,.025*sign,-sign*.315)
     bones[i+1].rotationQuaternion=null;bones[i+1].rotation.x=-.17
    }
    bones[1].rotationQuaternion=null;bones[2].rotationQuaternion=null
   }else g.animationGroups.find(a=>a.name===(walking?'Walking':'Idle')).start(true)
   const y=.01-root.getHierarchyBoundingVectors(true).min.y
   root.position.set(x,y,z)
   residents.push({root,x,z,y,name,line,walking,bones:n==='associate'?bones:null})
   ready.add(n);return
  }
  if(n==='town-neighbor'||n==='town-planner'){
   for(const a of g.animationGroups)a.stop()
   const side=n==='town-planner'?1:-1
   const walk=g.animationGroups.find(a=>a.name==='Walk')
   walk.start(true,.84);walkers.push({root,side});ready.add(n);return
  }
  const multi=n==='town-facades'||n==='lounge',tree=n.startsWith('tree-')
  const bounds=root.getHierarchyBoundingVectors(true)
  const originals=g.meshes.slice(1)
  const parts=originals.map(o=>[o,o.computeWorldMatrix(true).clone()])
  for(const [mesh,original] of parts){
   if(mesh.sourceMesh){mesh.dispose();continue}
   if(!mesh.getTotalVertices()||tree&&mesh.name==='wood'){mesh.setEnabled(false);continue}
   const items=pending.get(multi?n+':'+mesh.name:n)
   if(!items){mesh.setEnabled(false);continue}
   const b=multi?mesh.getBoundingInfo().boundingBox:null
   const lo=b?b.minimumWorld:bounds.min,hi=b?b.maximumWorld:bounds.max
   const size=hi.subtract(lo),ctr=hi.add(lo).scale(.5)
   const norm=M.Translation(-ctr.x,-ctr.y,-ctr.z).multiply(M.Scaling(1/size.x,1/size.y,1/size.z))
   const local=parts.filter(([m])=>m===mesh||m.sourceMesh===mesh).map(([,w])=>w.multiply(norm))
   mesh.parent=null;mesh.position.setAll(0);mesh.scaling.setAll(1);mesh.rotationQuaternion=null;mesh.rotation.setAll(0);mesh.isPickable=false
   if(mesh.material){mesh.material.backFaceCulling=false;if(n==='town-light')mesh.material.albedoColor=C('#495765')}
   const l={mesh,items:local.flatMap(m=>items.map(o=>({...o,world:m.multiply(o.m)})))}
   layers.push(l);refresh(l)
  }
  ready.add(n)
 }
 const ids=[...new Set([...pending.keys()].map(n=>n.split(':')[0])),'town-neighbor','town-planner',...Object.keys(profiles)]
 async function pump(){
  for(const n of ids){
   if(n==='lounge'&&Math.hypot(here.x-22,here.z+25)>21)continue
   if(busy.has(n)||(profiles[n]?Math.hypot(profiles[n][0]-here.x,profiles[n][1]-here.z)>18:n!=='lounge'&&!n.startsWith('town-')&&![...pending.get(n)].some(o=>Math.hypot(o.x-here.x,o.z-here.z)<o.dist+22)))continue
   busy.add(n);try{await stream(n)}catch(e){console.warn('District unavailable',n,String(e))}
   await new Promise(resolve=>setTimeout(resolve,95))
  }
 }
 let cell='',loading=false
 scene.onBeforeRenderObservable.add(()=>{
  const s=performance.now()/1000
  const dt=document.querySelector('dialog[open]')?0:Math.min(.08,scene.getEngine().getDeltaTime()/1000)
  for(const a of locals)stroll(a,dt)
  for(const a of team){
   const near=Math.hypot(here.x-a.x,here.z-a.z)<11.5
   if(near&&!a.requested)loadAgent(a)
   if(!a.root)continue
   if(a.root.isEnabled()!==near){
    a.root.setEnabled(near)
    for(const clip of [a.walk,a.idle])near?clip.restart():clip.pause()
   }
   if(!near)continue
   const {x,angle,w}=fieldPose(a,scene.getEngine().getDeltaTime()/1000)
   a.root.position.set(x,.01,a.z);a.root.rotation.y=pi+angle
   a.walk.weight=w;a.idle.weight=1-w
  }
  for(const {root,x,y,z,walking,bones} of residents){
   const near=Math.hypot(x-here.x,z-here.z)<32
   if(root.isEnabled()!==near)root.setEnabled(near)
   if(!near)continue
   if(walking){
    const a=s*.8
    root.position.set(x+1.65*Math.sin(a),y,z+1.65*Math.cos(a))
    root.rotationQuaternion=null;root.rotation.y=a+pi/2
   }
   if(bones){bones[1].rotation.y=.06*Math.sin(s);bones[2].rotation.x=.055*Math.sin(s*2)}
  }
  for(const {root,side} of walkers){
   const t=(s*1.06+20+side*9)%36
   root.position.set(side*19+9-Math.abs(t-18),.006,-23)
   root.rotationQuaternion=null;root.rotation.y=t<18?pi/2:-pi/2
  }
 })
 const stops=[['Hall 04',0,-15,0],['Market',-20,-13,-2.9],['Café',22,-14,pi],['Homes',8,-44,2.23],['North Hall',-162,37,.36],['Skyline',-83,-14,2.35],['05B',58,-15,0],['East End',132,168,pi/2],['Terminal',176,249,pi],['Agents',-14.55,-15,pi],['Victor',-58,-17,pi],['Hardware',-154,-12,pi],['06C',76,-9,0]]
 const dock=document.createElement('button'),map=document.createElement('dialog')
 dock.id='townmap';dock.setAttribute('aria-label','Open town map');dock.title='Open town map (M)';dock.innerHTML='<canvas width="244" height="222" aria-hidden="true"></canvas><span>Map · M</span>'
 map.id='valley';map.innerHTML='<button id="closeMap">Close</button><strong>Cedar Valley</strong><p>380 × 352 m　/　North ↑</p><canvas width="760" height="704"></canvas><p id="brief"></p><div id="pins"></div><button id="jump">Travel</button>'
 document.body.append(dock,map)
 const build=document.getElementById('mode')
 let raw,path,unlocked=false
 try{raw=localStorage.getItem(key);path=brief(raw);unlocked=path.stage===15}catch{}
 const briefing=map.querySelector('#brief')
 briefing.textContent=path?.title||'Save unavailable · Free walk only'
 const merchant=supplier(scene,load,()=>raw,v=>{raw=v;path=brief(v)},wear)
 let goal=path?.story===1&&unlocked?6:path?.stage>=12&&!path.story?0:1
 const pins=map.querySelector('#pins'),jump=map.querySelector('#jump')
 stops.forEach(([name],i)=>{
  const b=document.createElement('button');b.textContent=(i+1)+' '+name;b.onclick=()=>{goal=i;draw()};pins.append(b)
 })
 jump.onclick=()=>{const [,x,z,r]=stops[goal];map.close();travel(x,z,r)}
 map.querySelector('#closeMap').onclick=()=>map.close()
 dock.onclick=()=>{map.showModal();draw()}
 addEventListener('keydown',e=>{if(!document.getElementById('supply').open&&!guide.open&&!e.repeat&&e.code==='KeyM'){if(map.open)map.close();else dock.click()}})
 const inspect=document.createElement('button'),guide=document.createElement('dialog')
 inspect.id='hardwareGuide';inspect.hidden=true;inspect.textContent='Inspect hardware'
 inspect.style.cssText='position:fixed;bottom:23%;left:50%;transform:translateX(-50%);background:#97efff;color:#07222a;white-space:nowrap;touch-action:none'
 guide.id='hardwareSheet';guide.setAttribute('aria-labelledby','displayTitle')
 guide.style.cssText='background:#071c2cf5;color:white;border:1px solid #518799;border-radius:16px;max-width:min(92vw,380px);max-height:80dvh;padding:22px;line-height:1.5'
 guide.innerHTML='<small>BRICK & BEAM　 /　 DISPLAY GUIDE</small><h2 id="displayTitle"></h2><p></p><div style="color:#91efff"></div><p>Display samples only. Reserve the next kit with Victor or fit parts inside Hall 05B.</p><button>Find Victor</button> <button>Close</button>'
 document.body.append(inspect,guide)
 const exhibits=[
  ['GPU cards','These are enlarged individual cards. The Rack A sled holds eight. Fit the chassis first.',1],
  ['4U servers','The chassis houses the sled and memory. Inspect the installed parts in the open tray at 05B.',0],
  ['Network switches','The Ethernet display illustrates a switch. Each rack needs its own fabric kit. Connect them after commissioning to bring the cluster online.',3]]
 let exhibit=0
 inspect.onclick=()=>{
  if(inspect.hidden||document.querySelector('dialog[open]'))return
  const [title,copy,index]=exhibits[exhibit]
  guide.querySelector('h2').textContent=title
  guide.querySelector('p').textContent=copy
  let state
  try{state=lot(raw)}catch{}
  const status=!state?'Unlock 05B in Build mode':state.installed>index?'Installed':(state.supply|(state.stock&6))&(1<<index)?'Prepaid':state.installed===index?'Next in sequence':'Earlier parts required'
  guide.querySelector('div').textContent='Rack A · '+parts[index][0]+' · '+parts[index][1].toLocaleString('en-US')+' cr · '+status
  stop();guide.showModal()
 }
 // A swipe on the canvas can suppress the next synthetic click on touch.
 inspect.onpointerup=e=>{
  if(e.pointerType!=='touch'||!e.isPrimary||document.elementFromPoint(e.clientX,e.clientY)!==inspect)return
  e.preventDefault();inspect.click()
 }
 guide.lastElementChild.onclick=()=>guide.close()
 guide.querySelector('button').onclick=()=>{guide.close();goal=stops.findIndex(([n])=>n==='Victor');dock.click()}

 let angle=0
 function draw(){
  const [title,x,z]=stops[goal]
  const range=Math.round(Math.hypot(x-here.x,z-here.z))
  dock.lastChild.textContent=title+' · '+range+'m'
  jump.textContent='Travel to '+title
  ;[...pins.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(goal===i)))
  for(const node of map.open?[map,dock]:[dock]){
   const c=node.querySelector('canvas'),g=c.getContext('2d'),wide=node===map,k=wide?2:1.6
   g.setTransform(1,0,0,1,0,0);g.fillStyle='#081721';g.fillRect(0,0,c.width,c.height)
   g.translate(c.width/2,c.height/2);g.scale(k,-k);g.translate(wide?0:-here.x,wide?-82:-here.z)
   g.fillStyle='#12313b';g.fillRect(-190,-94,380,352)
   g.fillStyle='#3b555c'
   for(const X of xs)g.fillRect(X-4,-80,8,330)
   for(const Z of zs)g.fillRect(-190,Z-4,380,8)
   g.fillStyle='#12313b';g.fillRect(-4,-11,8,47)
   for(const [X,Z,w,d,t] of lots){g.fillStyle=['#6d7d82','#799383','#268b98','#82756c'][t];g.fillRect(X-w/2,Z-d/2,w,d)}
   g.fillStyle='#00c7f6';g.fillRect(-14,-3,28,27);g.strokeStyle='#00c7f6';g.strokeRect(50,-3,16,18);g.strokeRect(74,0,8,8)
   if(wide)for(const [idx,[n,X,Z]] of stops.entries()){
    g.save();g.translate(X,idx===0?Z+13:Z);g.scale(.5,-.5);g.fillStyle='#051728';g.fillRect(-15,-15,30,30);g.fillStyle='#fff';g.font='bold 25px Arial';g.textAlign='center';g.fillText(String(idx+1),0,9);g.restore()
   }
   g.strokeStyle='#ffce74';g.lineWidth=2;g.beginPath();g.arc(x,z,6,0,pi*2);g.stroke()
   g.setLineDash([3,3]);g.beginPath();g.moveTo(here.x,here.z);g.lineTo(x,z);g.stroke();g.setLineDash([])
   g.translate(here.x,here.z);g.rotate(-angle);g.fillStyle='white';g.beginPath();g.moveTo(0,7);g.lineTo(-5,-5);g.lineTo(5,-5);g.fill()
  }
 }
 const tickRush=makeRushClock()
 let cached,recordRush
 function flush(next){
  try{
   if(raw!==localStorage.getItem(key)){recordRush=null;return false}
   const updated=JSON.stringify({...JSON.parse(raw),rush:next})
   localStorage.setItem(key,updated);cached=raw=updated;recordRush=next
   return true
  }catch{recordRush=null;return false}
 }
 function flushPending(){if(recordRush?.remaining)flush(recordRush)}
 addEventListener('pagehide',flushPending)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushPending()})
 function rate(dt){
  if(raw!==cached){
   cached=raw;recordRush=path?.stage===15?JSON.parse(raw)?.rush:null
  }
  return tickRush(recordRush,dt,!!document.querySelector('dialog[open]'),flush)
 }
 const annex=parcel(scene,mat,addBox,label,stop,()=>raw,v=>{raw=v;path=brief(v)},flushPending)
 const districtFrame=(p,yaw)=>{
  here=p.clone();angle=yaw;showPeople(merchant(p))
  const sun=Math.min(1,Math.max(0,Math.max(Math.abs(p.x)-14,-p.z-6,p.z-23)/7))
  scene.getLightByName('hemiFill').intensity=.44+sun*.61
  scene.getLightByName('sunLight').intensity=1.35+sun*.69
  scene.fogDensity=.012-sun*.005
  const cellKey=Math.floor(p.x/9)+':'+Math.floor(p.z/9)
  if(cellKey!==cell){cell=cellKey;layers.forEach(refresh)}
  if(!loading&&busy.size<ids.length){loading=true;pump().finally(()=>loading=false)}
  document.body.dataset.district=[...ready].join(',')
  if(p.z>24||p.z< -18||Math.abs(p.x)>16||Math.abs(p.x)<17&&p.z< -8&&Math.cos(yaw)<0){
   document.getElementById('zone').textContent='CEDAR VALLEY  /  FREE WALK'
   document.getElementById('title').textContent=Math.abs(p.x-22)<5.2&&p.z< -25.25&&p.z> -32.45?'Wayfarer Café':p.z< -45?'Maple Heights':p.z< -15?'Market Street':p.z>38?'North District':'Campus Way'
   document.getElementById('hint').textContent='Tap map for destinations'
  }
  const near=Math.hypot(p.x-58,p.z+5)<17
  if(near&&unlocked&&path?.story===1){
   try{raw=record(localStorage,raw,'arrival');path=brief(raw);briefing.textContent=path.title}
   catch{path=null;briefing.textContent='Save changed · Refresh before continuing'}
  }
  build.textContent=near&&unlocked?'Enter 05B →':'Build a hall →'
  build.href=near&&unlocked?'?mode=build&lot=05B':'?mode=build'
  if(near){document.getElementById('title').textContent='05B · Expansion';document.getElementById('hint').textContent=unlocked?'Open your saved construction site':'Unlock in Build mode'}
  if(path&&Math.hypot(p.x,p.z+12)<10&&path.stage>=12&&!path.story){
   build.href='?mode=build&mission=security';build.textContent='Security drill'
  }
  if(path&&(near||p.z< -8||Math.abs(p.x)>16))document.getElementById('hint').textContent=path.title
  const speaker=residents.find(a=>Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<3)
  if(speaker)document.getElementById('hint').textContent=speaker.name+' · '+speaker.line
  let contact,range=2.65
  for(const a of locals){
   if(!a.root?.isEnabled()||a.inside&&p.z>=-25.25)continue
   const d=Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)
   if(d<range){range=d;contact=a}
  }
  if(contact)document.getElementById('hint').textContent=people[contact.id][0]+' · '+contact.line
  const dx=p.x+154,depth=-20.65-p.z
  const inShop=Math.abs(dx)<5.15&&depth>0&&depth<7.2
  inspect.hidden=!inShop
  if(inShop){
   exhibit=depth>4.6&&Math.abs(dx)<1.65?2:dx<0?0:1
   const text='Inspect · '+exhibits[exhibit][0]
   if(inspect.textContent!==text)inspect.textContent=text
   document.getElementById('title').textContent='Brick & Beam'
   document.getElementById('hint').textContent='Cards right · Servers left · Switches ahead'
  }
  annex(p)
  draw()
 }
 districtFrame.rate=rate
 return districtFrame
}
