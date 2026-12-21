/* ===================== ONLY DATA CENTERS (styles: cms/dc.css at the end of style.css) =====================
   Blocks, found by class (the CMS strips data- attributes from custom HTML):
     .dc-stats      headline numbers (summary.json)
     .dc-map        the world map of every site; filters by search, country, state or region, company, AI campuses, status
     .dc-dir        the directory: searchable, sortable table of every site; filters and sort stay in the URL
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
  // Add to shortlist. The facility record head gets its button from compare.js on dc:record; do not add another there.
  function slText(on) {
    const key = on ? "shortlist.in" : "shortlist.add";
    const en = on ? "In your shortlist" : "Add to shortlist";
    try {
      if (typeof window.dcT === "function") {
        const byKey = window.dcT(key);
        if (byKey && byKey !== key) return byKey;
        const byEn = window.dcT(en);
        if (byEn && byEn !== en) return byEn;
      }
    } catch (e) {}
    return en;
  }
  function slHtml(id, name, cc) {
    if (!window.ODCShortlist || !id) return "";
    const on = !!window.ODCShortlist.has(id);
    let attrs = ' type="button" class="dc-slbtn' + (on ? " on" : "") + '" data-sl="' + esc(id) + '" data-sl-name="' + esc(name || "") + '"';
    if (cc != null) attrs += ' data-sl-cc="' + esc(cc) + '"';
    return "<button" + attrs + ' aria-pressed="' + (on ? "true" : "false") + '">' + esc(slText(on)) + "</button>";
  }
  function slPaint() {
    if (!window.ODCShortlist) return;
    document.querySelectorAll("button[data-sl]").forEach((b) => {
      const on = !!window.ODCShortlist.has(b.getAttribute("data-sl"));
      b.textContent = slText(on);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest && e.target.closest("button[data-sl]");
    if (!b || !window.ODCShortlist) return;
    e.preventDefault();
    e.stopPropagation();
    const id = b.getAttribute("data-sl");
    if (window.ODCShortlist.has(id)) window.ODCShortlist.remove(id);
    else {
      const item = { id: id, name: b.getAttribute("data-sl-name") || "" };
      if (b.hasAttribute("data-sl-cc")) item.cc = b.getAttribute("data-sl-cc") || "";
      window.ODCShortlist.add(item);
    }
  }, true);
  document.addEventListener("dc:shortlist", slPaint);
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
  const SQFT = 10.7639, FIELD = 5351;           // square feet per m²; an American football field with end zones, m²
  const HOME_KW = 1.23;                          // an average U.S. home's average draw (about 10,800 kWh a year, EIA)

  // ------------------------------------------------------------------ the catalogue
  let DATA = null;
  function load() {
    return DATA || (DATA = Promise.all([getJSON("points.json"), getJSON("summary.json"), getJSON("pages.json").catch(() => null)]).then(([p, s, pg]) => {
      PAGES = pg;
      const c = {}; p.cols.forEach((k, i) => (c[k] = i));
      const rows = p.rows.map((r) => ({ id: r[c.id], lat: r[c.lat], lon: r[c.lon], name: r[c.name], op: r[c.operator], cc: r[c.cc], st: r[c.state],
        county: r[c.county], area: r[c.area_m2], status: r[c.status], ai: r[c.flags].includes("a"), approx: r[c.flags].includes("~"), named: r[c.flags].includes("n"), mw: r[c.power_mw], town: c.town != null ? r[c.town] || "" : "" }));
      rows.forEach((r) => (r.q = (r.name + " " + r.op + " " + r.town + " " + r.county + " " + (US[r.st] || r.st) + " " + (s.country_names[r.cc] || "")).toLowerCase()));
      return { rows, sum: s, byId: Object.fromEntries(rows.map((r) => [r.id, r])) };
    }));
  }
  const cname = (D, cc) => D.sum.country_names[cc] || cc || "Unknown";
  function place(D, r) {
    const st = r.cc === "US" ? US[r.st] || r.st : r.st;
    return [r.county, st, cname(D, r.cc)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  }
  // the real pages built by tools/build_pages.py (dc/pages.json); the query-string pages are the fallback
  let PAGES = null;
  const siteUrl = (id) => (PAGES && PAGES.site[id]) || "site.html?id=" + encodeURIComponent(id);
  const placeUrl = (cc, st, county) => {
    if (PAGES) {
      if (county && PAGES.county[st + "|" + county]) return PAGES.county[st + "|" + county];
      if (!county && st && cc === "US" && PAGES.state[st]) return PAGES.state[st];
      if (!county && !st && PAGES.country[cc]) return PAGES.country[cc];
    }
    return "place.html?cc=" + cc + (st ? "&st=" + encodeURIComponent(st) : "") + (county ? "&county=" + encodeURIComponent(county) : "");
  };
  const companyUrl = (op) => PAGES && PAGES.company[op];
  const area = (m2) => m2 ? fmt(Math.round(m2 * SQFT / 1000) * 1000) + " sq ft" : "";
  const mw = (v) => !v ? "" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";

  // ------------------------------------------------------------------ filters shared by the map and the directory
  // /* === sprint-2: search === */
  // Forgiving match on the fields a site actually has: name, company, town, county, state, country.
  // Words under 4 letters match the start of a token, not the middle: "ash" matches Ashburn, not Washington.
  // A multi-word state name matches as a phrase, so "virginia" does not match West Virginia unless the query also says "west".
  const US_WORD_OWNERS = {};
  Object.values(US).forEach((name) => {
    const seen = new Set(fold(name).split(/[^a-z0-9]+/).filter((w) => w.length > 1));
    seen.forEach((w) => { US_WORD_OWNERS[w] = (US_WORD_OWNERS[w] || 0) + 1; });
  });
  function fold(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); }
  function tokensOf(parts) {
    const toks = new Set();
    for (const p of parts) {
      if (!p) continue;
      for (const ch0 of String(p).split(/\s+/)) {
        if (!ch0) continue;
        const hasAmp = ch0.includes("&");
        const ch = fold(ch0);
        const bits = ch.split(/[^a-z0-9]+/).filter((w) => w.length > 1);
        bits.forEach((w) => toks.add(w));
        const compact = ch.replace(/[^a-z0-9]+/g, "");
        if (compact.length > 1 && compact !== bits[0]) toks.add(compact);
        if (hasAmp) { const glued = fold(ch0.replace(/&/g, "and")).replace(/[^a-z0-9]+/g, ""); if (glued.length > 1) toks.add(glued); }
      }
    }
    return [...toks];
  }
  function wordsFrom(q) {
    const out = [];
    for (const ch0 of String(q || "").trim().split(/\s+/)) {
      if (!ch0) continue;
      const ch = fold(ch0);
      if (ch0.includes("&")) {
        const compact = ch.replace(/[^a-z0-9]+/g, "");
        const glued = fold(ch0.replace(/&/g, "and")).replace(/[^a-z0-9]+/g, "");
        if (compact.length > 1) out.push(compact);
        if (glued.length > 1 && glued !== compact) out.push(glued);
      } else ch.split(/[^a-z0-9]+/).forEach((w) => { if (w.length > 1) out.push(w); });
    }
    return [...new Set(out)].slice(0, 8);
  }
  function near(a, b) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1 || !la || a[0] !== b[0]) return false;
    let i = 0, j = 0, edits = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (la === lb) { i++; j++; } else if (la > lb) i++; else j++;
    }
    if (i < la || j < lb) edits++;
    return edits <= 1;
  }
  function swap1(a, b) {
    if (a.length !== b.length || a.length < 5) return false;
    let d = -1;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { d = i; break; }
    if (d < 0 || d + 1 >= a.length) return false;
    if (a[d] !== b[d + 1] || a[d + 1] !== b[d]) return false;
    for (let k = d + 2; k < a.length; k++) if (a[k] !== b[k]) return false;
    return true;
  }
  function wordHit(rec, word) {
    if (rec._set.has(word)) return true;
    const toks = rec._toks;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.indexOf(" ") >= 0) continue;
      if (word.length < 4) { if (t.startsWith(word)) return true; continue; }
      if (t.startsWith(word) || (t.length > word.length && t.includes(word))) return true;
    }
    if (word.length < 5) return false;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.indexOf(" ") >= 0 || t.length < 5 || t[0] !== word[0] || Math.abs(t.length - word.length) > 1) continue;
      if (near(word, t) || swap1(word, t)) return true;
    }
    return false;
  }
  let _qk = "\0", _qw = [];
  function wordsOf(q) { const k = String(q || ""); if (k === _qk) return _qw; _qk = k; _qw = wordsFrom(k); return _qw; }
  function addPhrase(toks, label) {
    const words = fold(label).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
    if (!words.length) return;
    if (words.length === 1) { toks.add(words[0]); return; }
    toks.add(words.join(" "));
    words.forEach((w) => { if (w.length >= 3 && (US_WORD_OWNERS[w] || 0) <= 1) toks.add(w); });
  }
  function indexParts(parts, phrases) {
    const toks = new Set(tokensOf(parts));
    (phrases || []).forEach((label) => addPhrase(toks, label));
    return { _toks: [...toks], _set: toks };
  }
  function matchRec(rec, q) {
    const words = wordsOf(q);
    if (!words.length) return true;
    if (!rec || !rec._set) return false;
    let i = 0;
    while (i < words.length) {
      let took = 0;
      for (let len = Math.min(4, words.length - i); len >= 2; len--) {
        if (rec._set.has(words.slice(i, i + len).join(" "))) { took = len; break; }
      }
      if (took) { i += took; continue; }
      if (!wordHit(rec, words[i])) return false;
      i++;
    }
    return true;
  }
  window.ODCFind = { index: indexParts, match: matchRec, words: wordsFrom };
  function prepare(D) {
    if (D._find) return;
    D._find = 1;
    const states = {}, ops = new Map();
    let unknown = 0;
    D.rows.forEach((r) => {
      const stLabel = r.cc === "US" ? (US[r.st] || r.st) : r.st;
      const ix = indexParts([r.name, r.op, r.town, r.county, r.cc === "US" ? r.st : "", r.cc, cname(D, r.cc)], [stLabel]);
      r._toks = ix._toks; r._set = ix._set;
      if (r.op) ops.set(r.op, (ops.get(r.op) || 0) + 1); else unknown++;
      if (r.st) { const m = states[r.cc] || (states[r.cc] = new Map()); const o = m.get(r.st) || { label: stLabel || r.st, n: 0 }; o.n++; m.set(r.st, o); }
    });
    D._ops = [...ops.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: "base" }));
    D._unknownOps = unknown;
    D._states = states;
    const have = new Set(D.rows.map((r) => r.status).filter(Boolean));
    const order = ["Operating", "Operating and expanding", "Under construction", "Closed"];
    D._statuses = order.filter((s) => have.has(s)).concat([...have].filter((s) => !order.includes(s)).sort());
  }
  function filterBar(D, host, opts, onChange) {
    prepare(D);
    opts = opts || {};
    const ccs = D.sum.countries.map((c) => c[0]).sort((a, b) => cname(D, a).localeCompare(cname(D, b)));
    const bar = document.createElement("form");
    bar.className = "dc-filters";
    bar.setAttribute("role", "search");
    bar.innerHTML =
      '<label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="Name, company or place" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>' +
      (opts.fixedCc ? "" : '<label><span>Country</span><select name="cc"><option value="">All countries</option>' + ccs.map((c) => '<option value="' + c + '">' + esc(cname(D, c)) + "</option>").join("") + "</select></label>") +
      '<label hidden><span>State or region</span><select name="st"><option value="">All regions</option></select></label>' +
      (opts.fixedOp ? "" : '<label><span>Company</span><select name="op"><option value="">All companies</option>' +
        (D._unknownOps ? '<option value="__unknown__">Company unknown (' + fmt(D._unknownOps) + ")</option>" : "") +
        D._ops.map(([o, n]) => '<option value="' + esc(o) + '">' + esc(o) + " (" + fmt(n) + ")</option>").join("") + "</select></label>") +
      '<label><span>Status</span><select name="status"><option value="">Any status</option>' + D._statuses.map((s) => "<option>" + esc(s) + "</option>").join("") + "</select></label>" +
      '<label class="dc-f-ai"><input type="checkbox" name="ai"> <span>AI campuses only</span></label>' +
      '<div class="dc-f-chips" aria-label="Active filters"></div>';
    const chips = bar.querySelector(".dc-f-chips");
    function stateLabel(cc, st) { const m = D._states[cc], o = m && m.get(st); return o ? o.label : (cc === "US" ? US[st] || st : st); }
    function fillStates() {
      const sel = bar.st; if (!sel) return;
      const wrap = sel.closest("label");
      if (opts.fixedSt) { wrap.hidden = true; sel.value = ""; return; }
      const cc = opts.fixedCc || (bar.cc ? bar.cc.value : "");
      const map = cc && D._states[cc];
      if (!map || !map.size) { wrap.hidden = true; sel.value = ""; return; }
      const prev = sel.value;
      sel.innerHTML = '<option value="">' + (cc === "US" ? "All states" : "All regions") + "</option>" +
        [...map.entries()].sort((a, b) => a[1].label.localeCompare(b[1].label)).map(([code, o]) => '<option value="' + esc(code) + '">' + esc(o.label) + " (" + fmt(o.n) + ")</option>").join("");
      sel.value = prev && map.has(prev) ? prev : "";
      wrap.hidden = false;
    }
    function read() {
      const unknown = !opts.fixedOp && !!bar.op && bar.op.value === "__unknown__";
      return {
        q: bar.q ? bar.q.value.trim() : "",
        cc: opts.fixedCc || (bar.cc ? bar.cc.value : ""),
        st: opts.fixedSt || (bar.st && !bar.st.closest("label").hidden ? bar.st.value : ""),
        county: opts.fixedCounty || "",
        op: opts.fixedOp || (unknown || !bar.op ? "" : bar.op.value),
        unknown, status: bar.status ? bar.status.value : "", ai: !!(bar.ai && bar.ai.checked)
      };
    }
    function chip(key, label) {
      return '<span class="dc-f-chip"><span>' + esc(label) + '</span><button type="button" data-x="' + key + '" aria-label="Remove this filter">×</button></span>';
    }
    function updateChips() {
      const f = read(), bits = [];
      if (f.q) bits.push(chip("q", f.q));
      if (!opts.fixedCc && f.cc) bits.push(chip("cc", cname(D, f.cc)));
      if (!opts.fixedSt && f.st) bits.push(chip("st", stateLabel(f.cc, f.st)));
      if (f.unknown) bits.push(chip("op", "Company unknown"));
      else if (!opts.fixedOp && f.op) bits.push(chip("op", f.op));
      if (f.status) bits.push(chip("status", f.status));
      if (f.ai) bits.push(chip("ai", "AI campuses only"));
      chips.innerHTML = bits.join("") + (bits.length ? '<button type="button" class="dc-f-clear" data-x="all">Clear all</button>' : "");
    }
    function applyUrl() {
      const p = params();
      if (bar.q) bar.q.value = p.get("q") || "";
      if (bar.cc && !opts.fixedCc) bar.cc.value = (p.get("cc") || "").toUpperCase();
      fillStates();
      if (bar.st && !opts.fixedSt) {
        const st = p.get("region") || "";
        bar.st.value = st && [...bar.st.options].some((o) => o.value === st) ? st : "";
      }
      if (bar.op && !opts.fixedOp) {
        if (p.get("unknown") === "1") bar.op.value = "__unknown__";
        else {
          const op = p.get("op") || "";
          if (op && ![...bar.op.options].some((o) => o.value === op)) { const o = document.createElement("option"); o.value = op; o.textContent = op; bar.op.appendChild(o); }
          bar.op.value = op;
        }
      }
      if (bar.status) { const s = p.get("status") || ""; bar.status.value = [...bar.status.options].some((o) => o.value === s) ? s : ""; }
      if (bar.ai) bar.ai.checked = p.get("ai") === "1";
    }
    let armed = true, armT = 0;
    function commit(source) {
      const f = read();
      let u;
      try { u = new URL(location.href); } catch (e) { return; }
      const set = (k, v) => { if (v) u.searchParams.set(k, v); else u.searchParams.delete(k); };
      if (!opts.fixedCc) set("cc", f.cc);
      if (!opts.fixedSt) set("region", f.st);
      if (!opts.fixedOp) { set("op", f.unknown ? "" : f.op); set("unknown", f.unknown ? "1" : ""); }
      set("q", f.q); set("status", f.status); set("ai", f.ai ? "1" : "");
      const extra = opts.urlExtra ? opts.urlExtra() : null;
      if (extra) Object.keys(extra).forEach((k) => set(k, extra[k]));
      const next = u.pathname + u.search + u.hash, cur = location.pathname + location.search + location.hash;
      if (next === cur) return;
      const push = source !== "q" || armed;
      if (source === "q") { armed = false; clearTimeout(armT); armT = setTimeout(() => { armed = true; }, 800); } else armed = true;
      try { history[push ? "pushState" : "replaceState"](null, "", next); } catch (e) {}
    }
    function emit(source) { clearTimeout(wait); updateChips(); if (source !== "pop" && opts.beforeCommit) opts.beforeCommit(source); if (source !== "pop") commit(source); onChange(read(), { source: source }); }
    function clearAll() {
      if (bar.q) bar.q.value = "";
      if (bar.cc && !opts.fixedCc) bar.cc.value = "";
      fillStates();
      if (bar.st) bar.st.value = "";
      if (bar.op && !opts.fixedOp) bar.op.value = "";
      if (bar.status) bar.status.value = "";
      if (bar.ai) bar.ai.checked = false;
      emit("clear");
    }
    let wait = 0;
    bar.addEventListener("input", (e) => {
      const name = (e.target && e.target.name) || "q";
      if (name === "cc") fillStates();
      updateChips();
      if (name === "q") { clearTimeout(wait); wait = setTimeout(() => emit("q"), 120); } else emit(name);
    });
    bar.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(wait); emit("q"); });
    bar.addEventListener("keydown", (e) => { if (e.key === "Escape" && e.target && e.target.name === "q") { bar.q.value = ""; emit("q"); } });
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      e.preventDefault();
      const k = b.getAttribute("data-x");
      if (k === "all") { clearAll(); return; }
      if (k === "q") bar.q.value = "";
      if (k === "cc" && bar.cc) { bar.cc.value = ""; fillStates(); }
      if (k === "st" && bar.st) bar.st.value = "";
      if (k === "op" && bar.op) bar.op.value = "";
      if (k === "status" && bar.status) bar.status.value = "";
      if (k === "ai" && bar.ai) bar.ai.checked = false;
      emit(k);
    });
    applyUrl();
    updateChips();
    host.appendChild(bar);
    let live = false;
    window.addEventListener("popstate", () => {
      if (!live || !bar.isConnected) return;
      applyUrl(); updateChips(); onChange(read(), { source: "pop" });
    });
    setTimeout(() => { live = true; }, 0);
    read.commit = commit;
    read.clear = clearAll;
    return read;
  }
  function match(r, f) {
    if (!f) return true;
    if (f.cc && r.cc !== f.cc) return false;
    if (f.st && r.st !== f.st) return false;
    if (f.county && r.county !== f.county) return false;
    if (f.unknown) { if (r.op) return false; }
    else if (f.op && r.op !== f.op) return false;
    if (f.status && r.status !== f.status) return false;
    if (f.ai && !r.ai) return false;
    if (f.q) { if (!r._set) return false; if (!matchRec(r, f.q)) return false; }
    return true;
  }
  // /* === end sprint-2: search === */

  // ------------------------------------------------------------------ .dc-stats
  function stats(host) {
    load().then((D) => {
      const s = D.sum;
      /* === sprint-1: homepage stats ===
         Power figures are Epoch AI estimates. Skip a figure the summary does not have rather than showing a blank. */
      const items = [[s.total, "data center sites on the map", "map.html"], [s.countries.length, "countries", "places.html"],
        [s.ai, "frontier AI campuses tracked", "ai.html"]];
      if (s.ai_power_mw) items.push([mw(s.ai_power_mw), "estimated power at AI campuses today", "ai.html"]);
      if (s.ai_power_mw_planned) items.push([mw(s.ai_power_mw_planned), "estimated power when the AI campuses are finished", "ai.html"]);
      host.innerHTML = items.filter((x) => x[0] != null && x[0] !== "")
        .map(([n, w, u]) => '<a href="' + u + '"><b>' + (typeof n === "number" ? fmt(n) : n) + "</b><span>" + w + "</span></a>").join("");
      /* === end sprint-1 === */
      if (s.updated) {
        const d = new Date(s.updated + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
        const p = document.createElement("p"); p.className = "dc-asof";
        p.innerHTML = "<span>Catalogue as of</span> <time>" + esc(d) + '</time> · <a href="methodology.html">how it is built</a>';
        host.insertAdjacentElement("afterend", p);
      }
      countUp(host);
    }).catch(fail(host));
  }
  // numbers count up once, the first time they scroll into view (not at all for people who ask for less motion)
  function countUp(host) {
    if (!window.IntersectionObserver || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const els = $$("b", host).map((b) => {
      const m = b.textContent.match(/^([\d,.]+)(.*)$/); if (!m) return null;
      const to = parseFloat(m[1].replace(/,/g, "")), dec = (m[1].split(".")[1] || "").length;
      return { b, to, dec, tail: m[2], text: b.textContent };
    }).filter(Boolean);
    if (!els.length) return;
    els.forEach((e) => (e.b.textContent = (0).toFixed(e.dec) + e.tail));
    const io = new IntersectionObserver((ent) => {
      if (!ent.some((x) => x.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1400;
      (function step(t) {
        const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
        els.forEach((e) => (e.b.textContent = k >= 1 ? e.text : fmt(e.to * ease, e.dec) + e.tail));
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.3 });
    io.observe(host);
  }
  // what the catalogue is and isn't: mapped by volunteers, not verified on the ground
  const MAPPED_NOTE = '<p class="dc-mapped-note"><b>Mapped, not verified.</b> Sites come from OpenStreetMap, where volunteers map data centers from aerial images, signs and public records. ' +
    "A site on the map is one someone has mapped, not one we have confirmed is operating; its status is as mapped. A place with few sites may simply be less mapped. " +
    'The AI campuses are the exception: Epoch AI tracks them one by one from satellite images, permits and filings. <a href="methodology.html">How the catalogue is built</a></p>';

  // ------------------------------------------------------------------ map layers (dc/layers.json, tools/build_layers.py)
  let LAYERS = null;
  const layersJSON = () => LAYERS || (LAYERS = getJSON("layers.json"));
  const PLANT_C = { Coal: "#3F3F46", Gas: "#F97316", Oil: "#92400E", Nuclear: "#A855F7", Hydro: "#0EA5E9", Wind: "#14B8A6", Solar: "#EAB308", Bioenergy: "#65A30D", Geothermal: "#DC2626", Battery: "#64748B", Other: "#94A3B8" };
  const WATER = [["Low", "#16A34A"], ["Low to medium", "#84CC16"], ["Medium to high", "#EAB308"], ["High", "#F97316"], ["Extremely high", "#DC2626"]];
  function layerControl(L, m, host, D, redraw) {
    const box = document.createElement("div"); box.className = "dc-layers";
    box.innerHTML = '<span class="dc-layers-t">Layers</span>' +
      '<label><input type="checkbox" name="subs"> <i class="sw" style="--c:#F59E0B"></i>Substations</label>' +
      '<label><input type="checkbox" name="plants"> <i class="sw" style="--c:#F97316"></i>Power plants</label>' +
      '<label><input type="checkbox" name="water"> <i class="sw" style="--c:linear-gradient(90deg,#16A34A,#EAB308,#DC2626)"></i>Colour sites by water stress</label>' +
      '<div class="dc-layers-key" hidden></div>';
    host.insertBefore(box, host.querySelector(".dc-mapbox"));
    const groups = { subs: L.layerGroup(), plants: L.layerGroup() }, key = $(".dc-layers-key", box);
    let built = false;
    const state = { water: null };
    function build(J) {
      if (built) return; built = true;
      J.subs.forEach(([la, lo, kv, nm]) => L.circleMarker([la, lo], { radius: kv >= 345 ? 5 : 3.5, color: "#B45309", weight: 1, fillColor: "#F59E0B", fillOpacity: 0.9 })
        .bindTooltip((nm ? esc(nm) + " · " : "Substation · ") + (kv ? kv + " kV" : "voltage unknown")).addTo(groups.subs));
      J.plants.forEach(([la, lo, w, si, nm]) => { const src = J.sources[si] || "Other";
        L.circleMarker([la, lo], { radius: Math.max(3, Math.min(14, Math.sqrt(w) * 0.32)), color: "#1F2937", weight: 0.6, fillColor: PLANT_C[src] || "#94A3B8", fillOpacity: 0.8 })
          .bindTooltip(esc(nm || "Power plant") + " · " + esc(src) + " · " + mw(w)).addTo(groups.plants); });
    }
    function keyHtml(f) {
      const parts = [];
      if (f.plants) parts.push("<span>Plants by source:</span>" + Object.entries(PLANT_C).filter(([k]) => k !== "Other").map(([k, c]) => '<span><i class="sw" style="--c:' + c + '"></i>' + k + "</span>").join(""));
      if (f.water) parts.push("<span>Water stress (WRI Aqueduct):</span>" + WATER.map(([k, c]) => '<span><i class="sw" style="--c:' + c + '"></i>' + k + "</span>").join("") + '<span><i class="sw" style="--c:#CBD5E1"></i>No data</span>');
      if (f.subs || f.plants) parts.push('<span class="dc-small">Substations and plants are those near the data centers (OpenStreetMap), not every one on Earth.</span>');
      return parts.join("<br>");
    }
    box.addEventListener("change", () => {
      const f = { subs: box.querySelector("[name=subs]").checked, plants: box.querySelector("[name=plants]").checked, water: box.querySelector("[name=water]").checked };
      box.classList.add("dc-busy");
      layersJSON().then((J) => {
        build(J);
        ["subs", "plants"].forEach((k) => (f[k] ? groups[k].addTo(m) : m.removeLayer(groups[k])));
        if (groups.plants._map) groups.plants.bringToBack && groups.plants.eachLayer((l) => l.bringToBack());
        const was = state.water; state.water = f.water ? J.water : null;
        if (!!was !== !!state.water) redraw();
        key.innerHTML = keyHtml(f); key.hidden = !(f.subs || f.plants || f.water);
      }).catch(() => { key.hidden = false; key.textContent = "The layers could not be loaded right now."; }).then(() => box.classList.remove("dc-busy"));
    });
    return state;
  }
  const fail = (host) => (e) => { console.error(e); host.innerHTML = '<p class="dc-small">The data could not be loaded right now. Please try again in a minute.</p>'; };

  // ------------------------------------------------------------------ .dc-map
  function map(host, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="dc-loading">Loading the map…</div>';
    Promise.all([load(), leaflet()]).then(([D, L]) => {
      host.innerHTML = "";
      const read = opts.noFilters ? () => ({ q: "", cc: opts.fixedCc || "", st: opts.fixedSt || "", county: opts.fixedCounty || "", op: opts.fixedOp || "", status: "", ai: false, unknown: false }) : filterBar(D, host, opts, (f, meta) => draw(f, meta));
      const box = document.createElement("div"); box.className = "dc-mapbox"; host.appendChild(box);
      const legend = document.createElement("div"); legend.className = "dc-legend";
      legend.innerHTML = '<span><i class="dc-dot ai"></i>AI campus (size: power)</span><span><i class="dc-dot"></i>Data center</span><span><i class="dc-dot uc"></i>Under construction or planned</span><span class="dc-count" aria-live="polite"></span>';
      host.appendChild(legend);
      const empty = document.createElement("p"); empty.className = "dc-empty"; empty.hidden = true;
      empty.innerHTML = "<b>No sites match these filters.</b> Nothing in the catalogue has that name, company or place.";
      if (read.clear) empty.insertAdjacentHTML("beforeend", ' <button type="button" class="dc-empty-clear">Clear filters</button>');
      host.appendChild(empty);
      if (read.clear) empty.querySelector("button").addEventListener("click", () => read.clear());
      const m = L.map(box, { worldCopyJump: true, preferCanvas: true, scrollWheelZoom: !!opts.wheel }).setView([30, 0], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
      box.addEventListener("click", () => m.scrollWheelZoom.enable(), { once: true });
      const layer = L.layerGroup().addTo(m);
      let keepView = false, follow = true, markers = null, waterStyled = null;
      m.on("dragstart", () => { follow = false; });
      m.on("zoomstart", (e) => { if (e.originalEvent) follow = false; });
      const LS = opts.noFilters ? { water: null } : layerControl(L, m, host, D, () => { keepView = true; draw(read()); });
      function styleOf(r) {
        const uc = r.status === "Under construction" || r.status === "Planned";
        const rad = r.ai ? Math.max(6, Math.min(22, Math.sqrt(r.mw || 50) * 0.55)) : 4;
        const ws = LS.water ? LS.water[r.id] : undefined, wc = LS.water ? (ws >= 0 ? WATER[ws][1] : "#CBD5E1") : null;
        return { radius: rad, weight: r.ai ? 2 : 1, color: wc ? "#1F2937" : r.ai ? "#0D1B2A" : uc ? "#B45309" : "#0068E8",
          fillColor: wc || (r.ai ? "#0068E8" : uc ? "#F59E0B" : "#38A3FF"), fillOpacity: r.ai ? 0.75 : 0.85 };
      }
      function markerFor(r) {
        const mk = L.circleMarker([r.lat, r.lon], styleOf(r));
        mk.bindPopup(() => '<div class="dc-pop"><b>' + esc(r.name) + "</b>" + (r.op ? "<span>" + esc(r.op) + "</span>" : "") + "<span>" + esc(place(D, r)) + "</span>" +
          (r.mw ? "<span>" + mw(r.mw) + (r.status === "Operating" ? "" : " planned") + "</span>" : "") + (r.approx ? '<span class="dc-small">Location approximate (town)</span>' : "") +
          '<a href="' + siteUrl(r.id) + '">Open the record →</a>' + slHtml(r.id, r.name, r.cc) + "</div>");
        return mk;
      }
      function draw(f, meta) {
        const src = (meta && meta.source) || "";
        if (!markers) markers = D.rows.map(markerFor);
        if (waterStyled !== LS.water) { waterStyled = LS.water; D.rows.forEach((r, i) => markers[i].setStyle(styleOf(r))); }
        const list = [];
        for (let i = 0; i < D.rows.length; i++) if (match(D.rows[i], f)) list.push(i);
        layer.clearLayers();
        for (let n = 0; n < list.length; n++) if (!D.rows[list[n]].ai) markers[list[n]].addTo(layer);
        for (let n = 0; n < list.length; n++) if (D.rows[list[n]].ai) markers[list[n]].addTo(layer);
        const scoped = !!(f.q || f.status || f.ai || f.unknown || (f.op && f.op !== (opts.fixedOp || "")) || (f.cc && f.cc !== (opts.fixedCc || "")) || (f.st && f.st !== (opts.fixedSt || "")));
        $(".dc-count", legend).textContent = scoped ? fmt(list.length) + " of " + fmt(D.rows.length) + " shown" : fmt(list.length) + " shown";
        empty.hidden = list.length > 0 || !scoped;
        if (src === "init" || src === "cc" || src === "st" || src === "op" || src === "status" || src === "ai" || src === "clear" || src === "pop") follow = true;
        const wantFit = !keepView && list.length && (src === "init" || (follow && (src === "cc" || src === "st" || src === "op" || src === "status" || src === "ai" || src === "clear" || src === "pop" || (src === "q" && list.length <= 400))));
        if (wantFit) {
          if (list.length === 1) { const r = D.rows[list[0]]; m.setView([r.lat, r.lon], 11); }
          else {
            let sLa = 90, nLa = -90, wLo = 180, eLo = -180;
            for (let n = 0; n < list.length; n++) { const r = D.rows[list[n]]; if (r.lat < sLa) sLa = r.lat; if (r.lat > nLa) nLa = r.lat; if (r.lon < wLo) wLo = r.lon; if (r.lon > eLo) eLo = r.lon; }
            m.fitBounds(L.latLngBounds([sLa, wLo], [nLa, eLo]).pad(0.1), { maxZoom: 11 });
          }
        }
        keepView = false;
      }
      draw(read(), { source: "init" });
      if (!opts.noFilters && !host.closest(".dc-cc")) host.insertAdjacentHTML("beforeend", MAPPED_NOTE);
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ .dc-dir
  function dir(host, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="dc-loading">Loading the directory…</div>';
    load().then((D) => {
      host.innerHTML = "";
      const COLS = [["name", "Name"], ["op", "Company"], ["place", "Where"], ["size", "Size"], ["status", "Status"]];
      const TIPS = {
        name: "Sort by name",
        op: "Sort by company. Sites with no company stay at the bottom.",
        place: "Sort by place",
        size: "Sort by power, then floor area. Sites with neither stay at the bottom.",
        status: "Sort by status"
      };
      const NOTES = {
        "size:-1": "Largest known power first, then floor area",
        "size:1": "Smallest known power first, then floor area",
        "name:1": "Name, A to Z", "name:-1": "Name, Z to A",
        "op:1": "Company, A to Z", "op:-1": "Company, Z to A",
        "place:1": "Place, A to Z", "place:-1": "Place, Z to A",
        "status:1": "Status, A to Z", "status:-1": "Status, Z to A"
      };
      function sortFromUrl() {
        const p = params(), ok = { name: 1, op: 1, place: 1, size: 1, status: 1 };
        const k = ok[p.get("sort")] ? p.get("sort") : (opts.sort || "size");
        const sd = p.get("sd");
        const dir = sd === "a" || sd === "asc" ? 1 : sd === "d" || sd === "desc" ? -1 : (k === "size" ? -1 : 1);
        return { k, dir };
      }
      function shownFromUrl() {
        const n = parseInt(params().get("n"), 10);
        if (!n || n <= 100) return 100;
        return Math.min(n, 5000);
      }
      let sort = sortFromUrl(), shown = shownFromUrl();
      function sortQuery() {
        const base = opts.sort || "size", baseDir = base === "size" ? -1 : 1;
        const extra = sort.k === base && sort.dir === baseDir ? { sort: "", sd: "" } : { sort: sort.k, sd: sort.dir < 0 ? "d" : "a" };
        extra.n = shown > 100 ? String(shown) : "";
        return extra;
      }
      const read = filterBar(D, host, Object.assign({}, opts, {
        urlExtra: sortQuery,
        beforeCommit(source) { if (source !== "sort" && source !== "more") shown = 100; }
      }), () => { shown = shownFromUrl(); draw(); });
      if (!opts.fixedCc && !opts.fixedOp) host.insertAdjacentHTML("beforeend", MAPPED_NOTE);
      const out = document.createElement("div"); host.appendChild(out);
      function filtered(f) {
        return !!(f.q || f.status || f.ai || f.unknown || (f.cc && f.cc !== (opts.fixedCc || "")) || (f.st && f.st !== (opts.fixedSt || "")) || (f.op && f.op !== (opts.fixedOp || "")));
      }
      function cmp(a, b, placeKey) {
        const dir = sort.dir < 0 ? -1 : 1;
        let c = 0;
        if (sort.k === "size") {
          const x = (a.mw || 0) * 1e7 + (a.area || 0), y = (b.mw || 0) * 1e7 + (b.area || 0);
          if (!x !== !y) return !x ? 1 : -1;
          c = x === y ? 0 : x < y ? -dir : dir;
        } else if (sort.k === "op") {
          if (!a.op !== !b.op) return !a.op ? 1 : -1;
          c = a.op.localeCompare(b.op, undefined, { sensitivity: "base" }) * dir;
        } else if (sort.k === "place") c = placeKey.get(a).localeCompare(placeKey.get(b), undefined, { sensitivity: "base" }) * dir;
        else if (sort.k === "status") c = (a.status || "").localeCompare(b.status || "", undefined, { sensitivity: "base" }) * dir;
        else c = a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) * dir;
        return c || a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
      }
      function draw() {
        sort = sortFromUrl();
        shown = shownFromUrl();
        const f = read(), list = D.rows.filter((r) => match(r, f));
        const placeKey = sort.k === "place" ? new Map(list.map((r) => [r, place(D, r)])) : null;
        list.sort((a, b) => cmp(a, b, placeKey));
        const vis = Math.min(shown, list.length), on = filtered(f);
        const count = !list.length ? (on ? "0 matching sites" : "0 sites")
          : vis < list.length ? "Showing " + fmt(vis) + " of " + fmt(list.length) + (on ? " matching sites" : " sites")
          : list.length === 1 ? (on ? "1 matching site" : "1 site")
          : fmt(list.length) + (on ? " matching sites" : " sites");
        const arrow = sort.dir < 0 ? "descending" : "ascending";
        const head = COLS.map(([c, t]) => {
          const active = sort.k === c;
          return '<th scope="col" class="' + (active ? "on" : "") + '" aria-sort="' + (active ? arrow : "none") + '"><button type="button" class="dc-sort" data-k="' + c + '" title="' + esc(TIPS[c]) + '">' +
            t + (active ? '<span class="dc-arrow" aria-hidden="true">' + (sort.dir < 0 ? "▾" : "▴") + "</span>" : "") + "</button></th>";
        }).join("");
        const rows = list.slice(0, shown).map((r) => "<tr><td>" + (r.ai ? '<i class="dc-tag ai">AI</i> ' : "") + '<a href="' + siteUrl(r.id) + '">' + esc(r.name) + "</a>" + slHtml(r.id, r.name, r.cc) + "</td><td>" +
          (r.op ? esc(r.op) : "Unknown") + "</td><td>" + (r.town ? "<b>" + esc(r.town) + "</b>, " : "") + esc(place(D, r)) + "</td><td>" +
          (mw(r.mw) || area(r.area) || "Unknown") + "</td><td>" + esc(r.status) + "</td></tr>").join("");
        out.innerHTML = '<p class="dc-resultline" aria-live="polite"><b>' + count + '</b> <span class="dc-sortnote">' + (NOTES[sort.k + ":" + sort.dir] || "") + "</span></p>" +
          (list.length ? '<div class="dc-tablewrap"><table class="dc-table dc-dirtable"><thead><tr>' + head + "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
            (list.length > shown ? '<button type="button" class="dc-more">Show more (' + fmt(list.length - shown) + " left)</button>" : "")
            : '<div class="dc-empty"><p><b>No sites match these filters.</b></p><p>Nothing in the catalogue has that name, company or place.</p>' +
              (read.clear ? '<button type="button" class="dc-empty-clear">Clear filters</button>' : "") + "</div>");
      }
      out.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-k]");
        if (btn) {
          const k = btn.getAttribute("data-k"), cur = sortFromUrl();
          sort = { k, dir: cur.k === k ? -cur.dir : (k === "size" ? -1 : 1) };
          read.commit("sort");
          draw();
          const again = out.querySelector('button[data-k="' + k + '"]');
          if (again) again.focus();
          return;
        }
        if (e.target.closest(".dc-more")) { shown = Math.min(5000, shownFromUrl() + 200); read.commit("more"); draw(); const b = out.querySelector(".dc-more"); if (b) b.focus(); return; }
        if (e.target.closest(".dc-empty-clear") && read.clear) read.clear();
      });
      draw();
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ .dc-record
  // Source tags use only what the record carries. Kind tags say reported, estimated, derived or unknown.
  // Epoch's own words (confident, likely, speculative) are shown only when that name's record includes one.
  // There is no verification score in the data, so none is shown.
  const SRCB = { osm: ["OpenStreetMap", "Mapped by OpenStreetMap contributors"], epoch: ["Epoch AI estimate", "Epoch AI estimate from satellite images, permits and announcements"],
    epochr: ["Epoch AI", "Reported by Epoch AI from company announcements, filings and news"],
    geo: ["Location data", "Worked out from the coordinates: U.S. Census county boundaries, Natural Earth country and state borders"],
    mix: ["OpenStreetMap or Epoch AI", "The OpenStreetMap value, or the Epoch AI value when the map has none"] };
  const KIND = { reported: ["Reported", "Copied from the source"], estimated: ["Estimated", "The source published this as an estimate, not a measurement"],
    derived: ["Derived", "Calculated on this page from source figures"], modelled: ["Modelled", "A model of the surrounding area, not a measurement at this site"],
    unknown: ["Unknown", "Not in the sources this record uses"] };
  const UNKNOWN = '<span class="fp-unknown">Unknown</span>';
  function srcTag(src) {
    return src && SRCB[src] ? ' <span class="dc-src dc-src-' + src + '" title="' + esc(SRCB[src][1]) + '">' + esc(SRCB[src][0]) + "</span>" : "";
  }
  function kindTag(k) {
    const x = KIND[k]; return x ? ' <span class="fp-kind fp-kind-' + k + '" title="' + esc(x[1]) + '">' + esc(x[0]) + "</span>" : "";
  }
  function factCell(value, src, kind, note) {
    const known = !!value;
    return (known ? value : UNKNOWN) + (known ? srcTag(src) : "") + kindTag(known ? kind : "unknown") + (note ? "<small>" + note + "</small>" : "");
  }
  function factRow(label, value, src, kind, note) {
    return "<tr><th>" + label + "</th><td>" + factCell(value, src, kind, note) + "</td></tr>";
  }
  // which source a merged field can honestly name: both, one, or neither
  function fieldSrc(s, e) {
    const list = (s && s.sources) || [];
    const osm = list.indexOf("osm") >= 0 || (s && s.osm && s.osm.length);
    const epoch = list.indexOf("epoch") >= 0 || !!e;
    return osm && epoch ? "mix" : epoch ? "epochr" : osm ? "osm" : "";
  }
  function isoDay(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return esc(iso || "");
    return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  }
  function correctionUrl(name, id) {
    const q = new URLSearchParams();
    q.set("subject", ("Correction: " + name + " (" + id + ")").slice(0, 300));
    q.set("name", name);
    q.set("record", id);
    return "contact.html?" + q.toString();
  }
  // Epoch's label, in Epoch's own word. Blank when the source record has none.
  const who = (list) => (list || []).map((o) => esc(o.name) + (o.confidence ? ' <i class="dc-conf ' + esc(o.confidence) + '" title="Epoch AI label on this name">' + esc(o.confidence) + "</i>" : "")).join(", ");
  function projectHtml(p) {
    const m = String(p || "").match(/^(.*?)\s*#(confident|likely|speculative)\s*$/);
    return m ? esc(m[1].trim()) + ' <i class="dc-conf ' + m[2] + '" title="Epoch AI label on this project">' + m[2] + "</i>" : esc(p || "");
  }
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
    const id = params().get("id") || host.getAttribute("data-id");
    if (!id) return;
    host.innerHTML = '<div class="dc-loading">Loading the record…</div>';
    load().then((D) => {
      const r = D.byId[id];
      if (!r) { host.innerHTML = '<h1>Site not found</h1><p>This site isn\'t in the catalogue (it may have been merged or renamed). Try the <a href="directory.html">directory</a>.</p>'; return; }
      return Promise.all([getJSON("sites/" + (r.cc || "XX") + ".json"), r.ai ? getJSON("ai.json") : Promise.resolve([]),
        getJSON("ctx/" + (r.cc || "XX") + ".json").catch(() => ({})), getJSON("grid.json").catch(() => ({}))]).then(([recs, ai, CX, G]) => {
        const cx = CX[id] || {};
        const s = recs.find((x) => x.id === id) || {};
        const e = r.ai ? ai.find((x) => x.slug === s.ai) : null;
        const where = place(D, r);
        document.title = r.name + ": " + (r.ai ? "AI data center" : "data center") + " in " + where + " | Only Data Centers";
        const meta = $('meta[name="description"]');
        const desc = r.name + (r.op ? ", operated by " + r.op + "," : "") + " is " + (r.ai ? "an AI data center campus" : "a data center") + " in " + where + "." +
          (e && e.power_mw_planned ? " Planned power: " + mw(e.power_mw_planned) + "." : "");
        if (meta) meta.setAttribute("content", desc);
        const homes = (v) => v ? "Comparison calculated here: about " + fmt(Math.round(v * 1000 / HOME_KW / 1000) * 1000) + " U.S. homes at 1.23 kW average draw." : "";
        // ---- the specification table: the same fields for every site. Empty fields say Unknown.
        const spec = (label, value, note, src, kind) => factRow(label, value, src, kind, note);
        const oid = (s.osm && s.osm[0]) || (/^[nwr]\d+$/.test(r.id) ? r.id : "");
        const fid = "ODC-" + String(oid || r.id).toUpperCase();
        const merged = fieldSrc(s, e);
        const opHtml = r.op ? (companyUrl(r.op) ? '<a href="' + companyUrl(r.op) + '">' + esc(r.op) + "</a>" : esc(r.op)) : "";
        const opShown = opHtml || (e && e.owner && e.owner[0] ? who(e.owner.slice(0, 1)) : "");
        const opSrc = r.op ? merged : (opShown ? "epochr" : "");
        const nameSrc = e ? "epochr" : "osm";
        let coordSrc = "osm", coordKind = "reported", coordNote = /^[wr]/.test(oid) ? "A building or campus outline mapped in OpenStreetMap." : "A point mapped in OpenStreetMap.";
        if (r.approx) { coordSrc = "geo"; coordKind = "derived"; coordNote = "Placed at the town or county. This record is flagged approximate because the exact site is not in the sources."; }
        else if (merged === "epochr") { coordSrc = "geo"; coordKind = "derived"; coordNote = "Geocoded from the published address, or taken from Epoch AI GPU-cluster coordinates when that address did not geocode."; }
        const locWords = r.approx ? "Approximate (town or county)" : merged === "epochr" ? "Geocoded address" : /^[wr]/.test(oid) ? "Mapped outline" : "Mapped point";
        const epochNotes = (e && e.timeline ? e.timeline : []).filter((t) => t.date && !t.projected);
        const epochAsOf = epochNotes.length ? epochNotes[epochNotes.length - 1].date : "";
        const specs =
          spec("Record id", "<code>" + esc(r.id) + "</code>", "The id used in the page address and in a correction.", "", "derived") +
          spec("Facility ID", "<code>" + esc(fid) + "</code>", "Our label: the OpenStreetMap element id, or the record id when the site is not a single mapped element.", "", "derived") +
          spec("Name", esc(r.name), e ? "Epoch AI's name for this campus. An OpenStreetMap name, when it differs, is listed as an alias." : "", nameSrc, "reported") +
          (s.aka && s.aka.length ? spec("Also known as", esc(s.aka.join(" · ")), "", "osm", "reported") : "") +
          spec("Operator", opShown, opSrc === "mix" ? "The mapped operator, or the Epoch AI owner when the map names none." : "", opSrc, "reported") +
          spec("Owner", e && e.owner && e.owner.length ? who(e.owner) : "", e ? "Epoch's label is shown beside a name only when Epoch recorded one." : "OpenStreetMap does not carry a separate owner for this site.", e ? "epochr" : "", "reported") +
          spec("Used by", e && e.users && e.users.length ? who(e.users) : "", e ? "Epoch's label is shown beside a name only when Epoch recorded one." : "", e ? "epochr" : "", "reported") +
          spec("Facility type", r.ai ? "Frontier AI campus" : "", r.ai ? "Listed in Epoch AI's AI data centers database." : "Colocation, cloud or enterprise: these sources do not classify most sites.", r.ai ? "epochr" : "", "reported") +
          spec("Status", esc(r.status), e ? "Classified here from Epoch AI's power figures: operating when they estimate power in use, expanding when the planned figure is higher, otherwise under construction or planned." : "From OpenStreetMap tags. Operating unless the feature is tagged under construction, disused or abandoned.", e ? "epoch" : "osm", e ? "derived" : "reported") +
          spec("Opened", esc(s.opened || ""), s.opened ? "The start_date tag on the OpenStreetMap feature, as mapped." : "", "osm", "reported") +
          spec("IT power (servers) today", e && e.it_power_mw ? mw(e.it_power_mw) : "", e && e.it_power_mw ? "The power Epoch estimates the computers themselves draw." : "", "epoch", "estimated") +
          spec("Facility power today", e && e.power_mw ? mw(e.power_mw) : "", e && e.power_mw ? "IT plus cooling and losses. " + homes(e.power_mw) : "", "epoch", "estimated") +
          spec("Facility power when finished", e && e.power_mw_planned ? mw(e.power_mw_planned) : "", e && e.power_mw_planned ? homes(e.power_mw_planned) : "", "epoch", "estimated") +
          spec("Utility connection capacity", "", "What the grid connection can deliver. It is not the same as IT power or facility power, and it is not in these sources.", "", "") +
          spec("AI computing power", e && e.h100e ? "about " + fmt(Math.round(e.h100e / 1000) * 1000) + " H100-equivalents" + (e.h100e_planned > e.h100e * 1.05 ? ", rising to about " + fmt(Math.round(e.h100e_planned / 1000) * 1000) : "") : "", e && e.h100e ? "Epoch AI's estimate, rounded here to the nearest thousand. One H100-equivalent is the computing power of one NVIDIA H100 chip." : "", "epoch", "estimated") +
          (e ? spec("Chips", (e.chips_all || []).length ? esc(e.chips_all.join(", ")) : "", "", "epochr", "reported") : "") +
          spec("Capital cost", e && e.capex_busd ? "about $" + fmt(e.capex_busd, 1) + " billion" + (e.capex_busd_planned > e.capex_busd * 1.05 ? ", about $" + fmt(e.capex_busd_planned, 1) + " billion when finished" : "") : "", e && e.capex_busd ? "Epoch AI's estimate, 2025 U.S. dollars, chips included." : "", "epoch", "estimated") +
          spec("Footprint", s.area_m2 ? area(s.area_m2) + " (" + fmt(Math.round(s.area_m2)) + " m²)" : "", s.area_m2 ? "Area of the mapped outline, converted here to square feet. About " + fmt(Math.max(1, Math.round(s.area_m2 / FIELD))) + " football field" + (Math.round(s.area_m2 / FIELD) > 1 ? "s" : "") + ", a comparison calculated here." : "", "osm", "derived") +
          spec("Buildings mapped", s.buildings ? fmt(s.buildings) : "", s.buildings ? "A count of building features in the OpenStreetMap group for this site." : "", "osm", "derived") +
          spec("Floors", esc(s.levels || ""), "", "osm", "reported") +
          spec("Cooling technology", "", "Not in the sources this record uses.", "", "") +
          spec("Power redundancy", "", "N, N+1, 2N and similar. Not in the sources this record uses.", "", "") +
          spec("Certifications", "", "Uptime Institute tiers, LEED and the like. Not in the sources this record uses.", "", "") +
          spec("Water use", e && e.water_mgd ? fmt(e.water_mgd, 2) + " million gallons a day" : "", e && e.water_mgd ? "Comparison calculated here: about " + fmt(e.water_mgd * 1e6 / 660000, 1) + " Olympic swimming pools a day." : "", "epoch", "estimated") +
          spec("Network connectivity", "", "Carriers and fibre routes. Not in the sources this record uses.", "", "") +
          spec("Address", s.address ? esc(s.address) + (s.city ? ", " + esc(s.city) : "") + (s.postcode ? " " + esc(s.postcode) : "") : "", merged === "mix" ? "The mapped street address, or Epoch AI's address when the map has none." : "", s.address ? (merged === "epochr" ? "epochr" : merged === "mix" ? "mix" : "osm") : "", "reported") +
          spec("Coordinates", '<span class="fp-ll">' + r.lat.toFixed(5) + ", " + r.lon.toFixed(5) + "</span>", esc(coordNote), coordSrc, coordKind) +
          spec("Website", s.website ? '<a href="' + esc(s.website) + '" rel="nofollow noopener" target="_blank">' + esc(s.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + "</a>" : "", "", "osm", "reported");
        // ---- how complete the record is
        const have = [r.op, s.area_m2, s.address, s.buildings, s.opened, s.website, cx.substation, cx.water].filter(Boolean).length;
        const level = e ? ["In-depth profile", "Tracked by Epoch AI: power, chips, owners, costs and a dated build history, with sources."] : have >= 5 ? ["Detailed profile", "Operator, size, address and the power, water and people around it."] : have >= 2 ? ["Standard profile", "Location, some facts and the area around it. Know more? Tell us."] : ["Basic profile", "Name and location so far. Know more about this site? Tell us."];
        // ---- the headline numbers
        const tile = (v, k, cls) => '<div class="fp-tile' + (cls ? " " + cls : "") + '"><b>' + v + "</b><span>" + k + "</span></div>";
        const tiles = [
          e && e.power_mw ? tile(mw(e.power_mw), "facility power today, estimated" + (e.power_mw_planned > e.power_mw * 1.05 ? " · " + mw(e.power_mw_planned) + " planned, estimated" : "")) : e && e.power_mw_planned ? tile("Unknown", "facility power today · " + mw(e.power_mw_planned) + " planned, estimated", "dim") : tile("Unknown", "power not in these sources", "dim"),
          s.area_m2 ? tile(area(s.area_m2).replace(" sq ft", ""), "sq ft, derived from the mapped outline") : tile("Unknown", "footprint not mapped", "dim"),
          s.buildings ? tile(fmt(s.buildings), s.buildings === 1 ? "building mapped" : "buildings mapped") : e && e.h100e ? tile(fmt(Math.round(e.h100e / 1000)) + "k", "H100-equivalents today, estimated") : tile("Unknown", "buildings not mapped", "dim"),
          cx.substation ? tile(fmt(cx.substation.km, 1) + " km", "to a " + cx.substation.kv + " kV substation, derived") : tile("Unknown", "no substation mapped nearby", "dim"),
          cx.plants ? tile(fmt(cx.plants.count), "power plants within 50 km") : tile("Unknown", "power plants not mapped", "dim")].join("");
        const STC = { Operating: "op", "Operating and expanding": "exp", "Under construction": "uc", Planned: "plan", Closed: "cl" };
        // ---- the build history (Epoch AI) or the record's own history (filled in by facility.js from OpenStreetMap)
        const tl = e && e.timeline && e.timeline.length ? '<h2 id="timeline">How it was built</h2>' + chart(e.timeline) + '<ol class="dc-timeline">' + e.timeline.map((t) =>
          '<li class="' + (t.projected ? "proj" : "") + '"><time>' + esc(t.date) + (t.projected ? " · projected" : "") + "</time><p>" + md(t.note) + "</p>" +
          (t.power_mw ? "<small>" + mw(t.power_mw) + (t.h100e ? " · " + fmt(Math.round(t.h100e / 1000) * 1000) + " H100e" : "") + "</small>" : "") + "</li>").join("") + "</ol>" :
          '<h2 id="timeline">Record history</h2><ol class="dc-timeline fp-history">' + (s.opened ? "<li><time>" + esc(s.opened) + "</time><p>Opened, as mapped in OpenStreetMap.</p></li>" : "") + '</ol><p class="dc-small fp-hist-note">Dates from the site\'s OpenStreetMap history. A dated build history is kept for the AI campuses Epoch AI tracks.</p>';
        const near = D.rows.filter((x) => x.id !== r.id && Math.abs(x.lat - r.lat) < 0.6 && Math.abs(x.lon - r.lon) < 0.8)
          .map((x) => [x, dist(r, x)]).filter((p) => p[1] < 50).sort((a, b) => a[1] - b[1]).slice(0, 12);
        const sameOp = r.op ? D.rows.filter((x) => x.op === r.op && x.id !== r.id) : [];
        const srcs = [];
        (s.osm || []).slice(0, 8).forEach((o) => srcs.push('<a href="https://www.openstreetmap.org/' + { n: "node", w: "way", r: "relation" }[o[0]] + "/" + o.slice(1) + '" target="_blank" rel="noopener">OpenStreetMap ' + o + "</a>"));
        if (e) srcs.push('<a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI, AI data centers</a> (CC BY 4.0)');
        (e ? e.sources : []).forEach((x) => srcs.push('<a href="' + esc(x.url) + '" target="_blank" rel="nofollow noopener">' + esc(x.title) + "</a>"));
        if (s.wikidata) srcs.push('<a href="https://www.wikidata.org/wiki/' + esc(s.wikidata) + '" target="_blank" rel="noopener">Wikidata ' + esc(s.wikidata) + "</a>");
        // ---- evidence: source and kind only. Dates are the ones the data actually has.
        const [gridRec] = gridFor(G, r.cc, r.st);
        const censusYear = (G.census && G.census.year) || "";
        const ev = (f, src, how, kind, when) => '<tr><th scope="row">' + f + '</th><td data-l="Source">' + src + '</td><td data-l="Kind">' + how + kindTag(kind) + '</td><td data-l="Date">' + (when || UNKNOWN) + "</td></tr>";
        const catWhen = D.sum.updated ? esc(isoDay(D.sum.updated)) : UNKNOWN;
        const evidRows = [
          ev("Name, operator, address, website, floors, opened", merged === "epochr" ? "Epoch AI" : "OpenStreetMap", merged === "mix" ? "Mapped values, with Epoch AI filling a blank operator or address" : "Copied from the source", "reported", catWhen),
          ev("Outline area, building count, distances", "OpenStreetMap", "Counted or measured here from mapped features. Distances are straight lines.", "derived", catWhen),
          ev("Coordinates", esc(SRCB[coordSrc][0]), esc(coordNote), coordKind, catWhen)];
        if (e) evidRows.push(
          ev("Status", "Epoch AI power figures", "Classified here from those figures", "derived", epochAsOf ? esc(isoDay(epochAsOf)) : UNKNOWN),
          ev("Owner, users and chip types", "Epoch AI", "Reported by Epoch. A confident, likely or speculative label is Epoch's, and only where Epoch recorded one.", "reported", epochAsOf ? esc(isoDay(epochAsOf)) : UNKNOWN),
          ev("Power, H100-equivalents, cost, water", "Epoch AI", "Epoch's estimates from satellite images, permits and announcements", "estimated", epochAsOf ? esc(isoDay(epochAsOf)) : UNKNOWN));
        else evidRows.push(ev("Status", "OpenStreetMap", "From construction, disused and abandoned tags. Operating is the mapped default.", "reported", catWhen));
        if (cx.substation || cx.plants) evidRows.push(ev("Power plants and substations nearby", "OpenStreetMap", "Mapped features. Distances are straight lines, not connections.", "derived", catWhen));
        if (cx.water) evidRows.push(ev("Water risk", "WRI Aqueduct 4.0", "Modelled for the river basin, not this site's own use", "modelled", UNKNOWN));
        if (gridRec) evidRows.push(ev("Grid mix" + (gridRec.price ? " and prices" : ""), esc(gridRec.source || "Grid statistics"), "Official statistics for the state or country", "reported", gridRec.year ? esc(String(gridRec.year)) : UNKNOWN));
        if (cx.county && censusYear) evidRows.push(ev("County population and income", "U.S. Census Bureau", "American Community Survey figures for the county, not the site", "reported", esc(censusYear)));
        evidRows.push(ev("Cooling, redundancy, certifications, utility connection, network", "None on this record", "These sources do not include them", "unknown", UNKNOWN));
        const dateItem = (cls, label, value, hidden) => '<li' + (cls ? ' class="' + cls + '"' : "") + (hidden ? " hidden" : "") + "><span>" + label + "</span><b>" + value + "</b></li>";
        const evidTable = '<div class="dc-tablewrap"><table class="dc-table fp-evid"><thead><tr><th>Facts</th><th>Source</th><th>Kind</th><th>Date in the data</th></tr></thead><tbody>' +
          evidRows.join("") + "</tbody></table></div>";
        const freshList = '<ul class="fp-dates">' +
          (D.sum.updated ? dateItem("", "Catalogue built", '<time datetime="' + esc(D.sum.updated) + '">' + esc(isoDay(D.sum.updated)) + "</time>") : "") +
          dateItem("fp-osm-first", "First mapped in OpenStreetMap", "", true) +
          dateItem("fp-osm-edit", "Last edited in OpenStreetMap", "", true) +
          (epochAsOf ? dateItem("", "Newest Epoch AI note", '<time datetime="' + esc(epochAsOf) + '">' + esc(isoDay(epochAsOf)) + "</time> <small>Date on the latest construction note that is not marked projected.</small>") : "") +
          (gridRec && gridRec.year ? dateItem("", "Electricity mix year", esc(String(gridRec.year)) + (gridRec.source ? " <small>" + esc(gridRec.source) + "</small>" : "")) : "") +
          (cx.county && censusYear ? dateItem("", "County figures", esc(censusYear)) : "") +
          dateItem("", "Location", esc(locWords)) +
          "</ul>";
        const corr = correctionUrl(r.name, r.id);
        host.innerHTML =
          '<nav class="dc-crumbs"><a href="directory.html">Directory</a> / <a href="' + placeUrl(r.cc) + '">' + esc(cname(D, r.cc)) + "</a>" +
          (r.st ? ' / <a href="' + placeUrl(r.cc, r.st) + '">' + esc(r.cc === "US" ? US[r.st] || r.st : r.st) + "</a>" : "") +
          (r.county ? ' / <a href="' + placeUrl(r.cc, r.st, r.county) + '">' + esc(r.county) + "</a>" : "") + "</nav>" +
          '<header class="dc-head fp-hero" id="overview"><p class="fp-badges"><span class="fp-status ' + (STC[r.status] || "op") + '">' + esc(r.status) + '</span><span class="fp-id">Facility profile · ' + esc(fid) + "</span>" +
          '<span class="fp-level" title="' + esc(level[1]) + '">' + esc(level[0]) + "</span></p>" +
          '<p class="dc-kicker">' + (r.ai ? '<i class="dc-tag ai">AI campus</i> ' : "Data center · ") + esc(where) + "</p><h1>" + esc(r.name) + "</h1>" +
          '<p class="dc-lead">' + esc(desc) + "</p>" +
          '<p class="fp-actions"><a class="fp-btn" href="#location">Map</a><a class="fp-btn" href="https://www.google.com/maps/search/?api=1&query=' + r.lat + "%2C" + r.lon + '" target="_blank" rel="noopener">Open in Google Maps</a>' +
          '<button type="button" class="fp-btn fp-print">Download report (PDF)</button><a class="fp-btn" href="' + corr + '">Suggest a correction for ' + esc(r.name) + "</a></p></header>" +
          '<section class="fp-trust" aria-label="Where this record comes from"><p>' +
          (e && merged !== "epochr" ? "The place and the mapped outline come from OpenStreetMap. Power, chips and cost are Epoch AI estimates. A name carries Epoch's own label only when Epoch recorded one."
            : e ? "This campus is from Epoch AI. Power, chips and cost are their estimates. A name carries Epoch's own label only when Epoch recorded one."
            : "Facts on this record come from OpenStreetMap, as mapped. Figures calculated here are marked derived.") +
          " A field these sources do not have says unknown.</p>" + freshList + "</section>" +
          '<div class="fp-tiles">' + tiles + "</div>" +
          '<h2 id="specs">Specifications</h2><p class="fp-legend dc-small"><span class="fp-kind fp-kind-reported">Reported</span> copied from the source. <span class="fp-kind fp-kind-estimated">Estimated</span> the source calls it an estimate. <span class="fp-kind fp-kind-derived">Derived</span> calculated here. <span class="fp-kind fp-kind-modelled">Modelled</span> a model of the area. <span class="fp-kind fp-kind-unknown">Unknown</span> not in these sources. IT power, facility power and the utility connection are different things and are kept apart.</p>' +
          '<table class="dc-facts fp-specs">' + specs + "</table>" +
          '<h2 id="location">Location and map</h2><div class="fp-mapwrap"><div class="dc-minimap fp-map"></div></div>' +
          '<p class="fp-mapnote dc-small">' + esc(coordNote) + " Blue: other data centers · amber: substations · coloured: power plants by source. " +
          '<a href="https://www.openstreetmap.org/?mlat=' + r.lat + "&mlon=" + r.lon + '#map=16/' + r.lat + "/" + r.lon + '" target="_blank" rel="noopener">OpenStreetMap</a></p>' +
          infra(cx, near) +
          (near.length ? '<h3 id="nearby">Other data centers nearby</h3><ul class="dc-near">' + near.map(([x, d]) => '<li><a href="' + siteUrl(x.id) + '">' + esc(x.name) + "</a>" + slHtml(x.id, x.name, x.cc) + "<span>" + esc(x.op || "") + " · " + fmt(d, d < 10 ? 1 : 0) + " km (" + fmt(d / 1.609, d < 16 ? 1 : 0) + " mi)</span></li>").join("") + "</ul>" : "") +
          '<h2 id="power">Power and energy</h2>' + powerHtml(r, e, G) +
          context(r, cx, G, D) + tl +
          '<h2 id="ownership">Ownership and operator</h2>' + ownHtml(r, s, e, sameOp, D) +
          '<h2 id="sources">Sources</h2><p class="dc-small">Where each group of facts comes from, whether it is reported, estimated, derived or unknown, and the date the data actually carries.</p>' + evidTable +
          '<ul class="dc-sources">' + srcs.map((x) => "<li>" + x + "</li>").join("") + "</ul>" +
          '<section class="fp-correct" id="correction"><h2>Suggest a correction</h2><p>Something wrong or missing on <b>' + esc(r.name) + '</b>? Send a note about this record. The form opens with the name and id filled in. A source for the right figure helps.</p>' +
          '<p class="fp-actions"><a class="fp-btn" href="' + corr + '">Suggest a fix for ' + esc(r.name) + "</a></p>" +
          '<p class="dc-small">Record id <code>' + esc(r.id) + "</code>" + (fid !== "ODC-" + String(r.id).toUpperCase() ? " · Facility ID <code>" + esc(fid) + "</code>" : "") + ". Fixes to OpenStreetMap itself show up here at the next catalogue build.</p></section>";
        document.dispatchEvent(new CustomEvent("dc:record", { detail: { r, s, host, e, cx, catalogUpdated: D.sum.updated || "" } }));
        leaflet().then((L) => {
          const box = $(".dc-minimap", host);
          const mm = L.map(box, { scrollWheelZoom: false }).setView([r.lat, r.lon], r.approx ? 9 : 15);
          L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(mm);
          near.forEach(([x]) => L.circleMarker([x.lat, x.lon], { radius: 5, color: "#0068E8", fillColor: "#38A3FF", fillOpacity: 0.85, weight: 1 }).bindTooltip(x.name).on("click", () => (location.href = siteUrl(x.id))).addTo(mm));
          const fit = [[r.lat, r.lon]];
          if (cx.substation && cx.substation.ll && cx.substation.km <= 15) {
            L.circleMarker(cx.substation.ll, { radius: 7, color: "#B45309", fillColor: "#F59E0B", fillOpacity: 0.95, weight: 2 })
              .bindTooltip("Substation" + (cx.substation.name ? ": " + cx.substation.name : "") + " · " + cx.substation.kv + " kV · " + fmt(cx.substation.km, 1) + " km").addTo(mm);
            fit.push(cx.substation.ll);
          }
          ((cx.plants || {}).top || []).filter((x) => x.ll && x.km <= 15).forEach((x) => {
            L.circleMarker(x.ll, { radius: 7, color: "#1F2937", fillColor: SRCC[x.source] || "#94A3B8", fillOpacity: 0.95, weight: 2 }).bindTooltip(x.name + " · " + x.source + " · " + fmt(x.mw) + " MW · " + fmt(x.km, 1) + " km").addTo(mm);
            fit.push(x.ll);
          });
          if (fit.length > 1 && !r.approx) mm.fitBounds(L.latLngBounds(fit).pad(0.25), { maxZoom: 15 });
          L.circleMarker([r.lat, r.lon], { radius: 10, color: r.ai ? "#0D1B2A" : "#0068E8", fillColor: r.ai ? "#0068E8" : "#38A3FF", fillOpacity: 0.9, weight: 2 }).bindTooltip(r.name).addTo(mm);
          box._dcmap = mm;
          document.dispatchEvent(new CustomEvent("dc:recordmap", { detail: { r, s, host, map: mm, L } }));
        });
      });
    }).catch(fail(host));
  }
  // ------------------------------------------------------------------ a record's infrastructure, power and ownership sections
  function infra(cx, near) {
    const sb = cx.substation, pl = cx.plants, t = cx.town;
    const c = (v, k, sub) => '<div class="fp-inf"><b>' + v + "</b><span>" + k + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>";
    const cells = [
      c(near.length >= 12 ? "12+" : fmt(near.length), "other data centers within 50 km", near.length ? "nearest " + fmt(near[0][1], 1) + " km" : "none mapped nearby"),
      sb ? c(fmt(sb.within_10km || 1), "substations of 60 kV+ within 10 km", "nearest " + fmt(sb.km, 1) + " km, " + sb.kv + " kV" + (sb.hv_10km ? " · " + fmt(sb.hv_10km) + " at high voltage" : "")) : c("Unknown", "substations", "none mapped nearby"),
      pl ? c(fmt(pl.count), "power plants within 50 km", "about " + mw(pl.mw) + " in all") : c("Unknown", "power plants", "none mapped within 50 km"),
      t ? c(fmt(t.km, 1) + " km", "to " + esc(t.name), t.pop ? "population " + fmt(t.pop) : "") : "",
      c("Unknown", "fibre routes", "no open map of fibre in these sources")].join("");
    return '<h3 id="infrastructure">Nearby infrastructure</h3><div class="fp-infra">' + cells + '</div><p class="dc-small"><span class="dc-src dc-src-osm">OpenStreetMap</span> <span class="fp-kind fp-kind-derived">Derived</span> Distances are straight lines calculated here from mapped features. Being near a substation or power plant does not mean the site is connected to it.</p>';
  }
  function powerHtml(r, e, G) {
    const rows = [];
    const rw = (k, v, src, kind) => rows.push("<tr><th>" + k + "</th><td>" + factCell(v, src, kind) + "</td></tr>");
    rw("IT power today", e && e.it_power_mw ? mw(e.it_power_mw) : "", "epoch", "estimated");
    rw("Facility power today", e && e.power_mw ? mw(e.power_mw) : "", "epoch", "estimated");
    rw("Facility power when finished", e && e.power_mw_planned ? mw(e.power_mw_planned) : "", "epoch", "estimated");
    rw("Facility power ÷ IT power", e && e.it_power_mw && e.power_mw ? fmt(e.power_mw / e.it_power_mw, 2) : "", "epoch", "derived");
    rw("Published PUE", "", "", ""); rw("Utility connection capacity", "", "", ""); rw("Backup generation", "", "", "");
    rw("Energy partners and supply deals", e && e.energy && e.energy.length ? who(e.energy) : "", "epochr", "reported");
    rw("Water use", e && e.water_mgd ? fmt(e.water_mgd, 2) + " million gallons a day" : "", "epoch", "estimated");
    const [g] = gridFor(G, r.cc, r.st);
    const price = g && g.price && g.price.industrial ? g.price.industrial : 8;
    const known = e && e.it_power_mw ? "it" : e && e.power_mw ? "fac" : "none";
    const it = known === "it" ? e.it_power_mw : known === "fac" ? e.power_mw : 10;
    return '<table class="dc-facts fp-power">' + rows.join("") + "</table>" +
      (e && e.it_power_mw && e.power_mw ? '<p class="dc-small">The ratio of facility power to IT power is calculated here from Epoch\'s two estimates. It is not a published PUE.</p>' : "") +
      '<div class="fp-calc" data-it="' + it + '" data-price="' + price + '" data-co2="' + ((G.countries && G.countries[r.cc] && G.countries[r.cc].carbon) || "") + '" data-known="' + known + '"></div>';
  }
  function ownHtml(r, s, e, sameOp, D) {
    const rows = [];
    const opSrc = fieldSrc(s, e);
    const rw = (k, v, src, kind) => rows.push("<tr><th>" + k + "</th><td>" + factCell(v, src, kind) + "</td></tr>");
    rw("Operator", r.op ? (companyUrl(r.op) ? '<a href="' + companyUrl(r.op) + '">' + esc(r.op) + "</a>" : esc(r.op)) : "", r.op ? opSrc : "", "reported");
    rw("Owner", e && e.owner && e.owner.length ? who(e.owner) : "", e ? "epochr" : "", "reported");
    rw("Used by", e && e.users && e.users.length ? who(e.users) : "", e ? "epochr" : "", "reported");
    rw("Investors", e && e.investors && e.investors.length ? who(e.investors) : "", e ? "epochr" : "", "reported");
    rw("Builders", e && e.builders && e.builders.length ? who(e.builders) : "", e ? "epochr" : "", "reported");
    rw("Project", e && e.project ? projectHtml(e.project) : "", e ? "epochr" : "", "reported");
    rw("Parent company", "", "", ""); rw("Property owner", "", "", "");
    let more = "";
    if (sameOp.length) {
      const top = sameOp.slice().sort((a, b) => (b.mw || 0) - (a.mw || 0) || (b.area || 0) - (a.area || 0)).slice(0, 10);
      const ccs = new Set(sameOp.map((x) => x.cc)).size;
      more = "<h3>Other sites run by " + esc(r.op) + '</h3><p class="dc-small">' + fmt(sameOp.length) + " more on our map, in " + fmt(ccs) + (ccs === 1 ? " country" : " countries") + "." +
        (companyUrl(r.op) ? ' <a href="' + companyUrl(r.op) + '">All of ' + esc(r.op) + "'s sites →</a>" : ' <a href="directory.html?op=' + encodeURIComponent(r.op) + '">All of them in the directory →</a>') + "</p>" +
        '<ul class="dc-near fp-sameop">' + top.map((x) => '<li><a href="' + siteUrl(x.id) + '">' + esc(x.name) + "</a><span>" + esc(place(D, x)) + (x.mw ? " · " + mw(x.mw) : x.area ? " · " + area(x.area) : "") + "</span></li>").join("") + "</ul>";
    }
    return '<table class="dc-facts fp-own">' + rows.join("") + "</table>" + more;
  }
  // ------------------------------------------------------------------ context: why here (build_context.py)
  const MIX = [["coal", "Coal", "#4B5563"], ["gas", "Gas", "#F59E0B"], ["oil", "Oil", "#92400E"], ["nuclear", "Nuclear", "#DC2626"], ["hydro", "Hydro", "#3B82F6"],
    ["wind", "Wind", "#38A3FF"], ["solar", "Solar", "#FACC15"], ["biofuel", "Bioenergy", "#10B981"], ["other_renewables", "Other renewables", "#14B8A6"]];
  const SRCC = { Coal: "#4B5563", Gas: "#F59E0B", Oil: "#92400E", Nuclear: "#DC2626", Hydro: "#3B82F6", Wind: "#38A3FF", Solar: "#FACC15", Bioenergy: "#10B981", Geothermal: "#14B8A6", Battery: "#EC4899", Other: "#94A3B8" };
  function mixBar(mix) {
    const parts = MIX.filter(([k]) => mix[k] > 0.2);
    return '<div class="dc-mix">' + parts.map(([k, n, c]) => '<i style="width:' + mix[k] + "%;background:" + c + '" title="' + n + " " + mix[k] + '%"></i>').join("") + "</div>" +
      '<p class="dc-mixkey">' + parts.sort((a, b) => mix[b[0]] - mix[a[0]]).map(([k, n, c]) => '<span><i style="background:' + c + '"></i>' + n + " <b>" + fmt(mix[k], 1) + "%</b></span>").join("") + "</p>";
  }
  function srcBar(by, total) {
    const parts = Object.entries(by).filter((x) => x[1] > 0);
    return '<div class="dc-mix">' + parts.map(([k, v]) => '<i style="width:' + (v / total * 100).toFixed(1) + "%;background:" + (SRCC[k] || "#94A3B8") + '" title="' + k + " " + fmt(v) + ' MW"></i>').join("") + "</div>" +
      '<p class="dc-mixkey">' + parts.map(([k, v]) => '<span><i style="background:' + (SRCC[k] || "#94A3B8") + '"></i>' + k + " <b>" + fmt(v) + " MW</b></span>").join("") + "</p>";
  }
  const WLEVEL = (l) => /extremely/i.test(l) ? 5 : /medium-high|medium - high/i.test(l) ? 3 : /^high/i.test(l) ? 4 : /low-medium|low - medium/i.test(l) ? 2 : /^medium/i.test(l) ? 3 : /^low/i.test(l) ? 1 : 0;
  const wchip = (label, what) => label ? '<div class="dc-wchip w' + WLEVEL(label) + '"><small>' + what + "</small><b>" + esc(label.replace(/\s*\(.*\)$/, "")) + "</b><span>" + esc((label.match(/\((.*)\)$/) || [])[1] || "") + "</span></div>" : "";
  function gridFor(G, cc, st) {
    if (cc === "US" && G.us_states && G.us_states[st] && G.us_states[st].mix) return [G.us_states[st], US[st] || st];
    if (G.countries && G.countries[cc]) return [G.countries[cc], null];
    return [null, null];
  }
  function priceHtml(p) {
    if (!p || !p.residential) return "";
    const ch = (a, b) => a && b ? ' <small class="' + (a >= b ? "up" : "down") + '">' + (a >= b ? "▲ " : "▼ ") + fmt(Math.abs((a - b) / b * 100), 1) + "% on last year</small>" : "";
    return '<div class="dc-prices"><div><small>Homes</small><b>' + fmt(p.residential, 1) + "¢</b><span>per kWh" + ch(p.residential, p.residential_prev) + "</span></div>" +
      "<div><small>Businesses</small><b>" + fmt(p.commercial, 1) + "¢</b><span>per kWh</span></div><div><small>Industry</small><b>" + fmt(p.industrial, 1) + "¢</b><span>per kWh" + ch(p.industrial, p.industrial_prev) + "</span></div></div>" +
      '<p class="dc-small">Average prices, ' + esc((p.this || "").replace(" YTD", "")) + " year to date (U.S. Energy Information Administration, Electric Power Monthly).</p>";
  }
  function gridHtml(G, cc, st, D) {
    const [g, stName] = gridFor(G, cc, st);
    if (!g) return "";
    const who = stName || (D ? cname(D, cc) : cc);
    return '<div class="dc-card"><h3>The grid in ' + esc(who) + "</h3><p>Where " + esc(who) + "'s electricity came from in " + g.year + ": <b>" + fmt(g.low_carbon, 0) + "% low-carbon</b> (nuclear and renewables)" +
      (g.carbon ? ", " + fmt(g.carbon) + " g of CO₂ per kWh on average" : "") + ".</p>" + mixBar(g.mix) +
      (g.price ? priceHtml(g.price) : "") + '<p class="dc-small">Source: ' + esc(g.source) + (stName ? " (state generation, " + g.year + ")" : " (" + g.year + ")") + ".</p></div>";
  }
  function context(r, cx, G, D) {
    const cards = [];
    if (cx.substation || cx.plants) {
      const sb = cx.substation, pl = cx.plants;
      cards.push('<div class="dc-card"><h3>Power nearby</h3>' +
        (sb ? "<p>Nearest transmission substation: <b>" + (sb.name ? esc(sb.name) : "unnamed") + "</b>, " + sb.kv + " kV, " + fmt(sb.km, 1) + " km away" + (sb.operator ? " (" + esc(sb.operator) + ")" : "") + ". " +
          (sb.within_10km > 1 ? fmt(sb.within_10km) + " substations of 60 kV or more lie within 10 km" + (sb.hv_10km ? ", " + fmt(sb.hv_10km) + " of them 230 kV or more" : "") + "." : "") + "</p>" : "") +
        (pl ? "<p><b>" + fmt(pl.count) + " power plants</b> of 1 MW or more within 50 km, about <b>" + mw(pl.mw) + "</b> in all:</p>" + srcBar(pl.by_source, pl.mw) +
          '<ul class="dc-near">' + pl.top.map((x) => "<li><span>" + esc(x.name) + "</span><span>" + esc(x.source) + " · " + fmt(x.mw) + " MW · " + fmt(x.km, 1) + " km</span></li>").join("") + "</ul>" : "") +
        '<p class="dc-small"><span class="dc-src dc-src-osm">OpenStreetMap</span> <span class="fp-kind fp-kind-derived">Derived</span> Substations and plants as mapped, which may be incomplete. Distances are straight lines calculated here, not a connection.</p></div>');
    }
    const g = gridHtml(G, r.cc, r.st, D);
    if (g) cards.push(g.replace('<p class="dc-small">Source:', '<p class="dc-small"><span class="fp-kind fp-kind-reported">Reported</span> Source:'));
    if (cx.water) {
      const w = cx.water;
      cards.push('<div class="dc-card"><h3>Water</h3><p>Water risks for the river basin around the site, from the World Resources Institute\'s Aqueduct atlas.</p><div class="dc-wchips">' +
        wchip(w.stress, "Water stress today") + wchip(w.stress_2050, "Water stress in 2050") + wchip(w.drought, "Drought risk") + wchip(w.flood, "River flood risk") + wchip(w.overall, "Overall water risk") + "</div>" +
        '<p class="dc-small"><span class="fp-kind fp-kind-modelled">Modelled</span> Water stress is the share of available water that people, farms and industry already use. 2050 assumes current trends continue. These describe the area, not this site\'s own use. The record has no separate date for this layer. Source: <a href="https://www.wri.org/aqueduct" target="_blank" rel="noopener">WRI Aqueduct 4.0</a> (CC BY 4.0).</p></div>');
    }
    if (cx.county && r.county) {
      const c = cx.county, S = (G.census && G.census.states && G.census.states[r.st]) || {};
      const censusYear = (G.census && G.census.year) || "";
      const vs = (a, b, money) => b ? ' <small>(' + (US[r.st] || r.st) + ": " + (money ? "$" + fmt(b) : fmt(b, 1) + "%") + ")</small>" : "";
      cards.push('<div class="dc-card"><h3>' + esc(r.county) + "</h3><div class=\"dc-prices\">" +
        (c.pop ? "<div><small>People</small><b>" + fmt(c.pop) + "</b><span>live in the county</span></div>" : "") +
        (c.income ? "<div><small>Median household income</small><b>$" + fmt(c.income) + "</b><span>" + vs(c.income, S.income, true) + "</span></div>" : "") +
        (c.poverty != null ? "<div><small>Below the poverty line</small><b>" + fmt(c.poverty, 1) + "%</b><span>" + vs(c.poverty, S.poverty) + "</span></div>" : "") +
        '</div><p class="dc-small"><span class="fp-kind fp-kind-reported">Reported</span> U.S. Census Bureau, American Community Survey' + (censusYear ? " " + esc(censusYear) : "") + ". County figures, not this site.</p></div>");
    }
    cards.push('<div class="dc-card dc-live" data-lat="' + r.lat + '" data-lon="' + r.lon + '" data-cc="' + esc(r.cc) + '"><h3>Right now at the site</h3><p class="dc-small">Loading the weather…</p></div>');
    setTimeout(() => live(r), 0);
    return "<h2>Why here: power, water and people</h2><div class=\"dc-cards\">" + cards.join("") + "</div>";
  }
  function live(r) {
    const box = $(".dc-live");
    if (!box) return;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + r.lat + "&longitude=" + r.lon + "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,is_day&timezone=auto")
      .then((x) => x.json()).then((j) => {
        const c = j.current; if (!c) throw 0;
        const t = c.temperature_2m, f = Math.round(t * 9 / 5 + 32), rh = c.relative_humidity_2m;
        // wet-bulb temperature from temperature and humidity (Stull 2011): what evaporative cooling can reach
        const wb = t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) + Math.atan(t + rh) - Math.atan(rh - 1.676331) + 0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) - 4.686035;
        const mode = t <= 18 ? ["free", "Free cooling", "Outside air alone can keep servers within the recommended 18–27 °C intake range: an economizer can do the work, with chillers resting."]
          : wb <= 21 ? ["assist", "Evaporative assist", "Too warm for outside air alone, but dry enough that evaporating water can cool it (using water); chillers help on the hottest hours."]
          : ["mech", "Chillers carrying the load", "Hot or humid enough that mechanical chillers are doing most of the cooling right now, which takes more electricity."];
        box.innerHTML = "<h3>Right now at the site</h3><p class=\"dc-cool dc-cool-" + mode[0] + "\"><b>" + mode[1] + '</b> <span class="fp-kind fp-kind-derived">Derived</span> ' + mode[2] + "</p>" +
          "<div class=\"dc-prices\"><div><small>Temperature</small><b>" + fmt(t, 0) + " °C</b><span>" + f + " °F</span></div><div><small>Humidity</small><b>" + fmt(rh) +
          "%</b><span>relative</span></div><div><small>Wet bulb</small><b>" + fmt(wb, 0) + " °C</b><span>calculated here</span></div><div><small>Wind</small><b>" + fmt(c.wind_speed_10m) + "</b><span>km/h</span></div></div>" +
          '<div class="dc-gb"></div><p class="dc-small"><span class="fp-kind fp-kind-reported">Reported</span> Live weather from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, fetched when this page opened. The cooling line and the wet-bulb figure are calculated here from that reading, for an air-cooled hall using the 18–27 °C intake range. Each site\'s design differs, and liquid-cooled halls can use outside air at higher temperatures.</p>';
        if (r.cc === "GB") fetch("https://api.carbonintensity.org.uk/intensity").then((x) => x.json()).then((k) => { const d = k.data && k.data[0]; if (!d) return;
          $(".dc-gb", box).innerHTML = "<p>Great Britain's grid right now: <b>" + (d.intensity.actual || d.intensity.forecast) + " g CO₂/kWh</b> (" + esc(d.intensity.index) + '), from the <a href="https://carbonintensity.org.uk/" target="_blank" rel="noopener">National Energy System Operator</a>.</p>'; }).catch(() => {});
      }).catch(() => { box.innerHTML = "<h3>Right now at the site</h3><p class=\"dc-small\">Live weather isn't available right now.</p>"; });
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
          list.map((e) => { const sid = idOf[e.name] || e.slug, row = D.byId[sid]; return '<tr><td><a href="' + siteUrl(sid) + '">' + esc(e.name) + "</a>" + slHtml(sid, e.name, row ? row.cc : undefined) + "</td><td>" + esc(owner(e)) + "</td><td>" + esc(e.country) + "</td><td>" + esc(e.status) +
            "</td><td>" + (mw(e.power_mw) || "—") + "</td><td>" + (mw(e.power_mw_planned) || "—") + "</td><td>" + (e.h100e ? fmt(Math.round(e.h100e / 1000)) + "k" : "—") + "</td><td>" + (e.capex_busd_planned ? "$" + fmt(e.capex_busd_planned, 1) + "B" : "—") + "</td></tr>"; }).join("") +
          "</tbody></table></div>";
      }
      tbl.addEventListener("click", (ev) => { const th = ev.target.closest("th[data-k]"); if (!th) return; const k = th.getAttribute("data-k"); sort = { k, dir: sort.k === k ? -sort.dir : (k === "name" || k === "owner" || k === "country" || k === "status" ? 1 : -1) }; draw(); });
      draw();
    }).catch(fail(host));
  }

  // ------------------------------------------------------------------ .dc-place and .dc-places
  function placePage(host) {
    const p = params(), cc = (p.get("cc") || host.getAttribute("data-cc") || "").toUpperCase(), st = p.get("st") || host.getAttribute("data-st") || "",
      county = p.get("county") || host.getAttribute("data-county") || "";
    if (!cc) return;
    load().then((D) => {
      const list = D.rows.filter((r) => r.cc === cc && (!st || r.st === st) && (!county || r.county === county));
      const nm = county ? county + ", " + (US[st] || st) : st ? (cc === "US" ? US[st] || st : st) + (cc === "US" ? "" : ", " + cname(D, cc)) : cname(D, cc);
      // A built page already has a unique title and description (the two Georgias differ). Fill them only when the server left them empty.
      const meta = $('meta[name="description"]');
      if (!document.title || !document.title.trim()) document.title = "Data centers in " + nm + " | Only Data Centers";
      if (meta && !(meta.getAttribute("content") || "").trim()) meta.setAttribute("content", list.length + " data center sites in " + nm + " on a map, with their operators, size and the AI campuses being built.");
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
        '<div class="dc-cards dc-place-ctx"></div><h2>The map</h2><div class="dc-map-here"></div><h2>Every site</h2><div class="dc-dir-here"></div>';
      Promise.all([getJSON("grid.json"), county ? getJSON("ctx/" + cc + ".json") : Promise.resolve({})]).then(([G, CX]) => {
        let h = gridHtml(G, cc, cc === "US" ? st : "", D);
        const S = cc === "US" && G.census && G.census.states ? G.census.states[st] : null;
        let ppl = county ? (list.map((r) => (CX[r.id] || {}).county).find(Boolean) || null) : S;
        if (ppl && cc === "US" && st) h += '<div class="dc-card"><h3>' + esc(county || US[st] || st) + "</h3><div class=\"dc-prices\">" + (ppl.pop ? "<div><small>People</small><b>" + fmt(ppl.pop) + "</b><span>residents</span></div>" : "") +
          (ppl.income ? "<div><small>Median household income</small><b>$" + fmt(ppl.income) + "</b><span></span></div>" : "") + (ppl.poverty != null ? "<div><small>Below the poverty line</small><b>" + fmt(ppl.poverty, 1) + "%</b><span></span></div>" : "") +
          '</div><p class="dc-small">U.S. Census Bureau, American Community Survey 2020–2024 five-year estimates.</p></div>';
        const box = $(".dc-place-ctx", host); if (box && h) box.innerHTML = h;
      }).catch(() => {});
      map($(".dc-map-here", host), { fixedCc: cc, fixedSt: st, fixedCounty: county, noFilters: true });
      document.dispatchEvent(new CustomEvent("dc:place", { detail: { cc, st, county, host } }));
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
    const fixed = (h) => ({ fixedCc: h.getAttribute("data-cc") || "", fixedSt: h.getAttribute("data-st") || "", fixedCounty: h.getAttribute("data-county") || "",
      fixedOp: h.getAttribute("data-op") || "", noFilters: !!h.getAttribute("data-op") });
    $$(".dc-map").forEach((h) => map(h, Object.assign({ wheel: false }, fixed(h))));
    $$(".dc-dir").forEach((h) => dir(h, fixed(h)));
    $$(".dc-record").forEach(record);
    $$(".dc-ai").forEach(aiPage);
    $$(".dc-place").forEach(placePage);
    $$(".dc-places").forEach(places);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
