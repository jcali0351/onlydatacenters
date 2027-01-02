import {key,read,steps} from './route.js'
import {lot,workloads} from './lot.js'

export function tablet({scene,cam,load,stop,site,expansion,campaign}){
 const $=id=>document.getElementById(id)
 const trigger=document.createElement('button')
 trigger.id='tablet';trigger.textContent='Tablet';trigger.title='Engineering tablet (T)'
 trigger.setAttribute('aria-haspopup','dialog')
 $('view').before(trigger)
 const style=document.createElement('style')
 style.textContent=`
 #tablet{border-color:#54dfff;color:#98ecff}
 @media(max-width:380px){header:has(#tablet){gap:2px;padding-inline:4px}header:has(#tablet) :is(a,button){padding-inline:4px;font-size:11px}}
 body:has(#pad43[open])>:not(#world,#pad43){visibility:hidden!important}
 #pad43{--line:#204458;color:#eafaff;background:radial-gradient(ellipse at 20% 0%,#10384c,transparent 65%),#041320;
 border:1px solid #44829a;padding:clamp(12px,2vw,28px);border-radius:8px;max-height:none;max-width:none;overflow:auto;
 box-shadow:0 0 0 5px #07131c,0 0 55px #02111d77;font:500 clamp(12px,1.45vw,16px)/1.4 system-ui}
 #pad43::backdrop{background:#00101c33}
 #pad43[open]{display:flex;flex-direction:column;gap:12px}
 #pad43 [hidden]{display:none!important}
 #pad43 nav{display:flex;justify-content:space-between;align-items:center;gap:8px}
 #pad43 nav span,#check43{color:#91eaff;font:600 11px/1.5 monospace;letter-spacing:1.5px}
 #pad43 button:focus-visible,#pad43 a:focus-visible{outline:2px solid white}
 #start43{margin:auto 0;text-align:center}
 #start43 img{display:block;width:77%;margin:0 auto 9%;animation:rise43 1.3s ease-out both}
 #start43 progress{display:block;width:76%;margin:12px auto;accent-color:#5feaff;height:8px}
 #check43{min-height:36px}
 #grid43{display:grid;grid-template-columns:1fr 1fr;gap:8px}
 #grid43 div{border:1px solid var(--line);border-radius:8px;background:#092332;padding:9px 12px}
 #grid43 strong{display:block;letter-spacing:0;font-size:1.14em;margin:3px 0}
 #grid43 label{font:600 10px monospace;letter-spacing:1.2px;color:#69e3ff}
 #grid43 span{color:#b0ccdc;font-size:.85em}
 #read43 h2{margin:0 0 10px}
 #foot43{margin-top:auto}
 #foot43 button,#foot43 a{background:#82eaff;color:#042134}
 @keyframes rise43{from{opacity:.1;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
 @media(prefers-reduced-motion:reduce){#start43 img{animation:none}}
 @media(max-width:580px){#grid43{grid-template-columns:1fr 1fr;gap:6px}#grid43 div{padding:7px;min-width:0}#grid43 strong{font-size:12px}#note43{margin:6px 0}#grid43 strong{margin:0}#pad43[open]{gap:6px}}
 `
 document.head.append(style)
 const screen=document.createElement('dialog')
 screen.id='pad43';screen.setAttribute('aria-label','ODC Matrix engineering tablet')
 screen.innerHTML=`<nav><span>ODC MATRIX / ENGINEERING</span><button id="stow43">Close</button></nav>
 <div id="start43"><img alt="ODC Matrix"><progress max="3600" aria-label="Startup"></progress><div id="check43" aria-live="polite"></div><button id="skip43">Skip boot</button></div>
 <div id="read43" hidden><h2></h2><div id="grid43"></div><p id="note43"></p></div>
 <nav id="foot43" hidden><span>SIMULATION</span><a id="build43">Construction</a><button id="return43">Return to hall</button></nav>`
 document.body.append(screen)
 const logo=screen.querySelector('img'),bar=screen.querySelector('progress')
 logo.onerror=()=>{logo.hidden=true}
 let model,loading,frame=0,began=0,last='',active=false
 function layout(){
  if(!screen.open)return
  const portrait=innerWidth<innerHeight*.92
  const ratio=portrait?240/366:366/240
  const w=Math.min(portrait?innerWidth*.755:innerWidth*.8,innerHeight*(portrait?.78:.73)*ratio,800)
  screen.style.width=w+'px';screen.style.height=w/ratio+'px'
  if(model){
   model.rotation.z=portrait?Math.PI/2:0
   model.position.z=(portrait?.24:.366)*innerHeight/(2*w*Math.tan(cam.fov/2))+.002
  }
 }
 function snapshot(){
  const grid=$('grid43')
  function cell(name,title,detail){
   const box=document.createElement('div')
   for(const [tag,text] of [['label',name],['strong',title],['span',detail]]){
    const line=document.createElement(tag);line.textContent=text;box.append(line)
   }
   grid.append(box)
  }
  grid.replaceChildren()
  $('build43').hidden=campaign;$('return43').hidden=!campaign
  $('return43').textContent=expansion?'Return to 05B':'Return to 04A'
  try{
   const raw=localStorage.getItem(key)
   const unlocked=JSON.parse(raw)?.n===15
   $('build43').href=unlocked?'?mode=build&lot=05B':'?mode=build'
   if(!unlocked){
    const n=read(raw)
    screen.querySelector('h2').textContent='Cedar Valley · 04A'
    cell('CONSTRUCTION',n+' / '+steps.length+' steps',steps[n]||'Hall complete')
    cell('EXPANSION','Hall 05B','Complete 04A to begin')
    $('note43').textContent='Open construction to continue your site.'
    return
   }
   const s=lot(raw),a=s.audit,{tickets}=workloads(s)
   screen.querySelector('h2').textContent='Hall 05B · '+s.list.length+'/41 pieces'
   cell('POWER',a.power+' / '+a.supply+' draw',s.reservePower+' distribution reserve · '+(s.strip?'Distribution fitted':'Standard feed'))
   cell('COOLING',a.heat+' / '+a.cooling+' load',a.cooling?Math.max(0,a.cooling-a.heat)+' spare · '+(s.manifold?'Manifold fitted':'Standard'):'Cooling offline')
   cell('RACKS',s.online?'Commissioned':'Pending','A '+s.installed+'/4 · B '+s.bCount+'/4')
   cell('FABRIC',s.linked?'Linked':'Disconnected',s.clusterGPUs+' GPUs · '+s.workloadScore+' points')
   $('note43').textContent=tickets.map(t=>t.name+' '+(t.done?'✓':t.eligible?'ready':'blocked')).join('  ·  ')
  }catch{
   grid.replaceChildren();$('build43').hidden=true
   screen.querySelector('h2').textContent='Site data unavailable'
   $('note43').textContent='Existing progress protected.'
  }
 }
 function finish(){
  cancelAnimationFrame(frame)
  if(!screen.open||active)return
  active=true;$('start43').hidden=true;$('read43').hidden=$('foot43').hidden=false
  snapshot();$('stow43').focus({preventScroll:true});screen.scrollTop=0
 }
 function animate(){
  if(!screen.open||active)return
  const ms=performance.now()-began
  if(ms>=3600){finish();return}
  const check=['01   /   DISPLAY','02   /   SITE RECORD','03   /   TELEMETRY'][Math.floor(ms/1200)]
  if(check!==last){last=check;$('check43').textContent=check}
  bar.value=ms;frame=requestAnimationFrame(animate)
 }
 function close(){
  cancelAnimationFrame(frame);active=false;model?.setEnabled(false);stop()
  if(screen.open)screen.close()
  trigger.focus({preventScroll:true})
 }
 function open(){
  if(document.querySelector('dialog[open]')||site?.busy)return
  stop();active=false;last='';began=performance.now()
  $('start43').hidden=false;$('read43').hidden=$('foot43').hidden=true
  if(!logo.src)logo.src='/brand/logo.svg?v=4062a4793f'
  screen.showModal();screen.scrollTop=0;layout()
  if(model)model.setEnabled(true)
  else if(!loading){
   loading=true
   load('tool-tablet').then(({root,g})=>{
    root.setEnabled(false);root.parent=cam;root.rotationQuaternion=null;root.scaling.set(1,1,-1)
    for(const m of g.meshes){m.renderingGroupId=3;m.receiveShadows=false}
    model=root;layout();root.setEnabled(screen.open)
   }).catch(()=>{loading=false})
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish()
  else animate()
 }
 trigger.onclick=open
 $('stow43').onclick=$('return43').onclick=close
 $('skip43').onclick=finish
 screen.oncancel=e=>{e.preventDefault();close()}
 window.addEventListener('resize',layout)
 window.addEventListener('keydown',e=>{
  if(e.code==='KeyT'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   e.stopImmediatePropagation();if(!e.repeat)screen.open?close():open()
  }else if(screen.open){
   e.stopImmediatePropagation()
   if(e.key==='Escape'){e.preventDefault();close()}
  }
 },true)
 window.addEventListener('storage',e=>{if(screen.open&&active&&e.key===key)snapshot()})
 return ()=>{if(trigger.hidden!==!!site?.busy)trigger.hidden=!!site?.busy}
}
