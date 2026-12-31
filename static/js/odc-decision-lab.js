// Page wiring. All numbers come from engine.js; text people type only ever reaches the page through textContent, .value or esc().
{
const L = Lab, $ = id => document.getElementById(id), KEY = "odc_decision_lab_v1", COL = {A: "#2347d8", B: "#b93c0a", C: "#00705f"}, col = i => COL[L.IDS[i]];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const n = (v, d = 0) => v.toLocaleString("en-US", {maximumFractionDigits: d, minimumFractionDigits: 0}), fx = (v, d) => v.toLocaleString("en-US", {maximumFractionDigits: d, minimumFractionDigits: d});
const usd = v => { const a = Math.abs(v), s = v < 0 ? "−$" : "$"; return a >= 1e9 ? s + fx(a / 1e9, 2) + "B" : a >= 1e8 ? s + n(a / 1e6) + "M" : a >= 1e6 ? s + n(a / 1e6, 1) + "M" : s + n(a); };
const pct = v => v > 0 && v < .01 ? "under 1%" : v < 1 && v > .99 ? "over 99%" : Math.round(v * 100) + "%", list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const key = i => `<i class="key" data-css="background:${col(i)}">${L.IDS[i]}</i>`;
const unitOf = (k, v) => k === "npv" || k === "capex" ? usd(v) : k === "facility" ? n(v, 1) + " MW" : k === "gpd" ? n(v) + " gal/day" : k === "co2" ? n(v) + " t" : n(v) + " sq ft";
// Strict pages may refuse style attributes in markup, so they are applied through the style object instead.
const css = () => document.querySelectorAll(".dl [data-css]").forEach(e => { e.style.cssText = e.dataset.css; e.removeAttribute("data-css"); });
let st, past = [], next = [], mc = null, working = 0, mcT = 0;
try { st = L.validate(JSON.parse(localStorage.getItem(KEY))); } catch { st = L.defaults(); }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
let lastKey = "";
function change(fn, tag = "") { const before = JSON.stringify(st); fn(st); if (JSON.stringify(st) === before) return; if (!tag || tag !== lastKey) past.push(before); lastKey = tag; if (past.length > 80) past.shift(); next = []; keep(); draw(); }
function travel(from, to) { if (!from.length) return; to.push(JSON.stringify(st)); st = JSON.parse(from.pop()); lastKey = ""; keep(); fill(); draw(); }
function toast(t) { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => $("toast").classList.remove("on"), 3200); }

// ---------- inputs (built once, then only their values change)
const tb = document.querySelector("#tab tbody"); let g0 = "";
tb.innerHTML = L.FIELDS.map(f => {
  const box = i => `<input type="number" step="any" id="v-${f.k}${i === null ? "" : "-" + i}" data-k="${f.k}" ${i === null ? "" : `data-i="${i}"`} aria-label="${f.label}${i === null ? ", all concepts" : ", concept " + L.IDS[i]}, ${f.unit}">`;
  const row = f.scope === "shared" ? `<td colspan="3" class="all" data-l="All three">${box(null)}</td>` : [0, 1, 2].map(i => `<td data-l="${L.IDS[i]}">${box(i)}</td>`).join("");
  const rg = s => `<td class="r" data-l="${s === "lo" ? "Could be lower by" : "Could be higher by"}"><span class="pct"><input type="number" min="0" step="any" id="r-${f.k}-${s}" data-r="${f.k}" data-s="${s}" aria-label="${f.label} could be ${s === "lo" ? "lower" : "higher"} by, percent"></span></td>`;
  const gr = f.group !== g0 ? `<tr class="g"><th colspan="7" scope="colgroup">${g0 = f.group}</th></tr>` : "";
  return `${gr}<tr><th scope="row">${f.label}<small>${f.unit}</small></th>${row}${rg("lo")}${rg("hi")}<td class="src" data-l="Where it comes from"><select id="b-${f.k}" data-b="${f.k}" aria-label="Where ${f.label} comes from">${L.BASES.map(b => `<option>${b}</option>`).join("")}</select><input class="note" id="n-${f.k}" data-n="${f.k}" maxlength="240" placeholder="Document, date or link" aria-label="Source note for ${f.label}" hidden></td></tr>`;
}).join("");
$("strips").innerHTML = [0, 1, 2].map(i => `<div class="strip"><div class="sh"><i class="key" data-css="background:${col(i)}">${L.IDS[i]}</i><input id="s-${i}" maxlength="60" aria-label="Name of concept ${L.IDS[i]}"><select id="c-${i}" aria-label="Cooling for concept ${L.IDS[i]}">${Object.entries(L.COOLING).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join("")}</select><p class="fig" id="f-${i}"></p></div><div id="d-${i}"></div></div>`).join("");
$("matrix").innerHTML = `<div class="mrow top2" id="mh"></div>` + L.CRITERIA.map(c => `<div class="mrow"><div>${c.label}<small>${c.note}</small></div>${[0, 1, 2].map(i => `<div id="m-${c.k}-${i}"></div>`).join("")}<label class="wt"><span class="vh">Weight for ${c.label}</span><input type="range" min="0" max="5" step="1" id="w-${c.k}" data-w="${c.k}"><b id="wl-${c.k}"></b></label></div>`).join("") + `<div class="mrow sum"><div>Your weighted score</div>${[0, 1, 2].map(i => `<div class="v" id="t-${i}"></div>`).join("")}<div id="tn"></div></div>`;
$("driver").innerHTML = L.FIELDS.filter(f => f.scope === "shared" && !["years", "cont"].includes(f.k)).map(f => `<option value="${f.k}">${f.label}</option>`).join(""); $("driver").value = "util";
$("wtabs").innerHTML = [0, 1, 2].map(i => `<button data-t="${i}">Concept ${L.IDS[i]}</button>`).join("");
$("briefs").innerHTML = [0, 1, 2].map(i => `<div class="brow"><span id="bn-${i}"></span><button data-brief="${i}">Save ${L.IDS[i]} for Engineering Brief</button></div>`).join("");
const put = (el, v) => { if (el !== document.activeElement) { el.value = v ?? ""; el.removeAttribute("aria-invalid"); } };
function fill() { // state -> controls
  put($("name"), st.name); st.schemes.forEach((s, i) => { put($("s-" + i), s.name); put($("c-" + i), s.cooling); });
  for (const f of L.FIELDS) { if (f.scope === "shared") put($("v-" + f.k), st.shared[f.k]); else for (let i = 0; i < 3; i++) put($(`v-${f.k}-${i}`), st.schemes[i].v[f.k]); put($(`r-${f.k}-lo`), st.range[f.k].lo); put($(`r-${f.k}-hi`), st.range[f.k].hi); put($("b-" + f.k), st.basis[f.k].src); put($("n-" + f.k), st.basis[f.k].note); }
  for (const c of L.CRITERIA) put($("w-" + c.k), st.weights[c.k]); put($("lgrid"), st.limits.grid); put($("lwater"), st.limits.water);
}
function numIn(el, min, max, name, blank, set) {
  const raw = el.value.trim(), v = raw === "" ? (el.validity.badInput ? NaN : null) : +raw, bad = v === null ? !blank : !(Number.isFinite(v) && v >= min && v <= max) || (name === "Study period" && !Number.isInteger(v));
  el.toggleAttribute("aria-invalid", bad); if (bad) { el.setAttribute("aria-invalid", "true"); $("err").textContent = `${name} must be ${name === "Study period" ? "a whole number " : ""}from ${n(min, 3)} to ${n(max)}. The results still use the last valid value.`; return; }
  el.removeAttribute("aria-invalid"); if (!document.querySelector("[aria-invalid=true]")) $("err").textContent = ""; change(s => set(s, v), el.id);
}
document.addEventListener("input", e => {
  const t = e.target, d = t.dataset;
  if (d.k) { const f = L.F[d.k]; numIn(t, f.min, f.max, f.label, L.AUTO.includes(d.k), (s, v) => { if (d.i === undefined) s.shared[d.k] = v; else s.schemes[d.i].v[d.k] = v; if (L.AUTO.includes(d.k) && v !== null && s.basis[d.k].src === "Campus Builder model") s.basis[d.k].src = "Example value"; if (L.AUTO.includes(d.k) && s.schemes.every(x => x.v[d.k] === null)) s.basis[d.k].src = "Campus Builder model"; }); if (L.AUTO.includes(d.k)) put($("b-" + d.k), st.basis[d.k].src); }
  else if (d.r) numIn(t, 0, d.s === "lo" ? 95 : 500, L.F[d.r].label + " range", false, (s, v) => s.range[d.r][d.s] = v);
  else if (d.n) change(s => s.basis[d.n].note = t.value, t.id); else if (d.w) change(s => s.weights[d.w] = +t.value, t.id);
  else if (t.id === "lgrid" || t.id === "lwater") numIn(t, 0, t.id === "lgrid" ? 1e5 : 1e9, "The limit", true, (s, v) => s.limits[t.id.slice(1)] = v);
  else if (t.id === "name") { if (t.value.trim()) change(s => s.name = t.value, t.id); } else if (/^s-\d$/.test(t.id)) { if (t.value.trim()) change(s => s.schemes[t.id[2]].name = t.value, t.id); }
  else if (t.id === "try") tryAt();
});
document.addEventListener("change", e => { const t = e.target; if (t.dataset.b) change(s => s.basis[t.dataset.b].src = t.value); else if (/^c-\d$/.test(t.id)) change(s => s.schemes[t.id[2]].cooling = t.value); else if (t.id === "driver") { $("try").value = 200; lines(); css(); } lastKey = ""; });
document.addEventListener("focusout", e => { if (e.target.matches?.("input:not([type=file]):not([type=range])")) { setTimeout(() => { if (e.target.getAttribute("aria-invalid")) return; fill(); }); } });

// ---------- drawings
const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(label)}">${body}</svg>`, T = (x, y, s, c = "", a = "start", f = "") => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}"${f ? ` data-css="fill:${f}"` : ""}>${esc(s)}</text>`;
function plant(kind, x, y, c) { // cooling equipment, drawn as what it is; 64 wide, 46 tall, standing on y
  const p = `fill="#fff" stroke="${c}" stroke-width="2" stroke-linejoin="round"`;
  if (kind === "evap") return `<path ${p} d="M${x + 4} ${y}L${x + 12} ${y - 34}H${x + 52}L${x + 60} ${y}Z"/><path ${p} d="M${x + 18} ${y - 34}v-9h28v9"/><path d="M${x + 11} ${y - 25}h42M${x + 9} ${y - 17}h46M${x + 7} ${y - 9}h50" stroke="${c}" stroke-width="1.5" stroke-dasharray="5 3"/><path d="M${x + 24} ${y - 48}q-5-6 0-11t0-10M${x + 34} ${y - 48}q-5-6 0-11t0-10M${x + 44} ${y - 48}q-5-6 0-11t0-10" fill="none" stroke="#0a7fc2" stroke-width="1.5"/>`;
  if (kind === "air") return `<path ${p} d="M${x} ${y - 38}h64v6h-64zM${x + 2} ${y - 32}L${x + 16} ${y - 4}L${x + 30} ${y - 32}M${x + 34} ${y - 32}L${x + 48} ${y - 4}L${x + 62} ${y - 32}"/><path d="M${x + 8} ${y - 42}h16M${x + 40} ${y - 42}h16" stroke="${c}" stroke-width="3"/><path d="M${x} ${y}h64" stroke="${c}" stroke-width="2"/>`;
  return `<path ${p} d="M${x + 6} ${y - 44}h52v44h-52z"/>${[0, 1, 2, 3, 4, 5].map(k => `<path d="M${x + 15 + k * 7} ${y - 38}v32" stroke="${k % 2 ? c : "#0a7fc2"}" stroke-width="2.5"/>`).join("")}<circle ${p} cx="${x + 6}" cy="${y - 12}" r="7"/><circle ${p} cx="${x + 58}" cy="${y - 12}" r="7"/>`;
}
function strip(i, rs) {
  const el = $("d-" + i), w = el.clientWidth || 900, r = rs[i], c = col(i), s = w < 640, top = Math.max(...rs.map(x => x.facility), Math.min(st.limits.grid ?? 0, Math.max(...rs.map(x => x.facility)) * 1.3)), H = s ? 236 : 214, y0 = 24, sc = 108 / top, base = y0 + 108;
  const gh = r.grid * sc, ih = r.itLoad * sc, oh = Math.max(1, gh - ih), x1 = w * (s ? .36 : .3), x2 = w * (s ? .6 : .52), yT = base - gh, maxA = Math.max(...rs.map(x => x.area)), hallMax = w - x2 - 2, hw = Math.max(6, hallMax * r.area / maxA), px = x1 + (s ? 14 : 60), py = base + (s ? 62 : 58), b = L.breaks(st, r);
  const wh = Math.max(1, 24 * r.gpd / Math.max(1, ...rs.map(x => x.gpd))), wy = py - 14;
  let o = `<rect x="1" y="${base - r.facility * sc}" width="${x1 - 2}" height="${r.facility * sc}" fill="none" stroke="${c}" stroke-dasharray="4 4"/><rect x="0" y="${yT}" width="${x1}" height="${gh}" fill="${c}"/><path d="M${x1} ${yT}H${x2}V${yT + ih}H${x1}Z" fill="${c}"/>`;
  o += `<path d="M${x1} ${base - oh}C${x1 + 26} ${base - oh} ${px + 32 - oh / 2} ${base - oh} ${px + 32 + oh / 2} ${py - 46}H${px + 32 - oh / 2}C${px + 32 - oh / 2} ${base + 6} ${x1 + 14} ${base} ${x1} ${base}Z" fill="${c}" opacity=".55"/>`;
  for (let k = 1; k <= 3; k++) o += `<path class="run" d="M${s ? 118 : 130} ${yT + ih * k / 4}H${s ? x2 : x2 - 130}"/>`;
  o += `<rect x="${x2}" y="${y0}" width="${hw}" height="108" fill="#fff" stroke="${c}" stroke-width="2"/>`; const rows = 6, cols = Math.max(1, Math.floor((hw - 8) / 9)); for (let a = 0; a < rows; a++) for (let q = 0; q < cols; q++) o += `<rect x="${x2 + 6 + q * 9}" y="${y0 + 8 + a * 16.5}" width="6" height="11" fill="${c}"/>`;
  if (st.limits.grid !== null && st.limits.grid <= top * 1.001) { const ly = base - st.limits.grid * sc; o += `<path d="M0 ${ly}H${x1}" stroke="${b.grid ? "#b3001b" : "#14171a"}" stroke-width="2"/>` + T(0, ly - 7, `Grid limit ${n(st.limits.grid, 1)} MW`, "b", "start", b.grid ? "#b3001b" : ""); }
  o += `<path d="M0 ${wy}H${px + 4}" stroke="#0a7fc2" stroke-width="${wh}"/>` + plant(st.schemes[i].cooling, px, py, c);
  const inn = gh > 44; o += T(12, inn ? yT + 24 : base + 18, n(r.grid, 1) + " MW", inn ? "b w" : "b") + (inn ? T(12, yT + 42, "from the grid", "w") : "") + (ih > 30 && !s ? T(x2 - 12, yT + 24, n(r.itLoad, 1) + " MW to racks", "b w", "end") : "");
  o += T(0, wy - wh / 2 - 7, s ? n(r.gpd) + " gal/day" : n(r.gpd) + " gallons of water a day", "b", "start", b.water ? "#b3001b" : "#0769a3") + (b.water ? T(0, wy + wh / 2 + 17, `Over the ${n(st.limits.water)} permit`, "", "start", "#b3001b") : "");
  o += T(px + 76, py - 22, n(r.overhead, 1) + " MW", "b") + T(px + 76, py - 4, s ? "cooling, losses" : "to cooling and losses", "m") + (s ? T(w, H - 4, `${n(r.racks)} racks, ${n(r.area)} sq ft`, "", "end") : T(x2 + (px + 240 > x2 ? Math.max(0, px + 240 - x2) : 0), py - 22, `${n(r.racks)} racks`, "b") + T(x2 + (px + 240 > x2 ? Math.max(0, px + 240 - x2) : 0), py - 4, n(r.area) + " sq ft of hall", "m"));
  el.innerHTML = svg(w, H, o, `Concept ${L.IDS[i]}: ${n(r.grid, 1)} MW from the grid, ${n(r.itLoad, 1)} MW to racks, ${n(r.overhead, 1)} MW to cooling and losses, ${n(r.gpd)} gallons of water a day, ${n(r.area)} square feet of hall.`);
  $("f-" + i).innerHTML = `<b>${usd(r.npv)}</b><span>over ${n(st.shared.years)} years</span><b>${usd(r.capex)}</b><span>to build</span>`;
}
const fname = r => L.F[r.k].label + (r.only === null ? "" : `, ${L.IDS[r.only]} only`);
function gap(G) {
  const el = $("gap"), w = el.clientWidth || 900, s = w < 640, rows = G.rows.slice(0, 9), a = L.IDS[G.a], b = L.IDS[G.b]; const flips = G.rows.filter(r => r.flips).length;
  $("gapnote").textContent = !rows.length ? "Every range is set to zero, so nothing can move the answer." : `${a} is ${usd(G.gap)} cheaper than ${b}. Each bar moves one assumption across its range. ${flips ? `${flips} of them ${flips === 1 ? "is" : "are"} enough to put ${b} ahead on ${flips === 1 ? "its" : "their"} own.` : `None is enough to put ${b} ahead on its own.`}`;
  if (!rows.length) { el.innerHTML = ""; return; }
  const lx = s ? 0 : 270, lo = Math.min(0, ...rows.map(r => Math.min(r.lo, r.hi))), hi = Math.max(G.gap, ...rows.map(r => Math.max(r.lo, r.hi))), pad = s ? 4 : 64, X = v => lx + pad + (v - lo) / (hi - lo || 1) * (w - lx - pad * 2), rh = s ? 56 : 38, H = rows.length * rh + 54; let o = "";
  o += `<rect x="${lx}" y="26" width="${Math.max(0, X(0) - lx)}" height="${H - 30}" fill="${col(G.b)}" opacity=".12"/>` + T(X(0) - 8, 16, X(0) - lx > 100 ? `${b} is cheaper` : b, "b", "end", col(G.b)) + T(X(0) + 8, 16, `${a} is cheaper`, "b", "start", col(G.a));
  o += `<path d="M${X(0)} 24V${H - 4}" stroke="#14171a" stroke-width="2"/>`;
  rows.forEach((r, j) => { const y = 34 + j * rh + (s ? 20 : 4), p = Math.min(r.lo, r.hi), q = Math.max(r.lo, r.hi), f = L.F[r.k], tag = v => (v === r.lo ? "−" + n(st.range[r.k].lo, 1) : "+" + n(st.range[r.k].hi, 1)) + "%";
    o += T(s ? 0 : lx - 14, s ? y - 5 : y + 16, fname(r), r.flips ? "b" : "", s ? "start" : "end"); if (p < 0) o += `<rect x="${X(p)}" y="${y}" width="${X(Math.min(0, q)) - X(p)}" height="22" fill="${col(G.b)}"/>`; if (q > 0) o += `<rect x="${X(Math.max(0, p))}" y="${y}" width="${X(q) - X(Math.max(0, p))}" height="22" fill="${col(G.a)}"/>`;
    if (!s) o += T(X(p) - 6, y + 16, tag(p === r.lo ? r.lo : r.hi), "m", "end") + T(X(q) + 6, y + 16, tag(q === r.hi ? r.hi : r.lo), "m"); });
  o += `<path d="M${X(G.gap)} 26V${H - 22}" stroke="#14171a" stroke-dasharray="3 4"/>` + T(Math.min(X(G.gap), w - 40), H - 5, "Now " + usd(G.gap), "b", "middle");
  el.innerHTML = svg(w, H, o, `Gap in lifetime cost between ${a} and ${b}. ` + rows.map(r => `${fname(r)}: ${usd(r.lo)} to ${usd(r.hi)}`).join(". "));
}
let LX = null;
function lines() {
  const k = $("driver").value, f = L.F[k], v0 = st.shared[k], from = k === "temp" ? 20 : k === "util" ? 20 : Math.max(f.min, 0), to = k === "temp" ? 110 : k === "util" ? 100 : Math.min(f.max, (v0 || f.max / 10) * 3), el = $("lines"), w = el.clientWidth || 900, s = w < 640, H = s ? 290 : 360, N = 60;
  const pts = Array.from({length: N + 1}, (_, q) => { const v = from + (to - from) * q / N; return [v, L.evaluate(st, null, {[k]: v}).map(r => r.npv)]; }), all = pts.flatMap(p => p[1]), lo = Math.min(...all), hi = Math.max(...all), Lm = 64, Rm = s ? 28 : 200, X = v => Lm + (v - from) / (to - from) * (w - Lm - Rm), Y = v => 16 + (hi - v) / (hi - lo || 1) * (H - 62), un = f.unit.startsWith("$") ? "$" : "", tail = f.unit.startsWith("$") ? "" : f.unit.startsWith("%") ? "%" : " " + f.unit.split(" ")[0]; let o = "";
  const say = v => un + n(v, f.dp) + tail;
  for (let q = 0; q <= 4; q++) { const v = lo + (hi - lo) * q / 4; o += `<path d="M${Lm} ${Y(v)}H${w - Rm}" stroke="#c9cdcf"/>` + T(Lm - 8, Y(v) + 5, usd(v), "m", "end"); const u = from + (to - from) * q / 4; o += T(X(u), H - 22, say(u), "m", q === 0 ? "start" : q === 4 ? "end" : "middle"); }
  o += `<path d="M${X(v0)} 10V${H - 44}" stroke="#14171a" stroke-dasharray="3 4"/>` + T(X(v0), 8, "Now " + say(v0), "b", X(v0) > w - 130 ? "end" : "middle");
  const end = pts[N][1].map((v, i) => [Y(v), i]).sort((a, b) => a[0] - b[0]); for (let q = 1; q < 3; q++) if (end[q][0] - end[q - 1][0] < 19) end[q][0] = end[q - 1][0] + 19;
  for (let i = 0; i < 3; i++) o += `<polyline points="${pts.map(p => X(p[0]) + "," + Y(p[1][i])).join(" ")}" fill="none" stroke="${col(i)}" stroke-width="3" stroke-linejoin="round"/>`;
  end.forEach(([y, i]) => o += T(w - Rm + 8, y + 5, L.IDS[i] + (s ? "" : " " + st.schemes[i].name.slice(0, 22)), "b", "start", col(i)));
  const cr = L.crossovers(st, k, from, to); cr.forEach(x => { const y = Y(L.evaluate(st, null, {[k]: x.v})[x.to].npv); o += `<circle cx="${X(x.v)}" cy="${y}" r="7" fill="#fff" stroke="#14171a" stroke-width="2.5"/>`; });
  o += `<path id="cur" stroke="#14171a" stroke-width="1.5"/>`; el.innerHTML = svg(w, H, o, `Lifetime cost of each concept as ${f.label} runs from ${say(from)} to ${say(to)}.`);
  $("crossnote").textContent = cr.length ? cr.map(x => `${L.IDS[x.to]} becomes cheapest above ${say(x.v)}, and ${L.IDS[x.from]} below it.`).join(" ") : `No crossover: ${L.IDS[L.order(L.evaluate(st))[0]]} stays cheapest from ${say(from)} to ${say(to)}.`;
  $("tryl").textContent = "Try another value: " + f.label; LX = {k, from, to, X, H, say, v0}; if ($("try").value === "200" || !$("try").dataset.on) $("try").value = Math.round((v0 - from) / (to - from) * 400); tryAt();
}
function tryAt() { const q = LX, v = q.from + (q.to - q.from) * $("try").value / 400, rs = L.evaluate(st, null, {[q.k]: v}), o = L.order(rs); $("cur").setAttribute("d", `M${q.X(v)} 14V${q.H - 44}`); $("try").setAttribute("aria-valuetext", q.say(v)); $("tryout").textContent = `At ${q.say(v)}: ` + o.map(i => `${L.IDS[i]} ${usd(rs[i].npv)}`).join(", ") + "."; }
$("lines").addEventListener("pointermove", e => { const r = $("lines").getBoundingClientRect(), a = LX.X(LX.from), b = LX.X(LX.to); $("try").value = (e.clientX - r.left - a) / (b - a) * 400; tryAt(); });
function odds() {
  const el = $("dist"), w = el.clientWidth || 900, s = w < 640, lo = Math.min(...mc.schemes.map(x => x.min)), hi = Math.max(...mc.schemes.map(x => x.max)), lx = s ? 0 : 60, X = v => lx + 8 + (v - lo) / (hi - lo || 1) * (w - lx - 16), rh = s ? 118 : 104, H = rh * 3 + 34, B = 60; let o = "", mx = 1;
  const bins = mc.schemes.map(x => { const b = new Array(B).fill(0); for (const v of x.sorted) b[Math.min(B - 1, Math.floor((v - lo) / (hi - lo || 1) * B))]++; mx = Math.max(mx, ...b); return b; });
  for (let q = 0; q <= 4; q++) { const v = lo + (hi - lo) * q / 4; o += `<path d="M${X(v)} 0V${H - 26}" stroke="#dfe2e2"/>` + T(X(v), H - 6, usd(v), "m", q === 0 ? "start" : q === 4 ? "end" : "middle"); }
  mc.schemes.forEach((x, i) => { const y = rh * i + 74, bw = (X(hi) - X(lo)) / B; o += bins[i].map((c, q) => c ? `<rect x="${X(lo) + q * bw}" y="${y - c / mx * 62}" width="${Math.max(1, bw - 1)}" height="${c / mx * 62}" fill="${col(i)}"/>` : "").join("") + `<path d="M${X(x.p10)} ${y + 9}H${X(x.p90)}" stroke="${col(i)}" stroke-width="5"/><path d="M${X(x.p50)} ${y + 2}V${y + 16}" stroke="#14171a" stroke-width="3"/>` + `<rect x="${s ? 0 : 6}" y="${y - (s ? 60 : 34)}" width="26" height="26" fill="${col(i)}"/>` + T((s ? 0 : 6) + 13, y - (s ? 60 : 34) + 19, L.IDS[i], "b w", "middle") + T(s ? w : Math.min(X(x.p90) + 10, w - 190), y + (s ? 29 : 14), `${usd(x.p10)} to ${usd(x.p90)}`, "b", s ? "end" : "start"); });
  el.innerHTML = svg(w, H, o, "Spread of lifetime cost. " + mc.schemes.map((x, i) => `${L.IDS[i]}: 80% of runs from ${usd(x.p10)} to ${usd(x.p90)}, middle ${usd(x.p50)}`).join(". "));
  $("mcnote").textContent = `${n(mc.runs)} what-if runs draw every assumption from its range at once. The bar under each shape holds the middle 80% of runs, and the tick is the midpoint.`;
  $("breach").innerHTML = mc.schemes.map((x, i) => { const a = []; if (st.limits.grid !== null) a.push(`the grid limit in ${pct(x.overGrid)} of runs`); if (st.limits.water !== null) a.push(`the water permit in ${pct(x.overWater)}`); return a.length ? `<p>${key(i)}Goes over ${a.join(" and ")}.</p>` : ""; }).join("");
  $("share").innerHTML = [0, 1, 2].filter(i => mc.wins[i] > 0).map(i => `<div data-css="background:${col(i)};flex:${mc.wins[i]} 1 0">${mc.wins[i] > .07 ? L.IDS[i] + " " + pct(mc.wins[i]) : ""}</div>`).join(""); $("sharenote").textContent = `How often each concept came out cheapest in ${n(mc.runs)} what-if runs: ` + [0, 1, 2].map(i => `${L.IDS[i]} ${pct(mc.wins[i])}`).join(", ") + "."; css();
}
function trace(i) { const p = L.resolve(st, i), r = L.calc(p), m = v => fx(v, 2), auto = k => st.schemes[i].v[k] === null;
  return [["IT load", `${n(p.itMW, 2)} MW × ${n(p.util, 1)}%`, n(r.itLoad, 2) + " MW"], ["PUE", auto("pue") ? `Campus Builder curve for ${L.COOLING[p.cooling].name.toLowerCase()} cooling at ${n(p.temp, 1)} °F` : "Entered by you", fx(p.pue, 2)], ["Grid draw", `${n(r.itLoad, 2)} MW × ${fx(p.pue, 2)}`, n(r.grid, 2) + " MW"], ["Grid capacity needed", `${n(p.itMW, 2)} MW × ${fx(p.pue, 2)}, with every rack at full load`, n(r.facility, 2) + " MW"], ["Generators", `${n(r.facility, 2)} MW × 1.15 reserve ÷ 2.75 MW each, rounded up`, n(r.gens)], ["Energy", `${n(r.grid, 2)} MW × 8,760 hours`, n(r.mwh) + " MWh a year"], ["Water", `${n(r.itLoad, 2)} MW × ${n(p.wgal)} gal/day per MW`, n(r.gpd) + " gal/day"], ["Water per kWh of IT", `${n(r.gpd)} × 3.785 L ÷ (${n(r.itLoad, 2)} MW × 24,000)`, fx(r.wue, 2) + " L/kWh"], ["Racks", `${n(p.itMW * 1000)} kW ÷ ${n(p.rackKW, 1)} kW, rounded up`, n(r.racks)], ["Hall floor", `${n(r.racks)} racks × ${n(p.sfRack, 1)} sq ft`, n(r.area) + " sq ft"], ["Electrical plant", `${n(p.itMW * 1000)} kW × $${n(p.elec)}`, usd(r.cElec)], ["Cooling plant", `${n(p.itMW * 1000)} kW × $${n(p.cool)}`, usd(r.cCool)], ["Building", `${n(r.area)} sq ft × $${n(p.shell)}`, usd(r.cShell)], ["Contingency", `${n(p.cont, 1)}% of the three lines above`, usd(r.cCont)], ["Capital cost", "Sum of the four lines above", usd(r.capex), 1],
    ["Electricity, year 1", `${n(r.mwh)} MWh × 1,000 × $${n(p.rate, 4)}`, usd(r.energy)], ["Demand charge, year 1", `${n(r.grid, 2)} MW × 1,000 × $${n(p.demand, 2)} × 12 months`, usd(r.demand)], ["Water, year 1", `${n(r.gpd)} × 365 ÷ 1,000 × $${n(p.water, 2)}`, usd(r.water)], ["Upkeep, year 1", `${n(p.itMW * 1000)} kW × $${n(p.om)}`, usd(r.om)], ["Power in today's money", `First-year electricity and demand × ${m(r.fE)} (${n(p.esc, 1)}% growth, ${n(p.disc, 1)}% discount, ${n(p.years)} years)`, usd((r.energy + r.demand) * r.fE)], ["Water and upkeep in today's money", `First-year water and upkeep × ${m(r.fO)} (${n(p.infl, 1)}% growth)`, usd((r.water + r.om) * r.fO)], ["Lifetime cost", "Capital cost plus the two lines above", usd(r.npv), 1], ["Level cost", `Lifetime cost ÷ ${m(r.fL)} ÷ ${n(p.itMW * 1000)} kW ÷ 12 months`, "$" + n(r.unit) + " per kW a month"], ["Carbon", `${n(r.mwh)} MWh × ${n(p.carbon, 3)} t per MWh`, n(r.co2) + " t a year"]]; }
function draw() {
  const rs = L.evaluate(st), o = L.order(rs), a = o[0], b = o[1], G = L.gaps(st), sc = L.scores(st, rs), br = rs.map(r => L.breaks(st, r));
  document.querySelector(".dl").style.setProperty("--lead", col(a)); $("headline").textContent = st.schemes[a].name + (rs[b].npv - rs[a].npv < rs[a].npv * .003 ? " lead by a hair" : " cost least");
  const why = [`${L.IDS[a]} costs ${usd(rs[a].npv)} over ${n(st.shared.years)} years, ${usd(rs[b].npv - rs[a].npv)} less than ${L.IDS[b]}.`], over = [0, 1, 2].filter(i => br[i].grid || br[i].water); if (over.includes(a)) why.push(`But it goes over your ${br[a].grid ? "grid limit" : "water permit"}, so it can't be built as entered.`); else if (over.length) why.push(`${list(over.map(i => L.IDS[i]))} ${over.length > 1 ? "go" : "goes"} over a site limit.`);
  if (sc.total[0] !== null) { const w = [0, 1, 2].sort((x, y) => sc.total[y] - sc.total[x])[0]; why.push(w === a ? "It also scores best on your priorities." : `${L.IDS[w]} scores best on your priorities${over.includes(w) ? ", even with that problem" : ""}.`); } $("why").textContent = why.join(" ");
  const tp = L.tips(st).slice(0, 3); $("tips").innerHTML = `<h2>${tp.length ? "Smallest changes that flip it to " + L.IDS[b] : "Hard to flip"}</h2>` + (tp.length ? tp.map(x => `<p><b>${x.pct < 0 ? "−" : "+"}${fx(Math.max(.1, Math.abs(x.pct)), Math.abs(x.pct) < 9.95 ? 1 : 0)}%</b><span>${L.F[x.k].label}${L.F[x.k].group === "Capital cost" ? " cost" : ""}${x.only === null ? "" : ` for ${L.IDS[x.only]}`}</span></p>`).join("") : `<p><span>No single assumption puts ${L.IDS[b]} ahead, even moved by 60%.</span></p>`);
  $("ticker").innerHTML = rs.map((r, i) => `<span><i data-css="background:${col(i)}">${L.IDS[i]}</i>${usd(r.npv)}</span>`).join("");
  for (const k of L.AUTO) st.schemes.forEach((s, i) => $(`v-${k}-${i}`).placeholder = n(L.resolve(st, i)[k], L.F[k].dp));
  for (const f of L.FIELDS) $("n-" + f.k).hidden = ["Example value", "Campus Builder model"].includes(st.basis[f.k].src);
  const ex = L.FIELDS.filter(f => st.basis[f.k].src === "Example value").length; $("ready").textContent = (ex ? `${ex} of ${L.FIELDS.length} are still made-up example values. Replace them and say where each new number came from before you rely on the result.` : "Every assumption has a source other than the example.") + " Leave PUE or water blank to use the Campus Builder model.";
  st.schemes.forEach((s, i) => { strip(i, rs); $("bn-" + i).innerHTML = key(i) + esc(s.name); });
  $("mh").innerHTML = "<div></div>" + st.schemes.map((s, i) => `<div>${key(i)}${esc(s.name)}</div>`).join("") + "<div>How much it matters</div>";
  L.CRITERIA.forEach((c, j) => { rs.forEach((r, i) => { const x = (c.k === "facility" && br[i].grid) || (c.k === "gpd" && br[i].water); $(`m-${c.k}-${i}`).innerHTML = `<div class="v">${unitOf(c.k, r[c.k])}${x ? "<em>Over limit</em>" : ""}</div><div class="meter" role="img" aria-label="Score ${n(sc.cells[j][i])} of 100"><i data-css="width:${sc.cells[j][i]}%;background:${col(i)}"></i></div>`; }); $("wl-" + c.k).textContent = st.weights[c.k]; });
  sc.total.forEach((t, i) => $("t-" + i).textContent = t === null ? "–" : n(t)); $("tn").textContent = sc.total[0] === null ? "Every weight is zero." : "";
  gap(G); lines(); steps(); $("undo").disabled = !past.length; $("redo").disabled = !next.length; clearTimeout(mcT); const run = () => { mc = L.simulate(st); odds(); }; if (mc) mcT = setTimeout(run, 140); else run(); css();
}
function steps() { document.querySelectorAll("#wtabs button").forEach((b, i) => b.setAttribute("aria-pressed", i === working)); $("steps").innerHTML = trace(working).map(([a, b, c, t]) => `<div class="step${t ? " t" : ""}"><b>${a}</b><span>${esc(b)}</span><b>${c}</b></div>`).join(""); }

// ---------- files
async function deliver(filename, data, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type})); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("Saved " + filename); }
const slug = () => st.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "study";
function ask(title, html, yes) { $("dt").textContent = title; $("db").innerHTML = html; $("dy").textContent = yes; const d = $("dlg"); d.returnValue = ""; d.showModal(); return new Promise(r => d.addEventListener("close", () => r(d.returnValue === "yes"), {once: true})); }
async function openFile(file) {
  if (!file) return; try { if (file.size > 4e6) throw new Error("That file is too big to be a study."); let raw; try { raw = JSON.parse(await file.text()); } catch { throw new Error("That file isn't readable JSON. Nothing changed."); }
    const kind = L.detect(raw); if (!kind) throw new Error("That isn't a Decision Lab study, an Engineering Brief or a Campus Builder project. Nothing changed.");
    if (kind === "study") { const s = L.validate(raw); change(() => { st = s; }); fill(); draw(); return toast("Opened " + s.name); }
    const m = kind === "brief" ? L.readBrief(raw) : L.readCampus(raw), opts = st.schemes.map((s, i) => `<option value="${i}">${L.IDS[i]}: ${esc(s.name)}</option>`).join(""), say = (k, v) => v === null ? "Campus Builder model" : n(v, 4) + " " + L.F[k].unit;
    const rows = Object.entries(m.shared).map(([k, v]) => `<tr><th>${L.F[k].label}</th><td>${say(k, st.shared[k])}</td><td>${say(k, v)}</td><td>All three</td></tr>`).join("") + Object.entries(m.scheme).map(([k, v]) => `<tr><th>${L.F[k].label}</th><td></td><td>${say(k, v)}</td><td>This one</td></tr>`).join("") + (m.cooling ? `<tr><th>Cooling</th><td></td><td>${L.COOLING[m.cooling].name}</td><td>This one</td></tr>` : "");
    if (await ask("Use " + m.title + "?", `<label><b>Put it in concept</b><select id="into">${opts}</select></label><table><tr><th></th><th>Now</th><th>New</th><th>Applies to</th></tr>${rows}</table>`, "Apply")) { const s = L.applyImport(st, m, +$("into").value); change(() => { st = s; }); fill(); draw(); toast("Applied. Undo brings back what you had."); }
  } catch (e) { toast(e.message); } finally { $("open").value = ""; } }
$("open").onchange = e => openFile(e.target.files[0]); addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => { e.preventDefault(); openFile(e.dataTransfer.files[0]); });
$("save").onclick = () => deliver(slug() + ".json", JSON.stringify(st, null, 1), "application/json");
document.addEventListener("click", e => { const d = e.target.dataset; if (d?.brief) deliver(`${slug()}-${L.IDS[d.brief].toLowerCase()}-brief.json`, JSON.stringify(L.toBrief(st, +d.brief), null, 1), "application/json"); if (d?.t) { working = +d.t; steps(); } });
$("pdf").onclick = async () => { const b = $("pdf"); b.disabled = true; b.textContent = "Making the PDF"; try { if (!window.jspdf) await new Promise((r, j) => { const s = document.createElement("script"); s.src = "/static/js/jspdf-2.5.2.umd.min.js"; s.onload = r; s.onerror = j; document.head.append(s); }); await deliver(slug() + "-dossier.pdf", await Dossier.make(st, {usd, n, fx, pct, unitOf, trace, COL}), "application/pdf"); } catch (e) { console.error(e); toast("The PDF couldn't be made. Your study is safe."); } b.disabled = false; b.textContent = "Make PDF dossier"; };
$("more").onclick = () => { const on = $("tab").classList.toggle("full"); $("more").setAttribute("aria-expanded", on); $("more").textContent = on ? "Hide ranges and sources" : "Show ranges and sources"; };
$("undo").onclick = () => travel(past, next); $("redo").onclick = () => travel(next, past);
$("reset").onclick = async () => { if (await ask("Start again from the example?", "<p>This replaces your current study. You can undo it.</p>", "Start again")) { change(() => { st = L.defaults(); }); fill(); draw(); } };
const siteBar = document.getElementById("odc-busbar"), fit = () => { const r = siteBar?.getBoundingClientRect(), fixed = siteBar && /sticky|fixed/.test(getComputedStyle(siteBar).position); document.documentElement.style.setProperty("--dl-top", (fixed ? Math.round(r.height) : 0) + "px"); };
fit(); if (siteBar && window.ResizeObserver) new ResizeObserver(fit).observe(siteBar);
let W = innerWidth, rt; addEventListener("resize", () => { if (innerWidth === W) return; W = innerWidth; clearTimeout(rt); rt = setTimeout(draw, 100); });
fill(); draw(); document.fonts?.ready.then(() => draw());
}
