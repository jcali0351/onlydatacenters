/* ODC Matrix: text updates for the pages, in the Tenshi CMS (site 218).
   Applies cms/copy.json: for each page [old text, new text] pairs and, where given, a new search title or description; the same
   kind of pairs for site.js and for the data files listed under "files"; and the 14 language files from data/site/i18n.
   Run in a tab signed in to the CMS (cms.tenshisystems.com):
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", dry: true };
     eval(await (await fetch(ODC.raw + "tools/cms-copy.js")).text())
   dry: true only reports. Run it again with dry: false to save, and deploy: true to publish the CMS build once at the end.
   Everything is read and worked out before the first write. If one old text is not where it should be (someone has edited
   that page since), it stops and changes nothing. Running it twice is safe: text that is already new is left alone.
   What was there before is kept in ODC_BEFORE until the tab is closed. */
(async () => {
  const O = Object.assign({ dry: true, deploy: false, siteId: 218 }, window.ODC || {});
  if (!O.raw) throw new Error("set ODC.raw to the raw.githubusercontent.com commit URL");
  const LOG = (window.ODC_LOG = []), TPL = "only-data-centers";
  window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-COPY]", m); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const call = async (method, url, body) => {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, method === "GET" ? { cache: "no-store" } : { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) return r.text();
      if (r.status !== 429 && r.status < 500) throw new Error(method + " " + url + " " + r.status + " " + (await r.text()).slice(0, 200));
      await sleep(2000 * (i + 1));
    }
    throw new Error(method + " " + url + " failed");
  };
  const get = (url) => call("GET", url);

  // The CMS may hold an apostrophe or a © as a character or as its code
  const FORMS = [(s) => s, (s) => s.replace(/&copy;/g, "©"), (s) => s.replace(/'/g, "&#39;"), (s) => s.replace(/&amp;/g, "&")];
  const missing = [];
  function swap(text, pairs, where) {
    let n = 0;
    for (const [a, b] of pairs) {
      const forms = FORMS.map((f) => [f(a), f(b)]);
      if (forms.some(([x, y]) => y.includes(x) && text.includes(y))) continue;        // done already, and the new text holds the old
      const hit = forms.find(([x]) => text.includes(x));
      if (hit) { text = text.split(hit[0]).join(hit[1]); n++; }
      else if (!forms.some(([, y]) => text.includes(y))) missing.push(where + ": " + a.slice(0, 90));
    }
    return [text, n];
  }

  // 1. Read everything and work out every change
  const C = JSON.parse(await get(O.raw + "cms/copy.json"));
  const ids = {};
  (await get("/sites/" + O.siteId + "/pages")).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { ids[s || "index"] = +id; return ""; });
  const lost = Object.keys(C.pages).filter((s) => !ids[s]);
  if (lost.length) throw new Error("pages not found: " + lost.join(", ") + "; nothing was changed");
  const pages = [], files = [];
  for (const [slug, p] of Object.entries(C.pages)) {
    const el = new DOMParser().parseFromString(await get("/sites/" + O.siteId + "/builder/" + ids[slug]), "text/html").querySelector("#builder-data");
    if (!el) throw new Error("no builder data for " + slug + "; nothing was changed");
    const bd = JSON.parse(el.textContent), blocks = bd.blocks || (bd.page || {}).blocks;
    if (!blocks || !blocks.length) throw new Error("no blocks for " + slug + "; nothing was changed");
    const before = JSON.stringify(blocks), spots = [];
    (function walk(o) { for (const k of Object.keys(o)) { if (typeof o[k] === "string") { if (k !== "id" && k !== "type") spots.push([o, k]); } else if (o[k] && typeof o[k] === "object") walk(o[k]); } })(blocks);
    // The text sits in many places (HTML blocks, cards, columns): join it all, change it, and put each piece back
    const CUT = "\u0000", [text, n] = swap(spots.map(([o, k]) => o[k]).join(CUT), p.text, slug), parts = text.split(CUT);
    if (parts.length !== spots.length) throw new Error(slug + ": the blocks do not add up; nothing was changed");
    spots.forEach(([o, k], i) => { o[k] = parts[i]; });
    const body = {};
    if (n) body.blocks = blocks;
    if (p.title) body.seo_title = p.title;
    if (p.description) body.seo_description = p.description;
    if (Object.keys(body).length) pages.push({ slug, id: ids[slug], n, body, before });
  }
  const live = (path) => get("/t/" + TPL + "/" + path);
  for (const [path, pairs] of [["site.js", C["site.js"]], ...Object.entries(C.files || {})]) {
    const before = await live(path), [text, n] = swap(before, pairs, path);
    if (path.endsWith(".json")) JSON.parse(text);
    if (n) files.push({ path, n, text, before });
  }
  for (const c of ["es", "zh", "hi", "ar", "pt", "fr", "ru", "ja", "de", "ko", "id", "it", "nl", "sv"]) {
    const path = "dc/i18n/" + c + ".json", text = await get(O.raw + "data/site/i18n/" + c + ".json"), before = await live(path);
    JSON.parse(text);
    if (text.trim() !== before.trim()) files.push({ path, n: 1, text, before });
  }
  if (missing.length) throw new Error("nothing was changed. Not found:\n" + missing.join("\n"));
  say(pages.length + " pages to save (" + pages.reduce((s, p) => s + p.n, 0) + " text changes), " + files.length + " files (" + files.map((f) => f.path).join(", ") + ")");
  if (O.dry) { say("dry run: nothing was changed"); window.ODC_DONE = true; return; }

  // 2. Save: files first, so the scripts and languages are ready for the new text
  window.ODC_BEFORE = { pages: pages.map((p) => ({ slug: p.slug, id: p.id, blocks: JSON.parse(p.before) })), files: files.map((f) => ({ path: f.path, text: f.before })) };
  for (const f of files) await call("PUT", "/api/templates/" + TPL + "/file", { path: f.path, text: f.text });
  say("saved " + files.length + " files");
  for (const p of pages) await call("PATCH", "/api/pages/" + p.id, p.body);
  say("saved " + pages.length + " pages");
  if (O.deploy) {
    const d = JSON.parse(await call("POST", "/api/sites/" + O.siteId + "/deploy", { note: "ODC Matrix: page text" }));
    say("deployed: " + (d.build && d.build.status) + " " + (d.url || ""));
  }
  say("DONE");
  window.ODC_DONE = true;
})().catch((e) => {
  (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message);
  console.error("[ODC-COPY] STOPPED:", e);
  window.ODC_DONE = true;
});
