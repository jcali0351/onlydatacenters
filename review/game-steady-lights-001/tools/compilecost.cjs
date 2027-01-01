// node compilecost.cjs GAME_DIR REPO OUT.json [QUERY] : how long one shader takes to build, by the number of point lights in the picture.
// The game is opened at local speed and left until its menu is quiet and its sky is in. Then, for each of up to SAMPLE of its own
// materials and for each number of point lights in COUNTS, a copy of the material is built alone and waited for: the time a frame would
// stand still for it. Each copy carries a define of its own, so nothing is answered from a cache.
// Env: SAMPLE (40), COUNTS (1,2,3,4,5,6), ROUNDS (2), CHROME, PLAYWRIGHT, W, H
const http=require("http"),fs=require("fs"),path=require("path");const {chromium}=require(process.env.PLAYWRIGHT||"playwright-core");
const [,, GAME, REPO, OUT, QUERY="calm&q=high"]=process.argv;const SAMPLE=+(process.env.SAMPLE||40),COUNTS=(process.env.COUNTS||"1,2,3,4,5,6").split(",").map(Number),ROUNDS=+(process.env.ROUNDS||2),W=+(process.env.W||1920),H=+(process.env.H||1080);
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json"};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(GAME,p);
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";if(p.includes("..")){r.writeHead(400);r.end();return}
  fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});
server.listen(0,"127.0.0.1",async()=>{let browser;try{
  browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu","--ignore-gpu-blocklist","--enable-webgl","--mute-audio","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling"]});
  const page=await(await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,300))});
  await page.goto(`http://127.0.0.1:${server.address().port}/rampage.html?${QUERY}`,{timeout:600000});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"&&window.__demo?.scenery?.done&&!!window.__demo.cam.parent.background?.isTexture,null,{timeout:600000,polling:100});
  await page.waitForFunction(()=>{const n=__demo.renderer.info.programs.length,w=window;if(w.__pn!==n){w.__pn=n;w.__pt=performance.now()}return performance.now()-w.__pt>3000},null,{timeout:180000,polling:200});
  const out=await page.evaluate(({SAMPLE,COUNTS,ROUNDS})=>{const d=__demo,R=d.renderer,gl=R.getContext(),scene=d.cam.parent,cam=d.cam;
    const top=scene.children.filter(o=>o.isPointLight),was=top.map(o=>o.visible),extra=[];while(top.length+extra.length<Math.max(...COUNTS)){const c=top[0].clone();scene.add(c);extra.push(c)}
    const lights=[...top,...extra],set=n=>lights.forEach((o,i)=>{o.visible=i<n});
    const seen=new Set(),sample=[];scene.traverse(o=>{if(!o.isMesh||sample.length>=SAMPLE)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||!m.isMeshStandardMaterial||seen.has(m.uuid))return;const P=R.properties.get(m);if(!P.programs||!P.programs.size)return;
      seen.add(m.uuid);sample.push([o,m])});
    let id=0;const rows=[],by={};
    for(let round=0;round<ROUNDS;round++)sample.forEach(([o,m],k)=>{const order=COUNTS.map((_,i)=>COUNTS[(i+k+round)%COUNTS.length]),row={label:(m.name||m.type)+" on "+(o.name||o.type)+(o.isSkinnedMesh?" (skinned)":o.isInstancedMesh?" (instanced)":""),ms:{}};
      for(const n of order){set(n);const c=m.clone();c.defines={...(m.defines||{}),BENCH:++id};if(Object.prototype.hasOwnProperty.call(m,"onBeforeCompile"))c.onBeforeCompile=m.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m,"customProgramCacheKey"))c.customProgramCacheKey=m.customProgramCacheKey;
        const keep=o.material;o.material=Array.isArray(keep)?[c,...keep.slice(1)]:c;const t=performance.now();let ms=null;
        try{R.compile(o,cam,scene);const p=R.properties.get(c).currentProgram;if(p&&p.program){gl.getProgramParameter(p.program,gl.LINK_STATUS);ms=performance.now()-t}}finally{o.material=keep;c.dispose()}
        if(ms!==null){row.ms[n]=+ms.toFixed(1);(by[n]=by[n]||[]).push(ms)}}
      rows.push(row)});
    lights.forEach((o,i)=>{if(i<top.length)o.visible=was[i]});for(const c of extra)scene.remove(c);
    const stat={};for(const n in by){const a=by[n].slice().sort((x,y)=>x-y);stat[n]={builds:a.length,total:Math.round(a.reduce((s,x)=>s+x,0)),mean:+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(1),median:+a[a.length>>1].toFixed(1)}}
    return{materials:sample.length,rounds:ROUNDS,pointLightsInTheScene:top.length,stat,rows,card:(g=>{const e=g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"?"})(gl)}},{SAMPLE,COUNTS,ROUNDS});
  out.query=QUERY;out.errors=errors;fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(out,null,1));
  console.log(`${path.basename(OUT)}: ${out.materials} materials, ${out.rounds} rounds, one shader built alone, ms by number of point lights: `+Object.entries(out.stat).map(([n,s])=>`${n}: mean ${s.mean} median ${s.median} (${s.builds} builds)`).join(" | ")+` | errors ${errors.length}`);
  }catch(e){console.error("FAILED",String(e&&e.stack||e).slice(0,800));process.exitCode=1}finally{await browser?.close();server.close()}});
