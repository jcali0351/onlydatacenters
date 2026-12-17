/* ===================== ONLY DATA CENTERS: WHAT RUNS HERE? (styles: cms/explore.css) =====================
   .dc-whatruns: pick something people use every day (AI chat, training a frontier model, cloud gaming, 4K streaming,
   stock trading, the public cloud) and the map lights up the kinds of places and cable corridors that serve it, with what
   that workload needs (power, distance, milliseconds) and why it lands where it does. Training-scale campuses come from the
   site's own AI campus data (Epoch AI, CC BY); the metro hubs, cloud regions, exchange buildings and cable corridors are a
   short curated list of well-documented places. Every hub carries a tag: training, inference/edge, cloud region, trading,
   exchange. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // metro hubs: [name, lat, lon, tags]  i = inference / edge (close to people), x = internet exchange, g = gaming edge
  const METROS = [["Northern Virginia (Ashburn)", 39.04, -77.49, "ixg"], ["New York / New Jersey", 40.73, -74.1, "ixg"], ["Chicago", 41.88, -87.63, "ixg"],
    ["Dallas", 32.78, -96.8, "ixg"], ["Atlanta", 33.75, -84.39, "ixg"], ["Miami", 25.76, -80.19, "ixg"], ["Los Angeles", 34.05, -118.25, "ixg"],
    ["Silicon Valley", 37.37, -121.92, "ixg"], ["Seattle", 47.61, -122.33, "ixg"], ["Denver", 39.74, -104.99, "ig"], ["Phoenix", 33.45, -112.07, "ig"],
    ["Toronto", 43.65, -79.38, "ixg"], ["São Paulo", -23.55, -46.63, "ixg"], ["Mexico City", 19.43, -99.13, "ig"], ["London", 51.51, -0.13, "ixg"],
    ["Amsterdam", 52.37, 4.9, "ixg"], ["Frankfurt", 50.11, 8.68, "ixg"], ["Paris", 48.86, 2.35, "ixg"], ["Dublin", 53.35, -6.26, "ix"],
    ["Stockholm", 59.33, 18.07, "ixg"], ["Madrid", 40.42, -3.7, "ig"], ["Marseille", 43.3, 5.37, "x"], ["Warsaw", 52.23, 21.01, "ig"],
    ["Dubai", 25.2, 55.27, "ix"], ["Mumbai", 19.08, 72.88, "ixg"], ["Singapore", 1.35, 103.82, "ixg"], ["Hong Kong", 22.32, 114.17, "ixg"],
    ["Tokyo", 35.68, 139.69, "ixg"], ["Seoul", 37.57, 126.98, "ixg"], ["Sydney", -33.87, 151.21, "ixg"], ["Johannesburg", -26.2, 28.05, "ix"],
    ["Lagos", 6.52, 3.38, "x"]];
  // well-known public cloud regions: [name, lat, lon, what]
  const REGIONS = [["Northern Virginia", 39.04, -77.49, "AWS us-east-1, Azure East US, Google us-east4"], ["Ohio (Columbus area)", 40.08, -82.81, "AWS us-east-2"],
    ["Oregon (Boardman, The Dalles)", 45.6, -121.18, "AWS us-west-2, Google us-west1"], ["Iowa (Council Bluffs, Des Moines)", 41.4, -94.8, "Google us-central1, Azure Central US"],
    ["Texas (San Antonio, Dallas)", 29.42, -98.49, "Azure South Central US, Google us-south1"], ["Northern California", 37.37, -121.92, "AWS us-west-1"],
    ["Dublin", 53.35, -6.26, "AWS eu-west-1, Azure North Europe"], ["Frankfurt", 50.11, 8.68, "AWS eu-central-1, Google europe-west3"],
    ["Belgium (St. Ghislain)", 50.47, 3.87, "Google europe-west1"], ["Amsterdam", 52.37, 4.9, "Azure West Europe"], ["London", 51.51, -0.13, "AWS eu-west-2, Azure UK South"],
    ["Tokyo", 35.68, 139.69, "AWS ap-northeast-1, Azure Japan East, Google asia-northeast1"], ["Singapore", 1.35, 103.82, "AWS ap-southeast-1, Azure Southeast Asia"],
    ["Sydney", -33.87, 151.21, "AWS ap-southeast-2, Azure Australia East"], ["Mumbai", 19.08, 72.88, "AWS ap-south-1, Azure West India"],
    ["São Paulo", -23.55, -46.63, "AWS sa-east-1, Azure Brazil South"], ["Seoul", 37.57, 126.98, "AWS ap-northeast-2, Azure Korea Central"]];
  // trading: [name, lat, lon, what]
  const TRADING = [["Mahwah, New Jersey", 41.09, -74.14, "NYSE's data center, where its matching engines run"], ["Carteret, New Jersey", 40.58, -74.23, "Nasdaq's data center"],
    ["Secaucus, New Jersey", 40.79, -74.06, "Equinix NY4/NY5, where many trading firms and venues meet"], ["Aurora, Illinois", 41.76, -88.32, "CME Group's futures exchange data center"],
    ["Slough, near London", 51.51, -0.6, "Equinix LD4, the London trading hub"], ["Basildon, near London", 51.57, 0.46, "ICE Europe's data center"],
    ["Frankfurt", 50.11, 8.68, "Equinix FR2, home of Deutsche Börse's trading systems"], ["Tokyo", 35.68, 139.69, "where the Tokyo Stock Exchange's arrowhead trading system runs"]];
  // corridors: [name, [[lat, lon], ...], kinds]  a = AI & cloud backbone, s = streaming & general internet, t = trading
  const CORRIDORS = [["Transatlantic: New York ↔ Britain and Ireland", [[40.6, -73.0], [51.0, -30.0], [50.83, -4.55]], "ast"],
    ["Transatlantic: Virginia Beach ↔ Bilbao and the French coast (MAREA, Dunant)", [[36.85, -75.98], [43.5, -40.0], [43.4, -2.9]], "as"],
    ["Low-latency transatlantic route (Hibernia Express): New York ↔ Nova Scotia ↔ Ireland ↔ Britain", [[40.6, -73.0], [44.65, -63.57], [52.0, -35.0], [53.35, -6.26], [51.51, -0.6]], "t"],
    ["Transpacific: Oregon and California ↔ Japan", [[45.0, -124.0], [42.0, -165.0], [35.0, -220.3]], "as"],
    ["Transpacific: Los Angeles ↔ Japan, the Philippines and Southeast Asia", [[33.9, -118.4], [25.0, -180.0], [14.6, -239.0], [1.35, -256.2]], "as"],
    ["Europe ↔ Asia via the Red Sea: Marseille ↔ Mumbai ↔ Singapore", [[43.3, 5.37], [33.5, 30.0], [27.0, 34.5], [12.5, 43.5], [19.08, 72.88], [6.0, 80.0], [1.35, 103.82]], "as"],
    ["U.S. ↔ Brazil: Florida ↔ Fortaleza ↔ São Paulo", [[26.0, -80.1], [10.0, -55.0], [-3.73, -38.52], [-23.55, -46.63]], "s"],
    ["Chicago ↔ New Jersey: the microwave and fibre race between futures and stocks", [[41.76, -88.32], [41.5, -82.0], [41.0, -77.5], [40.79, -74.06]], "t"],
    ["London ↔ Frankfurt trading route", [[51.51, -0.6], [51.0, 4.0], [50.11, 8.68]], "t"],
    ["U.S. long-haul fibre: Virginia ↔ Chicago ↔ Dallas ↔ Los Angeles", [[39.04, -77.49], [41.88, -87.63], [32.78, -96.8], [33.45, -112.07], [34.05, -118.25]], "as"],
    ["U.S. long-haul fibre: Chicago ↔ Minneapolis ↔ Seattle ↔ Oregon", [[41.88, -87.63], [44.98, -93.27], [46.8, -100.8], [47.61, -122.33], [45.6, -121.18]], "as"]];
  const MODES = {
    train: { t: "Training a frontier AI model", c: "#0068E8",
      need: [["Power", "hundreds of megawatts to gigawatts in one place"], ["Distance from people", "does not matter: 50–100 ms is fine"], ["Network", "a few very fat fibre links, mostly inside the campus"]],
      why: "Training is one enormous job that runs for weeks or months on tens or hundreds of thousands of chips that must talk to each other constantly, so they are packed into one campus. Nobody waits on the answer in real time, so the campus goes wherever there is a lot of power, land and water or air for cooling: often rural power corridors, near big substations, gas pipelines or hydro dams.",
      layers: ["ai"], cor: "" },
    infer: { t: "Asking an AI a question", c: "#0F766E",
      need: [["Power", "spread across many sites"], ["Distance from people", "close: every 1,000 km of fibre adds about 10 ms there and back"], ["Network", "many connections to internet providers"]],
      why: "When you type a prompt, a model that has already been trained runs on chips in a data center that is usually inside or near a big metro, close to the internet exchanges where networks meet, so the first words come back in a fraction of a second. These inference sites look like ordinary cloud and colocation buildings, and as AI use grows they are becoming a large share of the demand.",
      layers: ["metro:i", "region"], cor: "a" },
    game: { t: "Cloud gaming", c: "#B45309",
      need: [["Power", "modest per site"], ["Distance from people", "very close: playable below about 30–50 ms"], ["Network", "short paths to home broadband networks"]],
      why: "A cloud game runs on a GPU server and streams video of it to you while your button presses travel back. Every millisecond is felt, so services run from many metro edge sites rather than a few giant campuses, and players far from one get a laggier game.",
      layers: ["metro:g"], cor: "" },
    stream: { t: "4K video streaming", c: "#7C2D12",
      need: [["Power", "small per site"], ["Distance from people", "close, but a second of buffering hides delay"], ["Network", "huge amounts of outbound traffic"]],
      why: "Popular shows are copied ahead of time to cache servers in internet exchanges and inside internet providers' own buildings, so most of a 4K stream (around 15–25 megabits a second) travels only a short way. The originals and the less-watched titles live in cloud regions, and new content crosses oceans on the subsea cables.",
      layers: ["metro:x", "region"], cor: "s" },
    trade: { t: "Financial trading", c: "#DC2626",
      need: [["Power", "small"], ["Distance from the exchange", "everything: microseconds decide trades"], ["Network", "the straightest, fastest path, even microwave towers"]],
      why: "Exchanges run their matching engines in specific data centers, and trading firms pay to put their servers in the same buildings, with cables cut to equal lengths so nobody is closer than anyone else. Between markets, firms built private microwave links and low-latency cables because light in glass is about a third slower than radio through the air.",
      layers: ["trade"], cor: "t" },
    cloud: { t: "The public cloud", c: "#002870",
      need: [["Power", "large: each region is several data centers"], ["Distance from people", "regional: one region serves a whole country or continent"], ["Network", "private backbones between regions"]],
      why: "A cloud region is a cluster of data centers (availability zones) a few miles apart, so one can fail without taking the service down. Regions sit near big internet hubs and in places with room, power and friendly rules, like Northern Virginia, Ohio, Oregon and Iowa in the U.S., and Dublin and Frankfurt in Europe.",
      layers: ["region"], cor: "a" } };
  const TAGS = { train: ["Training-scale campus", "#0068E8"], infer: ["Inference / edge metro", "#0F766E"], region: ["Cloud region", "#002870"], trade: ["Trading hub", "#DC2626"], ix: ["Internet exchange metro", "#B45309"] };
  function whatruns(host) {
    host.innerHTML = '<div class="dc-wr-pick" role="tablist" aria-label="Pick something you use">' +
      Object.entries(MODES).map(([k, m], i) => '<button type="button" role="tab" data-m="' + k + '" aria-selected="' + (i === 0) + '">' + esc(m.t) + "</button>").join("") + "</div>" +
      '<form class="dc-wr-find" role="search"><label><span>Search these places</span><input type="search" name="q" placeholder="Name or place" autocomplete="off" spellcheck="false" enterkeyhint="search"></label><button type="button" class="dc-wr-clear" hidden>Clear</button></form>' +
      '<div class="dc-wr-body"><div class="dc-wr-map" aria-label="World map of the places serving this"></div><div class="dc-wr-side"></div></div>' +
      '<p class="dc-wr-legend">' + Object.values(TAGS).map(([t, c]) => '<span><i style="background:' + c + '"></i>' + t + "</span>").join("") + '<span><i class="ln"></i>Cable and fibre corridor (simplified)</span></p>';
    const loadL = () => new Promise((ok) => {
      if (window.L && window.L.map) return ok(window.L);
      if (!document.querySelector("link[href*='vendor/leaflet.css']")) { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = root() + "vendor/leaflet.css"; document.head.appendChild(c); }
      const s = document.createElement("script"); s.src = root() + "vendor/leaflet.js"; s.onload = () => ok(window.L); document.head.appendChild(s);
    });
    Promise.all([loadL(), fetch(root() + "dc/ai.json").then((r) => r.json()).catch(() => [])]).then(([L, AI]) => {
      const m = L.map($(".dc-wr-map", host), { scrollWheelZoom: false, worldCopyJump: false, minZoom: 1, zoomSnap: 0.5 }).setView([30, -20], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
      const grp = L.featureGroup().addTo(m);
      const form = host.querySelector(".dc-wr-find"), qInput = form.q, clearBtn = form.querySelector(".dc-wr-clear");
      const dot = (lat, lon, tag, r, html) => L.circleMarker([lat, lon], { radius: r, color: "#fff", weight: 1.5, fillColor: TAGS[tag][1], fillOpacity: 0.92 })
        .bindPopup('<p class="dc-wr-tag" style="--c:' + TAGS[tag][1] + '">' + TAGS[tag][0] + "</p>" + html).addTo(grp);
      const namesOf = (list) => (list || []).map((o) => o && o.name).filter(Boolean);
      const hit = (parts, q) => {
        const F = window.ODCFind;
        if (!q) return true;
        if (!F) {
          const toks = parts.filter(Boolean).join(" ").toLowerCase().split(/[^a-z0-9]+/);
          return String(q).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1).every((w) => toks.some((t) => (w.length < 4 ? t.startsWith(w) : t.includes(w))));
        }
        return F.match(F.index(parts), q);
      };
      let mode = "train", q = "";
      function writeUrl(source) {
        let u; try { u = new URL(location.href); } catch (e) { return; }
        if (mode && mode !== "train") u.searchParams.set("m", mode); else u.searchParams.delete("m");
        if (q) u.searchParams.set("q", q); else u.searchParams.delete("q");
        const next = u.pathname + u.search + u.hash, cur = location.pathname + location.search + location.hash;
        if (next === cur) return;
        try { history[source === "q" ? "replaceState" : "pushState"](null, "", next); } catch (e) {}
      }
      function show(k, query) {
        mode = MODES[k] ? k : "train"; q = String(query || "").trim();
        const M = MODES[mode]; grp.clearLayers();
        host.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-selected", b.dataset.m === mode));
        qInput.value = q; clearBtn.hidden = !q;
        const places = [], all = [];
        const keep = (parts, name, draw) => { all.push(name); if (hit(parts, q)) { draw(); places.push(name); } };
        for (const l of M.layers) {
          if (l === "ai") AI.filter((a) => a.lat != null).forEach((a) => { const mw = a.power_mw_planned || a.power_mw || 0; keep([a.name, a.country, a.address, a.status].concat(namesOf(a.owner), namesOf(a.users)), a.name, () => { dot(a.lat, a.lon, "train", 4 + Math.min(10, Math.sqrt(mw) / 5), "<b>" + esc(a.name) + "</b><br>" + (mw ? Math.round(mw).toLocaleString("en-US") + " MW planned" : "") + '<br><a href="ai.html">AI campuses</a>'); }); });
          if (l.startsWith("metro:")) { const f = l.slice(6); METROS.filter((x) => x[3].includes(f)).forEach((x) => { keep([x[0]], x[0], () => { dot(x[1], x[2], f === "x" ? "ix" : "infer", 7, "<b>" + esc(x[0]) + "</b>"); }); }); }
          if (l === "region") REGIONS.forEach((x) => { keep([x[0], x[3]], x[0], () => { dot(x[1], x[2], "region", 8, "<b>" + esc(x[0]) + "</b><br>" + esc(x[3])); }); });
          if (l === "trade") TRADING.forEach((x) => { keep([x[0], x[3]], x[0], () => { dot(x[1], x[2], "trade", 7, "<b>" + esc(x[0]) + "</b><br>" + esc(x[3])); }); });
        }
        let corridors = 0;
        if (M.cor) CORRIDORS.filter((c) => [...M.cor].some((ch) => c[2].includes(ch)) && hit([c[0]], q)).forEach((c) => {
          corridors++;
          // a Pacific crossing is written with longitudes past -180; draw it again shifted a world east so it meets Asia
          const copies = c[1].some((p) => p[1] < -180) ? [c[1], c[1].map(([la, lo]) => [la, lo + 360])] : [c[1]];
          copies.forEach((pts) => L.polyline(pts, { color: M.c, weight: 2.5, opacity: 0.75, dashArray: "6 6" }).bindTooltip(esc(c[0]), { sticky: true }).addTo(grp));
        });
        const uniq = [...new Set(places)], total = [...new Set(all)].length;
        if (q && uniq.length && !corridors) { const b = grp.getBounds(); if (b.isValid()) m.fitBounds(b.pad(0.3), { maxZoom: 5 }); }
        else if (mode === "train") m.setView([37, -95], 4); else if (mode === "trade") m.setView([47, -40], 3); else m.setView(mode === "game" ? [38, -30] : [25, 10], mode === "game" ? 2 : 1.5);
        const noun = mode === "train" ? "frontier AI campuses" : "places";
        const count = !q ? "<b>" + uniq.length + "</b> " + (mode === "train" ? "frontier AI campuses on the map" : "places on the map") + (M.cor ? ", plus the main corridors between them" : "") + "."
          : uniq.length ? "<b>" + uniq.length + "</b> of <b>" + total + "</b> " + noun + " match" + (corridors === 1 ? ", plus a corridor that matches" : corridors ? ", plus corridors that match" : "") + "."
          : "";
        const empty = !uniq.length && q ? "<p class=\"dc-wr-empty\">" + (mode === "train" ? "No frontier AI campus matches this search." : "No place matches this search.") + "</p>" : "";
        const hits = q && uniq.length ? "<ul class=\"dc-wr-hits\">" + uniq.slice(0, 8).map((n) => "<li>" + esc(n) + "</li>").join("") + (uniq.length > 8 ? "<li>and " + (uniq.length - 8) + " more</li>" : "") + "</ul>" : "";
        $(".dc-wr-side", host).innerHTML = '<h3 style="color:' + M.c + '">' + esc(M.t) + "</h3>" +
          '<dl class="dc-wr-need">' + M.need.map(([a, b]) => "<div><dt>" + esc(a) + "</dt><dd>" + esc(b) + "</dd></div>").join("") + "</dl>" +
          "<p>" + esc(M.why) + "</p>" + empty + hits +
          (count ? '<p class="dc-wr-count">' + count + "</p>" : "");
      }
      let wait = 0, armed = true;
      form.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => { show(mode, qInput.value); const push = armed; armed = false; clearTimeout(form._arm); form._arm = setTimeout(() => { armed = true; }, 800); writeUrl(push ? "mode" : "q"); }, 120); });
      form.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(wait); show(mode, qInput.value); writeUrl("mode"); });
      clearBtn.addEventListener("click", () => { qInput.value = ""; show(mode, ""); writeUrl("mode"); qInput.focus(); });
      host.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { show(b.dataset.m, q); writeUrl("mode"); }));
      window.addEventListener("popstate", () => { if (!host.isConnected) return; const p = new URLSearchParams(location.search); show(MODES[p.get("m")] ? p.get("m") : "train", p.get("q") || ""); });
      const start = new URLSearchParams(location.search);
      show(MODES[start.get("m")] ? start.get("m") : "train", start.get("q") || "");
    });
  }
  function boot() { document.querySelectorAll(".dc-whatruns").forEach((h) => { if (!h.dataset.ready) { h.dataset.ready = 1; whatruns(h); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
