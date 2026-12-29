/* ===================== ONLY DATA CENTERS: PHOTOS (styles: cms/photos.css) =====================
   Freely licensed photos from Wikimedia Commons, placed on pages by dc/photos.json (tools/commons_photos.py from
   data/photo_picks.json): each page lists where its photos go, either "top" (under the title and lead) or after the first
   paragraph that follows a heading with that text; site records get theirs under the title (dc:record from dc.js).
   Site records without hand-picked photos get the ones tools/site_photos.py found for that site (dc/site_photos.json).
   Every photo carries its author, licence and a link to its Commons page. */
(function () {
  "use strict";
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let P = null, SP = null;
  const data = () => P || (P = fetch(root() + "dc/photos.json").then((r) => { if (!r.ok) throw new Error("photos " + r.status); return r.json(); }));
  function one(p) {
    const big = p.src, small = /\/1280px-/.test(big) ? big.replace("/1280px-", "/960px-") : "";
    const lic = p.license_url ? '<a href="' + esc(p.license_url) + '" target="_blank" rel="noopener license">' + esc(p.license) + "</a>" : esc(p.license);
    return '<div class="ph"><a class="ph-img" href="' + esc(p.page) + '" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="' + esc(small || big) + '"' +
      (small ? ' srcset="' + esc(small) + " 960w, " + esc(big) + ' 1280w" sizes="(max-width: 700px) 100vw, 60vw"' : "") +
      ' alt="' + esc(p.alt) + '" width="' + p.w + '" height="' + p.h + '"></a><figcaption>' + esc(p.caption) +
      '<small>Photo: ' + esc(p.author || "unknown") + " · " + lic + ' · <a href="' + esc(p.page) + '" target="_blank" rel="noopener">Wikimedia Commons</a></small></figcaption></div>';
  }
  function figure(keys, D) {
    const list = keys.map((k) => D.photos[k]).filter(Boolean);
    if (!list.length) return null;
    const f = document.createElement("figure");
    f.className = "dc-photos n" + Math.min(list.length, 4);
    f.innerHTML = list.map(one).join("");
    return f;
  }
  function slug() {
    const f = location.pathname.split("/").pop().replace(/\.html$/, "");
    return f || "index";
  }
  const norm = (s) => s.replace(/\s+/g, " ").trim().toLowerCase();
  function place(spot, D, main) {
    const fig = figure(spot.photos, D);
    if (!fig) return;
    if (spot.after === "top") {
      const tool = main.querySelector(".dc-map, .dc-dir, .dc-ai, .dc-news, .dc-pipeline, .dc-projects, .dc-places, .dc-near-box, .dc-campus3d, .dc-cc");
      const lead = main.querySelector(".dc-lead") || main.querySelector("h1 + p") || main.querySelector("h1");
      if (tool) tool.after(fig);
      else if (lead) lead.after(fig);
      return;
    }
    const h = $$("h2, h3", main).find((x) => norm(x.textContent) === norm(spot.after));
    if (!h) return;
    let at = h, n = h.nextElementSibling;
    while (n && !/^(H2|H3)$/.test(n.tagName)) { if (n.tagName === "P") { at = n; break; } n = n.nextElementSibling; }
    at.after(fig);
  }
  function boot() {
    const main = document.querySelector("main") || document.body;
    const s = slug();
    data().then((D) => { (D.pages[s] || []).forEach((spot) => place(spot, D, main)); }).catch(() => {});
  }
  document.addEventListener("dc:record", (ev) => {
    const { r, host } = ev.detail;
    // the hand-picked photos first; otherwise the ones tools/site_photos.py found on Commons for this very site
    const site = () => SP || (SP = fetch(root() + "dc/site_photos.json").then((x) => (x.ok ? x.json() : { photos: {}, records: {} })).catch(() => ({ photos: {}, records: {} })));
    data().catch(() => ({ photos: {}, records: {} })).then((D) => ((D.records || {})[r.id] ? D : site())).then((D) => {
      const keys = (D.records || {})[r.id];
      if (!keys || host.querySelector(".dc-photos.rec")) return;
      const fig = figure(keys, D);
      const head = host.querySelector(".dc-head");
      if (fig && head) { fig.classList.add("rec"); head.after(fig); }
    }).catch(() => {});
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
