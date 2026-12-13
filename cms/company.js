/* ===================== ONLY DATA CENTERS: COMPANY PAGES (styles: cms/company.css) =====================
   The company pages (<op>-data-centers.html from tools/build_pages.py) carry their spending and AI campuses as text.
   This adds the latest headlines that name the company (data/news/news.json on GitHub, refreshed twice a day), above the map. */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NEWS = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/news.json";
  const TODAY = new Date().toISOString().slice(0, 10);
  const ago = (d) => { const n = Math.round((Date.parse(TODAY) - Date.parse(d)) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 14 ? n + " days ago" : d; };
  function boot() {
    const host = document.querySelector(".dc-company[data-op]");
    if (!host) return;
    const names = [host.getAttribute("data-op")].concat((host.getAttribute("data-alias") || "").split("|").filter(Boolean));
    fetch(NEWS, { cache: "no-cache" }).then((r) => r.ok ? r.json() : { items: [] }).then((j) => {
      const list = (j.items || []).filter((i) => (i.companies || []).some((c) => names.includes(c))).slice(0, 8);
      if (!list.length) return;
      const sec = document.createElement("section");
      sec.className = "dc-co-news";
      sec.innerHTML = "<h2>In the news</h2><ul class=\"dc-newslist\">" + list.map((i) =>
        '<li class="dc-ni"><a href="' + esc(i.url) + '" target="_blank" rel="nofollow noopener">' + esc(i.title) + "</a><small>" + esc(i.source) + " · " + esc(ago(i.date)) +
        ((i.states || []).length ? " · " + esc(i.states.join(", ")) : "") + "</small></li>").join("") + '</ul><p><a href="news.html?co=' + encodeURIComponent(names[0]) + '">More news →</a></p>';
      const map = [...host.querySelectorAll("h2")].find((h) => /^Map$/i.test(h.textContent.trim()));
      if (map) map.before(sec); else host.appendChild(sec);
    }).catch(() => {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
