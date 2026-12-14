/* ===================== ONLY DATA CENTERS: SMALL LOGOS (styles: cms/logos.css) =====================
   Puts an organisation's small logo (its website icon, from tools/logos.py, kept in data/logos/ on GitHub) before its name
   wherever the name stands alone in a list: table cells, chips, the spending race, the pipeline's lists and timeline, the
   satellite cards and the company page title. AI campuses are in the index by name (their company's logo). Tables the
   pages redraw (filters, sorting, "show more") are caught by watching the page. Names without a logo are left as they are. */
(function () {
  "use strict";
  const BASE = window.ODC_LOGO_BASE || "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/logos/";
  const SEL = "td, .dc-chips a, .dc-chips span, .dc-race a, .dc-race span, .dc-quarters li > a, .dc-satcard h3 a, .dc-gantt .n";
  let IDX = null, LOW = null, busy = false;
  const key = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
  function find(text) {
    let t = text.replace(/\s+/g, " ").trim();
    if (!t || t.length > 70) return null;
    if (LOW[key(t)]) return LOW[key(t)];
    const m = t.match(/^(.*?)\s*(?:\d[\d,]*|\(.*\))$/);       // "Equinix 119", "OpenAI (United States)"
    return m && m[1] ? LOW[key(m[1])] || null : null;
  }
  function icon(file, big) {
    const im = document.createElement("img");
    im.className = "dc-logo" + (big ? " big" : ""); im.src = BASE + file; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
    im.width = im.height = big ? 40 : 16;
    im.onerror = () => im.remove();
    return im;
  }
  function decorate(root) {
    root.querySelectorAll(SEL).forEach((el) => {
      if (el.dataset.logo) return;
      el.dataset.logo = "1";
      let target = el;
      if (el.tagName === "TD") {   // plain text, or a single link and nothing else
        const kids = el.children;
        if (kids.length === 1 && kids[0].tagName === "A" && el.textContent.trim() === kids[0].textContent.trim()) target = kids[0];
        else if (kids.length) return;
      }
      if (target.querySelector(".dc-logo")) return;
      // the build timeline's names carry the owner and country underneath: judge by the name alone
      const text = el.classList.contains("n") && el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.textContent : target.textContent;
      const f = find(text);
      if (!f) return;
      // in a table, keep the logo and the name side by side as one unit, so a name that wraps stays beside its logo
      if (target.tagName === "TD") {
        const row = document.createElement("span"); row.className = "dc-logo-row";
        while (target.firstChild) row.appendChild(target.firstChild);
        target.appendChild(row); target = row;
      } else if (target.tagName === "A" && target.parentElement && target.parentElement.tagName === "TD") target.classList.add("dc-logo-row");
      target.prepend(icon(f));
    });
    const co = root.querySelector && root.querySelector(".dc-company[data-op] .dc-head h1");
    if (co && !co.querySelector(".dc-logo")) {
      const f = LOW[key(co.closest(".dc-company").getAttribute("data-op"))];
      if (f) co.prepend(icon(f, true));
    }
  }
  function run() {
    if (busy) return; busy = true;
    requestAnimationFrame(() => { busy = false; decorate(document); });
  }
  function boot() {
    fetch(BASE + "index.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : {}).then((j) => {
      IDX = j; LOW = {}; Object.entries(IDX).forEach(([n, f]) => (LOW[key(n)] = f));
      decorate(document);
      const main = document.querySelector("main") || document.body;
      new MutationObserver(run).observe(main, { childList: true, subtree: true });
    }).catch(() => {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
