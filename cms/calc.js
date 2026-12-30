/* ===================== ODC MATRIX: CALCULATORS (styles: cms/calc.css) =====================
   Four small tools, each in its own .dc-calc[data-calc] box... but the CMS strips data- attributes, so each has a class:
     .dc-calc-colo    colocation power and cost: racks x kW x utilisation x PUE x price (state prices from EIA, dc/grid.json)
     .dc-calc-gpu     GPU cluster sizer: model size, precision, inference or training, GPU type -> GPUs, servers, racks, power
     .dc-calc-tiers   uptime tiers and redundancy (N, N+1, 2N, 2N+1)
     .dc-calc-prompt  what AI use draws, from figures the companies published (and nothing they didn't)
     .dc-calc-latency the speed of light between internet hubs
     .dc-calc-facility a whole facility: energy, bill, water (WUE) and CO2 (grid intensity)
     .dc-calc-racks   racks, density and floor space        .dc-calc-cooling  heat, tons of cooling, chillers, airflow, water flow
     .dc-calc-build   construction cost per MW (Cushman & Wakefield, JLL) and with chips (Epoch AI capex)
     .dc-calc-training training an AI model (6 x N x D)    .dc-calc-generators backup generators and diesel
   Every calculator has Copy, Share (inputs in the address) and Download buttons.
   Every number shows its assumption next to it; nothing here pretends to precision it doesn't have. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: 0 });
  const money = (v) => "$" + (v >= 1e9 ? fmt(v / 1e9, 2) + " billion" : v >= 1e6 ? fmt(v / 1e6, 2) + " million" : fmt(v, 0));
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
      kit(host, "colo", f, res, draw);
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
    wire(host, "gpu", f, res, draw);
  }

  // ---------------------------------------------------------------- uptime tiers
  function tiers(host) {
    const T = [["Tier I", "Basic capacity", 99.671, "N", "One path for power and cooling, no spare parts running. Maintenance means shutting down."],
      ["Tier II", "Redundant components", 99.741, "N+1", "Spare components (an extra generator, chiller or UPS) but still one distribution path."],
      ["Tier III", "Concurrently maintainable", 99.982, "N+1, two paths", "Any part can be taken out for maintenance without stopping the IT load. The usual target for colocation."],
      ["Tier IV", "Fault tolerant", 99.995, "2N or 2N+1", "Two fully independent systems: any single failure, planned or not, is absorbed without downtime."]];
    const down = (p) => { const m = (1 - p / 100) * 525960; return m >= 120 ? fmt(m / 60, 1) + " hours" : fmt(m, 0) + " minutes"; };
    host.innerHTML = '<table class="dc-table dc-c-tiers"><thead><tr><th scope="col">Tier</th><th scope="col">Design</th><th scope="col">Availability</th><th scope="col">Downtime a year</th><th scope="col">Redundancy</th><th scope="col">What it means</th></tr></thead><tbody>' +
      T.map(([t, d, p, r, w]) => "<tr><th scope=row>" + t + "</th><td>" + d + "</td><td>" + p + "%</td><td>" + down(p) + "</td><td>" + r + "</td><td>" + w + "</td></tr>").join("") + "</tbody></table>" +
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
    wire(host, "prompt", f, res, draw);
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
        [fmt(fib, 1) + " ms", "the physical limit through glass fiber, on a perfectly straight cable"], [fmt(lo, 0) + "–" + fmt(hi, 0) + " ms", "a typical real round trip (ping)"]]) +
        '<p class="dc-small">Light in optical fiber travels about 204,000 km/s, about a third slower than in a vacuum, because glass slows it (refractive index ~1.47). Real cables follow coasts, roads and sea beds, so paths run roughly 1.3–1.6 times the straight line (often twice or more between continents, where traffic detours through other hubs), and routers and switches add a few milliseconds. No network can beat the fiber limit: it is why AI training stays inside one campus and why services keep copies near their users.</p>';
    }
    wire(host, "latency", f, res, draw);
  }

  // ---------------------------------------------------------------- copy, share and download, for every calculator
  // the inputs travel in the address (#calc-<id>:name=value&...), so a shared link opens with the same figures
  function kit(host, id, f, res, draw) {
    host.id = host.id || "calc-" + id;
    const m = decodeURIComponent(location.hash || "").match(new RegExp("^#calc-" + id + ":(.*)$"));
    if (m) { new URLSearchParams(m[1]).forEach((v, k) => { if (f[k] && f[k].type !== "button") f[k].value = v; }); setTimeout(() => host.scrollIntoView({ block: "start" }), 300); }
    const bar = document.createElement("div"); bar.className = "dc-c-kit";
    bar.innerHTML = '<button type="button" data-a="copy">Copy results</button><button type="button" data-a="share">Share these figures</button><button type="button" data-a="dl">Download</button><span class="dc-c-msg" role="status"></span>';
    host.appendChild(bar);
    const link = () => { const q = new URLSearchParams(); [...f.elements].forEach((el) => { if (el.name) q.set(el.name, el.value); }); return location.href.split("#")[0] + "#calc-" + id + ":" + q.toString(); };
    const title = () => { let h = host.previousElementSibling; while (h && !/^H[1-3]$/.test(h.tagName)) h = h.previousElementSibling; return h ? h.textContent.trim() : "ODC Matrix calculator"; };
    const text = () => {
      const ins = [...f.querySelectorAll(".dc-c-f")].filter((l) => !l.hidden).map((l) => { const el = l.querySelector("input,select"); const v = el.tagName === "SELECT" ? el.options[el.selectedIndex].text : el.value; return "  " + l.querySelector("span").textContent + ": " + v; });
      const outs = [...res.querySelectorAll(".dc-c-out > div")].map((d) => "  " + d.querySelector("b").textContent + " " + d.textContent.slice(d.querySelector("b").textContent.length).trim());
      const note = [...res.querySelectorAll(".dc-small")].map((p) => p.textContent.trim()).join(" ");
      return title() + "\n\nInputs\n" + ins.join("\n") + "\n\nResults\n" + outs.join("\n") + (note ? "\n\n" + note : "") + "\n\n" + link() + "\nODC Matrix · estimates for illustration only";
    };
    const say = (t) => { const s = bar.querySelector(".dc-c-msg"); s.textContent = t; clearTimeout(s._t); s._t = setTimeout(() => (s.textContent = ""), 2500); };
    const copy = (t, ok) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => say(ok), () => { window.prompt("Copy this:", t); });
    bar.addEventListener("click", (e) => {
      const a = (e.target.closest("button") || {}).dataset; if (!a || !a.a) return;
      if (a.a === "copy") copy(text(), "Copied");
      if (a.a === "share") { const u = link(); if (navigator.share) navigator.share({ title: title(), url: u }).catch(() => {}); else copy(u, "Link copied"); }
      if (a.a === "dl") { const b = new Blob([text()], { type: "text/plain" }), u = URL.createObjectURL(b), x = document.createElement("a");
        x.href = u; x.download = "only-data-centers-" + id + ".txt"; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
    });
    draw();
  }
  const wire = (host, id, f, res, draw) => { f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault()); kit(host, id, f, res, draw); };
  const sel = (name, opts, v) => '<select name="' + name + '">' + opts.map(([k, t]) => '<option value="' + k + '"' + (String(k) === String(v) ? " selected" : "") + ">" + t + "</option>").join("") + "</select>";

  // ---------------------------------------------------------------- a whole facility: energy, bill, water, carbon
  const GRID_CO2 = [["0.37", "U.S. average (about 0.37 kg CO₂ a kWh, EIA 2023)"], ["0.82", "Mostly coal (about 0.82 kg)"], ["0.40", "Mostly natural gas (about 0.40 kg)"],
    ["0.25", "EU average (about 0.25 kg)"], ["0.03", "Mostly hydro, nuclear or wind (about 0.03 kg)"], ["x", "My own figure…"]];
  function facility(host) {
    host.innerHTML = '<form class="dc-c-form">' +
      field("mw", "IT capacity (MW)", num("mw", 100, 0.1, 10000, 0.1), "the power the servers can draw; AI campuses run from about 100 MW to over 1 GW") +
      field("util", "Average use of that capacity (%)", num("util", 80, 5, 100, 1)) +
      field("pue", "PUE", num("pue", 1.3, 1.02, 3, 0.01), "1.1 hyperscale best, 1.5 typical, 2.0 older buildings") +
      field("price", "¢ per kWh", num("price", 8, 1, 60, 0.1), "U.S. industrial average about 8¢ (EIA)") +
      field("wue", "Water (liters per IT kWh, WUE)", num("wue", 1.8, 0, 5, 0.05), "0 for dry or closed-loop cooling; about 1.8 an often-quoted industry average") +
      field("co2", "Grid", sel("co2", GRID_CO2, "0.37")) + field("co2x", "kg CO₂ per kWh", num("co2x", 0.37, 0, 1.5, 0.01)) + '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      f.co2x.closest(".dc-c-f").hidden = f.co2.value !== "x";
      const it = f.mw.value * f.util.value / 100, tot = it * f.pue.value, mwh = tot * 8760, cost = mwh * 1000 * f.price.value / 100;
      const water = it * 8760 * 1000 * f.wue.value, co2 = mwh * 1000 * (f.co2.value === "x" ? +f.co2x.value : +f.co2.value) / 1000;
      res.innerHTML = out([[fmt(tot, 1) + " MW", "average draw from the grid (IT × PUE)"], [energy(mwh * 1000), "a year"], [money(cost), "power bill a year"], [money(cost / 12), "a month"],
        [fmt(mwh * 1000 / HOME_KWH_YEAR, 0), "U.S. homes use as much a year"], [fmt(water / 1e6, 1) + " million L", "of water a year (" + fmt(water / 3.785 / 1e6, 1) + " million gallons)"],
        [fmt(co2, 0) + " t", "of CO₂ a year from the electricity"], [fmt(100 * (1 - 1 / f.pue.value), 0) + "%", "of the power goes to cooling and losses"]]) +
        '<p class="dc-small">Constant load and price for 8,760 hours; no demand charges, taxes or fees. Water is on-site cooling only (WUE is measured per IT kWh, as The Green Grid defines it); power stations use water too. ' +
        "CO₂ is from the grid's average mix; a company's renewable contracts can change what it reports. Average U.S. home: about " + fmt(HOME_KWH_YEAR) + " kWh a year (EIA).</p>";
    }
    wire(host, "facility", f, res, draw);
  }

  // ---------------------------------------------------------------- racks, density and floor space
  function racks(host) {
    host.innerHTML = '<form class="dc-c-form">' + field("mw", "IT capacity (MW)", num("mw", 20, 0.05, 5000, 0.05)) +
      field("kw", "kW per rack", sel("kw", [[8, "8 kW: classic enterprise"], [15, "15 kW: modern cloud"], [40, "40 kW: AI, air-cooled"], [130, "130 kW: AI, liquid-cooled (e.g. NVIDIA GB200 NVL72)"], ["x", "My own figure…"]], 15)) +
      field("kwx", "kW per rack", num("kwx", 25, 1, 600, 1)) + field("sf", "Floor space per rack (sq ft)", num("sf", 30, 10, 80, 1), "with its share of the aisles; 25–35 is a common rule of thumb") +
      '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      f.kwx.closest(".dc-c-f").hidden = f.kw.value !== "x";
      const kw = f.kw.value === "x" ? +f.kwx.value : +f.kw.value, n = Math.ceil(f.mw.value * 1000 / kw), sqft = n * f.sf.value;
      const cool = kw <= 20 ? "air cooling with hot or cold aisle containment" : kw <= 50 ? "air at its limit: rear-door heat exchangers or in-row cooling" : "liquid cooling (direct-to-chip or immersion)";
      res.innerHTML = out([[fmt(n), "racks"], [fmt(sqft), "sq ft of white space (" + fmt(sqft / 10.764) + " m²)"], [fmt(sqft / 57600, 1), "American football fields, end zones included"],
        [fmt(f.mw.value * 1000 / Math.max(1, sqft) * 1000 / 1000, 2) + " kW", "per sq ft of white space"]]) +
        '<p class="dc-small">At ' + fmt(kw) + " kW a rack the usual answer is " + cool + ". Whole buildings are much larger than their white space: power rooms, cooling plant, offices and loading docks often double or triple it.</p>";
    }
    wire(host, "racks", f, res, draw);
  }

  // ---------------------------------------------------------------- heat and cooling
  function cooling(host) {
    host.innerHTML = '<form class="dc-c-form">' + field("kw", "IT load (kW)", num("kw", 1000, 1, 2000000, 1), "1,000 kW = 1 MW") +
      field("dtf", "Air temperature rise across the servers (°F)", num("dtf", 20, 5, 50, 1), "for air cooling; about 20–25 °F is common") +
      field("dtc", "Liquid temperature rise (°C)", num("dtc", 10, 3, 30, 0.5), "for liquid cooling; about 8–12 °C is common") +
      field("red", "Chiller redundancy", sel("red", [["0", "N"], ["1", "N+1"], ["2", "N+2"], ["n", "2N"]], "1")) +
      field("ch", "Chiller size (tons)", num("ch", 1000, 100, 4000, 50)) + '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      const kw = +f.kw.value, tons = kw / 3.517, need = Math.ceil(tons / f.ch.value), units = f.red.value === "n" ? need * 2 : need + +f.red.value;
      const cfm = kw * 1000 * 3.412 / (1.08 * f.dtf.value), lpm = kw / (4.18 * f.dtc.value) * 60;
      res.innerHTML = out([[fmt(kw * 3412) + " BTU/h", "of heat: every watt the servers draw ends up as heat"], [fmt(tons, 0) + " tons", "of cooling (1 ton = 3.517 kW)"],
        [fmt(units), "chillers of " + fmt(f.ch.value) + " tons (" + (f.red.value === "n" ? "2N" : "N+" + f.red.value).replace("N+0", "N") + ")"],
        [fmt(cfm, 0) + " CFM", "of air to carry it away with air cooling"], [fmt(lpm, 0) + " L/min", "of water to carry it with liquid cooling (" + fmt(lpm / 3.785, 0) + " gal/min)"]]) +
        '<p class="dc-small">Physics, not a design: airflow from the sensible-heat formula (BTU/h = 1.08 × CFM × ΔT°F); water from its heat capacity (4.18 kJ per kg per °C). Water carries about 3,500 times as much heat as the same volume of air, which is why dense AI racks go liquid.</p>';
    }
    wire(host, "cooling", f, res, draw);
  }

  // ---------------------------------------------------------------- what it costs to build
  function build(host) {
    host.innerHTML = '<form class="dc-c-form">' + field("mw", "IT capacity (MW)", num("mw", 100, 1, 10000, 1)) +
      field("rate", "Building cost ($ million per MW)", sel("rate", [["8.9", "$8.9M: low end, U.S. and Canada"], ["11.3", "$11.3M: global average"], ["23.3", "$23.3M: high end, U.S. and Canada"], ["x", "My own figure…"]], "11.3"),
        "Cushman & Wakefield 2026 cost guide (all-in greenfield, no chips); JLL 2026 global average") +
      field("ratex", "$ million per MW", num("ratex", 12, 1, 60, 0.1)) + '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    let ai = null;
    fetch(root() + "dc/ai.json").then((r) => r.json()).then((A) => {
      const v = A.filter((e) => e.capex_busd_planned && e.power_mw_planned).map((e) => e.capex_busd_planned * 1000 / e.power_mw_planned).sort((a, b) => a - b);
      if (v.length) ai = { n: v.length, med: v[Math.floor(v.length / 2)], lo: v[0], hi: v[v.length - 1] }; draw();
    }).catch(() => {});
    function draw() {
      f.ratex.closest(".dc-c-f").hidden = f.rate.value !== "x";
      const mwv = +f.mw.value, rate = f.rate.value === "x" ? +f.ratex.value : +f.rate.value;
      const rows = [[money(mwv * rate * 1e6), "for the building, power and cooling"], [money(rate * 1e6 / 1000), "per kW"]];
      if (ai) rows.push([money(mwv * ai.med * 1e6), "with the AI chips, at the AI campuses' median"], ["$" + fmt(ai.med, 1) + "M", "per MW at the median AI campus, chips included"]);
      res.innerHTML = out(rows) + '<p class="dc-small">Building costs: <a href="https://www.cushmanwakefield.com/en/united-states/insights/data-center-development-cost-guide" target="_blank" rel="noopener">Cushman &amp; Wakefield, 2026 Data Center Development Cost Guide</a> ($8.9M–$23.3M per MW, U.S. and Canada, chips excluded) and JLL\'s 2026 Global Data Center Outlook. ' +
        (ai ? "With chips: Epoch AI's capital cost estimates for " + ai.n + " AI campuses, from $" + fmt(ai.lo, 1) + "M to $" + fmt(ai.hi, 1) + "M per MW of planned power. " : "") + "Land, grid connections and local costs vary widely; treat these as orders of magnitude.</p>";
    }
    wire(host, "build", f, res, draw);
  }

  // ---------------------------------------------------------------- training an AI model
  const TGPU = { H100: { tf: 989, w: 700, hr: 2.5, name: "NVIDIA H100" }, H200: { tf: 989, w: 700, hr: 3.5, name: "NVIDIA H200" }, B200: { tf: 2250, w: 1000, hr: 5.5, name: "NVIDIA B200" }, MI300X: { tf: 1307, w: 750, hr: 2.5, name: "AMD MI300X" } };
  function training(host) {
    host.innerHTML = '<form class="dc-c-form">' + field("p", "Model size (billion parameters)", num("p", 70, 0.1, 20000, 0.1)) +
      field("t", "Training data (trillion tokens)", num("t", 15, 0.01, 1000, 0.01), "Meta's Llama 3 models were trained on about 15 trillion") +
      field("g", "GPU", sel("g", Object.entries(TGPU).map(([k, v]) => [k, v.name + " (" + fmt(v.tf) + " TFLOPS BF16)"]), "H100")) +
      field("n", "GPUs in the cluster", num("n", 16000, 8, 2000000, 8)) + field("mfu", "Share of peak speed reached (%)", num("mfu", 40, 5, 80, 1), "model FLOPs utilisation; 35–45% is typical for big runs") +
      field("hr", "$ per GPU-hour", num("hr", 2.5, 0.1, 20, 0.05), "rental; owners pay less but buy the chips") + field("pue", "PUE", num("pue", 1.2, 1.02, 2, 0.01)) +
      field("price", "¢ per kWh", num("price", 8, 1, 60, 0.1)) + '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    f.g.addEventListener("change", () => (f.hr.value = TGPU[f.g.value].hr));
    function draw() {
      const G = TGPU[f.g.value], flops = 6 * f.p.value * 1e9 * f.t.value * 1e12, gh = flops / (G.tf * 1e12 * f.mfu.value / 100) / 3600;
      const days = gh / f.n.value / 24, kwh = gh * G.w * 1.35 / 1000 * f.pue.value;
      res.innerHTML = out([[flops.toExponential(1).replace("e+", " × 10^"), "floating-point operations (6 × parameters × tokens)"], [fmt(gh / 1e6, 2) + " million", "GPU-hours"],
        [days >= 1 ? fmt(days, days < 10 ? 1 : 0) + " days" : fmt(days * 24, 1) + " hours", "on " + fmt(f.n.value) + " GPUs"], [money(gh * f.hr.value), "to rent the GPUs"],
        [energy(kwh), "of electricity"], [money(kwh * f.price.value / 100), "power bill"], [fmt(kwh / HOME_KWH_YEAR, 0), "U.S. homes use as much a year"]]) +
        '<p class="dc-small">The standard estimate for training a dense transformer (6 × N × D); mixture-of-experts models count only their active parameters. Peak speeds are the makers\' dense BF16 figures; ' +
        "power adds about 35% for CPUs, memory, network and fans, then PUE. A single final run only: experiments, failed runs and later fine-tuning usually cost several times more. Rental prices are rough 2026 market rates.</p>";
    }
    wire(host, "training", f, res, draw);
  }

  // ---------------------------------------------------------------- backup generators
  function generators(host) {
    host.innerHTML = '<form class="dc-c-form">' + field("mw", "IT capacity (MW)", num("mw", 50, 0.1, 5000, 0.1)) + field("pue", "PUE at full load", num("pue", 1.3, 1.02, 3, 0.01), "the generators carry the cooling too") +
      field("sz", "Generator size (MW)", sel("sz", [["2", "2.0 MW"], ["2.5", "2.5 MW"], ["3", "3.0 MW"], ["3.25", "3.25 MW"]], "3")) +
      field("red", "Redundancy", sel("red", [["0", "N"], ["1", "N+1"], ["2", "N+2"], ["n", "2N"]], "1")) + field("h", "Hours of fuel on site", num("h", 48, 1, 336, 1), "24–48 hours is common") + '</form><div class="dc-c-res"></div>';
    const f = $("form", host), res = $(".dc-c-res", host);
    function draw() {
      const load = f.mw.value * f.pue.value, need = Math.ceil(load / f.sz.value), units = f.red.value === "n" ? need * 2 : need + +f.red.value;
      const lph = load * 1000 * 0.27, fuel = lph * f.h.value;
      res.innerHTML = out([[fmt(load, 1) + " MW", "to carry at full load"], [fmt(units), "generators of " + f.sz.options[f.sz.selectedIndex].text], [fmt(units * f.sz.value, 1) + " MW", "installed in all"],
        [fmt(lph / 3.785, 0) + " gal/h", "of diesel at full load (" + fmt(lph, 0) + " L)"], [fmt(fuel / 3.785, 0) + " gal", "stored for " + f.h.value + " hours (" + fmt(fuel / 1000, 0) + " m³)"],
        [fmt(fuel / 3.785 / 9000, 0), "tanker trucks to refill (about 9,000 gal each)"]]) +
        '<p class="dc-small">Diesel at about 0.27 L per kWh at full load, typical of large generator spec sheets. Real sites rarely run at full load, and many now test on renewable diesel or plan gas turbines and batteries; air permits often limit how many hours a year generators may run.</p>';
    }
    wire(host, "generators", f, res, draw);
  }

  function boot() {
    document.querySelectorAll(".dc-calc-latency").forEach(latency);
    document.querySelectorAll(".dc-calc-colo").forEach(colo); document.querySelectorAll(".dc-calc-gpu").forEach(gpu);
    document.querySelectorAll(".dc-calc-tiers").forEach(tiers); document.querySelectorAll(".dc-calc-prompt").forEach(prompt);
    [["facility", facility], ["racks", racks], ["cooling", cooling], ["build", build], ["training", training], ["generators", generators]]
      .forEach(([k, fn]) => document.querySelectorAll(".dc-calc-" + k).forEach(fn));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
