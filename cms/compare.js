/* ===================== ODC MATRIX: COMPARE (styles: cms/compare.css) =====================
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

  const PRESETS = [
    ["2+ GW frontier megacampuses", "Compare the four largest planned AI training complexes in the U.S.", ["microsoft-fairwater-wisconsin", "meta-hyperion", "colossus-2", "anthropic-amazon-new-carlisle"]],
    ["Stargate & hyperscale wave", "Compare operating and planned gigawatt builds across Texas, New Mexico, Ohio, and Indiana.", ["openai-stargate-abilene", "openai-stargate-new-mexico", "meta-prometheus", "google-fort-wayne"]],
    ["Global & regional corridors", "Compare Abu Dhabi, Wisconsin, Iowa, and Texas grid mixes, power, and scale.", ["openai-stargate-uae", "microsoft-fairwater-wisconsin", "qts-cedar-rapids", "goodnight"]],
  ];
  const csvCell = (s) => {
    const t = String(s == null ? "" : s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const sharedIds = () => {
    const q = new URLSearchParams(location.search).get("ids");
    if (!q) return [];
    const seen = new Set();
    return q.split(",").map((s) => s.trim()).filter((s) => s && !seen.has(s) && seen.add(s)).slice(0, MAX);
  };
  const sameIds = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  // compare.html
  function table(host) {
    const draw = async () => {
      const saved = load();
      const urlIds = sharedIds();
      const usingShared = urlIds.length >= 2;
      const listIds = usingShared ? urlIds : saved.map((x) => x.id);

      const renderPresets = () =>
        '<section class="dc-cmp-presets" aria-label="Quick comparisons"><h2>Quick comparisons</h2><div class="dc-cmp-preset-grid">' +
        PRESETS.map(([title, desc], i) =>
          '<button type="button" class="dc-cmp-preset" data-preset="' + i + '"><b>' + esc(title) + "</b><span>" + esc(desc) + "</span></button>"
        ).join("") + "</div></section>";

      if (listIds.length < 2) {
        host.innerHTML = '<p class="dc-cmp-empty">' + (saved.length ? "One site is picked: " + esc(saved[0].name) + ". Pick at least one more, or try a preset below." : "Nothing is picked yet.") +
          ' Open any site in the <a href="directory.html">directory</a>, the <a href="map.html">map</a> or the <a href="ai.html">AI campuses</a> and press <b>+ Compare</b>.</p>' +
          renderPresets();
        host.onclick = async (e) => {
          const pb = e.target.closest("button[data-preset]");
          if (!pb) return;
          const ids = PRESETS[+pb.dataset.preset][2];
          pb.disabled = true;
          try {
            const P = await get("points.json");
            const c = {}; P.cols.forEach((k, i) => (c[k] = i));
            const byId = {}; P.rows.forEach((row) => (byId[row[c.id]] = row));
            save(ids.filter((id) => byId[id]).map((id) => ({ id, name: byId[id][c.name], cc: byId[id][c.cc] })));
          } catch (err) {
            pb.disabled = false;
          }
        };
        return;
      }

      host.innerHTML = '<div class="dc-loading">Lining them up…</div>';
      const [P, ai, G, PG] = await Promise.all([get("points.json"), get("ai.json"), get("grid.json").catch(() => ({})), get("pages.json").catch(() => ({ site: {} }))]);
      const c = {}; P.cols.forEach((k, i) => (c[k] = i));
      const byId = {}; P.rows.forEach((row) => (byId[row[c.id]] = row));
      const aiBy = {}; ai.forEach((e) => (aiBy[e.slug] = e));
      const list = listIds.map((id) => {
        const row = byId[id];
        return row ? { id, name: row[c.name], cc: row[c.cc] } : null;
      }).filter(Boolean);
      if (list.length < 2) {
        if (usingShared) {
          history.replaceState(history.state, "", location.pathname);
        }
        host.innerHTML = '<p class="dc-cmp-empty">Fewer than two matching sites were found in the catalogue. Pick a preset below or add sites from the <a href="directory.html">directory</a>.</p>' + renderPresets();
        host.onclick = (e) => {
          const pb = e.target.closest("button[data-preset]");
          if (!pb) return;
          const ids = PRESETS[+pb.dataset.preset][2];
          save(ids.filter((id) => byId[id]).map((id) => ({ id, name: byId[id][c.name], cc: byId[id][c.cc] })));
        };
        return;
      }
      const sitesBy = {};
      await Promise.all([...new Set(list.map((x) => x.cc || "XX"))].map((cc) => get("sites/" + cc + ".json").then((a) => a.forEach((s) => (sitesBy[s.id] = s))).catch(() => {})));
      const cols = list.map((x) => {
        const row = byId[x.id]; if (!row) return null;
        const e = aiBy[x.id] || null, s = sitesBy[x.id] || {}, st = row[c.state], gs = row[c.cc] === "US" ? (G.us_states || {})[st] : (G.countries || {})[row[c.cc]];
        return { id: x.id, name: row[c.name], cc: row[c.cc], url: (PG.site && PG.site[x.id]) || "site.html?id=" + encodeURIComponent(x.id), op: row[c.operator] || (e && e.owner[0] && e.owner[0].name) || "",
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
      const shareUrl = location.origin + location.pathname + "?ids=" + cols.map((x) => encodeURIComponent(x.id)).join(",");
      const showSharedBanner = usingShared && !sameIds(cols.map((x) => x.id), saved.map((x) => x.id));
      host.innerHTML =
        (showSharedBanner
          ? '<div class="dc-cmp-shared"><span>Viewing a shared comparison.</span><button type="button" data-save-shared="1">Save to my comparison</button></div>'
          : "") +
        '<div class="dc-cmp-actions">' +
          '<button type="button" data-copy-link="1">Copy comparison link</button>' +
          '<button type="button" data-dl-csv="1">Download CSV</button>' +
          '<button type="button" class="dc-cmp-clear" data-clear="1">Clear all</button>' +
        "</div>" +
        '<div class="dc-cmp-wrap"><table class="dc-cmp"><thead><tr><th scope="col"><span class="sr">Fact</span></th>' +
        cols.map((x) => '<th scope="col"><a href="' + esc(x.url) + '">' + esc(x.name) + '</a><button type="button" data-rm="' + esc(x.id) + '" aria-label="Remove ' + esc(x.name) + '">Remove</button></th>').join("") + "</tr></thead><tbody>" +
        rows.map(([k, f]) => '<tr><th scope="row">' + k + "</th>" + cols.map((x) => "<td>" + (f(x) || '<span class="na">—</span>') + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>" +
        '<p class="dc-small">Power, computing power, cost and water are Epoch AI’s estimates, known for the frontier AI campuses; footprints are as mapped in OpenStreetMap; grid figures are for the state (U.S., EIA) or country (Ember via Our World in Data). A dash means it isn’t known.</p>' +
        renderPresets();

      host.onclick = async (e) => {
        const rm = e.target.closest("button[data-rm]");
        if (rm) {
          const rid = rm.getAttribute("data-rm");
          if (usingShared) {
            const next = cols.filter((x) => x.id !== rid).map((x) => x.id);
            history.replaceState(history.state, "", next.length >= 2 ? location.pathname + "?ids=" + next.map(encodeURIComponent).join(",") : location.pathname);
            draw();
          } else {
            save(load().filter((x) => x.id !== rid));
          }
          return;
        }
        if (e.target.closest("button[data-save-shared]")) {
          save(cols.map((x) => ({ id: x.id, name: x.name, cc: x.cc })));
          return;
        }
        if (e.target.closest("button[data-clear]")) {
          if (usingShared) history.replaceState(history.state, "", location.pathname);
          save([]);
          return;
        }
        const cp = e.target.closest("button[data-copy-link]");
        if (cp) {
          try { await navigator.clipboard.writeText(shareUrl); cp.textContent = "Copied link"; }
          catch { prompt("Copy this comparison link:", shareUrl); }
          setTimeout(() => { cp.textContent = "Copy comparison link"; }, 1800);
          return;
        }
        if (e.target.closest("button[data-dl-csv]")) {
          const lines = [[csvCell("Fact"), ...cols.map((x) => csvCell(x.name))].join(",")];
          rows.forEach(([k, f]) => lines.push([csvCell(k), ...cols.map((x) => csvCell(f(x) || ""))].join(",")));
          const blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv;charset=utf-8" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "odc-matrix-comparison.csv";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1500);
          return;
        }
        const pb = e.target.closest("button[data-preset]");
        if (pb) {
          const ids = PRESETS[+pb.dataset.preset][2];
          if (usingShared) history.replaceState(history.state, "", location.pathname);
          save(ids.filter((id) => byId[id]).map((id) => ({ id, name: byId[id][c.name], cc: byId[id][c.cc] })));
        }
      };
    };
    document.addEventListener("dc:compare", draw); draw();
  }

  function boot() { bar(); document.querySelectorAll(".dc-compare").forEach(table); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("storage", (e) => { if (e.key === KEY) { bar(); document.dispatchEvent(new CustomEvent("dc:compare")); } });
})();
