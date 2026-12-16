/* ===================== ONLY DATA CENTERS: COMPARE (styles: cms/compare.css) =====================
   A shortlist kept in this browser (localStorage "odc-shortlist"; an older "odc-compare" list is copied across once).
   Nothing is sent to a server. compare.html (.dc-compare) lines the shortlist up, or the facilities named in ?ids=.
   The table shows only what the catalogue reports: operator, location, power where a figure is reported, status, sources.
   A missing figure is "unknown". Price, availability and capacity the catalogue does not contain are not shown.
   Power figures that do appear are Epoch AI estimates and are labeled as estimates.

   Other pages add a facility through window.ODCShortlist (do not read localStorage yourself):
     add({id, name, cc}) or add(id)  -> true if it is on the shortlist, false if the id is unusable or the list is full
     remove(id)                       -> true if it was removed
     has(id)                          -> boolean
     list()                           -> [{id, name, cc}, ...] (a copy)
   A change fires "dc:shortlist" and "dc:compare". The shortlist holds 4 facilities. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  function t(key, en) {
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
  const KEY = "odc-shortlist", LEGACY = "odc-compare", MAX = 4;
  const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
    FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine",
    MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
    NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
    PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
    WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico" };
  const OSM_KIND = { n: "node", w: "way", r: "relation" };
  let notice = "";
  const once = {};
  const get = (p) => once[p] || (once[p] = fetch(root() + "dc/" + p).then((r) => { if (!r.ok) throw new Error(p); return r.json(); }));

  function cleanId(id) {
    const s = String(id == null ? "" : id).trim();
    if (!s || s.length > 120 || /[\s<>"']/.test(s)) return "";
    return s;
  }
  function normalize(item) {
    if (item == null) return null;
    if (typeof item === "string" || typeof item === "number") { const id = cleanId(item); return id ? { id: id, name: "", cc: "" } : null; }
    if (typeof item !== "object") return null;
    const id = cleanId(item.id);
    if (!id) return null;
    return { id: id, name: item.name == null ? "" : String(item.name).slice(0, 200), cc: item.cc == null ? "" : String(item.cc).slice(0, 8) };
  }
  function readKey(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "null");
      if (!Array.isArray(v)) return null;
      const out = [];
      v.forEach((item) => { const rec = normalize(item); if (rec && !out.some((x) => x.id === rec.id)) out.push(rec); });
      return out.slice(0, MAX);
    } catch (e) { return null; }
  }
  function load() {
    let v = readKey(KEY);
    if (v == null) {
      v = readKey(LEGACY) || [];
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    }
    return v;
  }
  function list() { return load().map((x) => ({ id: x.id, name: x.name, cc: x.cc })); }
  function emit() {
    bar();
    const detail = { list: list() };
    document.dispatchEvent(new CustomEvent("dc:shortlist", { detail: detail }));
    document.dispatchEvent(new CustomEvent("dc:compare", { detail: detail }));
  }
  function save(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, MAX))); } catch (e) {}
    notice = "";
    emit();
  }
  function has(id) { const clean = cleanId(id); return !!clean && load().some((x) => x.id === clean); }
  function add(item) {
    const rec = normalize(item);
    if (!rec) return false;
    const cur = load();
    const i = cur.findIndex((x) => x.id === rec.id);
    if (i >= 0) {
      const name = rec.name || cur[i].name, cc = rec.cc || cur[i].cc;
      if (name !== cur[i].name || cc !== cur[i].cc) { cur[i] = { id: rec.id, name: name, cc: cc }; save(cur); }
      return true;
    }
    if (cur.length >= MAX) {
      notice = t("shortlist.full", "The shortlist holds " + MAX + " facilities. Remove one to add another.");
      bar();
      return false;
    }
    cur.push(rec);
    save(cur);
    return true;
  }
  function remove(id) {
    const clean = cleanId(id);
    if (!clean) return false;
    const cur = load();
    const next = cur.filter((x) => x.id !== clean);
    if (next.length === cur.length) return false;
    save(next);
    return true;
  }
  window.ODCShortlist = { add: add, remove: remove, has: has, list: list };

  function pageHref(ids) {
    const lang = new URLSearchParams(location.search).get("lang");
    const p = new URLSearchParams();
    if (ids && ids.length) p.set("ids", ids.join(","));
    if (lang && /^[a-z]{2}$/.test(lang)) p.set("lang", lang);
    const q = p.toString();
    return "compare.html" + (q ? "?" + q : "");
  }
  function parseIds(raw) {
    if (!raw) return [];
    const out = [];
    String(raw).split(",").forEach((part) => {
      let id = part.trim();
      try { id = decodeURIComponent(id); } catch (e) {}
      id = cleanId(id);
      if (id && out.indexOf(id) < 0) out.push(id);
    });
    return out;
  }
  function sameIds(a, b) {
    if (a.length !== b.length) return false;
    const sb = b.slice().sort().join("\0");
    return a.slice().sort().join("\0") === sb;
  }
  function writeIds(ids) {
    const u = new URL(location.href);
    if (ids.length) u.searchParams.set("ids", ids.join(",")); else u.searchParams.delete("ids");
    const next = u.pathname + u.search + u.hash;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", next);
  }
  const unknown = () => '<span class="unknown">' + esc(t("shortlist.unknown", "unknown")) + "</span>";
  const UNK = "unknown";

  function bar() {
    if (!document.body) return;
    let el = $(".dc-cmpbar");
    const items = load();
    if (!items.length && !notice) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("aside"); el.className = "dc-cmpbar"; el.setAttribute("aria-label", t("shortlist.bar.label", "Shortlist")); document.body.appendChild(el); }
    const here = /compare\.html$/.test(location.pathname);
    const showing = parseIds(new URLSearchParams(location.search).get("ids")).slice(0, MAX);
    const onShared = here && showing.length && !sameIds(showing, items.map((x) => x.id));
    const go = items.length && (!here || onShared)
      ? '<a class="go" href="' + esc(pageHref(items.map((x) => x.id))) + '">' + esc(onShared ? t("shortlist.bar.yours", "Your shortlist") : items.length > 1 ? t("shortlist.bar.compare", "Compare") : t("shortlist.bar.review", "Review")) + "</a>"
      : "";
    el.innerHTML = '<span class="t">' + esc(t("shortlist.bar", "Shortlist")) + " <b>" + items.length + "</b>/" + MAX + "</span>" +
      items.map((x) => { const label = t("shortlist.remove", "Remove") + " " + (x.name || x.id); return '<span class="it"><span class="nm">' + esc(x.name || x.id) + '</span><button type="button" data-rm="' + esc(x.id) + '" aria-label="' + esc(label) + '"><span aria-hidden="true">×</span><span class="sr">' + esc(label) + "</span></button></span>"; }).join("") +
      go + '<button type="button" class="clr">' + esc(t("shortlist.clear", "Clear")) + "</button>" +
      (notice ? '<span class="msg" role="status">' + esc(notice) + "</span>" : "");
    el.onclick = (e) => {
      const rm = e.target.closest("button[data-rm]");
      if (rm) remove(rm.getAttribute("data-rm"));
      if (e.target.closest(".clr")) save([]);
    };
  }

  document.addEventListener("dc:record", (ev) => {
    const detail = ev.detail || {}, r = detail.r, host = detail.host;
    if (!r || !r.id || !host) return;
    const head = host.querySelector(".dc-head");
    if (!head || head.querySelector(".dc-cmpbtn")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dc-cmpbtn";
    const paint = () => {
      const on = has(r.id);
      b.textContent = on ? t("shortlist.in", "In your shortlist") : t("shortlist.add", "Add to shortlist");
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    };
    b.addEventListener("click", () => {
      if (has(r.id)) remove(r.id);
      else add({ id: r.id, name: r.name, cc: r.cc || "" });
      paint();
    });
    document.addEventListener("dc:compare", paint);
    head.appendChild(b);
    paint();
  });

  function mwText(n) { return n >= 1000 ? fmt(n / 1000, 2) + " GW" : fmt(Math.abs(n - Math.round(n)) < 1e-6 ? Math.round(n) : n, Math.abs(n - Math.round(n)) < 1e-6 ? 0 : 2) + " MW"; }
  function numCsv(n) { return Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : String(Math.round(n * 100) / 100); }
  function reported(e, s, key) {
    if (e && e[key] != null && e[key] !== "" && !isNaN(Number(e[key]))) return { n: Number(e[key]), basis: "estimate" };
    if (s && s[key] != null && s[key] !== "" && !isNaN(Number(s[key]))) {
      const fromEpoch = !!(s.ai || (s.sources && s.sources.indexOf("epoch") >= 0));
      return { n: Number(s[key]), basis: fromEpoch ? "estimate" : "unstated" };
    }
    return null;
  }
  function httpUrl(u) {
    try {
      const x = new URL(u, location.href);
      if (x.protocol === "https:" || x.protocol === "http:") return x.href;
    } catch (e) {}
    return "";
  }
  function facilityId(id, s) {
    const oid = (s && s.osm && s.osm[0]) || (/^[nwr]\d+$/.test(id) ? id : "");
    return "ODC-" + String(oid || id).toUpperCase();
  }
  function sourceItems(id, s, e) {
    const items = [];
    const seen = {};
    const push = (title, url) => {
      const href = httpUrl(url);
      if (!title || !href || seen[href]) return;
      seen[href] = 1;
      items.push({ title: String(title), url: href });
    };
    const osm = (s && s.osm) || [];
    osm.slice(0, 8).forEach((o) => { if (o && OSM_KIND[o[0]]) push("OpenStreetMap " + o, "https://www.openstreetmap.org/" + OSM_KIND[o[0]] + "/" + o.slice(1)); });
    if (!osm.length && /^[nwr]\d+$/.test(id)) push("OpenStreetMap " + id, "https://www.openstreetmap.org/" + OSM_KIND[id[0]] + "/" + id.slice(1));
    if ((s && s.sources && s.sources.indexOf("epoch") >= 0) || e) push("Epoch AI, AI data centers", "https://epoch.ai/data/ai-data-centers");
    ((e && e.sources) || []).forEach((x) => { if (x && x.url && x.title) push(x.title, x.url); });
    if (s && s.wikidata && /^Q\d+$/.test(s.wikidata)) push("Wikidata " + s.wikidata, "https://www.wikidata.org/wiki/" + s.wikidata);
    return items;
  }
  function addPlace(bits, v) {
    const text = v == null ? "" : String(v).trim();
    if (!text || bits.some((b) => b.toLowerCase() === text.toLowerCase())) return;
    bits.push(text);
  }
  function locationOf(row, s, countries, col) {
    const bits = [];
    if (s) { addPlace(bits, s.address); addPlace(bits, s.city); addPlace(bits, s.postcode); }
    const cc = (row && col.cc != null ? row[col.cc] : "") || (s && s.cc) || "";
    const st = row && col.state != null ? row[col.state] : "";
    if (row) {
      if (col.town != null) addPlace(bits, row[col.town]);
      addPlace(bits, row[col.county]);
      addPlace(bits, cc === "US" && US[st] ? US[st] : st);
      addPlace(bits, (countries && countries[cc]) || cc);
    } else if (s) {
      addPlace(bits, s.county);
      addPlace(bits, s.state);
      addPlace(bits, s.country || cc);
    }
    let text = bits.join(", ");
    if (!text && row && row[col.lat] != null && row[col.lon] != null) text = Number(row[col.lat]).toFixed(5) + ", " + Number(row[col.lon]).toFixed(5);
    const approx = !!((row && col.flags != null && String(row[col.flags] || "").indexOf("~") >= 0) || (s && s.approx));
    return { text: text, approx: approx && !!text };
  }

  function table(host) {
    let gen = 0;
    let lead = host.previousElementSibling;
    for (let i = 0; lead && i < 4 && !lead.classList.contains("dc-lead"); i++) lead = lead.previousElementSibling;
    if (lead && lead.classList.contains("dc-lead")) {
      lead.textContent = t("shortlist.lead", "Add up to four facilities to a shortlist kept in this browser, then line them up here. The table shows the operator, the location, power where a figure is reported, the status and the sources. Anything this catalogue does not report is marked unknown.");
    }
    const draw = async () => {
      const g = ++gen;
      const mine = load();
      const mineIds = mine.map((x) => x.id);
      const paramAll = parseIds(new URLSearchParams(location.search).get("ids"));
      const param = paramAll.slice(0, MAX);
      const mode = param.length && !sameIds(param, mineIds) ? "shared" : "shortlist";
      const ids = mode === "shared" ? param : mineIds;
      const dropped = paramAll.length > MAX;
      if (mode === "shortlist") writeIds(ids);
      if (!ids.length) {
        host.innerHTML = '<p class="dc-cmp-empty">' + esc(t("shortlist.empty", "Nothing is on the shortlist yet.")) + " " +
          esc(t("shortlist.empty.how", "Open a facility from the")) + ' <a href="directory.html">' + esc(t("shortlist.empty.dir", "directory")) + "</a>, " +
          esc(t("shortlist.empty.the", "the")) + ' <a href="map.html">' + esc(t("shortlist.empty.map", "map")) + "</a> " +
          esc(t("shortlist.empty.or", "or the")) + ' <a href="ai.html">' + esc(t("shortlist.empty.ai", "AI campuses")) + "</a> " +
          esc(t("shortlist.empty.press", "and press Add to shortlist.")) + "</p>";
        document.dispatchEvent(new CustomEvent("dc:translate"));
        return;
      }
      host.innerHTML = '<div class="dc-loading">' + esc(t("shortlist.loading", "Lining them up…")) + "</div>";
      let P;
      try { P = await get("points.json"); } catch (e) {
        if (g !== gen) return;
        host.innerHTML = '<p class="dc-cmp-empty">' + esc(t("shortlist.err", "The comparison could not be loaded right now. Please try again in a minute.")) + "</p>";
        return;
      }
      if (g !== gen) return;
      const [summary, ai, pages] = await Promise.all([
        get("summary.json").catch(() => ({})),
        get("ai.json").catch(() => []),
        get("pages.json").catch(() => ({ site: {} }))
      ]);
      if (g !== gen) return;
      const col = {};
      (P.cols || []).forEach((k, i) => (col[k] = i));
      const byId = {};
      (P.rows || []).forEach((row) => { if (row && col.id != null) byId[row[col.id]] = row; });
      const aiBy = {};
      (Array.isArray(ai) ? ai : []).forEach((e) => { if (e && e.slug) aiBy[e.slug] = e; });
      const countries = (summary && summary.country_names) || {};
      const ccHint = {};
      mine.forEach((x) => { if (x.cc) ccHint[x.id] = x.cc; });
      const ccs = [];
      ids.forEach((id) => {
        const row = byId[id];
        const cc = (row && col.cc != null && row[col.cc]) || ccHint[id] || "";
        if (/^[A-Za-z]{2}$/.test(cc) && ccs.indexOf(cc) < 0) ccs.push(cc);
      });
      const sitesBy = {};
      await Promise.all(ccs.map((cc) => get("sites/" + cc + ".json").then((a) => { (a || []).forEach((s) => { if (s && s.id) sitesBy[s.id] = s; }); }).catch(() => {})));
      if (g !== gen) return;
      const pagesSite = (pages && pages.site) || {};
      const cols = ids.map((id) => {
        const row = byId[id] || null;
        const s = sitesBy[id] || null;
        const e = aiBy[id] || null;
        const stored = mine.find((x) => x.id === id) || { id: id, name: "", cc: "" };
        const known = !!(row || s || e);
        const name = (row && col.name != null && row[col.name]) || (s && (s.title || s.name)) || (e && e.name) || stored.name || id;
        const op = (row && col.operator != null && row[col.operator]) || (s && s.operator) || "";
        const status = (row && col.status != null && row[col.status]) || (s && s.status) || (e && e.status) || "";
        const loc = locationOf(row, s, countries, col);
        const today = reported(e, s, "power_mw");
        const planned = reported(e, s, "power_mw_planned");
        const basisEn = (p) => !p ? UNK : p.basis === "estimate" ? "Epoch AI estimate" : "Reported, source not stated in this record";
        const sources = sourceItems(id, s, e);
        const fid = facilityId(id, s);
        const record = httpUrl(pagesSite[id] || ("site.html?id=" + encodeURIComponent(id)));
        const correction = httpUrl("contact.html?subject=" + encodeURIComponent("Correction: " + name + " (" + fid + ")"));
        const cc = (row && col.cc != null && row[col.cc]) || stored.cc || "";
        let statusBasis = "", statusBasisEn = "";
        if (status) {
          statusBasis = e ? t("shortlist.status.epoch", "Reported by Epoch AI. Not independently verified.") : t("shortlist.status.osm", "As mapped in OpenStreetMap. Not independently verified.");
          statusBasisEn = e ? "Reported by Epoch AI. Not independently verified." : "As mapped in OpenStreetMap. Not independently verified.";
        }
        return { id: id, known: known, name: name, cc: cc, op: op, status: status, statusBasis: statusBasis, statusBasisEn: statusBasisEn, loc: loc, today: today, planned: planned, basisEn: basisEn, sources: sources, record: record, correction: correction, catalogueName: known ? name : "" };
      });
      const cur = load();
      let renamed = false;
      cols.forEach((x) => {
        const i = cur.findIndex((item) => item.id === x.id);
        if (i < 0 || !x.catalogueName) return;
        if (x.catalogueName !== cur[i].name || (x.cc && x.cc !== cur[i].cc)) {
          cur[i] = { id: x.id, name: x.catalogueName, cc: x.cc || cur[i].cc };
          renamed = true;
        }
      });
      if (renamed) { try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) {} bar(); }
      const missing = ids.filter((id) => !has(id));
      const basisText = (p) => !p ? t("shortlist.unknown", "unknown") : p.basis === "estimate" ? t("shortlist.power.estimate", "Epoch AI estimate") : t("shortlist.power.unstated", "Reported, source not stated in this record");
      const powerHtml = (p) => !p ? unknown() : esc(mwText(p.n)) + '<small class="est">' + esc(basisText(p)) + "</small>";
      const powerCsv = (p) => p ? numCsv(p.n) : UNK;
      const locText = (x) => x.loc.text ? x.loc.text + (x.loc.approx ? " (" + t("shortlist.approx", "approximate") + ")" : "") : "";
      const locCsv = (x) => x.loc.text ? x.loc.text + (x.loc.approx ? " (approximate)" : "") : UNK;
      const srcText = (x) => x.sources.length ? x.sources.map((s) => s.title + " (" + s.url + ")").join("; ") : UNK;
      const srcHtml = (x) => x.sources.length ? '<ul class="srcs">' + x.sources.map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + "</a></li>").join("") + "</ul>" : unknown();
      const share = new URL(pageHref(ids), location.href).href;
      const banner = mode === "shared"
        ? '<p class="dc-cmp-note">' + esc(t("shortlist.shared", "This is a shared comparison. It is not your shortlist until you save it.")) +
          (missing.length ? ' <button type="button" data-act="save">' + esc(t("shortlist.save", "Save to my shortlist")) + "</button>" : " " + esc(t("shortlist.saved", "These facilities are already on your shortlist."))) + "</p>"
        : (ids.length < 2 ? '<p class="dc-cmp-note">' + esc(t("shortlist.needtwo", "Add another facility to compare them side by side.")) + "</p>" : "");
      const rows = [
        [t("shortlist.field.operator", "Operator"), (x) => x.op ? esc(x.op) : unknown()],
        [t("shortlist.field.location", "Location"), (x) => x.loc.text ? esc(locText(x)) : unknown()],
        [t("shortlist.field.status", "Status"), (x) => x.status ? esc(x.status) + (x.statusBasis ? '<small class="est">' + esc(x.statusBasis) + "</small>" : "") : unknown()],
        [t("shortlist.field.power", "Power today"), (x) => powerHtml(x.today)],
        [t("shortlist.field.power.planned", "Power when finished"), (x) => powerHtml(x.planned)],
        [t("shortlist.field.sources", "Sources"), srcHtml],
        [t("shortlist.field.record", "Record"), (x) => '<a href="' + esc(x.record) + '">' + esc(t("shortlist.open", "Open record")) + "</a>"],
        [t("shortlist.field.correction", "Correction"), (x) => '<a href="' + esc(x.correction) + '">' + esc(t("shortlist.correct", "Suggest a correction")) + "</a>"]
      ];
      host.innerHTML = banner +
        (dropped ? '<p class="dc-cmp-note">' + esc(t("shortlist.trimmed", "A comparison shows the first four facilities in the link.")) + "</p>" : "") +
        '<div class="dc-cmp-tools"><div class="dc-cmp-share"><label>' + esc(t("shortlist.link", "Comparison link")) + ' <input readonly value="' + esc(share) + '"></label>' +
        '<button type="button" data-act="copy">' + esc(t("shortlist.copy", "Copy link")) + "</button></div>" +
        '<button type="button" data-act="csv">' + esc(t("shortlist.csv", "Export CSV")) + "</button>" +
        '<a class="btn" href="contact.html">' + esc(t("shortlist.contact", "Contact")) + "</a></div>" +
        '<div class="dc-cmp-wrap"><table class="dc-cmp"><caption class="sr">' + esc(t("shortlist.caption", "Comparison of shortlisted facilities")) + "</caption><thead><tr><th scope=\"col\"><span class=\"sr\">" + esc(t("shortlist.field.fact", "Fact")) + "</span></th>" +
        cols.map((x) => '<th scope="col"><a href="' + esc(x.record) + '">' + esc(x.name) + "</a>" +
          (x.known ? "" : '<small class="est">' + esc(t("shortlist.missing", "Not in the catalogue")) + "</small>") +
          '<button type="button" data-rm="' + esc(x.id) + '" aria-label="' + esc(t("shortlist.remove", "Remove")) + " " + esc(x.name) + '">' + esc(t("shortlist.remove", "Remove")) + "</button></th>").join("") +
        "</tr></thead><tbody>" +
        rows.map(([label, html]) => "<tr><th scope=\"row\">" + esc(label) + "</th>" + cols.map((x) => "<td>" + html(x) + "</td>").join("") + "</tr>").join("") +
        "</tbody></table></div>" +
        '<p class="dc-small">' + esc(t("shortlist.note", "Operator, location and status are as mapped in OpenStreetMap, or as reported by Epoch AI for the campuses it tracks. Status is not independently verified by Only Data Centers. Power is shown only where the catalogue has a figure. Figures from Epoch AI are estimates. Unknown means this catalogue does not report the figure. Price, availability and capacity this catalogue does not contain are not shown.")) + "</p>";
      const csvEscape = (v) => {
        let s = v == null ? "" : String(v);
        if (/^[=+\-@]/.test(s)) s = "'" + s;
        return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const csv = () => {
        const head = ["id", "name", "operator", "location", "status", "status_basis", "power_mw", "power_mw_basis", "power_mw_planned", "power_mw_planned_basis", "sources", "record_url", "correction_url"];
        const lines = [head.join(",")];
        cols.forEach((x) => {
          const rec = [x.id, x.name, x.op || UNK, locCsv(x), x.status || UNK, x.statusBasisEn || UNK, powerCsv(x.today), x.basisEn(x.today), powerCsv(x.planned), x.basisEn(x.planned), srcText(x), x.record, x.correction];
          lines.push(rec.map(csvEscape).join(","));
        });
        const blob = new Blob(["\uFEFF" + lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "only-data-centers-comparison.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
      const copy = (btn) => {
        const done = () => {
          const prev = btn.textContent;
          btn.textContent = t("shortlist.copied", "Copied");
          setTimeout(() => { if (btn.isConnected) btn.textContent = prev; }, 1600);
        };
        const select = () => { const input = $(".dc-cmp-share input", host); if (input) { input.focus(); input.select(); } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(share).then(done, select);
        else {
          select();
          try { if (document.execCommand("copy")) done(); } catch (e) {}
        }
      };
      host.onclick = (e) => {
        const rm = e.target.closest("button[data-rm]");
        if (rm) {
          const id = rm.getAttribute("data-rm");
          if (mode === "shared") { writeIds(ids.filter((x) => x !== id)); draw(); }
          else remove(id);
          return;
        }
        if (e.target.closest("[data-act=copy]")) { copy(e.target.closest("[data-act=copy]")); return; }
        if (e.target.closest("[data-act=csv]")) { csv(); return; }
        if (e.target.closest("[data-act=save]")) {
          ids.forEach((id) => {
            if (has(id)) return;
            const x = cols.find((c) => c.id === id);
            add({ id: id, name: (x && x.catalogueName) || "", cc: (x && x.cc) || "" });
          });
        }
      };
      document.dispatchEvent(new CustomEvent("dc:translate"));
    };
    document.addEventListener("dc:compare", draw);
    draw();
  }

  function boot() { bar(); document.querySelectorAll(".dc-compare").forEach(table); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === LEGACY) emit(); });
})();
