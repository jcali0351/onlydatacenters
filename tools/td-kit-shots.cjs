// Pictures of the rack, chassis and GPU kit for review: every view of review/game-asset-fidelity-001/viewer.html, as PNG.
//   node tools/td-kit-shots.cjs [OUT] [ONLY,ONLY]
//   OUT   where the pictures go; review/game-asset-fidelity-001/shots unless given.
//   ONLY  a list of view names or their numbers ("03,09") to draw only those.
// Env: PLAYWRIGHT=path to playwright or playwright-core, CHROME=path to a browser, SOFTWARE_GL=1 for machines with no graphics card,
//      HEADED=1 shows the window, W,H size of the picture (1600 x 1000).
// The page loads the kit through the game's own loader and kit helpers, so a picture here is also proof that the files load and join.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require(process.env.PLAYWRIGHT||"playwright");
const REPO=path.resolve(__dirname,".."),OUT=path.resolve(process.argv[2]||path.join(REPO,"review/game-asset-fidelity-001/shots")),ONLY=process.argv[3]?process.argv[3].split(","):null;
const W=+process.env.W||1600,H=+process.env.H||1000;
const TYPES={js:"application/javascript",html:"text/html; charset=utf-8",hdr:"application/octet-stream",glb:"model/gltf-binary",json:"application/json"};
const server=()=>new Promise(res=>{const s=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split("?")[0]);if(p.includes("..")){r.writeHead(400);r.end();return}if(p==="/favicon.ico"){r.writeHead(204);r.end();return}
  fs.readFile(path.join(REPO,p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});s.listen(0,"127.0.0.1",()=>res(s))});
(async()=>{const s=await server(),base=`http://127.0.0.1:${s.address().port}/review/game-asset-fidelity-001/viewer.html`;fs.mkdirSync(OUT,{recursive:true});
  const args=[...(process.env.SOFTWARE_GL?["--use-angle=swiftshader","--enable-unsafe-swiftshader"]:["--use-angle=d3d11","--enable-gpu","--force_high_performance_gpu"]),"--ignore-gpu-blocklist","--enable-webgl"];
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:!process.env.HEADED,args});
  const page=await(await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage(),bad=[];page.on("pageerror",e=>bad.push(e.message));page.on("console",m=>{if(m.type()==="error")bad.push(m.text())});
  await page.goto(base+"?still");const all=await page.evaluate(()=>window.__shots),rows=[];let fail=0;bad.length=0;
  for(const name of all){if(ONLY&&!ONLY.some(o=>name===o||name.startsWith(o+"-")))continue;
    await page.goto(base+"?still&shot="+name);await page.waitForFunction(()=>window.__kit&&window.__kit.ready,null,{timeout:120000});
    const k=await page.evaluate(()=>window.__kit);if(k.failed||k.errors.length||bad.length){fail++;console.error("FAILED",name,k.failed||k.errors.join("; ")||bad.join("; "));bad.length=0;continue}
    await page.screenshot({path:path.join(OUT,name+".png")});rows.push({shot:name,triangles:k.triangles,meshes:k.meshes,materials:k.materials,calls:k.calls,programs:k.programs});
    console.log(name,k.triangles+" triangles",k.meshes+" meshes",k.materials+" materials",k.calls+" draw calls (with the shadow pass)",k.programs+" shaders")}
  const gpu=await page.evaluate(()=>{const g=document.createElement("canvas").getContext("webgl2"),e=g&&g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"unknown"});
  if(!ONLY)fs.writeFileSync(path.join(OUT,"shots.json"),JSON.stringify({size:[W,H],renderer:gpu,shots:rows},null,1)+"\n");
  console.log("drawn on:",gpu);await browser.close();s.close();process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
