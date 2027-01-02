import * as B from '@babylonjs/core'
const V=B.Vector3,$=id=>document.getElementById(id)
export async function encounter(scene,cam,actor,contact,load,settle){
 const hud=document.createElement('section');hud.id='security'
 hud.innerHTML='<div id="shield"></div><div id="signals"><button id="quiet">Sound off</button><button id="motion"></button><button id="hold">Pause</button></div><div id="deck"><strong id="call" aria-live="polite"></strong><div id="tip"></div><button id="start">Start defense</button><div id="keys" hidden><button id="one">1 · Arc</button><button id="two">2 · Ion</button><button id="three">3 · Flux</button></div></div>'
 document.body.append(hud);document.body.classList.add('drill')
 for(const el of document.querySelectorAll('aside,footer,#view,#reset,#mode'))el.hidden=true
 $('mode').style.display='none';document.querySelector('header small').textContent='04A · SECURITY'
 const exit=document.querySelector('header a');exit.href='?mode=build';exit.textContent='Build mode'
 $('start').disabled=true;$('call').textContent='Preparing the perimeter…'
 let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,sound=false
 const audio=['steel','body','stone1','stone2'].map(s=>{const a=new Audio('../cast/foley-'+s+'.mp3');a.preload='none';a.volume=.38;return a})
 const distant=new Audio('../cast/s29-distant.mp3')
 distant.preload='none';distant.volume=.17
 function stop(){for(const a of audio)a.pause();distant.pause()}
 function cue(k){if(sound&&!document.hidden){const a=audio[k];a.currentTime=0;a.play().catch(()=>{$('tip').textContent='Audio unavailable'})}}
 $('quiet').onclick=()=>{sound=!sound;$('quiet').textContent=sound?'Sound on':'Sound off';if(!sound)stop();else cue(0)}
 const color=(hex)=>{const m=new B.StandardMaterial(hex,scene);m.disableLighting=true;m.emissiveColor=B.Color3.FromHexString(hex);return m}
 const sparks=[color('#ffcc68'),color('#ff7737'),color('#483b3a')],blue=color('#3adfff')
 function plane(tex){
  const m=color('#ffffff'),t=new B.Texture('../cast/'+tex,scene,true,true,B.Texture.BILINEAR_SAMPLINGMODE)
  t.hasAlpha=true;t.uScale=t.vScale=.196;m.emissiveColor=B.Color3.Black();m.emissiveTexture=t;m.opacityTexture=t;m.backFaceCulling=false;m.disableDepthWrite=true
  const p=B.MeshBuilder.CreatePlane('Plume',{size:1},scene);p.billboardMode=B.Mesh.BILLBOARDMODE_ALL;p.material=m;p.isPickable=false;p.setEnabled(false);return {p,t,m}
 }
 const pool=Array.from({length:2},()=>({time:10,layers:[plane('cloud25.png'),plane('billow25.webp')],bits:Array.from({length:24},(_,j)=>{
  const o=B.MeshBuilder.CreateBox('Ember',{size:j%3===2?.064:.024},scene);o.material=sparks[j%3];o.isPickable=false;o.setEnabled(false);return o
 })}))
 function fx(o,dt){
  if(o.time>3)return
  o.time+=dt
  for(const [i,{p,t,m}] of o.layers.entries()){
   const k=(o.time-i*.19)/(i?2.45:1.64)
   p.setEnabled(!reduced&&k>=0&&k<1);if(!p.isEnabled())continue
   const f=Math.min(24,Math.floor(25*k));t.uOffset=.002+f%5*.2;t.vOffset=.802-Math.floor(f/5)*.2
   p.position.set(o.x+i*.31,o.y+1.1+k*(i?2.05:1.42),o.z-i*.12)
   p.scaling.setAll((i?2.8:3.5)+k*1.45);m.alpha=Math.min(1,(1-k)*4)*(i?.65:1)
  }
  o.bits.forEach((a,j)=>{
   const k=o.time*(.8+j%6*.095);a.setEnabled(!reduced&&k<1)
   if(k<1){a.position.set(o.x+Math.cos(j*2.4)*k*1.85,o.y+.12+4*k*(1-k)*(1+j%5*.49),o.z+Math.sin(j*2.4)*k*1.6);a.rotation.set(k*6,j,k*12);a.scaling.y=j%3===2?1:3}
  })
 }
 let models;try{models=await Promise.all(['foe-wasteland','bot-spider-mid','foe-operator','bot-riot'].map(load))}catch{ $('call').textContent='Models unavailable. Return to Build mode to retry.'; $('signals').hidden=true;return {walking:false,tick(){}} }
 const units=models.map(({root,g},i)=>{
  const bot=i%2===1,anchor=new B.TransformNode('unit',scene)
  const b=root.getHierarchyBoundingVectors(true),s=(bot?i===1?1.05:1.95:1.82)/(b.max.y-b.min.y)
  root.parent=anchor;root.scaling.scaleInPlace(s);root.position.y=-b.min.y*s
  for(const clip of g.animationGroups)clip.stop()
  const walk=g.animationGroups.find(a=>a.name==='Walking');walk?.start(true,.5)
  const badge=document.createElement('div');badge.className='unit';hud.append(badge)
  const ring=B.MeshBuilder.CreateTorus('signal',{diameter:bot?1.65:1,thickness:.026,tessellation:40},scene)
  ring.material=blue;ring.isPickable=false
  anchor.setEnabled(false);ring.setEnabled(false)
  return {bot,anchor,ring,badge,walk,name:['Rival 01','Crawler','Rival 02','Sentinel'][i]}
 })
 const lights=new B.PointLight('fire',new V(0,2,-10),scene);lights.intensity=0;lights.range=4;lights.renderPriority=10;lights.diffuse=new B.Color3(1,.43,.11)
 const names=['Arc','Ion','Flux']
 let outcome='',phase='ready',wave=0,integrity=5,time=0,delay=0,gap=0,flash=0
 function emit(type){window.dispatchEvent(new CustomEvent('odc:babylon:security',{detail:{version:1,mission:'hall04-perimeter',type,wave:wave+1,integrity}}))}
 function render(){
  $('shield').textContent='HALL   '+integrity+'/5     •     WAVE '+(wave+1)+'/2'
  $('motion').textContent=reduced?'FX low':'FX full'
  $('hold').hidden=!['active','paused'].includes(phase);$('hold').textContent=phase==='paused'?'Resume':'Pause'
  $('keys').hidden=phase!=='active';$('start').hidden=!['ready','win','lost'].includes(phase)
  $('start').textContent=phase==='ready'?'Start defense':'Replay'
  $('call').textContent=({ready:'Hold the gate',active:'Match either signal',paused:'Defense paused',break:'Wave clear',win:'Hall secured',lost:'Shield offline'})[phase]
  $('tip').textContent=phase==='ready'?'Match labels to drain rival shields. Wrong pulses cost one shield.':phase==='active'?'Clear both units before they reach the line.':phase==='win'?outcome:phase==='lost'?'Shield lost · Try again':''
  for(const u of units){
   u.badge.hidden=!u.anchor.isEnabled()||!u.hp
   if(!u.badge.hidden){u.badge.textContent=u.name+' · '+names[u.code];u.badge.style.setProperty('--hp',u.hp/u.max*100+'%')}
  }
 }
 function spawn(){
  units.forEach((u,i)=>{
   const on=Math.floor(i/2)===wave
   u.anchor.setEnabled(on);u.ring.setEnabled(on);u.hp=u.max=(u.bot?4:3)+wave;u.code=(i+wave)%3;u.react=0;u.fade=0;u.progress=0
   u.anchor.rotation.set(0,Math.PI,0);u.anchor.scaling.setAll(1);u.walk?.play(true)
  });render()
 }
 function pause(){
  if(!['active','paused'].includes(phase))return
  phase=phase==='active'?'paused':'active';stop()
  units.forEach(u=>phase==='paused'?u.walk?.pause():u.walk?.play(true));render()
 }
 function pulse(n){
  if(phase!=='active'||gap>0)return
  gap=.16
  const a=units.slice(wave*2,wave*2+2),u=a.find(v=>v.hp&&v.code===n)
  if(!u){cue(2);if(--integrity===0){phase='lost';emit('failed')}render();return}
  u.hp--;u.react=.29;u.code=(n+1+wave)%3
  if(a.some(v=>v!==u&&v.hp&&v.code===u.code))u.code=(u.code+1)%3
  cue(u.bot?0:1)
  if(!u.hp){
   u.fade=.68;u.ring.setEnabled(false)
   if(u.bot){
    const p=u.anchor.position;Object.assign(pool[wave],{x:p.x,y:p.y,z:p.z,time:0})
    lights.position.copyFrom(p);lights.position.y+=1.4;flash=.6;cue(3)
    if(sound&&!document.hidden&&distant.paused){
     distant.currentTime=0;distant.play().catch(()=>{})
    }
   }
   if(!a.some(v=>v.hp)){phase='break';delay=2.5}
  }
  render()
 }
 $('motion').onclick=()=>{reduced=!reduced;render()}
 $('start').onclick=()=>{wave=0;integrity=5;phase='active';gap=0;spawn();emit('started')}
 $('hold').onclick=pause
 ;['one','two','three'].forEach((id,i)=>$(id).onclick=()=>pulse(i))
 addEventListener('keydown',e=>{if(!e.repeat&&['1','2','3'].includes(e.key))pulse(+e.key-1);if(e.key==='Escape'&&!e.repeat)pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(phase==='active')pause()}})
 addEventListener('pagehide',stop)
 $('start').disabled=false;spawn()
 return {walking:false,tick(){
  actor.setEnabled(false);contact.isVisible=false
  const dt=document.hidden||phase==='paused'?0:Math.min(.05,scene.getEngine().getDeltaTime()/1000)
  time+=dt;gap-=dt;flash=Math.max(0,flash-dt)
  lights.intensity=reduced?0:flash*9
  const slim=innerWidth<650
  cam.position.set(0,1.42,slim?-19.2:-16.4);cam.setTarget(new V(0,1.13,-9));cam.getViewMatrix(true);scene.updateTransformMatrix()
  for(const [i,u] of units.entries()){
   const a=u.anchor;if(!a.isEnabled())continue
   if(phase==='active'&&u.hp){u.progress+=dt/(wave?18:22);if(u.progress>=1){integrity=0;phase='lost';emit('failed');render()}}
   const x=(i%2?1:-1)*(slim?1.06:1.56)
   a.position.set(x,.022,-8.8-4.1*u.progress)
   u.ring.position.set(x,.044,a.position.z)
   u.react=Math.max(0,u.react-dt)
   a.rotation.x=reduced?0:Math.sin(u.react/.29*Math.PI)*.14
   if(u.bot)a.position.y+=.04+(reduced?0:Math.sin(time*4)*.023)
   if(!u.hp){
    u.fade=Math.max(0,u.fade-dt)
    a.scaling.setAll(Math.max(.001,u.fade/.68))
    if(!u.fade)a.setEnabled(false)
   }else{
    const pos=B.Vector3.Project(new V(x,i===1?1.55:2.22,a.position.z),B.Matrix.Identity(),scene.getTransformMatrix(),new B.Viewport(0,0,innerWidth,innerHeight))
    u.badge.style.left=Math.max(61,Math.min(innerWidth-61,pos.x))+'px';u.badge.style.top=pos.y+'px'
   }
  }
  pool.forEach(o=>fx(o,dt))
  if(phase==='break'&&(delay-=dt)<=0){if(wave===1){phase='win';outcome=settle();emit('completed');render()}else{wave++;phase='active';spawn()}}
 }}
}
