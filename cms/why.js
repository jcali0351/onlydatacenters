/* ===================== ONLY DATA CENTERS: WHY IT'S BUILT HERE (styles: cms/why.css) =====================
   On every country, U.S. state and county page (the dc:place event from cms/dc.js), a "Why it's built here" section from
   dc/why.json (tools/build_why.py): how many hours of the year outside air alone could cool servers, with evaporative help,
   or only with chillers; the nearest major internet hub and the round trip to it; and for the U.S. the grid operator and
   interconnection. Counties without their own climate record use their state's. */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  let W = null;
  const load = () => W || (W = fetch(root() + "dc/why.json").then((r) => { if (!r.ok) throw new Error("why"); return r.json(); }));
  const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "the District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico" };
  function render(d) {
    const { cc, st, county, host } = d;
    load().then((J) => {
      let rec = null, label = "", fallback = "";
      if (cc === "US" && st && county) { rec = J.county[st + "|" + county]; label = county; if (!rec) { rec = J.us[st]; fallback = US[st] || st; } }
      else if (cc === "US" && st) { rec = J.us[st]; label = US[st] || st; }
      else if (cc !== "US") { rec = J.cc[cc]; label = ""; }
      if (!rec) return;
      const state = cc === "US" ? J.us[st] : null;
      const tot = rec.free + rec.evap + rec.chill, pc = (v) => Math.round(v / tot * 100);
      // rank among U.S. states by free-cooling hours
      let rank = "";
      if (cc === "US" && st && !county) {
        const list = Object.entries(J.us).filter(([k]) => k !== "PR").sort((a, b) => b[1].free - a[1].free), i = list.findIndex(([k]) => k === st);
        if (i >= 0) rank = " That ranks <b>" + (i + 1) + " of the " + list.length + "</b> states (counting D.C.) with data centers on our map.";
      }
      const rt = 2 * rec.hub_km * 1.5 / 204.19; // fibre at 204,190 km/s along a route about 1.5x the straight line
      const mi = rec.hub_km * 0.621371;
      let html = '<section class="dc-why"><h2>Why it\'s built here</h2>' +
        '<p class="dc-why-lead">Data centers go where three things meet: <b>a climate that helps cooling</b>, <b>a short path to the internet</b> and <b>a grid that can deliver the power</b>.' +
        (fallback ? " This county has too few sites for its own climate record, so the climate and network figures are for " + esc(fallback) + " as a whole." : "") + "</p>" +
        '<div class="dc-why-grid">' +
        '<article class="c1"><p class="k">Climate and free cooling</p><h3>' + fmt(rec.free) + " hours</h3><p>a year when outside air alone could have cooled the servers in " + rec.year + " (" + pc(rec.free) + "% of the year)." + rank + "</p>" +
          '<div class="dc-why-bar" role="img" aria-label="' + pc(rec.free) + "% free cooling, " + pc(rec.evap) + "% with evaporative help, " + pc(rec.chill) + '% chillers">' +
          '<i class="f" style="width:' + pc(rec.free) + '%"></i><i class="e" style="width:' + pc(rec.evap) + '%"></i><i class="ch" style="width:' + pc(rec.chill) + '%"></i></div>' +
          '<ul class="dc-why-key"><li><i class="f"></i>Outside air only: ' + fmt(rec.free) + ' h</li><li><i class="e"></i>With evaporative help: ' + fmt(rec.evap) + ' h</li><li><i class="ch"></i>Chillers needed: ' + fmt(rec.chill) + " h</li></ul>" +
          '<p class="s">Average temperature ' + fmt(rec.temp, 1) + " °C (" + fmt(rec.temp * 9 / 5 + 32, 0) + " °F); " + fmt(rec.rain) + " mm (" + fmt(rec.rain / 25.4, 0) + " in) of rain and snow in " + rec.year + ". Cool, dry hours mean the chillers, the hungriest part of cooling, can stay off; wetter places have more water for evaporative cooling, drier ones lean on closed loops.</p></article>" +
        '<article class="c2"><p class="k">Fibre and the internet</p><h3>' + esc(rec.hub) + '</h3><p>is the nearest major internet hub, about <b>' + fmt(rec.hub_km) + " km (" + fmt(mi) + " miles)</b> from where the data centers here cluster: a round trip of roughly <b>" + fmt(Math.max(1, rt), rt < 10 ? 1 : 0) + " ms</b> over fibre.</p>" +
          '<p class="s">' + (rt < 5 ? "Close enough for anything, even cloud gaming and real-time AI answers." : rt < 25 ? "Close enough for cloud services and AI answers; the most latency-sensitive work stays nearer the hub." : "Far from the hubs, which suits work where milliseconds don't matter, like training AI models, backups and batch computing.") + ' Long-haul fibre follows railways and highways; <a href="calculators.html">work out latency between any two hubs</a>.</p></article>';
      if (state && state.grid) html += '<article class="c3"><p class="k">The power grid</p><h3>' + esc(/^No organised/.test(state.grid) ? "Utility-run grid" : state.grid.split(/[;,]/)[0].replace(/ (for|in) .*$/, "")) + "</h3><p>" + esc(state.grid) + ". " +
        (state.ic === "Eastern" ? "Part of the Eastern Interconnection, the grid that ties together most of the U.S. east of the Rockies." : state.ic === "Western" ? "Part of the Western Interconnection, from the Rockies to the Pacific." : state.ic === "ERCOT" ? "ERCOT is Texas's own grid, with only small links to its neighbours." : "Not connected to the main North American grids.") + "</p>" +
        '<p class="s">' + (/PJM|MISO|SPP|ERCOT|CAISO|NYISO|ISO New England/.test(state.grid) ? "In an organised market, new data centers queue with power plants for grid connections, and the operator decides what new lines and plants are needed." : "Without an organised market, the local utility plans and builds for new data centers itself, often under special large-load tariffs approved by the state's utility commission.") +
        " The state's power mix and prices are shown above.</p></article>";
      html += '</div><p class="dc-why-src">Climate: hourly weather for ' + rec.year + " at the middle of this place's data center sites (" + fmt(rec.lat, 2) + ", " + fmt(rec.lon, 2) + "), from " + esc(J.source) + '. "Outside air only" counts hours at or below 24 °C with a dew point at or below 15 °C; "evaporative help", the other hours with a wet-bulb temperature at or below 21 °C. Real sites differ with their design. Grid operators from FERC and EIA maps.</p></section>';
      const old = host.querySelector(".dc-why"); if (old) old.remove();
      const ctx = host.querySelector(".dc-place-ctx");
      (ctx || host.lastElementChild).insertAdjacentHTML("afterend", html);
    }).catch(() => {});
  }
  document.addEventListener("dc:place", (e) => render(e.detail));
})();
