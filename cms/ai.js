/* ===================== ODC MATRIX: THE AI HUB (styles: cms/ai.css) =====================
   Blocks, found by class:
     .ai-models    every notable AI model (Epoch AI): the training-compute chart, filters, a model's card, the table
     .ai-chips     AI chips: performance over time and the full spec table
     .ai-compute   who owns the world's AI chips, chips sold by each designer, imports by country
     .dc-fig.<kind>  diagrams for the explainers (the CMS strips <svg> from HTML blocks, so they are drawn here):
                   fig-power, fig-cooling, fig-train, fig-rack, fig-energy, fig-scale, fig-siting
   Data: dc/ai/models.json, dc/ai/chips.json, dc/ai/compute.json (tools/build_ai.py), Epoch AI, CC BY 4.0. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const cache = {};
  const getJSON = (p) => cache[p] || (cache[p] = fetch(root() + "dc/" + p).then((r) => { if (!r.ok) throw new Error(p + " " + r.status); return r.json(); }));
  const table = (j) => { const c = {}; j.cols.forEach((k, i) => (c[k] = i)); return j.rows.map((r) => { const o = {}; for (const k in c) o[k] = r[c[k]]; return o; }); };
  const fail = (host) => (e) => { console.error(e); host.innerHTML = '<p class="dc-small">The data could not be loaded right now. Please try again in a minute.</p>'; };
  const sup = (v) => { if (!v) return "—"; const e = Math.floor(Math.log10(v)); const m = v / 10 ** e; return (m >= 9.95 ? "1" : m.toFixed(1).replace(/\.0$/, "")) + "×10<sup>" + (m >= 9.95 ? e + 1 : e) + "</sup>"; };
  const big = (v) => !v ? "—" : v >= 1e12 ? fmt(v / 1e12, 1) + " trillion" : v >= 1e9 ? fmt(v / 1e9, 1) + " billion" : v >= 1e6 ? fmt(v / 1e6, 1) + " million" : fmt(v);
  const money = (v) => !v ? "—" : "$" + (v >= 1e9 ? fmt(v / 1e9, 1) + " billion" : v >= 1e6 ? fmt(v / 1e6, 1) + " million" : fmt(v));
  const yearOf = (d) => +d.slice(0, 4) + ((+d.slice(5, 7) || 6) - 0.5) / 12 + ((+d.slice(8, 10) || 15) - 15) / 365;
  const CREDIT = '<p class="dc-small">Data: <a href="https://epoch.ai/data" target="_blank" rel="noopener">Epoch AI</a>, CC BY 4.0. Estimates carry uncertainty; Epoch documents each one.</p>';

  // a shared tooltip
  let tip;
  function showTip(html, ev) {
    if (!tip) { tip = document.createElement("div"); tip.className = "ai-tip"; document.body.appendChild(tip); }
    tip.innerHTML = html; tip.style.display = "block";
    const x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8), y = ev.clientY + 14 + tip.offsetHeight > window.innerHeight ? ev.clientY - tip.offsetHeight - 10 : ev.clientY + 14;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  const hideTip = () => { if (tip) tip.style.display = "none"; };

  // ------------------------------------------------------------------ the models
  const DOM = { Language: "#0068E8", Multimodal: "#F59E0B", Vision: "#38A3FF", "Image generation": "#EC4899", Biology: "#10B981", Speech: "#64748B", Video: "#EF4444" };
  const domColor = (d) => DOM[d] || "#94A3B8";
  const OPEN = (a) => /^Open weights/.test(a || "");
  function models(host) {
    host.innerHTML = '<div class="dc-loading">Loading the AI models…</div>';
    getJSON("ai/models.json").then((j) => {
      const all = table(j), meta = j.meta;
      const orgs = Object.entries(all.reduce((a, m) => (m.org && (a[m.org] = (a[m.org] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 60).map((x) => x[0]).sort();
      host.innerHTML =
        '<div class="dc-stats"><div><b>' + fmt(meta.count) + "</b><span>notable AI models since 1950</span></div><div><b>" + fmt(meta.with_compute) + "</b><span>with a known training compute</span></div>" +
        "<div><b>" + meta.growth_per_year + "×</b><span>a year: how fast frontier training compute has grown since 2018</span></div><div><b>" + sup(meta.largest.compute) + "</b><span>FLOP: the largest known training run (" + esc(meta.largest.name) + ")</span></div></div>" +
        '<form class="dc-filters ai-mf"><label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="Model or organization"></label>' +
        '<label><span>Organization</span><select name="org"><option value="">All</option>' + orgs.map((o) => "<option>" + esc(o) + "</option>").join("") + "</select></label>" +
        '<label><span>Kind</span><select name="dom"><option value="">All kinds</option>' + Object.keys(DOM).map((d) => "<option>" + d + "</option>").join("") + "</select></label>" +
        '<label><span>From</span><select name="from"><option value="2010">2010</option><option value="1950">1950</option><option value="2018">2018</option><option value="2022">2022</option></select></label>' +
        '<label class="dc-f-ai"><input type="checkbox" name="fr"> <span>Frontier only</span></label><label class="dc-f-ai"><input type="checkbox" name="open"> <span>Open weights only</span></label></form>' +
        '<div class="ai-chart"></div><div class="ai-legend">' + Object.keys(DOM).map((d) => '<span><i style="background:' + DOM[d] + '"></i>' + d + "</span>").join("") +
        '<span><i style="background:#94A3B8"></i>Other</span><span><i class="ring"></i>Frontier model</span><span><i class="line"></i>Frontier trend</span></div>' +
        '<div class="ai-card" hidden></div><h2>Every model</h2><div class="ai-mtable"></div>' + CREDIT;
      const f = $(".ai-mf", host), chart = $(".ai-chart", host), card = $(".ai-card", host), tbl = $(".ai-mtable", host);
      let sort = { k: "date", dir: -1 }, shown = 60, list = [];
      const read = () => ({ q: f.q.value.trim().toLowerCase(), org: f.org.value, dom: f.dom.value, from: +f.from.value, fr: f.fr.checked, open: f.open.checked });
      function draw() {
        const F = read();
        list = all.filter((m) => (!F.q || (m.name + " " + m.org).toLowerCase().includes(F.q)) && (!F.org || m.org === F.org) && (!F.dom || m.domain === F.dom) &&
          (!F.fr || m.frontier) && (!F.open || OPEN(m.access)) && +m.date.slice(0, 4) >= F.from);
        plot(list.filter((m) => m.compute), F);
        drawTable();
      }
      function plot(pts, F) {
        const W = 980, H = 460, L = 62, R = 16, T = 16, B = 40;
        const x0 = F.from === 1950 ? 1950 : F.from, x1 = new Date().getFullYear() + 1;
        const ys = pts.map((m) => Math.log10(m.compute));
        const y0 = Math.floor(Math.min(F.from >= 2010 ? 14 : 5, ...ys)), y1 = Math.ceil(Math.max(26, ...ys));
        const X = (t) => L + (t - x0) / (x1 - x0) * (W - L - R), Y = (v) => T + (y1 - v) / (y1 - y0) * (H - T - B);
        let g = "";
        for (let y = y0; y <= y1; y += (y1 - y0 > 14 ? 2 : 1)) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" class="grid"/><text x="' + (L - 8) + '" y="' + (Y(y) + 4) + '" class="ylb">10<tspan dy="-6" font-size="9">' + y + "</tspan></text>";
        const step = x1 - x0 > 40 ? 10 : x1 - x0 > 12 ? 2 : 1;
        for (let t = Math.ceil(x0 / step) * step; t <= x1; t += step) g += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + T + '" y2="' + (H - B) + '" class="grid"/><text x="' + X(t) + '" y="' + (H - B + 18) + '" class="xlb">' + t + "</text>";
        // frontier trend since 2018, through the frontier points' mean
        const fr = all.filter((m) => m.frontier && m.compute && m.date >= "2018");
        let trend = "";
        if (fr.length > 5 && x1 > 2018) {
          const mx = fr.reduce((a, m) => a + yearOf(m.date), 0) / fr.length, my = fr.reduce((a, m) => a + Math.log10(m.compute), 0) / fr.length, k = Math.log10(meta.growth_per_year);
          const ta = Math.max(2018, x0), tb = x1 - 0.5;
          trend = '<line x1="' + X(ta) + '" y1="' + Y(my + k * (ta - mx)) + '" x2="' + X(tb) + '" y2="' + Y(my + k * (tb - mx)) + '" class="trend"/>';
        }
        const dots = pts.slice().sort((a, b) => a.frontier - b.frontier).map((m) => { const i = all.indexOf(m);
          return '<circle cx="' + X(yearOf(m.date)).toFixed(1) + '" cy="' + Y(Math.log10(m.compute)).toFixed(1) + '" r="' + (m.frontier ? 5.5 : 3.6) + '" fill="' + domColor(m.domain) + '"' +
            (m.frontier ? ' stroke="#fff" stroke-width="1.6"' : ' fill-opacity=".75"') + ' data-i="' + i + '"/>'; }).join("");
        chart.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Training compute of AI models over time">' + g + trend + dots +
          '<text x="14" y="' + (H / 2) + '" class="ylb" transform="rotate(-90 14 ' + (H / 2) + ')" text-anchor="middle">Training compute (FLOP, log scale)</text></svg>' +
          '<p class="dc-small">' + fmt(pts.length) + " models shown. Each step up the scale is ten times more computation. Hover a dot; click it for the model's card.</p>";
      }
      function open(m) {
        card.hidden = false;
        const fact = (k, v) => v && v !== "—" ? "<tr><th scope=row>" + k + "</th><td>" + v + "</td></tr>" : "";
        card.innerHTML = '<button type="button" class="ai-x" aria-label="Close">×</button><p class="dc-kicker">' + esc(m.domain || "AI model") + (m.frontier ? ' · <i class="dc-tag ai">Frontier</i>' : "") + "</p><h3>" + esc(m.name) + "</h3>" +
          '<table class="dc-facts">' + fact("Made by", esc(m.org) + (m.country ? " (" + esc(m.country) + ")" : "")) + fact("Published", esc(m.date)) + fact("Task", esc(m.task)) +
          fact("Training compute", m.compute ? sup(m.compute) + " FLOP" : "") + fact("Parameters", m.params ? big(m.params) : "") + fact("Training data", m.data ? big(m.data) + " data points (usually words or tokens)" : "") +
          fact("Trained on", m.hardware ? esc(m.hardware) + (m.chips ? " × " + fmt(m.chips) : "") : "") + fact("Training time", m.hours ? fmt(m.hours) + " hours (about " + fmt(m.hours / 24, m.hours < 240 ? 1 : 0) + " days)" : "") +
          fact("Power while training", m.power_w ? fmt(m.power_w / 1e6, 1) + " MW" : "") + fact("Training cost", m.cost ? money(m.cost) + " (2023 dollars, Epoch AI estimate)" : "") +
          fact("Access", esc(m.access)) + fact("Why it's notable", esc(m.notable)) + "</table>" +
          (m.link ? '<p><a href="' + esc(m.link) + '" target="_blank" rel="nofollow noopener">The paper or announcement →</a></p>' : "");
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      function drawTable() {
        const k = sort.k, val = (m) => m[k] == null || m[k] === "" ? (typeof m[k] === "string" ? "" : -1) : typeof m[k] === "string" ? m[k].toLowerCase() : m[k];
        const L2 = list.slice().sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
        const C = [["name", "Model"], ["org", "Organization"], ["date", "Date"], ["domain", "Kind"], ["compute", "Compute (FLOP)"], ["params", "Parameters"], ["cost", "Training cost"], ["access", "Access"]];
        tbl.innerHTML = '<p class="dc-small">' + fmt(L2.length) + ' models</p><div class="dc-tablewrap"><table class="dc-table"><thead><tr>' + C.map(([c, t]) => '<th scope="col" data-k="' + c + '" class="' + (k === c ? "on" : "") + '">' + t + (k === c ? (sort.dir < 0 ? " ▾" : " ▴") : "") + "</th>").join("") + "</tr></thead><tbody>" +
          L2.slice(0, shown).map((m) => '<tr><td><a href="#" data-i="' + all.indexOf(m) + '">' + esc(m.name) + "</a>" + (m.frontier ? ' <i class="dc-tag ai">F</i>' : "") + "</td><td>" + esc(m.org) + "</td><td>" + esc(m.date) + "</td><td>" + esc(m.domain) +
            "</td><td>" + sup(m.compute) + "</td><td>" + (m.params ? big(m.params) : "—") + "</td><td>" + money(m.cost) + "</td><td>" + esc(m.access || "—") + "</td></tr>").join("") +
          "</tbody></table></div>" + (L2.length > shown ? '<button type="button" class="dc-more">Show more (' + fmt(L2.length - shown) + " left)</button>" : "");
      }
      chart.addEventListener("mousemove", (e) => { const c = e.target.closest("circle"); if (!c) return hideTip(); const m = all[+c.getAttribute("data-i")];
        showTip("<b>" + esc(m.name) + "</b><br>" + esc(m.org) + " · " + esc(m.date) + "<br>" + sup(m.compute) + " FLOP" + (m.cost ? "<br>Training cost about " + money(m.cost) : ""), e); });
      chart.addEventListener("mouseleave", hideTip);
      chart.addEventListener("click", (e) => { const c = e.target.closest("circle"); if (c) open(all[+c.getAttribute("data-i")]); });
      card.addEventListener("click", (e) => { if (e.target.closest(".ai-x")) card.hidden = true; });
      tbl.addEventListener("click", (e) => {
        const th = e.target.closest("th[data-k]"); if (th) { const k = th.getAttribute("data-k"); sort = { k, dir: sort.k === k ? -sort.dir : (k === "name" || k === "org" || k === "domain" || k === "access" ? 1 : -1) }; drawTable(); }
        const a = e.target.closest("a[data-i]"); if (a) { e.preventDefault(); open(all[+a.getAttribute("data-i")]); }
        if (e.target.closest(".dc-more")) { shown += 120; drawTable(); }
      });
      let t; f.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { shown = 60; draw(); }, 150); });
      f.addEventListener("submit", (e) => e.preventDefault());
      draw();
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ the chips
  const MAKER = { NVIDIA: "#76B900", Nvidia: "#76B900", Google: "#4285F4", AMD: "#ED1C24", Intel: "#0071C5", Huawei: "#C7000B", Amazon: "#FF9900", Cerebras: "#F59E0B", Graphcore: "#EC4899" };
  const mColor = (m) => MAKER[m] || "#94A3B8";
  function chipsPage(host) {
    host.innerHTML = '<div class="dc-loading">Loading the chips…</div>';
    getJSON("ai/chips.json").then((j) => {
      const systems = {
        "NVIDIA H100 SXM5 80GB": "h100", "NVIDIA H200 SXM": "h200",
        "NVIDIA GB200": "gb200", "NVIDIA GB300 (Blackwell Ultra)": "gb300",
        "NVIDIA B300 (Blackwell Ultra)": "dlc2", "NVIDIA VR200 (Vera Rubin)": "vr200-nvl72",
        "AMD Instinct MI300X": "mi300", "AMD Instinct MI325X": "mi325",
        "AMD Instinct MI355X": "mi355x-128-dlc", "AMD Instinct MI455X": "helios",
        "Google TPU v6e Trillium": "v6e", "Google TPU v7 Ironwood": "v7",
        "Amazon Trainium2": "trn2", "Amazon Trainium3": "trn3"
      };
      const systemLink = c => Object.hasOwn(systems, c.name) ?
        '<br><a class="odc-system-link" href="/tech/hardware/' + systems[c.name] + '">View system ↗</a>' : "";
      const all = table(j).filter((c) => c.date);
      const pts = all.filter((c) => c.bf16);
      const W = 980, H = 400, L = 62, R = 16, T = 16, B = 40;
      const x0 = Math.floor(Math.min(...pts.map((c) => yearOf(c.date)))), x1 = new Date().getFullYear() + 1;
      const ys = pts.map((c) => Math.log10(c.bf16)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
      const X = (t) => L + (t - x0) / (x1 - x0) * (W - L - R), Y = (v) => T + (y1 - v) / (y1 - y0) * (H - T - B);
      let g = "";
      for (let y = y0; y <= y1; y++) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" class="grid"/><text x="' + (L - 8) + '" y="' + (Y(y) + 4) + '" class="ylb">10<tspan dy="-6" font-size="9">' + y + "</tspan></text>";
      for (let t = x0; t <= x1; t += 2) g += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + T + '" y2="' + (H - B) + '" class="grid"/><text x="' + X(t) + '" y="' + (H - B + 18) + '" class="xlb">' + t + "</text>";
      const makers = [...new Set(pts.map((c) => c.maker))];
      const h100 = all.find((c) => /H100 SXM/i.test(c.name)) || all.find((c) => /H100/.test(c.name));
      const newest = pts.filter((c) => /NVIDIA|Nvidia/.test(c.maker)).sort((a, b) => b.bf16 - a.bf16)[0];
      host.innerHTML =
        '<div class="dc-stats"><div><b>' + all.length + "</b><span>AI chips catalogued</span></div>" +
        (h100 ? "<div><b>" + fmt(h100.bf16 / 1e12) + " TFLOP/s</b><span>" + esc(h100.name) + ": the yardstick for “H100-equivalents”" + (h100.tdp ? ", " + fmt(h100.tdp) + " W" : "") + "</span></div>" : "") +
        (newest ? "<div><b>" + fmt(newest.bf16 / 1e12) + " TFLOP/s</b><span>" + esc(newest.name) + (newest.tdp ? ", " + fmt(newest.tdp) + " W" : "") + "</span></div>" : "") + "</div>" +
        '<div class="ai-chart"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="AI chip performance over time">' + g +
        pts.map((c) => '<circle cx="' + X(yearOf(c.date)).toFixed(1) + '" cy="' + Y(Math.log10(c.bf16)).toFixed(1) + '" r="5" fill="' + mColor(c.maker) + '" fill-opacity=".85" data-i="' + all.indexOf(c) + '"/>').join("") +
        '<text x="14" y="' + (H / 2) + '" class="ylb" transform="rotate(-90 14 ' + (H / 2) + ')" text-anchor="middle">16-bit performance (FLOP/s, log scale)</text></svg></div>' +
        '<div class="ai-legend">' + makers.map((m) => '<span><i style="background:' + mColor(m) + '"></i>' + esc(m) + "</span>").join("") + "</div>" +
        '<h2>Every chip</h2><p>MTIA capacity and bandwidth refer to the off-chip LPDDR5 configurations in <a href="https://ai.meta.com/blog/next-generation-meta-training-inference-accelerator-AI-MTIA/">Meta’s 2024 comparison</a>. A system link opens equipment that uses that chip.</p><div class="ai-ctable"></div>' + CREDIT;
      $(".ai-chart", host).addEventListener("mousemove", (e) => { const c = e.target.closest("circle"); if (!c) return hideTip(); const x = all[+c.getAttribute("data-i")];
        showTip("<b>" + esc(x.name) + "</b><br>" + esc(x.maker) + " · " + esc(x.date) + "<br>" + fmt(x.bf16 / 1e12) + " TFLOP/s (16-bit)" + (x.tdp ? "<br>" + fmt(x.tdp) + " W" : "") + (x.memory ? "<br>" + fmt(x.memory / 1e9) + " GB memory" : ""), e); });
      $(".ai-chart", host).addEventListener("mouseleave", hideTip);
      let sort = { k: "date", dir: -1 };
      const C = [["name", "Chip"], ["maker", "Maker"], ["date", "Released"], ["bf16", "16-bit TFLOP/s"], ["fp8", "8-bit TFLOP/s"], ["memory", "Memory"], ["bandwidth", "Bandwidth"], ["tdp", "Power"], ["nm", "Process"], ["price", "Launch price"]];
      const tbl = $(".ai-ctable", host);
      function drawT() {
        const k = sort.k, val = (c) => c[k] == null || c[k] === "" ? (sort.dir < 0 ? -1 : "~") : typeof c[k] === "string" ? c[k].toLowerCase() : c[k];
        const L2 = all.slice().sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
        tbl.innerHTML = '<div class="dc-tablewrap"><table class="dc-table"><thead><tr>' + C.map(([c, t]) => '<th scope="col" data-k="' + c + '" class="' + (k === c ? "on" : "") + '">' + t + (k === c ? (sort.dir < 0 ? " ▾" : " ▴") : "") + "</th>").join("") + "</tr></thead><tbody>" +
          L2.map((c) => "<tr><td>" + (c.link ? '<a href="' + esc(c.link) + '" target="_blank" rel="nofollow noopener">' + esc(c.name) + "</a>" : esc(c.name)) + systemLink(c) + "</td><td>" + esc(c.maker) + "</td><td>" + esc(c.date) +
            "</td><td>" + (c.bf16 ? fmt(c.bf16 / 1e12) : "—") + "</td><td>" + (c.fp8 ? fmt(c.fp8 / 1e12) : "—") + "</td><td>" + (c.memory ? fmt(c.memory / 1e9) + " GB" + (/^Meta MTIA v[12] /.test(c.name) ? " LPDDR5" : "") : "—") +
            "</td><td>" + (c.bandwidth ? (c.bandwidth < 1e12 ? fmt(c.bandwidth / 1e9, 1) + " GB/s" : fmt(c.bandwidth / 1e12, 1) + " TB/s") : "—") + "</td><td>" + (c.tdp ? fmt(c.tdp) + " W" : "—") + "</td><td>" + (c.nm ? fmt(c.nm) + " nm" : "—") + "</td><td>" + money(c.price) + "</td></tr>").join("") +
          "</tbody></table></div>";
      }
      tbl.addEventListener("click", (e) => { const th = e.target.closest("th[data-k]"); if (!th) return; const k = th.getAttribute("data-k"); sort = { k, dir: sort.k === k ? -sort.dir : (k === "name" || k === "maker" ? 1 : -1) }; drawT(); });
      drawT();
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ who owns the compute
  const OWN = { Google: "#4285F4", Microsoft: "#00A4EF", Meta: "#0F766E", Amazon: "#FF9900", Oracle: "#C74634", CoreWeave: "#10B981", xAI: "#0F172A", "China (smuggled)": "#EF4444", Other: "#94A3B8" };
  const oColor = (o, i) => OWN[o] || ["#14B8A6", "#F472B6", "#A3E635", "#FB923C"][i % 4];
  function lines(series, colors, unit) {
    const W = 980, H = 360, L = 70, R = 130, T = 14, B = 36;
    const dates = [...new Set([].concat(...Object.values(series).map((s) => s.map((p) => p[0]))))].sort();
    const t0 = yearOf(dates[0]), t1 = yearOf(dates[dates.length - 1]);
    const max = Math.max(...[].concat(...Object.values(series).map((s) => s.map((p) => p[1])))) || 1;
    const X = (d) => L + (yearOf(d) - t0) / Math.max(0.1, t1 - t0) * (W - L - R), Y = (v) => T + (1 - v / max) * (H - T - B);
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = max * i / 4; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="grid"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" class="ylb">' + (v >= 1e6 ? fmt(v / 1e6, 1) + "M" : v >= 1e3 ? fmt(v / 1e3) + "k" : fmt(v)) + "</text>"; }
    for (let y = Math.ceil(t0); y <= t1; y++) g += '<text x="' + X(y + "-01-01") + '" y="' + (H - B + 18) + '" class="xlb">' + y + "</text>";
    const names = Object.keys(series).sort((a, b) => series[b][series[b].length - 1][1] - series[a][series[a].length - 1][1]);
    const labels = [];
    const ps = names.map((n, i) => { const s = series[n]; const last = s[s.length - 1]; labels.push([Y(last[1]), n, colors(n, i)]);
      return '<path d="' + s.map((p, k) => (k ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("") + '" stroke="' + colors(n, i) + '" class="ln"/>'; }).join("");
    labels.sort((a, b) => a[0] - b[0]); for (let i = 1; i < labels.length; i++) if (labels[i][0] - labels[i - 1][0] < 13) labels[i][0] = labels[i - 1][0] + 13;
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(unit) + ' over time">' + g + ps +
      labels.map(([y, n, c]) => '<text x="' + (W - R + 6) + '" y="' + (y + 4) + '" class="nlb" fill="' + c + '">' + esc(n) + "</text>").join("") + "</svg>";
  }
  function compute(host) {
    host.innerHTML = '<div class="dc-loading">Loading…</div>';
    getJSON("ai/compute.json").then((c) => {
      const own = {}; Object.entries(c.owners).forEach(([o, s]) => (own[o] = s.map((p) => [p[0], p[1]])));
      const latest = Object.entries(c.owners).map(([o, s]) => [o, s[s.length - 1]]).sort((a, b) => b[1][1] - a[1][1]);
      const total = latest.reduce((a, x) => a + x[1][1], 0), totalMw = latest.reduce((a, x) => a + x[1][4], 0);
      const sales = {}; Object.entries(c.sales).forEach(([d, s]) => (sales[d] = s.map((p) => [p[0], p[1]])));
      const tmax = c.trade[0] ? c.trade[0][2] : 1;
      host.innerHTML =
        '<div class="dc-stats"><div><b>' + fmt(total / 1e6, 1) + " million</b><span>H100-equivalents of AI chips owned by the companies tracked, " + esc(c.owners_last) + "</span></div>" +
        "<div><b>" + fmt(totalMw / 1000, 1) + " GW</b><span>the power those chips draw at full load (chips alone, before cooling)</span></div>" +
        "<div><b>" + esc(latest[0][0]) + "</b><span>the largest owner, with about " + fmt(latest[0][1][1] / 1e6, 1) + " million H100e</span></div></div>" +
        "<h2>Who owns the AI chips</h2><p>Each company's AI computing power, counted in H100-equivalents (the computing power of one NVIDIA H100 chip), at the end of each quarter. Includes chips each company designed itself, such as Google's TPUs and Amazon's Trainium.</p>" +
        '<div class="ai-chart">' + lines(own, oColor, "H100-equivalents owned") + "</div>" +
        '<div class="dc-tablewrap"><table class="dc-table"><thead><tr><th scope="col">Owner</th><th scope="col">H100e (median)</th><th scope="col">Likely range</th><th scope="col">Power at full load</th><th scope="col">Chips by designer</th></tr></thead><tbody>' +
        latest.map(([o, p]) => "<tr><td>" + esc(o) + "</td><td>" + fmt(p[1]) + "</td><td>" + (p[2] && p[3] ? fmt(p[2]) + " – " + fmt(p[3]) : "—") + "</td><td>" + fmt(p[4]) + " MW</td><td>" +
          Object.entries(c.designers_by_owner[o] || {}).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([d, v]) => esc(d) + " " + Math.round(v / p[1] * 100) + "%").join(", ") + "</td></tr>").join("") + "</tbody></table></div>" +
        "<h2>Chips sold, by designer</h2><p>All AI chips each designer has shipped since the start of 2022, in H100-equivalents.</p>" +
        '<div class="ai-chart">' + lines(sales, (n, i) => ({ Nvidia: "#76B900", Google: "#4285F4", AMD: "#ED1C24", Amazon: "#FF9900", Huawei: "#C7000B", Cambricon: "#0F766E" }[n] || "#94A3B8"), "H100-equivalents sold") + "</div>" +
        "<h2>Where the chips go</h2><p>AI chips imported by each country or bloc since 2022, estimated from customs records, through " + esc(c.trade_quarter) + ".</p>" +
        '<div class="dc-bars">' + c.trade.slice(0, 15).map(([n, cc, h, v]) => '<div class="r"><span class="n">' + esc(n) + '</span><span class="b"><i class="now" style="width:' + (h / tmax * 100).toFixed(1) + '%"></i></span><span class="v">' + (h >= 1e6 ? fmt(h / 1e6, 1) + "M" : fmt(h / 1e3) + "k") + " H100e</span></div>").join("") + "</div>" +
        CREDIT;
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ explainer diagrams
  const box = (x, y, w, h, t, s, cls) => '<g class="' + (cls || "bx") + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10"/><text x="' + (x + w / 2) + '" y="' + (y + h / 2 - (s ? 6 : -5)) + '" class="t">' + t + "</text>" + (s ? '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 14) + '" class="s">' + s + "</text>" : "") + "</g>";
  const arrow = (x1, y1, x2, y2, cls) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + (cls || "ar") + '" marker-end="url(#ah)"/>';
  const DEFS = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#38A3FF"/></marker></defs>';
  const FIG = {
    "fig-power": () => '<svg viewBox="0 0 980 250" role="img" aria-label="How power reaches the chips">' + DEFS +
      box(10, 70, 130, 70, "The grid", "high voltage") + arrow(140, 105, 170, 105) + box(170, 70, 130, 70, "Substation", "steps voltage down") + arrow(300, 105, 330, 105) +
      box(330, 70, 130, 70, "Transformers", "and switchgear") + arrow(460, 105, 490, 105) + box(490, 70, 130, 70, "UPS + batteries", "rides through blips") + arrow(620, 105, 650, 105) +
      box(650, 70, 130, 70, "Power units", "in every row") + arrow(780, 105, 810, 105) + box(810, 70, 160, 70, "Racks of servers", "chips turn it to work", "bx hot") +
      box(330, 180, 290, 56, "Backup generators", "start within seconds if the grid fails", "bx alt") + arrow(475, 180, 540, 142, "ar alt") +
      '<text x="490" y="40" class="cap">Electricity steps down in voltage at each stage on its way to the chips</text></svg>',
    "fig-cooling": () => '<svg viewBox="0 0 980 270" role="img" aria-label="How heat leaves a data center">' + DEFS +
      box(10, 80, 150, 80, "Chips", "power turns to heat", "bx hot") + arrow(160, 120, 200, 120) +
      box(200, 40, 200, 64, "Air cooling", "fans push air over servers") + box(200, 136, 200, 64, "Liquid cooling", "cold plates on the chips") + arrow(400, 72, 440, 110) + arrow(400, 168, 440, 132) +
      box(440, 80, 180, 80, "Heat exchangers", "move heat into water loops") + arrow(620, 120, 660, 120) +
      box(660, 20, 300, 64, "Chillers / dry coolers", "closed loop: little or no water used") + box(660, 100, 300, 64, "Cooling towers", "evaporate water: efficient, uses water") +
      box(660, 180, 300, 64, "Free cooling", "cold outside air or water does the work", "bx alt") + '<text x="490" y="262" class="cap">Every watt a chip uses ends up as heat that has to be carried outside</text></svg>',
    "fig-train": () => '<svg viewBox="0 0 980 280" role="img" aria-label="Training and answering">' + DEFS +
      '<text x="240" y="26" class="h">Training (once, for months)</text><text x="740" y="26" class="h">Answering (every day, for everyone)</text>' +
      box(20, 50, 180, 64, "Huge dataset", "text, code, images") + arrow(200, 82, 240, 82) + box(240, 40, 220, 84, "Tens of thousands", "of chips working as one", "bx hot") + arrow(460, 82, 470, 82) +
      box(20, 160, 440, 70, "The model learns by adjusting billions of numbers", "a single run can take weeks to months") +
      box(530, 50, 180, 64, "Your question", "a prompt") + arrow(710, 82, 750, 82) + box(750, 40, 210, 84, "A few chips", "run the finished model", "bx hot") +
      box(530, 160, 430, 70, "An answer in seconds", "repeated billions of times a day across the world") + arrow(855, 124, 855, 160) +
      '<line x1="495" y1="40" x2="495" y2="250" class="sep"/></svg>',
    "fig-rack": () => { const rows = [["Typical server rack (2015)", 5], ["Busy cloud rack (2020)", 15], ["AI rack, H100 era (2023)", 40], ["AI rack, newest designs (2025–26)", 130]];
      return '<svg viewBox="0 0 980 230" role="img" aria-label="Power per rack">' + rows.map(([n, v], i) => '<text x="250" y="' + (42 + i * 46) + '" class="rl">' + n + '</text><rect x="262" y="' + (26 + i * 46) + '" width="' + (v / 130 * 560).toFixed(0) + '" height="24" rx="4" class="' + (i > 1 ? "rb hot" : "rb") + '"/><text x="' + (272 + v / 130 * 560) + '" y="' + (44 + i * 46) + '" class="rv">~' + v + " kW</text>").join("") +
        '<text x="490" y="218" class="cap">Approximate power drawn by one rack of servers (one rack is about the size of a tall refrigerator)</text></svg>'; },
    "fig-energy": () => { const rows = [["One AI text answer (Google's median, 2025)", 0.24], ["One AI text answer (OpenAI's average, 2025)", 0.34], ["A 10 W LED bulb for an hour", 10], ["Charging a smartphone fully", 15], ["Boiling 1 liter of water in a kettle", 100]];
      return '<svg viewBox="0 0 980 290" role="img" aria-label="Energy of an AI answer compared">' + rows.map(([n, v], i) => { const w = Math.max(3, Math.log10(v / 0.1) / Math.log10(1000) * 470);
        return '<text x="350" y="' + (42 + i * 46) + '" class="rl">' + n + '</text><rect x="362" y="' + (26 + i * 46) + '" width="' + w.toFixed(0) + '" height="24" rx="4" class="' + (i < 2 ? "rb hot" : "rb") + '"/><text x="' + (372 + w) + '" y="' + (44 + i * 46) + '" class="rv">' + v + " Wh</text>"; }).join("") +
        '<text x="490" y="270" class="cap">Watt-hours, on a log scale (each step is ten times more). Answers with long reasoning, images or video use more.</text></svg>'; },
    "fig-scale": () => { const rows = [["1 MW", "a small enterprise data center", 1], ["30 MW", "a large cloud building", 30], ["300 MW", "a big AI campus phase", 300], ["1 GW", "the largest AI campuses", 1000], ["5 GW", "announced multi-campus plans", 5000]];
      const cx = [100, 270, 440, 620, 850], base = 200;
      return '<svg viewBox="0 0 980 270" role="img" aria-label="Scale of data centers">' + rows.map(([a, b, v], i) => { const r = Math.max(4, Math.sqrt(v) * 1.35);
        return '<circle cx="' + cx[i] + '" cy="' + (base - r) + '" r="' + r.toFixed(1) + '" class="' + (v >= 300 ? "cc hot" : "cc") + '"/><text x="' + cx[i] + '" y="' + (base + 24) + '" class="t2">' + a + '</text><text x="' + cx[i] + '" y="' + (base + 44) + '" class="s2">' + b + "</text>"; }).join("") +
        '<text x="490" y="262" class="cap">Circle areas to scale. 1 GW is about the average use of 800,000 U.S. homes.</text></svg>'; },
    "fig-siting": () => { const it = [["Power", "a big grid connection, or room to build one"], ["Fiber", "fast links to networks and other data centers"], ["Land", "flat, zoned, room to grow"], ["Water or climate", "for cooling, or cool air instead"], ["People and rules", "skilled workers, permits, taxes, a welcoming community"]];
      return '<svg viewBox="0 20 980 150" role="img" aria-label="What a data center site needs">' + it.map(([a, b], i) => box(10 + i * 194, 40, 180, 110, a, "", i === 0 ? "bx hot" : "bx") + '<foreignObject x="' + (20 + i * 194) + '" y="98" width="160" height="50"><div xmlns="http://www.w3.org/1999/xhtml" class="fo">' + b + "</div></foreignObject>").join("") + "</svg>"; },
    // the history page: three lanes of milestones across five eras (hover a dot for the detail)
    "fig-history": () => {
      const X = (y) => 128 + (y - 1940) / 90 * 832;
      const eras = [[1940, 1970, "Mainframes", "#12263A"], [1970, 1990, "Minis, PCs, networks", "#162D44"], [1990, 2006, "The internet", "#12263A"], [2006, 2017, "The cloud", "#162D44"], [2017, 2030, "AI", "#2A1C55"]];
      const lanes = [["Data centers", 128, "#38A3FF"], ["Networks and cloud", 258, "#7CE0A3"], ["AI", 388, "#0068E8"]];
      const M = [
        [0, 1946, "ENIAC", -1, "ENIAC, the first general-purpose electronic computer, fills a 1,800 sq ft room and draws about 150 kW"],
        [0, 1951, "UNIVAC I", 1, "UNIVAC I, the first U.S. commercial computer, goes to the Census Bureau"],
        [0, 1964, "System/360", -1, "IBM's System/360 sets the pattern for corporate machine rooms: raised floors, chilled air, rows of cabinets"],
        [0, 1976, "Cray-1", 1, "The Cray-1 supercomputer, cooled with Freon refrigerant"],
        [0, 1998, "Colocation boom", -1, "Equinix is founded; carrier hotels and colocation spread in the dot-com build-out"],
        [0, 2006, "Google The Dalles", 1, "Google opens its data center at The Dalles, Oregon, beside cheap Columbia River hydropower"],
        [0, 2011, "Open Compute", -2, "Facebook opens Prineville and launches the Open Compute Project to share data center designs"],
        [0, 2022, "Exascale", 1, "Frontier becomes the first exascale supercomputer"],
        [0, 2025, "Gigawatt campuses", -1, "AI campuses of a gigawatt or more are built"],
        [1, 1961, "Utility computing", -1, "John McCarthy suggests computing could one day be sold like a public utility"],
        [1, 1969, "ARPANET", 1, "The first ARPANET message travels from UCLA to SRI on 29 October 1969"],
        [1, 1983, "TCP/IP", -1, "The ARPANET switches to TCP/IP on 1 January 1983, the start of the internet"],
        [1, 1991, "World Wide Web", 1, "The World Wide Web, served from a NeXT computer at CERN, opens to the public"],
        [1, 1999, "Software as a service", -1, "Salesforce launches; VMware ships virtualization for PCs"],
        [1, 2006, "AWS", 1, "Amazon Web Services launches S3 storage and the EC2 cloud computers"],
        [1, 2010, "Azure", -2, "Microsoft Azure opens; the big three public clouds take shape"],
        [2, 1950, "Turing test", -1, "Alan Turing asks whether machines can think and proposes the imitation game"],
        [2, 1956, "AI named", 1, "The Dartmouth workshop gives artificial intelligence its name"],
        [2, 1958, "Perceptron", -2, "Frank Rosenblatt's Mark I Perceptron learns to recognize letters"],
        [2, 1974, "AI winter", -1, "Funding dries up after early promises fail: the first AI winter"],
        [2, 1986, "Backpropagation", 1, "Rumelhart, Hinton and Williams popularize backpropagation for training neural networks"],
        [2, 1997, "Deep Blue", -1, "IBM's Deep Blue beats world chess champion Garry Kasparov"],
        [2, 2012, "AlexNet", 1, "AlexNet, trained on two gaming GPUs, wins ImageNet and starts the deep learning era"],
        [2, 2016, "AlphaGo", -1, "AlphaGo beats Lee Sedol at Go, 4 games to 1"],
        [2, 2017, "Transformer", 2, "Google researchers publish the Transformer, the design behind today's language models"],
        [2, 2022, "ChatGPT", -2, "ChatGPT launches on 30 November 2022 and reaches a mass audience within weeks"],
      ];
      let s = '<svg viewBox="0 0 980 450" role="img" aria-label="Timeline of data centers, networks and cloud, and artificial intelligence from 1940 to today">';
      eras.forEach(([a, b, n, c]) => { s += '<rect x="' + X(a) + '" y="34" width="' + (X(b) - X(a)) + '" height="400" fill="' + c + '"/><text x="' + (X(a) + X(b)) / 2 + '" y="24" class="era">' + n + "</text>"; });
      for (let y = 1940; y <= 2030; y += 10) s += '<text x="' + X(y) + '" y="446" class="yr">' + y + "</text>";
      lanes.forEach(([n, y, c]) => { s += '<line x1="' + X(1940) + '" x2="' + X(2030) + '" y1="' + y + '" y2="' + y + '" stroke="' + c + '" stroke-opacity=".55" stroke-width="2"/><text x="8" y="' + (y + 4) + '" class="lane" fill="' + c + '">' + n.replace(" and ", " &amp; ") + "</text>"; });
      M.forEach(([l, y, t, row, d]) => {
        const [, ly, c] = lanes[l], x = X(y), ty = ly + (row < 0 ? -14 + (row + 1) * 18 : 22 + (row - 1) * 18);
        const anchor = x > 905 ? "end" : x < 150 ? "start" : "middle";
        s += '<g class="ms"><title>' + y + ": " + d + '</title><line x1="' + x + '" x2="' + x + '" y1="' + ly + '" y2="' + (row < 0 ? ty + 3 : ty - 11) + '" stroke="' + c + '" stroke-opacity=".5"/><circle cx="' + x + '" cy="' + ly + '" r="5.5" fill="' + c + '" stroke="#0D1B2A" stroke-width="2"/>' +
          '<text x="' + x + '" y="' + ty + '" class="ml" text-anchor="' + anchor + '">' + t + ' <tspan class="my">' + y + "</tspan></text></g>";
      });
      return s + "</svg>";
    },
    // power drawn by landmark machines and campuses, on a log scale
    "fig-power-history": () => {
      const rows = [["ENIAC (1946)", 0.15, "one room"], ["Cray-1 (1976)", 0.115, "one machine"], ["Roadrunner supercomputer (2008)", 2.3, "one machine"], ["Frontier supercomputer (2022)", 21, "one machine"], ["Colossus 2 AI campus (2026)", 1680, "today (Epoch AI)"], ["Meta Hyperion AI campus (planned)", 2786, "when finished (Epoch AI)"]];
      const W = (v) => Math.max(4, (Math.log10(v) + 1) / 5 * 470);
      return '<svg viewBox="0 0 980 348" role="img" aria-label="Power drawn by landmark computers and campuses">' + rows.map(([n, v, note], i) => {
        const y = 30 + i * 48, w = W(v);
        return '<text x="300" y="' + (y + 17) + '" class="rl">' + n + '</text><rect x="312" y="' + y + '" width="' + w.toFixed(0) + '" height="26" rx="4" class="' + (i >= 4 ? "rb hot" : "rb") + '"/><text x="' + (322 + w) + '" y="' + (y + 18) + '" class="rv">' + (v >= 1000 ? (v / 1000).toFixed(2).replace(/0$/, "") + " GW" : v >= 1 ? v + " MW" : Math.round(v * 1000) + " kW") + ' <tspan class="rn">' + note + "</tspan></text>";
      }).join("") + '<text x="490" y="338" class="cap">Power on a log scale: each step is ten times more. From one room of vacuum tubes to campuses that draw as much as a city.</text></svg>';
    },
  };
  function figs() { $$(".dc-fig").forEach((h) => { const k = [...h.classList].find((c) => FIG[c]); if (k && !h.firstChild) h.innerHTML = FIG[k](); }); }

  function boot() { figs(); $$(".ai-models").forEach(models); $$(".ai-chips").forEach(chipsPage); $$(".ai-compute").forEach(compute); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
