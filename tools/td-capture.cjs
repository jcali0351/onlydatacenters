// Total Demolition capture: fixed scenes, matching screenshots and render numbers, in a clean browser profile (never a real save).
//   node tools/td-capture.cjs GAME OUT LABEL [QUERY]
//   GAME   a folder holding rampage.html: cms/rampage, or a copy of an older commit's cms/rampage for "before" shots.
//          cast/ and vendor/ are taken from inside GAME when it is staged that way (as studio.py lays it out), otherwise from this repository.
//   QUERY  "?calm&q=ultra&enhanced=1" unless given; q=low|medium|high|ultra pins the quality tier. Add "#touch" for the touch layout.
//          enhanced=1 ticks "Enhanced visuals" for the visit (the material layers); without it the game is drawn as a new player gets it.
// Env: PLAYWRIGHT=path to playwright or playwright-core, CHROME=path to a browser, SOFTWARE_GL=1 for machines with no graphics card,
//      HEADED=1 shows the window, W,H viewport, SET=tour|street, ONLY=02,05 scene filter, MOODS=day-dry,night-wet filter,
//      WAITMS time given to late scenery (default 20000; a software renderer needs about 200000),
//      BENCH=1 also times frames with the frame-rate cap off (SYNC=1: and makes the card finish every frame), PROBE=1 also lists the buildings of the first town.
// A scene with its own camera is drawn by the game itself from that camera, so what is culled or streamed by view matches the picture.
// Frame times mean something only on a real graphics card. With SOFTWARE_GL they compare two runs on the same machine and nothing else.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require(process.env.PLAYWRIGHT||"playwright");
const [,, GAME, OUT, LABEL="run", QUERY="?calm&q=ultra&enhanced=1"]=process.argv;
if(!GAME||!OUT){console.error("usage: node tools/td-capture.cjs GAME OUT LABEL [QUERY]");process.exit(2)}
const REPO=path.resolve(__dirname,"..");
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json",ktx2:"image/ktx2",wasm:"application/wasm"};
const W=+process.env.W||1363,H=+process.env.H||936,ONLY=process.env.ONLY?process.env.ONLY.split(","):null,SET=process.env.SET||"tour",MOODS=process.env.MOODS?process.env.MOODS.split(","):null;

// name, mode, js (run in the page), then either the game's own camera or cam [from x,y,z, to x,y,z] / camRel (the same, relative to the player)
const TOUR=[
  {name:"01-dozer-start",mode:"free",js:`0`},
  {name:"02-street-third",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.05})`,bench:1},
  {name:"03-street-first",mode:"free",js:`d.getOut();d.hero.on=false;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.02})`},
  {name:"04-campus-gate",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:0,z:-26,yaw:0,pitch:.06})`},
  {name:"05-campus-yard",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-46,yaw:.75,pitch:0})`,bench:1},
  {name:"06-hero-front",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0})`,cam:[-9,1.45,-43.2,-9,1.15,-40]},
  {name:"07-hero-face",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0})`,cam:[-9.25,1.66,-41.05,-9,1.62,-40]},
  {name:"08-hero-side-walk",mode:"camp",js:`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0});d.keys.KeyW=true`,steps:50,after:`d.keys.KeyW=false`,camRel:[3.2,1.3,0,0,1.05,0]},
  {name:"09-town-wide",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:0,z:40,yaw:0,pitch:0})`,cam:[38,22,70,0,4,10],bench:1},
  {name:"10-campus-wide",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:0,z:-40,yaw:0,pitch:0})`,cam:[34,16,-14,-6,3,-56]},
  {name:"11-rival-campus",mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:150,z:226,yaw:.8,pitch:.05})`},
  {name:"12-blast",mode:"free",js:`d.getOut();d.hero.on=false;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.05});d.explode(6-Math.sin(.6)*9,1.2,8-Math.cos(.6)*9,4,"me")`,steps:10},
  {name:"14-fire-smoke",mode:"free",js:`d.getOut();d.hero.on=false;Object.assign(d.man,{x:6,z:8,yaw:.6,pitch:-.05});d.arms.ignite(6-Math.sin(.6)*5,.1,8-Math.cos(.6)*5,null,8,1.3);d.arms.ignite(6-Math.sin(.6)*6+1.5,.1,8-Math.cos(.6)*6,null,8,1)`,steps:70},
];
// GAME-MATERIALS-001: one street and three buildings, the same cameras for every build and every mood.
// The street is Main Street (z=1) between the cross streets at x=-88 and x=-44. The three buildings are the two-storey brick house and the
// brick bungalow on its north side and the clapboard house facing them. The rest are the other surfaces the brief names.
// cam: [from x,y,z, to x,y,z]. The player stands three metres behind the camera unless man: [x,z] says otherwise; shadows follow the player.
const STREET=[
  {name:"s01-street",cam:[-50.5,1.7,.4,-84,1.4,-.2],bench:1},
  {name:"s02-curb-low",cam:[-49,.45,-2.6,-70,.8,-4.2]},
  {name:"s03-brick-house",cam:[-68.5,1.7,.5,-75.3,2.9,-9]},
  {name:"s04-brick-wall",cam:[-72.8,1.6,-6.2,-75.2,1.7,-7.95]},
  {name:"s05-clapboard-house",cam:[-67.5,1.7,2,-74.8,2.9,11]},
  {name:"s06-clapboard-wall",cam:[-67.6,1.6,11.6,-70.3,1.8,14.2]},
  {name:"s07-brick-bungalow",cam:[-50.5,1.7,.2,-57.3,2.2,-9]},
  {name:"s08-roofs",cam:[-66,13,1,-72,2,-12],man:[-66,4],bench:1},
  {name:"s09-yard",cam:[-71,2.6,-1.5,-75.5,.2,-7]},
  {name:"s10-crossroads",cam:[-81.5,5.5,8,-88,0,1]},
  {name:"s11-block-aerial",cam:[-44,34,34,-66,0,0],man:[-66,-18],bench:1},
  {name:"s12-town-hall",cam:[-31,1.7,1,-22,4.5,-14]},
  {name:"s13-diner-above",cam:[30,24,-44,16,1,-21],man:[22,-34]},
  {name:"s14-campus-slab",cam:[-9,1.7,-47,-24,1.5,-62]},
].map(s=>{const c=s.cam,l=Math.hypot(c[3]-c[0],c[5]-c[2])||1,m=s.man||[c[0]-(c[3]-c[0])/l*3,c[2]-(c[5]-c[2])/l*3];return{mode:"free",js:`d.getOut();d.hero.on=true;Object.assign(d.man,{x:${m[0].toFixed(2)},z:${m[1].toFixed(2)},yaw:0,pitch:0})`,...s}});
// The hero standing still: the engineer (no gun) from behind, front and side, walking, with empty hands, and security for comparison.
const AT=`d.hero.on=true;Object.assign(d.man,{x:-9,z:-40,yaw:0,pitch:0})`,ENG=`d.camp.role("engineer");`+AT,EMPTY=ENG+`;{const h=d.guns.find(g=>g.node)?.node.parent,t=h?.children.find(o=>o.children.some(c=>c.geometry?.type==="PlaneGeometry"));if(t)t.visible=false}`;
const HERO=[
  {name:"h1-engineer-back",mode:"camp",js:ENG,rest:1},
  {name:"h2-engineer-front",mode:"camp",js:ENG,cam:[-9.9,1.5,-43.1,-9,1.1,-40]},
  {name:"h3-engineer-side",mode:"camp",js:ENG,cam:[-6.1,1.35,-40.4,-9,1.1,-40]},
  {name:"h4-engineer-walk",mode:"camp",js:ENG+`;d.man.yaw=-Math.PI/2;d.keys.KeyW=true`,steps:50,after:`d.keys.KeyW=false`,camRel:[3,1.35,2.4,0,1.05,0]},
  {name:"h5-empty-hands-front",mode:"camp",js:EMPTY,cam:[-9.9,1.5,-43.1,-9,1.1,-40],rest:1},
  {name:"h6-security-back",mode:"camp",js:`d.camp.role("security");`+AT},
];
const SCENES=SET==="street"?STREET:SET==="hero"?HERO:TOUR;
const VARIANTS=[{k:"day-dry",wet:0,night:0},{k:"day-wet",wet:1,night:0},{k:"night-dry",wet:0,night:1},{k:"night-wet",wet:1,night:1}].filter(v=>!MOODS||MOODS.includes(v.k));

function serve(){const game=path.resolve(GAME),staged=fs.existsSync(path.join(game,"cast"))&&fs.existsSync(path.join(game,"vendor"));
  const where=p=>staged?path.join(game,p):p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(game,p);
  return new Promise(res=>{const log=[];const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";if(p.includes("..")){r.writeHead(400);r.end();return}const f=where(p);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();log.push({p,n:0,code:404});return}r.writeHead(200,{"content-type":TYPES[f.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b);log.push({p,n:b.length,code:200})})});s.listen(0,"127.0.0.1",()=>res({s,port:s.address().port,log,staged}))})}

(async()=>{
  fs.mkdirSync(OUT,{recursive:true});const {s,port,log,staged}=await serve();
  const args=[...(process.env.SOFTWARE_GL?["--use-angle=swiftshader","--enable-unsafe-swiftshader"]:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu"]),"--ignore-gpu-blocklist","--enable-webgl","--mute-audio","--autoplay-policy=no-user-gesture-required","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling",...(process.env.BENCH?["--disable-gpu-vsync","--disable-frame-rate-limit"]:[])];
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:!process.env.HEADED,args});
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1});const page=await ctx.newPage();
  const errors=[];page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});page.on("pageerror",e=>errors.push(String(e)));
  const [search,hash=""]=QUERY.split("#");const t0=Date.now();await page.goto(`http://127.0.0.1:${port}/rampage.html${search}${hash?"#"+hash:""}`);
  await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:300000});const ready=Date.now()-t0;
  // Late models arrive one after another behind the menu and the hero is near the end of that queue. So the harness dresses him itself,
  // with the game's own loader and file, and then gives the rest of the scenery a fixed time.
  const heroIn=await page.evaluate(async()=>{const T=await import("./vendor/three.module.min.js"),{factory}=await import("./cast/loader.js"),{GLTFLoader,clone}=factory(T);const g=await new GLTFLoader().loadAsync("cast/hero-john.glb");__demo.hero.dress(g,clone);return true}).then(()=>Date.now()-t0).catch(e=>{errors.push("hero: "+e);return null});
  // For timing, wait until the game is through its opening work: the late scenery has all arrived, everyone has been drawn once behind
  // the menu, and no shader program has been built for six seconds. Until then frames stall while the card builds some 200 programs.
  // The layers come on only while nobody is playing, so they must be showing before the first scene starts a game.
  await page.waitForFunction(()=>{const s=window.__demo?.surf?.info?.();return!s||!("wanted"in s)||!s.wanted||!!s.failed||s.on&&!s.loading&&s.settled!==false},null,{timeout:180000,polling:250});
  let settled=null;
  if(process.env.BENCH){await page.waitForFunction(()=>window.__demo?.scenery?.done,null,{timeout:300000});const scenery=Date.now()-t0;
    await page.evaluate(async()=>{const r=__demo.renderer;let n=r.info.programs.length,t=performance.now();while(performance.now()-t<6000){await new Promise(q=>setTimeout(q,500));if(r.info.programs.length!==n){n=r.info.programs.length;t=performance.now()}}});
    settled={sceneryMs:scenery,quietMs:Date.now()-t0-6000,programs:await page.evaluate(()=>__demo.renderer.info.programs.length)}}
  await page.waitForTimeout(+process.env.WAITMS||(settled?2000:20000));
  const out={label:LABEL,query:QUERY,set:SET,staged,viewport:[W,H],readyMs:ready,heroMs:heroIn,settled,scenes:{},errors};
  out.look=await page.evaluate(()=>__demo.gfx?.info?.()||null);out.surfaces=await page.evaluate(()=>__demo.surf?.info?.()||null);
  out.gl=await page.evaluate(()=>{const g=__demo.renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return{renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"?",pixelRatio:__demo.renderer.getPixelRatio(),shadows:__demo.renderer.shadowMap.enabled,maxLayers:g.getParameter(g.MAX_ARRAY_TEXTURE_LAYERS),maxTexture:g.getParameter(g.MAX_TEXTURE_SIZE),buffer:[g.drawingBufferWidth,g.drawingBufferHeight]}});
  console.log("graphics:",out.gl.renderer);
  if(process.env.PROBE)out.town=await page.evaluate(()=>{const d=__demo,hex=c=>"#"+c.toString(16).padStart(6,"0");return d.S.map((s,i)=>({i,type:s.type,name:s.name,x:+s.x.toFixed(1),z:+s.z.toFixed(1),face:s.face,chunks:s.ids.length})).filter(s=>Math.abs(s.x)<=90&&s.z>-100&&s.z<90&&!["fence"].includes(s.type)).map(s=>{const k={},c={};for(const id of d.S[s.i].ids){const q=d.C[id];k[q.kind]=(k[q.kind]||0)+1;if(q.kind===1||q.kind===2)c[hex(q.color)]=(c[hex(q.color)]||0)+1}return{...s,kinds:k,wall:Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]}})});
  const moods=await page.evaluate(()=>!!__demo.surf?.mood);
  // While scenes are shot the game's own loop is held and the harness steps the game itself, so traffic and people are where the scene left
  // them in every build. After the game has placed its own camera and posed the hero, a scene's camera takes over; the game then culls,
  // streams and draws from it.
  const shoot=sc=>page.evaluate(async sc=>{const d=__demo;
    if(!window.__pose){window.__pose=1;window.__raf0=window.requestAnimationFrame.bind(window);const p=d.hero.pose;d.hero.pose=(dt,gun)=>{p(dt,gun);const c=window.__hold;if(c){d.cam.position.set(c[0],c[1],c[2]);d.cam.lookAt(c[3],c[4],c[5]);d.cam.updateMatrixWorld()}}}
    if(!window.__held){window.__held=1;window.requestAnimationFrame=cb=>cb&&cb.name==="frame"?(window.__loop=cb,0):window.__raf0(cb)}
    const raf=()=>new Promise(r=>window.__raf0(r));await raf();await raf();
    if(sc.setup){window.__hold=null;d.start(sc.mode);eval(sc.js);for(let i=0;i<(sc.steps||24);i++)d.step(1/60,false);if(sc.after)eval(sc.after);
      window.__hold=sc.cam||(sc.camRel?[d.man.x+sc.camRel[0],d.man.y+sc.camRel[1],d.man.z+sc.camRel[2],d.man.x+sc.camRel[3],d.man.y+sc.camRel[4],d.man.z+sc.camRel[5]]:null)}
    d.surf?.mood?.(sc.wet||0,sc.night||0);
    for(let i=0;i<24;i++){d.step(0,true);await raf()}
    const r=d.renderer;r.info.autoReset=false;r.info.reset();d.step(0,true);const info={calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length};r.info.autoReset=true;
    if(sc.rest){const B=d.hero.bones,T=await import("./vendor/three.module.min.js"),v=new T.Vector3(),at=b=>B[b]?B[b].getWorldPosition(v).toArray():null,names=["LeftFoot","RightFoot","LeftToeBase","RightToeBase","LeftHand","RightHand","Head"],a0={},far={};
      for(const n of names){a0[n]=at(n);far[n]=0}for(let i=0;i<360;i++){d.step(1/60,false);for(const n of names){const p=at(n);if(p&&a0[n])far[n]=Math.max(far[n],Math.hypot(p[0]-a0[n][0],p[1]-a0[n][1],p[2]-a0[n][2]))}}
      const sh=B.LeftArm&&B.LeftForeArm?(()=>{const a=B.LeftArm.getWorldPosition(new T.Vector3()),b=B.LeftForeArm.getWorldPosition(new T.Vector3());return+(Math.atan2(a.y-b.y,Math.hypot(a.x-b.x,a.z-b.z))*57.3).toFixed(1)})():null;
      info.rest={movedCm:Object.fromEntries(names.map(n=>[n,+(far[n]*100).toFixed(2)])),leftUpperArmBelowHorizontalDeg:sh}}
    d.step(0,true);return{info,png:r.domElement.toDataURL("image/png")}},sc);
  const release=()=>page.evaluate(()=>{if(window.__held){window.__held=0;window.requestAnimationFrame=window.__raf0;const f=window.__loop;window.__loop=null;if(f)window.__raf0(f)}});
  for(const sc of SCENES){if(ONLY&&!ONLY.some(o=>sc.name.includes(o)))continue;
    const vs=SET==="street"?VARIANTS.filter(v=>moods||v.k==="day-dry"):[{k:"",wet:0,night:0}];let first=true;
    for(const v of vs){const m=await shoot({...sc,...v,setup:first});first=false;const name=sc.name+(v.k?"-"+v.k:"");
      fs.writeFileSync(path.join(OUT,`${LABEL}-${name}.png`),Buffer.from(m.png.split(",")[1],"base64"));out.scenes[name]=m.info;console.log(name,JSON.stringify(m.info))}
  }
  await release();await page.evaluate(()=>{window.__hold=null;__demo.surf?.mood?.(0,0)});
  // character screen portrait
  if(SET==="tour"&&(!ONLY||ONLY.includes("panel"))){await page.evaluate(()=>{__demo.start("camp");__demo.panel.open("game","gear")});await page.waitForTimeout(2500);await page.screenshot({path:path.join(OUT,`${LABEL}-13-character-screen.png`)});await page.evaluate(()=>__demo.panel.close?.())}
  // Frame times from the game's own loop, frame-rate cap off. The first frames after a camera move are left out.
  if(process.env.BENCH){out.bench={};for(const sc of SCENES.filter(s=>s.bench)){if(ONLY&&!ONLY.some(o=>sc.name.includes(o)))continue;
    for(const v of SET==="street"?VARIANTS.filter(v=>moods||v.k==="day-dry"):[{k:"",wet:0,night:0}]){
      await shoot({...sc,...v,setup:true});await release();
      // SYNC=1 reads one pixel back after every frame. The browser then has to wait until the card has finished that frame, so the time
      // counts the card's work as well as the game's own. Without it the browser runs ahead of the card and only the game's own work shows.
      // Frames over 50 ms, and frames in which a shader program was built, are listed with what arrived during them: programs (with the
      // object that needed each one), textures and models.
      const b=await page.evaluate(async sync=>{const r=__demo.renderer,g=r.getContext(),px=new Uint8Array(4),raf=()=>new Promise(f=>requestAnimationFrame(f)),ft=[],long=[];
        const seen=new Set(r.info.programs.map(p=>p.id)),draw=r.render;let world=null;r.render=function(s,c){if(s.isScene&&(!world||s.children.length>world.children.length))world=s;return draw.call(this,s,c)};
        const who=p=>{let by=null;world?.traverse(o=>{if(by||!o.material)return;for(const m of[].concat(o.material))if(r.properties.get(m).currentProgram===p)by=[o.name,o.parent?.name,m.name,m.type].filter(Boolean).join(" / ")});return by};
        const fresh=()=>r.info.programs.filter(p=>!seen.has(p.id)).map(p=>{seen.add(p.id);const f=g.getShaderSource(p.fragmentShader)||"";return{shader:p.name,chars:f.length,layers:/#define SURFACES/.test(f),by:who(p)}});
        const wait=()=>{if(!sync)return;const rd=g.getParameter(g.READ_FRAMEBUFFER_BINDING);if(rd)g.bindFramebuffer(g.READ_FRAMEBUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);if(rd)g.bindFramebuffer(g.READ_FRAMEBUFFER,rd)};
        const count=()=>[r.info.programs.length,r.info.memory.textures,r.info.memory.geometries];
        for(let i=0;i<40;i++){await raf();wait()}let t=performance.now(),c=count();
        for(let i=0;i<400;i++){await raf();wait();const n=performance.now(),k=count();ft.push(n-t);const built=fresh();if(n-t>50||built.length)long.push({frame:i,ms:+(n-t).toFixed(1),programs:built,textures:k[1]-c[1],geometries:k[2]-c[2]});t=n;c=k}
        r.render=draw;
        const mean=+(ft.reduce((a,b)=>a+b,0)/ft.length).toFixed(2);ft.sort((a,b)=>a-b);const at=q=>+ft[Math.min(ft.length-1,Math.floor(ft.length*q))].toFixed(2);
        return{median:at(.5),mean,p95:at(.95),p99:at(.99),worst:+ft[ft.length-1].toFixed(2),frames:ft.length,tier:__demo.gfx?.info?.().tier,sync:!!sync,long}},!!process.env.SYNC);
      out.bench[sc.name+(v.k?"-"+v.k:"")]=b;console.log("bench",sc.name,v.k,JSON.stringify(b))}}
    await page.evaluate(()=>{window.__hold=null;__demo.surf?.mood?.(0,0)})}
  out.lookAfter=await page.evaluate(()=>__demo.gfx?.info?.()||null);
  out.heapMB=await page.evaluate(()=>performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null);
  const ok=log.filter(l=>l.code===200);out.requests=ok.length;out.payloadMB=+(ok.reduce((a,l)=>a+l.n,0)/1048576).toFixed(2);out.notFound=log.filter(l=>l.code===404).map(l=>l.p);
  out.byType={};for(const l of ok){const e=l.p.split(".").pop();out.byType[e]=+((out.byType[e]||0)+l.n/1048576).toFixed(2)}
  out.surfaceFiles=ok.filter(l=>/\/surf-/.test(l.p)).map(l=>[l.p,l.n]);
  out.largest=ok.slice().sort((a,b)=>b.n-a.n).slice(0,12).map(l=>[l.p,+(l.n/1048576).toFixed(2)]);
  fs.writeFileSync(path.join(OUT,`${LABEL}-metrics.json`),JSON.stringify(out,null,1));console.log(JSON.stringify({readyMs:out.readyMs,heroMs:out.heroMs,payloadMB:out.payloadMB,requests:out.requests,heapMB:out.heapMB,gl:out.gl,errors:errors.slice(0,8),notFound:out.notFound},null,1));
  await browser.close();s.close();
})().catch(e=>{console.error(e);process.exit(1)});
