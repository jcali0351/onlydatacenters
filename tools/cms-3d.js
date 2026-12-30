/* ODC Matrix: the 3D campus builder -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-3d.js")).text())
   Uploads Three.js r160 (MIT, vendor/three.module.min.js and its licence) to the template's vendor/ folder, adds cms/campus3d.js
   and cms/campus3d.css as the C3D block (the builder, and a "Build it in 3D" link on AI campus pages), the campus-3d page, and
   writes the menu and footer (as the other installers do). */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-3D]", m); };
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
  // Load the character art only when a player starts engineer mode.
  await put("engineer-portrait.css", await (await raw("cms/engineer-portrait.css")).text());
  for (const path of ["site.js", "style.css"]) {
    let live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const ext = path === "site.js" ? "js" : "css";
    live = block(live, "C3D", await (await raw("cms/campus3d." + ext)).text());
    if (/BRAND-START/.test(live)) live = block(live, "BRAND", await (await raw("cms/brand." + ext)).text());
    await put(path, live);
  }
  for (const f of ["three.module.min.js", "three-LICENSE.txt"]) await put("vendor/" + f, await (await raw("vendor/" + f)).text());
  say("Three.js r160 in vendor/");
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: [...new Set((st.extra_hosts || []).concat(["raw.githubusercontent.com"]))], report_only: !!st.report_only });
  say("template blocks and security");

  // 2. the page
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  async function page(slug, title, html, seoTitle, seoDesc) {
    let id = P[slug], isNew = !id;
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title, blocks: [nb("html", { html })], in_menu: false, seo_title: seoTitle + " | ODC Matrix", seo_description: seoDesc });
  }
  await page("campus-3d", "3D campus builder",
    '<nav class="dc-crumbs"><a href="index.html">Home</a> / <a href="ai.html">AI Campuses</a> / 3D Campus Builder</nav>' +
    '<p class="dc-kicker">AI campuses · 3D</p><h1>Build a data center campus in 3D</h1><p class="dc-lead">Choose how much power the campus has, how many halls, how they are cooled and what the weather is doing. The campus takes shape in front of you: halls, rooftop cooling and its steam, a generator yard, a substation and the power line in. Click a hall to look inside.</p>' +
    '<div class="dc-campus3d"></div>' +
    '<p class="dc-small">Everything here is drawn by code from typical engineering figures (about 2.75 MW per backup generator, rooftop cooling sized to each hall’s load, PUE and water use by cooling method): an illustration of how the pieces scale, not the plan of any real site. On an AI campus page, <b>Build it in 3D</b> starts from that campus’s planned power.</p>',
    "Build a data center campus in 3D", "Generate a data center campus in 3D from its power, halls, cooling and weather: halls, cooling towers, generators and substation, with a look inside the halls.");
  say("page: campus-3d");

  // 3. menu and footer (keep in step with cms-build.js, cms/brand.js and cms-launch.js)
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header = Object.assign(ch.header || {}, { cta_text: "Find a Data Center", cta_link: "directory",
    links: L([["Map", "map"], ["AI Campuses", "ai"], ["News", "news"], ["Places", "places"], ["AI Hub", "ai-hub"], ["About", "about"]]) });
  ch.footer.columns = [
    { heading: "Explore", links: L([["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]) },
    { heading: "AI & Pipeline", links: L([["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]) },
    { heading: "Learn", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]) },
    { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Sources", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) }];
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("menu and footer");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "ODC Matrix: 3D campus builder" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
