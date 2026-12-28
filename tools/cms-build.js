/* Only Data Centers -> Tenshi CMS. Run in a tab signed in to the CMS (cms.tenshisystems.com):
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", deploy: true };   // add siteId once the site exists
     eval(await (await fetch(ODC.raw + "tools/cms-build.js")).text())
   Progress: window.ODC_LOG, window.ODC_DONE. Safe to run again: pages someone has edited in the CMS keep their text
   (refresh: true rewrites them). Options: dataOnly (template files only). */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false, leadFrom: 72 }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC]", m); };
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
  const raw = async (p) => { for (let i = 0; i < 4; i++) { const r = await fetch(O.raw + p, { cache: "no-store" }); if (r.ok) return r; if (r.status !== 429 && r.status < 500) throw new Error(p + " " + r.status); await sleep(3000 * (i + 1)); } throw new Error(p + " failed"); };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const fmt = (n) => Number(n).toLocaleString("en-US");

  // 1. the template: Atlas + our styles and script, Leaflet, the catalogue
  const TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });
  if (!(await (await fetch("/templates")).text()).includes('/templates/' + TPL + '"')) say("template " + (await api("POST", "/api/templates", { name: "Only Data Centers", from: "atlas" })).id);
  const atlasCss = await (await fetch("/t/atlas/style.css")).text(), atlasJs = await (await fetch("/t/atlas/site.js")).text();
  // keep any labelled feature blocks (/* NAME-START */ ... /* NAME-END */) other sessions added to the template
  const block = (live, name, body) => {
    const re = new RegExp("/\\* " + name + "-START \\*/[\\s\\S]*?/\\* " + name + "-END \\*/");
    const b = "/* " + name + "-START */\n" + body + "\n/* " + name + "-END */";
    return re.test(live) ? live.replace(re, () => b) : live.trimEnd() + "\n" + b + "\n";
  };
  const withBlocks = async (path, base) => {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const blocks = [...live.matchAll(/\/\* ([A-Z]{2,8})-START \*\/[\s\S]*?\/\* \1-END \*\//g)].map((m) => m[0]);
    return [base].concat(blocks).join("\n") + "\n";
  };
  for (const [path, ext] of [["style.css", "css"], ["site.js", "js"]]) {
    const atlas = path === "style.css" ? atlasCss : atlasJs;
    let live = await withBlocks(path, atlas + "\n" + await (await raw("cms/dc." + ext)).text());
    live = block(live, "HOME", await (await raw("cms/home." + ext)).text());
    await put(path, live);
  }
  for (const f of ["leaflet.js", "leaflet.css"]) {
    const r = await fetch("https://unpkg.com/leaflet@1.9.4/dist/" + f); if (!r.ok) throw new Error("leaflet " + f + " " + r.status);
    await put("vendor/" + f, "/* Leaflet 1.9.4, BSD-2-Clause, https://leafletjs.com */\n" + await r.text());
  }
  const S = await (await raw("data/site/summary.json")).json();
  const files = ["points.json", "summary.json", "ai.json", "grid.json"].concat(S.countries.map((c) => "sites/" + c[0] + ".json"), S.countries.map((c) => "ctx/" + c[0] + ".json"));
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k]); } })); };
  await pool(files, 4, async (f) => { const r = await fetch(O.raw + "data/site/" + f, { cache: "no-store" }); if (r.ok) await put("dc/" + f, await r.text()); else if (!f.startsWith("ctx/")) throw new Error(f + " " + r.status); });
  await api("PATCH", "/api/templates/" + TPL, { name: "Only Data Centers", description: "Server-room navy, cooling cyan and electric blue, for Only Data Centers. Copied from Atlas." }).catch(() => {});
  say("template ready: " + files.length + " data files");
  if (O.dataOnly) { window.ODC_DONE = true; return; }

  // 2. the site
  let sid = O.siteId, created = false;
  if (!sid) {
    created = true;
    const r = await api("POST", "/api/sites", { name: "Only Data Centers", template: TPL, subdomain: "onlydatacenters", description: "Every data center we can find, and the AI campuses being built, on one map." });
    sid = r.site.id; say("created site " + sid);
  }
  window.ODC_SITE = sid;
  await api("POST", "/api/sites/" + sid + "/settings", { template: TPL, theme: { colors: { primary: "#0D1B2A", accent: "#0068E8", surface: "#F4F7FA", ink: "#0F1720" }, fonts: { heading: "space-grotesk", body: "inter" }, radius: 8, style: "bold" } })
    .catch(() => api("POST", "/api/sites/" + sid + "/settings", { template: TPL, theme: { colors: { primary: "#0D1B2A", accent: "#0068E8", surface: "#F4F7FA", ink: "#0F1720" }, fonts: { heading: "inter", body: "inter" }, radius: 8, style: "bold" } }));
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: [...new Set((st.extra_hosts || []).concat(["tile.openstreetmap.org", "api.open-meteo.com", "api.carbonintensity.org.uk", "raw.githubusercontent.com"]))], report_only: !!st.report_only });
  if (O.leadFrom) {
    try { const le = await api("GET", "/api/sites/" + O.leadFrom + "/lead-email"); if (le.settings) await api("PUT", "/api/sites/" + sid + "/lead-email", le.settings); }
    catch (e) { say("lead email: " + e.message); }
  }
  say("theme, security, lead email set");

  // 3. pages (a page already edited in the CMS keeps its text unless refresh is set)
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  const fresh = new Set(created || O.starter ? Object.keys(P) : []);
  const order = [];
  async function page(slug, title, blocks, opts) {
    let id = P[slug], isNew = !id;
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    if (isNew || fresh.has(slug) || O.refresh || (O.refreshPages || []).includes(slug)) await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: false }, opts || {}));
    order.push(id);
  }
  const gw = (v) => (v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 }) + " GW";
  // === sprint-1: homepage audience paths and one primary CTA ===
  // i18n home.hero.lead — "A public catalogue of {total} data center sites in {countries} countries, and {ai} AI campuses tracked from public sources."
  // The one button is "Explore the map". Path copy matches cms/home.js (that script refreshes the figures from dc/summary.json).
  const noun = (n, one, many) => (n === 1 ? one : many);
  const mw2 = (v) => !v ? "" : v >= 1000 ? (v / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " GW" : fmt(v) + " MW";
  const usN = (S.countries.find((c) => c[0] === "US") || [])[1];
  const figBits = (parts) => parts.filter(Boolean).length ? '<p class="dc-home-fig">' + parts.filter(Boolean).join(' <span class="dc-home-sep">·</span> ') + "</p>" : "";
  const homePaths =
    '<nav class="dc-home" aria-label="Audience paths"><div class="dc-card dc-home-intro"><p class="dc-kicker">Or choose a path</p>' +
    '<p class="dc-lead">Each path opens the pages for a narrower question. The catalogue is mapped, not verified.</p></div><div class="dc-cards dc-home-grid">' +
    '<article class="dc-card dc-home-card"><p class="dc-kicker">AI campuses</p><h3>See the campuses</h3>' +
    '<p class="dc-home-text">The AI campuses Epoch AI tracks, with estimated power today and when they are finished.</p>' +
    figBits(["<b>" + fmt(S.ai) + "</b> " + noun(S.ai, "AI campus", "AI campuses"), S.ai_power_mw ? "<b>" + mw2(S.ai_power_mw) + "</b> estimated today" : "", S.ai_power_mw_planned ? "<b>" + mw2(S.ai_power_mw_planned) + "</b> estimated when finished" : ""]) +
    '<ul class="dc-home-links"><li><a href="ai.html">AI campuses</a></li><li><a href="pipeline.html">Pipeline</a></li><li><a href="map.html?ai=1">On the map</a></li></ul></article>' +
    '<article class="dc-card dc-home-card"><p class="dc-kicker">Site selection</p><h3>Find and compare sites</h3>' +
    '<p class="dc-home-text">Search the catalogue by name, company or place, and compare records side by side. Only figures a public source reports are shown.</p>' +
    figBits(["<b>" + fmt(S.total) + "</b> " + noun(S.total, "site in the catalogue", "sites in the catalogue")]) +
    '<ul class="dc-home-links"><li><a href="map.html">Map</a></li><li><a href="directory.html">Directory</a></li><li><a href="compare.html">Compare</a></li><li><a href="companies.html">Companies</a></li></ul></article>' +
    '<article class="dc-card dc-home-card"><p class="dc-kicker">Research and reporting</p><h3>Check the sources</h3>' +
    '<p class="dc-home-text">How the catalogue is built, which companies run the mapped sites, and which AI campuses are under construction or expanding.</p>' +
    (S.named != null ? '<p class="dc-home-fig"><b>' + fmt(S.named) + "</b> of <b>" + fmt(S.total) + "</b> " + noun(S.named, "site has a name on the map", "sites have a name on the map") + "</p>" : "") +
    '<ul class="dc-home-links"><li><a href="methodology.html">Methodology</a></li><li><a href="directory.html">Directory</a></li><li><a href="companies.html">Companies</a></li><li><a href="pipeline.html">Pipeline</a></li></ul></article>' +
    '<article class="dc-card dc-home-card"><p class="dc-kicker">Near you</p><h3>What\'s mapped nearby</h3>' +
    '<p class="dc-home-text">For a U.S. ZIP code or city, see what is mapped nearby. Anywhere else, use the map or browse by country, state and county.</p>' +
    (usN != null ? figBits(["<b>" + fmt(usN) + "</b> " + noun(usN, "site mapped in the United States", "sites mapped in the United States")]) : "") +
    '<ul class="dc-home-links"><li><a href="near.html">What\'s near me</a></li><li><a href="places.html">Places</a></li><li><a href="map.html">Map</a></li></ul></article>' +
    "</div></nav>";
  await page("index", "Home", [
    nb("hero", { kicker: "Data centers and AI, mapped", heading: "Only Data Centers",
      text: "A public catalogue of " + fmt(S.total) + " data center " + noun(S.total, "site", "sites") + " in " + S.countries.length + " " + noun(S.countries.length, "country", "countries") + ", and " + S.ai + " AI " + noun(S.ai, "campus", "campuses") + " tracked from public sources.",
      button_text: "Explore the map", button_link: "map", call_button: false }),
    nb("html", { html: homePaths + '<div class="dc-stats"></div>' }),
    nb("html", { html: '<section class="dc-globe-sec"><div class="dc-globe-head"><p class="dc-kicker">Live 3D globe</p><h2>Every data center on Earth</h2><p>' + fmt(S.total) + " data center sites in " + S.countries.length + ' countries, with the largest AI campuses glowing violet and sized by power. Spin it, zoom in and click any point for its page.</p><p class="dc-globe-links"><a href="map.html">Open the full map</a><a href="ai.html">The AI campuses</a></p></div><div class="dc-globe"></div></section>' }),
    nb("html", { html: "<h2>Why data centers matter now</h2><p>Every search, stream, message and AI answer runs in a data center: a building full of computers, power equipment and cooling. AI has started the largest building wave the industry has seen, with single campuses that draw as much power as a city. Only Data Centers shows where they are, who builds them and what they need, from public sources, with every fact linked to where it came from.</p>" }),
  ], { seo_title: "Only Data Centers: every data center and AI campus on one map", seo_description: fmt(S.total) + " data center " + noun(S.total, "site", "sites") + " in " + S.countries.length + " " + noun(S.countries.length, "country", "countries") + " and " + S.ai + " AI " + noun(S.ai, "campus", "campuses") + " tracked from public sources, on one map." });
  // === end sprint-1 ===
  await page("map", "Map", [nb("html", { html: "<h1>The data center map</h1><p>Every data center site in the catalogue. Filter by company, country or status, or show only the AI campuses. Click a site for its record.</p><div class=\"dc-map\"></div>" })],
    { seo_title: "World map of data centers and AI campuses | Only Data Centers", seo_description: "An interactive map of " + fmt(S.total) + " data center sites in " + S.countries.length + " countries, with the largest AI campuses sized by power." });
  await page("ai", "AI campuses", [nb("html", { html: "<h1>The AI campuses</h1><p>The largest data centers built for artificial intelligence, tracked by <a href=\"https://epoch.ai/data/ai-data-centers\">Epoch AI</a> from satellite images, building permits and company announcements: how much power each draws today and when finished, how many AI chips it holds, who owns and uses it, and what it costs.</p><div class=\"dc-ai\"></div>" })],
    { seo_title: "The world's largest AI data centers: power, chips and costs | Only Data Centers", seo_description: "The " + S.ai + " largest AI data center campuses: " + gw(S.ai_power_mw) + " running today, " + gw(S.ai_power_mw_planned) + " planned, with owners, chips and costs." });
  await page("directory", "Directory", [nb("html", { html: "<h1>The data center directory</h1><p>Search " + fmt(S.total) + " sites by name, company or place. Click a column to sort; every site opens its own record.</p><div class=\"dc-dir\"></div>" })],
    { seo_title: "Directory of data centers by company and country | Only Data Centers", seo_description: "Search " + fmt(S.total) + " data center sites by name, operator, country, state and county." });
  await page("places", "Places", [nb("html", { html: "<h1>Data centers by place</h1><p>Choose a country, a U.S. state or a county to see its data centers, the companies that run them and the AI campuses being built there.</p><div class=\"dc-places\"></div>" })],
    { seo_title: "Data centers by country, state and county | Only Data Centers", seo_description: "Data centers in " + S.countries.length + " countries and every U.S. state, with counts, operators and maps." });
  await page("place", "Place", [nb("html", { html: '<div class="dc-place"><p>Choose a place from <a href="places.html">the list of places</a>.</p></div>' })],
    { seo_title: "Data centers by place | Only Data Centers", seo_description: "The data centers in a country, state or county, on a map with their operators." });
  await page("site", "Site record", [nb("html", { html: '<div class="dc-record"><p>Open a site from the <a href="map.html">map</a> or the <a href="directory.html">directory</a> to see its record.</p></div>' })],
    { seo_title: "Data center record | Only Data Centers", seo_description: "A data center's record: operator, location, size, power, AI chips and sources." });
  await page("about", "About", [nb("text", { heading: "About Only Data Centers", body:
    "<p>Only Data Centers is a free public guide to the buildings where the internet and artificial intelligence physically live. It puts every data center we can find on one map, follows the giant AI campuses being built, and explains what they are and what they need, in plain language and with a source for every fact.</p>" +
    "<h3>What is in it</h3><ul><li><strong>" + fmt(S.total) + " data center sites</strong> in " + S.countries.length + " countries, from OpenStreetMap, where volunteers map data centers from aerial images, signs and public records. Buildings of one campus are joined into one site.</li>" +
    "<li><strong>" + S.ai + " frontier AI campuses</strong> from Epoch AI's AI data centers database: power today and when finished, AI chips, owners and users with Epoch's confidence, capital cost and a dated history of construction.</li></ul>" +
    "<h3>How to read a record</h3><p>Power is the facility's electrical capacity. An H100-equivalent is the computing power of one NVIDIA H100 chip, a common yardstick for AI computing. Confidence labels (confirmed, likely, speculative) are Epoch AI's. A footprint is the area mapped in OpenStreetMap. Where a campus has no public address it is placed at its town and marked approximate.</p>" +
    "<h3>Our approach</h3><p>We report what is known and link to where it comes from. Data centers carry a great deal of the world's work and much of what comes next; they also need a great deal of power, water and land. We aim to show both clearly and fairly.</p>" +
    "<h3>Not affiliated</h3><p>Only Data Centers is a free public project from Tenshi Systems. It isn't connected with any data center operator, AI company, Epoch AI or OpenStreetMap.</p>" })]);
  await page("sources", "Sources", [nb("text", { heading: "Sources and licences", body:
    "<ul><li><strong>Data center sites:</strong> &copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap contributors</a>, available under the <a href=\"https://opendatacommons.org/licenses/odbl/\">Open Database License (ODbL)</a>. Our catalogue of sites is a derived database under the same licence.</li>" +
    "<li><strong>AI campuses:</strong> <a href=\"https://epoch.ai/data/ai-data-centers\">Epoch AI, ‘AI data centers’</a>, published under <a href=\"https://creativecommons.org/licenses/by/4.0/\">CC BY 4.0</a>.</li>" +
    "<li><strong>Places:</strong> countries and regions from <a href=\"https://www.naturalearthdata.com/\">Natural Earth</a> (public domain); U.S. counties from the U.S. Census Bureau (public domain).</li>" +
    "<li><strong>Power near each site:</strong> transmission substations and power plants as mapped in <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> (ODbL); nearest towns from OpenStreetMap.</li>" +
    "<li><strong>Electricity mix:</strong> countries from <a href=\"https://ember-energy.org/data/yearly-electricity-data/\">Ember</a> via <a href=\"https://github.com/owid/energy-data\">Our World in Data</a> (CC BY 4.0); U.S. states from the <a href=\"https://www.eia.gov/electricity/data/state/\">U.S. Energy Information Administration</a>.</li>" +
    "<li><strong>Electricity prices:</strong> U.S. Energy Information Administration, <a href=\"https://www.eia.gov/electricity/monthly/\">Electric Power Monthly</a>, table 5.6.B.</li>" +
    "<li><strong>Water risk:</strong> World Resources Institute, <a href=\"https://www.wri.org/aqueduct\">Aqueduct 4.0</a> (CC BY 4.0).</li>" +
    "<li><strong>People:</strong> U.S. Census Bureau, American Community Survey 2020–2024 five-year estimates (public domain).</li>" +
    "<li><strong>Live conditions:</strong> weather from <a href=\"https://open-meteo.com/\">Open-Meteo</a> (CC BY 4.0); Great Britain's grid carbon intensity from the <a href=\"https://carbonintensity.org.uk/\">Carbon Intensity API</a> (National Energy System Operator, CC BY 4.0).</li>" +
    "<li><strong>Geocoding:</strong> <a href=\"https://nominatim.org/\">Nominatim</a>, OpenStreetMap data.</li>" +
    "<li><strong>Photographs:</strong> freely licensed photos from <a href=\"https://commons.wikimedia.org/\">Wikimedia Commons</a>, each credited under the picture with its author, licence and a link to its page. The homepage picture is our own.</li>" +
    "<li><strong>Maps:</strong> &copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors, drawn with <a href=\"https://leafletjs.com/\">Leaflet</a>.</li>" +
    "<li><strong>Household comparison:</strong> an average U.S. home uses about 10,800 kWh of electricity a year (U.S. Energy Information Administration), an average draw of about 1.23 kW.</li></ul>" })]);
  await page("contact", "Contact", [nb("text", { heading: "Contact", body: "<p>A correction, a missing data center, a better source, or a question. If you know a site we've got wrong, include its link.</p>" }), nb("contact_form", { preset: "contact", heading: "Send a message" })]);
  await page("privacy", "Privacy", [nb("text", { heading: "Privacy", body: "<p>Only Data Centers has no accounts and no advertising and doesn't track you across sites. Messages sent through the contact form reach the project inbox; your email address is used only to reply. The maps load their tiles from OpenStreetMap, which sees your IP address as any website does.</p>" })]);
  await page("terms", "Terms", [nb("text", { heading: "Terms", body: "<p>Only Data Centers is provided as is, for information. Figures for power, chips and costs are estimates from public sources and can be wrong; check the linked sources before relying on them. The catalogue of sites is available under the ODbL and the AI campus data under CC BY 4.0, with the credits on the Sources page.</p>" })]);
  for (const s of ["services", "work"]) if (P[s] && fresh.has(s)) { await api("DELETE", "/api/pages/" + P[s]); delete P[s]; }
  const ids = order.concat(Object.values(P).filter((i) => !order.includes(i)));
  await api("POST", "/api/sites/" + sid + "/pages/order", { ids }).catch((e) => say("order: " + e.message));
  say("pages: " + Object.keys(P).join(", "));

  // 4. profile, header and footer
  await api("POST", "/api/sites/" + sid + "/profile", { company: { name: "Only Data Centers", tagline: "Data centers and AI, mapped",
    description: "Only Data Centers maps every data center we can find and follows the giant AI campuses being built, with their power, chips, owners and costs. A free public project from Tenshi Systems." },
    seo: { title: "Only Data Centers: data centers and AI, mapped", description: "Every data center we can find and the largest AI campuses on one map, with power, chips, owners and costs." } }).catch((e) => say("profile: " + e.message));
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header = Object.assign(ch.header || {}, { enabled: true, show_name: !(ch.header || {}).logo_media, show_phone: false, menu: "custom", cta_text: "Find a data center", cta_link: "directory",
    links: L([["Home", "index"], ["Map", "map"], ["AI campuses", "ai"], ["Pipeline", "pipeline"], ["News", "news"], ["AI hub", "ai-hub"], ["Places", "places"], ["Contact", "contact"]]) });
  ch.footer = Object.assign(ch.footer || {}, { enabled: true, show_contact: false,
    about: "Every data center we can find and the AI campuses being built, on one map, with a source for every fact. A free public project from Tenshi Systems.",
    columns: [{ heading: "Explore", links: L([["Map", "map"], ["Directory", "directory"], ["AI campuses", "ai"], ["From space", "satellite"], ["Pipeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"]]) },
              { heading: "The AI hub", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["History", "history"], ["The debate", "debate"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"], ["Glossary", "glossary"]]) },
              { heading: "Learn", links: L([["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["What runs here?", "what-runs-here"], ["Noise and heat", "neighbors"], ["Careers", "careers"]]) },
    { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Sources", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) }],
    copyright: "© {year} Tenshi Systems · Sites © OpenStreetMap contributors (ODbL) · AI data: Epoch AI (CC BY 4.0) · Water: WRI Aqueduct (CC BY 4.0)" });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("header and footer set");

  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: built from the onlydatacenters builder" }); say("deployed: " + (d.build && d.build.status) + " " + (d.url || "")); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
