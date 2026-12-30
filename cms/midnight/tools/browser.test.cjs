const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
const base=new URL(process.argv[2]||'http://127.0.0.1:8793/');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use a local build');
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
 try{
 const p=await b.newPage({viewport:{width:1440,height:990},acceptDownloads:true});
 p.setDefaultTimeout(7000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,168)));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
 const go=async key=>{await p.goto(new URL(key,base).href);await p.evaluate(()=>document.fonts.ready)};
 const click=sel=>p.locator(sel).first().click();
 const txt=sel=>p.locator(sel).innerText();
 const fill=(key,n)=>p.fill('[data-k="'+key+'"]',String(n));
 const value=key=>p.locator('[data-k="'+key+'"]').inputValue();
 const fit=async key=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key)};
 await go('tools.html');await p.waitForSelector('.tl-graph');assert.equal(await p.locator('.tl-card').count(),43);
 await click('.tl-frontier');await p.waitForTimeout(200);await p.screenshot({path:'schedule.jpg',quality:92});
 assert.equal(await p.locator('#fit-map rect[data-slot]').count(),576);
 await p.selectOption('#fit-start','21');await p.selectOption('#fit-duration','11');await click('#use-fit');
 assert.equal(await value('hours'),'12');assert.equal(await value('job'),'3');assert.equal(await value('start'),'21');
 await click('[data-act=swap]');assert.equal(await value('hours'),'6');
 await click('#restart');await click('#pin');await click('[data-act=best]');
 assert.equal(await value('start'),'0');assert.match(await txt('#comparison'),/4,758/);
 await click('#share-day');const link=await p.locator('#link').inputValue();await click('#close-share');
 await p.goto(link);await p.reload();assert.equal(await value('start'),'0');assert.match(await txt('#comparison'),/4,758/);
 const dl=p.waitForEvent('download');await click('#csv');const data=fs.readFileSync(await (await dl).path(),'utf8');
 assert(data.includes('after_battery_MW')&&data.includes('23:00')&&!/NaN|Infinity/.test(data));
 await click('#restart');await click('[data-lab=buffer]');await click('[data-act=size]');
 assert.match(await txt('#out'),/full day fits/);await click('[data-lab=racks]');await fill('space',0);assert.match(await txt('#out'),/0 whole racks/);
 await click('[data-lab=rates]');assert.equal(await p.locator('[data-state]').count(),51);
 await click('[data-state=CA]');await click('[data-act=flat]');assert.equal(await value('off'),'21.48');assert.equal(await value('peak'),'21.48');
 await click('#profile summary');await p.fill('#curve','0 1 2');await click('#use-curve');assert.match(await txt('#curve-msg'),/exactly/);
 await p.fill('#curve',Array(24).fill('12').join(','));await click('#use-curve');assert.equal(await value('shape'),'custom');
 console.log('PASS solver, fixed work, billing, pinned link, CSV, storage sizing, rack bounds, state import, custom 24 hours');
 await go('tools.html');await p.fill('#find','gpu');await click('[data-item=gpu]');assert(await p.locator('#quick').isVisible());
 await p.keyboard.press('Escape');await p.fill('#find','');
 await click('[data-filter=Calculators]');
 for(const card of await p.locator('.tl-card').all()){
   const key=await card.getAttribute('data-item');await card.click();
   assert(await p.locator('#quick[open]').isVisible(),key);
   const sel='#quick [data-calculator="'+key+'"]';
   assert(await p.locator(sel+' input,'+sel+' select').count()>0,key);
   if(key==='tiers'){await p.fill('#incident','6');assert.match(await txt('#budget'),/1.68/)}
   else assert((await txt(sel)).length>120,key);
   await click('.tl-modal-bar button');
 }
 console.log('PASS all eleven calculator dialogs, search and filter');
 await p.emulateMedia({reducedMotion:'reduce'});
 for(const w of [1024,880,768,390,320]){
   await p.setViewportSize({width:w,height:844});
   for(const key of ['shift','rates','heat','cooling','buffer','racks']){
     await click('[data-lab="'+key+'"]');await fit(key+w);
     assert(!/NaN|Infinity|undefined/.test(await txt('#out')),key);
   }
   await click('[data-lab=shift]');await click('.tl-frontier');await click('#best-fit');
   assert(await p.locator('#frontier').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   if(w===390)await p.screenshot({path:'schedule-mobile.jpg',quality:90});
   await click('#use-fit');await click('#restart');
   if(w===390||w===320){
    await click('[data-item=facility]');await fit('facility mobile');
    assert(await p.locator('#quick').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Dialog width '+w);
    await click('.tl-modal-bar button');
   }
 }
 await go('index.html');await click('.menu-btn');await click('#menu a[href="tools.html"]');await p.waitForSelector('.tl-frontier');
 console.log('PASS layouts 320–1024 px, mobile navigation');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,590));process.exitCode=1});
