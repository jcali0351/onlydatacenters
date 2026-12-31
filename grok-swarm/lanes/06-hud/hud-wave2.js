/* Total Demolition HUD — wave 2. Load after hud.js. */
(function(global){
'use strict';
const T=global.TDHUD;
if(!T||!T._kit)throw new Error('TDHUD: load hud.js before hud-wave2.js');
const {esc,clamp,num,resolve}=T._kit;
const extra={
 hand:'<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v6m0-3a1.5 1.5 0 0 1 3 0v5c0 4-2.5 7-6.5 7h-1c-2.5 0-4-1.2-5.5-3.2L3.5 13a1.6 1.6 0 0 1 2.4-2L8 13"/>',
 pause:'<path d="M8 4v16M16 4v16" stroke-width="3"/>',
 fire:'<circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1.5"/>',
 wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6m0 6v6M3 12h6m6 0h6"/>',
 shield:'<path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
 contract:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>'
};
function ic(n){
 if(Object.prototype.hasOwnProperty.call(extra,n))return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+extra[n]+'</svg>';
 return T.icon(n);
}
let seq=0;
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function visible(e){return !!e&&e.isConnected&&!e.hidden&&getComputedStyle(e).display!=='none';}
function emit(root,type,detail){root.dispatchEvent(new CustomEvent('tdhud:'+type,{bubbles:true,detail}));}
function bar(label,value,max,cls=''){
 const m=Math.max(.0001,num(max,100)),v=clamp(num(value),0,m);
 return '<div class="tdhud-track '+cls+'" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="'+m+'" aria-valuenow="'+v+'"><span class="tdhud-fill" style="--tdhud-p:'+(v/m)+'"></span></div>';
}
const skins=new WeakMap();
function applySkin(target,key,pairs){
 target=resolve(target);
 let map=skins.get(target);if(!map){map=new Map();skins.set(target,map);}
 if(map.has(key))return map.get(key);
 const undo=[];
 pairs.forEach(([selector,classes])=>{
  const nodes=Array.from(target.querySelectorAll(selector));
  if(target.matches(selector))nodes.unshift(target);
  nodes.forEach(n=>{const added=classes.filter(c=>!n.classList.contains(c));if(added.length){n.classList.add(...added);undo.push(()=>n.classList.remove(...added));}});
 });
 const api={element:target,destroy(){undo.forEach(f=>f());map.delete(key);}};
 map.set(key,api);return api;
}
// 022B owns the contract board's behavior. Only classes are added here.
function skinContractBoard(target){
 const t=target?resolve(target):document.getElementById('msheet');
 if(!t)return null;
 return applySkin(t,'contracts',[
  ['#msheet,[data-tdhud-contract-board]',['tdhud-contract-skin']],
  ['.min',['tdhud-contract-inner']],
  ['.mbd',['tdhud-contract-board']],
  ['.mls',['tdhud-contract-list']],
  ['article',['tdhud-contract-article']],
  ['.say,.first',['tdhud-contract-brief']],
  ['.ways',['tdhud-contract-ways']],
  ['.way,.dial',['tdhud-contract-way']],
  ['button',['tdhud-skin-control']],
  ['button.main',['tdhud-skin-primary']],
  ['input[type=range]',['tdhud-skin-range']]
 ]);
}
// Dynamic repainting replaces children, so :has-based descendant selectors below
// also cover new children. The class hook can remain on the stable outer sheet.

function statRows(list){
 return '<ul class="tdhud-rpg-rows">'+(list||[]).map(s=>{
  const max=Math.max(.0001,num(s.max,100));
  const value=num(s.value);
  const display=s.display!=null?s.display:String(value);
  return '<li class="tdhud-rpg-row"><div class="tdhud-rpg-line"><span>'+esc(s.label)+'</span><b>'+esc(display)+'</b></div>'+bar(s.label,Math.abs(value),max)+'</li>';
 }).join('')+'</ul>';
}
function characterHTML(data,mode){
 data=data||{};
 const level=Math.max(1,num(data.level,1));
 const maxed=!!data.maxed||!!data.maxLevel&&level>=num(data.maxLevel);
 const xp=Math.max(0,num(data.xp)),next=Math.max(1,num(data.xpNext,120));
 const groups=[['security','Security','shield'],['engineer','Engineer','wrench']];
 return '<section class="tdhud-panel tdhud-character" aria-label="'+esc(data.title||(mode==='pause'?'Paused':'Character'))+'">'+
 '<div class="tdhud-title"><span class="tdhud-title-main">'+ic(mode==='pause'?'pause':'shield')+(mode==='pause'?'Game paused':'Character')+'</span><span class="tdhud-count">'+esc(data.location||'')+'</span></div>'+
 '<div class="tdhud-character-head"><div class="tdhud-level" aria-label="Level '+level+'"><small>LV</small><b>'+level+'</b></div><div class="tdhud-character-xp"><h3>'+esc(data.name||'Operator')+'</h3><div class="tdhud-rpg-line"><span>Level '+level+'</span><b>'+(maxed?'Maximum level':esc(xp.toLocaleString('en-US'))+' / '+esc(next.toLocaleString('en-US'))+' XP')+'</b></div>'+bar('Experience',maxed?1:xp,maxed?1:next,'tdhud-xp')+'</div></div>'+
 (mode==='pause'&&data.summary?'<p class="tdhud-character-summary">'+esc(data.summary)+'</p>':'')+
 '<div class="tdhud-rpg-groups">'+groups.map(([k,name,icon])=>{
  const g=data[k]||{};
  return '<section class="tdhud-rpg-group tdhud-rpg-'+k+'"><div class="tdhud-rpg-title"><h4>'+ic(icon)+esc(g.name||name)+'</h4>'+(g.points!=null?'<span class="tdhud-points">'+esc(g.points)+' unspent</span>':'')+'</div>'+(g.note?'<p class="tdhud-sub">'+esc(g.note)+'</p>':'')+statRows(g.stats)+((g.branches&&g.branches.length)?'<div class="tdhud-branches"><h5>Branches</h5>'+statRows(g.branches)+'</div>':'')+'</section>';
 }).join('')+'</div></section>';
}
// Convert the engine's gear.totals()/gear.weapon() output and gear.js definitions.
const STAT_KEYS={
 security:['hp','armor','dmg','crit','critd','rate','reload','mag','boom','speed','regen'],
 engineer:['build','unit','repair','sentry','dense','plant','cash','pay','luck','xp']
};
function characterFromGear(character,totals,rules){
 character=character||{};totals=totals||{};rules=rules||{};
 const defs=rules.STATS||{};
 const level=Math.max(1,num(character.level,1));
 const result={level,xp:num(character.xp),xpNext:typeof rules.need==='function'?rules.need(level):120,maxLevel:rules.MAXLEVEL||100};
 for(const k of ['security','engineer']){
  const p=(rules.PROFILES||{})[k]||{};
  result[k]={name:p.name||(k==='security'?'Security':'Engineer'),note:p.note||'',points:num((character.points||{})[k]),stats:STAT_KEYS[k].map(s=>{
   const def=defs[s]||{},v=s==='hp'&&totals.maxhp!=null?num(totals.maxhp):num(totals[s]);
   const rounded=Math.round(v*10)/10;
   return {key:s,label:def.name||s,value:v,max:s==='hp'?Math.max(200,v):s==='armor'?60:s==='critd'?Math.max(200,v):100,
    display:(def.minus&&v?'−':def.pct&&v&&s!=='crit'?'+':'')+rounded+(def.pct?'%':'')};
  }),branches:(p.branches||[]).map(([name,note],bi)=>{
   let value=0,max=0;
   Object.entries(rules.TALENTS||{}).forEach(([id,t])=>{if(t.p===k&&t.b===bi){max+=num(t.m);value+=num((character.skills||{})[id]);}});
   return {label:name,note,value,max:max||1,display:value+' / '+max};
  })};
 }
 return result;
}
let panels=new WeakMap();
function renderCharacter(target,data,mode='character'){
 const root=resolve(target);
 if(panels.has(root))return panels.get(root).update(data,mode);
 root.classList.add('tdhud');
 const original=root.dataset.tdhudCharacter;
 let current=data,currentMode=mode;
 const api={
  element:root,
  update(next,m){if(next)current=next;if(m)currentMode=m;draw();return api;},
  destroy(){root.removeEventListener('click',click);root.innerHTML='';panels.delete(root);if(original===undefined)delete root.dataset.tdhudCharacter;}
 };
 function draw(){
  const focused=root.contains(document.activeElement)&&document.activeElement.getAttribute('data-tdhud-panel-action');
  root.dataset.tdhudCharacter='';
  root.innerHTML=characterHTML(current,currentMode)+(currentMode==='pause'?'<div class="tdhud-actions tdhud-panel-actions"><button type="button" class="tdhud-btn tdhud-btn-primary" data-tdhud-panel-action="resume">Carry on</button><button type="button" class="tdhud-btn" data-tdhud-panel-action="character">Character</button><button type="button" class="tdhud-btn" data-tdhud-panel-action="settings">Settings</button></div>':(current&&current.closeLabel!==false?'<div class="tdhud-actions tdhud-panel-actions"><button type="button" class="tdhud-btn tdhud-btn-primary" data-tdhud-panel-action="close">'+esc(current&&current.closeLabel||'Close')+'</button></div>':''));
  if(focused){const f=root.querySelector('[data-tdhud-panel-action="'+focused+'"]');if(f)f.focus({preventScroll:true});}
 }
 function click(e){const b=e.target.closest('[data-tdhud-panel-action]');if(b&&root.contains(b)){const detail={action:b.dataset.tdhudPanelAction,mode:currentMode};emit(root,'panel',detail);if(current&&typeof current.onAction==='function')current.onAction(detail);}}
 root.addEventListener('click',click);
 panels.set(root,api);draw();return api;
}

function contractHTML(data,id){
 const objective=data.kind==='objective';
 const objectives=(data.objectives||[]).map(o=>typeof o==='string'?{text:o}:o);
 const choices=Array.isArray(data.choices)?data.choices:[];
 return '<div class="tdhud-dialog-head"><span class="tdhud-dialog-kicker">'+ic(objective?'mission':'contract')+esc(data.kicker||(objective?'New objective':'Contract offer'))+'</span><button type="button" class="tdhud-btn tdhud-dialog-x" data-tdhud-dialog="close" aria-label="Close">'+T.icon('close')+'</button></div>'+
 '<h2 class="tdhud-dialog-title" id="'+id+'-title" tabindex="-1">'+esc(data.title||'Contract')+'</h2>'+
 '<p class="tdhud-dialog-brief" id="'+id+'-brief">'+esc(data.briefing||'')+'</p>'+
 (data.speaker?'<p class="tdhud-sub">'+esc(data.speaker)+'</p>':'')+
 '<h3 class="tdhud-dialog-sub">Objectives</h3><ol class="tdhud-dialog-objectives">'+(objectives.length?objectives.map(o=>'<li'+(o.done?' class="tdhud-objective-complete"':'')+'>'+esc(o.text||o.label||'')+(o.optional?' <span class="tdhud-sub">(optional)</span>':'')+(o.done?' <span class="tdhud-sub">— completed</span>':'')+'</li>').join(''):'<li>Follow the briefing.</li>')+'</ol>'+
 (choices.length?'<fieldset class="tdhud-choices"><legend>Approach</legend>'+choices.map((c,i)=>'<label class="tdhud-choice"><input type="radio" name="'+id+'-choice" value="'+esc(c.id)+'"'+(i===Math.max(0,choices.findIndex(x=>x.selected))?' checked':'')+(c.disabled?' disabled':'')+'><span><b>'+esc(c.label||c.id)+'</b>'+(c.objectives&&c.objectives.length?'<small>'+c.objectives.map(o=>esc(typeof o==='string'?o:(o.label||o.text||''))).join(' · ')+'</small>':'')+'</span></label>').join('')+'</fieldset>':'')+
 '<div class="tdhud-reward tdhud-dialog-reward">'+T.icon('core')+'<div><span class="tdhud-sub">Reward</span><b>'+esc(Array.isArray(data.reward)?data.reward.join(' · '):(data.reward||'None'))+'</b></div></div>'+
 (data.note?'<p class="tdhud-dialog-note">'+esc(data.note)+'</p>':'')+
 '<div class="tdhud-dialog-actions"><button type="button" class="tdhud-btn" data-tdhud-dialog="decline">'+esc(data.declineLabel||'Decline')+'</button><button type="button" class="tdhud-btn tdhud-btn-primary" data-tdhud-dialog="accept"'+(data.disabled?' disabled':'')+'>'+esc(data.acceptLabel||(objective?'Got it':'Accept contract'))+'</button></div>';
}
let activeModal=null;
function openModal(inst,kind,html,onDone,opts={}){
 if(activeModal)return null;
 const holder=el('dialog','tdhud tdhud-dialog'+(kind==='panel'?' tdhud-dialog-wide':''));
 holder.style.containerType='normal';
 if(inst.element.classList.contains('tdhud-large'))holder.classList.add('tdhud-large');
 holder.setAttribute('aria-modal','true');
 const previous=document.activeElement;
 holder.innerHTML=html;
 if(opts.labelledby)holder.setAttribute('aria-labelledby',opts.labelledby);
 if(opts.describedby)holder.setAttribute('aria-describedby',opts.describedby);
 if(opts.label)holder.setAttribute('aria-label',opts.label);
 document.body.appendChild(holder);
 let closed=false;
 const modal={
  element:holder,kind,inst,
  close(action='close',extraData={}){
   if(closed)return;
   closed=true;
   document.removeEventListener('focusin',focusGuard,true);
   if(holder.open&&typeof holder.close==='function')holder.close();
   holder.remove();
   if(activeModal===modal)activeModal=null;
   if(previous&&previous.isConnected&&typeof previous.focus==='function')previous.focus({preventScroll:true});
   onDone(action,extraData);
  }
 };
 function focusables(){
  return Array.from(holder.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')).filter(n=>{
   if(n.hidden||!n.getClientRects().length)return false;
   if(n.matches('input[type=radio]')&&!n.checked){
    const group=Array.from(holder.querySelectorAll('input[type=radio]')).filter(r=>r.name===n.name&&!r.disabled);
    const chosen=group.find(r=>r.checked)||group[0];
    return n===chosen;
   }
   return true;
  });
 }
 function focusGuard(e){if(!closed&&!holder.contains(e.target)){(focusables()[0]||holder).focus({preventScroll:true});}}
 holder.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();modal.close('escape');});
 holder.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();modal.close('escape');return;}
  if(e.key==='Tab'){
   const f=focusables();
   if(!f.length){e.preventDefault();holder.focus();return;}
   const first=f[0],last=f[f.length-1],a=document.activeElement;
   if(e.shiftKey&&(a===first||!f.includes(a))){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&(a===last||!f.includes(a))){e.preventDefault();first.focus();}
  }else if(e.code==='KeyM'||e.key==='m'||e.key==='M'){
   // Keep M available to the game if an engine board is behind a standalone popup.
   return;
  }
  e.stopPropagation();
 });
 ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keyup'].forEach(type=>holder.addEventListener(type,e=>e.stopPropagation()));
 holder.addEventListener('click',e=>{
  const b=e.target.closest('[data-tdhud-dialog]');
  if(b&&!b.disabled){
   const choice=holder.querySelector('input[type=radio]:checked');
   modal.close(b.dataset.tdhudDialog,{choice:choice?choice.value:null});
  }
 });
 activeModal=modal;
 try{
  if(typeof holder.showModal==='function')holder.showModal();
  else{holder.setAttribute('open','');holder.classList.add('tdhud-dialog-fallback');}
 }catch(err){activeModal=null;holder.remove();throw err;}
 document.addEventListener('focusin',focusGuard,true);
 const initial=holder.querySelector('[data-tdhud-initial]')||holder.querySelector('.tdhud-dialog-title')||focusables()[0]||holder;
 initial.focus({preventScroll:true});
 return modal;
}
function externalModal(){
 return Array.from(document.querySelectorAll('#msheet,#padset')).find(visible)||null;
}

function touch(target,options={}){
 const existing=()=>options.existing?resolve(options.existing):document.getElementById('touch');
 let ext=existing();
 const root=target?resolve(target):document.createElement('div');
 const skinsExisting=new WeakMap();
 let currentMode='',listeners=[],wrapper=null,skin=null,wheelOpen=false,destroyed=false;
 let stickPointer=null;
 const held=new Map();
 let tools=(options.tools||[
  {id:'fix',name:'Repair torch',icon:'wrench'},
  {id:'pod',name:'Server pod',icon:'uptime'},
  {id:'cool',name:'Cooling unit',icon:'coolant'},
  {id:'power',name:'Generator',icon:'power'},
  {id:'sentry',name:'Sentry gun',icon:'shield'},
  {id:'wall',name:'Barrier',icon:'hammer'}
 ]).slice(0,8);
 let selected=num(options.selected,0);
 function on(n,type,fn,opt){n.addEventListener(type,fn,opt);listeners.push(()=>n.removeEventListener(type,fn,opt));}
 function send(action,phase,more={}){
  if(!options.events)return;
  const detail=Object.assign({action,phase},more);
  emit(root,'touch',detail);
  if(typeof options.onEvent==='function')options.onEvent(detail);
 }
 function skinTouch(t){
  return applySkin(t,'touch',[
   ['#touch,[data-tdhud-touch-existing]',['tdhud-touch-skin']],
   ['#stick,[data-tdhud-stick]',['tdhud-stick-skin']],
   ['button',['tdhud-touch-button']],
   ['#tFire,[data-tdhud-fire]',['tdhud-touch-fire-skin']],
   ['#tUse,[data-tdhud-interact]',['tdhud-touch-use-skin']]
  ]);
 }
 function setStick(x,y){
  if(!wrapper)return api;
  x=num(x);y=num(y);
  const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
  const s=wrapper.querySelector('.tdhud-stick');
  const r=s.getBoundingClientRect();
  const travel=Math.max(16,Math.min(r.width||112,r.height||112)*.30);
  wrapper.querySelector('.tdhud-stick-knob').style.transform='translate('+(x*travel)+'px,'+(-y*travel)+'px)';
  s.classList.toggle('tdhud-active',l>0);
  return api;
 }
 function setPressed(action,pressed){
  if(!wrapper)return api;
  wrapper.querySelectorAll('[data-tdhud-touch]').forEach(b=>{
   if(b.dataset.tdhudTouch===action){b.classList.toggle('tdhud-active',!!pressed);b.setAttribute('aria-pressed',pressed?'true':'false');}
  });
  return api;
 }
 function setWheel(open,focus=false){
  if(!wrapper)return api;
  wheelOpen=!!open;
  const w=wrapper.querySelector('.tdhud-wheel'),toggle=wrapper.querySelector('.tdhud-wheel-toggle');
  w.hidden=!wheelOpen;toggle.setAttribute('aria-expanded',String(wheelOpen));
  wrapper.classList.toggle('tdhud-wheel-open',wheelOpen);
  if(wheelOpen&&focus){const b=w.querySelectorAll('button')[selected]||w.querySelector('button');if(b)b.focus({preventScroll:true});}
  else if(!wheelOpen&&focus)toggle.focus({preventScroll:true});
  return api;
 }
 function wheelHTML(){
  return '<svg class="tdhud-wheel-ring" viewBox="0 0 240 240" aria-hidden="true" focusable="false"><circle cx="120" cy="120" r="113"/><circle cx="120" cy="120" r="34"/></svg><div class="tdhud-wheel-center" aria-hidden="true">'+ic('wheel')+'</div>'+
  tools.map((t,i)=>{const a=(-90+360*i/Math.max(1,tools.length))*Math.PI/180;
   return '<button type="button" class="tdhud-wheel-item" data-tdhud-tool="'+i+'" aria-pressed="'+(i===selected)+'" style="--tdhud-x:'+(50+Math.cos(a)*35).toFixed(2)+'%;--tdhud-y:'+(50+Math.sin(a)*35).toFixed(2)+'%">'+ic(t.icon||'crate')+'<span>'+esc(t.name)+'</span></button>';
  }).join('');
 }
 function capture(n,e){
  try{if(!n.hasPointerCapture(e.pointerId))n.setPointerCapture(e.pointerId);}catch(_){}
 }
 function release(n,id){
  try{if(n&&n.hasPointerCapture&&n.hasPointerCapture(id))n.releasePointerCapture(id);}catch(_){}
 }
 function releaseAll(){
  if(stickPointer){
   const p=stickPointer;stickPointer=null;release(p.node,p.id);setStick(0,0);send('move','end',{x:0,y:0});
  }
  for(const [id,p] of Array.from(held)){
   held.delete(id);release(p.node,id);setPressed(p.action,false);send(p.action,'end');
  }
 }
 function choose(i,focus=false){
  if(!tools[i])return api;
  selected=i;
  if(wrapper){
   wrapper.querySelectorAll('[data-tdhud-tool]').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
   const toggle=wrapper.querySelector('.tdhud-wheel-toggle');
   toggle.innerHTML=ic(tools[i].icon||'wheel')+'<span>Tools</span>';
   toggle.setAttribute('aria-label','Tool wheel, current tool: '+tools[i].name);
   setWheel(false,focus);
  }
  return api;
 }
 function reset(){
  releaseAll();
  listeners.forEach(f=>f());listeners=[];
  if(skin){skin.destroy();skin=null;}
  if(wrapper)wrapper.remove();
  wrapper=null;wheelOpen=false;
 }
 function refresh(){
  if(destroyed)return api;
  ext=existing();
  const requested=options.mode||'auto';
  let mode=requested;
  if(requested==='auto')mode=ext?'skin':'standalone';
  if((mode==='skin')&&!ext)mode='standalone';
  reset();currentMode=mode;root.classList.add('tdhud-touch-host');
  if(mode==='skin'||mode==='hide'){
   root.hidden=true;
   if(mode==='skin')skin=skinTouch(ext);
   return api;
  }
  root.hidden=false;root.classList.add('tdhud');
  wrapper=el('div','tdhud-touch'+(options.fixed?' tdhud-touch-fixed':''));
  wrapper.setAttribute('role','group');wrapper.setAttribute('aria-label','Touch controls');
  wrapper.innerHTML='<div class="tdhud-stick" role="group" tabindex="0" aria-label="Movement stick. Use arrow keys to preview movement, or drag."><span class="tdhud-stick-ticks" aria-hidden="true"></span><span class="tdhud-stick-knob" aria-hidden="true"></span></div>'+
   '<div class="tdhud-touch-actions"><button type="button" class="tdhud-touch-btn tdhud-fire" data-tdhud-touch="fire" aria-pressed="false">'+ic('fire')+'<span>'+esc(options.fireLabel||'Fire')+'</span></button>'+
   '<button type="button" class="tdhud-touch-btn tdhud-interact" data-tdhud-touch="interact" aria-pressed="false">'+ic('hand')+'<span>'+esc(options.interactLabel||'Interact')+'</span></button>'+
   '<button type="button" class="tdhud-touch-btn tdhud-wheel-toggle" aria-expanded="false" aria-controls="tdhud-wheel-'+(++seq)+'"></button></div>'+
   '<div class="tdhud-wheel" role="group" aria-label="Tool wheel" hidden></div>';
  wrapper.querySelector('.tdhud-wheel').id='tdhud-wheel-'+seq;
  root.appendChild(wrapper);
  const stick=wrapper.querySelector('.tdhud-stick'),wheel=wrapper.querySelector('.tdhud-wheel'),toggle=wrapper.querySelector('.tdhud-wheel-toggle');
  wheel.innerHTML=wheelHTML();choose(selected);
  function vector(e){
   const r=stick.getBoundingClientRect();
   let x=(e.clientX-(r.left+r.width/2))/(r.width*.36||1),y=(e.clientY-(r.top+r.height/2))/(r.height*.36||1);
   let l=Math.hypot(x,y);if(l>1){x/=l;y/=l;l=1;}
   if(l<.12){x=0;y=0;}
   return {x,y:-y};
  }
  on(stick,'pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   if(stickPointer||e.defaultPrevented)return;
   e.preventDefault();
   stickPointer={id:e.pointerId,node:stick};capture(stick,e);
   const v=vector(e);setStick(v.x,v.y);send('move','start',v);
  });
  on(stick,'pointermove',e=>{
   if(!stickPointer||stickPointer.id!==e.pointerId)return;
   const v=vector(e);setStick(v.x,v.y);send('move','move',v);
  });
  function stickEnd(e){
   if(!stickPointer||stickPointer.id!==e.pointerId)return;
   const p=stickPointer;stickPointer=null;release(p.node,p.id);setStick(0,0);send('move','end',{x:0,y:0});
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>on(stick,t,stickEnd));
  on(stick,'keydown',e=>{
   const dirs={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
   if(!dirs[e.key])return;
   e.preventDefault();e.stopPropagation();
   const v={x:dirs[e.key][0],y:dirs[e.key][1]};setStick(v.x,v.y);send('move',e.repeat?'move':'start',v);
  });
  on(stick,'keyup',e=>{if(e.key.startsWith('Arrow')){e.preventDefault();setStick(0,0);send('move','end',{x:0,y:0});}});
  on(stick,'blur',()=>{if(!stickPointer){setStick(0,0);send('move','end',{x:0,y:0});}});
  wrapper.querySelectorAll('[data-tdhud-touch]').forEach(b=>{
   const action=b.dataset.tdhudTouch;
   on(b,'pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(e.defaultPrevented||Array.from(held.values()).some(p=>p.action===action))return;
    e.preventDefault();held.set(e.pointerId,{node:b,action});capture(b,e);setPressed(action,true);send(action,'start');
   });
   function end(e){
    const p=held.get(e.pointerId);if(!p||p.node!==b)return;
    held.delete(e.pointerId);release(b,e.pointerId);setPressed(action,false);send(action,'end');
   }
   ['pointerup','pointercancel','lostpointercapture'].forEach(t=>on(b,t,end));
   let keyHeld=false;
   on(b,'keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();if(!keyHeld){keyHeld=true;setPressed(action,true);send(action,'start');}});
   function keyEnd(){if(keyHeld){keyHeld=false;setPressed(action,false);send(action,'end');}}
   on(b,'keyup',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keyEnd();}});
   on(b,'blur',keyEnd);
   on(b,'click',e=>{if(e.detail===0&&e.isTrusted===false){send(action,'start');send(action,'end');}});
  });
  // Keyboard activation above handles trusted keyboard clicks; prevent nothing else.
  on(toggle,'click',e=>{setWheel(!wheelOpen,e.detail===0);});
  on(wheel,'click',e=>{
   const b=e.target.closest('[data-tdhud-tool]');if(!b)return;
   const i=Number(b.dataset.tdhudTool);choose(i,true);
   send('tool','select',{index:i,id:tools[i].id,tool:tools[i]});
  });
  on(wheel,'keydown',e=>{
   const bs=Array.from(wheel.querySelectorAll('[data-tdhud-tool]'));let i=bs.indexOf(document.activeElement);
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setWheel(false,true);return;}
   if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key)){
    e.preventDefault();e.stopPropagation();
    if(e.key==='Home')i=0;else if(e.key==='End')i=bs.length-1;
    else i=(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+bs.length)%bs.length;
    if(bs[i])bs[i].focus();
   }
  });
  on(global,'blur',releaseAll);
  if(options.fixed)wrapper.setAttribute('data-tdhud-fixed','');
  return api;
 }
 const api={
  element:root,refresh,setStick,setPressed,setWheel,releaseAll,
  get mode(){return currentMode;},
  setTools(list,index=0){tools=(list||[]).slice(0,8);selected=clamp(num(index),0,Math.max(0,tools.length-1));if(wrapper){wrapper.querySelector('.tdhud-wheel').innerHTML=wheelHTML();choose(selected);}return api;},
  setMode(mode){options=Object.assign({},options,{mode});return refresh();},
  setLargeText(v){root.classList.toggle('tdhud-large',!!v);return api;},
  destroy(){if(destroyed)return;reset();destroyed=true;root.hidden=false;root.classList.remove('tdhud-touch-host');}
 };
 refresh();return api;
}

function extend(h,options={}){
 let fx=null,fxTimers=new Set(),damageTimer=null,large=h.element.classList.contains('tdhud-large');
 let health={value:100,max:100,level:'normal'};
 try{const s=h.getState().health;health=s;}catch(_){}
 let effectsEnabled=false,effectsContainer=null,holdEffects=false;

 function later(fn,ms){if(holdEffects)return null;const t=setTimeout(()=>{fxTimers.delete(t);fn();},ms);fxTimers.add(t);return t;}
 function cancel(t){if(t){clearTimeout(t);fxTimers.delete(t);}}
 function ensureFX(){
  if(fx)return fx;
  fx=el('div','tdhud tdhud-fx'+(effectsContainer?' tdhud-fx-contained':' tdhud-fx-screen'));
  fx.style.containerType='normal';
  fx.innerHTML='<div class="tdhud-vignette tdhud-vignette-low" aria-hidden="true"></div><div class="tdhud-vignette tdhud-vignette-damage" aria-hidden="true"></div><div class="tdhud-hits" aria-hidden="true"><svg class="tdhud-hits-svg" viewBox="-100 -100 200 200"></svg></div><div class="tdhud-low-label" hidden>'+T.icon('warning')+'<span>Low health</span></div><div class="tdhud-sr" role="status" aria-live="polite"></div>';
  (effectsContainer||document.body).appendChild(fx);
  if(h.element.classList.contains('tdhud-large'))fx.classList.add('tdhud-large');
  updateLow();return fx;
 }
 function updateLow(){
  if(!fx)return;
  const low=health.level==='critical';
  fx.querySelector('.tdhud-vignette-low').classList.toggle('tdhud-on',low);
  fx.querySelector('.tdhud-low-label').hidden=!low;
 }
 function clearEffects(){
  fxTimers.forEach(t=>clearTimeout(t));fxTimers.clear();damageTimer=null;
  if(fx){
   fx.querySelectorAll('.tdhud-hit').forEach(n=>n.remove());
   fx.querySelector('.tdhud-vignette-damage').classList.remove('tdhud-on');
  }
  return h;
 }
 function damage(intensity=1){
  ensureFX();effectsEnabled=true;
  const v=clamp(num(intensity,1),0,1);
  const d=fx.querySelector('.tdhud-vignette-damage');
  d.style.setProperty('--tdhud-intensity',String(v));
  d.classList.remove('tdhud-on');void d.offsetWidth;d.classList.add('tdhud-on');
  cancel(damageTimer);
  damageTimer=later(()=>{d.classList.remove('tdhud-on');damageTimer=null;},900);
  return h;
 }
 function hit(angleDeg=0,intensity=1){
  ensureFX();effectsEnabled=true;
  const a=((num(angleDeg)%360)+360)%360,v=clamp(num(intensity,1),0,1);
  if(v===0)return h;
  const svg=fx.querySelector('.tdhud-hits-svg');
  while(svg.children.length>=6)svg.firstElementChild.remove();
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');
  g.setAttribute('class','tdhud-hit');
  g.setAttribute('data-tdhud-angle',String(a));
  g.style.setProperty('--tdhud-intensity',String(.45+.55*v));
  // Rotate an inner group so the outer element's animation cannot override rotation.
  g.innerHTML='<g transform="rotate('+a+')"><path class="tdhud-hit-shadow" d="M-43-67 A80 80 0 0 1 43-67"/><path class="tdhud-hit-arc" d="M-43-67 A80 80 0 0 1 43-67"/><path class="tdhud-hit-tip" d="M-7-87 L0-96 L7-87 Z"/></g>';
  svg.appendChild(g);
  if(!holdEffects)fx.querySelector('.tdhud-sr').textContent='Hit from '+direction(a)+'.';
  damage(v);
  later(()=>g.remove(),1400);
  return h;
 }
 function direction(a){return ['ahead','the front right','the right','the back right','behind','the back left','the left','the front left'][Math.round(a/45)%8];}
 function setLowHealth(enabled){
  ensureFX();effectsEnabled=true;
  const low=!!enabled;
  fx.querySelector('.tdhud-vignette-low').classList.toggle('tdhud-on',low);
  fx.querySelector('.tdhud-low-label').hidden=!low;
  return h;
 }
 function enableEffects(opts={}){
  const c=opts.container?resolve(opts.container):null;
  if(fx){clearEffects();fx.remove();fx=null;}
  effectsContainer=c;holdEffects=!!opts.hold;effectsEnabled=true;ensureFX();return h;
 }
 h._health=(v,m,level)=>{const prev=health.level;health={value:v,max:m,level};if(effectsEnabled&&(prev!==level||!fx))updateLow();};
 h._large=v=>{large=v;if(fx)fx.classList.toggle('tdhud-large',!!v);if(activeModal&&activeModal.inst===h)activeModal.element.classList.toggle('tdhud-large',!!v);};

 function openContract(data={}){
  if(activeModal||externalModal())return false;
  const id='tdhud-dialog-'+(++seq);
  const modal=openModal(h,'contract',contractHTML(data,id),(action,extraData)=>{
   const decision=action==='accept'?'accept':action==='decline'?'decline':'dismiss';
   const detail={id:data.id!=null?data.id:null,action:decision,reason:action,choice:extraData.choice||null};
   emit(h.element,'contract',detail);
   if(decision==='accept'&&typeof data.onAccept==='function')data.onAccept(detail);
   if(decision==='decline'&&typeof data.onDecline==='function')data.onDecline(detail);
   if(typeof data.onClose==='function')data.onClose(detail);
  },{labelledby:id+'-title',describedby:id+'-brief'});
  return !!modal;
 }
 function openPanel(data={},mode='character'){
  if(activeModal||externalModal())return false;
  let panel=null;
  const copy=Object.assign({},data);
  const modal=openModal(h,'panel','<div class="tdhud-panel-mount"></div>',(action)=>{
   if(panel)panel.destroy();
   const detail={action:action==='escape'?'close':action,mode};
   emit(h.element,'panel',detail);
   if(typeof data.onAction==='function')data.onAction(detail);
  },{label:data.title||(mode==='pause'?'Game paused':'Character')});
  if(!modal)return false;
  copy.closeLabel=copy.closeLabel===false?'Close':(copy.closeLabel||'Close');
  copy.onAction=detail=>modal.close(detail.action);
  panel=renderCharacter(modal.element.querySelector('.tdhud-panel-mount'),copy,mode);
  panel.element.style.containerType='normal';
  const first=modal.element.querySelector('[data-tdhud-panel-action]');
  if(first)first.focus({preventScroll:true});
  return true;
 }
 function closeDialog(){if(activeModal&&activeModal.inst===h){activeModal.close('close');return true;}return false;}
 Object.assign(h,{
  hit,damage,setLowHealth,enableEffects,clearEffects,openContract,
  openObjective:(data={})=>openContract(Object.assign({},data,{kind:'objective'})),
  openPause:(data={})=>openPanel(data,'pause'),
  openCharacter:(data={})=>openPanel(data,'character'),
  closeDialog,
  createTouch:(target,opts={})=>{const c=touch(target,opts);h._cleanup.push(()=>c.destroy());return c;}
 });
 h._cleanup.push(()=>{clearEffects();if(fx)fx.remove();fx=null;if(activeModal&&activeModal.inst===h)activeModal.close('close');});
 if(options.effects)enableEffects(typeof options.effects==='object'?options.effects:{});
}
Object.assign(T,{skinContractBoard,renderCharacter,characterFromGear,createTouch:touch,
 skinTouch:(target)=>touch(target?resolve(target):null,{mode:'skin',existing:target||undefined})});
// Standalone skin helper must not create a visual duplicate or alter the existing root's visibility.
T.skinTouch=function(target){
 const t=target?resolve(target):document.getElementById('touch');
 if(!t)return null;
 return applySkin(t,'touch',[
  ['#touch,[data-tdhud-touch-existing]',['tdhud-touch-skin']],
  ['#stick,[data-tdhud-stick]',['tdhud-stick-skin']],
  ['button',['tdhud-touch-button']],
  ['#tFire',[ 'tdhud-touch-fire-skin']],
  ['#tUse',['tdhud-touch-use-skin']]
 ]);
};
const names=['hit','damage','setLowHealth','enableEffects','clearEffects','openContract','openObjective','openPause','openCharacter','closeDialog','createTouch'];
T._kit.register(names);
T.extend(extend);
})(window);
