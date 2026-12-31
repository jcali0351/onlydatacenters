const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const base=__dirname,port=9400+Math.floor(Math.random()*300);
const chrome=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars','--no-first-run','--disable-extensions','--user-data-dir='+path.join(base,'.chrome-profile'),'--remote-debugging-port='+port,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws,id=0;const pending=new Map(),errors=[];
function send(method,params={}){return new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}));});}
async function ev(fn){const expression=typeof fn==='string'?fn:'('+fn.toString()+')()';const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function shot(name,opts={}){const r=await send('Page.captureScreenshot',Object.assign({format:'png',captureBeyondViewport:false},opts));fs.writeFileSync(path.join(base,name),Buffer.from(r.data,'base64'));}
async function view(width,height,mobile=false){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});}
async function load(q='?shot'){await send('Page.navigate',{url:'file://'+base+'/preview.html'+q});for(let i=0;i<50;i++){await sleep(100);if(await ev('!!window.TDHUDPreview'))break;}await sleep(350);}
function audit(){
 const w=document.documentElement.clientWidth;
 const overflow=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!e.closest('.tdhud-sr')&&(r.right>w+1||r.left< -1)}).slice(0,15).map(e=>String(e.className.baseVal??e.className));
 const small=[...document.querySelectorAll('button,[role=option],input')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.width<43.5||r.height<43.5)}).map(e=>String(e.className||e.id)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
 const clipped=[...document.querySelectorAll('.tdhud-panel *')].filter(e=>{if(e.closest('.tdhud-sr')||e instanceof SVGElement)return false;const s=getComputedStyle(e);return e.children.length===0&&e.textContent.trim()&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&s.display!=='inline'}).slice(0,12).map(e=>e.className+': '+e.textContent.slice(0,40));
 return {width:w,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,overflow,small,clipped};
}
async function interactions(){
 const h=TDHUDPreview.hud, root=h.element, out={};
 const cells=()=>[...root.querySelectorAll('[role=option]')];
 cells()[0].click();out.tap=h.getState().selected;
 cells()[0].focus();
 function k(key){document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));}
 k('ArrowRight');out.right=h.getState().selected;
 k('ArrowDown');out.down=h.getState().selected;
 k('End');out.end=h.getState().selected;
 k('Home');out.home=h.getState().selected;
 const before=h.getState().items.map(i=>i&&i.id);
 k('m');k('ArrowRight');k('Enter');
 const after=h.getState().items.map(i=>i&&i.id);
 out.keyboardMove=after[0]===before[1]&&after[1]===before[0]&&h.getState().selected===1;
 h.move(0,1);
 h.setHealth(40).setUptime(10).setHeat(95);
 out.states=[...root.querySelectorAll('.tdhud-vital')].map(e=>e.dataset.tdhudState);
 h.setGrowth(100);out.growthMid=root.querySelector('.tdhud-growth-rail').style.getPropertyValue('--tdhud-p');
 h.setGrowth(99999);out.growthClamp=h.getState().growth;
 h.clearToasts();
 for(let i=0;i<5;i++)h.toast({id:'t'+i,name:'Loot '+i,qty:1});
 h.toast({id:'t4',name:'Loot 4',qty:2});
 out.toastCount=root.querySelectorAll('.tdhud-toast').length;
 out.toastLast=root.querySelector('.tdhud-toast:last-child').textContent;
 h.toast({id:'xss',name:'<img src=x onerror=alert(1)>'});
 out.escaped=!root.querySelector('.tdhud-toasts img');
 root.querySelector('[data-tdhud-weapon="2"]').click();
 out.equip=h.getState().equipped;
 h.startCooldown(2,1);out.useBlocked=h.use(2)===false;
 await new Promise(r=>setTimeout(r,1200));out.cooldownReady=h.use(2);
 const d=document.createElement('div');document.body.appendChild(d);
 const f=TDHUD.create(d,{components:['toasts'],toastDuration:500});
 f.toast('Short');await new Promise(r=>setTimeout(r,1000));out.autoDismiss=d.querySelectorAll('.tdhud-toast').length===0;f.destroy();d.remove();
 cells()[3].scrollIntoView({block:'center'});
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 function center(e){const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};}
 const a=center(cells()[3]),b=center(cells()[11]);
 const dragBefore=h.getState().items.map(i=>i&&i.id);
 cells()[3].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,pointerType:'mouse',button:0,clientX:a.x,clientY:a.y}));
 document.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:1,pointerType:'mouse',clientX:b.x,clientY:b.y}));
 document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,pointerType:'mouse',clientX:b.x,clientY:b.y}));
 const dragAfter=h.getState().items.map(i=>i&&i.id);
 out.drag=dragAfter[11]===dragBefore[3]&&dragAfter[3]===dragBefore[11];
 out.aria={meters:document.querySelectorAll('[role=meter]').length,progress:document.querySelectorAll('[role=progressbar]').length,live:root.querySelectorAll('[aria-live]').length};
 return out;
}
(async()=>{
try{
 let targets;
 for(let i=0;i<50;i++){try{targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();break;}catch{await sleep(100);}}
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.onopen=r);
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push(m.params.entry.text);};
 await send('Page.enable');await send('Runtime.enable');await send('Log.enable');
 const checks={};
 const views=[['desktop',1440,1000,false,'?shot','desktop-1440'],['mobile',390,844,true,'?shot','mobile-390'],['mobileLarge',390,844,true,'?shot&large','mobile-390-large-text'],['desktopLarge',1440,1000,false,'?shot&large','desktop-1440-large-text']];
 for(const [label,w,h,m,q,name] of views){
   await view(w,h,m);await load(q);checks[label]=await ev(audit);
   if(m){await ev(()=>{window.scrollTo(0,document.getElementById('tdhud-main').getBoundingClientRect().top+window.scrollY-12);});await sleep(100);}
   await shot('screenshots/'+name+'.png');
   if(m){
     await ev(()=>{window.scrollTo(0,document.querySelector('#tdhud-main .tdhud-panel-inventory').getBoundingClientRect().top+window.scrollY-12);});await sleep(100);
     await shot('screenshots/'+name+'-inventory.png');
     await ev('window.scrollTo(0,0)');await sleep(100);
   }
   if(label==='desktop'||label==='mobile')await shot('screenshots/'+name+'-full.png',{clip:{x:0,y:0,width:w,height:await ev('document.documentElement.scrollHeight'),scale:1}});
 }
 await view(1440,1000);await load();
 checks.interactions=await ev(interactions);
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 checks.reducedMotion=await ev(()=>{TDHUDPreview.hud.setHealth(5);TDHUDPreview.hud.toast('Motion test');const c=document.querySelector('#tdhud-main .tdhud-critical'),f=document.querySelector('#tdhud-main .tdhud-fill'),t=document.querySelector('#tdhud-main .tdhud-toast');return {animation:getComputedStyle(c).animationName,transition:getComputedStyle(f).transitionDuration,toast:getComputedStyle(t).animationName};});
 await send('Emulation.setEmulatedMedia',{features:[]});
 if(process.argv.includes('--png')){
   const list=fs.readdirSync(path.join(base,'assets')).filter(f=>f.endsWith('.svg'));
   fs.mkdirSync(path.join(base,'assets','png'),{recursive:true});
   await send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
   for(const f of list){
     const scene=f==='scene-campus.svg',w=scene?1024:128,h=scene?512:128;
     await view(w,h);
     const data=fs.readFileSync(path.join(base,'assets',f)).toString('base64');
     await ev('(async()=>{document.documentElement.style.background="transparent";document.body.style.cssText="margin:0;background:transparent;min-height:0";document.body.innerHTML='+JSON.stringify('<img style="display:block;width:'+w+'px;height:'+h+'px" src="data:image/svg+xml;base64,'+data+'">')+';await document.querySelector("img").decode();})()');
     await shot('assets/png/'+f.replace('.svg','.png'),{captureBeyondViewport:false});
   }
 }
 if(process.argv.includes('--three')){
   const http=require('http');
   const top=path.resolve(base,'../..');
   const srv=http.createServer((req,res)=>{
     const f=path.join(top,decodeURIComponent(new URL(req.url,'http://localhost').pathname));
     if(!f.startsWith(top+path.sep)){res.writeHead(403);res.end();return;}
     fs.readFile(f,(err,data)=>{if(err){res.writeHead(404);res.end();return;}
       const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
       res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(data);});
   });
   await new Promise(r=>srv.listen(0,'127.0.0.1',r));
   await view(1440,1000);
   await send('Page.navigate',{url:'http://127.0.0.1:'+srv.address().port+'/lanes/06-hud/preview.html?shot'});
   for(let i=0;i<50;i++){await sleep(100);if(await ev('location.protocol==="http:"&&!!window.TDHUDPreview'))break;}
   checks.three=await ev(async()=>{document.getElementById('tdhud-three-load').click();for(let i=0;i<50;i++){await new Promise(r=>setTimeout(r,100));const n=document.getElementById('tdhud-three-note').textContent;if(n.includes('Static render')||n.includes('unavailable'))return n;}return 'timeout';});
   srv.close();srv.closeAllConnections?.();
 }
 checks.errors=errors;
 console.log(JSON.stringify(checks));
}catch(e){console.error(e);process.exitCode=1;}
finally{
 try{ws&&ws.close();}catch{}
 chrome.kill();await sleep(300);
 fs.rmSync(path.join(base,'.chrome-profile'),{recursive:true,force:true});
}
})();