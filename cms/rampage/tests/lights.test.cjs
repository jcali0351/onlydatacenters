// node lights.test.cjs http://localhost:PORT/ path/to/playwright-core : the picture keeps one number of lights.
// three.js builds a separate shader for each number of lights in a picture. The gun's flash light hangs on the player's hand, which is
// hidden at the main menu and in a vehicle, so the game used to have two numbers and every material two shaders, the second built the
// first time it was drawn on foot. This test opens the game as a player does and checks that the number is the same at the menu, in a
// vehicle and on foot, that no material has two shaders that differ only in a number of lights, and that a game on foot builds none
// that differs from the menu's only in such a number. Touch is left as it was and is checked to be so.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),assert=require("node:assert/strict");let n=0;const ok=t=>{n++;console.log("ok",t)};
const LONG={timeout:240000,polling:100};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const open=async(query,phone)=>{const c=await b.newContext(phone?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1600,height:900},deviceScaleFactor:1}),p=await c.newPage(),bad=[];
    p.on("pageerror",e=>bad.push(e.message));p.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text())||/shader error|WebGL: INVALID/i.test(m.text()))bad.push(m.text().slice(0,200))});
    await p.addInitScript(()=>{Element.prototype.requestPointerLock=function(){return Promise.resolve()}; // no mouse to capture here; without this a lost capture pauses the game
      // the lights a frame counts (a light under something hidden is not counted), and every material's shader keys
      window.__lights=()=>{const scene=__demo.cam.parent,seen={},hidden={};scene.traverse(o=>{if(!o.isLight)return;let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;const to=v?seen:hidden;to[o.type]=(to[o.type]||0)+1});return{seen,hidden}};
      window.__keys=()=>{const R=__demo.renderer,out={};__demo.cam.parent.traverse(o=>{if(!o.material)return;for(const m of[].concat(o.material))if(!out[m.uuid])out[m.uuid]={label:(m.name||m.type)+" on "+(o.name||o.type),keys:[...(R.properties.get(m).programs?.keys()||[])]}});return out}});
    // the moment the menu opens, long before the vehicles and the guns are in
    await p.goto(base+"rampage.html"+query+(phone?"#touch":""));await p.waitForFunction(()=>document.body.dataset.ready==="1"&&window.__demo,null,LONG);const early=await p.evaluate(()=>({...__lights(),dressed:!!__demo.scenery.done}));
    await p.waitForFunction(()=>__demo.scenery.done,null,LONG);
    // the menu is left alone until it has built no shader for two seconds: its own warm-up is over
    await p.waitForFunction(()=>{const k=__demo.renderer.info.programs.length,w=window;if(w.__pn!==k){w.__pn=k;w.__pt=performance.now()}return performance.now()-w.__pt>2000},null,LONG);return{p,bad,early,close:()=>c.close()}};
  // two keys of one material that differ in a single field, both small whole numbers: the same shader for another number of lights
  // (a field of switches packed into one large number is not a count)
  const twins=mats=>{const out=[];for(const m of Object.values(mats))for(let i=0;i<m.keys.length;i++)for(let j=i+1;j<m.keys.length;j++){const a=m.keys[i].split(","),c=m.keys[j].split(",");if(a.length!==c.length)continue;
      const d=[];for(let k=0;k<a.length;k++)if(a[k]!==c[k])d.push(k);if(d.length===1&&/^\d+$/.test(a[d[0]])&&/^\d+$/.test(c[d[0]])&&+a[d[0]]<32&&+c[d[0]]<32)out.push(m.label+" "+a[d[0]]+"|"+c[d[0]])}return out};
  // shaders that are new since `was` on materials that had one then, by how each differs from the nearest it had: in counts only
  // (small whole numbers: a number of lights), or in something else (the same material on another kind of mesh, which is as it should be)
  const grown=(was,now)=>{const counts=[],other=[];for(const[id,m]of Object.entries(now)){const w=was[id];if(!w||!w.keys.length)continue;const had=new Set(w.keys);
      for(const key of m.keys){if(had.has(key))continue;const c=key.split(",");let best=null;for(const k of w.keys){const a=k.split(","),d=[];for(let i=0;i<Math.max(a.length,c.length);i++)if(a[i]!==c[i])d.push([a[i],c[i]]);if(!best||d.length<best.length)best=d}
        const small=v=>/^\d+$/.test(String(v))&&+v<32;(best.every(([a,b])=>small(a)&&small(b))?counts:other).push(m.label+" "+best.slice(0,3).map(([a,b])=>String(a).slice(0,12)+">"+String(b).slice(0,12)).join(" "))}}return{counts,other}};

  { // ---- a desktop
    const{p,bad,early,close}=await open("?calm&q=high"),menu=await p.evaluate(()=>__lights()),atMenu=await p.evaluate(()=>__keys());
    assert.equal(early.dressed,false,"looked before the scenery was in");assert.deepEqual(early.seen,menu.seen,"the picture has its lights from the moment the menu opens: none is added when the vehicles arrive");
    assert.equal(await p.evaluate(()=>__demo.state.run),false);assert.equal(menu.hidden.PointLight,1,"the gun's flash light is hidden with the hand at the menu");
    const made=Object.values(atMenu).filter(m=>m.keys.length).length;assert(made>40,"the menu has drawn the town: "+made);
    assert.deepEqual(twins(atMenu),[],"no material has one shader for each number of lights");
    await p.click('[data-mode="free"]');await p.waitForFunction(()=>__demo.state.run,null,LONG);await p.waitForTimeout(1500);
    assert.equal(await p.evaluate(()=>__demo.state.driving),true);const riding=await p.evaluate(()=>__lights());assert.deepEqual(riding.seen,menu.seen,"in a vehicle the picture has the lights the menu had");
    await p.evaluate(()=>__demo.getOut(true));await p.waitForTimeout(2500);assert.equal(await p.evaluate(()=>__demo.state.driving),false);
    const foot=await p.evaluate(()=>__lights());assert.deepEqual(foot.seen,menu.seen,"on foot the picture has the lights the menu had");assert.equal(foot.hidden.PointLight,1,"the stand-in is hidden while the flash light shows");
    // a look all the way round on foot, then back in the vehicle
    for(let k=0;k<8;k++){await p.evaluate(k=>{__demo.man.yaw=k*Math.PI/4},k);await p.waitForTimeout(250)}
    const after=await p.evaluate(()=>__keys()),more=grown(atMenu,after);assert.deepEqual(more.counts,[],"a game built no shader that differs from the menu's only in a number of lights");assert.deepEqual(twins(after),[]);
    assert.deepEqual(bad,[]);await close();
    ok("a desktop: "+JSON.stringify(menu.seen)+" when the menu opens, when it has everything, in a vehicle and on foot; "+made+" materials drawn at the menu, none has two shaders for two numbers of lights, and a game on foot built none that differs from the menu's only in a number of lights"+(more.other.length?" ("+more.other.length+" built for another kind of mesh: "+more.other[0]+")":""))}

  { // ---- a phone: as it was, one point light more on foot than at the menu
    const{p,bad,close}=await open("?calm",true),menu=await p.evaluate(()=>__lights());
    await p.evaluate(()=>{__demo.start("free");__demo.getOut(true)});await p.waitForTimeout(1500);const foot=await p.evaluate(()=>__lights());
    assert.equal((foot.seen.PointLight||0)-(menu.seen.PointLight||0),1,JSON.stringify([menu,foot]));assert.equal(menu.hidden.PointLight,1);assert.equal(foot.hidden.PointLight||0,0);
    assert.deepEqual(bad,[]);await close();
    ok("a phone is left as it was: "+(menu.seen.PointLight||0)+" point light at the menu and "+foot.seen.PointLight+" on foot, no stand-in")}

  await b.close();console.log(n+" passed")})().catch(e=>{console.error(e);process.exit(1)});
