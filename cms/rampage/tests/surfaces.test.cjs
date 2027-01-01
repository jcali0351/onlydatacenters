// node surfaces.test.cjs http://localhost:PORT/ path/to/playwright-core : "Enhanced visuals" in the real game, with real frames.
// A new player gets the game as it was and fetches no layer. Ticked, the mode buttons wait at the main menu until the layers are
// loaded, on and drawn; nothing about them changes during a game, ticked or unticked; and the choice is kept for the next visit.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict");let n=0;const ok=t=>{n++;console.log("ok",t)};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const LONG={timeout:240000,polling:100};
  const open=async(ctx,query)=>{const p=await ctx.newPage(),bad=[],got=[];p.on("pageerror",e=>bad.push(e.message));p.on("request",r=>{if(/\/cast\/surf-/.test(r.url()))got.push(r.url())});
    await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}}); // no mouse to capture here; without this a lost capture pauses the game
    await p.goto(base+"rampage.html"+query);await p.waitForFunction(()=>document.body.dataset.ready==="1",null,LONG);return{p,bad,got}};
  const info=p=>p.evaluate(()=>__demo.surf.info()),held=p=>p.evaluate(()=>[...document.querySelectorAll("[data-mode]")].map(b=>b.disabled).join()),note=p=>p.evaluate(()=>document.getElementById("load").textContent);
  const kept=p=>p.evaluate(()=>localStorage.getItem("odc.demolition.enhanced")),layered=p=>p.evaluate(()=>__demo.renderer.info.programs.filter(q=>/SURFACES/.test(q.cacheKey)).length); // layered shaders built so far; three keeps every shader a material has used
  const switched=p=>p.evaluate(()=>{let s=__demo.cam,k=0;while(s.parent)s=s.parent;const seen=new Set();s.traverse(o=>{for(const m of[].concat(o.material||[]))if(!seen.has(m)){seen.add(m);if(m.defines&&"SURFACES"in m.defines)k++}});return k}); // materials drawn with the layers now
  const on=p=>p.waitForFunction(()=>{const i=__demo.surf.info();return i.on&&i.settled&&!i.loading&&[...document.querySelectorAll("[data-mode]")].every(b=>!b.disabled)},null,LONG);
  const frames=(p,k=8)=>p.evaluate(k=>new Promise(r=>{const f=()=>--k<0?r():requestAnimationFrame(f);f()}),k);
  const play=async p=>{await p.evaluate(()=>__demo.start("demo"));await frames(p);assert.equal(await p.evaluate(()=>__demo.state.run),true)};
  const pause=async p=>{await p.keyboard.press("p");await p.waitForSelector("#resume");assert.equal(await p.evaluate(()=>__demo.state.run),false)};
  const finish=async p=>{await p.evaluate(()=>{for(let i=0;i<2000&&__demo.state.run;i++)__demo.step(1,false)});assert.equal(await p.evaluate(()=>__demo.state.run),false);assert.equal(await p.isVisible("#menu"),true);assert.equal(await p.isVisible("#resume"),false)};

  // ---- a new player, on the tier the game picks for the device
  const c=await b.newContext({viewport:{width:1280,height:720}});let{p,bad,got}=await open(c,"");
  assert.equal(await held(p),"false,false,false,false","the mode buttons open as soon as the game is ready");assert.equal(await p.isChecked("#oEnh"),false);
  await p.waitForFunction(()=>__demo.scenery.done,null,LONG);await frames(p,30);let i=await info(p);
  assert(!i.enabled&&!i.wanted&&!i.loading&&!i.ready&&!i.on&&i.textureMB===0);assert.deepEqual(got,[],"no layer is fetched");assert.equal(await layered(p),0,"no shader is built with the layers");assert.equal(await switched(p),0);
  assert.equal(await note(p),"");assert.equal(await kept(p),null);assert.equal(await held(p),"false,false,false,false");assert.deepEqual(bad,[]);
  ok("a new player: Enhanced visuals is unticked, no layer is fetched on "+(await p.evaluate(()=>__demo.gfx.info().tier))+", no layered shader is built, and the game starts when it always did");
  await p.close();

  // ---- ticked at the main menu: the game waits there for them
  ({p,bad,got}=await open(c,"?calm&q=medium"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);assert.deepEqual(got,[]);
  await p.check("#oEnh");assert.equal(await held(p),"true,true,true,true","the mode buttons wait");assert(/^(Loading|Preparing) enhanced visuals/.test(await note(p)),await note(p));assert.equal(await kept(p),"1");
  await on(p);i=await info(p);assert(i.enabled&&i.wanted&&i.ready&&i.on&&i.size===512);assert.equal(got.length,33,"eleven layers, three files each");assert(await layered(p)>0);const mats=await switched(p);assert(mats>=4,"walls, ground and fittings are drawn with them");assert.equal(await note(p),"");
  ok("ticked at the main menu: the mode buttons wait while "+got.length+" files load and the layers come on, then open ("+i.downloadMB+" MB, "+i.textureMB+" MB on the card)");

  // ---- unticked during a game: nothing changes until the game is over
  await play(p);await pause(p);assert.equal(await held(p),"false,false,false,false");const built=await layered(p);
  await p.uncheck("#oEnh");i=await info(p);assert(!i.enabled&&i.on&&i.ready,"still drawn");assert.equal(await note(p),"Enhanced visuals switch off after this game.");assert.equal(await kept(p),"2");
  await p.click("#resume");await frames(p,20);i=await info(p);assert(i.on&&i.ready);assert.equal(await layered(p),built,"no layered shader was built");assert.equal(await switched(p),mats,"and no material was switched");
  await finish(p);await p.waitForFunction(()=>!__demo.surf.info().on,null,LONG);await frames(p);i=await info(p);assert(!i.on&&!i.ready&&i.textureMB===0);assert.equal(await switched(p),0);assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null,"the layers are off the card");assert.equal(await note(p),"");assert.equal(await held(p),"false,false,false,false");
  ok("unticked while paused: the layers stay through the rest of the game and go at the main menu");

  // ---- ticked during a game: they load, wait, and come on at the main menu with the buttons held
  await play(p);await pause(p);const before=got.length;await p.check("#oEnh");await p.waitForFunction(()=>__demo.surf.info().waiting,null,LONG);
  i=await info(p);assert(i.enabled&&i.loading&&i.waiting&&!i.on&&!i.ready);assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null,"nothing is put on the card");assert.equal(await switched(p),0);
  assert.equal(await note(p),"Enhanced visuals switch on after this game.");assert.equal(await held(p),"false,false,false,false","a paused game can still be carried on or started over");assert.equal(got.length-before,33);
  await p.click("#resume");await frames(p,20);i=await info(p);assert(!i.on&&i.waiting);assert.equal(await switched(p),0,"still the standard look in play");assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null);
  await finish(p);await p.waitForFunction(()=>__demo.surf.info().on,null,LONG);assert.equal(await held(p),"true,true,true,true","the buttons wait while the shaders are built");assert.equal(await note(p),"Preparing enhanced visuals…");
  await on(p);assert.equal(await note(p),"");assert.equal(await switched(p),mats);assert.deepEqual(bad,[]);
  ok("ticked while paused: the layers load but stay off the card and out of the shaders until the main menu, where the buttons wait for them");
  await p.close();

  // ---- the next visit remembers, and the buttons wait from the start
  ({p,bad,got}=await open(c,"?calm&q=medium"));assert.equal(await p.isChecked("#oEnh"),true);i=await info(p);assert(i.enabled&&i.wanted);
  if(!(i.on&&i.settled)){assert.equal(await held(p),"true,true,true,true");assert(/^(Loading|Preparing) enhanced visuals/.test(await note(p)),await note(p))}
  await on(p);assert.equal(got.length,33);await p.waitForFunction(()=>__demo.scenery.done&&document.getElementById("load").textContent==="",null,LONG);const ready=await layered(p);
  await play(p);await frames(p,40);i=await info(p);assert(i.on&&i.settled&&!i.loading);assert.equal(await layered(p),ready,"no layered shader is built once the game has started");assert.deepEqual(bad,[]);
  ok("a returning player who ticked it: the choice is kept, the buttons wait for the layers, and no layered shader is built after the game starts");
  await p.close();

  // ---- Low has no layers even when ticked; an address can turn them off for a visit; a phone is as it was
  ({p,bad,got}=await open(c,"?calm&q=low"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);i=await info(p);assert(i.enabled&&!i.wanted&&!i.on);assert.deepEqual(got,[]);assert.equal(await held(p),"false,false,false,false");
  assert.equal(await p.evaluate(()=>document.getElementById("oEnh").parentNode.textContent.trim()),"Enhanced visuals (needs Medium graphics or higher)");assert.deepEqual(bad,[]);await p.close();
  ({p,bad,got}=await open(c,"?calm&q=medium&enhanced=0"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);i=await info(p);assert(!i.enabled&&!i.on);assert.deepEqual(got,[]);assert.equal(await kept(p),"1","and the kept choice is not changed by it");await p.close();
  const t=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});({p,bad,got}=await open(t,"#touch"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);await frames(p,20);i=await info(p);
  assert(!i.enabled&&!i.on);assert.deepEqual(got,[]);assert.equal(await layered(p),0);assert.equal(await switched(p),0);assert.equal(await held(p),"false,false,false,false");assert.deepEqual(bad,[]);
  ok("Low fetches nothing even when ticked, ?enhanced=0 turns them off for a visit, and a phone fetches nothing and builds no layered shader");
  await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
