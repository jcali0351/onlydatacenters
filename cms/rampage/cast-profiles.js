// Fictional adult biographies. These never set simulation flags or player stats.
// Script excerpts are read only in the profile, never directed at a passerby.
const scripts={
 'agent-hale':['Freeze! FBI!','Drop your gun. Now!','Hands where I can see them!',"Damn it! You're not getting away."],
 'agent-brooks':["Federal agent! Don't move!",'FBI! Drop your weapon!','Back away. This ends now.',"You're under arrest."]
}
export function fieldTeam(x,z){
 return [{key:'agent-hale',name:'Marcus Hale',x,z,time:0,speed:1.541},{key:'agent-brooks',name:'Evelyn Brooks',x:x+4.5,z,time:2.1,speed:1.491}]
}
// An in-place walk cycle, eased into a stationary look at each end of the path.
export function fieldPose(a,dt){
 a.time=(a.time+Math.min(dt,.06))%12
 const t=a.time%6,sign=a.time<6?1:-1,e=.28,T=2.22
 const w=Math.max(0,Math.min(1,t/e,(T-t)/e))
 const d=t<e?t*t/(2*e):t<T-e?t-e/2:T-e-Math.max(0,T-t)**2/(2*e)
 const turn=Math.min(1,Math.max(0,(t-T+.15)/.65))
 const depart=Math.max(0,Math.min(1,(t-5.32)/.68))
 const angle=(1-turn*turn*(3-2*turn)-depart*depart*(3-2*depart))*sign*Math.PI/2
 a.moving=w>.1
 return {x:a.x+sign*a.speed*(d-(T-e)/2),angle,w}
}
export const people={
 'agent-hale':['Marcus Hale','FBI agent',46,'FBI','Special Agent · Veteran investigator','Hale keeps a pocket calendar of every promise he makes. He came to Cedar Valley to untangle a string of missing deliveries.','Supports independent oversight and limits on automated surveillance.','Interviews','★'],
 'agent-brooks':['Evelyn Brooks','FBI agent',34,'FBI','Special Agent · Cybercrime investigator','A former fraud analyst who remembers voices better than faces. Brooks is helping local shops reconcile disputed orders.','Advocates privacy protections and a right to challenge automated decisions.','Digital evidence','★'],
 victor:['Victor Wang','Broker',42,'Triad','Parts supplier','Former auction clerk who remembers every lot number. Keeps his best leads for repeat customers.','Favors independent trade and public bidding records. Wants small shops to have access to compute.','Negotiation','◇'],
 'companion-evening':['Mei Ying','Visitor',34,'Independent','Guest curator','Collects oral histories of vanished shopfronts. She came to record the last season of the old market.','Supports arts funding and consent for digital archives. Skeptical of synthetic voices.','Oral history','✧'],
 'companion-tang':['Phillip Tong','Enforcer',38,'Triad','Broker’s colleague','A former tournament official with a quiet, exacting manner. He insists on signed agreements.','Favors neighborhood mediation and a human review of automated decisions.','Dispute resolution','♜'],
 associate:['Sammy Ying','Associate',47,'Triad','Business contact','Once kept the books at a busy freight depot. Patient with people, impatient with missing invoices.','Wants transparent procurement and stronger protections for contract workers.','Accounting','▤'],
 morgan:['Morgan','Site engineer',36,'Campus team','Site colleague','Worked the night shift through college. Loves solving problems with a pencil and a folded street map.','Supports local apprenticeships and development tied to hiring commitments.','Site coordination','⚙'],
 leena:['Leena','Commissioning',31,'Campus team','Commissioning engineer','Started in a repair café. She keeps a pocket notebook of small failures that taught her something.','Favors right-to-repair laws and independent testing before new technology rolls out.','Quality review','✓'],
 activist:['Alex Reed','Advocate',28,'Civic forum','Community advocate','A patient library assistant who turned a reading group into an open public forum.','Wants public resource reports before expansion. Opposes replacing public services with AI.','Public speaking','◎'],
 neighbor:['Jess Bell','Resident',45,'Market Street','Bakery owner','Opens the bakery before dawn. Knows which neighbors need a hand and who takes coffee black.','Supports small business relief. Worried about energy bills and automated hiring.','Local knowledge','⌂'],
 organizer:['Robin Ellis','Organizer',39,'Civic forum','Community coordinator','Started a tool library with two friends. Turns noisy meetings into practical volunteer projects.','Supports participatory budgeting and open access to town data.','Organizing','✳'],
 planner:['Drew Park','Planner',50,'Town office','Urban planner','Grew up above a bus depot and sketches street improvements on the ride home.','Supports denser housing near transit and public review of planning algorithms.','Urban design','▦'],
 chair:['Kit Avery','Chair',56,'Civic forum','Hearing chair','A retired teacher who takes pride in giving the last speaker the same time as the first.','Favors open meetings and a vote on major developments. Wants human oversight of AI.','Moderation','◉'],
 councilor:['Sam Rivers','Councilor',43,'Town office','Elected representative','Former parks volunteer who holds office hours at the café. Wants a town where graduates can stay.','Backs campus jobs if new investment also funds parks and affordable housing.','Negotiation','✦']
}
export function dossiers(clear){
 const css=document.createElement('style')
 css.textContent=`
 .cvTag,#cvSheet{box-sizing:border-box;color:#f1fbff;background:#061520f5;border:1px solid #537786;border-radius:11px;font:13px/1.45 system-ui;text-transform:none;letter-spacing:normal;text-align:left;box-shadow:0 5px 18px #00121c55}
 button.cvTag{position:fixed;z-index:12;top:0;left:0;width:132px;height:42px;padding:4px 5px;display:flex;align-items:center;gap:6px;cursor:pointer;touch-action:manipulation;pointer-events:auto}
 .cvTag[hidden]{display:none!important}.cvTag b,.cvTag small{display:block;line-height:15px;white-space:nowrap}.cvTag small{font-size:11px;color:#a5d7e9}
 .cvTag i,#cvSheet i{display:grid;place-items:center;font:19px system-ui;background:#12394b;color:#82e6ff;width:27px;height:29px;border-radius:7px}
 .cvTag:after{content:"";position:absolute;bottom:1px;left:40px;right:9px;height:2px;background:#65edbe;border-radius:2px}
 .cvTag[data-rest]:after{background:#ffbe64}
 button.cvTag:hover,button.cvTag:focus-visible,#cvSheet :focus-visible{outline:2px solid #60deff}
 #cvSheet{margin:auto 4vw auto auto;padding:21px;width:min(356px,92vw);max-height:84dvh;overflow:auto;pointer-events:auto;border-top:3px solid #00c7f6}
 #cvSheet::backdrop{background:#00131f40}
 #cvSheet .cvHead{display:flex;gap:10px;align-items:center}
 #cvSheet h2{margin:13px 0 2px;font:700 26px/1.2 system-ui;color:white}
 #cvSheet i{width:40px;height:40px;font-size:24px}
 #cvSheet small{color:#77dfff;letter-spacing:1.6px;font-weight:700}
 #cvSheet button{margin-left:auto;padding:8px 11px;border:1px solid #608393;border-radius:8px;background:#102c3c;color:white;cursor:pointer}
 #cvSheet p{margin:10px 0;line-height:1.55;color:#d3e4eb}
 #cvSheet output{display:block;color:#85f8d4;border-left:3px solid;padding:4px 9px;background:#15333b;margin:14px 0}
 #cvSheet .cvNearby{display:flex;gap:5px;flex-wrap:wrap}
 #cvSheet .cvNearby button{margin:0;padding:7px 10px;font:600 12px system-ui}
 #cvSheet .cvNearby button[aria-pressed=true]{color:#001520;background:#7ae5ff}
 #cvSheet .cvGala{border-left:2px solid #4adbf9;background:#102939;padding:12px;margin:12px 0}
 #cvSheet .cvGala small,#cvSheet .cvGala strong{display:block;color:#8deaff;font:700 11px/1.55 system-ui;letter-spacing:.05em}
 #cvSheet .cvGala button{display:block;width:100%;margin:5px 0;min-height:42px;padding:9px;color:white;background:#173e54;border:1px solid #396077;white-space:normal;text-align:left;font:600 13px/1.3 system-ui;letter-spacing:0;text-transform:none}
 #cvSheet .cvGala button:hover{background:#20546d}
 #cvSheet summary{padding:12px 0;cursor:pointer;color:#80e7ff;border-top:1px solid #345361;font-weight:bold}
 @media(max-width:600px){button.cvTag{width:122px;font-size:12px}#cvSheet{margin:auto auto 4vh}}
 `
 document.head.append(css)
 const d=document.createElement('dialog');d.id='cvSheet';d.setAttribute('aria-labelledby','cvName')
 d.innerHTML='<div class="cvHead"><i></i><small>PEOPLE / PROFILE</small><button type="button">Close</button></div><h2 id="cvName"></h2><span></span><output></output><p></p><details><summary>Background &amp; politics</summary><b></b><p></p><small>LOCAL POLITICS &amp; TECH</small><p></p></details><div class="cvNearby" aria-label="Nearby people"></div>'
 document.body.append(d)
 const q=s=>d.querySelector(s),buttons=new Map()
 let current,first,prior
 q('button').onclick=()=>d.close()
 d.onclose=()=>{if(d.open)return;current=null;clear(false);if(prior?.isConnected&&!prior.hidden)prior.focus({preventScroll:true})}
 function show(b){
  if(!b||b.hidden||document.querySelector('dialog[open]'))return
  prior=b;current=b.dataset.person
  render(current)
  clear(true);d.showModal()
 }
 // The two games share one browser-local story record. No wallet mutations.
 function gala(){
  const storageKey='odc.story.gala.mei.v1',box=document.createElement('section')
  box.className='cvGala';box.setAttribute('aria-label','Gala guest check')
  q('details').before(box)
  const scene={
   start:['Evening. Victor said the architecture down that corridor is the best part of the building.',[['How are you enjoying the gala?','talk'],['Check guest pass','pass'],['Explain the hall is restricted','deny']]],
   talk:['The music is wonderful. Could I take a quick look at the server hall before the quartet starts again?',[['Check guest pass','pass'],['Explain the hall is restricted','deny']]],
   pass:['Here you go. Grand Ballroom and Terrace. Looks like they left the quietest rooms off my itinerary.',[['Direct Mei to the public terrace','escort'],['Decline hall access','deny'],['Review site report','review']]],
   deny:['Fair enough. Perhaps the terrace jazz is better company than cooling fans anyway.',[['Direct Mei to the public terrace','escort'],['Review site report','review'],['Finish · Access declined','declined']]],
   escort:['A view of the city and a little music? I’ll take it. Enjoy the rest of your watch.',[['Finish · Public terrace','public']]],
   review:['Visitor asked about the server hall. Access remains restricted. Send this note to the fictional site desk?',[['File site report','reported'],['Back to conversation','deny']]],
   public:['Guest redirected to the public terrace.'],declined:['Restricted access declined.'],reported:['Report filed in the site log. Hall access remains restricted.']
  }
  let raw
  function add(tag,text){
   const el=document.createElement(tag);el.textContent=text;box.append(el);return el
  }
  function draw(focus=false){
   box.replaceChildren()
   const title=add('small','GALA   /   GUEST CHECK')
   title.tabIndex=-1
   try{
    raw=localStorage.getItem(storageKey)
    const record=raw===null?{v:1,node:'start',points:0}:JSON.parse(raw)
    const k=record.node
    if(typeof k!=='string'||!Object.hasOwn(scene,k)||record.v!==1||Object.keys(record).length!==3)throw Error()
    const [line,choices]=scene[k]
    if(record.points!==(choices?0:150))throw Error()
    title.textContent+=choices?k==='review'?'   ·   SITE DESK':'   ·   MEI YING':'   ·   CLOSED'
    add('p',choices&&k!=='review'?'“'+line+'”':line).setAttribute('aria-live','polite')
    if(!choices)add('strong','150 story points earned · Saved on this browser')
    for(const [label,to] of choices||[]){
     const b=add('button',label);b.type='button';b.dataset.gala=to
     b.onclick=async()=>{
      if(!box.contains(b)||b.disabled)return
      box.querySelectorAll('button').forEach(el=>el.disabled=true)
      const from=raw
      try{
       const write=()=>{
        if(localStorage.getItem(storageKey)===from)
         localStorage.setItem(storageKey,JSON.stringify({v:1,node:to,points:scene[to][1]?0:150}))
       }
       if(navigator.locks)await navigator.locks.request(storageKey,write)
       else write()
       if(box.isConnected&&d.open)draw(true)
      }catch{box.replaceChildren();add('p','Progress could not be saved. Reopen the profile to retry.')}
     }
    }
   }catch{add('p','Story save unavailable. Existing progress has been left untouched.')}
   if(focus)title.focus()
  }
  draw()
 }
 function render(key){
  d.querySelector('.cvGala')?.remove()
  current=key
  const [name,role,age,group,job,bio,outlook,skill,icon]=people[current]
  q('i').textContent=icon;q('h2').textContent=name;q('span').textContent=role+'  ·  '+age+' years  ·  '+group
  q('output').textContent=around.get(current)||'Out of view'
  q('p').textContent=bio;q('b').textContent=job+'  /  '+skill
  q('details p').textContent=current==='victor'?'Supplier relationship · Use Trade nearby to see current stock and prices.':'Community contact · '+group
  d.querySelector('.cvTranscript')?.remove()
  if(Object.hasOwn(scripts,key)){
   const box=document.createElement('div');box.className='cvTranscript'
   const heading=document.createElement('small');heading.textContent='TRAINING SCRIPT  /  CAPTIONS'
   const text=document.createElement('p'),next=document.createElement('button');next.type='button'
   let index=0
   function line(){
    text.textContent='“'+scripts[key][index]+'”'
    next.textContent='Next line · '+(index+1)+' / 4'
   }
   next.onclick=()=>{index=(index+1)%4;line()};line()
   text.setAttribute('aria-live','polite')
   box.append(heading,text,next);q('details').before(box)
   box.style.marginBottom='12px'
  }
  q('details p:last-child').textContent=outlook;q('details').open=false
  q('.cvNearby').replaceChildren()
  for(const k of around.keys()){
   const btn=document.createElement('button')
   btn.textContent=people[k][0];btn.setAttribute('aria-pressed',String(k===key))
   btn.onclick=()=>{render(k);q('button').focus({preventScroll:true})}
   q('.cvNearby').append(btn)
  }
  if(key==='companion-evening')gala()
  inspect(d,key)
  d.scrollTop=0
 }
 addEventListener('keydown',e=>{
  if(d.open){
   e.stopImmediatePropagation()
   if(e.code==='Escape'||e.code==='KeyN'){e.preventDefault();if(!e.repeat)d.close()}
  }else if(e.code==='KeyN'&&first&&!first.hidden&&!document.querySelector('dialog[open]')){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)show(first)
  }
 },true)
 const used=[],around=new Map()
 function begin(){first=null;used.length=0;around.clear()}
 function tag(key,x,y,state){
  if(!Object.hasOwn(people,key))return false
  const small=innerWidth<600,w=small?122:132
  if(x>0&&x<innerWidth&&y>0&&y<innerHeight&&!around.has(key))around.set(key,state)
  if(used.length>=(small?2:4)||x<w/2+4||x>innerWidth-w/2-4||y<94||y>innerHeight*.74||used.some(a=>a.dataset.person===key||Math.abs(a.cx-x)<w+4&&Math.abs(a.cy-y)<46))return false
  let b=buttons.get(key)
  if(!b){
   b=document.createElement('button');b.type='button';b.className='cvTag';b.dataset.person=key
   const [name,role,,,,,,,icon]=people[key]
   b.innerHTML='<i aria-hidden="true">'+icon+'</i><span><b>'+name+'</b><small>'+role+'</small></span>'
   b.title='Open profile · N for nearest'
   b.onpointerdown=e=>b.setPointerCapture(e.pointerId);b.onclick=()=>show(b);buttons.set(key,b);document.body.append(b)
  }
  b.cx=x;b.cy=y;b.hidden=false
  if(b.dataset.state!==state){b.dataset.state=state;b.toggleAttribute('data-rest',state==='Recovering');b.setAttribute('aria-label',people[key][0]+' · '+state+' · Profile')}
  b.style.transform='translate('+Math.round(x-w/2)+'px,'+Math.round(y-21)+'px)'
  const hint=!first&&document.pointerLockElement?' · N':''
  const text=people[key][1]+hint
  if(b.lastElementChild.lastElementChild.textContent!==text)b.lastElementChild.lastElementChild.textContent=text
  if(!first)first=b
  used.push(b);return true
 }
 function end(){
  for(const b of buttons.values())if(!used.includes(b))b.hidden=true
  if(d.open){
   const state=around.get(current)||'Out of view'
   if(q('output').textContent!==state)q('output').textContent=state
  }
 }
 return {begin,tag,end,open:()=>d.open}
}

// 013A cosmetic catalog subset. The world and inspector use the same packaged meshes.
const parts={
 pack:['gear','pack','Field pack'],radio:['gear','gadget','Site radio'],
 amber:['gun-ak47-lite','','Amber · stowed prop'],modular:['gun-m4-lite','','Modular · stowed prop']
}
// Chest-local *visual* offsets derived from the four bind poses. No simulation state.
export const wardrobe={
 'companion-tang':[-.139,['pack',0,.015,-.233,.76,0],['amber',-.025,.05,-.327,.45,1.04]],
 associate:[0,['pack',0,.094,-.224,.68,0],['modular',.01,.117,-.332,.425,-1.13]],
 'agent-hale':[-.042,['pack',0,-.012,-.218,.86,0],['radio',-.117,.029,.173,.68,-.07]],
 'agent-brooks':[-.056,['radio',.104,.022,.133,.61,.07],['pack',0,.026,-.195,.65,0]]
}
const base=new URL('/studio/cast/',location.href)
const objects=new Map()
function threePart(loader,id){
 const [file,node]=parts[id]
 if(!objects.has(file))objects.set(file,loader.loadAsync(new URL(file+'.glb',base).href).then(g=>g.scene))
 return objects.get(file).then(root=>{
  const m=(node?root.getObjectByName(node):root.children[0]).clone()
  m.position.setScalar(0);m.name='Wardrobe · '+id
  return m
 })
}
export function dress(T,loader,actor,key){
 const bone=actor.getObjectByName('Chest')
 if(!bone||!wardrobe[key])return
 const [pitch,...kit]=wardrobe[key]
 for(const [id,x,y,z,scale,roll] of kit){
  threePart(loader,id).then(m=>{
   const pivot=new T.Group();pivot.rotation.x=-pitch
   m.scale.multiplyScalar(scale);m.rotation.z=roll;m.position.set(x,y,z)
   pivot.add(m);bone.add(pivot)
  }).catch(()=>{})
 }
}
export function createWardrobe(B,load){
 const cache=new Map()
 return (g,key)=>{
  const chest=g.skeletons[0]?.bones.find(b=>b.name==='Chest')?.getTransformNode()
  if(!chest||!wardrobe[key])return
  const [pitch,...kit]=wardrobe[key]
  for(const [id,x,y,z,scale,roll] of kit){
   const [file,node]=parts[id]
   if(!cache.has(file))cache.set(file,load(file).then(({root,g})=>{
    root.setEnabled(false);return g.meshes.slice(1)
   }))
   cache.get(file).then(meshes=>{
    const source=node?meshes.find(m=>m.name===node):meshes[0]
    if(!source)return
    const pivot=new B.TransformNode('Costume',chest.getScene())
    pivot.parent=chest;pivot.rotation.x=-pitch
    const m=source.clone('Wardrobe · '+id,pivot,true)
    m.isPickable=false;m.rotationQuaternion=null;m.rotation.set(0,0,roll)
    m.scaling.scaleInPlace(scale);m.position.set(x,y,z);m.setEnabled(true)
   }).catch(()=>{})
  }
 }
}
let renderer
function inspect(d,key){
 d.querySelector('.cvKit')?.remove()
 if(!Object.hasOwn(wardrobe,key))return
 const card=document.createElement('div'),label=document.createElement('small'),tools=document.createElement('div')
 card.className='cvKit';card.style.margin='12px 0'
 label.textContent='INSPECT  /  COSMETIC GEAR'
 tools.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0'
 const frame=document.createElement('div')
 card.append(label,tools,frame);d.querySelector('details').before(card)
 let sequence=0
 for(const [id] of wardrobe[key].slice(1).sort((a,b)=>Number(a[0]==='pack')-Number(b[0]==='pack'))){
  const button=document.createElement('button')
  button.type='button';button.style.cssText='margin:0;padding:7px 9px;font-size:12px'
  button.textContent=parts[id][2];tools.append(button)
  button.onclick=async()=>{
   const token=++sequence
   frame.textContent='Opening model…'
   const active=()=>token===sequence&&d.open&&card.isConnected
   try{
    const [T,lib]=await Promise.all([import(new URL('../vendor/three.module.min.js',base).href),import(new URL('loader.js',base).href)])
    const Loader=lib.factory(T).GLTFLoader
    const m=await threePart(new Loader(),id)
    if(!active())return
    renderer??=new T.WebGLRenderer({antialias:true,alpha:false})
    const r=renderer,canvas=r.domElement
    canvas.style.cssText='width:100%;height:auto;aspect-ratio:12/7;display:block;touch-action:pan-y;border-radius:10px;cursor:grab'
    canvas.setAttribute('aria-label',button.textContent+' · drag to rotate')
    r.setSize(600,350,false)
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,600/350,.01,30)
    scene.background=new T.Color(0x274254)
    const sun=new T.DirectionalLight(0xfff3e4,2.6);sun.position.set(3,4,5)
    const group=new T.Group(),bounds=new T.Box3().setFromObject(m),size=bounds.getSize(new T.Vector3())
    m.position.sub(bounds.getCenter(new T.Vector3()))
    group.scale.setScalar(1/Math.max(size.y,size.x*.66,size.z));group.add(m)
    group.rotation.set(.11,id==='pack'?2.75:.32,.02)
    scene.add(group,sun,new T.HemisphereLight(0xffffff,0xc4d8e8,2.1));cam.position.z=2.55
    const turn=by=>{if(active()){group.rotation.y+=by;r.render(scene,cam)}}
    let start=null
    canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
    canvas.onpointermove=e=>{if(start!==null){turn((e.clientX-start)*.02);start=e.clientX}}
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{start=null}
    const controls=document.createElement('div');controls.style.cssText='display:flex;gap:6px;margin-top:5px'
    for(const [text,fn] of [['↶ Left',()=>turn(-.6)],['Right ↷',()=>turn(.6)],['Hide',()=>frame.replaceChildren()]]){
     const b=document.createElement('button');b.type='button';b.textContent=text;b.style.margin='0';b.onclick=fn;controls.append(b)
    }
    frame.replaceChildren(canvas,controls);turn(0)
    controls.scrollIntoView({block:'nearest'})
   }catch{if(active())frame.textContent='Model preview unavailable.'}
  }
 }
}
