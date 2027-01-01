// node kit2-bench.test.cjs http://localhost:PORT/ path/to/playwright-core [folder for pictures] : KIT-002 parts installed in the real Hardware Workbench.
// A server is built through the Workbench's own rules in the running game. The accelerator and the memory modules must be the KIT-002 models,
// at true size, where the chassis has room for them; on a touch device the light level; and the older model if the KIT-002 file is missing.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict"),path=require("path"),fs=require("fs"),shots=process.argv[4];let n=0;const ok=t=>{n++;console.log("ok",t)};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox"]}),LONG={timeout:240000,polling:100};
  async function bench(name,ctx,block){const c=await b.newContext(ctx),p=await c.newPage(),bad=[];p.on("pageerror",e=>bad.push(e.message));
    await p.addInitScript(()=>{Element.prototype.requestPointerLock=()=>Promise.resolve()});if(block)await p.route(block,r=>r.abort());
    await p.goto(base+"rampage.html?calm&q=high&racks=0");await p.waitForFunction(()=>document.body.dataset.ready==="1",null,LONG);
    const r=await p.evaluate(async()=>{const d=__demo;d.start("camp");const ov=await d.camp.openWorkbench(),h=ov.handle||ov.ui||ov,A=d.camp.techRace,wait=ms=>new Promise(q=>setTimeout(q,ms)),log=[];
      const buy=s=>{const q=A.procurePart({skuId:s,qty:1});log.push([s,q.ok,q.code]);return q.part?.uid};
      log.push(["server",A.createServer({serverId:"srv_01",chassisUid:buy("chassis_4u_gpu")}).ok]);
      for(const[s,slot]of[["gpu_tensor_a4","gpu-0"],["dimm_ecc_64","dimm-0"],["dimm_ecc_64","dimm-1"],["dimm_ecc_64","dimm-2"],["dimm_ecc_64","dimm-3"]])log.push([slot,A.installPart({assemblyId:"srv_01",slotId:slot,partId:buy(s)}).ok]);
      h.setStage?.("chassis_4u");h.renderSnapshot?.();let m;for(let i=0;i<150;i++){await wait(100);m=h.getMetrics();if(m.occupiedSlots>=5&&m.realGlbCount>=m.occupiedSlots&&!m.animating)break}
      return{log,m,keys:Object.keys(ov)}});
    if(shots){fs.mkdirSync(shots,{recursive:true});await p.waitForTimeout(600);await p.screenshot({path:path.join(shots,"bench-"+name+".png")})
      const top=p.getByRole("button",{name:"Top",exact:true});if(name==="desktop"&&await top.count()){await top.first().click();await p.waitForTimeout(900);for(let i=0;i<4;i++)await p.getByRole("button",{name:"+",exact:true}).first().click().catch(()=>{});await p.waitForTimeout(900);await p.screenshot({path:path.join(shots,"bench-desktop-top.png")})}}
    await c.close();return{...r,bad}}
  const last=u=>u.split("/").pop(),names=r=>r.m.loadedUrls.map(last);
  const d=await bench("desktop",{viewport:{width:1600,height:1000}});
  for(const l of d.log)assert.equal(l[1],true,l.join(" "));assert.deepEqual(d.bad,[]);assert.deepEqual(d.m.failedUrls,[]);
  assert(names(d).includes("kit2-gpu-fhfl.glb"));assert(names(d).includes("kit2-dimm-ddr5.glb"));assert(!names(d).includes("dimm.glb"),"the older memory model is not fetched");assert.equal(d.m.fallbackCount,0);assert(d.m.maxSnapErrorM<1e-5);
  ok(`desktop: one accelerator and four memory modules are installed by the Workbench's own rules and drawn from KIT-002 (${d.m.triangles} triangles, ${d.m.drawCalls} draw calls)`);
  const t=await bench("touch",{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  assert.deepEqual(t.bad,[]);assert(names(t).includes("kit2-dimm-ddr5-lod1.glb"));assert(!names(t).some(f=>["kit2-dimm-ddr5.glb","kit2-gpu-fhfl.glb","dimm.glb"].includes(f)));ok(`touch: the light memory model and the light card (${t.m.triangles} triangles)`);
  const f=await bench("fallback",{viewport:{width:1600,height:1000}},"**/kit2-dimm*");
  assert.deepEqual(f.bad,[]);assert(names(f).includes("dimm.glb"));assert(f.m.realGlbCount>=f.m.occupiedSlots);ok("with the KIT-002 memory files missing, the older model is drawn and nothing breaks");
  await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
