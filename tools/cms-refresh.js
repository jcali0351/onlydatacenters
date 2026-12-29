/* ODC Matrix: refresh the template's code from a commit -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-refresh.js")).text())
   Rebuilds site.js and style.css as Atlas + cms/dc.* and then every labelled feature block from its cms/ file, in the order
   they already stand (blocks it doesn't know are kept as they are), then deploys. Pages, menus and data files are untouched:
   use it after changing only the cms/*.js or cms/*.css files. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-REFRESH]", m); };
  const TPL = "only-data-centers";
  const FILES = { AIHUB: "ai", PIPE: "pipeline", BRAND: "brand", PHOTO: "photos", SAT: "satellite", CO: "company", LOGO: "logos", DATA: "data", NEAR: "near", CALC: "calc", CMP: "compare", CITE: "cite", INSIDE: "inside", C3D: "campus3d", RMK: "remarkable", GLOSS: "gloss", AIR: "airflow", EXPL: "explore", GUIDE: "guide", WHY: "why", CMD: "command", I18N: "i18n", FAC: "facility" };
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2500 * (i + 1))); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  for (const [path, ext] of [["style.css", "css"], ["site.js", "js"]]) {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const atlas = await (await fetch("/t/atlas/" + path)).text();
    const parts = [atlas + "\n" + await raw("cms/dc." + ext)];
    for (const m of live.matchAll(/\/\* ([A-Z]{2,8})-START \*\/[\s\S]*?\/\* \1-END \*\//g)) {
      const name = m[1];
      parts.push(FILES[name] ? "/* " + name + "-START */\n" + await raw("cms/" + FILES[name] + "." + ext) + "\n/* " + name + "-END */" : m[0]);
    }
    // blocks this script knows that the template doesn't have yet are added at the end
    const have = new Set([...live.matchAll(/\/\* ([A-Z]{2,8})-START \*\//g)].map((m) => m[1]));
    for (const [name, file] of Object.entries(FILES)) if (!have.has(name)) parts.push("/* " + name + "-START */\n" + await raw("cms/" + file + "." + ext) + "\n/* " + name + "-END */");
    // the 3D builder's file may still carry the site's old name (Only Data Centers): it goes out as ODC Matrix
    const text = parts.join("\n").replaceAll("Only Data" + " Centers", "ODC Matrix").replaceAll("ONLY DATA" + " CENTERS", "ODC MATRIX") + "\n";
    await api("PUT", "/api/templates/" + TPL + "/file", { path, text });
    say(path + ": base + " + (parts.length - 1) + " blocks");
  }
  if (O.deploy) { const d = await api("POST", "/api/sites/" + O.siteId + "/deploy", { note: "ODC Matrix: code refresh" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
