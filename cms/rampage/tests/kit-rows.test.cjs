// node kit-rows.test.cjs http://localhost:PORT/ path/to/playwright-core [folder for pictures] : the rack room in the real game.
// Every room of rack blocks stands in measured kit racks (GAME-RACK-VISUAL-COVERAGE-001): Data hall A's 22 blocks, each a bay of four, as
// before, and Data hall B, Overlord Systems HQ and the rival halls too; Data hall A is the room walked here. This test opens the game as a player
// does, with real clicks, and checks what is asked for and when, that everything happens at the main menu and nothing in a game,
// what is drawn from where, that the blocks are still what is hit and broken, and that Low graphics and touch get nothing of it.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),shots=process.argv[4];let n=0;const ok=t=>{n++;console.log("ok",t)};
const KIT=["kit-chassis-4u-orv3.glb","kit-gpu-fhfl.glb","kit-rack-orv3.glb","kit-rows.js","kit.js"],LONG={timeout:240000,polling:100};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const open=async(query,phone)=>{const c=await b.newContext(phone?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1600,height:900},deviceScaleFactor:1}),p=await c.newPage(),bad=[],asked=[];
    p.on("pageerror",e=>bad.push(e.message));p.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text())||/shader error|WebGL: INVALID/i.test(m.text()))bad.push(m.text().slice(0,200))});
    p.on("request",r=>{const f=r.url().split("/").pop().split("?")[0];if(/^kit/.test(f))asked.push(f)});
    await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}; // no mouse to capture here; without this a lost capture pauses the game
      // what the game's scenery had done, and whether a game was running, each time a kit model was asked for
      const f=window.fetch;window.__kit=[];window.fetch=function(u,...a){if(/cast\/kit-/.test(String(u)))window.__kit.push({file:String(u).split("/").pop(),dressed:!!window.__demo?.scenery?.done,run:!!window.__demo?.state.run});return f.call(this,u,...a)}});
    await p.goto(base+"rampage.html"+query+(phone?"#touch":""));await p.waitForFunction(()=>document.body.dataset.ready==="1",null,LONG);return{p,bad,asked,close:()=>c.close()}};
  const state=p=>p.evaluate(()=>__demo.racks.info().state),on=p=>p.waitForFunction(()=>__demo.racks.info().state==="on",null,LONG);
  // the room's own shaders: every program its materials have ever needed, and the one in use
  const programs=p=>p.evaluate(()=>{const d=__demo,R=d.renderer,g=d.racks.rows.group,seen=new Map();g.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material)){const P=R.properties.get(m);seen.set(m.name,{now:P.currentProgram?.id??null,all:[...(P.programs?.values()||[])].map(q=>q.id).sort((a,b)=>a-b),ready:[...(P.programs?.values()||[])].every(q=>q.isReady())})}});return Object.fromEntries(seen)});
  const all=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.all]));
  const stand=async(p,x,z,yaw,pitch=0)=>{await p.evaluate(([x,z,yaw,pitch])=>{const m=__demo.man;Object.assign(m,{x,z,y:.1,vy:0,yaw,pitch,hp:100})},[x,z,yaw,pitch]);await p.waitForTimeout(900);return p.evaluate(()=>__demo.racks.info().rows)};
  // walking with the real keys: into the front row from the door until something stops the player, then down the aisle between the rows
  const walks=async p=>{await p.evaluate(()=>{if(__demo.state.driving)__demo.getOut(true)});assert.equal(await p.evaluate(()=>__demo.state.driving),false,"on foot");const go=async(x,z,yaw,ms)=>{await p.evaluate(([x,z,yaw])=>{const m=__demo.man;Object.assign(m,{x,z,y:.1,vy:0,yaw,pitch:0,hp:100})},[x,z,yaw]);await p.waitForTimeout(300);await p.keyboard.down("KeyW");await p.waitForTimeout(ms);await p.keyboard.up("KeyW");await p.waitForTimeout(300);return p.evaluate(()=>({x:+__demo.man.x.toFixed(3),z:+__demo.man.z.toFixed(3)}))};
    return{wall:await go(-30,-64.5,0,3000),gap:await go(-31.65,-64.5,0,3500),aisle:await go(-43,-70.55,-Math.PI/2,2500)}};
  let chunks=0,walked=null;

  { // ---- High graphics on a desktop: fetched last, switched on at the main menu
    const{p,bad,asked,close}=await open("?calm&q=high");
    assert.deepEqual(asked,[],"nothing of the kit is asked for while the game loads");assert.equal(await state(p),"off");
    await on(p);const i=await p.evaluate(()=>__demo.racks.info()),kit=await p.evaluate(()=>window.__kit);
    assert.deepEqual(asked.slice().sort(),KIT,"the rows module, the kit helper and the three ORv3 models, once each");assert.equal(kit.length,3);
    for(const k of kit){assert.equal(k.dressed,true,k.file+" was asked for after the rest of the scenery");assert.equal(k.run,false)}
    const hallA=i.halls.find(h=>h.name==="Data hall A");assert.equal(hallA.blocks,22);assert.equal(hallA.racks,88);assert.equal(i.halls[0].name,"Data hall A");
    for(const name of["Data hall B","Overlord Systems","Bureau Nine Cloud","Backlot Compute"])assert(i.halls.some(h=>h.name.startsWith(name)),name+" stands in kit racks too: "+JSON.stringify(i.halls.map(h=>h.name)));
    assert.equal(i.blocks,i.halls.reduce((a,h)=>a+h.blocks,0));assert.equal(i.racks,i.blocks*4);assert(i.kb>255&&i.kb<275,"265 KB of models: "+i.kb);assert.equal(i.rows.racks,88);assert.equal(i.rows.on,88);assert(i.ms.slice<=120,"the longest piece of work between two frames: "+i.ms.slice+" ms");
    const room=await p.evaluate(()=>{const d=__demo,C=d.C,all=C.map((c,k)=>k).filter(k=>C[k].mark&&C[k].mark.rack),mine=all.filter(k=>d.S[C[k].s].name==="Data hall A"),scene=d.racks.rows.group.parent;
      return{n:C.length,mine:mine.length,marked:all.length,rackKind:C.filter(c=>c.kind===7).length,sizes:[...new Set(mine.map(k=>[C[k].sx,C[k].sy,C[k].sz].join("x")))],shown:mine.every(k=>C[k].mark.mesh.visible===true),alive:mine.every(k=>C[k].alive),
        solid:mine.every(k=>d.doors.pass(C[k],C[k].x,C[k].z)===false),hall:[...new Set(mine.map(k=>d.S[C[k].s].name))],inScene:!!scene&&scene.isScene,meshes:d.racks.rows.group.children.map(m=>m.name).sort(),menu:!document.getElementById("menu").hidden,run:d.state.run}});
    chunks=room.n;assert.equal(room.mine,22);assert.deepEqual(room.sizes,["2.5x2.3x0.95"]);assert.deepEqual(room.hall,["Data hall A"]);assert(room.shown&&room.alive&&room.solid&&room.inScene);assert.equal(room.menu,true);assert.equal(room.run,false);
    assert.deepEqual(room.meshes,["kit_rows_far","kit_rows_midF","kit_rows_midR","kit_rows_nearF","kit_rows_nearR","kit_rows_shade"]);assert.equal(room.marked,i.blocks,"every rack block in town wears kit racks");assert(room.rackKind>=room.marked);
    // two of each: the picture has one light more when the player's hand, with the gun's flash light on it, is shown (on foot) than when it is hidden (menu, vehicles)
    const made=await programs(p);assert.deepEqual(Object.keys(made).sort(),["kit_matte","kit_metal","kit_rows_shade"]);
    assert.equal(await p.evaluate(()=>new Set(__demo.racks.halls.flatMap(h=>{const m=[];h.rows.group.traverse(o=>{if(o.isMesh)m.push(...[].concat(o.material))});return m})).size),3,"all the rooms share the same three materials");for(const k in made){assert(made[k].now!==null,k+" has its shader before any game");assert(made[k].all.length===1||made[k].all.length===2,k+": one shader for each number of lights the game has");assert(made[k].ready,k+": all are finished at the menu")}
    const points=()=>p.evaluate(()=>{let n=0;__demo.cam.parent.traverse(o=>{if(!o.isPointLight)return;for(let q=o;q;q=q.parent)if(!q.visible)return;n++});return n}),atMenu=await points();
    assert.equal(i.late,0,"the switch itself builds nothing");
    assert.deepEqual(bad,[]);
    ok("on High the game loads as before, then asks for 5 kit files ("+i.kb+" KB of models) at the main menu, after the rest of the scenery; Data hall A's 22 rack blocks become 88 racks in six meshes there, "+i.blocks+" blocks in "+i.halls.length+" rooms in all (files "+i.ms.fetch+" ms; versions "+i.ms.versions+" ms of work, at most "+i.ms.slice+" ms between two frames; shaders "+i.ms.shaders+" ms without stopping the picture, "+i.late+" built at the switch; the switch "+i.ms.attach+" ms)");

    // ---- a game: what is drawn from where, and nothing built for the room while playing
    await p.click('[data-mode="free"]');await p.waitForFunction(()=>__demo.state.run,null,LONG);await p.evaluate(()=>__demo.getOut(true));
    const sum=r=>r.near+r.mid+r.far+r.special,B=await p.evaluate(()=>__demo.racks.budget);
    const door=await stand(p,-30,-63.4,0,-.05);assert.equal(sum(door),88);assert.equal(door.shadows,88,"every standing rack casts its box");assert(door.near>0&&door.near<=B.near[1]&&door.mid<=B.mid[1]);assert.equal(door.instances.nearR,0,"from the door the near racks show their fronts only");assert(door.draws<=10);assert(door.unseen>0,"racks off to the sides are out of the reckoning");
    if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,"rack-room-door.png")})}
    const slant=await stand(p,-36,-66.6,-.9,-.02);assert.equal(sum(slant),88);if(shots)await p.screenshot({path:path.join(shots,"rack-room-front.png")});
    const aisle=await stand(p,-30,-70.55,-Math.PI/2);assert.equal(aisle.near,B.near[1]);assert.equal(aisle.instances.nearF,0,"in the aisle between the rows both show their rears");assert.equal(aisle.instances.nearR,aisle.near);assert(aisle.triangles<=305000,"triangles in the aisle: "+aisle.triangles);
    const ahead=await p.evaluate(()=>{const r=__demo.racks.rows,m=__demo.man,C=__demo.C,ids=C.map((c,k)=>k).filter(k=>C[k].mark&&C[k].mark.rack&&__demo.S[C[k].s].name==="Data hall A"),xs=[];ids.forEach((k,n)=>{for(let j=0;j<4;j++)if(r.level(n*4+j)===0)xs.push(C[k].x+(j-1.5)*.6-m.x)});return{behind:xs.filter(x=>x<0).length,reach:Math.max(...xs)}});
    assert.equal(ahead.behind,0,"no rack behind the player is drawn in detail");assert(ahead.reach>3,"detail reaches "+ahead.reach.toFixed(1)+" m down the aisle");
    const turned=await stand(p,-30,-70.55,Math.PI/2);assert.equal(turned.near,B.near[1],"turned round, the detail is on the other side");
    if(shots)await p.screenshot({path:path.join(shots,"rack-room-aisle.png")});
    const rear=await stand(p,-30.3,-70.75,Math.PI);if(shots)await p.screenshot({path:path.join(shots,"rack-room-rear.png")});
    const away=await stand(p,-30,-50,0);assert.equal(away.near,0);assert.equal(away.far+away.mid,88);assert(away.triangles<aisle.triangles/4);
    const back=await stand(p,-30,-63.4,Math.PI);assert.equal(back.near+back.mid,0,"with the room behind the player, none of it is in detail");assert.equal(back.unseen,88);
    const town=await stand(p,-30,40,0);assert.equal(town.far,88);assert.equal(town.visible,true,"from across the town the room still has its racks");assert.equal(town.draws,2);assert(town.triangles<6000);
    await stand(p,-30,-63.4,0);const after=await programs(p);assert.deepEqual(all(after),all(made),"the room's shaders are the ones built at the menu: none was built during the game");
    // the gun's flash light shows with the hand: if that makes one light more than the menu had, each material has a second shader and it is now in use
    const onFoot=await points(),two=onFoot!==atMenu;for(const k in made)assert.equal(made[k].all.length,two?2:1,k+": "+atMenu+" point lights at the menu, "+onFoot+" on foot");
    if(two)assert.notEqual(after.kit_matte.now,made.kit_matte.now,"on foot the other one is in use");else assert.equal(after.kit_matte.now,made.kit_matte.now);
    assert.deepEqual(bad,[]);
    ok("in a game: from the door "+door.near+" racks near (fronts only), "+door.mid+" mid, "+door.far+" far in "+door.draws+" draws and "+door.triangles+" triangles; in the aisle "+aisle.near+" near, all ahead, "+aisle.triangles+" triangles (rears only); with the room behind the player "+back.triangles+"; from outside "+away.triangles+"; no shader built for the room while playing");

    // ---- the blocks are still what is hit and broken; a bay shows exactly while its block stands
    const hit=await p.evaluate(()=>{const d=__demo,C=d.C,k=C.findIndex(c=>c.mark&&c.mark.rack&&d.S[c.s].name==="Data hall A"),c=C[k],before={alive:c.alive,shown:c.mark.mesh.visible,on:d.racks.info().rows.on,gone:d.S[c.s].gone,score:d.state.score};
      d.breakChunk(k,2,1,0);return{k,val:c.val,before,after:{alive:c.alive,shown:c.mark.mesh.visible,gone:d.S[c.s].gone,score:d.state.score}}});
    assert.equal(hit.before.alive,true);assert.equal(hit.before.shown,true);assert.equal(hit.after.alive,false);assert.equal(hit.after.shown,false);assert.equal(hit.after.gone-hit.before.gone,hit.val,"the hall loses the block's worth, as it always did");assert(hit.after.score>hit.before.score);
    await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>__demo.racks.info().rows.on),84,"its four racks are gone with it");
    // pause and start over: the town is rebuilt and the bay stands again. Pausing is not the main menu, and changes nothing of the room.
    await p.keyboard.press("KeyP");await p.waitForFunction(()=>!document.getElementById("menu").hidden,null,LONG);assert.equal(await state(p),"on");
    await p.click('[data-mode="free"]');await p.waitForFunction(()=>__demo.state.run,null,LONG);await p.waitForTimeout(300);
    const again=await p.evaluate(k=>({alive:__demo.C[k].alive,shown:__demo.C[k].mark.mesh.visible,on:__demo.racks.info().rows.on,chunks:__demo.C.length}),hit.k);assert.deepEqual(again,{alive:true,shown:true,on:88,chunks});
    walked=await walks(p);assert.deepEqual(all(await programs(p)),all(made));assert.deepEqual(bad,[]);await close();
    ok("a rack block broken in play takes its four racks with it and counts as it always did; starting over stands them again; no chunk was added ("+chunks+")")}

  { // ---- the same room with the racks switched off: the player is stopped in the same places
    const{p,bad,asked,close}=await open("?calm&q=high&racks=0");await p.waitForFunction(()=>__demo.scenery.done,null,LONG);await p.waitForTimeout(1500);assert.equal(await state(p),"off");assert.deepEqual(asked,[]);
    assert.equal(await p.evaluate(()=>__demo.C.length),chunks,"the same chunks");await p.click('[data-mode="free"]');await p.waitForFunction(()=>__demo.state.run,null,LONG);await p.evaluate(()=>__demo.getOut(true));
    const plain=await walks(p),near=(a,b,t)=>Math.abs(a.x-b.x)<=t&&Math.abs(a.z-b.z)<=t;
    for(const w of[walked.wall,plain.wall])assert(w.z<-67.5&&w.z>-68.8,"a rack block stops the player: "+JSON.stringify(w));assert(near(walked.wall,plain.wall,.03),"stopped at the same place before a bay: "+JSON.stringify([walked.wall,plain.wall]));
    assert(near(walked.gap,plain.gap,.03),"and the same where two bays meet: "+JSON.stringify([walked.gap,plain.gap]));
    for(const w of[walked.aisle,plain.aisle]){assert(w.x>-38,"the aisle is walked freely: "+JSON.stringify(w));assert(Math.abs(w.z+70.55)<.25)}
    assert.deepEqual(bad,[]);await close();
    ok("with ?racks=0 nothing is fetched and the room is as it was; walking with the keys, the player is stopped at the same place before a bay (z "+walked.wall.z+" with racks, "+plain.wall.z+" without) and between two bays, and walks the aisle freely either way")}

  { // ---- a game started before the racks are ready: nothing at all until the main menu
    const{p,bad,asked,close}=await open("?calm&q=high");await p.click('[data-mode="demo"]');await p.waitForFunction(()=>__demo.state.run,null,LONG);
    await p.waitForFunction(()=>__demo.scenery.done,null,LONG);await p.waitForTimeout(3000);
    const mid=await p.evaluate(()=>({state:__demo.racks.info().state,run:__demo.state.run,marked:__demo.C.filter(c=>c.mark&&c.mark.rack).length,rows:!!__demo.racks.rows,kit:window.__kit.length}));
    assert.deepEqual(mid,{state:"off",run:true,marked:0,rows:false,kit:0},"in a game nothing is asked for, read, built or switched");assert.deepEqual(asked,[]);
    await p.keyboard.press("KeyP");await p.waitForFunction(()=>!document.getElementById("menu").hidden,null,LONG);await p.waitForTimeout(1500);assert.equal(await state(p),"off","a paused game is not the main menu");assert.deepEqual(asked,[]);
    await p.click("#resume");await p.waitForFunction(()=>__demo.state.run,null,LONG);
    await p.evaluate(()=>{for(let k=0;k<200&&__demo.state.run;k++)__demo.step(1,false)}); // the three minutes of a Demolition game, stepped through
    assert.equal(await p.evaluate(()=>__demo.state.run),false);assert.equal(await p.evaluate(()=>document.getElementById("menu").hidden),false);
    await on(p);const end=await p.evaluate(()=>({marked:__demo.C.filter(c=>c.mark&&c.mark.rack).length,on:__demo.racks.info().rows.on,standing:__demo.C.filter(c=>c.mark&&c.mark.rack&&c.alive).length}));
    assert.equal(end.marked,await p.evaluate(()=>__demo.racks.info().blocks));assert.equal(end.on,end.standing*4,"bays stand for the blocks that are standing");assert.deepEqual(bad,[]);await close();
    ok("started before the racks were ready, the whole game keeps the painted blocks and asks for nothing, paused or not; the room changes at the main menu after it")}

  for(const[name,query,phone]of[["Low graphics","?calm&q=low",false],["a phone","?calm",true]]){ // ---- nothing on Low or touch
    const{p,bad,asked,close}=await open(query,phone);await p.waitForFunction(()=>__demo.scenery.done,null,LONG);await p.waitForTimeout(2500);
    const i=await p.evaluate(()=>({info:__demo.racks.info(),marked:__demo.C.filter(c=>c.mark&&c.mark.rack).length,rows:!!__demo.racks.rows,tier:__demo.gfx.tier,blocks:__demo.C.filter(c=>c.kind===7).length}));
    assert.deepEqual(asked,[],name+": nothing of the kit is fetched");assert.equal(i.info.state,"off");assert.equal(i.info.wanted,false);assert.equal(i.marked,0);assert.equal(i.rows,false);assert.equal(i.tier,"low");assert(i.blocks>0);assert.deepEqual(bad,[]);
    if(!phone){ // chosen in the menu: up to High brings the room at the main menu, back to Low takes it away again there
      await p.evaluate(()=>{__demo.gfx.set("high",{remember:false})});await on(p);assert.equal(await p.evaluate(()=>__demo.C.filter(c=>c.mark&&c.mark.rack).length),await p.evaluate(()=>__demo.racks.info().blocks));
      await p.evaluate(()=>{__demo.gfx.set("low",{remember:false})});await p.waitForFunction(()=>__demo.racks.info().state!=="on",null,LONG);
      const off=await p.evaluate(()=>({marked:__demo.C.filter(c=>c.mark).filter(c=>c.mark.rack).length,inScene:!!__demo.racks.rows.group.parent,chunks:__demo.C.length}));assert.deepEqual(off,{marked:0,inScene:false,chunks});assert.deepEqual(bad,[])}
    await close();ok(name+": the game fetches nothing of the kit and the room keeps its painted blocks"+(phone?"":"; choosing High at the main menu brings the racks, and Low takes them away again"))}
  await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
