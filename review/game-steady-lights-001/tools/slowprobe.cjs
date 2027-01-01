// node slow.cjs GAME_DIR REPO OUT.json SCENARIO [QUERY] : a slow first visit, measured from a real click.
// A fresh browser profile (nothing cached), the connection held to MBPS, then real mouse clicks on the menu and W held down.
// Scenarios:
//   plain    nothing remembered: click the mode as soon as it can be clicked
//   untick   Enhanced remembered, one layer picture never arrives: untick the box, then click the mode
//   playnow  Enhanced remembered, one layer picture never arrives: click "Play now with standard visuals", then click the mode
//   fail503  Enhanced remembered, one layer picture answers 503: click the mode when the buttons open
//   wait     Enhanced remembered, nothing held: click the mode when the buttons open by themselves
// Env: PHONE=1 a phone: an 844 x 390 touch screen at two pixels a point, the game's touch mode (#touch), the mode button tapped
//      MBPS (2), LATENCY ms (40), HOLD (surf-siding-h.jpg), MODE (camp), DELAY ms after the menu is up before the first click (0),
//      AFTER ms to record after the mode click (15000), W, H, CHROME, PLAYWRIGHT, SOFTWARE_GL=1, HEADED=1
//      RELEASE ms after the mode click at which the held picture is let through after all (untick, playnow): a last layer that arrives in play
//      WALK ms to hold W after the mode click (all of AFTER): a long watch of a game that stands still after its first steps
//      UNTILDONE ms: stop that long after all the scenery is in, or at AFTER if that comes first
// Four times a second the number of point lights a frame counts is noted, with whether all the scenery is in: every change is in the result.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require(process.env.PLAYWRIGHT||"playwright-core");
const [,, GAME, REPO, OUT, SCENARIO="plain", QUERY=""]=process.argv;
const MBPS=+(process.env.MBPS||2),LATENCY=+(process.env.LATENCY||40),HOLD=process.env.HOLD||"surf-siding-h.jpg",MODE=process.env.MODE||"camp",DELAY=+(process.env.DELAY||0),AFTER=+(process.env.AFTER||15000);
const PHONE=!!process.env.PHONE,W=+(process.env.W||(PHONE?844:1920)),H=+(process.env.H||(PHONE?390:1080)),REMEMBER=SCENARIO!=="plain";
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json"};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(GAME,p);
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";if(p.includes("..")){r.writeHead(400);r.end();return}
  fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});
server.listen(0,"127.0.0.1",async()=>{let browser;try{
  const gl=process.env.SOFTWARE_GL?["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu","--ignore-gpu-blocklist"];
  browser=await chromium.launch({executablePath:process.env.CHROME,headless:!process.env.HEADED,args:[...gl,"--enable-webgl","--mute-audio","--autoplay-policy=no-user-gesture-required","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling"]});
  const context=await browser.newContext(PHONE?{viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:W,height:H},deviceScaleFactor:1}),page=await context.newPage(),errors=[],net=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&!/503|Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,200))});
  const cdp=await context.newCDPSession(page);await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:LATENCY,downloadThroughput:MBPS*1e6/8,uploadThroughput:MBPS*1e6/8});
  const t0=Date.now();
  page.on("requestfinished",async q=>{const at=Date.now()-t0;try{const z=await q.sizes();net.push([at,z.responseBodySize,q.url().split("/").slice(3).join("/").split("?")[0]])}catch{}});
  let held=0,release=()=>{};const gate=new Promise(r=>release=r),RELEASE=+(process.env.RELEASE||0);
  if(SCENARIO==="untick"||SCENARIO==="playnow")await page.route(u=>u.pathname.endsWith("/"+HOLD),async route=>{held++;if(!RELEASE)return;await gate;await route.continue().catch(()=>{})}); // never answered, or only at RELEASE
  if(SCENARIO==="fail503")await page.route(u=>u.pathname.endsWith("/"+HOLD),r=>{held++;r.fulfill({status:503,contentType:"text/plain",body:"Service Unavailable"})});
  await page.addInitScript(waitCard=>{
    // PROBE 2: every task over 50 ms on the page's main thread, whatever started it
    window.__long=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({entryTypes:["longtask"]})}catch(e){}
    // WAITCARD=1: after every frame that drew, ask the card a question it can only answer when it has done everything sent so far, and time the answer
    window.__wait=[];if(waitCard){const P=WebGL2RenderingContext.prototype,ask=P.getError;for(const k of["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced","drawRangeElements"]){const own=P[k];P[k]=function(...a){window.__glc=this;return own.apply(this,a)}}
      const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(ts=>{try{return cb(ts)}finally{const g=window.__glc;if(g){window.__glc=null;const t=performance.now();ask.call(g);const d=performance.now()-t;if(d>4)window.__wait.push([Math.round(t),Math.round(d)])}}})}
  },!!process.env.WAITCARD);
  await page.addInitScript(remember=>{
    if(remember)try{localStorage.setItem("odc.demolition.enhanced","1")}catch{}
    Element.prototype.requestPointerLock=function(){return Promise.resolve()}; // headless has no mouse to capture; a refused capture would pause the game
    // every shader program built, with when and how long the build held the page
    const P=WebGL2RenderingContext.prototype,log=P.getProgramInfoLog;window.__link=[];window.__gl={tex3d:[],bitmaps:[],reads:[]};
    P.getProgramInfoLog=function(prog){const t=performance.now(),v=log.call(this,prog),ms=performance.now()-t;let f="";
      for(const sh of this.getAttachedShaders(prog)||[])if(this.getShaderParameter(sh,this.SHADER_TYPE)===this.FRAGMENT_SHADER)f=this.getShaderSource(sh)||"";
      window.__link.push([Math.round(t),Math.round(ms),/#define SURFACES/.test(f)?1:0]);return v};
    // anything of the layers reaching the card, being decoded, or being read back
    for(const k of["texImage3D","texSubImage3D","texStorage3D"]){const own=P[k];P[k]=function(...a){window.__gl.tex3d.push(Math.round(performance.now()));return own.apply(this,a)}}
    const bm=window.createImageBitmap;window.createImageBitmap=function(...a){window.__gl.bitmaps.push(Math.round(performance.now()));return bm.apply(this,a)};
    const gi=CanvasRenderingContext2D.prototype.getImageData;CanvasRenderingContext2D.prototype.getImageData=function(...a){if(this.canvas.width>=512)window.__gl.reads.push(Math.round(performance.now()));return gi.apply(this,a)};
    // PROBE: every call to the card that holds the page for more than 4 ms, and every frame whose own work takes more than 30 ms
    window.__slow=[];for(const k of["texImage2D","texSubImage2D","texStorage2D","compressedTexImage2D","compressedTexSubImage2D","bufferData","bufferSubData","drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced","drawRangeElements","linkProgram","compileShader","getProgramParameter","getShaderParameter","useProgram","clear","blitFramebuffer","generateMipmap","readPixels","getError","finish","flush","clientWaitSync","getUniformLocation","getActiveUniform","getActiveAttrib","getAttribLocation","bindTexture","bindFramebuffer","framebufferTexture2D","checkFramebufferStatus","getParameter","getShaderInfoLog","createVertexArray","bindVertexArray","vertexAttribPointer","uniformMatrix4fv","texParameteri"]){const own=P[k];if(!own)continue;
      P[k]=function(...a){const t=performance.now(),v=own.apply(this,a),d=performance.now()-t;if(d>4){let s="";if(/^tex(Sub)?Image2D$/.test(k)){const src=a[a.length-1];s=a.length>=9?(k==="texImage2D"?a[3]+"x"+a[4]:a[4]+"x"+a[5]):src&&src.width?src.width+"x"+src.height:""}window.__slow.push([Math.round(t),+d.toFixed(1),k,s])}return v}}
    {const raf=window.requestAnimationFrame.bind(window);window.__work=[];window.requestAnimationFrame=cb=>raf(ts=>{const t=performance.now();try{return cb(ts)}finally{const d=performance.now()-t;if(d>30)window.__work.push([Math.round(t),Math.round(d)])}})}
    // every frame: when, how long since the last, whether a game is running, where the player is
    window.__ft=[];let t=performance.now();const tick=()=>{const n=performance.now(),d=window.__demo,m=d?.man,z=d?.dozer;window.__ft.push([n,n-t,d?.state?.run?1:0,m?m.x:0,m?m.z:0,z?z.x:0,z?z.z:0]);t=n;requestAnimationFrame(tick)};requestAnimationFrame(tick);
    // every material in the scene with the keys of the shader programs it has, and the lights a frame would count
    window.__snap=()=>{const d=__demo,R=d.renderer,scene=d.cam.parent,mats={},lights={};
      scene.traverse(o=>{if(o.isLight){let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;const k=o.type+(v?"":" (hidden)");lights[k]=(lights[k]||0)+1}
        if(!o.material)return;for(const m of[].concat(o.material)){if(mats[m.uuid])continue;const P=R.properties.get(m);mats[m.uuid]={label:(m.name||m.type)+" on "+(o.name||o.type),keys:[...(P.programs?.keys()||[])]}}});
      return{mats,lights,programs:R.info.programs.length,scenery:!!d.scenery?.done}};
    window.__lightlog=[];setInterval(()=>{const d=window.__demo,scene=d?.cam?.parent;if(!scene)return;let n=0;scene.traverse(o=>{if(!o.isPointLight)return;for(let q=o;q;q=q.parent)if(!q.visible)return;n++});
      const done=!!d.scenery?.done,last=window.__lightlog.at(-1);if(!last||last[1]!==n||last[2]!==done)window.__lightlog.push([Math.round(performance.now()),n,done])},250);
    window.__clicks=[];addEventListener("click",e=>{window.__clicks.push([e.timeStamp,performance.now(),e.target.closest?.("button,label,input")?.id||e.target.closest?.("[data-mode]")?.dataset.mode||e.target.tagName,e.isTrusted])},true)},REMEMBER);
  await page.goto(`http://127.0.0.1:${server.address().port}/rampage.html${QUERY}${PHONE?"#touch":""}`,{timeout:600000});
  await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:900000,polling:50});const readyMs=Date.now()-t0;
  const menu=await page.evaluate(()=>({modes:[...document.querySelectorAll("[data-mode],#labStart")].map(b=>[b.dataset.mode||b.id,!b.disabled]),load:document.getElementById("load").textContent,box:document.getElementById("oEnh")?.checked??null,
    now:(b=>b?!b.hidden:null)(document.getElementById("mStandard")),surf:window.__demo?.surf?.info?.()||null,tier:window.__demo?.gfx?.tier}));
  if(DELAY)await page.waitForTimeout(DELAY);
  const centre=async sel=>{const b=await page.locator(sel).boundingBox();if(!b)throw new Error("not on screen: "+sel);return[b.x+b.width/2,b.y+b.height/2]};
  let choice=null;
  if(SCENARIO==="untick"){const[x,y]=await centre("#oEnh");await page.mouse.click(x,y);choice="#oEnh"}
  if(SCENARIO==="playnow"){await page.waitForFunction(()=>{const b=document.getElementById("mStandard");return b&&!b.hidden},null,{timeout:60000,polling:20});const[x,y]=await centre("#mStandard");await page.mouse.click(x,y);choice="#mStandard"}
  const choiceMs=Date.now()-t0;
  await page.waitForFunction(m=>{const b=document.querySelector(`[data-mode="${m}"]`);return b&&!b.disabled},MODE,{timeout:900000,polling:10});const openMs=Date.now()-t0;
  const before=await page.evaluate(()=>({surf:window.__demo?.surf?.info?.()||null,load:document.getElementById("load").textContent,programs:window.__demo.renderer.info.programs.length,scenery:!!window.__demo.scenery?.done,
    modes:[...document.querySelectorAll("[data-mode],#labStart")].map(b=>[b.dataset.mode||b.id,!b.disabled]),stored:localStorage.getItem("odc.demolition.enhanced"),box:document.getElementById("oEnh")?.checked??null}));
  const snap0=await page.evaluate(()=>__snap());
  const[mx,my]=await centre(`[data-mode="${MODE}"]`);if(PHONE)await page.touchscreen.tap(mx,my);else await page.mouse.click(mx,my);await page.keyboard.down("KeyW");const clickedMs=Date.now()-t0,c0=Date.now();
  const WALK=+(process.env.WALK||0),UNTIL=+(process.env.UNTILDONE||0),since=()=>Date.now()-c0,waitTo=async ms=>{const d=ms-since();if(d>0)await page.waitForTimeout(d)},steps=[];let up=false;
  if(RELEASE)steps.push([RELEASE,async()=>{await page.evaluate(()=>{window.__rel=performance.now()});release()}]);if(WALK)steps.push([WALK,async()=>{await page.keyboard.up("KeyW");up=true}]);
  steps.sort((a,b)=>a[0]-b[0]);for(const[ms,f]of steps){await waitTo(ms);await f()}
  let SPAN=AFTER;if(UNTIL){await page.waitForFunction(()=>!!window.__demo.scenery?.done,null,{timeout:Math.max(1,AFTER-since()),polling:500}).catch(()=>{});SPAN=Math.min(AFTER,since()+UNTIL)}
  await waitTo(SPAN+1500);if(!up)await page.keyboard.up("KeyW");
  const snap1=await page.evaluate(()=>__snap());
  const r=await page.evaluate(({MODE,AFTER})=>{const c=window.__clicks.filter(q=>q[2]===MODE).at(-1),t=c?c[0]:0,ft=window.__ft,d=window.__demo;
    const win=ft.filter(f=>f[0]>t&&f[0]<=t+AFTER),ran=win.find(f=>f[2]),start=ran?[ran[3],ran[4]]:null,moved=ran?win.find(f=>f[2]&&Math.hypot(f[3]-start[0],f[4]-start[1])>.05):null;
    const gaps=win.filter(f=>f[1]>50).map(f=>[Math.round(f[0]-f[1]-t),Math.round(f[1])]),inWin=a=>a.filter(x=>x>t&&x<=t+AFTER).length,link=window.__link.filter(l=>l[0]+l[1]>t&&l[0]<=t+AFTER);
    const ms=win.map(f=>f[1]).sort((a,b)=>a-b);
    return{click:{at:Math.round(t),handledAfterMs:c?Math.round(c[1]-c[0]):null,trusted:c?c[3]:null},clicks:window.__clicks.map(q=>[Math.round(q[0]),Math.round(q[1]-q[0]),q[2],q[3]]),
      releasedAt:window.__rel?Math.round(window.__rel-t):null,toRunMs:ran?Math.round(ran[0]-t):null,toMoveMs:moved?Math.round(moved[0]-t):null,worstGapMs:Math.round(Math.max(0,...win.map(f=>f[1]))),gaps,gapTotalMs:gaps.reduce((a,g)=>a+g[1],0),
      long:window.__long.filter(x=>x[0]>t-300&&x[0]<=t+AFTER).slice(0,200).map(x=>[Math.round(x[0]-t),x[1]]),waits:window.__wait.filter(x=>x[0]>t-300&&x[0]<=t+AFTER).slice(0,200).map(x=>[Math.round(x[0]-t),x[1]]),
      slowCalls:window.__slow.filter(x=>x[0]>t-300&&x[0]<=t+AFTER).slice(0,400).map(x=>[Math.round(x[0]-t),x[1],x[2],x[3]]),work:window.__work.filter(x=>x[0]>t-300&&x[0]<=t+AFTER).slice(0,200).map(x=>[Math.round(x[0]-t),x[1]]),
      lightLog:window.__lightlog.map(l=>[Math.round(l[0]-t),l[1],l[2]]),frames:win.length,medianMs:+(ms[ms.length>>1]||0).toFixed(1),builds:link.length,buildMs:link.reduce((a,l)=>a+l[1],0),layerBuilds:link.filter(l=>l[2]).length,
      layerUploads:inWin(window.__gl.tex3d),decodes:inWin(window.__gl.bitmaps),readbacks:inWin(window.__gl.reads),
      at:{builds:link.map(l=>[Math.round(l[0]-t),l[1],l[2]]),decodes:window.__gl.bitmaps.filter(x=>x>t&&x<=t+AFTER).map(x=>Math.round(x-t)),readbacks:window.__gl.reads.filter(x=>x>t&&x<=t+AFTER).map(x=>Math.round(x-t)),uploads:window.__gl.tex3d.filter(x=>x>t&&x<=t+AFTER).map(x=>Math.round(x-t))},beforeClick:{builds:window.__link.filter(l=>l[0]<=t).length,uploads:window.__gl.tex3d.filter(x=>x<=t).length,decodes:window.__gl.bitmaps.filter(x=>x<=t).length},
      surf:d.surf?.info?.()||null,run:d.state.run,mode:d.state.mode,stored:localStorage.getItem("odc.demolition.enhanced"),box:document.getElementById("oEnh")?.checked??null,load:document.getElementById("load").textContent,
      programs:d.renderer.info.programs.length,scenery:!!d.scenery?.done,moved:moved?+Math.hypot(win.at(-1)[3]-start[0],win.at(-1)[4]-start[1]).toFixed(1):0,
      card:(g=>{const e=g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"?"})(d.renderer.getContext())}},{MODE,AFTER:SPAN});
  // how each shader variant that is new since the click differs from the nearest one its material had at the menu
  const diffs={},fresh=[],changed=[];
  for(const[id,m]of Object.entries(snap1.mats)){const was=snap0.mats[id],had=new Set(was?was.keys:[]);
    for(const key of m.keys){if(had.has(key))continue;if(!was||!was.keys.length){fresh.push(m.label);continue}
      const b=key.split(",");let best=null;for(const k of was.keys){const a=k.split(","),d=[];for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])d.push(i+":"+String(a[i]).slice(0,20)+">"+String(b[i]).slice(0,20));if(!best||d.length<best.length)best=d}
      const sig=best.slice(0,5).join(" ");diffs[sig]=(diffs[sig]||0)+1;changed.push([m.label,sig])}}
  const variants={lightsAtMenu:snap0.lights,lightsInGame:snap1.lights,sceneryDoneAtClick:snap0.scenery,sceneryDoneAtEnd:snap1.scenery,programsAtClick:snap0.programs,programsAtEnd:snap1.programs,newOnMaterialsThatHadOne:changed.length,newOnNewMaterials:fresh.length,diffs,changed:changed.slice(0,60),fresh:fresh.slice(0,60)};
  const layer=u=>/cast\/surf-/.test(u),sum=(a,f)=>a.filter(f).reduce((s,x)=>s+x[1],0),MB=b=>+(b/1048576).toFixed(2);
  const out={scenario:SCENARIO,game:GAME,query:QUERY,mbps:MBPS,latencyMs:LATENCY,hold:REMEMBER&&SCENARIO!=="wait"?HOLD:null,held,mode:MODE,phone:PHONE,delayMs:DELAY,watchedMs:SPAN,walkMs:WALK||SPAN,viewport:[W,H],readyMs,choice,choiceMs,openMs,clickedMs,menu,before,...r,variants,
    net:{beforeClickMB:MB(sum(net,x=>x[0]<=clickedMs)),beforeClickLayersMB:MB(sum(net,x=>x[0]<=clickedMs&&layer(x[2]))),afterClickMB:MB(sum(net,x=>x[0]>clickedMs)),afterClickLayersMB:MB(sum(net,x=>x[0]>clickedMs&&layer(x[2]))),
      layerFilesBefore:net.filter(x=>x[0]<=clickedMs&&layer(x[2])).length,layerFilesAfter:net.filter(x=>x[0]>clickedMs&&layer(x[2])).length,files:net.length,
      beforeReadyMB:MB(sum(net,x=>x[0]<=readyMs)),beforeReadyLayersMB:MB(sum(net,x=>x[0]<=readyMs&&layer(x[2]))),after:net.filter(x=>x[0]>clickedMs).slice(0,60).map(x=>[x[0]-clickedMs,x[1],x[2].split("/").pop()])},errors};
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(out,null,1));
  console.log(`${SCENARIO} ${path.basename(OUT)}: ready ${readyMs} ms, mode click at ${clickedMs} ms | click to running ${out.toRunMs} ms, to first movement ${out.toMoveMs} ms, worst gap in ${Math.round(SPAN/1000)} s ${out.worstGapMs} ms | gaps>50ms ${JSON.stringify(out.gaps.slice(0,8))} | shader builds ${out.builds} (${out.buildMs} ms), layer builds ${out.layerBuilds}, layer uploads ${out.layerUploads}, decodes ${out.decodes}, readbacks ${out.readbacks} | layers on ${out.surf?.on} stored ${out.stored} box ${out.box} | net before ${out.net.beforeClickMB} MB (layers ${out.net.beforeClickLayersMB}), after ${out.net.afterClickMB} MB (layers ${out.net.afterClickLayersMB}) | errors ${errors.length}`);
  const big=out.gaps.filter(g=>g[1]>250);
  console.log(`  PROBE 2 waits for the card over 4 ms in the first 3 s [at, ms] ${JSON.stringify(out.waits.filter(w=>w[0]>=-50&&w[0]<3000))} (${process.env.WAITCARD?"asked after every frame that drew":"not asked in this run"}); tasks over 50 ms in the first 3 s ${JSON.stringify(out.long.filter(w=>w[0]>=-50&&w[0]<3000))}`);
  for(const[at,len]of out.gaps.filter(g=>g[1]>120&&g[0]>=0)){const inside=out.slowCalls.filter(c=>c[0]>=at-5&&c[0]<=at+len+5),by={};for(const c of inside){const k=c[2]+(c[3]?" "+c[3]:"");by[k]=[(by[k]?.[0]||0)+1,+((by[k]?.[1]||0)+c[1]).toFixed(1)]}
    const work=out.work.filter(w=>w[0]>=at-20&&w[0]<=at+len+5);const long=out.long.filter(w=>w[0]+w[1]>=at&&w[0]<=at+len+5);console.log(`  PROBE 2 the same gap: tasks over 50 ms on the page's main thread [at, ms] ${JSON.stringify(long)}`);console.log(`  PROBE gap of ${len} ms at ${at} ms: the frame's own work ${JSON.stringify(work)}; calls over 4 ms inside it [count, total ms] ${JSON.stringify(by)}`)}
  console.log(`  point lights over time [ms after the click, count, all scenery in] ${JSON.stringify(out.lightLog)} | gaps over 250 ms ${JSON.stringify(big)} | shader builds by second after the click ${JSON.stringify(Object.entries(out.at.builds.reduce((a,b)=>{const s=Math.floor(b[0]/1000);a[s]=(a[s]||0)+1;return a},{})).map(([s,n])=>s+"s:"+n).join(" "))}`);
  console.log(`  lights at the menu ${JSON.stringify(snap0.lights)}, in the game ${JSON.stringify(snap1.lights)}; scenery done at the click ${snap0.scenery}; new shader variants on materials that had one ${changed.length}, on new materials ${fresh.length}; how they differ ${JSON.stringify(diffs)}${RELEASE?`; held picture let through ${r.releasedAt} ms after the click, layer files after the click ${out.net.layerFilesAfter}`:""}`);
  }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}});
