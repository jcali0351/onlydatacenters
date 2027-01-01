// node rackprobe.cjs GAME_DIR REPO [QUERY] : which shader programs the rack room's materials have, and how their variants differ
const http=require("http"),fs=require("fs"),path=require("path");const {chromium}=require(process.env.PLAYWRIGHT||"playwright-core");
const [,, GAME, REPO, QUERY="calm&q=high"]=process.argv;
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json"};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(GAME,p);
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});
server.listen(0,"127.0.0.1",async()=>{let browser;try{
  browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu","--ignore-gpu-blocklist","--enable-webgl","--mute-audio","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-background-timer-throttling"]});
  const page=await(await browser.newContext({viewport:{width:1600,height:900}})).newPage();page.on("pageerror",e=>console.log("pageerror",e.message));
  await page.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}});
  await page.goto(`http://127.0.0.1:${server.address().port}/rampage.html?${QUERY}`);await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:300000});
  await page.waitForFunction(()=>__demo.racks.info().state==="on",null,{timeout:300000});
  const lights=()=>page.evaluate(()=>{const L=[];__demo.racks.rows.group.parent.traverseVisible(o=>{if(o.isLight)L.push(o.type+(o.castShadow?"*":"")+":"+(+o.intensity.toFixed(2)))});const hid=[];__demo.racks.rows.group.parent.traverse(o=>{if(o.isLight){let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;if(!v)hid.push(o.type)}});return{seen:L,hidden:hid,programs:__demo.renderer.info.programs.length}});
  console.log("menu lights",JSON.stringify(await lights()));
  if(process.env.PLAY){await page.click('[data-mode="free"]');await page.waitForFunction(()=>__demo.state.run,null,{timeout:60000});await page.evaluate(()=>__demo.getOut(true));await page.evaluate(()=>{const m=__demo.man;Object.assign(m,{x:-30,z:-63.4,y:.1,vy:0,yaw:0,pitch:0})});await page.waitForTimeout(1500);console.log("game lights",JSON.stringify(await lights()))}
  const r=await page.evaluate(()=>{const d=__demo,R=d.renderer,g=d.racks.rows.group,out={info:d.racks.info(),post:d.gfx.info().post,mats:{}};
    g.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){const P=R.properties.get(m),keys=[...(P.programs?.keys()||[])];out.mats[m.name+"@"+o.name]={n:keys.length,current:P.currentProgram?.id,ids:[...(P.programs?.values()||[])].map(p=>p.id),keys}}});
    out.depth=R.info.programs.filter(p=>/Depth|depth/.test(p.name||"")).map(p=>[p.id,p.name,p.usedTimes]);out.total=R.info.programs.length;out.last=R.info.programs.slice(-6).map(p=>[p.id,p.name,p.usedTimes]);return out});
  console.log(JSON.stringify({ms:r.info.ms,built:r.info.built,late:r.info.late,post:r.post,total:r.total,last:r.last,depth:r.depth}));
  const seen=new Set();for(const[k,v]of Object.entries(r.mats)){const name=k.split("@")[0];if(seen.has(name))continue;seen.add(name);console.log(k,"variants",v.n,"ids",v.ids.join(","),"current",v.current);
    if(v.n>1){const a=v.keys[0].split(","),b=v.keys[1].split(",");const diff=[];for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])diff.push(i+": "+String(a[i]).slice(0,60)+" | "+String(b[i]).slice(0,60));console.log("  differ at",diff.slice(0,12).join(" ;; "),"| lengths",a.length,b.length)}}
}catch(e){console.log("FAILED",String(e&&e.stack||e).slice(0,500))}finally{await browser?.close();server.close()}});
