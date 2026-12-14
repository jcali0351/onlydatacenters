/* ===================== ONLY DATA CENTERS: REMARKABLE DATA CENTERS (styles: cms/remarkable.css) =====================
   .dc-remarkable: a curated collection of extraordinary computing sites, on a map and as cards: bunkers and mines,
   historic carrier hotels, a chapel, a sea-bed capsule, a paper mill. Each entry says what it was, what it is and why it is
   remarkable, with a link to read more (Wikipedia, CC BY-SA). Kept to well-documented facts. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const W = (t) => "https://en.wikipedia.org/wiki/" + t, Q = (q) => "https://en.wikipedia.org/w/index.php?search=" + encodeURIComponent(q);
  // [name, place, lat, lon, kind, was, is, why, link]
  const SITES = [
    ["Pionen", "Stockholm, Sweden", 59.3134, 18.0828, "Underground", "A Cold War civil-defence bunker blasted into the granite under the Vita Bergen park, about 30 m down.",
      "A data center of the Swedish provider Bahnhof, opened in 2008.", "Its designers leaned into the bunker: waterfalls, greenhouses and a submarine-style control room behind a 40 cm thick door.", W("Pionen")],
    ["Lefdal Mine", "Nordfjord, Norway", 61.92, 5.37, "Underground", "An olivine mine dug into a mountainside by the fjord.",
      "A data center in the mine's chambers, opened in 2017.", "Cold fjord water cools it, and the mountain hides and protects it; the power is hydroelectric.", Q("Lefdal Mine Datacenter")],
    ["Green Mountain", "Rennesøy, Norway", 59.09, 5.71, "Underground", "A NATO ammunition store built inside a mountain near Stavanger.",
      "A data center in the old storage halls.", "Fjord water cools it and Norway's hydropower runs it: a Cold War depot turned into one of Europe's greenest server halls.", Q("Green Mountain data center Rennesøy")],
    ["Iron Mountain, Boyers", "Boyers, Pennsylvania, U.S.", 41.11, -79.9, "Underground", "A limestone mine about 220 feet (67 m) underground.",
      "A vast underground records and data center complex run by Iron Mountain.", "The rock keeps a steady temperature year round, and an underground lake helps cool the computers.", Q("Iron Mountain Boyers mine")],
    ["SubTropolis", "Kansas City, Missouri, U.S.", 39.135, -94.47, "Underground", "A limestone mine under the city, mined since the 1940s.",
      "Millions of square feet of underground business space, data centers among them.", "One of the world's largest underground business complexes, with natural shelter from tornadoes.", Q("SubTropolis Kansas City")],
    ["Swiss Fort Knox", "Saanen, Switzerland", 46.49, 7.26, "Underground", "Swiss Army bunkers deep in the Alps.",
      "High-security data and archive vaults.", "Built for war, kept for data: the mountain and the old military locks protect what is stored inside.", Q("Swiss Fort Knox data bunker")],
    ["60 Hudson Street", "New York, U.S.", 40.7177, -74.0086, "Historic building", "The Western Union Building, an Art Deco telegraph headquarters finished in 1930.",
      "One of the world's most important carrier hotels, where hundreds of networks meet.", "The same building that once routed the nation's telegrams now routes a large share of the internet in and out of New York.", W("60_Hudson_Street")],
    ["One Wilshire", "Los Angeles, U.S.", 34.0484, -118.2546, "Historic building", "A 1966 office tower for law firms in downtown Los Angeles.",
      "The busiest carrier hotel on the U.S. West Coast, where trans-Pacific cables meet American networks.", "An ordinary-looking office block that turned into the main meeting point between the U.S. internet and Asia.", W("One_Wilshire")],
    ["MareNostrum in Torre Girona", "Barcelona, Spain", 41.3893, 2.1155, "Historic building", "Torre Girona, a former chapel on the campus of the Polytechnic University of Catalonia.",
      "Home of the Barcelona Supercomputing Center's MareNostrum supercomputer, in a glass box inside the nave.", "Often called one of the most beautiful computer rooms in the world.", W("MareNostrum")],
    ["Google Hamina", "Hamina, Finland", 60.54, 27.13, "Unusual cooling", "The Summa paper mill, bought by Google in 2009.",
      "A Google data center.", "Seawater from the Gulf of Finland, brought in through the mill's old tunnels, cools the servers.", Q("Google Hamina data center")],
    ["Meta Luleå", "Luleå, Sweden", 65.62, 22.07, "Unusual cooling", "Forest land near the Arctic Circle.",
      "Meta's first data center outside the U.S., opened in 2013.", "The cold northern air cools it for most of the year, and the power comes from the region's hydroelectric dams.", Q("Facebook Luleå data center")],
    ["Project Natick", "Off Orkney, Scotland", 59.07, -3.1, "Unusual cooling", "The sea bed: Microsoft sank a sealed capsule of 864 servers off Orkney in 2018.",
      "An experiment, raised in 2020 and since ended.", "With no people and inert nitrogen inside, its servers failed about one-eighth as often as on land.", W("Project_Natick")],
    ["Mäntsälä", "Mäntsälä, Finland", 60.63, 25.32, "Heat reuse", "A Yandex data center built in 2015, now run by Nebius.",
      "An AI and cloud data center whose waste heat warms the town.", "Heat from the servers feeds the local district heating network, covering a large share of the town's heating.", Q("Mäntsälä data center district heating")]];
  const KINDS = { "Underground": "#002870", "Historic building": "#B45309", "Unusual cooling": "#0068E8", "Heat reuse": "#DC2626" };
  function remarkable(host) {
    host.innerHTML = '<div class="dc-rm-map" aria-label="Map of the remarkable data centers"></div>' +
      '<p class="dc-rm-legend">' + Object.entries(KINDS).map(([k, c]) => '<span><i style="background:' + c + '"></i>' + k + "</span>").join("") + "</p>" +
      '<div class="dc-rm-grid">' + SITES.map((s, i) => '<article class="dc-rm-card" id="rm-' + i + '" style="--k:' + KINDS[s[4]] + '"><p class="k">' + esc(s[4]) + "</p><h3>" + esc(s[0]) + "</h3><p class=\"pl\">" + esc(s[1]) + "</p>" +
        "<dl><div><dt>Was</dt><dd>" + esc(s[5]) + "</dd></div><div><dt>Is</dt><dd>" + esc(s[6]) + "</dd></div><div><dt>Why it's remarkable</dt><dd>" + esc(s[7]) + "</dd></div></dl>" +
        '<p class="more"><a href="' + s[8] + '" target="_blank" rel="noopener">Read more on Wikipedia</a></p></article>').join("") + "</div>";
    const load = () => new Promise((ok) => {
      if (window.L && window.L.map) return ok(window.L);
      if (!document.querySelector("link[href*='vendor/leaflet.css']")) { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = root() + "vendor/leaflet.css"; document.head.appendChild(c); }
      const s = document.createElement("script"); s.src = root() + "vendor/leaflet.js"; s.onload = () => ok(window.L); document.head.appendChild(s);
    });
    load().then((L) => {
      const m = L.map($(".dc-rm-map", host), { scrollWheelZoom: false, worldCopyJump: true }).setView([45, 0], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
      const g = L.featureGroup().addTo(m);
      SITES.forEach((s, i) => L.circleMarker([s[2], s[3]], { radius: 8, color: "#fff", weight: 2, fillColor: KINDS[s[4]], fillOpacity: 0.95 })
        .bindTooltip(esc(s[0])).on("click", () => { const el = document.getElementById("rm-" + i); el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("hl"); setTimeout(() => el.classList.remove("hl"), 1600); }).addTo(g));
      m.fitBounds(g.getBounds().pad(0.15));
    });
  }
  function boot() { document.querySelectorAll(".dc-remarkable").forEach(remarkable); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
