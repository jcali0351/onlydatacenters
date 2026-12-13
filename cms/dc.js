/* ===================== ONLY DATA CENTERS (styles: cms/dc.css at the end of style.css) =====================
   Blocks, found by class (the CMS strips data- attributes from custom HTML):
     .dc-stats      headline numbers (summary.json)
     .dc-map        the world map of every site; filters by search, country, operator, AI campuses, status
     .dc-dir        the directory: searchable, sortable table of every site
     .dc-record     one site's page (site.html?id=<id>)
     .dc-ai         the AI campuses: totals, the biggest by planned power, the full sortable table
     .dc-place      a country, U.S. state or county page (place.html?cc=US&st=VA&county=Loudoun County)
     .dc-places     every country and U.S. state with its count
   Data (template files, from tools/build_catalog.py): dc/points.json, dc/summary.json, dc/ai.json, dc/sites/<CC>.json.
   Sources: OpenStreetMap contributors (ODbL), Epoch AI (CC BY 4.0). Leaflet is vendored in vendor/. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  // Epoch's notes carry Markdown links: show them as links, and bare URLs as short links
  const md = (s) => esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="nofollow noopener">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, a, u) => a + '<a href="' + u + '" target="_blank" rel="nofollow noopener">' + u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] + "</a>");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const cache = {};
  const getJSON = (p) => cache[p] || (cache[p] = fetch(root() + "dc/" + p).then((r) => { if (!r.ok) throw new Error(p + " " + r.status); return r.json(); }));
  const params = () => new URLSearchParams(location.search);
  function leaflet() {
    return new Promise((ok) => {
      if (window.L && window.L.map) return ok(window.L);
      if (!$("link[href*='vendor/leaflet.css']")) { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = root() + "vendor/leaflet.css"; document.head.appendChild(c); }
      const s = document.createElement("script"); s.src = root() + "vendor/leaflet.js"; s.onload = () => ok(window.L); document.head.appendChild(s);
    });
  }
  const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
    FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine",
    MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
    NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
    PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
    WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico" };
  const CONF = { confident: "confirmed", likely: "likely", speculative: "speculative" };
  const SQFT = 10.7639, FIELD = 5351;           // square feet per m²; an American football field with end zones, m²
  const HOME_KW = 1.23;                          // an average U.S. home's average draw (about 10,800 kWh a year, EIA)

  // ------------------------------------------------------------------ the catalogue
  let DATA = null;
  function load() {
    return DATA || (DATA = Promise.all([getJSON("points.json"), getJSON("summary.json")]).then(([p, s]) => {
      const c = {}; p.cols.forEach((k, i) => (c[k] = i));
      const rows = p.rows.map((r) => ({ id: r[c.id], lat: r[c.lat], lon: r[c.lon], name: r[c.name], op: r[c.operator], cc: r[c.cc], st: r[c.state],
        county: r[c.county], area: r[c.area_m2], status: r[c.status], ai: r[c.flags].includes("a"), approx: r[c.flags].includes("~"), named: r[c.flags].includes("n"), mw: r[c.power_mw] }));
      rows.forEach((r) => (r.q = (r.name + " " + r.op + " " + r.county + " " + (US[r.st] || r.st) + " " + (s.country_names[r.cc] || "")).toLowerCase()));
      return { rows, sum: s, byId: Object.fromEntries(rows.map((r) => [r.id, r])) };
    }));
  }
  const cname = (D, cc) => D.sum.country_names[cc] || cc || "Unknown";
  function place(D, r) {
    const st = r.cc === "US" ? US[r.st] || r.st : r.st;
    return [r.county, st, cname(D, r.cc)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  }
  const siteUrl = (id) => "site.html?id=" + encodeURIComponent(id);
  const placeUrl = (cc, st, county) => "place.html?cc=" + cc + (st ? "&st=" + encodeURIComponent(st) : "") + (county ? "&county=" + encodeURIComponent(county) : "");
  const area = (m2) => m2 ? fmt(Math.round(m2 * SQFT / 1000) * 1000) + " sq ft" : "";
  const mw = (v) => !v ? "" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";

  // ------------------------------------------------------------------ filters shared by the map and the directory
  function filterBar(D, host, opts, onChange) {
    const ops = D.sum.operators.slice(0, 80).map((o) => o[0]).sort((a, b) => a.localeCompare(b));
    const ccs = D.sum.countries.map((c) => c[0]).sort((a, b) => cname(D, a).localeCompare(cname(D, b)));
    const bar = document.createElement("form");
    bar.className = "dc-filters";
    bar.innerHTML =
      '<label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="Name, company or place" autocomplete="off"></label>' +
      (opts.fixedCc ? "" : '<label><span>Country</span><select name="cc"><option value="">All countries</option>' + ccs.map((c) => '<option value="' + c + '">' + esc(cname(D, c)) + "</option>").join("") + "</select></label>") +
      '<label><span>Company</span><select name="op"><option value="">All companies</option>' + ops.map((o) => "<option>" + esc(o) + "</option>").join("") + "</select></label>" +
      '<label><span>Status</span><select name="status"><option value="">Any status</option><option>Operating</option><option>Operating and expanding</option><option>Under construction</option><option>Planned</option><option>Closed</option></select></label>' +
      '<label class="dc-f-ai"><input type="checkbox" name="ai"> <span>AI campuses only</span></label>';
    const p = params();
    ["q", "cc", "op", "status"].forEach((k) => { if (bar[k] && p.get(k)) bar[k].value = p.get(k); });
    if (p.get("ai") === "1") bar.ai.checked = true;
    const read = () => ({ q: bar.q.value.trim().toLowerCase(), cc: opts.fixedCc || (bar.cc ? bar.cc.value : ""), st: opts.fixedSt || "", county: opts.fixedCounty || "",
      op: bar.op.value, status: bar.status.value, ai: bar.ai.checked });
    let t;
    bar.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => onChange(read()), 150); });
    bar.addEventListener("submit", (e) => { e.preventDefault(); onChange(read()); });
    host.appendChild(bar);
    return read;
  }
  function match(r, f) {
    return (!f.cc || r.cc === f.cc) && (!f.st || r.st === f.st) && (!f.county || r.county === f.county) && (!f.op || r.op === f.op) &&
      (!f.status || r.status === f.status) && (!f.ai || r.ai) && (!f.q || f.q.split(/\s+/).every((w) => r.q.includes(w)));
  }

  // ------------------------------------------------------------------ .dc-stats
  function stats(host) {
    load().then((D) => {
      const s = D.sum;
      host.innerHTML = [[s.total, "data center sites on the map", "map.html"], [s.countries.length, "countries", "places.html"],
        [s.ai, "frontier AI campuses tracked", "ai.html"], [mw(s.ai_power_mw), "of power at AI campuses today", "ai.html"],
        [mw(s.ai_power_mw_planned), "when the AI campuses are finished", "ai.html"]]
        .map(([n, w, u]) => '<a href="' + u + '"><b>' + (typeof n === "number" ? fmt(n) : n) + "</b><span>" + w + "</span></a>").join("");
    }).catch(fail(host));
  }
  const fail = (host) => (e) => { console.error(e); host.innerHTML = '<p class="dc-small">The data could not be loaded right now. Please try again in a minute.</p>'; };

  // ------------------------------------------------------------------ .dc-map
  function map(host, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="dc-loading">Loading the map…</div>';
    Promise.all([load(), leaflet()]).then(([D, L]) => {
      host.innerHTML = "";
      const read = opts.noFilters ? () => ({ cc: opts.fixedCc || "", st: opts.fixedSt || "", county: opts.fixedCounty || "" }) : filterBar(D, host, opts, draw);
      const box = document.createElement("div"); box.className = "dc-mapbox"; host.appendChild(box);
      const legend = document.createElement("div"); legend.className = "dc-legend";
      legend.innerHTML = '<span><i class="dc-dot ai"></i>AI campus (size: power)</span><span><i class="dc-dot"></i>Data center</span><span><i class="dc-dot uc"></i>Under construction or planned</span><span class="dc-count"></span>';
      host.appendChild(legend);
      const m = L.map(box, { worldCopyJump: true, preferCanvas: true, scrollWheelZoom: !!opts.wheel }).setView([30, 0], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
      box.addEventListener("click", () => m.scrollWheelZoom.enable(), { once: true });
      const layer = L.layerGroup().addTo(m);
      let first = true;
      function draw(f) {
        layer.clearLayers();
        const list = D.rows.filter((r) => match(r, f)).sort((a, b) => a.ai - b.ai || a.mw - b.mw);
        list.forEach((r) => {
          const uc = r.status === "Under construction" || r.status === "Planned";
          const rad = r.ai ? Math.max(6, Math.min(22, Math.sqrt(r.mw || 50) * 0.55)) : 4;
          const mk = L.circleMarker([r.lat, r.lon], { radius: rad, weight: r.ai ? 2 : 1, color: r.ai ? "#5B21B6" : uc ? "#B45309" : "#0E7490",
            fillColor: r.ai ? "#8B5CF6" : uc ? "#F59E0B" : "#22D3EE", fillOpacity: r.ai ? 0.75 : 0.85 });
          mk.bindPopup(() => '<div class="dc-pop"><b>' + esc(r.name) + "</b>" + (r.op ? "<span>" + esc(r.op) + "</span>" : "") + "<span>" + esc(place(D, r)) + "</span>" +
            (r.mw ? "<span>" + mw(r.mw) + (r.status === "Operating" ? "" : " planned") + "</span>" : "") + (r.approx ? '<span class="dc-small">Location approximate (town)</span>' : "") +
            '<a href="' + siteUrl(r.id) + '">Open the record →</a></div>');
          mk.addTo(layer);
        });
        $(".dc-count", legend).textContent = fmt(list.length) + " shown";
        if (list.length && (first || f.cc || f.op || f.q)) {
          const b = L.latLngBounds(list.map((r) => [r.lat, r.lon]));
          if (list.length === 1) m.setView(b.getCenter(), 11); else m.fitBounds(b.pad(0.1), { maxZoom: 11 });
        }
        first = false;
      }
      draw(read());
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ .dc-dir
  function dir(host, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="dc-loading">Loading the directory…</div>';
    load().then((D) => {
      host.innerHTML = "";
      let sort = { k: opts.sort || "size", dir: -1 }, shown = 100, list = [];
      const read = filterBar(D, host, opts, () => { shown = 100; draw(); });
      const out = document.createElement("div"); host.appendChild(out);
      const COLS = [["name", "Name"], ["op", "Company"], ["place", "Where"], ["size", "Size"], ["status", "Status"]];
      const key = { name: (r) => (r.named ? "0" : "1") + r.name.toLowerCase(), op: (r) => (r.op || "~").toLowerCase(), place: (r) => place(D, r), status: (r) => r.status,
        size: (r) => (r.mw || 0) * 1e7 + (r.area || 0) };
      function draw() {
        const f = read();
        list = D.rows.filter((r) => match(r, f));
        const k = key[sort.k];
        list.sort((a, b) => { const x = k(a), y = k(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort.k === "size" ? sort.dir : -sort.dir); });
        out.innerHTML = '<p class="dc-small">' + fmt(list.length) + (list.length === 1 ? " site" : " sites") + "</p>" +
          '<div class="dc-tablewrap"><table class="dc-table"><thead><tr>' + COLS.map(([c, t]) => '<th data-k="' + c + '" class="' + (sort.k === c ? "on" : "") + '">' + t + (sort.k === c ? (sort.dir < 0 ? " ▾" : " ▴") : "") + "</th>").join("") + "</tr></thead><tbody>" +
          list.slice(0, shown).map((r) => "<tr><td>" + (r.ai ? '<i class="dc-tag ai">AI</i> ' : "") + '<a href="' + siteUrl(r.id) + '">' + esc(r.name) + "</a></td><td>" + esc(r.op || "—") + "</td><td>" + esc(place(D, r)) +
            "</td><td>" + (mw(r.mw) || area(r.area) || "—") + "</td><td>" + esc(r.status) + "</td></tr>").join("") + "</tbody></table></div>" +
          (list.length > shown ? '<button type="button" class="dc-more">Show more (' + fmt(list.length - shown) + " left)</button>" : "");
      }
      out.addEventListener("click", (e) => {
        const th = e.target.closest("th[data-k]");
        if (th) { const k = th.getAttribute("data-k"); sort = { k, dir: sort.k === k ? -sort.dir : -1 }; draw(); }
        if (e.target.closest(".dc-more")) { shown += 200; draw(); }
      });
      draw();
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ .dc-record
  function row(label, value, note) { return value ? "<tr><th>" + label + "</th><td>" + value + (note ? '<small>' + note + "</small>" : "") + "</td></tr>" : ""; }
  const who = (list) => (list || []).map((o) => esc(o.name) + (o.confidence ? ' <i class="dc-conf ' + esc(o.confidence) + '">' + (CONF[o.confidence] || esc(o.confidence)) + "</i>" : "")).join(", ");
  function chart(tl) {
    const pts = tl.filter((t) => t.power_mw != null);
    if (pts.length < 2) return "";
    const W = 640, H = 220, P = 36;
    const t0 = Date.parse(pts[0].date), t1 = Date.parse(pts[pts.length - 1].date), max = Math.max(...pts.map((t) => t.power_mw)) || 1;
    const x = (d) => P + (Date.parse(d) - t0) / Math.max(1, t1 - t0) * (W - P * 2), y = (v) => H - P - v / max * (H - P * 2);
    let past = "", fut = "", prev = null;
    pts.forEach((t) => {
      const seg = prev ? "L" + x(t.date).toFixed(1) + "," + y(prev.power_mw).toFixed(1) + "L" + x(t.date).toFixed(1) + "," + y(t.power_mw).toFixed(1) : "M" + x(t.date).toFixed(1) + "," + y(t.power_mw).toFixed(1);
      if (t.projected) fut += (fut ? "" : "M" + x(prev ? prev.date : t.date).toFixed(1) + "," + y(prev ? prev.power_mw : t.power_mw).toFixed(1)) + seg.replace(/^M[^L]*/, "");
      else past += seg;
      prev = t;
    });
    const nowX = x(new Date().toISOString().slice(0, 10));
    const yrs = []; for (let yv = new Date(t0).getFullYear() + 1; yv <= new Date(t1).getFullYear(); yv++) yrs.push(yv);
    return '<figure class="dc-chart"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Power over time">' +
      '<line x1="' + P + '" y1="' + (H - P) + '" x2="' + (W - P) + '" y2="' + (H - P) + '" class="ax"/>' +
      yrs.map((yv) => { const xx = x(yv + "-01-01"); return '<line x1="' + xx + '" y1="' + P + '" x2="' + xx + '" y2="' + (H - P) + '" class="grid"/><text x="' + xx + '" y="' + (H - P + 16) + '" class="lb">' + yv + "</text>"; }).join("") +
      '<text x="' + P + '" y="' + (P - 10) + '" class="lb l">' + mw(max) + "</text>" +
      (nowX > P && nowX < W - P ? '<line x1="' + nowX + '" y1="' + P + '" x2="' + nowX + '" y2="' + (H - P) + '" class="now"/><text x="' + (nowX + 4) + '" y="' + (P + 10) + '" class="lb l">today</text>' : "") +
      '<path d="' + past + '" class="past"/>' + (fut ? '<path d="' + fut + '" class="fut"/>' : "") + "</svg>" +
      "<figcaption>Facility power over time. Solid: built; dashed: Epoch AI's projection from announced plans.</figcaption></figure>";
  }
  function record(host) {
    const id = params().get("id");
    if (!id) return;
    host.innerHTML = '<div class="dc-loading">Loading the record…</div>';
    load().then((D) => {
      const r = D.byId[id];
      if (!r) { host.innerHTML = '<h1>Site not found</h1><p>This site isn\'t in the catalogue (it may have been merged or renamed). Try the <a href="directory.html">directory</a>.</p>'; return; }
      return Promise.all([getJSON("sites/" + (r.cc || "XX") + ".json"), r.ai ? getJSON("ai.json") : Promise.resolve([])]).then(([recs, ai]) => {
        const s = recs.find((x) => x.id === id) || {};
        const e = r.ai ? ai.find((x) => x.slug === s.ai) : null;
        const where = place(D, r);
        document.title = r.name + ": " + (r.ai ? "AI data center" : "data center") + " in " + where + " | Only Data Centers";
        const meta = $('meta[name="description"]');
        const desc = r.name + (r.op ? ", operated by " + r.op + "," : "") + " is " + (r.ai ? "an AI data center campus" : "a data center") + " in " + where + "." +
          (e && e.power_mw_planned ? " Planned power: " + mw(e.power_mw_planned) + "." : "");
        if (meta) meta.setAttribute("content", desc);
        const homes = (v) => v ? "about " + fmt(Math.round(v * 1000 / HOME_KW / 1000) * 1000) + " U.S. homes' average use" : "";
        const facts =
          row("Company", esc(r.op || (e && e.owner[0] && e.owner[0].name) || "")) +
          (e ? row("Owner", who(e.owner)) + row("Used by", who(e.users)) + row("Project", esc((e.project || "").replace(/\s*#\w+/g, ""))) : "") +
          row("Status", esc(r.status)) +
          row("Location", esc(where) + (s.address ? "<br>" + esc(s.address) + (s.city ? ", " + esc(s.city) : "") : ""), r.approx ? "Placed at the town or county: the exact site isn't public." : "") +
          (e ? row("Power today", mw(e.power_mw), homes(e.power_mw)) + row("Power when finished", mw(e.power_mw_planned), homes(e.power_mw_planned)) +
            row("AI computing power", e.h100e ? "about " + fmt(Math.round(e.h100e / 1000) * 1000) + " H100-equivalents" + (e.h100e_planned > e.h100e * 1.05 ? ", rising to about " + fmt(Math.round(e.h100e_planned / 1000) * 1000) : "") : "", "One H100-equivalent is the computing power of one NVIDIA H100 chip.") +
            row("Chips", esc((e.chips_all || []).join(", "))) +
            row("Capital cost", e.capex_busd ? "about $" + fmt(e.capex_busd, 1) + " billion" + (e.capex_busd_planned > e.capex_busd * 1.05 ? ", about $" + fmt(e.capex_busd_planned, 1) + " billion when finished" : "") : "", "2025 U.S. dollars, Epoch AI estimate, chips included.") +
            row("Water use", e.water_mgd ? fmt(e.water_mgd, 2) + " million gallons a day" : "") +
            row("Investors", who(e.investors)) + row("Builders", who(e.builders)) + row("Energy partners", who(e.energy)) : "") +
          row("Footprint", s.area_m2 ? area(s.area_m2) + " (" + fmt(Math.round(s.area_m2)) + " m²)" : "", s.area_m2 ? "About " + fmt(Math.max(1, Math.round(s.area_m2 / FIELD))) + " football field" + (Math.round(s.area_m2 / FIELD) > 1 ? "s" : "") + ", as mapped in OpenStreetMap." : "") +
          row("Buildings mapped", s.buildings ? fmt(s.buildings) : "") + row("Floors", esc(s.levels)) + row("Opened", esc(s.opened)) +
          row("Website", s.website ? '<a href="' + esc(s.website) + '" rel="nofollow noopener" target="_blank">' + esc(s.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + "</a>" : "") +
          row("Also known as", esc((s.aka || []).join(" · ")));
        const tl = e && e.timeline && e.timeline.length ? "<h2>How it was built</h2>" + chart(e.timeline) + '<ol class="dc-timeline">' + e.timeline.map((t) =>
          '<li class="' + (t.projected ? "proj" : "") + '"><time>' + esc(t.date) + (t.projected ? " · projected" : "") + "</time><p>" + md(t.note) + "</p>" +
          (t.power_mw ? "<small>" + mw(t.power_mw) + (t.h100e ? " · " + fmt(Math.round(t.h100e / 1000) * 1000) + " H100e" : "") + "</small>" : "") + "</li>").join("") + "</ol>" : "";
        const near = D.rows.filter((x) => x.id !== r.id && Math.abs(x.lat - r.lat) < 0.6 && Math.abs(x.lon - r.lon) < 0.8)
          .map((x) => [x, dist(r, x)]).filter((p) => p[1] < 50).sort((a, b) => a[1] - b[1]).slice(0, 12);
        const srcs = [];
        (s.osm || []).slice(0, 8).forEach((o) => srcs.push('<a href="https://www.openstreetmap.org/' + { n: "node", w: "way", r: "relation" }[o[0]] + "/" + o.slice(1) + '" target="_blank" rel="noopener">OpenStreetMap ' + o + "</a>"));
        if (e) srcs.push('<a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI, AI data centers</a> (CC BY 4.0)');
        (e ? e.sources : []).forEach((x) => srcs.push('<a href="' + esc(x.url) + '" target="_blank" rel="nofollow noopener">' + esc(x.title) + "</a>"));
        if (s.wikidata) srcs.push('<a href="https://www.wikidata.org/wiki/' + esc(s.wikidata) + '" target="_blank" rel="noopener">Wikidata ' + esc(s.wikidata) + "</a>");
        host.innerHTML =
          '<nav class="dc-crumbs"><a href="directory.html">Directory</a> / <a href="' + placeUrl(r.cc) + '">' + esc(cname(D, r.cc)) + "</a>" +
          (r.st ? ' / <a href="' + placeUrl(r.cc, r.st) + '">' + esc(r.cc === "US" ? US[r.st] || r.st : r.st) + "</a>" : "") +
          (r.county ? ' / <a href="' + placeUrl(r.cc, r.st, r.county) + '">' + esc(r.county) + "</a>" : "") + "</nav>" +
          '<header class="dc-head"><p class="dc-kicker">' + (r.ai ? '<i class="dc-tag ai">AI campus</i> ' : "Data center · ") + esc(where) + "</p><h1>" + esc(r.name) + "</h1>" +
          '<p class="dc-lead">' + esc(desc) + "</p></header>" +
          '<div class="dc-recgrid"><table class="dc-facts">' + facts + '</table><div><div class="dc-minimap"></div>' +
          (near.length ? '<h3>Nearby</h3><ul class="dc-near">' + near.map(([x, d]) => '<li><a href="' + siteUrl(x.id) + '">' + esc(x.name) + "</a><span>" + esc(x.op || "") + " · " + fmt(d, d < 10 ? 1 : 0) + " km</span></li>").join("") + "</ul>" : "") +
          "</div></div>" + tl +
          '<h2>Sources</h2><ul class="dc-sources">' + srcs.map((x) => "<li>" + x + "</li>").join("") + "</ul>" +
          '<p class="dc-small">Facts come from public sources and carry their confidence where the source gives one. ' +
          (e ? "Power, chips and costs are Epoch AI's estimates from satellite images, permits and announcements. " : "") +
          'Something wrong or missing? <a href="contact.html">Tell us</a>.</p>';
        leaflet().then((L) => {
          const mm = L.map($(".dc-minimap", host), { scrollWheelZoom: false }).setView([r.lat, r.lon], r.approx ? 9 : 14);
          L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(mm);
          near.forEach(([x]) => L.circleMarker([x.lat, x.lon], { radius: 5, color: "#0E7490", fillColor: "#22D3EE", fillOpacity: 0.85, weight: 1 }).bindTooltip(x.name).addTo(mm));
          L.circleMarker([r.lat, r.lon], { radius: 10, color: r.ai ? "#5B21B6" : "#0E7490", fillColor: r.ai ? "#8B5CF6" : "#22D3EE", fillOpacity: 0.9, weight: 2 }).bindTooltip(r.name).addTo(mm);
        });
      });
    }).catch(fail(host));
  }
  function dist(a, b) {
    const R = Math.PI / 180, la1 = a.lat * R, la2 = b.lat * R, dl = (b.lon - a.lon) * R;
    return 6371 * Math.acos(Math.min(1, Math.sin(la1) * Math.sin(la2) + Math.cos(la1) * Math.cos(la2) * Math.cos(dl)));
  }

  // ------------------------------------------------------------------ .dc-ai
  function aiPage(host) {
    host.innerHTML = '<div class="dc-loading">Loading the AI campuses…</div>';
    Promise.all([load(), getJSON("ai.json")]).then(([D, ai]) => {
      const idOf = {}; D.rows.forEach((r) => { if (r.ai) idOf[r.name] = r.id; });
      const tot = (k) => ai.reduce((a, e) => a + (e[k] || 0), 0);
      const top = ai.filter((e) => e.power_mw_planned).sort((a, b) => b.power_mw_planned - a.power_mw_planned).slice(0, 20);
      const max = top[0] ? top[0].power_mw_planned : 1;
      const owner = (e) => (e.owner[0] || {}).name || "";
      let sort = { k: "power_mw_planned", dir: -1 };
      const COLS = [["name", "Campus"], ["owner", "Owner"], ["country", "Country"], ["status", "Status"], ["power_mw", "Power now"], ["power_mw_planned", "When finished"], ["h100e", "H100e now"], ["capex_busd_planned", "Cost"]];
      host.innerHTML =
        '<div class="dc-stats">' + [[ai.length, "AI campuses tracked"], [mw(tot("power_mw")), "of power running today"], [mw(tot("power_mw_planned")), "when every one is finished"],
          [fmt(Math.round(tot("h100e") / 1e6 * 10) / 10, 1) + " million", "H100-equivalents of AI chips today"], ["$" + fmt(Math.round(tot("capex_busd_planned"))) + " billion", "estimated total cost when finished"]]
          .map(([n, w]) => "<div><b>" + n + "</b><span>" + w + "</span></div>").join("") + "</div>" +
        "<h2>The biggest, by planned power</h2>" +
        '<div class="dc-bars">' + top.map((e) => '<a href="' + siteUrl(idOf[e.name] || e.slug) + '"><span class="n">' + esc(e.name) + '</span><span class="b"><i style="width:' + (e.power_mw / max * 100).toFixed(1) +
          '%" class="now"></i><i style="width:' + ((e.power_mw_planned - (e.power_mw || 0)) / max * 100).toFixed(1) + '%" class="plan"></i></span><span class="v">' + mw(e.power_mw_planned) + "</span></a>").join("") + "</div>" +
        '<p class="dc-legend"><span><i class="dc-dot ai"></i>Running today</span><span><i class="dc-dot plan"></i>Still to be built</span></p>' +
        '<h2>Every AI campus</h2><div class="dc-ai-table"></div>' +
        '<p class="dc-small">Data: <a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI, AI data centers</a>, CC BY 4.0. Epoch tracks the largest AI campuses from satellite images, permits and company announcements; power, chips and costs are their estimates.</p>';
      const tbl = $(".dc-ai-table", host);
      function draw() {
        const k = sort.k, val = (e) => k === "owner" ? owner(e).toLowerCase() : typeof e[k] === "string" ? e[k].toLowerCase() : e[k] || 0;
        const list = ai.slice().sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
        tbl.innerHTML = '<div class="dc-tablewrap"><table class="dc-table"><thead><tr>' + COLS.map(([c, t]) => '<th data-k="' + c + '" class="' + (k === c ? "on" : "") + '">' + t + (k === c ? (sort.dir < 0 ? " ▾" : " ▴") : "") + "</th>").join("") + "</tr></thead><tbody>" +
          list.map((e) => '<tr><td><a href="' + siteUrl(idOf[e.name] || e.slug) + '">' + esc(e.name) + "</a></td><td>" + esc(owner(e)) + "</td><td>" + esc(e.country) + "</td><td>" + esc(e.status) +
            "</td><td>" + (mw(e.power_mw) || "—") + "</td><td>" + (mw(e.power_mw_planned) || "—") + "</td><td>" + (e.h100e ? fmt(Math.round(e.h100e / 1000)) + "k" : "—") + "</td><td>" + (e.capex_busd_planned ? "$" + fmt(e.capex_busd_planned, 1) + "B" : "—") + "</td></tr>").join("") +
          "</tbody></table></div>";
      }
      tbl.addEventListener("click", (ev) => { const th = ev.target.closest("th[data-k]"); if (!th) return; const k = th.getAttribute("data-k"); sort = { k, dir: sort.k === k ? -sort.dir : (k === "name" || k === "owner" || k === "country" || k === "status" ? 1 : -1) }; draw(); });
      draw();
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ .dc-place and .dc-places
  function placePage(host) {
    const p = params(), cc = (p.get("cc") || "").toUpperCase(), st = p.get("st") || "", county = p.get("county") || "";
    if (!cc) return;
    load().then((D) => {
      const list = D.rows.filter((r) => r.cc === cc && (!st || r.st === st) && (!county || r.county === county));
      const nm = county ? county + ", " + (US[st] || st) : st ? (cc === "US" ? US[st] || st : st) + (cc === "US" ? "" : ", " + cname(D, cc)) : cname(D, cc);
      document.title = "Data centers in " + nm + " | Only Data Centers";
      const meta = $('meta[name="description"]'); if (meta) meta.setAttribute("content", list.length + " data center sites in " + nm + " on a map, with their operators, size and the AI campuses being built.");
      const ops = {}; list.forEach((r) => { if (r.op) ops[r.op] = (ops[r.op] || 0) + 1; });
      const topOps = Object.entries(ops).sort((a, b) => b[1] - a[1]).slice(0, 10);
      const ai = list.filter((r) => r.ai), aiMw = ai.reduce((a, r) => a + (r.mw || 0), 0);
      const subs = {};
      list.forEach((r) => { const k = !st ? r.st : !county ? r.county : ""; if (k) subs[k] = (subs[k] || 0) + 1; });
      const subList = Object.entries(subs).sort((a, b) => b[1] - a[1]);
      host.innerHTML =
        '<nav class="dc-crumbs"><a href="places.html">Places</a>' + (st ? ' / <a href="' + placeUrl(cc) + '">' + esc(cname(D, cc)) + "</a>" : "") + (county ? ' / <a href="' + placeUrl(cc, st) + '">' + esc(US[st] || st) + "</a>" : "") + "</nav>" +
        '<header class="dc-head"><p class="dc-kicker">Data centers in</p><h1>' + esc(nm) + "</h1></header>" +
        '<div class="dc-stats">' + [[fmt(list.length), "data center sites"], [fmt(list.filter((r) => r.named).length), "with a name on the map"], [fmt(ai.length), "frontier AI campuses"], [mw(aiMw) || "—", "planned at AI campuses"]]
          .map(([n, w]) => "<div><b>" + n + "</b><span>" + w + "</span></div>").join("") + "</div>" +
        (topOps.length ? "<h2>Biggest operators here</h2><p class=\"dc-chips\">" + topOps.map(([o, n]) => '<a href="directory.html?cc=' + cc + "&op=" + encodeURIComponent(o) + '">' + esc(o) + " <b>" + n + "</b></a>").join("") + "</p>" : "") +
        (subList.length > 1 ? "<h2>" + (!st ? (cc === "US" ? "By state" : "By region") : "By county") + '</h2><p class="dc-chips">' + subList.map(([k, n]) => '<a href="' + (!st ? placeUrl(cc, k) : placeUrl(cc, st, k)) + '">' + esc(cc === "US" && !st ? US[k] || k : k) + " <b>" + n + "</b></a>").join("") + "</p>" : "") +
        '<h2>The map</h2><div class="dc-map-here"></div><h2>Every site</h2><div class="dc-dir-here"></div>';
      map($(".dc-map-here", host), { fixedCc: cc, fixedSt: st, fixedCounty: county, noFilters: true });
      dir($(".dc-dir-here", host), { fixedCc: cc, fixedSt: st, fixedCounty: county });
    }).catch(fail(host));
  }
  function places(host) {
    load().then((D) => {
      const us = D.sum.us_states.filter(([k]) => US[k]);
      host.innerHTML = '<h2>Countries</h2><p class="dc-chips">' + D.sum.countries.map(([c, n]) => '<a href="' + placeUrl(c) + '">' + esc(cname(D, c)) + " <b>" + n + "</b></a>").join("") + "</p>" +
        '<h2>U.S. states</h2><p class="dc-chips">' + us.map(([k, n]) => '<a href="' + placeUrl("US", k) + '">' + esc(US[k]) + " <b>" + n + "</b></a>").join("") + "</p>" +
        '<h2>U.S. counties with the most sites</h2><p class="dc-chips">' + D.sum.us_counties.slice(0, 60).map(([k, n]) => { const [c, s] = k.split(", "); return '<a href="' + placeUrl("US", s, c) + '">' + esc(k) + " <b>" + n + "</b></a>"; }).join("") + "</p>";
    }).catch(fail(host));
  }

  function boot() {
    $$(".dc-stats:not(.dc-done)").forEach((h) => { if (!h.closest(".dc-ai,.dc-place")) { h.classList.add("dc-done"); stats(h); } });
    $$(".dc-map").forEach((h) => map(h, { wheel: false }));
    $$(".dc-dir").forEach((h) => dir(h));
    $$(".dc-record").forEach(record);
    $$(".dc-ai").forEach(aiPage);
    $$(".dc-place").forEach(placePage);
    $$(".dc-places").forEach(places);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
