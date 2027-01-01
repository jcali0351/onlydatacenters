// node kit2.test.cjs http://localhost:PORT/ path/to/playwright-core [folder for a picture] : the KIT-002 server parts in the real game.
// Every file in cast/kit2.json comes over HTTP through the game's own loader, stands in the game's own scene and is drawn by the game's
// renderer with its sky, sun, shadows and look. The detailed card is seated in a live KIT-001 chassis by cast/kit.js. The game itself
// does not use these parts yet: the test puts them in and takes them out again, and checks that the game then draws what it drew before.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),shots=process.argv[4];let n=0;const ok=t=>{n++;console.log("ok",t)};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const LONG={timeout:240000,polling:100},p=await(await b.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1})).newPage(),bad=[],asked=[];
  p.on("pageerror",e=>bad.push(e.message));p.on("console",m=>{if(/shader error|WebGL: INVALID|kit/i.test(m.text())&&m.type()!=="log")bad.push(m.text())});p.on("request",r=>{if(/\/cast\/kit2/.test(r.url()))asked.push(r.url().split("/").pop())});
  await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}}); // no mouse to capture here; without this a lost capture pauses the game
  await p.goto(base+"rampage.html?calm&q=high&racks=0");await p.waitForFunction(()=>document.body.dataset.ready==="1",null,LONG);await p.waitForFunction(()=>__demo.scenery.done,null,LONG);
  assert.deepEqual(asked,[],"the game asks for no KIT-002 file by itself");assert.deepEqual(bad,[]);
  ok("the game opens as before and fetches nothing of KIT-002 on its own");

  const r=await p.evaluate(async()=>{const T=await import("./vendor/three.module.min.js"),{factory}=await import("./cast/loader.js"),K=await import("./cast/kit.js"),{GLTFLoader}=factory(T),d=__demo,R=d.renderer;
    let scene=d.cam;while(scene.parent)scene=scene.parent;
    const raf0=window.requestAnimationFrame.bind(window),pose=d.hero.pose;let loop=null,hold=null;window.requestAnimationFrame=cb=>cb&&cb.name==="frame"?(loop=cb,0):raf0(cb);
    d.hero.pose=(dt,gun)=>{pose(dt,gun);if(hold){d.cam.position.set(hold[0],hold[1],hold[2]);d.cam.lookAt(hold[3],hold[4],hold[5]);d.cam.updateMatrixWorld()}};
    const raf=()=>new Promise(q=>raf0(q));await raf();await raf();
    d.start("camp");d.hero.on=true;Object.assign(d.man,{x:-7.3,z:-51.5,yaw:Math.PI,pitch:0});for(let i=0;i<24;i++)d.step(1/60,false);
    const y=d.man.y||0;hold=[-8.75,y+1.62,-50.95,-8.72,y+0.96,-52.05];
    const draw=async k=>{for(let i=0;i<k;i++){d.step(0,true);await raf()}R.info.autoReset=false;R.info.reset();d.step(0,true);const o={calls:R.info.render.calls,triangles:R.info.render.triangles,programs:R.info.programs.length};R.info.autoReset=true;return o};
    const errors=[];R.debug.onShaderError=(gl,prog)=>errors.push(gl.getProgramInfoLog(prog)||"shader error");
    const before=await draw(12),children=scene.children.length,list=await(await fetch("cast/kit2.json")).json(),t0=performance.now(),lib={};
    for(const[k,q]of Object.entries(list.parts)){lib[k]=[];for(const f of q.files)lib[k].push(await new GLTFLoader().loadAsync("cast/"+f))}
    const chassis=await new GLTFLoader().loadAsync("cast/"+K.KIT.parts["chassis-4u-eia"].file),loadMs=performance.now()-t0;
    const make=(k,l=0)=>K.partOf(lib[k][l].scene.clone(true)),group=new T.Group();group.name="kit2-test";group.position.set(-9,y+.9,-52);
    // a bench, the live chassis on it with eight of the new cards, and every part at its three levels in a row beside it
    const bench=new T.Mesh(new T.BoxGeometry(2.6,.04,.9),new T.MeshStandardMaterial({color:0x2c3036,roughness:.85}));bench.position.set(.5,-.02,-.12);group.add(bench);
    const c=K.partOf(chassis.scene);c.position.set(-.45,0,-.62);c.rotation.y=Math.PI;group.add(c);   // its rear panel to the camera, where the cards' brackets show
    let cards=0;for(let i=1;i<=8;i++){K.seat(T,c,make("gpu-fhfl"),i);cards++}
    let x=-.1;const pictures=[],levels={};
    for(const[k,q]of Object.entries(list.parts)){levels[k]=[];for(let l=0;l<3;l++){const g=make(k,l),w=q.size[0]/1000,lift=-q.low[2]/1000;g.position.set(x-q.low[0]/1000,lift,.28+q.low[1]/1000*0);x+=w+(l===2?.06:.025);group.add(g);
        let t=0;g.traverse(o=>{if(o.isMesh){t+=o.geometry.index.count/3;if(o.material.map){const im=o.material.map.image;pictures.push([k,l,im&&im.width,im&&im.height,o.material.map.colorSpace])}}});levels[k].push(t)}}
    let meshes=0,tris=0;const mats=new Set();group.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;meshes++;tris+=o.geometry.index.count/3;mats.add(o.material)}});
    scene.add(group);const t1=performance.now();d.step(0,true);const firstMs=performance.now()-t1,after=await draw(12);
    const culled=[...mats].filter(m=>!R.properties.get(m).currentProgram).map(m=>m.name);   // out of the camera's view
    group.traverse(o=>{o.frustumCulled=false});d.step(0,true);                                 // now draw every piece, in view or not
    const unbuilt=[...mats].filter(m=>!R.properties.get(m).currentProgram).map(m=>m.name);d.step(0,true);const png=R.domElement.toDataURL("image/png");
    scene.remove(group);const gone=await draw(4);hold=null;d.hero.pose=pose;window.requestAnimationFrame=raf0;if(loop)raf0(loop);await raf();await raf();
    return{before,after,gone,children,left:scene.children.includes(group),loadMs,firstMs,meshes,tris,cards,materials:mats.size,culled,unbuilt,errors,png,pictures,levels,list,run:d.state.run,tier:d.gfx.tier,
      card:(g=>{const e=g&&g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"unknown"})(R.getContext())}});

  const files=Object.values(r.list.parts).flatMap(q=>q.files).sort();
  assert.deepEqual(asked.slice().sort(),["kit2.json",...files].sort(),"the list and each model are fetched once");assert.equal(r.cards,8);
  for(const[k,q]of Object.entries(r.list.parts))assert.deepEqual(r.levels[k],q.triangles,k+" has the triangles the list says, at each level");
  ok(`the game's loader fetches ${files.length} files of ${Object.keys(r.list.parts).length} parts over HTTP in ${Math.round(r.loadMs)} ms, and kit.js seats eight detailed cards in the live chassis`);

  for(const[k,l,w,h,space]of r.pictures){assert(w>=64&&h>=64,`${k} level ${l}: its label picture was decoded (${w} x ${h})`);assert.equal(space,"srgb")}
  assert.deepEqual(r.errors,[],"no shader failed");assert.deepEqual(bad,[]);assert.deepEqual(r.unbuilt,[],"every material was drawn by the game's renderer");if(r.culled.length)console.log("   out of view in the picture, drawn after it:",r.culled.join(", "));
  assert(r.after.triangles-r.before.triangles>=r.tris,"the parts' triangles are in the frame");assert(r.after.calls>r.before.calls);
  ok(`the game draws them on ${r.tier}: ${r.meshes} meshes, ${r.tris} triangles, ${r.materials} materials, ${r.pictures.length} label pictures decoded, ${r.after.calls-r.before.calls} more draw calls, ${r.after.programs-r.before.programs} new shaders, first frame ${Math.round(r.firstMs)} ms, no shader error`);

  assert.equal(r.left,false,"the parts are out of the scene");assert.equal(r.gone.calls,r.before.calls);assert(Math.abs(r.gone.triangles-r.before.triangles)<r.tris/4);assert.equal(r.run,true);
  await p.evaluate(()=>new Promise(q=>{let k=20;const f=()=>--k<0?q():requestAnimationFrame(f);f()}));assert.deepEqual(bad,[]);
  ok("taken out again, the scene draws what it drew before and the game goes on");
  if(shots){fs.mkdirSync(shots,{recursive:true});fs.writeFileSync(path.join(shots,"in-game.png"),Buffer.from(r.png.split(",")[1],"base64"));console.log("picture:",path.join(shots,"in-game.png"))}
  console.log("drawn on:",r.card);await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
