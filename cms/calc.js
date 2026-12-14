/* ===================== ONLY DATA CENTERS: CALCULATORS (styles: cms/calc.css) =====================
   Four small tools, each in its own .dc-calc[data-calc] box... but the CMS strips data- attributes, so each has a class:
     .dc-calc-colo    colocation power and cost: racks x kW x utilisation x PUE x price (state prices from EIA, dc/grid.json)
     .dc-calc-gpu     GPU cluster sizer: model size, precision, inference or training, GPU type -> GPUs, servers, racks, power
     .dc-calc-tiers   uptime tiers and redundancy (N, N+1, 2N, 2N+1)
     .dc-calc-prompt  what AI use draws, from figures the companies published (and nothing they didn't)
   Every number shows its assumption next to it; nothing here pretends to precision it doesn't have. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: 0 });
  const money = (v) => "$" + (v >= 1e6 ? fmt(v / 1e6, 2) + " million" : fmt(v, 0));
  const energy = (kwh) => kwh >= 1e6 ? fmt(kwh / 1e6, 2) + " GWh" : kwh >= 1e3 ? fmt(kwh / 1e3, 1) + " MWh" : fmt(kwh, kwh < 10 ? 2 : 0) + " kWh";
  const HOME_KWH_YEAR = 10500;   // average U.S. home, EIA (about 10,500 kWh a year)
  const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
    FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine",
    MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
    NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
    PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
    WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
  const field = (name, label, input, note) => '<label class="dc-c-f"><span>' + label + "</span>" + input + (note ? "<small>" + note + "</small>" : "") + "</label>";
  const num = (name, v, min, max, step) => '<input type="number" name="' + name + '" value="' + v + '" min="' + min + '" max="' + max + '" step="' + step + '">';
  const out = (rows) => '<div class="dc-c-out">' + rows.map(([v, k]) => "<div><b>" + v + "</b>" + k + "</div>").join("") + "</div>";

  // ---------------------------------------------------------------- colocation power and cost
  function colo(host) {
    fetch(root() + "dc/grid.json").then((r) => r.json()).catch(() => ({})).then((G) => {
      const S = G.us_states || {};
      const states = Object.keys(US).filter((k) => S[k] && S[k].price && S[k].price.industrial);
      host.innerHTML = '<form class="dc-c-form">' +
        field("racks", "Racks", num("racks", 20, 1, 100000, 1)) +
        field("kw", "kW per rack", num("kw", 15, 0.5, 250, 0.5), "about 5–10 kW classic, 30–50 kW AI air-cooled, 120+ kW liquid-cooled AI") +
        field("util", "Average use of that power (%)", num("util", 70, 5, 100, 1), "racks rarely run at full rating around the clock") +
        field("pue", "PUE", num("pue", 1.4, 1.02, 3, 0.01), "power usage effectiveness: 1.1 is excellent, 1.5 typical, 2.0 old") +
        field("st", "Power price from", '<select name="st"><option value="">My own price</option>' + states.map((k) => '<option value="' + k + '">' + US[k] + " (" + fmt(S[k].price.industrial, 2) + "¢)</option>").join("") + "</select>", "EIA average industrial price, " + esc((S.VA || {}).year || "")) +
        field("price", "¢ per kWh", num("price", 9, 1, 100, 0.01)) + "</form><div class=\"dc-c-res\"></div>";
      const f = $("form", host), res = $(".dc-c-res", host);
      f.st.value = "VA"; f.price.value = S.VA && S.VA.price ? S.VA.price.industrial : 9;
      function draw() {
        const it = f.racks.value * f.kw.value * (f.util.value / 100), pue = +f.pue.value, total = it * pue, hours = 8760;
        const kwhYear = total * hours, cost = kwhYear * (f.price.value / 100), over = (total - it) * hours;
        res.innerHTML = out([[fmt(it, 0) + " kW", "average IT load (the servers)"], [fmt(total, 0) + " kW", "drawn from the grid, with cooling and losses (× PUE)"],
          [energy(kwhYear / 12), "a month"], [money(cost / 12), "power bill a month"], [money(cost), "power bill a year"],
          [fmt(100 * (1 - 1 / pue), 0) + "%", "of the bill goes to cooling and losses, not computing"], [fmt(kwhYear / HOME_KWH_YEAR, 0), "U.S. homes use as much a year"]]) +
          '<p class="dc-small">Energy only: no demand charges, taxes, rent or cross-connects. Average U.S. home: about ' + fmt(HOME_KWH_YEAR) + " kWh a year (EIA).</p>";
      }
      f.addEventListener("input", (e) => { if (e.target.name === "st" && f.st.value && S[f.st.value]) f.price.value = S[f.st.value].price.industrial; if (e.target.name === "price") f.st.value = ""; draw(); });
      f.addEventListener("submit", (e) => e.preventDefault());
      draw();
    });
  }

  // ---------------------------------------------------------------- GPU cluster sizer
  const GPUS = { H100: { mem: 80, w: 700, name: "NVIDIA H100 (80 GB, ~700 W)" }, H200: { mem: 141, w: 700, name: "NVIDIA H200 (141 GB, ~700 W)" },
    B200: { mem: 180, w: 1000, name: "NVIDIA B200 (~180 GB, ~1,000 W)" }, MI300X: { mem: 192, w: 750, name: "AMD MI300X (192 GB, ~750 W)" } };
  function gpu(host) {
    host.innerHTML = '<form class="dc-c-form">' +
      field("p", "Model size (billion parameters)", '<select name="p">' + [8, 70, 405, 1000, 2000].map((v) => "<option" + (v === 70 ? " selected" : "") + ' value="' + v + '">' + fmt(v) + "B</option>").join("") + '<option value="x">Other…</option></select>') +
      field("px", "Other size (billion)", num("px", 120, 1, 20000, 1)) +
      field("prec", "Precision", '<select name="prec"><option value="2">FP16 / BF16 (2 bytes)</option><option value="1" selected>FP8 (1 byte)</option><option value="0.5">INT4 / FP4 (½ byte)</option></select>') +
      field("use", "To", '<select name="use"><option value="inf">Run it (inference)</option><option value="train">Train it</option></select>') +
      field("g", "GPU", '<select name="g">' + Object.entries(GPUS).map(([k, v]) => '<option value="' + k + '"' + (k === "H100" ? " selected" : "") + ">" + v.name + "</option>").join("") + "</select>") +
      field("rk", "Rack density", '<select name="rk"><option value="40">Air-cooled, ~40 kW a rack</option><option value="120" selected>Liquid-cooled, ~120 kW a rack</option></select>') +
      '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      $(".dc-c-f:nth-child(2)", host).hidden = f.p.value !== "x";
      const P = (f.p.value === "x" ? +f.px.value : +f.p.value) * 1e9, G = GPUS[f.g.value], train = f.use.value === "train";
      // inference: the weights plus ~20% for the KV cache and activations; training (mixed precision with Adam): ~16 bytes a
      // parameter for weights, gradients and optimizer state, plus ~20% for activations; the bare minimum to hold the model
      const bytes = train ? P * 16 * 1.2 : P * f.prec.value * 1.2, n = Math.max(1, Math.ceil(bytes / (G.mem * 1e9)));
      const servers = Math.ceil(n / 8), gpus = servers * 8, kw = servers * (8 * G.w * 1.35) / 1000, racks = Math.ceil(kw / f.rk.value);
      res.innerHTML = out([[fmt(bytes / 1e9, 0) + " GB", "of GPU memory needed at the least"], [fmt(n), "GPUs to hold it"], [fmt(servers), "8-GPU server" + (servers === 1 ? "" : "s") + " (" + fmt(gpus) + " GPUs)"],
        [fmt(kw, 0) + " kW", "for those servers (GPUs + ~35% for CPUs, memory, network, fans)"], [fmt(racks), racks === 1 ? "rack" : "racks"], [fmt(kw * 8760 / HOME_KWH_YEAR, 0), "U.S. homes use as much in a year"]]) +
        '<p class="dc-small">' + (train ? "The minimum to hold one copy in training. Real frontier training runs use thousands to hundreds of thousands of GPUs to finish in weeks, not years: the AI campuses on this site are built for that." :
          "The minimum to hold the model once. Serving many users takes many copies, and long conversations need more memory for the KV cache.") +
        " GPU memory and power are the makers' published figures, rounded.</p>";
    }
    f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault()); draw();
  }

  // ---------------------------------------------------------------- uptime tiers
  function tiers(host) {
    const T = [["Tier I", "Basic capacity", 99.671, "N", "One path for power and cooling, no spare parts running. Maintenance means shutting down."],
      ["Tier II", "Redundant components", 99.741, "N+1", "Spare components (an extra generator, chiller or UPS) but still one distribution path."],
      ["Tier III", "Concurrently maintainable", 99.982, "N+1, two paths", "Any part can be taken out for maintenance without stopping the IT load. The usual target for colocation."],
      ["Tier IV", "Fault tolerant", 99.995, "2N or 2N+1", "Two fully independent systems: any single failure, planned or not, is absorbed without downtime."]];
    const down = (p) => { const m = (1 - p / 100) * 525960; return m >= 120 ? fmt(m / 60, 1) + " hours" : fmt(m, 0) + " minutes"; };
    host.innerHTML = '<table class="dc-table dc-c-tiers"><thead><tr><th>Tier</th><th>Design</th><th>Availability</th><th>Downtime a year</th><th>Redundancy</th><th>What it means</th></tr></thead><tbody>' +
      T.map(([t, d, p, r, w]) => "<tr><th>" + t + "</th><td>" + d + "</td><td>" + p + "%</td><td>" + down(p) + "</td><td>" + r + "</td><td>" + w + "</td></tr>").join("") + "</tbody></table>" +
      '<dl class="dc-c-red"><div><dt>N</dt><dd>Exactly enough equipment to carry the load. One failure is an outage.</dd></div><div><dt>N+1</dt><dd>One spare unit beyond what the load needs (5 chillers where 4 would do).</dd></div>' +
      '<div><dt>2N</dt><dd>A complete second system: two of everything, each able to carry the whole load.</dd></div><div><dt>2N+1</dt><dd>Two complete systems plus a spare: the highest level, for the most critical sites.</dd></div></dl>' +
      '<p class="dc-small">Tier names are the Uptime Institute’s; the availability percentages are the ones commonly quoted from its original tier paper, and the downtime is what each allows over a year. Uptime certifies designs and operations today rather than a percentage, and real sites usually do better.</p>';
  }

  // ---------------------------------------------------------------- what AI use draws
  const SRC = { g: { wh: 0.24, ml: 0.26, label: "Google, Gemini apps: median text prompt, 0.24 Wh and 0.26 mL of water (Google, Aug 2025)", url: "https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference" },
    o: { wh: 0.34, ml: 0.32, label: "OpenAI, ChatGPT: average query, about 0.34 Wh and about 0.32 mL of water (Sam Altman, June 2025)", url: "https://blog.samaltman.com/the-gentle-singularity" } };
  function prompt(host) {
    host.innerHTML = '<form class="dc-c-form">' + field("n", "Text prompts a day", num("n", 20, 1, 100000, 1)) +
      field("s", "Using the figure from", '<select name="s"><option value="g">Google (Gemini, median prompt)</option><option value="o">OpenAI (ChatGPT, average query)</option></select>') + "</form><div class=\"dc-c-res\"></div>";
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      const s = SRC[f.s.value], n = +f.n.value, whDay = n * s.wh, whYear = whDay * 365;
      res.innerHTML = out([[fmt(whDay, 1) + " Wh", "a day"], [fmt(whYear / 1000, 1) + " kWh", "a year"], [fmt(whDay / 10 * 60, 0) + " min", "of a 10 W LED bulb a day"],
        [fmt(whDay / (1100 / 60), 1) + " min", "of a 1,100 W microwave a day"], [fmt(n * s.ml * 365 / 1000, 2) + " L", "of water a year (data center cooling)"],
        [fmt(whYear / (HOME_KWH_YEAR * 1000) * 100, 2) + "%", "of an average U.S. home's yearly electricity"]]) +
        '<p class="dc-small">Source: <a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.label) + "</a>. Companies measure differently, and long answers, reasoning models, images and video use much more; " +
        "no company has published figures for image or video generation, so we don’t guess them. For scale, a 1 GW AI campus uses as much energy every second (about 278 kWh) as roughly a million such prompts.</p>";
    }
    f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault()); draw();
  }

  // ---------------------------------------------------------------- the speed of light
  const HUBS = [["Ashburn (N. Virginia)", 39.04, -77.49], ["New York", 40.71, -74.0], ["Chicago", 41.88, -87.63], ["Dallas", 32.78, -96.8], ["Atlanta", 33.75, -84.39],
    ["Miami", 25.76, -80.19], ["Los Angeles", 34.05, -118.24], ["Silicon Valley", 37.34, -121.89], ["Seattle", 47.61, -122.33], ["Denver", 39.74, -104.99],
    ["Phoenix", 33.45, -112.07], ["Toronto", 43.65, -79.38], ["Montreal", 45.5, -73.57], ["Mexico City", 19.43, -99.13], ["Bogotá", 4.71, -74.07],
    ["São Paulo", -23.55, -46.63], ["Fortaleza", -3.73, -38.53], ["Santiago", -33.45, -70.67], ["Buenos Aires", -34.6, -58.38], ["London", 51.51, -0.13],
    ["Dublin", 53.35, -6.26], ["Amsterdam", 52.37, 4.9], ["Frankfurt", 50.11, 8.68], ["Paris", 48.86, 2.35], ["Marseille", 43.3, 5.37], ["Madrid", 40.42, -3.7],
    ["Milan", 45.46, 9.19], ["Stockholm", 59.33, 18.07], ["Warsaw", 52.23, 21.01], ["Istanbul", 41.01, 28.98], ["Moscow", 55.76, 37.62], ["Tel Aviv", 32.09, 34.78],
    ["Dubai", 25.2, 55.27], ["Riyadh", 24.71, 46.68], ["Cairo", 30.04, 31.24], ["Lagos", 6.52, 3.38], ["Nairobi", -1.29, 36.82], ["Johannesburg", -26.2, 28.05],
    ["Cape Town", -33.92, 18.42], ["Mumbai", 19.08, 72.88], ["Chennai", 13.08, 80.27], ["Delhi", 28.61, 77.21], ["Singapore", 1.35, 103.82], ["Jakarta", -6.21, 106.85],
    ["Bangkok", 13.76, 100.5], ["Hong Kong", 22.32, 114.17], ["Shanghai", 31.23, 121.47], ["Beijing", 39.9, 116.41], ["Taipei", 25.03, 121.57], ["Seoul", 37.57, 126.98],
    ["Tokyo", 35.68, 139.69], ["Osaka", 34.69, 135.5], ["Manila", 14.6, 120.98], ["Sydney", -33.87, 151.21], ["Melbourne", -37.81, 144.96], ["Perth", -31.95, 115.86],
    ["Auckland", -36.85, 174.76], ["Honolulu", 21.31, -157.86]];
  function latency(host) {
    const opts = (sel) => HUBS.map(([n], i) => '<option value="' + i + '"' + (i === sel ? " selected" : "") + ">" + esc(n) + "</option>").join("");
    host.innerHTML = '<form class="dc-c-form">' + field("a", "From", '<select name="a">' + opts(0) + "</select>") + field("b", "To", '<select name="b">' + opts(19) + "</select>") + '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      const A = HUBS[+f.a.value], B = HUBS[+f.b.value], r = Math.PI / 180;
      const h = Math.sin((B[1] - A[1]) * r / 2) ** 2 + Math.cos(A[1] * r) * Math.cos(B[1] * r) * Math.sin((B[2] - A[2]) * r / 2) ** 2, km = 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
      const vac = 2 * km / 299792.458 * 1000, fib = 2 * km / 204190 * 1000;   // light in fibre: c / ~1.468, about 204,000 km/s
      const lo = fib * 1.3 + 2, hi = fib * (km > 6000 ? 2.3 : 1.6) + 8;   // long routes often detour far more (London-Tokyo runs via other continents)
      res.innerHTML = out([[fmt(km, 0) + " km", "straight-line distance (" + fmt(km / 1.609, 0) + " miles)"], [fmt(vac, 1) + " ms", "round trip at the speed of light in a vacuum"],
        [fmt(fib, 1) + " ms", "the physical limit through glass fibre, on a perfectly straight cable"], [fmt(lo, 0) + "–" + fmt(hi, 0) + " ms", "a typical real round trip (ping)"]]) +
        '<p class="dc-small">Light in optical fibre travels about 204,000 km/s, about a third slower than in a vacuum, because glass slows it (refractive index ~1.47). Real cables follow coasts, roads and sea beds, so paths run roughly 1.3–1.6 times the straight line (often twice or more between continents, where traffic detours through other hubs), and routers and switches add a few milliseconds. No network can beat the fibre limit: it is why AI training stays inside one campus and why services keep copies near their users.</p>';
    }
    f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault()); draw();
  }

  function boot() {
    document.querySelectorAll(".dc-calc-latency").forEach(latency);
    document.querySelectorAll(".dc-calc-colo").forEach(colo); document.querySelectorAll(".dc-calc-gpu").forEach(gpu);
    document.querySelectorAll(".dc-calc-tiers").forEach(tiers); document.querySelectorAll(".dc-calc-prompt").forEach(prompt);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
