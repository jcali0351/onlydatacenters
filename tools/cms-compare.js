/* Only Data Centers: compare -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-compare.js")).text())
   Adds cms/compare.js and cms/compare.css to the template as the CMP block (the Add to shortlist button on site pages,
   the shortlist bar, the comparison table), the compare page, and writes the menu and footer (as the other installers do).
   The table shows operator, location, power where a figure is reported, status and sources. It does not show price,
   availability or capacity the catalogue does not contain. compare.js also rewrites the page lead, so this page text
   stays in step with that. */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-CMP]", m); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.siteId; if (!sid) throw new Error("set ODC.siteId");
  const TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });

  // 1. template blocks
  const block = (live, name, body) => {
    const re = new RegExp("/\\* " + name + "-START \\*/[\\s\\S]*?/\\* " + name + "-END \\*/");
    const b = "/* " + name + "-START */\n" + body + "\n/* " + name + "-END */";
    return re.test(live) ? live.replace(re, () => b) : live.trimEnd() + "\n" + b + "\n";
  };
  for (const path of ["site.js", "style.css"]) {
    let live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const ext = path === "site.js" ? "js" : "css";
    live = block(live, "CMP", await (await raw("cms/compare." + ext)).text());
    if (/BRAND-START/.test(live)) live = block(live, "BRAND", await (await raw("cms/brand." + ext)).text());
    await put(path, live);
  }
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: [...new Set((st.extra_hosts || []).concat(["raw.githubusercontent.com"]))], report_only: !!st.report_only });
  say("template blocks and security");

  // 2. the page
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  async function page(slug, title, html, seoTitle, seoDesc) {
    let id = P[slug], isNew = !id;
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title, blocks: [nb("html", { html })], in_menu: false, seo_title: seoTitle + " | Only Data Centers", seo_description: seoDesc });
  }
  await page("compare", "Compare data centers",
    '<p class="dc-kicker">Compare</p><h1>Compare data centers side by side</h1><p class="dc-lead">Add up to four facilities to a shortlist kept in this browser, then line them up here. The table shows the operator, the location, power where a figure is reported, the status and the sources. Anything this catalogue does not report is marked unknown.</p><div class="dc-compare"></div>',
    "Compare data centers side by side", "Shortlist up to four data centers and compare operator, location, reported power, status and sources. Missing figures are marked unknown.");
  say("page: compare");

  // 3. menu and footer (keep in step with cms-build.js, cms-ai.js and cms-pipeline.js)
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header.links = L([["Home", "index"], ["Map", "map"], ["AI campuses", "ai"], ["Pipeline", "pipeline"], ["News", "news"], ["AI hub", "ai-hub"], ["Places", "places"], ["Contact", "contact"]]);
  ch.footer.columns = [{ heading: "Explore", links: L([["Map", "map"], ["Directory", "directory"], ["AI campuses", "ai"], ["From space", "satellite"], ["Pipeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"]]) },
    { heading: "The AI hub", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["History", "history"], ["The debate", "debate"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"], ["Glossary", "glossary"]]) },
    { heading: "Learn", links: L([["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["What runs here?", "what-runs-here"], ["Noise and heat", "neighbors"], ["Careers", "careers"]]) },
    { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Sources", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) }];
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("menu and footer");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: compare" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
