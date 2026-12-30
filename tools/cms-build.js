/* ODC Matrix -> Tenshi CMS. Run in a tab signed in to the CMS (cms.tenshisystems.com):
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
  if (!(await (await fetch("/templates")).text()).includes('/templates/' + TPL + '"')) say("template " + (await api("POST", "/api/templates", { name: "ODC Matrix", from: "atlas" })).id);
  const atlasCss = await (await fetch("/t/atlas/style.css")).text(), atlasJs = await (await fetch("/t/atlas/site.js")).text();
  // keep any labelled feature blocks (/* NAME-START */ ... /* NAME-END */) other sessions added to the template
  const withBlocks = async (path, base) => {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const blocks = [...live.matchAll(/\/\* ([A-Z]{2,8})-START \*\/[\s\S]*?\/\* \1-END \*\//g)].map((m) => m[0]);
    return [base].concat(blocks).join("\n") + "\n";
  };
  await put("style.css", await withBlocks("style.css", atlasCss + "\n" + await (await raw("cms/dc.css")).text()));
  await put("site.js", await withBlocks("site.js", atlasJs + "\n" + await (await raw("cms/dc.js")).text()));
  for (const f of ["leaflet.js", "leaflet.css"]) {
    const r = await fetch("https://unpkg.com/leaflet@1.9.4/dist/" + f); if (!r.ok) throw new Error("leaflet " + f + " " + r.status);
    await put("vendor/" + f, "/* Leaflet 1.9.4, BSD-2-Clause, https://leafletjs.com */\n" + await r.text());
  }
  const S = await (await raw("data/site/summary.json")).json();
  const files = ["points.json", "summary.json", "ai.json", "grid.json"].concat(S.countries.map((c) => "sites/" + c[0] + ".json"), S.countries.map((c) => "ctx/" + c[0] + ".json"));
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k]); } })); };
  await pool(files, 4, async (f) => { const r = await fetch(O.raw + "data/site/" + f, { cache: "no-store" }); if (r.ok) await put("dc/" + f, await r.text()); else if (!f.startsWith("ctx/")) throw new Error(f + " " + r.status); });
  await api("PATCH", "/api/templates/" + TPL, { name: "ODC Matrix", description: "Server-room navy, cooling cyan and electric blue, for ODC Matrix. Copied from Atlas." }).catch(() => {});
  say("template ready: " + files.length + " data files");
  if (O.dataOnly) { window.ODC_DONE = true; return; }

  // 2. the site
  let sid = O.siteId, created = false;
  if (!sid) {
    created = true;
    const r = await api("POST", "/api/sites", { name: "ODC Matrix", template: TPL, subdomain: "onlydatacenters", description: "Every data center we can find, and the AI campuses being built, on one map." });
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
  const heroWhat = "An open intelligence platform and 3D engineering studio mapping where the internet, cloud, and AI physically run: " + fmt(S.total) + " data centers across " + S.countries.length + " countries and " + S.ai + " frontier AI megacampuses (" + gw(S.ai_power_mw) + " operating, " + gw(S.ai_power_mw_planned) + " planned), each linked to nearby substations, power plants, grid rates, water stress, satellite imagery, SEC capex filings, and daily county zoning news. Track the global buildout in the live Command Center and GW pipeline, run power and cooling calculators, or step inside our 3D Campus Studio to generate a megawatt facility, rack liquid-cooled AI servers and power rails in the hall, and work live shifts in Play Engineer.";
  const heroWho = "Built for: Engineers, developers & utilities sizing power, cooling, and grid capacity · Investors, analysts & journalists verifying AI compute, capex, and build timelines · Policymakers & neighbors checking what operates or is proposed nearby · Students & builders learning how data centers work from substation to rack — free, open, and cited to public sources.";
  await page("index", "Home", [
    nb("hero", { kicker: "Only Data Centers", heading: "ODC Matrix",
      text: heroWhat + "\n\n" + heroWho,
      button_text: "Find a Data Center", button_link: "directory", call_button: false }),
    nb("html", { html: '<div class="dc-stats"></div>' }),
    nb("html", { html: '<section class="dc-globe-sec"><div class="dc-globe-head"><p class="dc-kicker">Live 3D globe</p><h2>Every data center on Earth</h2><p>' + fmt(S.total) + " data center sites in " + S.countries.length + ' countries, with the largest AI campuses glowing violet and sized by power. Spin it, zoom in and click any point for its page.</p><p class="dc-globe-links"><a href="map.html">Open the full map</a><a href="ai.html">The AI campuses</a></p></div><div class="dc-globe"></div></section>' }),
    nb("columns", { heading: "Inside ODC Matrix", style: "cards", areas: [
      { heading: "The AI campuses", text: "<p>The " + S.ai + " largest AI data centers on Earth: " + gw(S.ai_power_mw) + " running today and " + gw(S.ai_power_mw_planned) + " when they are finished, with their chips, owners, costs and how they were built.</p>", button_text: "See the AI campuses", button_link: "ai" },
      { heading: "The directory", text: "<p>Search every site by name, company or place, and filter by country, operator and status. Each site has its own record with its size, power, neighbors and sources.</p>", button_text: "Open the directory", button_link: "directory" },
      { heading: "By place", text: "<p>Data centers by country, by U.S. state and by county, with the biggest operators in each and every site on a map.</p>", button_text: "Browse places", button_link: "places" } ] }),
    nb("html", { html: "<h2>Why data centers matter now</h2><p>Every search, stream, message and AI answer runs in a data center: a building full of computers, power equipment and cooling. AI has started the largest building wave the industry has seen, with single campuses that draw as much power as a city. ODC Matrix shows where they are, who builds them and what they need, from public sources, with every fact linked to where it came from.</p>" }),
  ], { seo_title: "ODC Matrix: global data center & AI infrastructure intelligence + 3D studio", seo_description: "Open intelligence atlas and 3D engineering studio for " + fmt(S.total) + " data centers in " + S.countries.length + " countries and " + S.ai + " AI megacampuses—built for engineers, investors, journalists, policymakers, neighbors, and students." });
  await page("map", "Map", [nb("html", { html: "<h1>The data center map</h1><p>Every data center site in the catalogue. Filter by company, country or status, or show only the AI campuses. Click a site for its record.</p><div class=\"dc-map\"></div>" })],
    { seo_title: "World map of data centers and AI campuses | ODC Matrix", seo_description: "An interactive map of " + fmt(S.total) + " data center sites in " + S.countries.length + " countries, with the largest AI campuses sized by power." });
  await page("ai", "AI campuses", [nb("html", { html: "<h1>The AI campuses</h1><p>The largest data centers built for artificial intelligence, tracked by <a href=\"https://epoch.ai/data/ai-data-centers\">Epoch AI</a> from satellite images, building permits and company announcements: how much power each draws today and when finished, how many AI chips it holds, who owns and uses it, and what it costs.</p><div class=\"dc-ai\"></div>" })],
    { seo_title: "The world's largest AI data centers: power, chips and costs | ODC Matrix", seo_description: "The " + S.ai + " largest AI data center campuses: " + gw(S.ai_power_mw) + " running today, " + gw(S.ai_power_mw_planned) + " planned, with owners, chips and costs." });
  await page("directory", "Directory", [nb("html", { html: "<h1>The data center directory</h1><p>Search " + fmt(S.total) + " sites by name, company or place. Click a column to sort; every site opens its own record.</p><div class=\"dc-dir\"></div>" })],
    { seo_title: "Directory of data centers by company and country | ODC Matrix", seo_description: "Search " + fmt(S.total) + " data center sites by name, operator, country, state and county." });
  await page("places", "Places", [nb("html", { html: "<h1>Data centers by place</h1><p>Choose a country, a U.S. state or a county to see its data centers, the companies that run them and the AI campuses being built there.</p><div class=\"dc-places\"></div>" })],
    { seo_title: "Data centers by country, state and county | ODC Matrix", seo_description: "Data centers in " + S.countries.length + " countries and every U.S. state, with counts, operators and maps." });
  await page("place", "Place", [nb("html", { html: '<div class="dc-place"><p>Choose a place from <a href="places.html">the list of places</a>.</p></div>' })],
    { seo_title: "Data centers by place | ODC Matrix", seo_description: "The data centers in a country, state or county, on a map with their operators." });
  await page("site", "Site record", [nb("html", { html: '<div class="dc-record"><p>Open a site from the <a href="map.html">map</a> or the <a href="directory.html">directory</a> to see its record.</p></div>' })],
    { seo_title: "Data center record | ODC Matrix", seo_description: "A data center's record: operator, location, size, power, AI chips and sources." });
  await page("about", "About", [nb("html", { html:
    "<h1>About ODC Matrix</h1>" +
    "<p class=\"dc-lead\">The searches, payments and AI answers you use every day run inside real buildings. ODC Matrix is a free public guide to them. It puts every data center we can find on one map, follows the giant AI campuses as they are built, and explains in plain language what they do and what they need, with links to the sources.</p>" +
    "<h2>What is in it</h2><ul><li><strong>" + fmt(S.total) + " data center sites</strong> in " + S.countries.length + " countries, from OpenStreetMap, where volunteers map data centers from aerial images, signs and public records. Buildings of one campus are joined into one site. Explore them on the <a href=\"map.html\">world map</a> or in the <a href=\"directory.html\">directory</a>.</li>" +
    "<li><strong>" + S.ai + " frontier AI campuses</strong> from Epoch AI's AI data centers database: power today and when finished, AI chips, owners and users with Epoch's confidence, capital cost and a dated history of construction. See <a href=\"ai.html\">all AI campuses</a> or try the <a href=\"campus-3d.html\">3D campus builder</a>.</li></ul>" +
    "<h2>How to read a record</h2><p>Power is the most electricity the facility is built to draw at once. An H100-equivalent is the computing power of one NVIDIA H100 chip, a common yardstick for AI computing. Confidence labels (confirmed, likely, speculative) are Epoch AI's. A footprint is the area mapped in OpenStreetMap. Where a campus has no public address it is placed at its town and marked approximate. Read our <a href=\"methodology.html\">methodology</a> and <a href=\"sources.html\">sources and licenses</a>.</p>" +
    "<h2>Our approach</h2><p>We report what is known and link to where it comes from. Data centers run much of daily life. They also take power, water and land from the places that host them. We try to show both sides fairly. Download raw datasets from <a href=\"data.html\">open data</a> or <a href=\"contact.html\">send a correction</a>.</p>" +
    "<h2>Not affiliated</h2><p>ODC Matrix is a free public project from Tenshi Systems. It isn't connected with any data center operator, AI company, Epoch AI or OpenStreetMap.</p>" })],
    { seo_title: "About ODC Matrix: mission, scope and methodology", seo_description: "Learn how ODC Matrix maps " + fmt(S.total) + " data center sites across " + S.countries.length + " countries and " + S.ai + " frontier AI campuses using open public data." });
  await page("sources", "Credits", [nb("html", { html:
    "<h1>Credits and licenses</h1>" +
    "<p class=\"dc-lead\">The map pins, power figures and grid estimates on ODC Matrix come from public sources. These are the main ones. The <a href=\"methodology.html\">methodology</a> explains how we combine them, and the <a href=\"data.html\">open data</a> page has the files to download.</p>" +
    "<ul><li><strong>Design:</strong> <a href=\"https://tenshisystems.com/\">Tenshi Systems</a>.</li><li><strong>Data center sites:</strong> &copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap contributors</a>, available under the <a href=\"https://opendatacommons.org/licenses/odbl/\">Open Database License (ODbL)</a>. Our catalogue of sites is a derived database under the same license.</li>" +
    "<li><strong>AI campuses:</strong> <a href=\"https://epoch.ai/data/ai-data-centers\">Epoch AI, ‘AI data centers’</a>, published under <a href=\"https://creativecommons.org/licenses/by/4.0/\">CC BY 4.0</a>.</li>" +
    "<li><strong>Places:</strong> countries and regions from <a href=\"https://www.naturalearthdata.com/\">Natural Earth</a> (public domain); U.S. counties from the U.S. Census Bureau (public domain).</li>" +
    "<li><strong>Power near each site:</strong> transmission substations and power plants as mapped in <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> (ODbL); nearest towns from OpenStreetMap.</li>" +
    "<li><strong>Electricity mix:</strong> countries from <a href=\"https://ember-energy.org/data/yearly-electricity-data/\">Ember</a> via <a href=\"https://github.com/owid/energy-data\">Our World in Data</a> (CC BY 4.0); U.S. states from the <a href=\"https://www.eia.gov/electricity/data/state/\">U.S. Energy Information Administration</a>.</li>" +
    "<li><strong>Electricity prices:</strong> U.S. Energy Information Administration, <a href=\"https://www.eia.gov/electricity/monthly/\">Electric Power Monthly</a>, table 5.6.B.</li>" +
    "<li><strong>Water risk:</strong> World Resources Institute, <a href=\"https://www.wri.org/aqueduct\">Aqueduct 4.0</a> (CC BY 4.0).</li>" +
    "<li><strong>People:</strong> U.S. Census Bureau, American Community Survey 2020–2024 five-year estimates (public domain).</li>" +
    "<li><strong>Live conditions:</strong> weather from <a href=\"https://open-meteo.com/\">Open-Meteo</a> (CC BY 4.0); Great Britain's grid carbon intensity from the <a href=\"https://carbonintensity.org.uk/\">Carbon Intensity API</a> (National Energy System Operator, CC BY 4.0).</li>" +
    "<li><strong>Geocoding:</strong> <a href=\"https://nominatim.org/\">Nominatim</a>, OpenStreetMap data.</li>" +
    "<li><strong>Photographs:</strong> freely licensed photos from <a href=\"https://commons.wikimedia.org/\">Wikimedia Commons</a>, each credited under the picture with its author, license and a link to its page. The homepage picture is our own.</li>" +
    "<li><strong>Maps:</strong> &copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors, drawn with <a href=\"https://leafletjs.com/\">Leaflet</a>.</li>" +
    "<li><strong>Household comparison:</strong> an average U.S. home uses about 10,800 kWh of electricity a year (U.S. Energy Information Administration), an average draw of about 1.23 kW.</li><li><strong>News:</strong> headlines found through <a href=\"https://www.gdeltproject.org/\">the GDELT Project</a>, each linking to its publisher.</li><li><strong>Fonts and software:</strong> <a href=\"https://rsms.me/inter/\">Inter</a> and <a href=\"https://github.com/adobe-fonts/source-sans\">Source Sans 3</a> (SIL Open Font License); 3D scenes drawn with <a href=\"https://threejs.org/\">three.js</a> (MIT License).</li></ul>" +
    "<p>Spotted a missing or outdated source? <a href=\"contact.html\">Let us know</a>.</p>" })],
    { seo_title: "Credits and licenses | ODC Matrix", seo_description: "Full attributions and open licenses behind ODC Matrix: OpenStreetMap (ODbL), Epoch AI (CC BY 4.0), EIA, Ember, WRI Aqueduct, and U.S. Census." });
  await page("contact", "Contact", [
    nb("html", { html: "<h1>Contact and corrections</h1><p class=\"dc-lead\">Found a mistake, or a data center we missed? Tell us. If it is about one site, find it in the <a href=\"directory.html\">directory</a> and include the link to its page. A link to a public source helps us check it.</p><p class=\"dc-small\">For licensing and downloads, see <a href=\"sources.html\">sources and licenses</a>, <a href=\"methodology.html\">methodology</a>, and <a href=\"data.html\">open data</a>.</p>" }),
    nb("contact_form", { preset: "contact", heading: "Send a message" })],
    { seo_title: "Contact and corrections | ODC Matrix", seo_description: "Tell ODC Matrix about a missing data center or a mistake in a record, or ask a question about the data behind the map." });
  await page("privacy", "Privacy", [nb("html", { html:
    "<h1>Privacy</h1>" +
    "<p class=\"dc-lead\">ODC Matrix has no accounts, no advertising, and does not track you across websites.</p>" +
    "<p>Messages sent through the <a href=\"contact.html\">contact form</a> reach the project inbox; your email address is used only to reply. Interactive maps load tiles from OpenStreetMap, which sees your IP address as any website does. For details on how our site and open datasets are licensed, see <a href=\"terms.html\">terms</a> and <a href=\"sources.html\">sources</a>.</p>" })],
    { seo_title: "Privacy policy | ODC Matrix", seo_description: "ODC Matrix privacy statement: no user accounts, no advertising, and no cross-site tracking." });
  await page("terms", "Terms", [nb("html", { html:
    "<h1>Terms</h1>" +
    "<p class=\"dc-lead\">ODC Matrix is provided as is, for public information and research.</p>" +
    "<p>Figures for power, chips and costs are estimates from public sources and can change or be incomplete; check the linked sources before relying on them for engineering, legal, or financial decisions. The catalogue of sites is available under the ODbL and AI campus data under CC BY 4.0, with full credits on the <a href=\"sources.html\">Credits page</a>. Download files on <a href=\"data.html\">open data</a> or read our <a href=\"privacy.html\">privacy policy</a>.</p>" })],
    { seo_title: "Terms of use | ODC Matrix", seo_description: "Terms of use and open-data attribution rules for ODC Matrix." });
  for (const s of ["services", "work"]) if (P[s] && fresh.has(s)) { await api("DELETE", "/api/pages/" + P[s]); delete P[s]; }
  const ids = order.concat(Object.values(P).filter((i) => !order.includes(i)));
  await api("POST", "/api/sites/" + sid + "/pages/order", { ids }).catch((e) => say("order: " + e.message));
  say("pages: " + Object.keys(P).join(", "));

  // 4. profile, header and footer
  await api("POST", "/api/sites/" + sid + "/profile", { company: { name: "ODC Matrix", tagline: "Data centers and AI, mapped",
    description: "ODC Matrix maps every data center we can find and follows the giant AI campuses being built, with their power, chips, owners and costs. A free public project from Tenshi Systems." },
    seo: { title: "ODC Matrix: data centers and AI, mapped", description: "Every data center we can find and the largest AI campuses on one map, with power, chips, owners and costs." } }).catch((e) => say("profile: " + e.message));
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header = Object.assign(ch.header || {}, { enabled: true, show_name: !(ch.header || {}).logo_media, show_phone: false, menu: "custom", cta_text: "Find a Data Center", cta_link: "directory",
    links: L([["Home", "index"], ["Map", "map"], ["AI Campuses", "ai"], ["News", "news"], ["Places", "places"], ["AI Hub", "ai-hub"], ["About", "about"], ["Contact", "contact"]]) });
  ch.footer = Object.assign(ch.footer || {}, { enabled: true, show_contact: false,
    about: "Every data center we can find and the AI campuses being built, on one map, with a source for every fact. A free public project from Tenshi Systems.",
    columns: [
      { heading: "Explore", links: L([["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Compare sites", "compare"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]) },
      { heading: "AI & Pipeline", links: L([["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]) },
      { heading: "Learn", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]) },
      { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) }],
    copyright: "© 2027 · Design by Tenshi Systems" });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("header and footer set");

  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "ODC Matrix: built from the onlydatacenters builder" }); say("deployed: " + (d.build && d.build.status) + " " + (d.url || "")); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
