/* Only Data Centers: open data and embeds -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-data.js")).text())
   Adds cms/data.js and cms/data.css to the template as the DATA block (the embed builder), the Open data page, and writes the
   menu and footer (the same ones cms-build.js, cms-ai.js, cms-pipeline.js and cms-satellite.js write). The files themselves
   (downloads/ from tools/build_downloads.py, embed/map.html from cms/embed-map.html) go to the template folder by SSH. */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-DATA]", m); };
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
    live = block(live, "DATA", await (await raw("cms/data." + ext)).text());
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
  await page("data", "Open data",
    '<p class="dc-kicker">Open data</p><h1>Download the data, embed the maps</h1><p class="dc-lead">Everything we gather is free to reuse: the full catalogue of data center sites, the frontier AI campuses and what the biggest companies spend on them. Use it in your reporting, research or classroom, and credit the sources below.</p>' +
    '<h2>Downloads</h2><table class="dc-dl"><thead><tr><th>File</th><th>What is in it</th><th>Licence</th></tr></thead><tbody>' +
    '<tr><td><a href="downloads/data-centers.csv" download>data-centers.csv</a><small>about 1 MB</small><a href="downloads/data-centers.geojson" download>data-centers.geojson</a><small>about 2 MB, for maps</small></td><td>Every data center site in our catalogue: name, operator, location, country, state, county, nearest town, status, footprint, power where known, whether it is an AI campus, its page here and its OpenStreetMap records.</td><td>ODbL 1.0 (built from OpenStreetMap)</td></tr>' +
    '<tr><td><a href="downloads/ai-campuses.csv" download>ai-campuses.csv</a><small>about 30 KB</small></td><td>The frontier AI campuses: owners, users, power today and when finished, AI chips (as H100 equivalents), cost estimates, water, chips, investors, builders and energy partners.</td><td>CC BY 4.0 (Epoch AI)</td></tr>' +
    '<tr><td><a href="downloads/company-capital-spending.csv" download>company-capital-spending.csv</a><small>about 20 KB</small></td><td>Capital spending and revenue by fiscal year and by quarter for the public companies behind the biggest fleets, from their SEC filings.</td><td>Public domain (SEC EDGAR)</td></tr>' +
    '<tr><td><a href="downloads/README.txt">README.txt</a></td><td>What each file holds, its licence and how to credit it.</td><td></td></tr></tbody></table>' +
    '<h2>How to credit</h2><p>For the catalogue: <em>Only Data Centers; &copy; OpenStreetMap contributors; Epoch AI</em>, with a link to this page. The catalogue is offered under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">Open Database License</a>: if you publish a database made from it, share that database under the same licence. For the AI campuses: <em>Epoch AI, Frontier AI data centers</em> (<a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">CC BY 4.0</a>). Company figures come from public SEC filings.</p>' +
    '<h2>Embed a map</h2><p>Put a live map of data centers on your own website: the whole world, one country, a U.S. state or county, or one company’s sites. Every pin links to the site’s page here. Choose below, check the preview and copy the code.</p><div class="dc-embedder"></div>' +
    '<h2>Good to know</h2><ul><li>The files are rebuilt when the catalogue is, so check the date in README.txt.</li><li>Some sites are placed at their town or county because their exact address is not public; the files say which.</li><li>Power figures are only known for some sites, mostly the AI campuses.</li><li>The proposed-projects tracker is not offered as a download because it is built from publishers’ headlines; <a href="projects.html">read it here</a>.</li><li>Found a mistake? <a href="contact.html">Tell us</a>.</li></ul>',
    "Open data: download the data center catalogue and embed the maps", "Free downloads of the data center catalogue (CSV and GeoJSON), the frontier AI campuses and company capital spending, and live maps to embed on your site.");
  say("page: data");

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
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: open data" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
