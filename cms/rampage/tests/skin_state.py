"""Offline GAME-002 smoke check. Run python -B cms/rampage/tests/skin_state.py."""
import re
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from visual import ORIGIN, TYPES, assets, blob, digest

# All render, break and reset operations within a test run in the same browser task,
# so animation, NPCs, and delayed physics cannot race an ownership assertion.
CHECK = """() => {
    const d = window.__demo, {cam, C, S} = d;
    const assert = (ok, why) => { if (!ok) throw Error(why); };
    const results = [];
    function instances(name) {
        const m = cam.parent.getObjectByName("Town/" + name);
        assert(m?.isInstancedMesh, "Missing detail mesh " + name);
        assert(m.visible === (m.count > 0), "Incorrect visibility " + name);
        const out = [];
        for (let i=0; i<m.count; i++) {
            out.push(Array.from(m.instanceMatrix.array.slice(i*16, i*16+16)));
        }
        return out;
    }
    const original = cam.lookAt;
    function check(label, name, owner, center) {
        const [x,y,z] = center;
        cam.lookAt = () => {
            cam.position.set(x+9, y+4, z+10);
            original.call(cam, x,y,z);
        };
        d.step(.001);
        const before = instances(name);
        const i = before.findIndex(m => Math.hypot(m[12]-x,m[13]-y,m[14]-z) < .025);
        assert(i >= 0, label + ": no instance near " + center);
        const id = C.indexOf(owner);
        assert(id >= 0 && owner.alive, label + ": missing owner");
        d.breakChunk(id);
        d.step(.001);
        const broken = instances(name);
        const expected = before.filter((_,j) => j!==i);
        assert(!owner.alive, label + ": supporting chunk still present");
        assert(JSON.stringify(broken) === JSON.stringify(expected),
            label + ": expected only this instance removed, counts " + [before.length,broken.length]);
        d.start("free"); // game's own reset and restart path
        d.step(.001);
        const restored = instances(name);
        assert(owner.alive && JSON.stringify(restored) === JSON.stringify(before),
            label + ": original transforms not restored");
        results.push({label, name, id, counts:[before.length,broken.length,restored.length]});
    }
    try {
        const h = S.find(s=>s.type==="house");
        const house = h.ids.map(i=>C[i]);
        const door = house.filter(c=>c.color===0x5b2f1f && (c.z-h.z)*h.face>0);
        const [base,upper] = door;
        const entry = [base.x,base.y-base.sy/2+1.17,base.z+h.face*.195];
        check("lower door support", "Entry", base, entry);
        check("upper door support", "Entry", upper, entry);
        const glass = house.find(c=>c.kind===4 && c.sz===.24 && (c.z-h.z)*h.face>0);
        check("house window", h.ids[0]%3?"Bay":"Sash", glass, [glass.x,glass.y,glass.z+h.face*.251]);
        const roof = house.filter(c=>c.kind===3 && (c.rx||c.rz));
        const peak = Math.max(...roof.map(c=>c.y));
        const ridge = roof.find(c=>c.y===peak && (c.rz ? c.x-h.x : c.z-h.z)>0);
        const top = house.some(c=>c.kind===4 && c.y>3)?5.92:3.22;
        const y = top + (peak-top-.07)*1.2 + .15;
        check("ridge cap", "Cap", ridge, ridge.rz ? [h.x-.245,y,ridge.z] : [ridge.x,y,h.z-.245]);
        const store = S.find(s=>s.name==="Grocery");
        const shop = store.ids.map(i=>C[i]);
        const side = -Math.sign(shop.find(c=>c.color===0x5b2f1f).z-store.z);
        const wall = shop.filter(c=>c.sx===.24 && (c.x-store.x)*side>0);
        const above = wall.find(c=>c.z>store.z && c.y>4.5);
        const below = wall.find(c=>c.y<1.4 && c.z<store.z && c.z>store.z-2);
        const stair = [above.x+side*.122,3.42,store.z];
        check("fire escape upper mount", "Escape", above, stair);
        check("fire escape lower mount", "Escape", below, stair);
        assert(C.every(c=>c.alive) && d.state.score===0 && d.state.run, "Reset incomplete");
        assert(!d.renderer.getContext().isContextLost(), "WebGL lost");
        return results;
    } finally { cam.lookAt = original; }
}"""


def verify(browser, files, width, height, touch):
    context = browser.new_context(offline=True, service_workers="block", has_touch=touch,
                                  is_mobile=touch, viewport={"width":width, "height":height})
    errors = []

    def route(r):
        key = urlsplit(r.request.url).path.removeprefix("/studio/")
        if r.request.method != "GET" or not r.request.url.startswith(ORIGIN + "/studio/") or ".." in key:
            errors.append("unexpected request " + key)
            return r.abort()
        if key == "favicon.svg":
            return r.fulfill(status=204, body="")
        if key not in files and re.fullmatch(r"cast/[\w.-]+\.(glb|jpg|hdr)",key):
            files[key] = blob("cms/" + key)
        if key not in files:
            errors.append("unexpected asset " + key)
            return r.abort()
        return r.fulfill(body=files[key], content_type=TYPES[key.split(".")[-1]])

    try:
        context.route("**/*", route)
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda r: errors.append("request failed " + r.url))
        page.on("console", lambda m: errors.append(m.text[:300]) if m.type=="error" else None)
        page.goto(ORIGIN + "/studio/rampage.html")
        page.wait_for_function('()=>document.body.dataset.ready==="1" && __demo.cam.parent.environment')
        for selector in ["#oBlood", "#oSound", '[data-mode="free"]']:
            el = page.locator(selector)
            el.tap() if touch else el.click()
        page.wait_for_function('()=>__demo.state.run && __demo.state.mode==="free"')
        results = page.evaluate(CHECK)
        assert not errors, errors
        for r in results:
            print(width, r["label"], r["name"], "owner", r["id"], "counts", r["counts"])
    finally:
        context.close()


if __name__ == "__main__":
    files = assets("after")
    for key in ("rampage.js", "cast/town-facades.glb"):
        print(key, digest(files[key]))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True, args=["--mute-audio",
            "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"])
        try:
            verify(browser, files, 1440, 900, False)
            verify(browser, files, 390, 844, True)
        finally:
            browser.close()
