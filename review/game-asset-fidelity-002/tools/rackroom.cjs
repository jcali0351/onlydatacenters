// node rackroom.cjs GAME_DIR REPO OUT_DIR LABEL [QUERY] : Data hall A's server room in the real game, from fixed viewpoints.
// Opens the game (fresh profile), waits for the scenery and the rack room, starts Free roam with a real click, walks out of the
// vehicle, stands the player at each viewpoint and records: a picture, draws and triangles per frame, and frame times.
// Env: CHROME, PLAYWRIGHT, W, H, SOFTWARE_GL=1, HEADED=1, SECONDS per viewpoint (4), TOUCHY=1 for a phone-like context, WAITRACKS ms (60000)
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require(process.env.PLAYWRIGHT||"playwright-core");
const [,, GAME, REPO, OUTDIR, LABEL="run", QUERY="calm&q=high"]=process.argv;
const W=+(process.env.W||1920),H=+(process.env.H||1080),SECONDS=+(process.env.SECONDS||4),TOUCHY=!!process.env.TOUCHY,WAITRACKS=+(process.env.WAITRACKS||60000);
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json"};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(GAME,p);
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";if(p.includes("..")){r.writeHead(400);r.end();return}
  fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});
// viewpoints: [name, x, z, yaw, pitch]. Data hall A stands at x -30, z -67.4; its rows are at z -69.2 (front) and -71.9 (back).
const VIEWS=[["door",-30,-63.4,0,-.05],["front-close",-28.6,-67.2,0,0],["front-oblique",-36,-66.6,-.9,-.02],["row-end",-46.3,-67.6,-1.25,-.03],["aisle",-45.9,-70.55,-Math.PI/2,0],["aisle-mid",-30,-70.55,-Math.PI/2,0],["rear-close",-30.3,-70.75,Math.PI,0],["outside",-30,-50,0,.02]];
server.listen(0,"127.0.0.1",async()=>{let browser;const out={label:LABEL,query:QUERY,game:GAME,viewport:[W,H],views:{},errors:[]};try{
  const gl=process.env.SOFTWARE_GL?["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu","--ignore-gpu-blocklist"];
  browser=await chromium.launch({executablePath:process.env.CHROME,headless:!process.env.HEADED,args:[...gl,"--enable-webgl","--mute-audio","--autoplay-policy=no-user-gesture-required","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling",...(process.env.UNCAPPED?["--disable-gpu-vsync","--disable-frame-rate-limit"]:[])]});
  const context=await browser.newContext(TOUCHY?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:W,height:H},deviceScaleFactor:1}),page=await context.newPage(),asked=[];
  page.on("pageerror",e=>out.errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text()))out.errors.push(m.text().slice(0,300))});
  const t0=Date.now();page.on("requestfinished",async q=>{const u=q.url().split("/").pop().split("?")[0];if(/^kit/.test(u)){let size=0;try{size=(await q.sizes()).responseBodySize}catch{}asked.push([Date.now()-t0,u,size])}});
  await page.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}});
  await page.goto(`http://127.0.0.1:${server.address().port}/rampage.html?${QUERY}${TOUCHY?"#touch":""}`);
  await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:300000,polling:100});out.readyMs=Date.now()-t0;
  await page.waitForFunction(()=>__demo.scenery.done,null,{timeout:300000,polling:100});out.sceneryMs=Date.now()-t0;
  out.hasRacks=await page.evaluate(()=>!!__demo.racks);
  if(out.hasRacks){await page.waitForFunction(()=>["on","failed","none"].includes(__demo.racks.info().state)||!__demo.racks.info().wanted,null,{timeout:WAITRACKS,polling:100}).catch(()=>{});out.racksMs=Date.now()-t0;out.racks=await page.evaluate(()=>__demo.racks.info())}
  out.tier=await page.evaluate(()=>__demo.gfx.tier);out.card=await page.evaluate(()=>{const g=__demo.renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):""});
  out.programsAtMenu=await page.evaluate(()=>__demo.renderer.info.programs.length);out.memoryAtMenu=await page.evaluate(()=>({...__demo.renderer.info.memory}));
  // a real click starts Free roam; then out of the vehicle
  const MENUAT=+(process.env.MENUAT||0);if(MENUAT){const left=MENUAT-(Date.now()-t0);if(left>0)await page.waitForTimeout(left)}out.clickAt=Date.now()-t0;
  const rackPrograms=()=>page.evaluate(()=>{const d=__demo,R=d.renderer,rows=d.racks.rows;if(!rows)return null;const seen={};let bytes=0;const geos=new Set();rows.group.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){const P=R.properties.get(m);seen[o.name+"/"+m.name]=[...(P.programs?.values()||[])].map(q=>q.id).sort((a,b)=>a-b)}
      if(!geos.has(o.geometry)){geos.add(o.geometry);for(const k in o.geometry.attributes)bytes+=o.geometry.attributes[k].array.byteLength;if(o.geometry.index)bytes+=o.geometry.index.array.byteLength}if(o.instanceMatrix)bytes+=o.instanceMatrix.array.byteLength;if(o.instanceColor)bytes+=o.instanceColor.array.byteLength});return{programs:seen,bytes}});
  out.rackAtMenu=await rackPrograms();
  // every frame from here on: when it came, how long since the one before, and how many shader programs exist
  await page.evaluate(()=>{window.__log=[];window.__marks=[];let last=performance.now();const f=()=>{const t=performance.now();window.__log.push([t,t-last,__demo.renderer.info.programs.length]);last=t;requestAnimationFrame(f)};requestAnimationFrame(f);window.__mark=n=>window.__marks.push([n,performance.now()])});
  const b=await page.$('[data-mode="'+(process.env.MODE||"free")+'"]');await page.evaluate(()=>__mark("click"));await b.click();await page.waitForFunction(()=>__demo.state.run,null,{timeout:20000});await page.waitForTimeout(1500);
  await page.evaluate(()=>{__mark("on foot");__demo.getOut(true)});await page.waitForTimeout(1500);
  out.stats0=await page.evaluate(()=>({chunks:__demo.C.length,alive:__demo.C.filter(c=>c.alive).length,rackBlocks:__demo.C.filter(c=>c.kind===7).length,marked:__demo.C.filter(c=>c.mark&&c.mark.rack).length}));
  for(const[name,x,z,yaw,pitch]of VIEWS){
    await page.evaluate(([name,x,z,yaw,pitch])=>{__mark(name);const m=__demo.man;m.x=x;m.z=z;m.y=.1;m.vy=0;m.yaw=yaw;m.pitch=pitch;m.hp=100},[name,x,z,yaw,pitch]);await page.waitForTimeout(1500);
    const v=await page.evaluate(async([secs,yaw,pitch])=>{const d=__demo,R=d.renderer,m=d.man;m.yaw=yaw;m.pitch=pitch;const raf=()=>new Promise(r=>requestAnimationFrame(r));
      const measure=async()=>{R.info.autoReset=false;await raf();R.info.reset();const N=20;for(let i=0;i<N;i++)await raf();const calls=R.info.render.calls/N,tris=R.info.render.triangles/N;R.info.autoReset=true;
        const dt=[];let last=performance.now();const end=last+secs*1000;while(performance.now()<end){await raf();const t=performance.now();dt.push(t-last);last=t}
        dt.sort((a,b)=>a-b);const q=p=>+dt[Math.min(dt.length-1,Math.floor(dt.length*p))].toFixed(3),mean=dt.reduce((a,b)=>a+b,0)/dt.length;
        return{calls:+calls.toFixed(1),triangles:Math.round(tris),frames:dt.length,mean:+mean.toFixed(3),median:q(.5),p95:q(.95),p99:q(.99),max:+dt[dt.length-1].toFixed(2)}};
      const on=await measure(),rows=d.racks&&d.racks.rows&&d.racks.info().state==="on"?d.racks.rows:null;let hidden=null,again=null;
      if(rows){const info=d.racks.info().rows,u=rows.update;rows.update=()=>false;rows.group.visible=false;await raf();hidden=await measure();rows.update=u;rows.group.visible=true;await raf();await raf();again=await measure();on.racks=info}
      return{...on,hidden,again,man:[+m.x.toFixed(2),+m.y.toFixed(2),+m.z.toFixed(2)],cam:d.cam.position.toArray().map(v=>+v.toFixed(2)),programs:R.info.programs.length,geometries:R.info.memory.geometries,textures:R.info.memory.textures,tier:d.gfx.tier}},[SECONDS,yaw,pitch]);
    out.views[name]=v;await page.screenshot({path:path.join(OUTDIR,`${LABEL}-${name}.png`)});
    const h=v.hidden,a=v.again;console.log(`${LABEL} ${name}: draws ${v.calls}, triangles ${v.triangles}, mean ${v.mean} ms, median ${v.median}, p95 ${v.p95}, p99 ${v.p99}, max ${v.max}`+(h?` | racks hidden: draws ${h.calls}, triangles ${h.triangles}, mean ${h.mean}, median ${h.median}, p95 ${h.p95} | again: mean ${a.mean}, median ${a.median} | cost: +${(v.calls-h.calls).toFixed(1)} draws, +${v.triangles-h.triangles} triangles, ${((v.mean+a.mean)/2-h.mean>=0?"+":"")+((v.mean+a.mean)/2-h.mean).toFixed(3)} ms`:"")+` | programs ${v.programs} | racks ${v.racks?JSON.stringify({near:v.racks.near,mid:v.racks.mid,far:v.racks.far,tri:v.racks.triangles,draws:v.racks.draws}):"-"} | tier ${v.tier}`)}
  out.asked=asked;out.programsAtEnd=await page.evaluate(()=>__demo.renderer.info.programs.length);out.stats1=await page.evaluate(()=>({alive:__demo.C.filter(c=>c.alive).length}));
  out.rackAtEnd=await rackPrograms();if(out.rackAtMenu)console.log(`${LABEL} rack shader programs the same at the end as at the menu: ${JSON.stringify(out.rackAtMenu.programs)===JSON.stringify(out.rackAtEnd.programs)}; vertex and instance data ${(out.rackAtEnd.bytes/1048576).toFixed(2)} MB`);
  out.gaps=await page.evaluate(()=>{const L=window.__log,M=window.__marks;return M.map(([name,at],k)=>{const end=Math.min(at+1500,M[k+1]?M[k+1][1]:1e18),w=L.filter(f=>f[0]>at&&f[0]<=end),before=L.filter(f=>f[0]<=at).pop();
    return{name,frames:w.length,worst:+Math.max(0,...w.map(f=>f[1])).toFixed(1),over50:w.filter(f=>f[1]>50).length,programs:w.length?w[w.length-1][2]-(before?before[2]:w[0][2]):0}})});
  console.log(`${LABEL} first 1.5 s after each move, worst frame gap ms (new shader programs): `+out.gaps.map(g=>`${g.name} ${g.worst} (${g.programs})`).join(", "));
  console.log(`${LABEL}: ready ${out.readyMs} ms, scenery ${out.sceneryMs} ms, racks ${out.racksMs||"-"} ms ${JSON.stringify(out.racks&&{state:out.racks.state,blocks:out.racks.blocks,racks:out.racks.racks,kb:out.racks.kb,ms:out.racks.ms,built:out.racks.built,late:out.racks.late,error:out.racks.error})} | kit files ${JSON.stringify(asked)} | programs menu ${out.programsAtMenu} end ${out.programsAtEnd} | card ${out.card} | errors ${out.errors.length} ${out.errors.slice(0,3).join(" | ")}`);
}catch(e){out.failed=String(e&&e.stack||e);console.log(LABEL,"FAILED",out.failed.slice(0,600))}finally{fs.writeFileSync(path.join(OUTDIR,LABEL+".json"),JSON.stringify(out,null,1));await browser?.close();server.close()}});
