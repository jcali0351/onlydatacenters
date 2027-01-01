// node lights.test.cjs http://localhost:PORT/ path/to/playwright-core : the picture keeps one number of lights.
// three.js builds a separate shader for each number of lights in a picture. The gun's flash light hangs on the player's hand, which is
// hidden at the main menu and in a vehicle, and the cab lamp used to be added when the vehicle models had arrived. So the game had three
// numbers of lights and a material as many shaders, each built the first time it was drawn that way: at the start of a game on foot, or
// in the middle of one. This test opens the game as a player does and checks that the number is the same when the menu opens, when it
// has everything, in a vehicle and on foot, that no material has two shaders that differ only in a number of lights, and that a game on
// foot builds none that differs from the menu's only in such a number. ?steady=0 puts the stand-in light away, and is checked to be as the
// game was. Touch is left as it was and is checked to be so; there ?steady=1 asks for the stand-in, and that is checked too.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict");let n=0;const ok=t=>{n++;console.log("ok",t)};
const LONG={timeout:240000,polling:100};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const open=async(query,phone)=>{const c=await b.newContext(phone?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1600,height:900},deviceScaleFactor:1}),p=await c.newPage(),bad=[];
    p.on("pageerror",e=>bad.push(e.message));p.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text())||/shader error|WebGL: INVALID/i.test(m.text()))bad.push(m.text().slice(0,200))});
    await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}; // no mouse to capture here; without this a lost capture pauses the game
      // the lights a frame counts (a light under something hidden is not counted), and every material's shader keys
      window.__lights=()=>{const scene=__demo.cam.parent,seen={},hidden={};scene.traverse(o=>{if(!o.isLight)return;let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;const to=v?seen:hidden;to[o.type]=(to[o.type]||0)+1});return{seen,hidden}};
      window.__keys=()=>{const R=__demo.renderer,out={};__demo.cam.parent.traverse(o=>{if(!o.material)return;for(const m of[].concat(o.material))if(!out[m.uuid])out[m.uuid]={name:m.name,label:(m.name||m.type)+" on "+(o.name||o.type),keys:[...(R.properties.get(m).programs?.keys()||[])]}});return out}});
    // the moment the menu opens, long before the vehicles and the guns' close-up models are in
    await p.goto(base+"rampage.html"+query+(phone?"#touch":""));await p.waitForFunction(()=>document.body.dataset.ready==="1"&&window.__demo,null,LONG);const early=await p.evaluate(()=>({...__lights(),dressed:!!__demo.scenery.done}));
    // then everything: the scenery, the room's racks where they are wanted, and the menu's own warm-up (no shader built for two seconds)
    await p.waitForFunction(()=>{if(!__demo.scenery.done)return false;const r=__demo.racks?.info?.();return!r||!r.wanted||["on","none","failed"].includes(r.state)},null,LONG);
    await p.waitForFunction(()=>{const k=__demo.renderer.info.programs.length,w=window;if(w.__pn!==k){w.__pn=k;w.__pt=performance.now()}return performance.now()-w.__pt>2000},null,LONG);return{p,bad,early,close:()=>c.close()}};
  const points=l=>(l.seen.PointLight||0),all=l=>(l.seen.PointLight||0)+(l.hidden.PointLight||0);
  // two keys of one material that differ in a single field, both small whole numbers: the same shader for another number of lights
  // (a field of switches packed into one large number is not a count)
  const twins=mats=>{const out=[];for(const m of Object.values(mats))for(let i=0;i<m.keys.length;i++)for(let j=i+1;j<m.keys.length;j++){const a=m.keys[i].split(","),c=m.keys[j].split(",");if(a.length!==c.length)continue;
      const d=[];for(let k=0;k<a.length;k++)if(a[k]!==c[k])d.push(k);if(d.length===1&&/^\d+$/.test(a[d[0]])&&/^\d+$/.test(c[d[0]])&&+a[d[0]]<32&&+c[d[0]]<32)out.push(m.label+" "+a[d[0]]+"|"+c[d[0]])}return out};
  // shaders that are new since `was` on materials that had one then, by how each differs from the nearest it had: in counts only
  // (small whole numbers: a number of lights), or in something else (the same material on another kind of mesh, which is as it should be)
  const grown=(was,now)=>{const counts=[],other=[];for(const[id,m]of Object.entries(now)){const w=was[id];if(!w||!w.keys.length)continue;const had=new Set(w.keys);
      for(const key of m.keys){if(had.has(key))continue;const c=key.split(",");let best=null;for(const k of w.keys){const a=k.split(","),d=[];for(let i=0;i<Math.max(a.length,c.length);i++)if(a[i]!==c[i])d.push([a[i],c[i]]);if(!best||d.length<best.length)best=d}
        const small=v=>/^\d+$/.test(String(v))&&+v<32;(best.every(([a,b])=>small(a)&&small(b))?counts:other).push(m.label+" "+best.slice(0,3).map(([a,b])=>String(a).slice(0,12)+">"+String(b).slice(0,12)).join(" "))}}return{counts,other}};
  // a game in a vehicle, then on foot
  const ride=async p=>{await p.click('[data-mode="free"]');await p.waitForFunction(()=>__demo.state.run,null,LONG);await p.waitForTimeout(1500);assert.equal(await p.evaluate(()=>__demo.state.driving),true);return p.evaluate(()=>__lights())};
  const walk=async p=>{await p.evaluate(()=>__demo.getOut(true));await p.waitForTimeout(2500);assert.equal(await p.evaluate(()=>__demo.state.driving),false);return p.evaluate(()=>__lights())};
  let steady=0;

  { // ---- a desktop
    const{p,bad,early,close}=await open("?calm&q=high"),menu=await p.evaluate(()=>__lights()),atMenu=await p.evaluate(()=>__keys());steady=all(menu);
    assert.equal(early.dressed,false,"looked before the scenery was in");assert.deepEqual(early.seen,menu.seen,"the picture has its lights from the moment the menu opens: none is added when the vehicles arrive");
    assert.equal(await p.evaluate(()=>__demo.state.run),false);assert.equal(menu.hidden.PointLight,1,"the gun's flash light is hidden with the hand at the menu");
    const made=Object.values(atMenu).filter(m=>m.keys.length).length;assert(made>40,"the menu has drawn the town: "+made);
    assert.deepEqual(twins(atMenu),[],"no material has one shader for each number of lights");
    // Data hall A's room builds its shaders itself, ahead of use: one for each of its three materials, not one for each number of lights
    const room=await p.evaluate(()=>__demo.racks?.info?.()||null),kit=Object.values(atMenu).filter(m=>/^kit_/.test(m.name));
    if(room){assert.equal(room.state,"on",JSON.stringify(room));assert.deepEqual(kit.map(m=>m.name).sort(),["kit_matte","kit_metal","kit_rows_shade"]);for(const m of kit)assert.equal(m.keys.length,1,m.label+" has one shader")}
    const riding=await ride(p);assert.deepEqual(riding.seen,menu.seen,"in a vehicle the picture has the lights the menu had");
    const foot=await walk(p);assert.deepEqual(foot.seen,menu.seen,"on foot the picture has the lights the menu had");assert.equal(foot.hidden.PointLight,1,"the stand-in is hidden while the flash light shows");
    // a look all the way round on foot
    for(let k=0;k<8;k++){await p.evaluate(k=>{__demo.man.yaw=k*Math.PI/4},k);await p.waitForTimeout(250)}
    const after=await p.evaluate(()=>__keys()),more=grown(atMenu,after);assert.deepEqual(more.counts,[],"a game built no shader that differs from the menu's only in a number of lights");assert.deepEqual(twins(after),[]);
    assert.deepEqual(bad,[]);await close();
    ok("a desktop: "+JSON.stringify(menu.seen)+" when the menu opens, when it has everything, in a vehicle and on foot; "+made+" materials drawn at the menu, none has two shaders for two numbers of lights"+(room?", the room's three among them":"")+", and a game on foot built none that differs from the menu's only in a number of lights"+(more.other.length?" ("+more.other.length+" built for another kind of mesh: "+more.other[0]+")":""))}

  { // ---- a desktop with ?steady=0: no stand-in, one point light more on foot than at the menu, as the game was
    const{p,bad,early,close}=await open("?calm&q=high&steady=0"),menu=await p.evaluate(()=>__lights());
    assert.deepEqual(early.seen,menu.seen,"the cab lamp is there from the start either way");assert.equal(all(menu),steady-1,"no stand-in light");
    const riding=await ride(p);assert.deepEqual(riding.seen,menu.seen);const foot=await walk(p);assert.equal(points(foot)-points(menu),1,JSON.stringify([menu,foot]));assert.equal(foot.hidden.PointLight||0,0);
    assert.deepEqual(bad,[]);await close();
    ok("a desktop with ?steady=0 is as the game was: "+points(menu)+" point lights at the menu and in a vehicle, "+points(foot)+" on foot, no stand-in")}

  { // ---- a phone: as it was, one point light more on foot than at the menu
    const{p,bad,close}=await open("?calm",true),menu=await p.evaluate(()=>__lights());
    await p.evaluate(()=>{__demo.start("free");__demo.getOut(true)});await p.waitForTimeout(1500);const foot=await p.evaluate(()=>__lights());
    assert.equal(points(foot)-points(menu),1,JSON.stringify([menu,foot]));assert.equal(menu.hidden.PointLight,1);assert.equal(foot.hidden.PointLight||0,0);
    assert.deepEqual(bad,[]);await close();
    ok("a phone is left as it was: "+points(menu)+" point light at the menu and "+points(foot)+" on foot, no stand-in")}

  { // ---- a phone with ?steady=1: the stand-in is there, and the number is one
    const{p,bad,early,close}=await open("?calm&steady=1",true),menu=await p.evaluate(()=>__lights()),atMenu=await p.evaluate(()=>__keys());
    assert.deepEqual(early.seen,menu.seen);assert.deepEqual(twins(atMenu),[]);
    await p.evaluate(()=>{__demo.start("free");__demo.getOut(true)});await p.waitForTimeout(1500);const foot=await p.evaluate(()=>__lights());
    assert.deepEqual(foot.seen,menu.seen,JSON.stringify([menu,foot]));assert.equal(menu.hidden.PointLight,1);assert.equal(foot.hidden.PointLight,1);
    for(let k=0;k<8;k++){await p.evaluate(k=>{__demo.man.yaw=k*Math.PI/4},k);await p.waitForTimeout(250)}
    const after=await p.evaluate(()=>__keys()),more=grown(atMenu,after);assert.deepEqual(more.counts,[]);assert.deepEqual(twins(after),[]);
    assert.deepEqual(bad,[]);await close();
    ok("a phone with ?steady=1: "+points(menu)+" point lights at the menu and on foot, and a game on foot built no shader that differs from the menu's only in a number of lights")}

  await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
