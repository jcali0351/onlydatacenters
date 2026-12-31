async function interactions(){
 const out={},W=TDHUDWave2,h=W.fx;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const layer=()=>document.querySelector('.tdhud-fx-screen');
 h.clearEffects().setHealth(100);
 h.hit(-270,.75);
 out.hitAngle=layer().querySelector('.tdhud-hit').dataset.tdhudAngle;
 out.hitRotation=layer().querySelector('.tdhud-hit g').getAttribute('transform');
 out.nonBlocking=[layer(),...layer().querySelectorAll('*')].every(e=>getComputedStyle(e).pointerEvents==='none');
 out.damageShown=layer().querySelector('.tdhud-vignette-damage').classList.contains('tdhud-on');
 h.setHealth(12);
 out.lowShown=layer().querySelector('.tdhud-vignette-low').classList.contains('tdhud-on');
 await wait(1550);
 out.effectsExpired=!layer().querySelector('.tdhud-hit')&&!layer().querySelector('.tdhud-vignette-damage').classList.contains('tdhud-on');
 h.setHealth(80);
 out.lowCleared=!layer().querySelector('.tdhud-vignette-low').classList.contains('tdhud-on');

 const opener=document.querySelector('[data-tdhud-w2="contract"]');
 opener.focus();
 const results=[];
 out.contractOpen=h.openContract({title:'<b>Test</b>',briefing:'Brief',objectives:['One'],reward:'10 XP',onClose:d=>results.push(d)});
 let dlg=document.querySelector('dialog.tdhud-dialog');
 out.dialogSemantics=!!dlg&&dlg.open&&dlg.getAttribute('aria-modal')==='true'&&!!document.getElementById(dlg.getAttribute('aria-labelledby'));
 out.dialogEscaped=!!dlg&&!dlg.querySelector('h2 b');
 out.secondBlocked=h.openPause({level:1})===false;
 const buttons=[...dlg.querySelectorAll('button:not(:disabled)')];
 buttons[buttons.length-1].focus();
 document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));
 out.trapForward=document.activeElement===buttons[0];
 document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));
 out.trapBackward=document.activeElement===buttons[buttons.length-1];
 opener.focus();
 out.externalFocusBlocked=dlg.contains(document.activeElement);
 document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
 out.escapeClosed=!document.querySelector('dialog.tdhud-dialog')&&document.activeElement===opener;
 h.openContract({title:'A',onClose:d=>results.push(d),choices:[{id:'engineer',label:'Engineer',selected:true},{id:'security',label:'Security'}]});
 document.querySelector('[data-tdhud-dialog="accept"]').click();
 h.openContract({title:'B',onClose:d=>results.push(d)});
 document.querySelector('[data-tdhud-dialog="decline"]').click();
 out.contractResults=results.map(r=>r.action+(r.choice?':'+r.choice:''));

 const board=document.createElement('section');board.id='msheet';board.innerHTML='<div class="min"><h2 id="msh">Contract board</h2><div class="mbd"><article><button class="main" type="button">Take it as Engineer</button></article></div></div>';
 document.body.appendChild(board);
 let clicks=0;board.querySelector('button').addEventListener('click',()=>clicks++);
 const markup=board.textContent;
 const bs=TDHUD.skinContractBoard(board);
 board.querySelector('button').click();
 out.boardSkin=board.classList.contains('tdhud-contract-skin')&&board.textContent===markup&&clicks===1;
 out.existingBoardBlocked=h.openContract({title:'C'})===false;
 bs.destroy();out.boardRestored=board.className===''&&board.querySelector('button').className==='main';board.remove();

 const added=new Map();
 const origAdd=EventTarget.prototype.addEventListener;
 let touchListenerCount=0;
 const ext=document.createElement('div');ext.id='touch';
 ext.innerHTML='<div id="stick"><i></i></div><button id="tFire">Fire</button><button id="tUse">Use</button>';
 document.body.appendChild(ext);
 const mount=document.createElement('div');document.body.appendChild(mount);
 EventTarget.prototype.addEventListener=function(...args){touchListenerCount++;return origAdd.apply(this,args);};
 let t;
 try{t=TDHUD.createTouch(mount,{mode:'auto',events:true});}
 finally{EventTarget.prototype.addEventListener=origAdd;}
 out.autoSkin=t.mode==='skin'&&mount.hidden&&ext.classList.contains('tdhud-touch-skin')&&ext.querySelector('#tFire').classList.contains('tdhud-touch-fire-skin');
 out.skinListeners=touchListenerCount;
 const again=TDHUD.skinTouch(ext);again.destroy();
 out.skinHide=(t.setMode('hide'),mount.hidden&&!ext.classList.contains('tdhud-touch-skin'));
 t.destroy();ext.remove();mount.remove();

 const tm=document.createElement('div');tm.style.width='700px';document.body.appendChild(tm);
 const events=[];
 const tc=TDHUD.createTouch(tm,{mode:'standalone',existing:null,events:true,onEvent:e=>events.push(e.action+':'+e.phase)});
 // existing:null is resolved only when truthy; the real preview has no #touch.
 tm.scrollIntoView({block:'center'});
 const stick=tm.querySelector('.tdhud-stick'),fire=tm.querySelector('.tdhud-fire'),use=tm.querySelector('.tdhud-interact');
 // Synthetic pointers cannot always be captured; record the requested capture targets.
 const originalCapture=Element.prototype.setPointerCapture;
 const captured=[];
 Element.prototype.setPointerCapture=function(id){captured.push((this.className.split(' ')[0])+':'+id);};
 function pe(n,type,id,x=0,y=0){n.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y}));}
 try{
  const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  pe(stick,'pointerdown',11,cx,cy-30);
  pe(stick,'pointerdown',12,cx+30,cy);
  pe(fire,'pointerdown',13);
  pe(fire,'pointerdown',14);
  out.multiTouch=stick.classList.contains('tdhud-active')&&fire.classList.contains('tdhud-active');
  pe(stick,'pointerup',12);
  out.otherPointerIgnored=stick.classList.contains('tdhud-active');
  pe(stick,'pointercancel',11);
  pe(fire,'lostpointercapture',13);
  out.released=!stick.classList.contains('tdhud-active')&&!fire.classList.contains('tdhud-active');
  pe(use,'pointerdown',15);
  tc.releaseAll();
  out.captures=captured.slice();
  tc.setWheel(true);
  tm.querySelectorAll('[data-tdhud-tool]')[2].click();
  out.toolSelected=tm.querySelector('.tdhud-wheel').hidden&&tm.querySelectorAll('[data-tdhud-tool]')[2].getAttribute('aria-pressed')==='true';
 }finally{Element.prototype.setPointerCapture=originalCapture;}
 out.touchEvents=events;
 tc.destroy();tm.remove();
 const silent=document.createElement('div');document.body.appendChild(silent);
 let silentCount=0;silent.addEventListener('tdhud:touch',()=>silentCount++);
 const st=TDHUD.createTouch(silent,{mode:'standalone'});
 st.setWheel(true);silent.querySelector('[data-tdhud-tool]').click();
 out.defaultTouchSilent=silentCount===0;st.destroy();silent.remove();

 const converted=TDHUD.characterFromGear({level:3,xp:20,points:{engineer:2,security:1},skills:{a:1}},{maxhp:110,armor:10,build:5},{STATS:{hp:{name:'Health'},build:{name:'Building cost',pct:1,minus:1}},PROFILES:{engineer:{name:'Engineer',branches:[['Infrastructure','x']]}},TALENTS:{a:{p:'engineer',b:0,m:5}},need:l=>120+40*l**1.25,MAXLEVEL:100});
 out.mapping=converted.security.stats[0].value===110&&converted.engineer.stats[0].display==='−5%'&&converted.engineer.branches[0].display==='1 / 5';

 let panelAction='';
 out.pauseOpen=h.openPause({level:4,xp:30,xpNext:120,onAction:d=>panelAction=d.action});
 document.querySelector('dialog [data-tdhud-panel-action="resume"]').click();
 out.pauseResume=panelAction==='resume'&&!document.querySelector('dialog.tdhud-dialog');

 const tmp=document.createElement('div');document.body.appendChild(tmp);
 const z=TDHUD.create(tmp,{components:[],effects:true});z.hit(10,1);z.openCharacter({});z.destroy();tmp.remove();
 out.destroyCleanup=document.querySelectorAll('.tdhud-fx-screen').length===1&&!document.querySelector('dialog.tdhud-dialog');
 h.clearEffects();
 void W;void added;
 return out;
}

async function views({ev,send,shot,sleep,audit,label,name}){
 const out={};
 await ev(()=>{TDHUDWave2.paintStages();window.scrollTo(0,document.querySelector('#tdhud-wave2 .tdhud-fx-grid').getBoundingClientRect().top+scrollY-12);});
 await sleep(120);await shot('screenshots/'+name+'-wave2-effects.png');
 await ev(()=>{TDHUDWave2.touch.setWheel(true);window.scrollTo(0,document.querySelector('#tdhud-w2-touch-section').getBoundingClientRect().top+scrollY-8);});
 await sleep(120);out.touch=await ev(audit);await shot('screenshots/'+name+'-wave2-touch.png');
 await ev(()=>{TDHUDWave2.touch.setWheel(false);window.scrollTo(0,document.querySelector('#tdhud-w2-character-section').getBoundingClientRect().top+scrollY-8);});
 await sleep(120);await shot('screenshots/'+name+'-wave2-character.png');
 for(const kind of ['contract','pause']){
  await send('Runtime.evaluate',{expression:'document.querySelector(\'[data-tdhud-w2="'+kind+'"]\').click()'});
  await sleep(100);
  out[kind]=await send('Runtime.evaluate',{expression:'('+audit.toString()+')()',returnByValue:true}).then(r=>r.result.value);
  if(kind==='contract'||label==='desktop')await shot('screenshots/'+name+'-wave2-'+kind+'.png');
  await ev(()=>TDHUDWave2.fx.closeDialog());
 }
 if(label==='desktop'||label==='mobile'){
  await ev(()=>{TDHUDWave2.fx.setHealth(12).hit(90,.9).hit(270,.7);});
  await sleep(80);await shot('screenshots/'+name+'-wave2-fullscreen.png');
  await ev(()=>TDHUDWave2.fx.clearEffects().setHealth(100));
 }
 await ev('window.scrollTo(0,0)');
 // Keep the report compact.
 for(const k of Object.keys(out)){const a=out[k];if(a&&a.scrollWidth!=null)out[k]={width:a.width,scrollWidth:a.scrollWidth,overflow:a.overflow,small:a.small,clipped:a.clipped};}
 return out;
}
function failures(c){
 const f=[];
 const scan=(name,a)=>{if(!a||a.width==null)return;if(a.scrollWidth>a.width+1||a.overflow.length||a.small.length||a.clipped?.length)f.push(name+' layout');};
 for(const [k,v] of Object.entries(c)){scan(k,v);if(k.endsWith('Wave2'))for(const [n,a] of Object.entries(v))scan(k+'.'+n,a);}
 const i=c.interactions||{};
 for(const k of ['keyboardMove','mPassedThrough','shiftMove','useBlocked','cooldownReady','autoDismiss','drag','escaped'])if(i[k]!==true)f.push('interactions.'+k);
 const w=c.wave2||{};
 for(const [k,v] of Object.entries(w))if(v===false)f.push('wave2.'+k);
 if(w.hitAngle!=='90')f.push('wave2.hitAngle');
 if(w.skinListeners!==0)f.push('wave2.skinListeners');
 if(JSON.stringify(w.contractResults)!==JSON.stringify(['dismiss','accept:engineer','decline']))f.push('wave2.contractResults');
 const starts=(w.touchEvents||[]).filter(e=>e.endsWith(':start'));
 if(JSON.stringify(starts)!==JSON.stringify(['move:start','fire:start','interact:start']))f.push('wave2.touch starts');
 if(w.captures&&w.captures.join(',')!=='tdhud-stick:11,tdhud-touch-btn:13,tdhud-touch-btn:15')f.push('wave2.captures');
 for(const r of (c.reducedMotion&&c.reducedMotion.wave2)||[])if(r.animation!=='none'||Number(r.opacity)<=0||r.pointer!=='none')f.push('reducedMotion '+r.s);
 if(c.errors&&c.errors.length)f.push('browser errors');
 return f;
}
module.exports={interactions,views,failures};
