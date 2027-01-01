// Total Demolition capture: fixed scenes, matching screenshots and render numbers, in a clean browser profile (never a real save).
// 1. Stage the game the way studio.py lays it out:  mkdir stage && cp -r cms/rampage/. stage/ && ln -s "$PWD/cms/cast" stage/cast && ln -s "$PWD/vendor" stage/vendor
// 2. node tools/td-capture.cjs stage out before "?calm"            (any build)
//    node tools/td-capture.cjs stage out after  "?calm&q=high"     (a build with look.js; q=low|medium|high|ultra pins the tier)
// Env: PLAYWRIGHT=path to playwright, CHROME=path to a browser, SOFTWARE_GL=1 for machines with no graphics card,
//      W,H viewport, ONLY=02,05 scene filter, WAITMS time given to late scenery (default 200000; 20000 is plenty with a graphics card).
// Frame times are only meaningful with a real graphics card. With SOFTWARE_GL they compare two runs on the same machine and nothing else.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require(process.env.PLAYWRIGHT||"playwright");
const [,, STAGE, OUT, LABEL="run", QUERY="?calm"]=process.argv;
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",json:"application/json",ktx2:"image/ktx2",wasm:"application/wasm"};
const W=+process.env.W||1363,H=+process.env.H||936,ONLY=process.env.ONLY?process.env.ONLY.split(","):null;

const SCENES=[
  // name, mode, setup(run in page), custom camera [px,py,pz, tx,ty,tz] or null for the game's own camera
  {name:"01-dozer-start",mode:"free",js:`0`},
  {name:"02-street-third",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.05})`},
  {name:"03-street-first",mode:"free",js:`d.getOut();d.hero.on=false;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.02})`},
  {name:"04-campus-gate",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:0,z:-26,yaw:0,pitch:.06})`},
  {name:"05-campus-yard",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-46,yaw:.75,pitch:0})`},
  {name:"06-hero-front",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0})`,cam:[-9,1.45,-43.2,-9,1.15,-40]},
  {name:"07-hero-face",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0})`,cam:[-9.25,1.66,-41.05,-9,1.62,-40]},
  {name:"08-hero-side-walk",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0});d.keys.KeyW=true`,steps:50,after:`d.keys.KeyW=false`,camRel:[3.2,1.3,0,0,1.05,0]},
  {name:"09-town-wide",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:0,z:40,yaw:0,pitch:0})`,cam:[38,22,70,0,4,10]},
  {name:"10-campus-wide",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:0,z:-40,yaw:0,pitch:0})`,cam:[34,16,-14,-6,3,-56]},
  {name:"11-rival-campus",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:150,z:226,yaw:.8,pitch:.05})`},
  {name:"12-blast",mode:"free",js:`d.getOut();d.hero.on=false;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.05});d.explode(6-Math.sin(.6)*9,1.2,8-Math.cos(.6)*9,4,"me")`,steps:10},
  {name:"14-fire-smoke",mode:"free",js:`d.getOut();d.hero.on=false;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.05});d.arms.ignite(6-Math.sin(.6)*5,.1,8-Math.cos(.6)*5,null,8,1.3);d.arms.ignite(6-Math.sin(.6)*6+1.5,.1,8-Math.cos(.6)*6,null,8,1)`,steps:70},
];

function serve(root){return new Promise(res=>{const log=[];const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";const f=path.join(root,p);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();log.push({p,n:0,code:404});return}r.writeHead(200,{"content-type":TYPES[f.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b);log.push({p,n:b.length,code:200})})});s.listen(0,"127.0.0.1",()=>res({s,port:s.address().port,log}))})}

(async()=>{
  fs.mkdirSync(OUT,{recursive:true});const {s,port,log}=await serve(path.resolve(STAGE));
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:[...(process.env.SOFTWARE_GL?["--use-angle=swiftshader","--enable-unsafe-swiftshader"]:[]),"--ignore-gpu-blocklist","--enable-webgl","--mute-audio","--autoplay-policy=no-user-gesture-required"]});
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1});const page=await ctx.newPage();
  const errors=[];page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});page.on("pageerror",e=>errors.push(String(e)));
  const t0=Date.now();await page.goto(`http://127.0.0.1:${port}/rampage.html${QUERY}`);
  await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:300000});const ready=Date.now()-t0;
  // Late models arrive one after another behind the menu and the hero is near the end of that queue, minutes away on a
  // software renderer. So the harness dresses him itself, with the game's own loader and file, and then gives the scenery a fixed time.
  const heroIn=await page.evaluate(async()=>{const T=await import("./vendor/three.module.min.js"),{factory}=await import("./cast/loader.js"),{GLTFLoader,clone}=factory(T);const g=await new GLTFLoader().loadAsync("cast/hero-john.glb");__demo.hero.dress(g,clone);return true}).then(()=>Date.now()-t0).catch(e=>{errors.push("hero: "+e);return null});
  await page.waitForTimeout(+process.env.WAITMS||200000);const full=null;
  const out={label:LABEL,query:QUERY,viewport:[W,H],readyMs:ready,heroMs:heroIn,allLoadedMs:full,scenes:{},errors};
  out.look=await page.evaluate(()=>__demo.gfx?.info?.()||null);out.gl=await page.evaluate(()=>{const g=__demo.renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return{renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"?",pixelRatio:__demo.renderer.getPixelRatio(),shadows:__demo.renderer.shadowMap.enabled}});
  for(const sc of SCENES){if(ONLY&&!ONLY.some(o=>sc.name.includes(o)))continue;
    const m=await page.evaluate(async sc=>{const d=__demo,raf=()=>new Promise(r=>requestAnimationFrame(r));
      d.start(sc.mode);eval(sc.js);for(let i=0;i<(sc.steps||24);i++)d.step(1/60,false);if(sc.after)eval(sc.after);
      for(let i=0;i<3;i++)await raf();
      const scene=d.hero.node.parent,r=d.renderer;
      if(sc.cam||sc.camRel){const c=sc.cam||[d.man.x+sc.camRel[0],d.man.y+sc.camRel[1],d.man.z+sc.camRel[2],d.man.x+sc.camRel[3],d.man.y+sc.camRel[4],d.man.z+sc.camRel[5]];d.step(0,false);d.cam.position.set(c[0],c[1],c[2]);d.cam.lookAt(c[3],c[4],c[5]);d.cam.updateMatrixWorld();window.__hold=c}else{window.__hold=null;d.step(0,false)}
      r.info.autoReset=false;r.info.reset();r.render(scene,d.cam);const info={calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length};r.info.autoReset=true;
      // time a few frames of the real loop (comparative only)
      const ft=[];let t=performance.now();for(let i=0;i<(+sc.frames||6);i++){await raf();const n=performance.now();ft.push(n-t);t=n}ft.sort((a,b)=>a-b);info.frameMsMedian=+ft[ft.length>>1].toFixed(1);info.frameMsP95=+ft[Math.floor(ft.length*.95)].toFixed(1);
      d.step(0,false);if(window.__hold){const c=window.__hold;d.cam.position.set(c[0],c[1],c[2]);d.cam.lookAt(c[3],c[4],c[5]);d.cam.updateMatrixWorld()}r.render(scene,d.cam);
      return{info,png:r.domElement.toDataURL("image/png")}},sc);
    fs.writeFileSync(path.join(OUT,`${LABEL}-${sc.name}.png`),Buffer.from(m.png.split(",")[1],"base64"));out.scenes[sc.name]=m.info;console.log(sc.name,JSON.stringify(m.info));
  }
  // character screen portrait
  if(!ONLY||ONLY.includes("panel")){await page.evaluate(()=>{__demo.start("camp");__demo.panel.open("game","gear")});await page.waitForTimeout(2500);await page.screenshot({path:path.join(OUT,`${LABEL}-13-character-screen.png`)});await page.evaluate(()=>__demo.panel.close?.())}
  out.heapMB=await page.evaluate(()=>performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null);
  const ok=log.filter(l=>l.code===200);out.requests=ok.length;out.payloadMB=+(ok.reduce((a,l)=>a+l.n,0)/1048576).toFixed(2);out.notFound=log.filter(l=>l.code===404).map(l=>l.p);
  out.byType={};for(const l of ok){const e=l.p.split(".").pop();out.byType[e]=+((out.byType[e]||0)+l.n/1048576).toFixed(2)}
  out.largest=ok.sort((a,b)=>b.n-a.n).slice(0,12).map(l=>[l.p,+(l.n/1048576).toFixed(2)]);
  fs.writeFileSync(path.join(OUT,`${LABEL}-metrics.json`),JSON.stringify(out,null,1));console.log(JSON.stringify({readyMs:out.readyMs,heroMs:out.heroMs,allLoadedMs:out.allLoadedMs,payloadMB:out.payloadMB,requests:out.requests,heapMB:out.heapMB,gl:out.gl,errors:errors.slice(0,8),notFound:out.notFound},null,1));
  await browser.close();s.close();
})().catch(e=>{console.error(e);process.exit(1)});
