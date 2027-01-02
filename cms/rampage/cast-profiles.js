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
 function render(key){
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
