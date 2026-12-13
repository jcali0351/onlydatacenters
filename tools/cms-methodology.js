/* Only Data Centers: the methodology page -> Tenshi CMS (window.ODC = { raw, siteId: 218, deploy, refresh }; eval this file).
   Linked from the "Last updated" line on every generated page and from the footer. */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-METHOD]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (method, url, body) => { const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.siteId;
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  const S = await (await fetch(O.raw + "data/site/summary.json", { cache: "no-store" })).json();
  const html = '<div class="ai-read"><p class="dc-kicker">About the data</p><h1>How Only Data Centers is built</h1>' +
    '<p class="dc-lead">Every number on this site comes from a public source, and every record links to where it came from. This page explains what we include, how we put it together, how often it changes and how to tell us when something is wrong.</p>' +
    "<h2>What is in the catalogue</h2><ul>" +
    "<li><b>" + S.total.toLocaleString("en-US") + " data center sites in " + S.countries.length + " countries</b>, from OpenStreetMap: every feature tagged as a data center (telecom=data_center or building=data_center). Buildings of one campus that sit within 300 m of each other and share an operator, or have no name or operator, are joined into one site.</li>" +
    "<li><b>" + S.ai + " frontier AI campuses</b> from Epoch AI's AI data centers database: power, chips, owners and users with Epoch's confidence labels, costs and a dated construction history. Each is joined to the OpenStreetMap site it sits on when the owner matches and the site is within 3 km; otherwise it stands as its own record. Campuses without a public address are placed at their town or county and marked approximate.</li></ul>" +
    "<h2>Context for each site</h2><ul>" +
    "<li><b>Nearest town</b>, <b>transmission substations</b> (60 kV and up) and <b>power plants</b> (1 MW and up) from OpenStreetMap, measured as straight-line distances.</li>" +
    "<li><b>Electricity mix:</b> countries from Ember (via Our World in Data); U.S. states from the U.S. Energy Information Administration. <b>Prices:</b> EIA Electric Power Monthly.</li>" +
    "<li><b>Water risk</b> for the surrounding river basin from WRI Aqueduct 4.0. <b>People</b> from the U.S. Census American Community Survey.</li>" +
    "<li><b>Live conditions</b> from Open-Meteo, and Great Britain's grid carbon intensity from the National Energy System Operator.</li></ul>" +
    "<h2>How often it changes</h2><ul>" +
    "<li><b>News:</b> gathered twice a day.</li>" +
    "<li><b>Catalogue, AI campuses and context:</b> rebuilt from the sources regularly; each page shows the date it was last built.</li>" +
    "<li><b>Live weather and grid carbon:</b> fetched when you open a record.</li></ul>" +
    "<h2>Confidence</h2><p>Owners and users of AI campuses carry Epoch AI's labels: <b>confirmed</b> (stated by the company or official documents), <b>likely</b> and <b>speculative</b>. Power, chips and costs for AI campuses are Epoch AI's estimates from satellite images, permits and announcements. OpenStreetMap is mapped by volunteers: it is detailed in some places and thin in others, so a missing site means only that nobody has mapped it yet.</p>" +
    "<h2>What we leave out</h2><p>We do not republish databases whose terms forbid it (PeeringDB, for example), we do not use other sites' write-ups, and we do not name an owner without a source. Headlines in the news feed are tagged automatically and link to the publishers.</p>" +
    "<h2>Corrections</h2><p>If something is wrong or missing, <a href=\"contact.html\">tell us</a>, with a link to the page and a source if you have one. Fixes to OpenStreetMap itself reach this site at the next rebuild.</p>" +
    '<p class="dc-small">Licences: sites © OpenStreetMap contributors (ODbL); AI data © Epoch AI (CC BY 4.0); water risk © WRI (CC BY 4.0); electricity mix © Ember / Our World in Data (CC BY 4.0); U.S. government data in the public domain. See <a href="sources.html">Sources</a>.</p></div>';
  let id = P.methodology, isNew = !id;
  if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title: "Methodology", slug: "methodology" })).id; }
  if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title: "Methodology", blocks: [nb("html", { html })], in_menu: false,
    seo_title: "How Only Data Centers is built: sources, method and corrections | Only Data Centers",
    seo_description: "Where every number on Only Data Centers comes from, how sites are merged, how often the data changes, what confidence labels mean and how to send corrections." });
  say("methodology page " + id);
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = (ch.footer.columns || []).find((c) => c.heading === "About");
  if (col && !col.links.some((l) => l.link === "methodology")) { col.links.splice(1, 0, { label: "Methodology", link: "methodology" }); }
  const ex = (ch.footer.columns || []).find((c) => c.heading === "Explore");
  if (ex && !ex.links.some((l) => l.link === "companies")) ex.links.push({ label: "Companies", link: "companies" });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer: Methodology, Companies");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: methodology" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
