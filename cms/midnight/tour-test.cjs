const {chromium} = require("playwright-core");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
(async()=>{
  const b = await chromium.launch({channel:"msedge",args:["--disable-background-networking"]});
  try {
    for (const width of [1440,390,320,768]) {
      const reduced = width===320 || width===768;
      const p = await b.newPage({viewport:{width,height:844},reducedMotion:reduced?"reduce":"no-preference"});
      const errors = [];
      p.on("pageerror",e=>errors.push(e.message));
      p.setDefaultTimeout(8000);
      await p.route(/^https?:/,r=>r.abort());
      await p.goto(pathToFileURL(path.resolve("sample/index.html")).href,{waitUntil:"load"});
      const video = p.locator(".mx-film video");
      await p.waitForFunction(()=>!document.querySelector(".mx-tour").hidden);
      if(reduced){
        assert.equal(await video.getAttribute("src"),null);
        await p.locator(".mx-play").click();
      }
      await p.waitForFunction(()=>document.querySelector(".mx-film video").currentTime>.1);
      const media = await video.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.muted]);
      assert.deepEqual(media,width/844<=.8?[720,1280,24,true]:[1920,1080,24,true]);
      await p.locator(".mx-play").click();
      assert.ok(await video.evaluate(v=>v.paused));
      for(const i of [2,0,1]) {
        await p.locator(".mx-track button").nth(i).click();
        await p.waitForFunction(i=>{const v=document.querySelector(".mx-film video");return !v.seeking&&Math.abs(v.currentTime-i*8-.55)<.15},i);
        assert.equal(await p.locator(".mx-track button").nth(i).getAttribute("aria-current"),"step");
        assert.ok(await video.evaluate(v=>v.paused));
      }
      assert.ok(await p.evaluate(()=>{
        const parts = Array.from(document.querySelectorAll(".mx-tour button")).map(el=>el.getBoundingClientRect());
        return parts.every((r,i)=>r.left>=0 && r.right<=innerWidth && (i===0||r.left>=parts[i-1].right-1))
          && document.querySelector(".mx-tour").getBoundingClientRect().top>document.querySelector(".hero .actions").getBoundingClientRect().bottom;
      }));
      await p.locator(".mx-play").click();
      await p.waitForFunction(()=>!document.querySelector(".mx-film video").paused);
      await p.evaluate(()=>scrollBy({top:innerHeight*1.5,behavior:"instant"}));
      await p.waitForFunction(()=>document.querySelector(".mx-film video").paused);
      console.log("PASS",width,media,"chapter selection, pause, resume, offscreen pause, no overlap",errors.filter(e=>/hero|film|tour/.test(e)));
      await p.close();
    }
  } finally {await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
