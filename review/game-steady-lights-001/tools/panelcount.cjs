// node panelcount.cjs http://localhost:PORT/ path/to/playwright-core : what the character-panel test's remains check finds, ROUNDS times in one page.
// The same steps as panel.test.cjs ("bodies, limbs and scraps are still there a minute later"): the game's own frame loop is off, twenty raiders
// are spawned and killed by hand, and the bodies, loose pieces and scraps on the ground are counted. The test needs more than 8 scraps.
const base=process.argv[2],{chromium}=require(process.argv[3]||"playwright-core"),ROUNDS=+(process.env.ROUNDS||40);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
for(const touch of[false,true]){const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}),p=await c.newPage(),bad=[];p.on("pageerror",e=>bad.push(e.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.f0=(n,dt=.033)=>{for(let i=0;i<n;i++)__demo.step(dt,false)}});
  await p.goto(base+"rampage.html?calm"+(touch?"#touch":""));await p.waitForFunction(()=>window.__demo?.loot.kits.vest&&__demo.scenery.done,null,{timeout:120000,polling:300});
  const rows=[];for(let r=0;r<ROUNDS;r++)rows.push(await p.evaluate(()=>{const d=__demo;d.start("free");d.getOut(true);Object.assign(d.dozer,{x:90,z:90});Object.assign(d.man,{x:0,z:40});for(let k=0;k<5;k++){for(let i=0;i<4;i++){const f=d.spawn("raider",-6+i*4,10+k*2);if(!f)continue;f.cd=99;f0(1);d.hurtFoe(f,9999,0,-1);d.takeOff(f,"armL",0,-1)}f0(200)}return[d.remains.list.length,d.gibs.length,d.remains.scraps]}));
  const s=rows.map(r=>r[2]),need=touch?14:18,below=rows.filter(r=>!(r[0]>=need&&r[2]>8)).length;
  console.log(`${touch?"phone":"desktop"}: ${ROUNDS} rounds | scraps ${s.join(" ")} | mean ${(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1)}, least ${Math.min(...s)}, most ${Math.max(...s)} | bodies ${[...new Set(rows.map(r=>r[0]))].join("/")}, loose pieces ${[...new Set(rows.map(r=>r[1]))].join("/")} | rounds below the check (${need} bodies and more than 8 scraps): ${below} of ${ROUNDS} | page errors ${bad.length}`);await c.close()}
await b.close()})().catch(e=>{console.error("FAILED",e);process.exit(1)});
