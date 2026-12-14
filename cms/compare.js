/* ===================== ONLY DATA CENTERS: COMPARE (styles: cms/compare.css) =====================
   A "Compare" button on every site page; the sites picked (up to 4) wait in a bar along the bottom of every page, kept in
   this browser (localStorage "odc-compare", nothing sent anywhere); compare.html (.dc-compare) sets them side by side:
   operator, place, status, power, AI computing power, cost, footprint, water, chips, and the local grid's mix and prices. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";
  const KEY = "odc-compare", MAX = 4;
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.slice(0, MAX) : []; } catch (e) { return []; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, MAX))); } catch (e) {} bar(); document.dispatchEvent(new CustomEvent("dc:compare")); };
  const once = {}; const get = (p) => once[p] || (once[p] = fetch(root() + "dc/" + p).then((r) => { if (!r.ok) throw new Error(p); return r.json(); }));

  // the bar along the bottom of every page, while anything is picked
  function bar() {
    let el = $(".dc-cmpbar"); const list = load();
    if (!list.length) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("aside"); el.className = "dc-cmpbar"; el.setAttribute("aria-label", "Sites to compare"); document.body.appendChild(el); }
    const here = /compare\.html$/.test(location.pathname);
    el.innerHTML = '<span class="t">Compare <b>' + list.length + "</b>/" + MAX + "</span>" +
      list.map((x) => '<span class="it">' + esc(x.name) + '<button type="button" data-rm="' + esc(x.id) + '" aria-label="Remove ' + esc(x.name) + '">×</button></span>').join("") +
      (here ? "" : '<a class="go" href="compare.html">' + (list.length > 1 ? "Compare them" : "Pick one more") + "</a>") + '<button type="button" class="clr">Clear</button>';
    el.onclick = (e) => {
      const rm = e.target.closest("button[data-rm]");
      if (rm) save(load().filter((x) => x.id !== rm.getAttribute("data-rm")));
      if (e.target.closest(".clr")) save([]);
    };
  }

  // the button on each site page
  document.addEventListener("dc:record", (ev) => {
    const { r, host } = ev.detail, head = host.querySelector(".dc-head");
    if (!head || head.querySelector(".dc-cmpbtn")) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "dc-cmpbtn";
    const paint = () => { const on = load().some((x) => x.id === r.id); b.textContent = on ? "✓ In your comparison" : "+ Compare"; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); };
    b.addEventListener("click", () => {
      let list = load();
      if (list.some((x) => x.id === r.id)) list = list.filter((x) => x.id !== r.id);
      else { if (list.length >= MAX) list.shift(); list.push({ id: r.id, name: r.name, cc: r.cc }); }
      save(list); paint();
    });
    document.addEventListener("dc:compare", paint);
    head.appendChild(b); paint();
  });

  // compare.html
  function table(host) {
    const draw = async () => {
      const list = load();
      if (list.length < 2) {
        host.innerHTML = '<p class="dc-cmp-empty">' + (list.length ? "One site is picked: " + esc(list[0].name) + ". Pick at least one more." : "Nothing is picked yet.") +
          ' Open any site in the <a href="directory.html">directory</a>, the <a href="map.html">map</a> or the <a href="ai.html">AI campuses</a> and press <b>+ Compare</b>.</p>';
        return;
      }
      host.innerHTML = '<div class="dc-loading">Lining them up…</div>';
      const [P, ai, G, PG] = await Promise.all([get("points.json"), get("ai.json"), get("grid.json").catch(() => ({})), get("pages.json").catch(() => ({ site: {} }))]);
      const c = {}; P.cols.forEach((k, i) => (c[k] = i));
      const byId = {}; P.rows.forEach((row) => (byId[row[c.id]] = row));
      const aiBy = {}; ai.forEach((e) => (aiBy[e.slug] = e));
      const sitesBy = {};
      await Promise.all([...new Set(list.map((x) => x.cc || "XX"))].map((cc) => get("sites/" + cc + ".json").then((a) => a.forEach((s) => (sitesBy[s.id] = s))).catch(() => {})));
      const cols = list.map((x) => {
        const row = byId[x.id]; if (!row) return null;
        const e = aiBy[x.id] || null, s = sitesBy[x.id] || {}, st = row[c.state], gs = row[c.cc] === "US" ? (G.us_states || {})[st] : (G.countries || {})[row[c.cc]];
        return { id: x.id, name: row[c.name], url: (PG.site && PG.site[x.id]) || "site.html?id=" + encodeURIComponent(x.id), op: row[c.operator] || (e && e.owner[0] && e.owner[0].name) || "",
          where: [row[c.town], row[c.county], st, row[c.cc]].filter(Boolean).join(", "), status: row[c.status] || "", e, s, gs, area: row[c.area_m2] };
      }).filter(Boolean);
      const who = (a) => (a || []).map((o) => esc(o.name)).join(", ");
      const R = [
        ["Operator", (x) => esc(x.op)], ["Where", (x) => esc(x.where)], ["Status", (x) => esc(x.status)],
        ["Power today", (x) => x.e ? mw(x.e.power_mw) : ""], ["Power when finished", (x) => x.e ? mw(x.e.power_mw_planned) : ""],
        ["AI computing power (H100e)", (x) => x.e && x.e.h100e ? fmt(Math.round(x.e.h100e / 1000)) + "k" + (x.e.h100e_planned > x.e.h100e * 1.05 ? " → " + fmt(Math.round(x.e.h100e_planned / 1000)) + "k" : "") : ""],
        ["Chips", (x) => x.e ? esc((x.e.chips_all || []).join(", ")) : ""], ["Capital cost", (x) => x.e && x.e.capex_busd_planned ? "$" + fmt(x.e.capex_busd_planned, 1) + "B" : ""],
        ["Water", (x) => x.e && x.e.water_mgd ? fmt(x.e.water_mgd, 2) + " M gal/day" : ""], ["Footprint", (x) => x.area ? fmt(Math.round(x.area)) + " m²" : ""],
        ["Owner", (x) => x.e ? who(x.e.owner) : ""], ["Used by", (x) => x.e ? who(x.e.users) : ""], ["Energy partners", (x) => x.e ? who(x.e.energy) : ""],
        ["Grid: low-carbon share", (x) => x.gs && x.gs.low_carbon != null ? fmt(x.gs.low_carbon, 1) + "%" : ""],
        ["Grid: biggest source", (x) => { if (!x.gs || !x.gs.mix) return ""; const [k, v] = Object.entries(x.gs.mix).sort((a, b) => b[1] - a[1])[0]; return esc(k.replace(/_/g, " ")) + " " + fmt(v, 0) + "%"; }],
        ["Industrial power price", (x) => x.gs && x.gs.price && x.gs.price.industrial ? fmt(x.gs.price.industrial, 2) + "¢/kWh" : ""]];
      const rows = R.filter(([, f]) => cols.some((x) => f(x)));
      host.innerHTML = '<div class="dc-cmp-wrap"><table class="dc-cmp"><thead><tr><th scope="col"><span class="sr">Fact</span></th>' +
        cols.map((x) => '<th scope="col"><a href="' + esc(x.url) + '">' + esc(x.name) + '</a><button type="button" data-rm="' + esc(x.id) + '" aria-label="Remove ' + esc(x.name) + '">Remove</button></th>').join("") + "</tr></thead><tbody>" +
        rows.map(([k, f]) => '<tr><th scope="row">' + k + "</th>" + cols.map((x) => "<td>" + (f(x) || '<span class="na">—</span>') + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>" +
        '<p class="dc-small">Power, computing power, cost and water are Epoch AI’s estimates, known for the frontier AI campuses; footprints are as mapped in OpenStreetMap; grid figures are for the state (U.S., EIA) or country (Ember via Our World in Data). A dash means it isn’t known.</p>';
      host.onclick = (e) => { const b = e.target.closest("button[data-rm]"); if (b) save(load().filter((x) => x.id !== b.getAttribute("data-rm"))); };
    };
    document.addEventListener("dc:compare", draw); draw();
  }

  function boot() { bar(); document.querySelectorAll(".dc-compare").forEach(table); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("storage", (e) => { if (e.key === KEY) { bar(); document.dispatchEvent(new CustomEvent("dc:compare")); } });
})();
