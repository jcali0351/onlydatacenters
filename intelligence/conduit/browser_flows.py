"""Exercise the assembled application in a fresh, disposable browser context."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import runpy

from playwright.sync_api import sync_playwright, expect

DESTINATIONS = runpy.run_path(str(Path(__file__).with_name('registry.py')))['ROUTES']


def audit(browser, origin, width, height):
    context = browser.new_context(viewport=dict(width=width, height=height))
    context.route("https://www.googletagmanager.com/**",
                  lambda route: route.fulfill(body="", content_type="text/javascript"))
    page = context.new_page()
    page.set_default_timeout(12500)
    requests = Counter()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:145]) if m.type=="error" else None)
    page.on("request", lambda q: requests.update([urlsplit(q.url).path]))
    page.on("response", lambda r: errors.append((r.status,urlsplit(r.url).path)) if r.status>=400 else None)
    phone = width < 921
    result = {"width":width, "lab_inputs":{}, "queries":[], "errors":errors}

    def go(path):
        assert page.goto(origin+path,wait_until="domcontentloaded",timeout=30000).status==200
        page.wait_for_selector('#odc-busbar [data-reading=facilities]',state='attached')
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(320)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), path

    def inputs(selector, **values):
        for field, value in values.items():
            expect(page.locator("#"+field)).to_have_value(str(value))
        result["lab_inputs"][selector] = values

    go("/tools.html")
    expect(page.locator("[data-audio-switch]")).to_have_text("Audio: Off")
    keys = {"odc.arcade.layout.v1:scratch":"arcade sentinel","odc.matrix.study.v1":"studio sentinel"}
    page.evaluate("entries=>Object.entries(entries).forEach(([k,v])=>localStorage.setItem(k,v))",keys)
    if phone:
        page.locator(".odc-settings").click()
    page.locator('[data-lens-value=engineer]').click()
    page.locator('[data-motion-switch]').click()
    expect(page.locator('[data-motion-switch]')).to_have_text("Motion: Off")
    assert page.locator('[data-motion-switch]').get_attribute('aria-pressed') is None
    if phone:
        page.keyboard.press("Escape")
    page.locator('[data-theme-switch]').click()
    go("/tech/hardware")
    assert page.evaluate("""()=>document.documentElement.dataset.lens==='engineer'
        &&document.documentElement.dataset.motion==='off'&&document.documentElement.dataset.theme==='light'""")
    assert requests['/api/v1/intelligence/pulse']==1, requests
    page.evaluate("""()=>{const key='odc_pulse_v1',s=JSON.parse(sessionStorage[key]);
        s.at=Date.now()-61000;sessionStorage.setItem(key,JSON.stringify(s))}""")
    go("/tools.html")
    assert requests['/api/v1/intelligence/pulse']==2
    page.keyboard.press("Control+k")
    expect(page.locator("#odc-console")).to_be_visible()
    expect(page.locator("#odc-results a")).to_have_count(1 + len(DESTINATIONS))  # Includes Home
    expect(page.locator('#odc-results a[href="/manufacturing.html"]')).to_have_count(1)
    assert page.evaluate("document.getElementById('odc-console').matches(':modal')")
    for term, path in (("Fairwater","/intel/globe?id="),("Ubiquiti","/tech/vendors/"),
                       ("VR200","/tech/hardware/"),("from orbit","/forum#"),("800V","/tech/catalog?id="),
                       ("Construction Project Engineer","/jobs/?q=")):
        page.fill("#odc-q",term)
        expect(page.locator('#odc-results a[href^="'+path+'"]').first).to_be_visible()
        assert not re.search(r'\b(pdb|nets|ix|peeringdb)\b',page.locator("#odc-results").inner_text(),re.I)
        result["queries"].append(term)
    for token in ("pdb", "ix", "nets"):
        page.fill("#odc-q",token)
        expect(page.locator("#odc-results a")).to_have_count(0)
    for p in ("/api/v1/intelligence/globe/points","/api/v1/jobs","/api/v1/forum/topics"):
        assert requests[p]==1, requests
    page.keyboard.press("Escape")
    for combo,term,answer,path,expected in (
        ("/","227 kw at 800v","283.75 A DC","/sim/800v-sst",dict(kw=227)),
        ("Control+k","100 mw at pue 1.25","125.0 MW utility meter demand","/tools/impact",dict(mw=100,pue=1.25,util=100)),
        ("Meta+k","83 km fiber","0.406 ms one-way / 0.813 ms RTT","/sim/scale-across",dict(km=83,spans=2))):
        page.evaluate("document.activeElement.blur()")
        page.keyboard.press(combo)
        page.fill("#odc-q",term)
        expect(page.locator("#odc-results strong")).to_have_text(answer)
        page.press("#odc-q","Enter")
        page.wait_for_url("**"+path+"?*")
        inputs(term,**expected)
    go("/tech/hardware")
    page.fill("#lookup8","VR200")
    page.locator('[data-workbench=vr200-nvl72]').click()
    go("/tools/bom-studio")
    page.locator(".odc-load button").click()
    qty=page.locator('[data-qty]')
    qty.fill("3")
    qty.press("Tab")
    page.locator("#pin-bom8").click()
    go("/tools/rack-lab")
    page.locator(".odc-load button").click()
    inputs("rack",kw=227,racks=3)
    page.locator("#pin-rack").click()
    assert page.evaluate("odcWorkbench.get().scenario.target_mw") == .681
    go("/chips.html")
    expect(page.locator(".odc-dock-summary")).to_be_visible()
    if phone:
        page.locator(".odc-dock-summary").click()
    expect(page.locator(".odc-dock-actions")).to_be_visible()
    assert page.locator('.odc-dock-summary').evaluate("""e=>{
      const a=e.querySelector('b').getBoundingClientRect(),b=e.querySelector('span').getBoundingClientRect();
      return b.left>=a.right && b.width>0 && e.scrollWidth<=e.clientWidth+1}""")
    for path, expected in (
        ("/tools/fiscal-ledger",dict(it_mw=.681,pue=1.1,utilization=80)),
        ("/tools/permit-physics",dict(it_mw=.681,pue=1.1)),
        ("/legal/global-compliance",dict(it_kw=681)),
        ("/sim/800v-sst",dict(kw=227,reference="vr200-nvl72"))):
        go(path)
        page.locator(".odc-load button").click()
        inputs(path,**expected)
    go("/twin")
    page.fill("#query","Fairwater")
    page.locator("aside button").filter(has_text="Microsoft Fairwater").first.click()
    page.locator("#focus .odc-pin").click()
    active=page.evaluate("odcWorkbench.get().site")
    go("/sim/scale-across")
    page.locator(".odc-load button").click()
    expect(page.locator("#from")).to_have_value(re.compile(re.escape(active["name"])))
    if phone:
        page.locator(".odc-dock-summary").click()
    page.locator(".odc-dock-actions button").click()
    expect(page.locator("#odc-dock")).to_be_hidden()
    assert page.evaluate("entries=>Object.entries(entries).every(([k,v])=>localStorage.getItem(k)===v)",keys)
    assert not page.evaluate("Array.from(document.querySelectorAll('video')).some(v=>!v.paused)")
    result.update(site=active["facility_id"],studio_keys_untouched=True)
    context.close()
    assert not errors,errors
    return result


def audit_media(browser, origin, width, height):
    """Check the real files and the in-view logic. Never bypass browser playback policy."""
    pages = ["/", "/forum", "/tech/hardware", "/tech/vendors", "/tools/bom-studio",
             "/live/grid", "/tools.html", "/sim/800v-sst", "/sim/scale-across",
             "/ai-hub.html", "/studio/", "/jobs/", "/tech/catalog", "/ai.html",
             "/tech/stack", "/legal/covenants", "/legal/global-compliance", "/learn-cooling.html"]
    context = browser.new_context(viewport={"width":width,"height":height})
    context.route("https://www.googletagmanager.com/**",
                  lambda r: r.fulfill(body="",content_type="text/javascript"))
    page = context.new_page()
    page.set_default_timeout(14000)
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:155]) if m.type=="error" else None)
    page.on("request", lambda q: requests.append(urlsplit(q.url).path) if ".mp4" in q.url else None)
    page.on("response", lambda r: errors.append((r.status,urlsplit(r.url).path)) if r.status>=400 else None)
    def visit(path):
        assert page.goto(origin+path,wait_until="domcontentloaded",timeout=30000).status==200
        clip=page.locator(".mx-film video,.odc-video video,.odc-forum-film video,.odc-film video").first
        clip.wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(440)
        clip.evaluate("v=>v.scrollIntoView({block:'center',behavior:'instant'})")
        assert clip.evaluate("""async v=>{
          const img=new Image(); img.src=v.poster; await img.decode();
          return img.naturalWidth>0 && v.muted && v.loop && v.playsInline && v.preload==='none'
            && v.poster.split('?')[0].endsWith('.webp');
        }"""), path
        play=page.locator(".mx-play,.odc-play,.of-play").first
        expect(play).to_be_visible()
        return clip,play

    def rolling(clip):
        page.wait_for_function("v=>v.readyState>=2 && !v.paused && v.currentTime>.025",
                               arg=clip.element_handle())
    count=0
    for path in pages:
        clip,play=visit(path)
        rolling(clip)
        expect(play).to_have_attribute("aria-label",re.compile("Pause"))
        play.click()
        expect(play).to_have_attribute("aria-label",re.compile("Play"))
        assert clip.evaluate("v=>v.paused"),path
        play.click()
        expect(play).to_have_attribute("aria-label",re.compile("Pause"))
        rolling(clip)
        if path not in ["/tech/hardware","/tech/vendors"]:
            continue
        select=page.locator(".odc-video select")
        items=select.locator("option").evaluate_all("a=>a.map(x=>x.value)")
        assert len([n for n in items if not n.startswith("tour-")])>=12
        for key in items:
            select.select_option(key)
            clip.evaluate("v=>v.scrollIntoView({block:'center',behavior:'instant'})")
            rolling(clip)
            is_tour=key.startswith("tour-")
            stem=key+(("-tall" if width/height<=.8 else "-wide") if is_tour else "")
            assert clip.evaluate("""(v,n)=>v.currentSrc.endsWith('/'+n+'.mp4')&&v.poster.endsWith('/'+n+'.webp') &&
                v.duration===(n.startsWith('tour-')?24:8)""",stem), (path,key)
            if is_tour:
                chapters=page.locator(".odc-chapters button")
                expect(chapters).to_have_count(3)
                chapters.nth(2).click()
                page.wait_for_function("v=>v.currentTime>=16",arg=clip.element_handle())
            count+=1
        if path=="/tech/hardware":
            page.evaluate("scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
            page.wait_for_function("v=>v.getBoundingClientRect().bottom<0 && v.paused",arg=clip.element_handle())
            clip.evaluate("v=>v.scrollIntoView({block:'center',behavior:'instant'})")
            rolling(clip)
            page.evaluate("odcPreferences.set('motion','off')")
            assert clip.evaluate("v=>v.paused")
            page.evaluate("odcPreferences.set('motion','on')")
            rolling(clip)
            play.click()
            page.evaluate("navigator.connection?.dispatchEvent(new Event('change'))")
            assert clip.evaluate("v=>v.paused")
    for mode in ("reduce","off","save"):
        page.emulate_media(reduced_motion="reduce" if mode=="reduce" else "no-preference")
        page.evaluate("m=>odcPreferences.set('motion',m)", "off" if mode=="off" else "on")
        if mode=="save":
            page.add_init_script("Object.defineProperty(navigator.connection,'saveData',{value:true})")
        page.goto("about:blank")
        requests.clear()
        for path in ["/","/forum","/tech/hardware","/tech/vendors","/tools.html","/learn-cooling.html"]:
            clip,_=visit(path)
            page.wait_for_timeout(225)
            assert clip.evaluate("v=>v.paused"),(mode,path)
            assert not requests,(mode,path,requests)
    context.close()
    assert not errors,errors
    return {"width":width,"pages":len(pages),"selector_playbacks":count,"poster_checks":18,"errors":errors}


if __name__=="__main__":
    parser=ArgumentParser()
    parser.add_argument("origin")
    parser.add_argument("output",type=Path)
    parser.add_argument("--media",action="store_true",help="Also check videos, chapters and motion preferences")
    args=parser.parse_args()
    assert urlsplit(args.origin).hostname in ("127.0.0.1","localhost","::1")
    results=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="msedge",headless=True)
        for w,h in [(1440,900),(1280,712),(390,844)]:
            results.append(audit(browser,args.origin.rstrip("/"),w,h))
            if args.media:
                results[-1]["media"]=audit_media(browser,args.origin.rstrip("/"),w,h)
            args.output.write_text(json.dumps(results,indent=2),encoding="utf-8")
            print(w,"passed search, quick calculation, sharing and local preferences")
        browser.close()
