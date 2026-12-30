/* ODC Matrix: the pipeline and the news -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-pipeline.js")).text())
   Adds cms/pipeline.js and cms/pipeline.css to the template as the PIPE block, the pipeline, news and projects pages, the latest
   news on the homepage, and the menu and footer (the same menu cms-build.js and cms-ai.js write). The news itself is read
   from GitHub (data/news/news.json, refreshed by .github/workflows/news.yml), so raw.githubusercontent.com is allowed. */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-PIPE]", m); };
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

  // 1. template block
  const block = (live, body) => live.replace(/\n?\/\* PIPE-START \*\/[\s\S]*?\/\* PIPE-END \*\/\n?/g, "\n").trimEnd() + "\n/* PIPE-START */\n" + body + "\n/* PIPE-END */\n";
  for (const [path, src] of [["site.js", "cms/pipeline.js"], ["style.css", "cms/pipeline.css"]]) {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    await put(path, block(live, await (await raw(src)).text()));
  }
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: [...new Set((st.extra_hosts || []).concat(["raw.githubusercontent.com"]))], report_only: !!st.report_only });
  say("template block and security");

  // 2. pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  async function page(slug, title, html, seoTitle, seoDesc) {
    let id = P[slug], isNew = !id;
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title, blocks: [nb("html", { html })], in_menu: false, seo_title: seoTitle + " | ODC Matrix", seo_description: seoDesc });
  }
  await page("pipeline", "Pipeline",
    '<p class="dc-kicker">What is being built</p><h1>The data center pipeline</h1><p class="dc-lead">The AI campuses still under construction or expanding, when their power is due to come online, and how much. Follow the votes, approvals and pauses in <a href="news.html">the news</a>.</p><div class="dc-pipeline"></div>',
    "The AI data center pipeline: what is being built and when", "Every AI data center campus under construction or expanding, on a timeline, with the power due online each quarter.");
  await page("news", "News",
    '<p class="dc-kicker">Updated daily</p><h1>Data center news</h1><p class="dc-lead">Headlines about data centers from around the world, sorted by what they are about: approvals, votes and hearings, opposition, pauses, power, water and new projects. Filter by U.S. state or company.</p><div class="dc-news"></div>',
    "Data center news: approvals, votes, power and water", "Daily data center headlines tagged by topic, state and company: approvals, local votes, moratoriums, power deals, water and new projects.");
  await page("projects", "Proposed projects",
    '<p class="dc-kicker">Updated daily</p><h1>Proposed data center projects</h1><p class="dc-lead">Where data centers are being proposed, debated, approved or paused across the United States, county by county, gathered from the news. Each place shows the companies, investment, power and land the headlines name, and the headlines themselves.</p><h2>By place</h2><div class="dc-projects"></div>',
    "Proposed data center projects in the U.S., county by county", "A daily map of proposed U.S. data center projects: approvals, votes, moratoriums and opposition by county, with the investment, power and acreage named in the news.");
  say("pages: pipeline, news, projects");

  // 3. the homepage: the latest news after the map
  const bd = new DOMParser().parseFromString(await (await fetch("/sites/" + sid + "/builder/" + P.index, { cache: "no-store" })).text(), "text/html");
  const blocks = JSON.parse((bd.querySelector("#builder-data") || {}).textContent || "{}").blocks || [];
  if (blocks.length && !JSON.stringify(blocks).includes("dc-newsbox")) {
    const i = blocks.findIndex((b) => b.type === "html" && /dc-map/.test((b.data || {}).html || ""));
    blocks.splice(i >= 0 ? i + 1 : blocks.length, 0, nb("html", { html: '<h2>The latest</h2><p>Approvals, votes, pauses, power deals and new projects, from today\'s headlines. <a href="pipeline.html">See what is being built →</a></p><div class="dc-newsbox"></div>' }));
    await api("PATCH", "/api/pages/" + P.index, { blocks });
    say("homepage: latest news");
  }

  // 4. menu and footer (keep in step with cms-build.js and cms-ai.js)
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header.links = L([["Home", "index"], ["Map", "map"], ["AI Campuses", "ai"], ["News", "news"], ["Places", "places"], ["AI Hub", "ai-hub"], ["About", "about"], ["Contact", "contact"]]);
  ch.footer.columns = [
    { heading: "Explore", links: L([["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Compare sites", "compare"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]) },
    { heading: "AI & Pipeline", links: L([["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]) },
    { heading: "Learn", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]) },
    { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) },
  ];
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("menu and footer");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "ODC Matrix: the pipeline and the news" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
