/* ===================== ONLY DATA CENTERS: HOMEPAGE PATHS (styles: cms/home.css) =====================
   .dc-home on the homepage, directly under the hero's one button ("Explore the map").
   Four audience paths. Every figure is read from dc/summary.json; nothing is hardcoded.
   AI campus power is Epoch AI's estimate and is labelled as an estimate.
   t(key, en) returns the English fallback. Keys are for the i18n integrator (do not edit i18n/*.txt here).
   Wiring (one block, kept by cms-build.js withBlocks because the name is 2–8 letters): append
     live = block(live, "HOME", await (await raw("cms/home." + ext)).text());
   to site.js (ext js) and style.css (ext css). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  // key-style fallback: English until the integrator adds the key. Visible text is always the English.
  const t = (key, en) => en;

  function fig(parts) {
    const bits = parts.filter(Boolean);
    if (!bits.length) return "";
    return '<p class="dc-home-fig">' + bits.join(' <span class="dc-home-sep">·</span> ') + "</p>";
  }
  const nbit = (n, oneKey, one, manyKey, many) => n == null ? "" : "<b>" + esc(fmt(n)) + "</b> " + esc(t(n === 1 ? oneKey : manyKey, n === 1 ? one : many));
  const pbit = (label, key, en) => label ? "<b>" + esc(label) + "</b> " + esc(t(key, en)) : "";

  function paths(s) {
    s = s || {};
    const total = num(s.total), named = num(s.named), ai = num(s.ai);
    const today = num(s.ai_power_mw), planned = num(s.ai_power_mw_planned);
    const usRow = Array.isArray(s.countries) ? s.countries.find((c) => c && c[0] === "US") : null;
    const us = usRow ? num(usRow[1]) : null;
    const link = (href, key, en) => '<li><a href="' + href + '">' + esc(t(key, en)) + "</a></li>";
    const card = (audKey, aud, titleKey, title, textKey, text, figure, links) =>
      '<article class="dc-card dc-home-card"><p class="dc-kicker">' + esc(t(audKey, aud)) + "</p><h3>" + esc(t(titleKey, title)) + "</h3>" +
      '<p class="dc-home-text">' + esc(t(textKey, text)) + "</p>" + figure + '<ul class="dc-home-links">' + links + "</ul></article>";

    const aiFig = fig([
      nbit(ai, "home.path.ai.one", "AI campus", "home.path.ai.many", "AI campuses"),
      pbit(today ? mw(today) : "", "home.path.ai.today", "estimated today"),
      pbit(planned ? mw(planned) : "", "home.path.ai.planned", "estimated when finished")
    ]);
    const buyFig = fig([nbit(total, "home.path.buy.one", "site in the catalogue", "home.path.buy.many", "sites in the catalogue")]);
    const resFig = (named != null && total != null) ? fig(["<b>" + esc(fmt(named)) + "</b> " + esc(t("home.path.research.of", "of")) + " <b>" + esc(fmt(total)) + "</b> " +
      esc(t(named === 1 ? "home.path.research.named.one" : "home.path.research.named.many", named === 1 ? "site has a name on the map" : "sites have a name on the map"))]) : "";
    const nearFig = fig([nbit(us, "home.path.near.one", "site mapped in the United States", "home.path.near.many", "sites mapped in the United States")]);

    return '<div class="dc-card dc-home-intro"><p class="dc-kicker">' + esc(t("home.paths.kicker", "Or choose a path")) + "</p>" +
      '<p class="dc-lead">' + esc(t("home.paths.lead", "Each path opens the pages for a narrower question. The catalogue is mapped, not verified.")) + "</p></div>" +
      '<div class="dc-cards dc-home-grid">' +
      card("home.path.ai.aud", "AI campuses", "home.path.ai.title", "See the campuses",
        "home.path.ai.text", "The AI campuses Epoch AI tracks, with estimated power today and when they are finished.", aiFig,
        link("ai.html", "home.path.ai.link.campuses", "AI campuses") + link("pipeline.html", "home.path.ai.link.pipeline", "Pipeline") + link("map.html?ai=1", "home.path.ai.link.map", "On the map")) +
      card("home.path.buy.aud", "Site selection", "home.path.buy.title", "Find and compare sites",
        "home.path.buy.text", "Search the catalogue by name, company or place, and compare records side by side. Only figures a public source reports are shown.", buyFig,
        link("map.html", "home.path.buy.link.map", "Map") + link("directory.html", "home.path.buy.link.dir", "Directory") + link("compare.html", "home.path.buy.link.compare", "Compare") + link("companies.html", "home.path.buy.link.companies", "Companies")) +
      card("home.path.research.aud", "Research and reporting", "home.path.research.title", "Check the sources",
        "home.path.research.text", "How the catalogue is built, which companies run the mapped sites, and which AI campuses are under construction or expanding.", resFig,
        link("methodology.html", "home.path.research.link.method", "Methodology") + link("directory.html", "home.path.research.link.dir", "Directory") + link("companies.html", "home.path.research.link.companies", "Companies") + link("pipeline.html", "home.path.research.link.pipeline", "Pipeline")) +
      card("home.path.near.aud", "Near you", "home.path.near.title", "What's mapped nearby",
        "home.path.near.text", "For a U.S. ZIP code or city, see what is mapped nearby. Anywhere else, use the map or browse by country, state and county.", nearFig,
        link("near.html", "home.path.near.link.near", "What's near me") + link("places.html", "home.path.near.link.places", "Places") + link("map.html", "home.path.near.link.map", "Map")) +
      "</div>";
  }

  // On a tall screen the paths sit under the hero button, still above the fold. If they would crowd the button, they stay in the band under the hero.
  function dock(host) {
    const hero = $("main > .hero.hero-background");
    const text = hero && $(".hero-text", hero);
    const stats = $(".dc-stats");
    if (!text || !stats || !window.matchMedia || !matchMedia("(min-width: 1040px)").matches) return;
    text.appendChild(host);
    host.classList.add("is-in-hero");
    const overflow = () => {
      const headH = ($(".top") ? $(".top").getBoundingClientRect().height : 72);
      const box = text.getBoundingClientRect();
      return box.top < headH + 8 || box.bottom > window.innerHeight - 12;
    };
    if (overflow()) {
      stats.before(host);
      host.classList.remove("is-in-hero");
      return;
    }
    const recheck = () => { if (!host.classList.contains("is-in-hero")) return; if (overflow()) { stats.before(host); host.classList.remove("is-in-hero"); } };
    if (document.readyState === "complete") recheck(); else window.addEventListener("load", recheck);
    window.addEventListener("resize", recheck);
  }

  function boot() {
    const host = $(".dc-home");
    if (!host || host.classList.contains("dc-home-done")) return;
    host.classList.add("dc-home-done");
    host.setAttribute("aria-label", t("home.paths.label", "Audience paths"));
    fetch(root() + "dc/summary.json").then((r) => { if (!r.ok) throw new Error("summary " + r.status); return r.json(); }).then((s) => {
      host.innerHTML = paths(s);
      dock(host);
    }).catch((e) => {
      console.error(e);
      if (!host.querySelector(".dc-home-grid")) {
        host.innerHTML = paths(null) + '<p class="dc-small">' + esc(t("home.fig.unavailable", "Catalogue figures could not be loaded right now.")) + "</p>";
      }
      dock(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
