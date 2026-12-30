// Run after apply_theme.py with a local preview and playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=new URL(process.argv[2]||'http://127.0.0.1:8793/');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use a local preview');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
  try {
    const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
    const errors=[],names=new Set();
    p.on('pageerror',error=>errors.push(error.message));
    p.setDefaultTimeout(9000);
    await p.route('**/*',r=>new URL(r.request().url()).origin===base.origin ? r.continue() : r.abort());
    // Exercise the external news template without a network dependency.
    await p.route('**/news/projects.json',r=>r.fulfill({json:{projects:Array.from({length:12},(_,i)=>({
      id:'sample-'+i,name:'Sample '+i,status:'Moratorium',state:'VA',n:3,invest_usd:120000000,
      first:'2026-01-01',last:'2026-03-01',lat:37+i/10,lon:-78,companies:[],headlines:[],sites:[],page:'projects.html'
    }))}}));
    // Capture the first painted overlay as well as a running frame. No
    // expectations about the actual figures, which change between exports.
    await p.addInitScript(()=>{
      window.framesSeen={};
      new MutationObserver(list=>{
        for (const rec of list) {
          const el=rec.target, svg=el.closest('.mx-metric')?.querySelector('.mx-signal');
          if(svg) (window.framesSeen[svg.dataset.scene]??=[]).push(rec.oldValue);
        }
      }).observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['data-frame']});
    });
    const go=key=>p.goto(new URL(key+'.html',base).href,{waitUntil:'domcontentloaded'});
    for(const [name,selector,n] of [['command','.cc-kpis',7],['pipeline','.dc-pipeline .dc-stats',4],['projects','.dc-pj-sum',4]]){
      await go(name);
      await p.waitForSelector(selector+' .mx-signal');
      const cards=p.locator(selector+'>.mx-metric');
      const read=()=>cards.evaluateAll(arr=>arr.map(el=>({
        value:el.querySelector('b').textContent,scene:el.querySelector('svg').dataset.scene
      })));
      const initial=await read();
      assert.equal(initial.length,n);
      await p.waitForFunction(n=>Object.keys(window.framesSeen).length>=n,n);
      const animations=await cards.evaluateAll(els=>els.map(el=>el.querySelector('svg').getAnimations({subtree:true}).length));
      assert(animations.every(Boolean),name+' missing animation');
      await p.waitForFunction(sel=>!document.querySelector(sel+' [data-frame]'),selector);
      assert.deepEqual(await read(),initial);
      const snapshots=await p.evaluate(()=>window.framesSeen);
      for(const {scene,value} of initial) {
        names.add(scene);
        const frames=snapshots[scene];
        assert.equal(Number(frames[0]),0,scene+' starts at zero');
        assert(frames.length>1 && frames.some(v=>parseFloat(v)>0),scene+' has intermediate frames for '+value);
      }
      console.log('PASS',name,initial.map(row=>row.scene).join(' '));
      if(name==='command'){
        assert.equal(await cards.evaluateAll(arr=>new Set(arr.map(el=>el.offsetTop)).size),1);
        for(const width of [320,390,700,768,1024,1090,1366]) {
          await p.setViewportSize({width,height:850});
          assert(await cards.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)));
        }
        await p.setViewportSize({width:1440,height:1000});
      }
    }
    assert.equal(names.size,15);
    for(const [name,box,input,num] of [['tools','#out .tl-metrics','[data-k=job]',8],['calculators','.dc-calc-colo .dc-c-out','.dc-calc-colo input[type=number]',42]]){
      await go(name);
      const cards=p.locator(box);
      await cards.scrollIntoViewIfNeeded();
      await p.waitForSelector(box+' odc-number');
      const before=await cards.textContent();
      await p.locator(input).first().fill(String(num));
      await p.waitForTimeout(180);
      assert.notEqual(await cards.textContent(),before);
      assert.equal(await cards.locator('[data-frame]').count(),0,'Live calculations must not replay');
      console.log('PASS',name,'live update');
    }
    await p.emulateMedia({reducedMotion:'reduce'});
    await go('command');
    await p.waitForSelector('.cc-kpis svg');
    assert.equal(await p.locator('odc-number').count(),0);
    assert.equal(await p.locator('.cc-kpis').evaluate(e=>e.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('sig-')).length),0);
    await p.setViewportSize({width:390,height:844});
    await go('ai-hub');
    const scenes=await p.locator('.ai-hubgrid .mx-signal').evaluateAll(els=>els.map(el=>el.dataset.scene));
    assert.equal(new Set(scenes).size,15);
    let total=0;
    for (const page of ['learn-data-centers','learn-cooling','learn-siting','learn-chips','learn-power','learn-training','learn-answering','learn-energy-per-answer','history']) {
      await go(page);
      for (const opener of await p.locator('.mx-open-figure').all()) {
        await opener.click();
        const read=p.locator('.mx-figure-read');
        const first=await read.innerText();
        assert(first.trim().length);
        await p.keyboard.press('ArrowRight');
        assert.notEqual(await read.innerText(),first);
        await p.keyboard.press('ArrowLeft');
        assert.equal(await read.innerText(),first);
        await p.keyboard.press('Escape');
        await read.waitFor({state:'detached'});
        total++;
      }
    }
    assert.equal(total,10);
    console.log('PASS 15 AI Hub scenes, 10 interactive teaching diagrams');
    assert.deepEqual(errors,[]);
    console.log('PASS reduced motion, responsive grids, 15 distinct illustrations');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
