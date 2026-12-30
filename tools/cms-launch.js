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
      seo_title: "ODC Matrix: global data center & AI infrastructure intelligence + 3D studio",
      seo_description: "Open intelligence atlas and 3D engineering studio for " + fmt(S.total) + " data centers in " + S.countries.length + " countries and " + S.ai + " AI megacampuses—built for engineers, investors, journalists, policymakers, neighbors, and students.",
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
    "<h1>Privacy</h1>" +
    "<p class=\"dc-lead\">ODC Matrix has no accounts, no advertising, and does not track you across websites.</p>" +
    "<p>Messages sent through the <a href=\"contact.html\">contact form</a> reach the project inbox; your email address is used only to reply. Interactive maps load tiles from OpenStreetMap, which sees your IP address as any website does. For details on how our site and open datasets are licensed, see <a href=\"terms.html\">terms</a> and <a href=\"sources.html\">sources</a>.</p>" })],
    "Privacy policy | ODC Matrix",
    "ODC Matrix privacy statement: no user accounts, no advertising, and no cross-site tracking.");

  await upsertPage("terms", "Terms", [nb("html", { html:
    "<h1>Terms</h1>" +
    "<p class=\"dc-lead\">ODC Matrix is provided as is, for public information and research.</p>" +
    "<p>Figures for power, chips and costs are estimates from public sources and can change or be incomplete; check the linked sources before relying on them for engineering, legal, or financial decisions. The catalogue of sites is available under the ODbL and AI campus data under CC BY 4.0, with full credits on the <a href=\"sources.html\">Credits page</a>. Download files on <a href=\"data.html\">open data</a> or read our <a href=\"privacy.html\">privacy policy</a>.</p>" })],
    "Terms of use | ODC Matrix",
    "Terms of use and open-data attribution rules for ODC Matrix.");

  await upsertPage("campus-3d", "3D campus builder", [nb("html", { html:
    '<nav class="dc-crumbs"><a href="index.html">Home</a> / <a href="ai.html">AI Campuses</a> / 3D Campus Builder</nav>' +
    '<p class="dc-kicker">AI campuses · 3D</p><h1>Build a data center campus in 3D</h1><p class="dc-lead">Set the power, the halls, the cooling and the weather, and a whole campus is generated in front of you: the halls, the rooftop cooling and its steam, the generator yard, the substation and the power line in. Click a hall to see inside.</p>' +
    '<div class="dc-campus3d"></div>' +
    '<p class="dc-small">Everything here is drawn by code from typical engineering figures (about 2.75 MW per backup generator, rooftop cooling sized to each hall’s load, PUE and water use by cooling method): an illustration of how the pieces scale, not the plan of any real site. On an AI campus page, <b>Build it in 3D</b> starts from that campus’s planned power.</p>' })],
    "Build a data center campus in 3D | ODC Matrix",
    "Generate a data center campus in 3D from its power, halls, cooling and weather: halls, cooling towers, generators and substation, with a look inside the halls.");

  // 5. Canonical 8-item header + CTA and 4-column (9+9+9+7) footer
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
      { heading: "Explore", links: L([["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]) },
      { heading: "AI & Pipeline", links: L([["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]) },
      { heading: "Learn", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]) },
      { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) },
    ],
    copyright: "© 2027 · Design by Tenshi Systems",
  });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("chrome updated (8-item header + 34-link 4-col footer)");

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
