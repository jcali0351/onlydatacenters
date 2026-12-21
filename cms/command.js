/* ===================== ONLY DATA CENTERS: THE COMMAND CENTER (styles: cms/command.css) =====================
   One block, .dc-cc: the whole industry on one screen.
     headline numbers · a dark world map (every site, AI campuses sized by power, proposed projects from the news)
     · the latest headlines · AI power coming online next (Epoch AI's projections) · where the AI power is going, by country,
     with each grid's carbon and low-carbon share · the biggest operators · the news by topic over 30 days
     · a sortable comparison of countries
   Data: dc/points.json, dc/summary.json, dc/ai.json, dc/grid.json (template files) and data/news/{news,projects}.json from GitHub.
   Every panel links to the page that has the full detail. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function slHtml(id, name, cc) {
    if (!window.ODCShortlist || !id) return "";
    const on = !!window.ODCShortlist.has(id);
    const key = on ? "shortlist.in" : "shortlist.add", en = on ? "In your shortlist" : "Add to shortlist";
    let label = en;
    try {
      if (typeof window.dcT === "function") {
        const byKey = window.dcT(key);
        if (byKey && byKey !== key) label = byKey;
        else { const byEn = window.dcT(en); if (byEn && byEn !== en) label = byEn; }
      }
    } catch (e) {}
    let attrs = ' type="button" class="dc-slbtn' + (on ? " on" : "") + '" data-sl="' + esc(id) + '" data-sl-name="' + esc(name || "") + '"';
    if (cc != null) attrs += ' data-sl-cc="' + esc(cc) + '"';
    return "<button" + attrs + ' aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>";
  }
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "—" : v >= 1000 ? fmt(v / 1000, v >= 10000 ? 1 : 2) + " GW" : fmt(v) + " MW";
  const GH = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/";
  const J = (u) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
  const T = () => window.dcT || ((s) => s);
  const TODAY = new Date().toISOString().slice(0, 10);
  const KC = { "Paused or cancelled": "#F87171", "Rules and moratoriums": "#2DD4BF", Approved: "#4ADE80", "Votes and hearings": "#38BDF8", Opposition: "#FB923C",
    Environment: "#A3E635", "Power and energy": "#FBBF24", Water: "#60A5FA", "Investment and plans": "#3B8CFF", "Openings and jobs": "#34D399" };
  const PROJ_C = { Approved: "#4ADE80", "Proposed or planned": "#3B8CFF", "Rejected or halted": "#F87171", "Moratorium or pause": "#F87171", Opposition: "#FB923C", "Vote or hearing": "#38BDF8", "Writing the rules": "#2DD4BF", "In the news": "#94A3B8" };
  const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
    FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine",
    MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
    NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
    PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
    WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico" };
  const ago = (d) => { const n = Math.round((Date.parse(TODAY) - Date.parse(d.slice(0, 10))) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n + " days ago"; };
  function leaflet() {
    return new Promise((ok) => {
      if (window.L && window.L.map) return ok(window.L);
      if (!$("link[href*='vendor/leaflet.css']")) { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = root() + "vendor/leaflet.css"; document.head.appendChild(c); }
      const s = document.createElement("script"); s.src = root() + "vendor/leaflet.js"; s.onload = () => ok(window.L); document.head.appendChild(s);
    });
  }
  const panel = (cls, title, more, body) => '<section class="cc-p ' + cls + '"><header><h2>' + title + "</h2>" + (more ? '<a href="' + more[0] + '">' + more[1] + " →</a>" : "") + "</header>" + body + "</section>";
  const bars = (rows, max, unit) => '<ol class="cc-bars">' + rows.map(([lab, v, href, sub]) => '<li><a href="' + href + '"><span class="l">' + esc(lab) + (sub ? "<small>" + sub + "</small>" : "") + '</span><span class="b"><i style="width:' +
    Math.max(2, v / max * 100).toFixed(1) + '%"></i></span><b>' + (unit ? unit(v) : fmt(v)) + "</b></a></li>").join("") + "</ol>";

  function cc(host) {
    host.innerHTML = '<div class="dc-loading">Loading the Command Center…</div>';
    const core = Promise.all([J(root() + "dc/points.json"), J(root() + "dc/summary.json"), J(root() + "dc/ai.json"), J(root() + "dc/grid.json").catch(() => ({})), J(root() + "dc/pages.json").catch(() => null)]);
    const live = Promise.all([J(GH + "news.json").catch(() => null), J(GH + "projects.json").catch(() => null)]);
    core.then(([P, S, A, G, PG]) => {
      const c = {}; P.cols.forEach((k, i) => (c[k] = i));
      const rows = P.rows.map((r) => ({ id: r[c.id], lat: r[c.lat], lon: r[c.lon], name: r[c.name], op: r[c.operator], cc: r[c.cc], st: r[c.state] || "", county: r[c.county] || "", town: c.town != null ? (r[c.town] || "") : "", status: r[c.status], ai: (r[c.flags] || "").includes("a"), mw: r[c.power_mw] }));
      const cn = (k) => S.country_names[k] || k;
      const site = (id) => (PG && PG.site[id]) || "site.html?id=" + encodeURIComponent(id);
      const placeU = (k) => (PG && PG.country[k]) || "place.html?cc=" + k;
      const coU = (o) => (PG && PG.company[o]) || "directory.html?op=" + encodeURIComponent(o);
      const building = rows.filter((r) => r.status === "Under construction" || r.status === "Operating and expanding").length;
      const asof = S.updated ? new Date(S.updated + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";

      // AI power still to come: the step-ups in Epoch AI's projected timelines after today
      const next = [];
      A.forEach((e) => {
        let prev = 0;
        (e.timeline || []).forEach((t) => {
          if (t.power_mw == null) return;
          if (t.date > TODAY && t.power_mw > prev + 1) next.push({ e, date: t.date, add: t.power_mw - prev, to: t.power_mw, proj: t.projected });
          prev = Math.max(prev, t.power_mw);
        });
      });
      next.sort((a, b) => a.date.localeCompare(b.date));
      const yearOut = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
      const comingYear = next.filter((n) => n.date <= yearOut).reduce((s, n) => s + n.add, 0);

      // AI power by country
      const byC = {};
      A.forEach((e) => { const k = rows.find((r) => r.ai && Math.abs(r.lat - e.lat) < 0.05 && Math.abs(r.lon - e.lon) < 0.05); const code = k ? k.cc : e.country;
        const o = byC[code] || (byC[code] = { now: 0, plan: 0, n: 0 }); o.now += e.power_mw || 0; o.plan += e.power_mw_planned || 0; o.n++; });
      const aiC = Object.entries(byC).sort((a, b) => b[1].plan - a[1].plan).slice(0, 8);

      // countries table
      const sites = {}; rows.forEach((r) => { if (r.cc) sites[r.cc] = (sites[r.cc] || 0) + 1; });
      const ctab = S.countries.slice(0, 30).map(([k, n]) => { const g = (G.countries || {})[k] || {}, a = byC[k] || {};
        return { k, name: cn(k), n, ai: a.n || 0, plan: a.plan || 0, low: g.low_carbon, co2: g.carbon }; });

      const kpis = [[fmt(S.total), "data center sites mapped", "map.html"], [fmt(S.countries.length), "countries", "places.html"], [fmt(S.ai), "AI campuses tracked", "ai.html"],
        [mw(S.ai_power_mw), "AI power running today", "ai.html"], [mw(S.ai_power_mw_planned), "AI power when finished", "pipeline.html"], [mw(comingYear), "AI power due in the next 12 months", "pipeline.html"],
        [fmt(building), "sites being built or expanded", "directory.html?status=Under+construction"]];

      host.innerHTML =
        '<header class="cc-top"><div><p class="cc-kick"><span class="cc-live"></span>Command Center</p><h1>The data center industry, live</h1>' +
        "<p>Every site we can find, the AI campuses being built, the power coming online and today's news, on one screen. Click anything to go deeper.</p></div>" +
        '<p class="cc-asof">' + (asof ? "<span>Catalogue as of</span> <time>" + esc(asof) + "</time>" : "") + '<span class="cc-newsasof"></span></p></header>' +
        '<div class="cc-kpis">' + kpis.map(([v, l, u]) => '<a href="' + u + '"><b>' + v + "</b><span>" + l + "</span></a>").join("") + "</div>" +
        '<div class="dc-ticker cc-ticker"></div>' +
        '<div class="cc-grid">' +
        panel("cc-map", "The world map", ["map.html", "Full map with filters"],
          '<form class="cc-find" role="search"><label><span>Search sites</span><input type="search" name="q" placeholder="Name, company or place" autocomplete="off" spellcheck="false" enterkeyhint="search"></label><div class="cc-find-out" aria-live="polite"></div></form>' +
          '<div class="cc-mapbox"></div><div class="cc-legend"><span><i style="--c:#3B8CFF"></i>Data center</span><span><i class="ai" style="--c:#7DD3FC"></i>AI campus (size: planned power)</span>' +
          '<span><i style="--c:#FBBF24"></i>Being built or expanded</span><span class="cc-lg-proj" hidden><i class="sq" style="--c:#4ADE80"></i>Proposed project in the news</span><span class="cc-qcount" hidden></span></div>') +
        panel("cc-news", "Latest news", ["news.html", "All the news"], '<ul class="cc-newslist"><li class="dc-small">Loading the news…</li></ul>') +
        panel("cc-next", "AI power coming online next", ["pipeline.html", "The pipeline"],
          next.length ? '<ol class="cc-list">' + next.slice(0, 7).map((n) => { const row = rows.find((r) => r.ai && Math.abs(r.lat - n.e.lat) < 0.05 && Math.abs(r.lon - n.e.lon) < 0.05); return '<li><time>' + new Date(n.date + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", year: "numeric" }) + '</time><a href="' +
            site((row && row.id) || "") + '">' + esc(n.e.name) + "</a>" + slHtml(row && row.id, (row && row.name) || n.e.name, row && row.cc) + "<b>+" + mw(n.add) + "</b><small>" + esc(n.e.owner && n.e.owner[0] ? n.e.owner[0].name : "") + " · " + esc(n.e.country) + "</small></li>"; }).join("") + "</ol>" +
            '<p class="dc-small">Epoch AI\'s projections from announced plans, permits and satellite images: dates slip, and some never happen.</p>' : '<p class="dc-small">No projected step-ups after today.</p>') +
        panel("cc-aic", "Where the AI power is going", ["ai.html", "The AI campuses"],
          bars(aiC.map(([k, o]) => [cn(k), o.plan, placeU(k), fmt(o.n) + (o.n === 1 ? " campus" : " campuses") + " · " + mw(o.now) + " today"]), aiC[0] ? aiC[0][1].plan : 1, mw) +
          '<p class="dc-small">Planned power at the AI campuses Epoch AI tracks, by country.</p>') +
        panel("cc-ops", "Biggest operators", ["companies.html", "Companies"],
          bars(S.operators.slice(0, 10).map(([o, n]) => [o, n, coU(o)]), S.operators[0][1]) + '<p class="dc-small">By number of sites on the map (OpenStreetMap); campuses with many buildings count once.</p>') +
        panel("cc-topics", "The news by topic, last 30 days", ["news.html", "Filter the news"], '<div class="cc-topicbox"><p class="dc-small">Loading…</p></div>') +
        panel("cc-countries", "Compare countries", ["places.html", "All places"],
          '<div class="dc-tablewrap"><table class="dc-table cc-ctab"><thead><tr><th data-k="name">Country</th><th data-k="n" class="on">Sites ▾</th><th data-k="ai">AI campuses</th><th data-k="plan">AI power planned</th><th data-k="low">Low-carbon power</th><th data-k="co2">Grid CO₂ (g/kWh)</th></tr></thead><tbody></tbody></table></div>' +
          '<p class="dc-small">The 30 countries with the most mapped sites. Electricity: Ember via Our World in Data, latest year; low-carbon means nuclear and renewables.</p>') +
        "</div>" +
        '<p class="dc-small cc-foot">Sites © OpenStreetMap contributors (ODbL), mapped by volunteers, not verified. AI campuses: Epoch AI (CC BY 4.0). News found through GDELT and tagged automatically. <a href="sources.html">All sources</a> · <a href="methodology.html">Methodology</a></p>';

      const tk = $(".cc-ticker", host); if (tk && window.dcTicker) window.dcTicker(tk);
      // countries table, sortable
      let sort = { k: "n", dir: -1 };
      const tb = $(".cc-ctab tbody", host);
      function drawTable() {
        const v = (r) => r[sort.k] == null ? (sort.dir < 0 ? -1e12 : 1e12) : r[sort.k];
        const list = ctab.slice().sort((a, b) => sort.k === "name" ? a.name.localeCompare(b.name) * -sort.dir : (v(a) - v(b)) * sort.dir);
        tb.innerHTML = list.map((r) => '<tr><td><a href="' + placeU(r.k) + '">' + esc(r.name) + "</a></td><td>" + fmt(r.n) + "</td><td>" + (r.ai || "—") + "</td><td>" + (r.plan ? mw(r.plan) : "—") +
          "</td><td>" + (r.low != null ? '<span class="cc-pct"><i style="width:' + r.low + '%"></i></span>' + fmt(r.low) + "%" : "—") + "</td><td>" + (r.co2 != null ? fmt(r.co2) : "—") + "</td></tr>").join("");
        $$(".cc-ctab th", host).forEach((th) => { const k = th.dataset.k; th.className = k === sort.k ? "on" : ""; th.textContent = th.textContent.replace(/ [▾▴]$/, "") + (k === sort.k ? (sort.dir < 0 ? " ▾" : " ▴") : ""); });
      }
      $(".cc-ctab thead", host).addEventListener("click", (e) => { const th = e.target.closest("th"); if (!th) return; const k = th.dataset.k; sort = { k, dir: sort.k === k ? -sort.dir : k === "name" ? 1 : -1 }; drawTable(); });
      drawTable();

      // the map, with the same site search the directory uses
      const findForm = $(".cc-find", host), findOut = $(".cc-find-out", host), qCount = $(".cc-qcount", host);
      let siteQuery = new URLSearchParams(location.search).get("q") || "";
      if (findForm && siteQuery) findForm.q.value = siteQuery;
      let paintSites = () => {};
      function writeSiteUrl(push) {
        let u; try { u = new URL(location.href); } catch (e) { return; }
        if (siteQuery) u.searchParams.set("q", siteQuery); else u.searchParams.delete("q");
        const next = u.pathname + u.search + u.hash, cur = location.pathname + location.search + location.hash;
        if (next === cur) return;
        try { history[push ? "pushState" : "replaceState"](null, "", next); } catch (e) {}
      }
      leaflet().then((L) => {
        const box = $(".cc-mapbox", host);
        const m = L.map(box, { worldCopyJump: true, preferCanvas: true, scrollWheelZoom: false, zoomSnap: 0.5 }).setView([28, 10], 1.5);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, className: "cc-tiles", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
        box.addEventListener("click", () => m.scrollWheelZoom.enable(), { once: true });
        const siteLayer = L.layerGroup().addTo(m);
        const Finder = () => window.ODCFind;
        const indexRow = (r) => {
          const label = r.cc === "US" ? (US[r.st] || r.st) : r.st;
          const parts = [r.name, r.op, r.town, r.county, r.cc === "US" ? r.st : "", r.cc, cn(r.cc)];
          const F = Finder();
          return F ? F.index(parts, [label]) : { fallback: parts.filter(Boolean).join(" ").toLowerCase() };
        };
        const matches = (rec, q) => {
          if (!q) return true;
          if (!rec) return false;
          const F = Finder();
          if (!F || rec.fallback) {
            const toks = String(rec.fallback || "").split(/[^a-z0-9]+/);
            return q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1).every((w) => toks.some((t) => (w.length < 4 ? t.startsWith(w) : t.includes(w))));
          }
          return F.match(rec, q);
        };
        const indexed = rows.map((r) => ({ r, rec: indexRow(r) }));
        const plain = [];
        indexed.forEach(({ r, rec }) => {
          if (r.ai || r.lat == null) return;
          const b = r.status !== "Operating" && r.status !== "Closed";
          plain.push({ rec, mk: L.circleMarker([r.lat, r.lon], { radius: b ? 3.5 : 2.5, weight: 0, fillColor: b ? "#FBBF24" : "#3B8CFF", fillOpacity: 0.85 })
            .bindTooltip(esc(r.name) + (r.op ? " · " + esc(r.op) : "")).on("click", () => (location.href = site(r.id))) });
        });
        const ais = [];
        A.filter((e) => e.lat != null && e.lon != null).forEach((e) => {
          const row = indexed.find((x) => x.r.ai && Math.abs(x.r.lat - e.lat) < 0.05 && Math.abs(x.r.lon - e.lon) < 0.05);
          const F = Finder();
          const owners = (e.owner || []).map((o) => o.name).concat((e.users || []).map((o) => o.name));
          const campus = F ? F.index([e.name, e.country, e.address, e.status].concat(owners)) : { fallback: [e.name, e.country].filter(Boolean).join(" ").toLowerCase() };
          const rad = Math.max(5, Math.min(20, Math.sqrt(e.power_mw_planned || 50) * 0.45));
          ais.push({ row, campus, glow: L.circleMarker([e.lat, e.lon], { radius: rad * 1.9, weight: 0, fillColor: "#7DD3FC", fillOpacity: 0.12, interactive: false, className: "cc-glow" }),
            mk: L.circleMarker([e.lat, e.lon], { radius: rad, weight: 1.5, color: "#E0F2FE", fillColor: "#38BDF8", fillOpacity: 0.55 })
              .bindTooltip("<b>" + esc(e.name) + "</b><br>" + mw(e.power_mw) + " today · " + mw(e.power_mw_planned) + " planned").on("click", () => { if (row) location.href = site(row.r.id); }) });
        });
        const where = (r) => [r.town, r.cc === "US" ? (US[r.st] || r.st) : r.st, cn(r.cc)].filter(Boolean).join(", ");
        function paint() {
          const q = siteQuery.trim();
          siteLayer.clearLayers();
          const hits = indexed.filter(({ r, rec }) => matches(rec, q) || (r.ai && ais.some((a) => a.row && a.row.r === r && matches(a.campus, q))));
          const on = new Set(hits);
          plain.forEach(({ rec, mk }) => { if (!q || matches(rec, q)) mk.addTo(siteLayer); });
          ais.forEach((a) => { if (!q || (a.row && on.has(a.row)) || matches(a.campus, q)) { a.glow.addTo(siteLayer); a.mk.addTo(siteLayer); } });
          if (qCount) { qCount.hidden = !q; qCount.textContent = q ? fmt(hits.length) + " of " + fmt(rows.length) + " shown" : ""; }
          if (!findOut) return;
          if (!q) { findOut.innerHTML = ""; return; }
          if (!hits.length) { findOut.innerHTML = '<p class="cc-find-empty">No site matches this search.</p>'; return; }
          findOut.innerHTML = "<b>" + fmt(hits.length) + "</b> " + (hits.length === 1 ? "site" : "sites") +
            '<ul class="cc-find-list">' + hits.slice(0, 6).map(({ r }) => '<li><a href="' + site(r.id) + '">' + esc(r.name) + "<small>" + esc(r.op || "Company unknown") + (where(r) ? " · " + esc(where(r)) : "") + "</small></a>" + slHtml(r.id, r.name, r.cc) + "</li>").join("") + "</ul>" +
            '<a href="directory.html?q=' + encodeURIComponent(q) + '">Open the full list in the directory</a>';
        }
        paintSites = paint;
        paint();
        live.then(([, PJ]) => {
          if (!PJ || !PJ.projects) return;
          $(".cc-lg-proj", host).hidden = false;
          PJ.projects.filter((p) => p.lat != null).forEach((p) => L.marker([p.lat, p.lon], { icon: L.divIcon({ className: "cc-proj", html: '<i style="--c:' + (PROJ_C[p.status] || "#94A3B8") + '"></i>', iconSize: [12, 12] }) })
            .bindTooltip("<b>" + esc(p.name) + "</b><br>" + esc(p.status) + (p.invest_usd ? " · $" + fmt(p.invest_usd / 1e9, 1) + " billion" : "") + (p.mw ? " · " + mw(p.mw) : ""))
            .on("click", () => (location.href = p.page || "projects.html")).addTo(m));
        });
      });
      if (findForm) {
        let wait = 0, armed = true, armT = 0;
        const go = (push) => { siteQuery = findForm.q.value.trim(); paintSites(); writeSiteUrl(push); };
        findForm.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => { const push = armed; armed = false; clearTimeout(armT); armT = setTimeout(() => { armed = true; }, 800); go(push); }, 120); });
        findForm.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(wait); go(true); });
        findForm.q.addEventListener("keydown", (e) => { if (e.key === "Escape") { findForm.q.value = ""; clearTimeout(wait); go(true); } });
        window.addEventListener("popstate", () => { if (!host.isConnected) return; siteQuery = new URLSearchParams(location.search).get("q") || ""; findForm.q.value = siteQuery; paintSites(); });
      }

      // the news
      live.then(([N]) => {
        const nl = $(".cc-newslist", host), tb2 = $(".cc-topicbox", host);
        if (!N || !N.items || !N.items.length) { nl.innerHTML = '<li class="dc-small">The news feed will appear here soon.</li>'; tb2.innerHTML = ""; return; }
        if (N.updated) $(".cc-newsasof", host).innerHTML = " · <span>News updated</span> <time>" + esc(N.updated) + "</time>";
        nl.innerHTML = N.items.filter((i) => i.kind !== "Other news").slice(0, 7).map((i) => '<li><span class="k" style="--k:' + (KC[i.kind] || "#94A3B8") + '">' + esc(i.kind) + '</span><a href="' + esc(i.url) +
          '" target="_blank" rel="nofollow noopener">' + esc(i.title) + "</a><small>" + esc(i.source) + " · " + esc(ago(i.date)) + "</small></li>").join("");
        const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), cnt = {};
        N.items.forEach((i) => { if (i.date >= since && KC[i.kind]) cnt[i.kind] = (cnt[i.kind] || 0) + 1; });
        const tl = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
        tb2.innerHTML = tl.length ? '<ol class="cc-bars cc-kinds">' + tl.map(([k, n]) => '<li><a href="news.html?kind=' + encodeURIComponent(k) + '"><span class="l">' + esc(k) + '</span><span class="b"><i style="width:' + (n / tl[0][1] * 100).toFixed(1) + "%;background:" + KC[k] + '"></i></span><b>' + n + "</b></a></li>").join("") + "</ol>" +
          '<p class="dc-small">' + fmt(tl.reduce((s, x) => s + x[1], 0)) + " headlines in 30 days, tagged automatically from each headline.</p>" : '<p class="dc-small">No tagged headlines in the last 30 days.</p>';
        document.dispatchEvent(new CustomEvent("dc:translate"));
      });
      document.dispatchEvent(new CustomEvent("dc:translate"));
    }).catch((e) => { console.error(e); host.innerHTML = '<p class="dc-small">The Command Center could not load its data right now. Please try again in a minute.</p>'; });
  }

  function boot() { $$(".dc-cc").forEach(cc); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
