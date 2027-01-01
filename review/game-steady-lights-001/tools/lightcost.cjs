// node lightcost.cjs GAME_DIR REPO OUT.json [QUERY] : frame time at the menu, in a vehicle and on foot, frame rate uncapped,
// with the lights a frame counts and the number of shader programs at each point. Local speed, real card.
// Env: SECS seconds per measurement (5), PHONE=1 a phone (844 x 390 touch screen at two pixels a point, the game's touch mode), DPR pixels a point, CHROME, PLAYWRIGHT, W, H
const http=require("http"),fs=require("fs"),path=require("path");const {chromium}=require(process.env.PLAYWRIGHT||"playwright-core");
const [,, GAME, REPO, OUT, QUERY="calm&q=high"]=process.argv;const SECONDS=+(process.env.SECS||5),PHONE=!!process.env.PHONE,DPR=+(process.env.DPR||(process.env.PHONE?2:1)),W=+(process.env.W||(PHONE?844:1920)),H=+(process.env.H||(PHONE?390:1080));
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json"};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(GAME,p);
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";if(p.includes("..")){r.writeHead(400);r.end();return}
  fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});
server.listen(0,"127.0.0.1",async()=>{let browser;try{
  browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu","--ignore-gpu-blocklist","--enable-webgl","--mute-audio","--disable-gpu-vsync","--disable-frame-rate-limit","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling"]});
  const page=await(await browser.newContext(PHONE?{viewport:{width:W,height:H},deviceScaleFactor:DPR,hasTouch:true,isMobile:true}:{viewport:{width:W,height:H},deviceScaleFactor:DPR})).newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,200))});
  await page.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()};
    window.__measure=async secs=>{const raf=()=>new Promise(r=>requestAnimationFrame(r)),d=__demo,R=d.renderer,ms=[];await raf();let t=performance.now();const end=t+secs*1000;
      while(performance.now()<end){await raf();const n=performance.now();ms.push(n-t);t=n}ms.sort((a,b)=>a-b);const lights={};d.cam.parent.traverse(o=>{if(!o.isLight)return;let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;if(v)lights[o.type]=(lights[o.type]||0)+1});
      return{frames:ms.length,mean:+(ms.reduce((a,b)=>a+b,0)/ms.length).toFixed(3),median:+ms[ms.length>>1].toFixed(2),p99:+ms[Math.floor(ms.length*.99)].toFixed(2),max:+ms.at(-1).toFixed(1),lights,programs:R.info.programs.length,calls:R.info.render.calls,triangles:R.info.render.triangles}}});
  const t0=Date.now();await page.goto(`http://127.0.0.1:${server.address().port}/rampage.html?${QUERY}${PHONE?"#touch":""}`,{timeout:600000});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"&&window.__demo?.scenery?.done,null,{timeout:600000,polling:100});const sceneryMs=Date.now()-t0;
  await page.waitForFunction(()=>{const n=__demo.renderer.info.programs.length,w=window;if(w.__pn!==n){w.__pn=n;w.__pt=performance.now()}return performance.now()-w.__pt>3000},null,{timeout:180000,polling:200});const quietMs=Date.now()-t0;
  const out={query:QUERY,phone:PHONE,viewport:[W,H],tier:await page.evaluate(()=>__demo.gfx?.tier),pixels:await page.evaluate(()=>{const c=__demo.renderer.domElement;return[c.width,c.height]}),sceneryMs,quietMs,seconds:SECONDS};
  out.menu=await page.evaluate(s=>__measure(s),SECONDS);
  if(PHONE)await page.evaluate(()=>__demo.start("free"));else await page.click('[data-mode="free"]');await page.waitForFunction(()=>__demo.state.run,null,{timeout:60000});await page.waitForTimeout(2500);
  out.vehicle=await page.evaluate(s=>__measure(s),SECONDS);out.vehicle.driving=await page.evaluate(()=>__demo.state.driving);
  await page.evaluate(()=>__demo.getOut(true));await page.waitForTimeout(2500);
  out.foot=await page.evaluate(s=>__measure(s),SECONDS);out.foot.driving=await page.evaluate(()=>__demo.state.driving);
  out.errors=errors;
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(out,null,1));
  const line=(k,v)=>`${k} ${v.mean} ms mean (median ${v.median}, ${v.frames} frames), point lights ${v.lights.PointLight||0}, programs ${v.programs}`;
  console.log(`  tier ${out.tier}, canvas ${out.pixels.join(" x ")}`);
  console.log(`${path.basename(OUT)}: scenery ${sceneryMs} ms, quiet at ${quietMs} ms | ${line("menu",out.menu)} | ${line("in a vehicle",out.vehicle)} | ${line("on foot",out.foot)} | errors ${errors.length}`);
  }catch(e){console.error("FAILED",String(e&&e.stack||e).slice(0,600));process.exitCode=1}finally{await browser?.close();server.close()}});
