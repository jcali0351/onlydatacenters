/* ===================== ONLY DATA CENTERS: WHAT'S NEAR ME (styles: cms/near.css) =====================
   .dc-nearme: type a ZIP code or a city (or use your location) and a radius; see every data center in the catalogue within
   it, the AI campuses, what is under construction, the proposed projects in the news, the state's power mix and prices, and
   print it as a neutral, source-cited one-page briefing (for a council meeting, a class, a newsroom).
   Places are found in Census Bureau gazetteer files (data/site/geo on GitHub, tools/build_geo.py): what a visitor types never
   leaves their browser. ?q=<zip or city>&r=<miles> opens a search directly, so a briefing can be shared as a link. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function slHtml(id, name) {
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
    return '<button type="button" class="dc-slbtn' + (on ? " on" : "") + '" data-sl="' + esc(id) + '" data-sl-name="' + esc(name || "") + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>";
  }
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";
  const GEO = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/site/geo/";
  const PROJ = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/projects.json";
  const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
    FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine",
    MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
    NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
    PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
    WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico" };
  const ABBR = Object.fromEntries(Object.entries(US).map(([k, v]) => [v.toLowerCase(), k]));
  const MIXN = [["coal", "Coal"], ["gas", "Gas"], ["oil", "Oil"], ["nuclear", "Nuclear"], ["hydro", "Hydro"], ["wind", "Wind"], ["solar", "Solar"], ["biofuel", "Bioenergy"], ["other_renewables", "Other renewables"]];
  const MIXC = { coal: "#4B5563", gas: "#F59E0B", oil: "#92400E", nuclear: "#DC2626", hydro: "#3B82F6", wind: "#38A3FF", solar: "#FACC15", biofuel: "#10B981", other_renewables: "#14B8A6" };
  const HOME_KW = 1.2;   // an average U.S. home uses about 10,500 kWh a year, about 1.2 kW around the clock (EIA)
  const miles = (a, b, c, d) => { const R = 3958.8, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); };
  const once = {}; const get = (u) => once[u] || (once[u] = fetch(u, { cache: "force-cache" }).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }));
  let leafletP = null;
  const leaflet = () => leafletP || (leafletP = new Promise((ok) => {
    if (window.L && window.L.map) return ok(window.L);
    if (!$("link[href*='vendor/leaflet.css']")) { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = root() + "vendor/leaflet.css"; document.head.appendChild(c); }
    const s = document.createElement("script"); s.src = root() + "vendor/leaflet.js"; s.onload = () => ok(window.L); document.head.appendChild(s);
  }));

  // a ZIP code, "City, ST", "City, State" or "City": the best match first, then the others with the same name
  async function find(q) {
    q = q.trim();
    if (/^\d{5}$/.test(q)) {
      const z = await get(GEO + "zips.json"), r = z.rows.find((x) => x[0] === q);
      return r ? [{ label: "ZIP " + r[0], lat: r[1], lon: r[2] }] : [];
    }
    const m = q.match(/^(.+?)(?:,\s*|\s+)([A-Za-z .]+)$/), P = (await get(GEO + "places.json")).rows;
    const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/^st\.? /, "saint ").replace(/\./g, "").trim();
    let name = norm(q), st = "";
    if (m) { const s = m[2].trim(), up = s.toUpperCase(); const ab = US[up] ? up : ABBR[s.toLowerCase()]; if (ab) { name = norm(m[1]); st = ab; } }
    let hits = P.filter((p) => norm(p[0]) === name && (!st || p[1] === st));
    if (!hits.length) hits = P.filter((p) => norm(p[0]).startsWith(name) && (!st || p[1] === st));
    hits.sort((a, b) => b[4] - a[4]);
    return hits.slice(0, 8).map((p) => ({ label: p[0] + ", " + (US[p[1]] || p[1]), lat: p[2], lon: p[3], st: p[1] }));
  }

  function nearme(host) {
    host.innerHTML = '<form class="dc-nm-form" role="search"><label class="dc-nm-q"><span>ZIP code or city</span><input name="q" type="search" placeholder="e.g. 20147, Memphis, TN or Abilene, Texas" autocomplete="postal-code"></label>' +
      '<label><span>Within</span><select name="r"><option value="10">10 miles</option><option value="25" selected>25 miles</option><option value="50">50 miles</option><option value="100">100 miles</option></select></label>' +
      '<button type="submit" class="dc-nm-go">Find data centers</button><button type="button" class="dc-nm-geo">Use my location</button></form>' +
      '<div class="dc-nm-alt" hidden></div><div class="dc-nm-out" aria-live="polite"></div>';
    const f = $("form", host), out = $(".dc-nm-out", host), alt = $(".dc-nm-alt", host);
    const pts = get(root() + "dc/points.json"), pages = get(root() + "dc/pages.json").catch(() => ({ site: {} })), grid = get(root() + "dc/grid.json").catch(() => ({}));
    const projects = get(PROJ).catch(() => ({ projects: [] }));
    async function show(place, r) {
      alt.hidden = true;
      out.innerHTML = '<div class="dc-loading">Looking around ' + esc(place.label) + "…</div>";
      const [P, PG, G, PJ] = await Promise.all([pts, pages, grid, projects]);
      const c = {}; P.cols.forEach((k, i) => (c[k] = i));
      const near = P.rows.map((row) => [row, miles(place.lat, place.lon, row[c.lat], row[c.lon])]).filter(([, d]) => d <= r).sort((a, b) => a[1] - b[1]);
      const sites = near.map(([row, d]) => ({ id: row[c.id], name: row[c.name], op: row[c.operator] || "", st: row[c.state], county: row[c.county], town: row[c.town] || "", status: row[c.status] || "",
        mw: row[c.power_mw] || 0, ai: (row[c.flags] || "").includes("a"), approx: (row[c.flags] || "").includes("~"), lat: row[c.lat], lon: row[c.lon], d }));
      const props = (PJ.projects || []).map((p) => [p, miles(place.lat, place.lon, p.lat, p.lon)]).filter(([, d]) => d <= Math.max(r, 25)).sort((a, b) => a[1] - b[1]);
      const st = place.st || (sites[0] && sites[0].st) || "";
      const SG = (G.us_states || {})[st];
      const url = (id) => (PG.site && PG.site[id]) || "site.html?id=" + encodeURIComponent(id);
      const building = sites.filter((s) => /construction|expanding/i.test(s.status)), ai = sites.filter((s) => s.ai);
      const power = sites.reduce((a, s) => a + (s.mw || 0), 0);
      const ops = Object.entries(sites.reduce((m, s) => (s.op && (m[s.op] = (m[s.op] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const today = new Date().toISOString().slice(0, 10);
      const link = location.origin + location.pathname + "?q=" + encodeURIComponent(f.q.value.trim() || place.label) + "&r=" + r;
      out.innerHTML =
        '<section class="dc-nm-brief"><header class="dc-nm-head"><p class="dc-kicker">Briefing · ' + esc(today) + "</p><h2>Data centers within " + r + " miles of " + esc(place.label) + "</h2>" +
        '<p class="dc-nm-actions"><button type="button" class="dc-nm-print">Print a one-page briefing</button> <a class="dc-nm-share" href="' + esc(link) + '">Link to this briefing</a></p></header>' +
        '<div class="dc-nm-cards"><div><b>' + fmt(sites.length) + "</b>data center site" + (sites.length === 1 ? "" : "s") + " in the catalogue</div>" +
        "<div><b>" + fmt(ai.length) + "</b>frontier AI campus" + (ai.length === 1 ? "" : "es") + "</div>" +
        "<div><b>" + fmt(building.length) + "</b>under construction or expanding</div>" +
        "<div><b>" + fmt(props.length) + "</b>place" + (props.length === 1 ? "" : "s") + " with data center proposals in the news</div>" +
        (power ? "<div><b>" + mw(power) + "</b>of power known at these sites, about " + fmt(Math.round(power * 1000 / HOME_KW / 1000) * 1000) + " homes' use</div>" : "") +
        (sites.length ? "<div><b>" + fmt(sites[0].d, 1) + " mi</b>to the nearest, " + esc(sites[0].name) + "</div>" : "") + "</div>" +
        '<div class="dc-nm-map" aria-label="Map of the data centers found"></div>' +
        (ops.length ? "<h3>Who runs them</h3><p class=\"dc-chips\">" + ops.map(([o, n]) => "<span>" + esc(o) + " <b>" + n + "</b></span>").join("") + "</p>" : "") +
        (sites.length ? '<h3>Every site, nearest first</h3><table class="dc-table dc-nm-table"><thead><tr><th>Site</th><th>Operator</th><th>Where</th><th>Status</th><th>Power</th><th>Distance</th></tr></thead><tbody>' +
          sites.slice(0, 150).map((s) => "<tr><td>" + (s.ai ? '<i class="dc-tag ai">AI</i> ' : "") + '<a href="' + esc(url(s.id)) + '">' + esc(s.name) + "</a>" + slHtml(s.id, s.name) + "</td><td>" + esc(s.op || "—") +
            "</td><td>" + esc([s.town, s.county].filter(Boolean).join(", ")) + (s.approx ? " <small>(approximate)</small>" : "") + "</td><td>" + esc(s.status) + "</td><td>" + (mw(s.mw) || "—") +
            "</td><td>" + fmt(s.d, 1) + " mi</td></tr>").join("") + "</tbody></table>" + (sites.length > 150 ? '<p class="dc-small">The nearest 150 of ' + fmt(sites.length) + " are listed.</p>" : "")
          : '<p class="dc-nm-none">No data center in the catalogue is within ' + r + " miles. Try a wider radius.</p>") +
        (props.length ? "<h3>Proposals in the news nearby</h3><ul class=\"dc-nm-props\">" + props.slice(0, 12).map(([p, d]) =>
          "<li><b>" + esc(p.name) + "</b> · " + esc(p.status) + " · " + fmt(d, 0) + " mi away<br><small>Latest: <a href=\"" + esc(p.headlines[0].url) + "\" target=\"_blank\" rel=\"nofollow noopener\">" + esc(p.headlines[0].title) + "</a> (" + esc(p.headlines[0].source) + ", " + esc(p.last) + ")</small></li>").join("") +
          '</ul><p class="dc-small">From the <a href="projects.html">proposed projects tracker</a>, gathered automatically from news headlines; read the stories for the full picture.</p>' : "") +
        (SG ? "<h3>The power grid in " + esc(US[st] || st) + "</h3>" +
          '<div class="dc-nm-mix">' + MIXN.filter(([k]) => SG.mix[k] > 0.4).map(([k, n]) => '<i style="width:' + SG.mix[k] + "%;background:" + MIXC[k] + '" title="' + n + " " + fmt(SG.mix[k], 1) + '%"></i>').join("") + "</div>" +
          '<p class="dc-nm-legend">' + MIXN.filter(([k]) => SG.mix[k] > 0.4).map(([k, n]) => '<span><i style="background:' + MIXC[k] + '"></i>' + n + " " + fmt(SG.mix[k], 1) + "%</span>").join("") + "</p>" +
          (SG.price ? "<p>Average electricity price: " + fmt(SG.price.residential, 2) + "¢/kWh for homes, " + fmt(SG.price.industrial, 2) + "¢/kWh for industry" +
            (SG.price.residential_prev ? " (homes " + (SG.price.residential >= SG.price.residential_prev ? "up" : "down") + " from " + fmt(SG.price.residential_prev, 2) + "¢ the year before)" : "") + ".</p>" : "") : "") +
        '<p class="dc-small dc-nm-src">Sources: data center sites from OpenStreetMap contributors and Epoch AI, compiled by Only Data Centers (some are placed at their town where the exact site is not public); proposals from news headlines; power mix and prices from the U.S. Energy Information Administration (' + esc((SG && SG.year) || "") + '); places from the U.S. Census Bureau. Distances are straight-line. onlydatacenters.tenshisystems.com/near.html</p></section>';
      $(".dc-nm-print", out).addEventListener("click", () => window.print());
      history.replaceState(null, "", link);
      leaflet().then((Lf) => {
        const box = $(".dc-nm-map", out); if (!box) return;
        // a view first: a circle sized in metres can't measure itself on a map that has none
        const m = Lf.map(box, { scrollWheelZoom: false }).fitBounds(Lf.latLng(place.lat, place.lon).toBounds(r * 1609.34 * 2), { padding: [10, 10] });
        Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
        Lf.circle([place.lat, place.lon], { radius: r * 1609.34, color: "#0068E8", weight: 1.5, fillOpacity: 0.04 }).addTo(m);
        Lf.circleMarker([place.lat, place.lon], { radius: 6, color: "#fff", weight: 2, fillColor: "#0D1B2A", fillOpacity: 1 }).addTo(m).bindTooltip(esc(place.label));
        sites.forEach((s) => Lf.circleMarker([s.lat, s.lon], { radius: s.ai ? 7 : 5, color: s.ai ? "#0D1B2A" : "#fff", weight: 1.5, fillColor: s.ai ? "#0068E8" : /construction|expanding/i.test(s.status) ? "#F59E0B" : "#38A3FF", fillOpacity: 0.95 })
          .addTo(m).bindPopup('<a href="' + esc(url(s.id)) + '">' + esc(s.name) + "</a> " + slHtml(s.id, s.name) + "<br>" + esc(s.op) + (s.mw ? " · " + mw(s.mw) : "") + "<br>" + fmt(s.d, 1) + " mi"));
        props.forEach(([p]) => Lf.circleMarker([p.lat, p.lon], { radius: 6, color: "#B45309", weight: 2, fillColor: "#FDE68A", fillOpacity: 0.9 }).addTo(m).bindPopup(esc(p.name) + "<br>" + esc(p.status)));
      });
    }
    async function go(q, r) {
      if (!q) return;
      out.innerHTML = '<div class="dc-loading">Finding ' + esc(q) + "…</div>";
      const hits = await find(q).catch(() => []);
      if (!hits.length) { out.innerHTML = '<p class="dc-nm-none">We couldn’t find “' + esc(q) + "”. Try a 5-digit ZIP code, or a city with its state, like “Ashburn, VA”.</p>"; return; }
      await show(hits[0], r);
      if (hits.length > 1) {
        alt.hidden = false;
        alt.innerHTML = "Did you mean " + hits.slice(1).map((h, i) => '<button type="button" data-i="' + (i + 1) + '">' + esc(h.label) + "</button>").join(" ") + "?";
        alt.onclick = (e) => { const b = e.target.closest("button[data-i]"); if (b) show(hits[+b.getAttribute("data-i")], +f.r.value); };
      }
    }
    f.addEventListener("submit", (e) => { e.preventDefault(); go(f.q.value, +f.r.value); });
    $(".dc-nm-geo", host).addEventListener("click", () => {
      if (!navigator.geolocation) { out.innerHTML = '<p class="dc-nm-none">This browser can’t share its location. Type a ZIP code or city instead.</p>'; return; }
      out.innerHTML = '<div class="dc-loading">Asking your browser for your location…</div>';
      navigator.geolocation.getCurrentPosition((p) => show({ label: "your location", lat: p.coords.latitude, lon: p.coords.longitude }, +f.r.value),
        () => { out.innerHTML = '<p class="dc-nm-none">Location wasn’t shared. Type a ZIP code or city instead.</p>'; }, { timeout: 10000, maximumAge: 600000 });
    });
    const p = new URLSearchParams(location.search);
    if (p.get("r") && [10, 25, 50, 100].includes(+p.get("r"))) f.r.value = p.get("r");
    if (p.get("q")) { f.q.value = p.get("q"); go(p.get("q"), +f.r.value); }
  }
  function boot() { document.querySelectorAll(".dc-nearme").forEach(nearme); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
