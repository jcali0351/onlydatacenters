/* Only Data Centers: inside a data center -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-inside.js")).text())
   Adds cms/inside.js and cms/inside.css to the template as the INSIDE block (anatomy, power-chain failure simulator, where
   the power goes), the inside page, and writes the menu and footer (as the other installers do). */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-INSIDE]", m); };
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
    live = block(live, "INSIDE", await (await raw("cms/inside." + ext)).text());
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
  await page("inside", "Inside a data center",
    '<p class="dc-kicker">The AI hub · How it works</p><h1>Inside a data center</h1><p class="dc-lead">Follow the power from the high-voltage grid to the AI chips and the heat back out to the sky, see how a well-built site survives failures without dropping a single server, and find out where every megawatt goes.</p>' +
    '<h2>The anatomy of an AI data center</h2><p>Ten stages, in the order power and heat pass through them. Click any stage, and switch between a plain-English and an engineer’s view.</p><div class="dc-anatomy"></div>' +
    '<h2>Fail it yourself: how sites stay up</h2><p>Serious data centers feed every server from two independent sides, A and B. Knock out utility feeds, batteries, generators or power strips and see when the server stays up, and when it finally goes down.</p><div class="dc-failsim"></div>' +
    '<h2>Move the air: hot and cold aisles</h2><p>Every watt a chip uses ends up as heat in the air, and the racks only stay cool if they breathe cold air rather than each other’s exhaust. Paint a data hall, then try the three layouts and the sliders to see why data halls are built in aisles and why the hot aisle gets walled in.</p><div class="dc-airflow"></div>' +
    '<h2>Where 100 megawatts goes</h2><p>Not all the power a data center draws reaches the chips: transformers, batteries, power supplies, fans and above all cooling take their share. Pick a size and a cooling method.</p><div class="dc-flow"></div>',
    "Inside a data center: power, cooling and how sites survive failures", "An interactive look inside an AI data center: from substation to GPU and cooling tower, a power-failure simulator, and where every megawatt goes.");
  say("page: inside");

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
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: inside a data center" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
