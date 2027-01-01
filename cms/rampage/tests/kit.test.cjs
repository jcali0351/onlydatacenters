// node kit.test.cjs http://localhost:PORT/ path/to/playwright-core [folder for a picture] : the rack kit in the real game.
// The five files come over HTTP through the game's own loader, are joined by cast/kit.js, stand in the game's own scene and are drawn by
// the game's renderer with its sky, sun, shadows and look. The game's own use of the kit (the rack room, see kit-rows.test.cjs) is switched
// off here with ?racks=0, so what is measured is the kit alone; this test takes its own models out again.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),shots=process.argv[4];let n=0;const ok=t=>{n++;console.log("ok",t)};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const LONG={timeout:240000,polling:100},p=await(await b.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1})).newPage(),bad=[],asked=[];
  p.on("pageerror",e=>bad.push(e.message));p.on("console",m=>{if(/shader error|WebGL: INVALID|kit/i.test(m.text())&&m.type()!=="log")bad.push(m.text())});p.on("request",r=>{if(/\/cast\/kit/.test(r.url()))asked.push(r.url().split("/").pop())});
  await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}}); // no mouse to capture here; without this a lost capture pauses the game
  await p.goto(base+"rampage.html?calm&q=high&racks=0");await p.waitForFunction(()=>document.body.dataset.ready==="1",null,LONG);await p.waitForFunction(()=>__demo.scenery.done,null,LONG);
  assert.deepEqual(asked,[],"with ?racks=0 the game asks for no kit file");assert.deepEqual(bad,[]);assert.equal(await p.evaluate(()=>__demo.racks.info().state),"off");
  ok("with ?racks=0 the game opens as it did before the rack room and fetches nothing of the kit");

  const r=await p.evaluate(async()=>{const T=await import("./vendor/three.module.min.js"),{factory}=await import("./cast/loader.js"),K=await import("./cast/kit.js"),{GLTFLoader}=factory(T),d=__demo,R=d.renderer;
    let scene=d.cam;while(scene.parent)scene=scene.parent;
    // hold the game's own loop and camera, as tools/td-capture.cjs does, so a frame is drawn only when asked, from where asked
    const raf0=window.requestAnimationFrame.bind(window),pose=d.hero.pose;let loop=null,hold=null;window.requestAnimationFrame=cb=>cb&&cb.name==="frame"?(loop=cb,0):raf0(cb);
    d.hero.pose=(dt,gun)=>{pose(dt,gun);if(hold){d.cam.position.set(hold[0],hold[1],hold[2]);d.cam.lookAt(hold[3],hold[4],hold[5]);d.cam.updateMatrixWorld()}};
    const raf=()=>new Promise(q=>raf0(q));await raf();await raf();
    d.start("camp");d.hero.on=true;Object.assign(d.man,{x:-7.3,z:-51.5,yaw:Math.PI,pitch:0});for(let i=0;i<24;i++)d.step(1/60,false);
    const y=d.man.y||0;hold=[-10.5,y+1.55,-47.4,-8.7,y+1.1,-52]; // in the campus yard, the data halls behind and the hero beside for scale
    const draw=async k=>{for(let i=0;i<k;i++){d.step(0,true);await raf()}R.info.autoReset=false;R.info.reset();d.step(0,true);const o={calls:R.info.render.calls,triangles:R.info.render.triangles,programs:R.info.programs.length};R.info.autoReset=true;return o};
    const errors=[];R.debug.onShaderError=(gl,prog)=>errors.push(gl.getProgramInfoLog(prog)||"shader error");
    const before=await draw(12),children=scene.children.length,t0=performance.now(),lib={};
    for(const[k,q]of Object.entries(K.KIT.parts))lib[k]=await new GLTFLoader().loadAsync("cast/"+q.file);const loadMs=performance.now()-t0;
    const make=k=>K.partOf(lib[k].scene.clone(true)),group=new T.Group();group.name="kit-test";group.position.set(-9,y,-52);let cards=0,refused="";
    for(const[std,x]of[["eia",-.45],["orv3",.45]]){const rack=make("rack-"+std);rack.position.x=x;group.add(rack);
      for(const u of[5,9,13]){const c=make("chassis-4u-"+std);K.mount(T,rack,c,u);for(let k=1;k<=8;k++){K.seat(T,c,make("gpu-fhfl"),k);cards++}}}
    try{K.mount(T,group.children[0],make("chassis-4u-orv3"),20)}catch(e){refused=e.message}
    let meshes=0,tris=0;const mats=new Set();group.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;meshes++;tris+=o.geometry.index.count/3;mats.add(o.material)}});
    scene.add(group);const t1=performance.now();d.step(0,true);const firstMs=performance.now()-t1,after=await draw(12);
    const built=[...mats].filter(m=>R.properties.get(m).currentProgram).length;d.step(0,true);const png=R.domElement.toDataURL("image/png");
    // take it out again: the scene is as it was and the game goes on
    scene.remove(group);const gone=await draw(4);hold=null;d.hero.pose=pose;window.requestAnimationFrame=raf0;if(loop)raf0(loop);await raf();await raf();
    return{before,after,gone,children,left:scene.children.length,loadMs,firstMs,meshes,tris,cards,materials:mats.size,built,refused,errors,png,run:d.state.run,tier:d.gfx.tier,layers:d.surf.info().enabled,
      card:(g=>{const e=g&&g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"unknown"})(R.getContext())}});

  assert.deepEqual(asked.slice().sort(),["kit-chassis-4u-eia.glb","kit-chassis-4u-orv3.glb","kit-gpu-fhfl.glb","kit-rack-eia.glb","kit-rack-orv3.glb","kit.js"],"the helper and each model are fetched once");
  assert.equal(r.cards,48);assert.match(r.refused,/ORv3 gear does not mount in an EIA-310 rack/);
  ok(`the game's loader fetches the five files over HTTP in ${Math.round(r.loadMs)} ms; two racks, six chassis and 48 cards join by their anchors, and the wrong chassis is refused`);

  assert.deepEqual(r.errors,[],"no shader failed");assert.deepEqual(bad,[]);assert.equal(r.built,r.materials,"every kit material was drawn by the game's renderer");
  assert(r.after.triangles-r.before.triangles>=r.tris,"the kit's triangles are in the frame");assert(r.after.calls>r.before.calls);assert(r.after.programs-r.before.programs<=8,"few new shaders: "+(r.after.programs-r.before.programs));
  assert.equal(r.tier,"high");assert.equal(r.layers,false,"day, dry and no material layers: the game as a new player gets it");
  ok(`the game draws it on ${r.tier}: ${r.meshes} meshes, ${r.tris} triangles (${r.after.triangles-r.before.triangles} with the shadow pass), ${r.after.calls-r.before.calls} more draw calls, ${r.after.programs-r.before.programs} new shaders, first frame ${Math.round(r.firstMs)} ms, no shader error`);

  assert.equal(r.left,r.children);assert.equal(r.gone.calls,r.before.calls);assert(Math.abs(r.gone.triangles-r.before.triangles)<r.tris/4);assert.equal(r.run,true);
  await p.evaluate(()=>new Promise(q=>{let k=20;const f=()=>--k<0?q():requestAnimationFrame(f);f()}));assert.deepEqual(bad,[]);
  ok("taken out again, the scene draws what it drew before and the game goes on");
  if(shots){fs.mkdirSync(shots,{recursive:true});fs.writeFileSync(path.join(shots,"14-in-game.png"),Buffer.from(r.png.split(",")[1],"base64"));console.log("picture:",path.join(shots,"14-in-game.png"))}
  console.log("drawn on:",r.card);await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
