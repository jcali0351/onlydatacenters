/* Run against the finished preview. Never visits a public website. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const base=new URL(process.argv[2]||'http://127.0.0.1:8786/');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use a loopback address');
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
 const errors=[];
 try{
 const p=await b.newPage({viewport:{width:1440,height:960}});
 p.setDefaultTimeout(7500);
 const files=new Set();
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==base.origin)return r.abort();
   if(u.pathname.endsWith('.mp4'))files.add(u.pathname);
   return r.continue();
 });
 p.on('pageerror',e=>errors.push(e.message.slice(0,110)));
 p.on('response',r=>{if(r.url().includes('/films/')&&r.status()>=400)errors.push(r.url())});
 const movie=p.locator('#odc-article-film video'),pause=p.locator('#odc-article-film .of-play'),all=p.locator('#odc-article-film .of-library'),modal=p.locator('dialog.odc-theater');
 const navigate=async key=>{files.clear();await p.goto(new URL(key+'.html',base).href,{waitUntil:'domcontentloaded'}); await p.evaluate(()=>document.fonts.ready)};
 const rolling=async target=>p.waitForFunction(sel=>{const v=document.querySelector(sel);return !!v&&v.readyState>=2&&!v.paused&&v.currentTime>.05},target);
 const fit=async()=>{
   const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('.odc-film,.of-panel,.odc-theater[open] button:not(.of-strip button)')).filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>n.className));
   assert.deepEqual(bad,[]);
 };
 await navigate('index');await rolling('.mx-film video');assert.equal(await p.locator('.odc-film').count(),0);
 assert.equal(await p.locator('.mx-film video').evaluate(v=>v.duration),24);
 const pages=['learn-chips','learn-energy-per-answer','learn-training','learn-answering','learn-power','learn-siting','learn-cloud','learn-cooling','inside','careers','field-guide','compute','chips','what-runs-here'];
 for(const key of pages){
   await navigate(key);
   await p.locator('figure.odc-film').scrollIntoViewIfNeeded();
   await rolling('#odc-article-film video');assert.equal(await movie.evaluate(v=>v.muted&&v.duration===8&&v.videoWidth===1600),true,key);
   await fit();
   if(key==='learn-chips'){
      await p.waitForTimeout(1300);await p.screenshot({path:'film-article.jpg',quality:87});
      assert(await p.locator('figure.odc-film').evaluate(el=>el.getBoundingClientRect().width>900));
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key);
   assert.equal([...files].filter(f=>f.includes('/films/')).length,1);
 }
 console.log('PASS original hero, 14 article embeds, one movie per page');
 await navigate('learn-chips');await rolling('#odc-article-film video');await pause.click();assert(await movie.evaluate(v=>v.paused));
 await all.click();await rolling('dialog.odc-theater video');await p.waitForTimeout(600);await fit();
 await p.screenshot({path:'film-theater.jpg',quality:89});
 assert.equal(await modal.locator('.of-strip button').count(),8);
 for(const button of await modal.locator('.of-strip button').all()){
   await button.click();await rolling('dialog.odc-theater video');assert.equal(await button.getAttribute('aria-current'),'true');
   assert(await movie.evaluate(v=>v.paused));
 }
 await p.keyboard.press('ArrowRight');await rolling('dialog.odc-theater video');
 assert.equal(await modal.locator('figure').getAttribute('data-film'),'grid');
 await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});assert(await movie.evaluate(v=>v.paused));
 await pause.click();await rolling('#odc-article-film video');
 await p.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
 await p.waitForFunction(()=>document.querySelector('#odc-article-film video').paused);
 console.log('PASS theater, eight films, keyboard, pause, background playback');
 await p.emulateMedia({reducedMotion:'reduce'});
 for(const w of [768,390,320]){
   await p.setViewportSize({width:w,height:844});await navigate('learn-chips');await p.waitForTimeout(430);
   assert.equal(await movie.getAttribute('src'),null); await fit();
   if(w===390)await p.screenshot({path:'mobile-film.jpg',quality:88});
   await all.click();await p.waitForTimeout(230);await fit();
   assert.equal(await modal.locator('video').getAttribute('src'),null);
   await modal.locator('.of-play').click();await rolling('dialog.odc-theater video');
   if(w===390)await p.screenshot({path:'mobile-theater.jpg',quality:88});
   await modal.locator('.of-close').click();await pause.click();await rolling('#odc-article-film video');
   await pause.click();
   await p.locator('figure#odc-article-film input').press('Home');
   await p.locator('figure#odc-article-film input').press('ArrowRight');
   await p.waitForFunction(()=>Math.abs(document.querySelector('#odc-article-film video').currentTime-.05)<.01);
 }
 assert.deepEqual(errors,[]);console.log('PASS reduced motion, 768/390/320 px layouts, no script errors');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,560));process.exitCode=1});
