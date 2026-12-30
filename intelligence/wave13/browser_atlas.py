"""Read-only browser checks for an assembled ODC export, served over HTTP."""
import argparse
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright


def check(browser, base, w, h, reduced=False):
    page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=w < 600,
                            has_touch=w < 600, reduced_motion="reduce" if reduced else "no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    loc = lambda name: page.locator("#cv-" + name)
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
    def state():
        return parse_qs(urlsplit(page.url).query)
    def click(name):
        if w < 600:
            loc(name).tap()
        else:
            loc(name).click()

    page.goto(base + "/manufacturing.html", wait_until="domcontentloaded")
    expect(loc("near")).to_be_enabled(timeout=15000)
    expect(loc("km")).to_have_text("≈5,730 km")
    expect(loc("name")).to_have_text("Munters")
    expect(loc("results")).to_have_text("188 plants · 42 manufacturers · 32 countries")
    expect(page.locator('.odc-bank a[href="/manufacturing.html"]')).to_have_count(1)
    assert loc("globe").bounding_box()["height"] >= 300
    if w >= 1200:
        assert loc("near").bounding_box()["y"] + 46 <= h
    if reduced:
        expect(loc("pause")).to_be_hidden()
    else:
        click("pause")
        expect(loc("pause")).to_have_attribute("aria-label", "Resume globe motion")
        click("pause")
    for key in ("plus", "minus", "left", "right", "reset", "next", "prev"):
        click(key)
    assert state()["plant"] == ["munters-newmarket"]
    fits()
    loc("dest").fill("Hyperion")
    expect(loc("options").locator("li").first).to_contain_text("Meta Hyperion")
    if w < 600:
        loc("options").locator("li").first.tap()
    else:
        loc("dest").press("ArrowDown")
        loc("dest").press("Enter")
    expect(loc("dest")).to_have_value("Meta Hyperion")
    expect(loc("profile")).to_have_attribute("href","/data-center-meta-hyperion-richland-parish.html")
    assert state()["site"] == ["meta-hyperion"]
    click("near")
    expect(loc("sort")).to_have_value("distance")
    expect(loc("hint")).to_contain_text("Meta Hyperion")
    rows = page.locator("#cv-table tbody tr")
    expect(rows).to_have_count(10)
    click("more")
    expect(loc("page")).to_have_text("11–20 of 188")
    click("back")
    loc("strict").check()
    expect(loc("results")).to_contain_text("143 plants")
    loc("country").select_option("Ireland")
    expect(loc("results")).to_contain_text("1 country")
    loc("q").fill("xxxxxxxxx")
    expect(loc("results")).to_contain_text("No plants")
    click("clear")
    loc("maker").select_option("Vertiv")
    loc("family").select_option("Cooling")
    loc("q").fill("Johor")
    expect(rows).to_have_count(1)
    expect(loc("km")).to_have_text("Region only")
    expect(loc("vendor")).to_have_attribute("href","/tech/vendors/vertiv")
    expect(loc("equipment")).to_have_attribute("href","/tech/hardware/vertiv-xdu-1350#equipment-cutaway")
    expect(loc("builder")).to_have_attribute("href","/studio/circuit.html?focus=cool&site=meta-hyperion")
    assert state()["maker"] == ["vertiv"]
    page.reload(wait_until="domcontentloaded")
    expect(loc("near")).to_be_enabled()
    expect(loc("maker")).to_have_value("Vertiv")
    expect(loc("results")).to_contain_text("10 plants")
    expect(loc("km")).to_have_text("Region only")
    fits()
    click("clear")
    assert "maker" not in state()
    loc("status").select_option("planned")
    expect(loc("results")).to_contain_text("8 plants")
    rows.nth(1).locator("button").click()
    expect(loc("phase")).to_contain_text("Planned")
    saved = state()
    page.reload(wait_until="domcontentloaded")
    expect(loc("near")).to_be_enabled()
    assert saved == state()
    expect(loc("dest")).to_have_value("Meta Hyperion")
    expect(loc("phase")).to_contain_text("Planned")
    expect(page.locator(".cv-totals dd").first).to_have_text("188")
    page.emulate_media(media="print")
    expect(loc("km")).to_be_visible()
    expect(page.locator(".cv-actions")).to_be_hidden()
    assert not errors, errors
    print(w, h, "reduced" if reduced else "motion", "passed")
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("base")
    cli.add_argument("--channel", default="msedge")
    args = cli.parse_args()
    origin = args.base.rstrip("/")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        for profile in ((1440,900), (1280,712), (390,844), (320,680,True)):
            check(browser, origin, *profile)
        static = browser.new_page(java_script_enabled=False)
        static.goto(origin + "/manufacturing.html", wait_until="domcontentloaded")
        expect(static.locator(".cv-scroll tbody tr")).to_have_count(188)
        expect(static.locator(".cv-scroll tbody tr").first).to_be_visible()
        static.close()
        browser.close()
        print("No-script register passed")
