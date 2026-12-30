/* ODC Matrix: 1-shot pre-launch CMS updater -> Tenshi CMS.
   Run in a tab signed in to the CMS (cms.tenshisystems.com):
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-launch.js")).text())
   Uploads cleaned catalog/embed files, refreshes style.css & site.js (Atlas + dc.* + all 23 labelled blocks),
   upgrades about/contact/sources/privacy/terms/campus-3d with h1, cross-links, breadcrumbs & SEO metadata,
   writes canonical 8-item header + CTA and 4-column (9+9+9+7) footer, ensures security extra_hosts, and deploys once. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  if (!O.raw) throw new Error("set ODC.raw to the raw.githubusercontent.com commit URL");
  const LOG = (window.ODC_LOG = []);
  window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-LAUNCH]", m); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, {
        method,
        headers: { "X-Tenshi": "1", "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const t = await r.text();
      if (r.ok) {
        try { return t ? JSON.parse(t) : {}; } catch (e) { return t; }
      }
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  const got = new Map();
  const raw = async (p) => {
    if (got.has(p)) return got.get(p);
    for (let i = 0; i < 4; i++) {
      const r = await fetch(O.raw + p, { cache: "no-store" });
      if (r.ok) { const t = await r.text(); got.set(p, t); return t; }
      if (r.status !== 429 && r.status < 500) throw new Error(p + " " + r.status);
      await sleep(2000 * (i + 1));
    }
    throw new Error(p + " failed");
  };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });

  // 0. Discover siteId (default 218)
  let sid = O.siteId;
  if (!sid) {
    try {
      const html = await (await fetch("/sites", { cache: "no-store" })).text();
      const m = html.match(/\/sites\/(\d+)[^>]*>[^<]*ODC Matrix/i) || html.match(/data-id="(\d+)"[^>]*>[\s\S]{0,400}?onlydatacenters/i);
      sid = m ? +m[1] : 218;
    } catch (e) {
      sid = 218;
    }
  }
  window.ODC_SITE = sid;
  say("using siteId " + sid);

  // 1. Upload cleaned catalog files, origin-agnostic embed-map.html, brand SVGs and 14 i18n dicts.
  //    The XML sitemaps stay out: the CMS refuses .xml template files, and data/sitemaps/robots.txt would point crawlers at an
  //    index the site cannot serve. The CMS's own robots.txt, sitemap.xml and .txt sitemaps stay as they are.
  const I18N_LANGS = ["es", "zh", "hi", "ar", "pt", "fr", "ru", "ja", "de", "ko", "id", "it", "nl", "sv"];
  const uploads = [
    ["data/site/points.json", "dc/points.json"],
    ["data/site/summary.json", "dc/summary.json"],
    ["data/site/pages.json", "dc/pages.json"],
    ["data/site/layers.json", "dc/layers.json"],
    ["data/site/sites/IN.json", "dc/sites/IN.json"],
    ["data/site/sites/US.json", "dc/sites/US.json"],
    ["cms/embed-map.html", "embed/map.html"],
    ["cms/engineer-portrait.css", "engineer-portrait.css"],
    ["img/brand/logo.svg", "brand/logo.svg"],
    ["img/brand/word.svg", "brand/word.svg"],
    ["img/brand/favicon.svg", "favicon.svg"],
    ...I18N_LANGS.map((c) => ["data/site/i18n/" + c + ".json", "dc/i18n/" + c + ".json"]),
  ];
  const FILES = {
    AIHUB: "ai", PIPE: "pipeline", BRAND: "brand", PHOTO: "photos", SAT: "satellite",
    CO: "company", LOGO: "logos", DATA: "data", NEAR: "near", CALC: "calc",
    CMP: "compare", CITE: "cite", INSIDE: "inside", C3D: "campus3d", RMK: "remarkable",
    GLOSS: "gloss", AIR: "airflow", EXPL: "explore", GUIDE: "guide", WHY: "why",
    CMD: "command", I18N: "i18n", FAC: "facility",
  };
  // Everything is fetched before the first write, so a missing file can't leave the CMS half updated
  const EDITABLE = /\.(j2|css|js|json|html|svg|txt|csv)$/;
  const refused = uploads.filter(([, dst]) => !EDITABLE.test(dst)).map(([, dst]) => dst);
  if (refused.length) throw new Error("the CMS does not accept " + refused.join(", ") + "; nothing was changed");
  for (const [src] of uploads) await raw(src);
  for (const file of ["dc", ...Object.values(FILES)]) for (const ext of ["css", "js"]) await raw("cms/" + file + "." + ext);
  say("fetched " + got.size + " files");
  for (const [src, dst] of uploads) {
    await put(dst, await raw(src));
    say("uploaded " + dst);
  }
  const S = JSON.parse(await raw("data/site/summary.json"));

  // 2. Refresh style.css and site.js (Atlas + dc.* + all 23 labelled blocks)
  for (const [path, ext] of [["style.css", "css"], ["site.js", "js"]]) {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const atlas = await (await fetch("/t/atlas/" + path)).text();
    const parts = [atlas + "\n" + await raw("cms/dc." + ext)];
    for (const m of live.matchAll(/\/\* ([A-Z0-9]{2,8})-START \*\/[\s\S]*?\/\* \1-END \*\//g)) {
      const name = m[1];
      parts.push(FILES[name] ? "/* " + name + "-START */\n" + await raw("cms/" + FILES[name] + "." + ext) + "\n/* " + name + "-END */" : m[0]);
    }
    const have = new Set([...live.matchAll(/\/\* ([A-Z0-9]{2,8})-START \*\//g)].map((m) => m[1]));
    for (const [name, file] of Object.entries(FILES)) {
      if (!have.has(name)) parts.push("/* " + name + "-START */\n" + await raw("cms/" + file + "." + ext) + "\n/* " + name + "-END */");
    }
    // the 3D builder's file may still carry the old name
    await put(path, parts.join("\n").replaceAll("Only Data" + " Centers", "ODC Matrix").replaceAll("ONLY DATA" + " CENTERS", "ODC MATRIX") + "\n");
    say(path + ": base + " + (parts.length - 1) + " blocks");
  }

  // 3. Ensure CSP extra_hosts include external data/tile origins
  const sec = await api("GET", "/api/sites/" + sid + "/security");
  const st = sec.settings || sec;
  await api("PUT", "/api/sites/" + sid + "/security", {
    extra_hosts: [...new Set((st.extra_hosts || []).concat(["tile.openstreetmap.org", "api.open-meteo.com", "api.carbonintensity.org.uk", "raw.githubusercontent.com"]))],
    report_only: !!st.report_only,
  });
  say("security extra_hosts verified");

  // 4. Upgrade static editorial pages & campus-3d breadcrumb + SEO metadata
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(
    /data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g,
    (_, id, s) => { P[s || "index"] = +id; return ""; }
  );
  async function upsertPage(slug, title, blocks, seoTitle, seoDesc) {
    let id = P[slug];
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    await api("PATCH", "/api/pages/" + id, { title, blocks, in_menu: false, seo_title: seoTitle, seo_description: seoDesc });
    say("patched page: " + slug);
  }
  const gw = (v) => (v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 }) + " GW";
  const heroWhat = "An open intelligence platform and 3D engineering studio mapping where the internet, cloud, and AI physically run: " + fmt(S.total) + " data centers across " + S.countries.length + " countries and " + S.ai + " frontier AI megacampuses (" + gw(S.ai_power_mw) + " operating, " + gw(S.ai_power_mw_planned) + " planned), each linked to nearby substations, power plants, grid rates, water stress, satellite imagery, SEC capex filings, and daily county zoning news. Track the global buildout in the live Command Center and GW pipeline, run power and cooling calculators, or step inside our 3D Campus Studio to generate a megawatt facility, rack liquid-cooled AI servers and power rails in the hall, and work live shifts in Play Engineer.";
  const heroWho = "Built for: Engineers, developers & utilities sizing power, cooling, and grid capacity · Investors, analysts & journalists verifying AI compute, capex, and build timelines · Policymakers & neighbors checking what operates or is proposed nearby · Students & builders learning how data centers work from substation to rack — free, open, and cited to public sources.";
  if (P.index) {
    const bDoc = new DOMParser().parseFromString(await (await fetch("/sites/" + sid + "/builder/" + P.index, { cache: "no-store" })).text(), "text/html");
    const bdEl = bDoc.querySelector("#builder-data");
    if (!bdEl) throw new Error("homepage #builder-data not found");
    const bd = JSON.parse(bdEl.textContent);
    const bp = bd.page || bd;
    const blocks = bd.blocks || bp.blocks || [];
    const hero = blocks.find((b) => b && (b.type === "hero" || (b.data && "kicker" in b.data && "text" in b.data)));
    if (!hero) throw new Error("homepage hero block not found");
    hero.data.kicker = "Only Data Centers";
    hero.data.heading = "ODC Matrix";
    hero.data.text = heroWhat + "\n\n" + heroWho;
    hero.data.button_text = "Find a Data Center";
    hero.data.button_link = "directory";
    for (const b of blocks) {
      if (b && b.type === "html" && b.data && typeof b.data.html === "string") {
        b.data.html = b.data.html.replaceAll("3,637 data center sites", fmt(S.total) + " data center sites");
      }
    }
    await api("PATCH", "/api/pages/" + P.index, {
      blocks,
      seo_title: "ODC Matrix: data center map, AI campuses and 3D builder",
      seo_description: "Map of " + fmt(S.total) + " data centers in " + S.countries.length + " countries and " + S.ai + " AI campuses, with their power, owners, costs and news, plus calculators and a 3D campus builder.",
    });
    say("patched page: index hero & SEO");
  }
  await upsertPage("about", "About", [nb("html", { html:
    "<h1>About ODC Matrix</h1>" +
    "<p class=\"dc-lead\">ODC Matrix is a free public guide to the buildings where the internet and artificial intelligence physically live. It puts every data center we can find on one map, follows the giant AI campuses being built, and explains what they are and what they need, in plain language and with a source for every fact.</p>" +
    "<h2>What is in it</h2><ul><li><strong>" + fmt(S.total) + " data center sites</strong> in " + S.countries.length + " countries, from OpenStreetMap, where volunteers map data centers from aerial images, signs and public records. Buildings of one campus are joined into one site. Explore them on the <a href=\"map.html\">world map</a> or in the <a href=\"directory.html\">directory</a>.</li>" +
    "<li><strong>" + S.ai + " frontier AI campuses</strong> from Epoch AI's AI data centers database: power today and when finished, AI chips, owners and users with Epoch's confidence, capital cost and a dated history of construction. See <a href=\"ai.html\">all AI campuses</a> or try the <a href=\"campus-3d.html\">3D campus builder</a>.</li></ul>" +
    "<h2>How to read a record</h2><p>Power is the facility's electrical capacity. An H100-equivalent is the computing power of one NVIDIA H100 chip, a common yardstick for AI computing. Confidence labels (confirmed, likely, speculative) are Epoch AI's. A footprint is the area mapped in OpenStreetMap. Where a campus has no public address it is placed at its town and marked approximate. Read our <a href=\"methodology.html\">methodology</a> and <a href=\"sources.html\">sources and licences</a>.</p>" +
    "<h2>Our approach</h2><p>We report what is known and link to where it comes from. Data centers carry a great deal of the world's work and much of what comes next; they also need a great deal of power, water and land. We aim to show both clearly and fairly. Download raw datasets from <a href=\"data.html\">open data</a> or <a href=\"contact.html\">send a correction</a>.</p>" +
    "<h2>Not affiliated</h2><p>ODC Matrix is a free public project from Tenshi Systems. It isn't connected with any data center operator, AI company, Epoch AI or OpenStreetMap.</p>" })],
    "About ODC Matrix: mission, scope and methodology",
    "Learn how ODC Matrix maps " + fmt(S.total) + " data center sites across " + S.countries.length + " countries and " + S.ai + " frontier AI campuses using open public data.");

  await upsertPage("sources", "Credits", [nb("html", { html:
    "<h1>Credits and licences</h1>" +
    "<p class=\"dc-lead\">Every number, map pin, and grid estimate on ODC Matrix traces back to an open public dataset. See our <a href=\"methodology.html\">methodology</a> or grab CSV/GeoJSON files on the <a href=\"data.html\">open data</a> page.</p>" +
    "<ul><li><strong>Design:</strong> <a href=\"https://tenshisystems.com/\">Tenshi Systems</a>.</li><li><strong>Data center sites:</strong> &copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap contributors</a>, available under the <a href=\"https://opendatacommons.org/licenses/odbl/\">Open Database License (ODbL)</a>. Our catalogue of sites is a derived database under the same licence.</li>" +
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
    "<li><strong>Household comparison:</strong> an average U.S. home uses about 10,800 kWh of electricity a year (U.S. Energy Information Administration), an average draw of about 1.23 kW.</li><li><strong>News:</strong> headlines found through <a href=\"https://www.gdeltproject.org/\">the GDELT Project</a>, each linking to its publisher.</li><li><strong>Fonts and software:</strong> <a href=\"https://rsms.me/inter/\">Inter</a> and <a href=\"https://github.com/adobe-fonts/source-sans\">Source Sans 3</a> (SIL Open Font License); 3D scenes drawn with <a href=\"https://threejs.org/\">three.js</a> (MIT License).</li></ul>" +
    "<p>Spotted a missing or outdated source? <a href=\"contact.html\">Let us know</a>.</p>" })],
    "Credits and licences | ODC Matrix",
    "Full attributions and open licences behind ODC Matrix: OpenStreetMap (ODbL), Epoch AI (CC BY 4.0), EIA, Ember, WRI Aqueduct, and U.S. Census.");

  await upsertPage("contact", "Contact", [
    nb("html", { html: "<h1>Contact and corrections</h1><p class=\"dc-lead\">Send a correction, report a missing data center, share a primary source, or ask a question about the dataset. If you are updating a specific site, include the link to its page in the <a href=\"directory.html\">directory</a>.</p><p class=\"dc-small\">Looking for licensing details or bulk downloads first? Check <a href=\"sources.html\">sources and licences</a>, <a href=\"methodology.html\">methodology</a>, and <a href=\"data.html\">open data</a>.</p>" }),
    nb("contact_form", { preset: "contact", heading: "Send a message" })],
    "Contact and corrections | ODC Matrix",
    "Report a missing data center, submit a record correction, or reach the ODC Matrix team.");

  await upsertPage("privacy", "Privacy", [nb("html", { html:
    "<h1>Privacy</h1><p class=\"dc-lead\">ODC Matrix has no accounts and no advertising. It counts visits with Google Analytics and loads some maps and pictures from other services. This page says what that involves.</p><h2>Visitor statistics</h2><p>Google Analytics, loaded through Google Tag Manager, records the pages you open, how far you scroll, searches on the site, links you follow to other sites, file downloads, video plays and whether a form was started or sent. It also records your device, browser, approximate location and the site that sent you here. It sets cookies whose names start with <code>_ga</code>, which can last up to two years. <a href=\"https://policies.google.com/technologies/partner-sites\" rel=\"noopener\" target=\"_blank\">How Google uses this information</a>.</p><p>To opt out, block cookies for this site in your browser or install <a href=\"https://tools.google.com/dlpage/gaoptout\" rel=\"noopener\" target=\"_blank\">Google's opt-out add-on</a>. Everything on the site works without them.</p><h2>Messages you send</h2><p>Messages sent through the <a href=\"contact.html\">contact form</a> reach the project inbox. Your email address is used only to reply.</p><h2>Saved in your own browser</h2><p>Your language, your list of sites to compare and your progress in the 3D campus builder stay in your browser. They are not sent to us. Clearing your browser's site data removes them.</p><h2>Services that load as you browse</h2><p>Some pages load content straight from other services, which see your IP address as any website does: map tiles from OpenStreetMap, aerial and satellite pictures from the U.S. Geological Survey and EOX, photographs from Wikimedia Commons, weather from Open-Meteo, British grid data from the Carbon Intensity API, news files from GitHub, and the homepage globe from tenshisystems.com.</p><h2>Questions</h2><p>Ask through the <a href=\"contact.html\">contact form</a>. How the site and its data are licensed is on the <a href=\"terms.html\">terms</a> and <a href=\"sources.html\">credits</a> pages.</p>" })],
    "Privacy policy | ODC Matrix",
    "How ODC Matrix handles your data: no accounts or ads, visitor statistics with Google Analytics, contact messages and the services its maps use.");

  await upsertPage("terms", "Terms", [nb("html", { html:
    "<h1>Terms</h1>" +
    "<p class=\"dc-lead\">ODC Matrix is provided as is, for public information and research.</p>" +
    "<p>Figures for power, chips and costs are estimates from public sources and can change or be incomplete; check the linked sources before relying on them for engineering, legal, or financial decisions. The catalogue of sites is available under the ODbL and AI campus data under CC BY 4.0, with full credits on the <a href=\"sources.html\">Credits page</a>. Download files on <a href=\"data.html\">open data</a> or read our <a href=\"privacy.html\">privacy policy</a>.</p>" })],
    "Terms of use | ODC Matrix",
    "Terms of use for ODC Matrix: how the map, data and downloads may be used, and how to credit the open-data sources behind them.");

  await upsertPage("campus-3d", "3D campus builder", [nb("html", { html:
    '<p class="dc-kicker">AI campuses · 3D</p><h1>Build a data center campus in 3D</h1><p class="dc-lead">Set the power, the halls, the cooling and the weather, and a whole campus is generated in front of you: the halls, the rooftop cooling and its steam, the generator yard, the substation and the power line in. Click a hall to see inside.</p>' +
    '<div class="dc-campus3d"></div>' +
    '<p class="dc-small">Everything here is drawn by code from typical engineering figures (about 2.75 MW per backup generator, rooftop cooling sized to each hall’s load, PUE and water use by cooling method): an illustration of how the pieces scale, not the plan of any real site. On an AI campus page, <b>Build it in 3D</b> starts from that campus’s planned power.</p>' })],
    "Build a data center campus in 3D | ODC Matrix",
    "Generate a data center campus in 3D from its power, halls, cooling and weather: halls, cooling towers, generators and substation, with a look inside the halls.");

  const escHtml = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const guideHtml = (heading, cards, links) =>
    '<section class="dc-page-guide" aria-label="' + escHtml(heading) + '"><h2>' + escHtml(heading) + '</h2><div class="dc-pg-grid">' +
    cards.map(([t, p]) => '<article class="dc-pg-card"><h3>' + escHtml(t) + "</h3><p>" + escHtml(p) + "</p></article>").join("") +
    '</div><div class="dc-pg-links" aria-label="Related guides and data">' +      // the CMS removes <nav> tags
    links.map(([t, u]) => '<a href="' + escHtml(u) + '">' + escHtml(t) + " →</a>").join("") + "</div></section>";

  await upsertPage("command", "Command Center", [nb("html", { html:
    '<div class="dc-cc"><header class="cc-top"><div><p class="cc-kick"><span class="cc-live"></span>Command Center</p><h1>The data center industry, live</h1><p>Every site we can find, the AI campuses being built, the power coming online and today&#39;s news, on one screen.</p></div></header></div>' +
    guideHtml("How to read the Command Center", [
      ["Open catalog baseline", "Combines " + fmt(S.total) + " OpenStreetMap data center sites across " + S.countries.length + " countries with " + S.ai + " frontier AI megacampuses tracked by Epoch AI."],
      ["Forward GW & grid context", "Tracks phased MW additions due online over the next 12 months alongside state (EIA) and national (Ember) grid carbon and power baselines."],
      ["Live siting coverage", "Surfaces daily county hearings, approvals, moratoriums, power deals, and water reporting indexed through GDELT, each linking to its publisher."],
    ], [["World map", "map.html"], ["Build pipeline", "pipeline.html"], ["Proposed projects", "projects.html"], ["Calculators", "calculators.html"], ["Open data", "data.html"]]) })],
    "Command Center: live data center dashboard | ODC Matrix",
    "Live dashboard of " + fmt(S.total) + " data centers, " + S.ai + " AI campuses, upcoming GW additions, top operators, grid carbon baselines, and daily siting news.");

  await upsertPage("map", "Map", [nb("html", { html:
    '<h1>The data center map</h1><p>Every data center site in the catalogue. Filter by company, country or status, or show only the AI campuses. Click a site for its record.</p><div class="dc-map"></div>' +
    guideHtml("Reading the map and infrastructure layers", [
      ["Scaled AI campuses", "Ordinary OpenStreetMap sites render as uniform pins, while Epoch AI megacampuses scale by electrical capacity (MW/GW) so gigawatt hubs stand out."],
      ["Grid & power overlays", "Toggle nearest transmission substations and power plants of 1 MW or more within 50 km of mapped data centers—covering site corridors, not every asset worldwide."],
      ["Watershed stress", "WRI Aqueduct 4.0 scores indicate local baseline water stress around each site from low to extremely high, or arid / low-use where applicable."],
    ], [["What's near me", "near.html"], ["AI campuses from space", "satellite.html"], ["What runs here?", "what-runs-here.html"], ["Open data", "data.html"]]) })],
    "World map of data centers and AI campuses | ODC Matrix",
    "Interactive map of " + fmt(S.total) + " data centers in " + S.countries.length + " countries with power-scaled AI campuses, substations, power plants, and water stress.");

  await upsertPage("directory", "Directory", [nb("html", { html:
    '<h1>The data center directory</h1><p>Search ' + fmt(S.total) + ' sites by name, company or place. Click a column to sort; every site opens its own record.</p><div class="dc-dir"></div>' +
    guideHtml("What is in the directory", [
      ["Five facility types", "Covers colocation buildings, hyperscale cloud campuses, carrier hotels and internet exchanges, enterprise halls, and frontier AI training sites."],
      ["What each record pairs", "Links reported power and mapped OpenStreetMap building footprints (m²) to the nearest transmission substations, power plants, grid mix, and WRI Aqueduct water stress."],
      ["Verify or reuse the data", "Line up to four sites side by side in Compare, download CSV or GeoJSON bundles from Open data, or flag an update with a public source link."],
    ], [["Compare sites", "compare.html"], ["World map", "map.html"], ["Open data", "data.html"], ["Methodology", "methodology.html"], ["Submit a correction", "contact.html"]]) })],
    "Directory of data centers by company and country | ODC Matrix",
    "Search and sort " + fmt(S.total) + " data centers across " + S.countries.length + " countries by name, operator, status, state, county, footprint, and AI campus power.");

  await upsertPage("ai", "AI campuses", [nb("html", { html:
    '<h1>The AI campuses</h1><p>The largest data centers built for artificial intelligence, tracked by <a href="https://epoch.ai/data/ai-data-centers">Epoch AI</a> from satellite images, building permits and company announcements: how much power each draws today and when finished, how many AI chips it holds, who owns and uses it, and what it costs.</p><div class="dc-ai"></div>' +
    guideHtml("Understanding frontier AI campuses", [
      ["Why campuses reach gigawatts", "Large training clusters link tens or hundreds of thousands of accelerators in one campus, driving 100 MW to 2.8 GW loads, 345–500 kV substations, and direct-to-chip liquid cooling."],
      ["Epoch AI confidence tiers", "Owner, user, power, and H100-equivalent figures carry confirmed, likely, or speculative labels based on satellite imagery, permits, and public disclosures."],
      ["Shell vs. silicon capex", "Typical 2026 cost guides place the building, power, and cooling shell around $10–15M/MW, while high-density AI chips often add $25–35M/MW on top."],
    ], [["3D Campus Builder", "campus-3d.html"], ["AI campuses from space", "satellite.html"], ["Build pipeline", "pipeline.html"], ["How AI is trained", "learn-training.html"], ["Cooling and water", "learn-cooling.html"]]) })],
    "Largest AI data centers: power, chips and costs | ODC Matrix",
    "Explore the " + S.ai + " largest AI data center campuses: " + gw(S.ai_power_mw) + " running today and " + gw(S.ai_power_mw_planned) + " planned, with owners, chips, costs, and timelines.");

  await upsertPage("places", "Places", [nb("html", { html:
    '<h1>Data centers by place</h1><p>Choose a country, a U.S. state or a county to see its data centers, the companies that run them and the AI campuses being built there.</p><div class="dc-places"></div>' +
    guideHtml("Why data centers cluster where they do", [
      ["Low-latency metro hubs", "Markets like Northern Virginia, Dallas, Silicon Valley, Frankfurt, London, Dublin, Singapore/Johor, and Tokyo anchor cloud regions and carrier exchanges near users."],
      ["Gigawatt power corridors", "Frontier AI training sites increasingly expand into rural corridors across Wisconsin, Louisiana, Texas, Indiana, Ohio, and the Nordics where land and bulk power align."],
      ["Local context per market", "Every country, U.S. state, and county page pairs its mapped sites and top operators with local grid mix, electricity prices, and county proposals."],
    ], [["Where data centers go", "learn-siting.html"], ["What's near me", "near.html"], ["Proposed projects", "projects.html"], ["Noise and heat", "neighbors.html"]]) })],
    "Data centers by country, state and county | ODC Matrix",
    "Browse mapped data centers across " + S.countries.length + " countries, every U.S. state, and 300 U.S. counties with operators, power grids, and local AI builds.");

  await upsertPage("pipeline", "Pipeline", [nb("html", { html:
    '<p class="dc-kicker">What is being built</p><h1>The data center pipeline</h1><p class="dc-lead">The AI campuses still under construction or expanding, when their power is due to come online, and how much. Follow the votes, approvals and pauses in <a href="news.html">the news</a>.</p><div class="dc-pipeline"></div>' +
    guideHtml("From proposal to energized megawatts", [
      ["The physical critical path", "New capacity moves through land control and county rezoning, 3–7 year utility interconnection and transformer queues, shell construction, and phased rack bring-up."],
      ["Committed vs. ceiling MW", "Reported planned totals reflect master-plan ceilings or multi-year builds; early phases often energize years before a campus reaches peak nameplate draw."],
      ["Tracking schedule risk", "Cross-check projected energization dates against permitting votes, grid studies, moratoriums, and local reporting updated daily in News and Projects."],
    ], [["Proposed projects", "projects.html"], ["Data center news", "news.html"], ["Power and the grid", "learn-power.html"], ["Calculators", "calculators.html"]]) })],
    "AI data center pipeline: what's being built | ODC Matrix",
    "Track frontier AI data center campuses under construction or expanding, with phased megawatts due online by quarter and permitting risk context.");

  await upsertPage("projects", "Proposed projects", [nb("html", { html:
    '<p class="dc-kicker">Updated daily</p><h1>Proposed data center projects</h1><p class="dc-lead">Where data centers are being proposed, debated, approved or paused across the United States, county by county, gathered from the news. Each place shows the companies, investment, power and land the headlines name, and the headlines themselves.</p><div class="dc-projects"></div>' +
    guideHtml("How proposed U.S. projects are compiled", [
      ["Local public record signals", "Daily updates aggregate county reporting on planning commission dockets, tax-abatement votes, water and sewer agreements, utility resource plans, and moratoriums."],
      ["Reported vs. verified status", "Investment dollars, MW, and acreage reflect what local news stories name; projects frequently resize, split into phases, or pause before groundbreaking."],
      ["Checking impact nearby", "Residents, planners, and reporters can inspect existing mapped sites near any U.S. ZIP code, review acoustic and heat basics, and compare policy arguments."],
    ], [["What's near me", "near.html"], ["Noise and heat", "neighbors.html"], ["The debate", "debate.html"], ["Data center news", "news.html"]]) })],
    "Proposed data centers in the U.S. by county | ODC Matrix",
    "Daily U.S. tracker of proposed, approved, debated, and paused data center projects by county, with named operators, megawatts, investment, and acreage.");

  await upsertPage("news", "News", [nb("html", { html:
    '<p class="dc-kicker">Updated daily</p><h1>Data center news</h1><p class="dc-lead">Headlines about data centers from around the world, sorted by what they are about: approvals, votes and hearings, opposition, pauses, power, water and new projects. Filter by U.S. state or company.</p><div class="dc-news"></div>' +
    guideHtml("How news coverage is organized", [
      ["Topic classification", "Headlines collected through GDELT are tagged across approvals, votes and hearings, opposition, pauses or moratoriums, power deals, water use, and new builds."],
      ["Filter by state or operator", "Narrow coverage to a U.S. state or major operator to follow regional permitting patterns, utility tariffs, and campus expansion milestones."],
      ["Verify primary filings", "Headlines link straight to their publishers. Pair news items with Epoch AI timelines, county project logs, and official utility or zoning filings before citing figures."],
    ], [["Proposed projects", "projects.html"], ["Build pipeline", "pipeline.html"], ["Command Center", "command.html"], ["The debate", "debate.html"]]) })],
    "Data center news: approvals, votes, power and water | ODC Matrix",
    "Daily global data center headlines tagged by approvals, votes, opposition, moratoriums, power, water, and new builds—filterable by U.S. state or company.");

  await upsertPage("compare", "Compare data centers", [nb("html", { html:
    '<p class="dc-kicker">Compare</p><h1>Compare data centers side by side</h1><p class="dc-lead">Pick up to four sites with the <b>+ Compare</b> button on their pages, or load a preset matchup below to line up operator, status, power, AI compute, cost, water, footprint, and the local grid.</p><div class="dc-compare"></div>' +
    guideHtml("Reading side-by-side comparisons fairly", [
      ["Power basis matters", "IT equipment load excludes cooling and electrical losses (PUE). Power figures appear only for Epoch AI frontier campuses; blank or dash entries mean unstated, not zero."],
      ["Footprint vs. parcel area", "OpenStreetMap building footprint (m²) measures mapped hall structures rather than total land acreage, setbacks, substation yards, or future expansion pads."],
      ["Grid context is regional", "Low-carbon share, largest generation source, and industrial ¢/kWh prices come from U.S. state (EIA) or country (Ember) baselines rather than site-specific power contracts."],
    ], [["Methodology", "methodology.html"], ["Calculators", "calculators.html"], ["Power and the grid", "learn-power.html"], ["Open data", "data.html"]]) })],
    "Compare data centers side by side | ODC Matrix",
    "Compare up to four data centers and AI campuses side by side—power, H100e compute, cost, water, footprint, operator, and grid mix—with shareable links and CSV.");

  await upsertPage("models", "AI models", [nb("html", { html:
    '<p class="dc-kicker">The AI hub · Data</p><h1>AI models</h1><p class="dc-lead">Every notable AI model since 1950 that Epoch AI tracks, placed by how much computation it took to train. The upward sweep is why AI needs ever larger data centers.</p><div class="ai-models"></div>' +
    guideHtml("What training compute means physically", [
      ["Reading the FLOP curve", "Standard pretraining compute scales roughly as 6 × parameters × tokens, turning directly into GPU-months, rack power density, and megawatt-hours of electricity."],
      ["Why campuses keep growing", "Since 2010, frontier training compute has grown roughly 4–5× per year, driving dedicated campuses built around liquid cooling and synchronous high-speed fabrics."],
      ["Training vs. inference", "One-time training runs dominate headlines, while serving daily user prompts and reasoning models consumes a rapidly rising share of continuous fleet power."],
    ], [["How AI is trained", "learn-training.html"], ["Training vs. answering", "learn-answering.html"], ["Energy per answer", "learn-energy-per-answer.html"], ["Calculators", "calculators.html"]]) })],
    "AI models: training compute, chips and cost | ODC Matrix",
    "Explore notable AI models since 1950 from Epoch AI with training FLOPs, parameter counts, chips, cost estimates, and the physical power behind frontier scaling.");

  await upsertPage("chips", "AI chips", [nb("html", { html:
    '<p class="dc-kicker">The AI hub · Data</p><h1>AI chips</h1><p class="dc-lead">The accelerators that train and run AI, by speed, memory, power and launch price. Read <a href="learn-chips.html">AI chips, explained</a> for what the numbers mean.</p><div class="ai-chips"></div>' +
    guideHtml("Three specs that drive hall design", [
      ["Tensor throughput (FP8/BF16)", "Higher matrix compute per watt dictates how many H100-equivalents fit inside a fixed utility interconnection and power envelope."],
      ["HBM memory & bandwidth", "Model size and serving speed hinge on high-bandwidth memory capacity and TB/s transfer rates across chip-to-chip links inside each rack."],
      ["Thermal envelope (TDP)", "Rising chip and rack power pushes operators past air cooling limits into direct-to-chip cold plates, coolant distribution units (CDUs), and rear-door exchangers."],
    ], [["AI chips, explained", "learn-chips.html"], ["Inside a data center", "inside.html"], ["Field guide", "field-guide.html"], ["3D Campus Builder", "campus-3d.html"]]) })],
    "AI chips compared: speed, memory, power and price | ODC Matrix",
    "Compare NVIDIA, Google, AMD, Amazon, and Huawei AI accelerators by FP8/BF16 throughput, HBM memory bandwidth, TDP thermal draw, and launch price.");

  await upsertPage("compute", "Who owns the compute", [nb("html", { html:
    '<p class="dc-kicker">The AI hub · Data</p><h1>Who owns the AI compute</h1><p class="dc-lead">How much AI computing power the largest companies own, how many AI chips each designer has sold, and which countries import them.</p><div class="ai-compute"></div>' +
    guideHtml("How global AI compute is tracked", [
      ["H100-equivalent yardstick", "Fleets spanning different chip generations are normalized into NVIDIA H100-equivalents so owners, clouds, and countries can be compared on one scale."],
      ["Supply-chain constraints", "Realized capacity depends on leading-edge foundry wafers, advanced packaging (CoWoS), HBM stacks, high-voltage transformers, and grid interconnection queues."],
      ["Owner vs. host location", "Companies owning compute often lease halls from colocation providers across jurisdictions, while trade and export-control rules shape where chips ship."],
    ], [["AI campuses", "ai.html"], ["Companies", "companies.html"], ["AI chips", "chips.html"], ["AI models", "models.html"]]) })],
    "Who owns the world's AI chips | ODC Matrix",
    "Track H100-equivalent AI compute owned by major clouds and labs, global chip shipments by designer, and country-level AI accelerator imports.");

  // 5. Canonical 8-item header + CTA and 4-column (10+9+9+7) footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header = Object.assign(ch.header || {}, {
    enabled: true,
    show_name: !(ch.header || {}).logo_media,
    show_phone: false,
    menu: "custom",
    cta_text: "Find a Data Center",
    cta_link: "directory",
    links: L([["Home", "index"], ["Map", "map"], ["AI Campuses", "ai"], ["News", "news"], ["Places", "places"], ["AI Hub", "ai-hub"], ["About", "about"], ["Contact", "contact"]]),
  });
  ch.footer = Object.assign(ch.footer || {}, {
    enabled: true,
    show_contact: false,
    about: "Every data center we can find and the AI campuses being built, on one map, with a source for every fact. A free public project from Tenshi Systems.",
    columns: [
      { heading: "Explore", links: L([["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Compare sites", "compare"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]) },
      { heading: "AI & Pipeline", links: L([["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]) },
      { heading: "Learn", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]) },
      { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) },
    ],
    copyright: "© 2027 · Design by Tenshi Systems",
  });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("chrome updated (8-item header + 35-link 4-col footer)");

  // 6. Deploy once
  if (O.deploy) {
    const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "ODC Matrix: pre-launch polish and domain readiness" });
    say("deployed: " + (d.build && d.build.status) + " " + (d.url || ""));
  }
  say("LAUNCH READY");
  window.ODC_DONE = true;
})().catch((e) => {
  (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message);
  console.error("[ODC-LAUNCH] STOPPED:", e);
  window.ODC_DONE = true;
});
