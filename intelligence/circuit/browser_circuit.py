"""Read-only Circuit smoke tests. Uses isolated pages and private browser storage."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect


def check(browser, base, width, height, reduced, fallback):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=width < 600, is_mobile=width < 600,
                            reduced_motion="reduce" if reduced else "no-preference")
    errors = []
    page.on("pageerror", lambda msg: errors.append(str(msg)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    if fallback:
        page.add_init_script("window.WebGL2RenderingContext=undefined")
    get = lambda key: page.locator("#ct-" + key)

    def press(selector):
        item = page.locator(selector)
        if width < 600:
            item.tap()
        else:
            item.click()

    def open_page(extra=""):
        page.goto(base + "/studio/circuit.html" + extra, wait_until="domcontentloaded")
        page.locator(".ct-plan" if fallback else ".ct-rendered").first.wait_for(timeout=20000)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        expect(get("labels").locator("button")).to_have_count(12)

    open_page()
    expect(get("result")).to_have_text("Within model limits")
    expect(page.locator(".odc-cut h2")).to_have_text("From fuel to AC")
    assert get('motion').is_disabled() == reduced
    if not fallback:
        assert get("scene").evaluate("c=>c.width>0&&c.height>0")
        for action in ("plan","in","left","out","home"):
            press('[data-view="'+action+'"]')
    for k, n in (("heat",3),("data",3),("power",5)):
        press('[data-mode="'+k+'"]')
        expect(get("route").locator("button")).to_have_count(n)
        for i in range(n):
            item = get("route").locator("button").nth(i)
            item.focus()
            item.press("Enter")
            expect(item).to_be_focused()
            expect(item).to_have_attribute("aria-pressed","true")
    if not reduced:
        press("#ct-run")
        expect(get("run")).to_have_text("Pause trace")
        press("#ct-motion")
        expect(get("run")).not_to_have_text("Pause trace")
        press("#ct-motion")
    press('[data-tab="build"]')
    press('#ct-empty')
    expect(get("issues")).to_contain_text("Add a server hall")
    press("#ct-undo")
    press("#ct-redo")
    press("#ct-undo")
    press('[data-k="cool"]')
    get("labels").locator("button").nth(4).press("Enter")
    expect(get("pad")).to_contain_text("Cooling")
    press("#ct-move")
    get("labels").locator("button").nth(8).press("Enter")
    expect(get("pad")).to_contain_text("Pad 09")
    press("#ct-remove")
    press('[data-tab="test"]')
    press("#ct-pin")
    get("load").press("ArrowLeft")
    expect(get("delta")).to_contain_text("From baseline")
    get("load").press("ArrowRight")
    press("#ct-apply")
    pin = page.evaluate("odcWorkbench.get().scenario")
    assert pin["target_mw"] == 1.92 and pin["utilization"] == 75, pin
    for i in range(3):
        get("labs").locator("button").nth(i).click()
        expect(get("objective")).to_be_visible()
        if i == 2:
            get("cooling").select_option("liquid")
        else:
            press('[data-tab="build"]')
            for k, idx in ([("gen",4),("cool",8)] if i == 0 else [("cool",4)]):
                press('[data-k="'+k+'"]')
                get("labels").locator("button").nth(idx).press("Enter")
        expect(get("objective")).to_contain_text("Complete")
        press("#ct-objective button")
    press("#ct-project")
    for button in ("export","csv"):
        with page.expect_download() as dl:
            press("#ct-" + button)
        path = Path(dl.value.path())
        assert path.stat().st_size > 100
    get("files").press("Escape")
    before = page.evaluate("localStorage.getItem('odc.circuit.layout.1')")
    open_page("?site=microsoft-fairwater-wisconsin&focus=cool&kw=48&racks=10&load=82")
    expect(get("handoff")).to_contain_text("Fairwater")
    expect(get("name")).to_contain_text("Heat rejection")
    press('[data-tab="test"]')
    expect(get("kw")).to_have_value("48")
    get("kw").press("ArrowRight")
    assert before == page.evaluate("localStorage.getItem('odc.circuit.layout.1')")
    page.emulate_media(media="print")
    expect(get("summary")).to_contain_text("49 kW")
    assert not errors,errors
    print("PASS",width,height,"3D" if not fallback else "plan","reduced" if reduced else "motion",flush=True)
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("base")
    cli.add_argument("--channel", default="msedge")
    args = cli.parse_args()
    assert urlsplit(args.base).scheme in ("http","https")
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=args.channel, headless=True, args=["--enable-unsafe-swiftshader"])
        for profile in ((1440,900,False,False),(1280,712,True,False),(390,844,False,False),(320,680,True,True)):
            check(browser,args.base.rstrip("/"),*profile)
        browser.close()
