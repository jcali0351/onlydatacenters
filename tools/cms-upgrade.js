/* Only Data Centers: the Command Center, map layers, the headline ticker, more calculators and 14 languages -> Tenshi CMS.
   Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-upgrade.js")).text())
   1. data files: dc/layers.json (tools/build_layers.py), dc/summary.json (with its date), dc/i18n/<code>.json (tools/build_i18n.py)
   2. code: runs tools/cms-refresh.js (base + every block, CMD and I18N included), without deploying
   3. pages: command.html (new); the home page gets the ticker and a Command Center card; the calculators page gets the six
      new calculators (each added only if it isn't there yet, so text edited in the CMS stays)
   4. the header menu gets "Command Center" next to Map; the footer's Explore column gets it too if there is room
   5. deploys. Safe to run again. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-UP]", m); };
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
  const sid = O.siteId; if (!sid) throw new Error("set ODC.siteId");
  const TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });
  const LANGS = ["es", "zh", "hi", "ar", "pt", "fr", "ru", "ja", "de", "ko", "id", "it", "nl", "sv"];

  // 1. data
  await put("dc/layers.json", await (await raw("data/site/layers.json")).text());
  await put("dc/summary.json", await (await raw("data/site/summary.json")).text());
  for (const l of LANGS) await put("dc/i18n/" + l + ".json", await (await raw("data/site/i18n/" + l + ".json")).text());
  say("data: layers, summary, " + LANGS.length + " languages");

  // 2. code
  window.ODC = Object.assign({}, O, { deploy: false });
  eval(await (await raw("tools/cms-refresh.js")).text());
  for (let i = 0; i < 120 && !window.ODC_DONE; i++) await sleep(500);
  const rlog = (window.ODC_LOG || []).slice(); window.ODC_LOG = LOG; window.ODC_DONE = false; window.ODC = O;
  rlog.forEach((m) => say("refresh: " + m));
  if (rlog.some((m) => /STOPPED/.test(m))) throw new Error("code refresh stopped");

  // 3. pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  const blocksOf = async (id) => { const bd = new DOMParser().parseFromString(await (await fetch("/sites/" + sid + "/builder/" + id, { cache: "no-store" })).text(), "text/html");
    return JSON.parse((bd.querySelector("#builder-data") || {}).textContent || "{}").blocks || []; };
  const htmlOf = (b) => (b && b.type === "html" && b.data && b.data.html) || "";

  if (!P.command) {
    const id = (await api("POST", "/api/sites/" + sid + "/pages", { title: "Command Center", slug: "command" })).id; P.command = id;
    await api("PATCH", "/api/pages/" + id, { title: "Command Center", in_menu: false, blocks: [nb("html", { html: '<div class="dc-cc"></div>' })],
      seo_title: "Command Center: the data center industry on one screen | Only Data Centers",
      seo_description: "Every data center site, the AI campuses being built, the AI power coming online next, the biggest operators and today's news, on one live dashboard." });
    say("page: command (new)");
  } else say("page: command (kept)");

  if (P.index) {
    const bl = await blocksOf(P.index); let changed = false;
    if (!bl.some((b) => /dc-ticker/.test(htmlOf(b)))) {   // the ticker sits in "The latest", above the headlines
      const nbx = bl.find((b) => /dc-newsbox/.test(htmlOf(b)));
      if (nbx) { nbx.data.html = nbx.data.html.replace('<div class="dc-newsbox"></div>', '<div class="dc-ticker"></div><div class="dc-newsbox"></div>') +
        '<p class="dc-cc-link"><a href="command.html">Open the Command Center: the whole industry on one screen →</a></p>'; changed = true; }
    }
    const cols = bl.find((b) => b.type === "columns");
    if (cols && cols.data && Array.isArray(cols.data.areas) && cols.data.areas.length < 4 && !cols.data.areas.some((a) => a.button_link === "command")) {   // the CMS allows 4 cards
      cols.data.areas.unshift({ heading: "The Command Center", text: "<p>The whole industry on one screen: every site on a dark world map, the AI power coming online next, the biggest operators, countries side by side and today's news.</p>", button_text: "Open the Command Center", button_link: "command" });
      changed = true;
    }
    if (changed) { await api("PATCH", "/api/pages/" + P.index, { blocks: bl }); say("page: home (ticker, Command Center card)"); } else say("page: home (kept)");
  }

  if (P.calculators) {
    const NEW = [["facility", "A whole facility: power, water and carbon", "The yearly electricity, power bill, cooling water and CO₂ of a data center from its size, efficiency (PUE), water use (WUE) and the grid it runs on."],
      ["racks", "Racks, density and floor space", "How many racks a facility of a given size needs at different densities, the floor space they take, and when air cooling stops being enough."],
      ["cooling", "Heat and cooling", "Every watt the servers draw becomes heat: how many tons of cooling and chillers that takes, and how much air or water must move to carry it away."],
      ["build", "What it costs to build", "Construction cost per megawatt from the 2026 industry cost guides, and the total with the AI chips at the AI campuses Epoch AI tracks."],
      ["training", "Training an AI model", "The computing, GPU-hours, days, rental cost and electricity of one training run, from the model's size and the data it learns from."],
      ["generators", "Backup generators", "How many diesel generators keep a facility running when the grid fails, and how much fuel it stores."]];
    const bl = await blocksOf(P.calculators);
    const hb = bl.find((b) => /dc-calc-/.test(htmlOf(b)));
    if (hb) {
      let h = hb.data.html, add = 0;
      for (const [k, t, d] of NEW) if (!h.includes("dc-calc-" + k + '"')) { h += "<h2>" + t + "</h2><p>" + d + '</p><div class="dc-calc-' + k + '"></div>'; add++; }
      if (add) { hb.data.html = h; await api("PATCH", "/api/pages/" + P.calculators, { blocks: bl, seo_description: "Free data center calculators: facility power, water and carbon, power cost, GPU sizing, racks and floor space, cooling, construction cost, AI training cost, backup generators, uptime tiers and latency." }); }
      say("page: calculators (+" + add + ")");
    } else say("page: calculators: no calculator block found, left alone");
  }

  // 4. menu and footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const hasCmd = (arr) => JSON.stringify(arr || []).includes('"command"');
  if (ch.header && Array.isArray(ch.header.links) && !hasCmd(ch.header.links)) {
    const i = ch.header.links.findIndex((l) => l.link === "map");
    ch.header.links.splice(i >= 0 ? i + 1 : 1, 0, { label: "Command Center", link: "command" });
    say("menu: Command Center after Map");
  }
  const ex = ((ch.footer || {}).columns || []).find((c) => c.heading === "Explore");
  if (ex && !hasCmd(ex.links)) { if (ex.links.length < 10) ex.links.splice(1, 0, { label: "Command Center", link: "command" }); else say("footer: Explore is full (10 links), Command Center left out"); }
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);

  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: Command Center, map layers, ticker, calculators, 14 languages" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
