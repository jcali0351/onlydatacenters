// node surfaces.test.cjs http://localhost:PORT/ path/to/playwright-core : "Enhanced visuals" in the real game, with real frames.
// A new player gets the game as it was and fetches no layer. Ticked, the mode buttons wait at the main menu until the layers are
// loaded, on and drawn; nothing about them changes during a game, ticked or unticked; and the choice is kept for the next visit.
// GAME-MATERIALS-002: no layer is asked for before the menu is up, and while the buttons wait "Play now with standard visuals" opens
// them at once, keeps the tick, and leaves every bit of layer work for the main menu after that game.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict");let n=0;const ok=t=>{n++;console.log("ok",t)};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const LONG={timeout:240000,polling:100};
  // hold: one layer file that does not arrive until release() is called, as on a slow line
  const open=async(ctx,query,hold)=>{const p=await ctx.newPage(),bad=[],got=[],stuck=[];let freed=false;p.on("pageerror",e=>bad.push(e.message));p.on("request",r=>{if(/\/cast\/surf-/.test(r.url()))got.push(r.url())});
    await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}; // no mouse to capture here; without this a lost capture pauses the game
      // what the layers cost the page: whether the menu was up when each file was asked for, pictures read back, and array textures sent to the card
      const f=window.fetch;window.__asked=[];window.fetch=function(u,...a){if(/\/surf-/.test(String(u)))window.__asked.push(document.body.dataset.ready||"");return f.call(this,u,...a)};
      window.__work={read:0,sent:0};const g=CanvasRenderingContext2D.prototype.getImageData;CanvasRenderingContext2D.prototype.getImageData=function(...a){if(this.getContextAttributes().willReadFrequently)window.__work.read++;return g.apply(this,a)}; // only the layers' own canvas is made for reading back
      for(const k of["texImage3D","texSubImage3D","texStorage3D"]){const o=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){window.__work.sent++;return o.apply(this,a)}}});
    if(hold)await p.route(u=>u.pathname.endsWith(hold),r=>freed?r.continue():stuck.push(r));
    await p.goto(base+"rampage.html"+query);await p.waitForFunction(()=>document.body.dataset.ready==="1",null,LONG);return{p,bad,got,release:()=>{freed=true;return Promise.all(stuck.splice(0).map(r=>r.continue()))}}};
  // the menu in the very frame the layers are first seen on: taken in the page, so a quick graphics card cannot slip past it
  const atOn=p=>p.evaluate(()=>new Promise(res=>{const t=performance.now(),f=()=>{const i=__demo.surf.info();if(!i.on&&performance.now()-t<120000)return requestAnimationFrame(f);res({held:[...document.querySelectorAll("[data-mode]")].map(b=>b.disabled).join(),offer:!document.getElementById("mStandard").hidden,...(i.on?{}:{never:i,note:document.getElementById("load").textContent})})};f()}));
  const work=p=>p.evaluate(()=>({...__work})),early=p=>p.evaluate(()=>__asked.filter(r=>r!=="1").length),offer=p=>p.isVisible("#mStandard"),STANDARD="Standard visuals for this game. Enhanced visuals stay ticked and switch on at this menu afterwards.";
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
  assert.equal(await note(p),"");assert.equal(await kept(p),null);assert.equal(await held(p),"false,false,false,false");assert.equal(await offer(p),false,"and nothing offers to skip a wait that is not there");assert.deepEqual(bad,[]);
  ok("a new player: Enhanced visuals is unticked, no layer is fetched on "+(await p.evaluate(()=>__demo.gfx.info().tier))+", no layered shader is built, and the game starts when it always did");
  await p.close();

  // ---- ticked at the main menu: the game waits there for them
  ({p,bad,got}=await open(c,"?calm&q=medium"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);assert.deepEqual(got,[]);
  await p.check("#oEnh");assert.equal(await held(p),"true,true,true,true","the mode buttons wait");assert(/^(Loading|Preparing) enhanced visuals/.test(await note(p)),await note(p));assert.equal(await kept(p),"1");
  await on(p);i=await info(p);assert(i.enabled&&i.wanted&&i.ready&&i.on&&i.size===512);assert.equal(got.length,33,"eleven layers, three files each");assert.equal(await offer(p),false,"the offer to play now goes with the wait");assert(await layered(p)>0);const mats=await switched(p);assert(mats>=4,"walls, ground and fittings are drawn with them");assert.equal(await note(p),"");
  ok("ticked at the main menu: the mode buttons wait while "+got.length+" files load and the layers come on, then open ("+i.downloadMB+" MB, "+i.textureMB+" MB on the card)");

  // ---- unticked during a game: nothing changes until the game is over
  await play(p);await pause(p);assert.equal(await held(p),"false,false,false,false");const built=await layered(p);
  await p.uncheck("#oEnh");i=await info(p);assert(!i.enabled&&i.on&&i.ready,"still drawn");assert.equal(await note(p),"Enhanced visuals switch off after this game.");assert.equal(await kept(p),"2");assert.equal(await offer(p),false);
  await p.click("#resume");await frames(p,20);i=await info(p);assert(i.on&&i.ready);assert.equal(await layered(p),built,"no layered shader was built");assert.equal(await switched(p),mats,"and no material was switched");
  await finish(p);await p.waitForFunction(()=>!__demo.surf.info().on,null,LONG);await frames(p);i=await info(p);assert(!i.on&&!i.ready&&i.textureMB===0);assert.equal(await switched(p),0);assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null,"the layers are off the card");assert.equal(await note(p),"");assert.equal(await held(p),"false,false,false,false");
  ok("unticked while paused: the layers stay through the rest of the game and go at the main menu");

  // ---- ticked during a game: they load, wait, and come on at the main menu with the buttons held
  await play(p);await pause(p);const before=got.length;await p.check("#oEnh");await p.waitForFunction(()=>__demo.surf.info().waiting,null,LONG);
  i=await info(p);assert(i.enabled&&i.loading&&i.waiting&&!i.on&&!i.ready);assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null,"nothing is put on the card");assert.equal(await switched(p),0);
  assert.equal(await note(p),"Enhanced visuals switch on after this game.");assert.equal(await held(p),"false,false,false,false","a paused game can still be carried on or started over");assert.equal(got.length-before,33);assert.equal(await offer(p),false,"a paused game has nothing to skip");
  const paused=await work(p);await p.click("#resume");await frames(p,20);i=await info(p);assert(!i.on&&i.waiting);assert.equal(await switched(p),0,"still the standard look in play");assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null);
  assert.deepEqual(await work(p),paused,"no layer picture is read back and nothing is sent to the card while the game runs");
  await finish(p);await p.waitForFunction(()=>__demo.surf.info().on,null,LONG);assert.equal(await held(p),"true,true,true,true","the buttons wait while the shaders are built");assert.equal(await note(p),"Preparing enhanced visuals…");
  await on(p);assert.equal(await note(p),"");assert.equal(await switched(p),mats);assert.deepEqual(bad,[]);
  ok("ticked while paused: the layers load but stay off the card and out of the shaders until the main menu, where the buttons wait for them");
  await p.close();

  // ---- the next visit remembers, and the buttons wait from the start
  ({p,bad,got}=await open(c,"?calm&q=medium"));assert.equal(await p.isChecked("#oEnh"),true);i=await info(p);assert(i.enabled&&i.wanted);
  if(!(i.on&&i.settled)){assert.equal(await held(p),"true,true,true,true");assert(/^(Loading|Preparing) enhanced visuals/.test(await note(p)),await note(p))}
  await on(p);assert.equal(got.length,33);assert.equal(await early(p),0,"no layer is asked for before the menu is up");await p.waitForFunction(()=>__demo.scenery.done&&document.getElementById("load").textContent==="",null,LONG);const ready=await layered(p);
  await play(p);await frames(p,40);i=await info(p);assert(i.on&&i.settled&&!i.loading);assert.equal(await layered(p),ready,"no layered shader is built once the game has started");assert.deepEqual(bad,[]);
  ok("a returning player who ticked it: the choice is kept, the buttons wait for the layers, and no layered shader is built after the game starts");
  await p.close();

  // ---- a slow line, the choice remembered: Play now opens the buttons at once, and the layers wait for the menu after that game
  let release;({p,bad,got,release}=await open(c,"?calm&q=medium","surf-siding-h.jpg"));assert.equal(await p.isChecked("#oEnh"),true);
  await p.waitForFunction(()=>__demo.surf.info().progress>.9,null,LONG);i=await info(p);assert(i.loading&&!i.waiting&&!i.on&&!i.later);assert.equal(await early(p),0);
  assert.equal(await held(p),"true,true,true,true");await p.waitForFunction(()=>/^Loading enhanced visuals… 9\d%$/.test(document.getElementById("load").textContent),null,LONG); // the line is brought up to date five times a second
  assert.equal(await offer(p),true,"the offer is there while the buttons wait");
  assert.equal(await p.textContent("#mStandard"),"Play now with standard visuals");
  // The Colossus is a mode too: a press on it does nothing while the buttons wait, whatever state its own loading has left it in
  const lab=await p.evaluate(()=>{const b=document.getElementById("labStart");if(!b)return null;const was=b.disabled;b.disabled=false;b.click();b.disabled=was;return{run:__demo.state.run,dim:b.style.opacity}});if(lab)assert.deepEqual(lab,{run:false,dim:"0.5"});
  await p.click("#mStandard");assert.equal(await held(p),"false,false,false,false","every mode opens at once");assert.equal(await offer(p),false);assert.equal(await p.isChecked("#oEnh"),true,"the tick stays");assert.equal(await kept(p),"1","and so does the kept choice");
  i=await info(p);assert(i.later&&i.enabled&&i.wanted&&i.loading&&!i.on);assert.equal(await note(p),STANDARD);if(lab)assert.equal(await p.evaluate(()=>document.getElementById("labStart").style.opacity),"");
  // the last file arrives while the player is still at the menu: nothing is read back, sent to the card or switched
  const idle=await work(p);await release();await p.waitForFunction(()=>__demo.surf.info().waiting,null,LONG);await frames(p,30);i=await info(p);assert(i.later&&i.waiting&&i.progress===1&&!i.on&&!i.ready);assert.equal(got.length,33);
  assert.equal((await work(p)).sent,idle.sent,"nothing is sent to the card at this menu");assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null);assert.equal(await switched(p),0);assert.equal(await layered(p),0);assert.equal(await held(p),"false,false,false,false");
  // a real press on a mode starts the game, and the game is left alone
  const atClick=await work(p);await p.click('[data-mode="demo"]');await frames(p,40);assert.equal(await p.evaluate(()=>__demo.state.run),true);i=await info(p);assert(i.later&&i.waiting&&!i.on);
  assert.deepEqual(await work(p),atClick,"in play: no layer picture is read back and nothing is sent to the card");assert.equal(await switched(p),0);assert.equal(await layered(p),0,"and no layered shader is built");
  await pause(p);assert.equal(await offer(p),false);assert.equal(await note(p),STANDARD);assert.equal(await held(p),"false,false,false,false");await p.click("#resume");await frames(p,10);assert.deepEqual(await work(p),atClick);
  // the main menu after that game: the buttons wait there, the layers come on, and nothing is fetched twice
  await finish(p);assert.deepEqual(await atOn(p),{held:"true,true,true,true",offer:true},"the buttons wait while the layers come on, with the same choice");
  await on(p);i=await info(p);assert(i.on&&i.ready&&!i.later&&i.size===512);assert.equal(await note(p),"");assert.equal(await offer(p),false);assert.equal(got.length,33,"no file is fetched twice");assert.equal((await work(p)).read,33,"and each picture is read back once");
  assert(await switched(p)>=4);assert.deepEqual(bad,[]);
  ok("a remembered choice on a slow line: Play now opens every mode at once and keeps the tick; the last file arrives and nothing is read back, sent to the card or built, at that menu or in the game; at the main menu afterwards the buttons wait and the layers come on");

  // ---- Play now pressed once the layers are already showing and their shaders are being built: the standard look is back at once
  await p.uncheck("#oEnh");await p.waitForFunction(()=>!__demo.surf.info().on,null,LONG);await p.check("#oEnh"); // ticked again at the menu: fetched from the cache, packed and switched on
  const caught=await p.evaluate(()=>new Promise(res=>{const b=document.getElementById("mStandard"),t=performance.now(),f=()=>{const i=__demo.surf.info();if(!i.on&&performance.now()-t<120000)return requestAnimationFrame(f);const offered=i.on&&!b.hidden;if(offered)b.click();res({offered,on:i.on})};f()}));
  assert.deepEqual(caught,{offered:true,on:true},"the buttons are still waiting when the layers come on");
  i=await info(p);assert(i.later&&i.enabled&&i.wanted&&i.loading&&i.waiting&&!i.on&&!i.ready&&i.textureMB===0,"off the town and off the card, and kept");assert.equal(await p.evaluate(()=>__demo.surf.uniforms.uSC.value),null);
  await frames(p,4);assert.equal(await switched(p),0,"the town is drawn with the standard look again");assert.equal(await held(p),"false,false,false,false");assert.equal(await offer(p),false);assert.equal(await p.isChecked("#oEnh"),true);assert.equal(await kept(p),"1");assert.equal(await note(p),STANDARD);
  const asked=got.length,back=await work(p);await p.click('[data-mode="demo"]');await frames(p,40);assert.equal(await p.evaluate(()=>__demo.state.run),true);assert.deepEqual(await work(p),back,"in play: nothing is read back or sent to the card");assert.equal(await switched(p),0);
  await finish(p);await on(p);i=await info(p);assert(i.on&&!i.later);assert.equal(got.length,asked,"the kept set comes on again with nothing fetched");assert.equal((await work(p)).read,back.read,"and nothing read back again");assert(await switched(p)>=4);assert.deepEqual(bad,[]);
  ok("Play now with the layers already showing: the town goes back to the standard look at once, the set is kept, and it comes on again at the main menu after the game with nothing fetched or decoded twice");
  await p.close();

  // ---- Low has no layers even when ticked; an address can turn them off for a visit; a phone is as it was
  ({p,bad,got}=await open(c,"?calm&q=low"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);i=await info(p);assert(i.enabled&&!i.wanted&&!i.on);assert.deepEqual(got,[]);assert.equal(await held(p),"false,false,false,false");
  assert.equal(await p.evaluate(()=>document.getElementById("oEnh").parentNode.textContent.trim()),"Enhanced visuals (needs Medium graphics or higher)");assert.equal(await offer(p),false);assert.deepEqual(bad,[]);await p.close();
  ({p,bad,got}=await open(c,"?calm&q=medium&enhanced=0"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);i=await info(p);assert(!i.enabled&&!i.on);assert.deepEqual(got,[]);assert.equal(await kept(p),"1","and the kept choice is not changed by it");await p.close();
  const t=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});({p,bad,got}=await open(t,"#touch"));await p.waitForFunction(()=>__demo.scenery.done,null,LONG);await frames(p,20);i=await info(p);
  assert(!i.enabled&&!i.on);assert.deepEqual(got,[]);assert.equal(await layered(p),0);assert.equal(await switched(p),0);assert.equal(await held(p),"false,false,false,false");assert.equal(await offer(p),false);assert.deepEqual(bad,[]);
  ok("Low fetches nothing even when ticked, ?enhanced=0 turns them off for a visit, and a phone fetches nothing and builds no layered shader");
  await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
