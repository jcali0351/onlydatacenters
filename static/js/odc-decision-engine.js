// ODC Matrix · Engineering Decision Lab: calculation engine.
// Pure functions, no page access. Same inputs and seed always give the same results.
// PUE, water and generator formulas match Campus Builder's computeSpecs (cms/campus3d.js).
(function (root) {
"use strict";
const FORMAT = "odc-matrix-decision-lab", VERSION = 1, RUNS = 2000, IDS = ["A", "B", "C"];
const COOLING = {
  evap: {name: "Evaporative", pue: t => 1.14 + t * 0.09, water: f => 1800 + Math.max(0, f - 30) * 160},
  air: {name: "Dry air", pue: t => 1.21 + t * 0.14, water: () => 25},
  liquid: {name: "Direct liquid", pue: t => 1.09 + t * 0.04, water: f => 280 + Math.max(0, f - 45) * 28}
};
// k, label, unit, scope, min, max, decimals, group
const FIELDS = [
  ["itMW", "IT capacity", "MW", "shared", 0.1, 5000, 1, "Load"],
  ["util", "Average IT load", "% of capacity", "shared", 1, 100, 0, "Load"],
  ["temp", "Outdoor temperature", "°F", "shared", 20, 110, 0, "Load"],
  ["rackKW", "Rack density", "kW per rack", "scheme", 1, 1000, 0, "Design"],
  ["pue", "PUE", "ratio", "scheme", 1, 3, 2, "Design"],
  ["wgal", "Site water", "gal/day per loaded MW", "scheme", 0, 50000, 0, "Design"],
  ["sfRack", "Hall floor area", "sq ft per rack", "scheme", 5, 500, 0, "Design"],
  ["elec", "Electrical plant", "$ per kW of IT", "scheme", 0, 50000, 0, "Capital cost"],
  ["cool", "Cooling plant", "$ per kW of IT", "scheme", 0, 50000, 0, "Capital cost"],
  ["shell", "Building", "$ per sq ft", "shared", 0, 10000, 0, "Capital cost"],
  ["cont", "Contingency", "% of capital", "shared", 0, 100, 0, "Capital cost"],
  ["rate", "Electricity", "$ per kWh", "shared", 0, 2, 3, "Running cost"],
  ["demand", "Demand charge", "$ per kW-month", "shared", 0, 200, 2, "Running cost"],
  ["water", "Water and sewer", "$ per 1,000 gal", "shared", 0, 500, 2, "Running cost"],
  ["om", "Operations and upkeep", "$ per kW of IT per year", "scheme", 0, 5000, 0, "Running cost"],
  ["esc", "Electricity price growth", "% per year", "shared", 0, 30, 1, "Finance"],
  ["infl", "Other cost growth", "% per year", "shared", 0, 30, 1, "Finance"],
  ["disc", "Discount rate", "% per year", "shared", 0, 40, 1, "Finance"],
  ["years", "Study period", "years", "shared", 1, 40, 0, "Finance"],
  ["carbon", "Grid carbon", "kg CO2 per kWh", "shared", 0, 2, 3, "Finance"]
].map(([k, label, unit, scope, min, max, dp, group]) => ({k, label, unit, scope, min, max, dp, group}));
const F = Object.fromEntries(FIELDS.map(f => [f.k, f]));
const AUTO = ["pue", "wgal"]; // null means "use the Campus Builder model"
const BASES = ["Example value", "Campus Builder model", "Engineering Brief", "Vendor quote", "Utility tariff", "Permit or filing", "Measured", "Our estimate"];
const CRITERIA = [
  ["npv", "Lifetime cost", "present value"], ["capex", "Capital cost", "before IT hardware"], ["facility", "Grid capacity", "at full IT load"],
  ["gpd", "Water", "at average load"], ["co2", "Carbon", "per year"], ["area", "Hall floor area", "racks only"]
].map(([k, label, note]) => ({k, label, note}));

function defaults() {
  const R = (lo, hi) => ({lo, hi});
  return {
    format: FORMAT, version: VERSION, name: "Example: 100 MW campus, three cooling concepts", seed: 20261230,
    shared: {itMW: 100, util: 80, temp: 58, shell: 420, cont: 10, rate: 0.072, demand: 11, water: 6.5, esc: 2.5, infl: 2.5, disc: 8, years: 15, carbon: 0.37},
    schemes: [
      {name: "Evaporative halls", cooling: "evap", v: {rackKW: 17, pue: null, wgal: null, sfRack: 32, elec: 5200, cool: 1500, om: 150}},
      {name: "Dry-air halls", cooling: "air", v: {rackKW: 17, pue: null, wgal: null, sfRack: 32, elec: 5400, cool: 1900, om: 130}},
      {name: "Direct-liquid halls", cooling: "liquid", v: {rackKW: 120, pue: null, wgal: null, sfRack: 60, elec: 5000, cool: 2300, om: 165}}
    ],
    range: {itMW: R(0, 0), util: R(20, 15), temp: R(10, 15), rackKW: R(15, 20), pue: R(15, 25), wgal: R(20, 30), sfRack: R(10, 20), elec: R(8, 12), cool: R(12, 20), shell: R(15, 25), cont: R(0, 0), rate: R(20, 35), demand: R(15, 30), water: R(15, 60), om: R(15, 20), esc: R(50, 60), infl: R(30, 40), disc: R(15, 15), years: R(0, 0), carbon: R(40, 5)},
    basis: Object.fromEntries(FIELDS.map(f => [f.k, {src: AUTO.includes(f.k) ? "Campus Builder model" : "Example value", note: ""}])),
    limits: {grid: 125, water: 550000}, weights: {npv: 5, capex: 2, facility: 3, gpd: 3, co2: 1, area: 1}
  };
}
const num = (v, min, max) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const text = (v, n) => typeof v === "string" && v.length <= n && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
// Rebuilds a study from untrusted JSON. Unknown keys are dropped, bad values name the field.
function validate(raw) {
  const bad = m => { throw new Error(m); };
  if (!raw || raw.format !== FORMAT || raw.version !== VERSION) bad("This is not a Decision Lab study, version 1.");
  if (!text(raw.name, 120) || !raw.name.trim()) bad("The study needs a name.");
  if (!Array.isArray(raw.schemes) || raw.schemes.length !== 3) bad("A study needs exactly three concepts.");
  const out = {format: FORMAT, version: VERSION, name: raw.name.trim(), seed: Number.isInteger(raw.seed) && num(raw.seed, 0, 4294967295) ? raw.seed : 1, shared: {}, schemes: [], range: {}, basis: {}, limits: {}, weights: {}};
  for (const f of FIELDS) {
    if (f.scope === "shared" && !num(out.shared[f.k] = raw.shared?.[f.k], f.min, f.max)) bad(`${f.label} must be from ${f.min} to ${f.max}.`);
    const r = raw.range?.[f.k]; if (!r || !num(r.lo, 0, 95) || !num(r.hi, 0, 500)) bad(`${f.label}: the range must be 0–95% down and 0–500% up.`);
    out.range[f.k] = {lo: r.lo, hi: r.hi};
    const b = raw.basis?.[f.k]; out.basis[f.k] = {src: BASES.includes(b?.src) ? b.src : "Example value", note: text(b?.note, 240) ? b.note : ""};
  }
  if (!Number.isInteger(out.shared.years)) bad("Study period must be whole years.");
  raw.schemes.forEach((s, i) => {
    if (!text(s?.name, 60) || !s.name.trim() || !Object.hasOwn(COOLING, s.cooling)) bad(`Concept ${IDS[i]} needs a name and a cooling type.`);
    const v = {};
    for (const f of FIELDS) if (f.scope === "scheme") { v[f.k] = s.v?.[f.k] ?? null; if (!(AUTO.includes(f.k) && v[f.k] === null) && !num(v[f.k], f.min, f.max)) bad(`Concept ${IDS[i]}: ${f.label} must be from ${f.min} to ${f.max}.`); }
    out.schemes.push({name: s.name.trim(), cooling: s.cooling, v});
  });
  for (const [k, max] of [["grid", 1e5], ["water", 1e9]]) { const v = raw.limits?.[k] ?? null; if (v !== null && !num(v, 0, max)) bad("Site limits must be positive numbers or blank."); out.limits[k] = v; }
  for (const c of CRITERIA) { const w = raw.weights?.[c.k]; if (!num(w, 0, 5)) bad(`The weight for ${c.label} must be from 0 to 5.`); out.weights[c.k] = w; }
  return out;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Move one value by a factor. PUE moves its overhead (the part above 1), so it can never fall below 1.
const shift = (k, v, f) => clamp(k === "pue" ? 1 + (v - 1) * f : v * f, F[k].min, F[k].max);
// Plain numbers for one concept. factor(k) is an optional multiplier, set(k) an optional replacement.
function resolve(st, i, factor, set) {
  const s = st.schemes[i], o = {cooling: s.cooling};
  for (const f of FIELDS) if (f.scope === "shared") { let v = set?.[f.k] ?? st.shared[f.k]; if (factor) v = shift(f.k, v, factor(f.k, i)); o[f.k] = v; }
  const c = COOLING[s.cooling], t = (o.temp - 50) / 60;
  for (const f of FIELDS) if (f.scope === "scheme") {
    let v = s.v[f.k];
    if (v === null) v = f.k === "pue" ? +c.pue(t).toFixed(2) : c.water(o.temp);
    if (factor) v = shift(f.k, v, factor(f.k, i));
    o[f.k] = v;
  }
  return o;
}
// Present value of 1 paid at each year end, growing at g, discounted at d, for n years.
const pvf = (g, d, n) => Math.abs(d - g) < 1e-9 ? n / (1 + d) : (1 - Math.pow((1 + g) / (1 + d), n)) / (d - g);
function calc(p) {
  const kW = p.itMW * 1000, itLoad = p.itMW * p.util / 100, facility = p.itMW * p.pue, grid = itLoad * p.pue;
  const mwh = grid * 8760, gpd = itLoad * p.wgal, racks = Math.ceil(+(kW / p.rackKW).toFixed(6)), area = racks * p.sfRack;
  const cElec = kW * p.elec, cCool = kW * p.cool, cShell = area * p.shell, cCont = (cElec + cCool + cShell) * p.cont / 100, capex = cElec + cCool + cShell + cCont;
  const energy = mwh * 1000 * p.rate, demand = grid * 1000 * p.demand * 12, water = gpd * 365 / 1000 * p.water, om = kW * p.om, opex = energy + demand + water + om;
  const fE = pvf(p.esc / 100, p.disc / 100, p.years), fO = pvf(p.infl / 100, p.disc / 100, p.years), fL = pvf(0, p.disc / 100, p.years);
  const npv = capex + (energy + demand) * fE + (water + om) * fO;
  return {itLoad, facility, grid, overhead: grid - itLoad, mwh, gpd, wue: mwh ? gpd * 3.785411784 / (itLoad * 24000) : 0, racks, area, gens: Math.max(2, Math.ceil(facility * 1.15 / 2.75)),
    cElec, cCool, cShell, cCont, capex, energy, demand, water, om, opex, fE, fO, fL, npv, unit: npv / fL / kW / 12, co2: mwh * p.carbon};
}
const evaluate = (st, factor, set) => IDS.map((_, i) => calc(resolve(st, i, factor, set)));
const order = (rs, k = "npv") => IDS.map((_, i) => i).sort((a, b) => rs[a][k] - rs[b][k] || a - b);
const breaks = (st, r) => ({grid: st.limits.grid !== null && r.facility > st.limits.grid + 1e-9, water: st.limits.water !== null && r.gpd > st.limits.water + 1e-9});
// 100 = best of the three. 50 = needs twice as much as the best.
function scores(st, rs) {
  const total = CRITERIA.reduce((n, c) => n + st.weights[c.k], 0);
  const cells = CRITERIA.map(c => { const best = Math.min(...rs.map(r => r[c.k])); return rs.map(r => r[c.k] <= best ? 100 : best <= 0 ? 0 : best / r[c.k] * 100); });
  return {cells, total: IDS.map((_, i) => total ? CRITERIA.reduce((n, c, j) => n + cells[j][i] * st.weights[c.k], 0) / total : null)};
}
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Triangular draw between 1-lo and 1+hi, most likely at 1.
function tri(u, lo, hi) { const a = 1 - lo / 100, b = 1 + hi / 100; if (b - a < 1e-12) return 1; const c = (1 - a) / (b - a); return u < c ? a + Math.sqrt(u * (b - a) * (1 - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - 1)); }
const quant = (sorted, q) => { const x = (sorted.length - 1) * q, i = Math.floor(x); return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (x - i); };
// Shared assumptions get one draw per run for all three concepts. Concept values are drawn separately.
function simulate(st, runs = RUNS) {
  const r = rng(st.seed), wins = [0, 0, 0], over = IDS.map(() => ({grid: 0, water: 0})), all = IDS.map(() => new Float64Array(runs));
  for (let n = 0; n < runs; n++) {
    const d = {}; for (const f of FIELDS) for (let i = 0; i < (f.scope === "shared" ? 1 : 3); i++) d[f.k + i] = tri(r(), st.range[f.k].lo, st.range[f.k].hi);
    const rs = evaluate(st, (k, i) => d[k + (F[k].scope === "shared" ? 0 : i)]);
    wins[order(rs)[0]]++; rs.forEach((x, i) => { all[i][n] = x.npv; const b = breaks(st, x); if (b.grid) over[i].grid++; if (b.water) over[i].water++; });
  }
  return {runs, wins: wins.map(w => w / runs), schemes: all.map((a, i) => { const s = a.slice().sort(); return {p10: quant(s, .1), p50: quant(s, .5), p90: quant(s, .9), min: s[0], max: s[runs - 1], sorted: s, overGrid: over[i].grid / runs, overWater: over[i].water / runs}; })};
}
// How the lifetime-cost gap between the cheapest two moves when one assumption moves. Below zero, the order flips.
function gaps(st) {
  const base = evaluate(st), [a, b] = order(base), rows = [];
  for (const f of FIELDS) for (const only of f.scope === "shared" ? [null] : [a, b]) {
    const r = st.range[f.k]; if (!r.lo && !r.hi) continue;
    const g = m => { const x = evaluate(st, (k, i) => k === f.k && (only === null || only === i) ? m : 1); return x[b].npv - x[a].npv; };
    const lo = g(1 - r.lo / 100), hi = g(1 + r.hi / 100); rows.push({k: f.k, only, lo, hi, spread: Math.abs(hi - lo), flips: Math.min(lo, hi) < 0});
  }
  return {a, b, gap: base[b].npv - base[a].npv, rows: rows.sort((x, y) => y.spread - x.spread)};
}
// The smallest single change, in percent, that hands first place to the runner-up. Looks up to 60% either way.
function tips(st) {
  const base = evaluate(st), [a, b] = order(base), out = [];
  for (const f of FIELDS) { if (f.k === "years" || f.k === "itMW" || f.k === "cont") continue; for (const only of f.scope === "shared" ? [null] : [a, b]) for (const dir of [-1, 1]) {
    const g = x => { const r = evaluate(st, (k, i) => k === f.k && (only === null || only === i) ? 1 + dir * x : 1); return r[b].npv - r[a].npv; };
    if (g(.6) >= 0) continue; let lo = 0, hi = .6; for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2; if (g(m) >= 0) lo = m; else hi = m; } out.push({k: f.k, only, pct: dir * hi * 100, to: b});
  } }
  return out.sort((x, y) => Math.abs(x.pct) - Math.abs(y.pct));
}
// Values of one shared assumption at which a different concept becomes cheapest.
function crossovers(st, k, from, to, steps = 160) {
  const lead = v => order(evaluate(st, null, {[k]: v}))[0], out = []; let p = from, q = lead(from);
  for (let i = 1; i <= steps; i++) { const v = from + (to - from) * i / steps, l = lead(v); if (l !== q) { let a = p, b = v; for (let n = 0; n < 40; n++) { const m = (a + b) / 2; if (lead(m) === q) a = m; else b = m; } out.push({v: (a + b) / 2, from: q, to: lead(b)}); q = l; } p = v; }
  return out;
}
// ---------- links to the other ODC Matrix tools
function detect(raw) {
  if (raw?.format === FORMAT) return "study";
  if (raw?.format === "odc-matrix-engineering-brief") return "brief";
  if (raw?.version === 2 && raw.design && typeof raw.design === "object") return "campus";
  return null;
}
// Returns a list of proposed changes; nothing is applied until the person agrees.
function readBrief(raw) {
  const i = raw?.inputs; if (raw?.version !== 1 || !i || !Number.isInteger(i.racks) || !num(i.racks, 1, 1e5) || !num(i.rack_kw, 1, 1000) || !num(i.utilization, 1, 100) || !num(i.pue, 1, 3)) throw new Error("This Engineering Brief has values the Lab can't use.");
  return {src: "Engineering Brief", title: text(raw.name, 80) ? raw.name : "Engineering Brief", shared: {itMW: i.racks * i.rack_kw / 1000, util: i.utilization}, scheme: {rackKW: i.rack_kw, pue: i.pue}};
}
function readCampus(raw) {
  const d = raw?.design; if (!d || !num(d.mw, .1, 5000) || !Object.hasOwn(COOLING, d.cooling) || !num(d.temp, 20, 110) || !num(d.load, 1, 100)) throw new Error("This Campus Builder project has values the Lab can't use.");
  const pue = +COOLING[d.cooling].pue((d.temp - 50) / 60).toFixed(2), shared = {itMW: d.basis === "grid" ? d.mw / pue : d.mw, util: d.load, temp: d.temp};
  if (num(d.rate, 0, 200)) shared.rate = d.rate / 100;
  return {src: "Campus Builder model", title: "Campus Builder project", shared, cooling: d.cooling, scheme: {pue: null, wgal: null}};
}
function applyImport(st, m, i) {
  const o = structuredClone(st), s = o.schemes[i];
  Object.assign(o.shared, m.shared); Object.assign(s.v, m.scheme); if (m.cooling) s.cooling = m.cooling;
  for (const k of [...Object.keys(m.shared), ...Object.keys(m.scheme)]) o.basis[k] = {src: m.src, note: `${m.title}, concept ${IDS[i]}`.slice(0, 240)};
  return validate(o);
}
function toBrief(st, i) {
  const p = resolve(st, i), r = calc(p), s = st.schemes[i];
  return {format: "odc-matrix-engineering-brief", version: 1, name: `${IDS[i]}: ${s.name}`.slice(0, 80), inputs: {racks: r.racks, rack_kw: +(p.itMW * 1000 / r.racks).toFixed(6), utilization: p.util, pue: p.pue, delta_k: 10},
    notes: `From Decision Lab study "${st.name}", concept ${IDS[i]}. Water temperature rise is the Brief's default, not a Lab input.`.slice(0, 2000), reviewed: [], dock: null, rackStudy: null};
}
const api = {FORMAT, VERSION, RUNS, IDS, COOLING, FIELDS, F, AUTO, BASES, CRITERIA, defaults, validate, resolve, calc, pvf, evaluate, order, breaks, scores, simulate, tri, gaps, tips, crossovers, detect, readBrief, readCampus, applyImport, toBrief};
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Lab = api;
})(typeof self !== "undefined" ? self : this);
