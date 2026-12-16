/* ===================== ONLY DATA CENTERS: THE BRAND (styles: cms/brand.css) =====================
   1. The CMS writes the header logo as its 320 px copy. Swap in the sharp one from the template (brand/logo.svg: an 800 px
      image inside an SVG, since the template only holds text files), but only once it has loaded, so a miss never leaves a
      broken image.
   2. Submenus. The CMS menu is a flat list of links, so the dropdowns are built here: a menu link whose page is a key of SUB
      gets an arrow button and a submenu (hover or click on wide screens; tap to expand inside the phone menu). */
(function () {
  "use strict";
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const SUB = {
    "ai-hub": [["AI hub overview", "ai-hub"], ["How the cloud works", "learn-cloud"], ["Inside a data center", "inside"], ["Field guide", "field-guide"], ["History", "history"], ["The debate", "debate"], ["AI models", "models"], ["AI chips", "chips"],
      ["Who owns the compute", "compute"], ["Calculators", "calculators"], ["Careers", "careers"], ["Glossary", "glossary"]],
    ai: [["All AI campuses", "ai"], ["From space", "satellite"], ["3D campus builder", "campus-3d"]],
    places: [["All places", "places"], ["What's near me", "near"], ["What runs here?", "what-runs-here"], ["Noise and heat", "neighbors"], ["Remarkable data centers", "remarkable"], ["Companies", "companies"]],
    pipeline: [["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"]],
  };
  const page = (href) => (href || "").split("?")[0].split("#")[0].split("/").pop().replace(/\.html$/, "") || "index";
  function submenus() {
    const here = page(location.pathname);
    document.querySelectorAll("#menu > a").forEach((a, i) => {
      const items = SUB[page(a.getAttribute("href"))];
      if (!items) return;
      const dd = document.createElement("div");
      dd.className = "dd";
      a.parentNode.insertBefore(dd, a);
      dd.appendChild(a);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "dd-btn"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-haspopup", "true");
      btn.setAttribute("aria-label", "More in " + a.textContent.trim()); btn.setAttribute("aria-controls", "dd-" + i);
      btn.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const menu = document.createElement("div");
      menu.className = "dd-menu"; menu.id = "dd-" + i;
      menu.innerHTML = items.map(([t, p]) => '<a href="' + p + '.html"' + (p === here ? ' aria-current="page"' : "") + ">" + t + "</a>").join("");
      dd.appendChild(btn); dd.appendChild(menu);
      if (items.some(([, p]) => p === here)) a.setAttribute("aria-current", "page");
      const set = (open) => { dd.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
      btn.addEventListener("click", (e) => { e.stopPropagation(); set(!dd.classList.contains("open")); });
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown") return;
        e.preventDefault(); set(true);
        const first = menu.querySelector("a"); if (first) first.focus();
      });
      document.addEventListener("click", (e) => { if (!dd.contains(e.target)) set(false); });
      dd.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation(); set(false); btn.focus();
      });
    });
  }
  // the phone menu. site.js already toggles .open and aria-expanded on the Menu button; this only follows that state.
  // Keyboard open moves focus into the list. Escape closes it (a submenu consumes Escape first). A click outside closes it.
  function phoneMenu() {
    const btn = document.querySelector(".menu-btn"), menu = document.getElementById("menu");
    if (!btn || !menu) return;
    const OPEN = "Open menu", CLOSE = "Close menu";
    const label = (open) => btn.setAttribute("aria-label", open ? CLOSE : OPEN);
    const veil = (open) => {
      document.body.classList.toggle("dc-nav-open", open);
      document.querySelectorAll("main, footer, .odc-global-subbar").forEach((el) => { try { el.inert = open; } catch (err) {} });
    };
    label(menu.classList.contains("open"));
    // setTimeout so this runs after site.js has toggled .open, whichever listener was registered first
    btn.addEventListener("click", () => {
      setTimeout(() => {
        const open = menu.classList.contains("open");
        veil(open); label(open);
        if (!open) return;
        const first = menu.querySelector("a, button"); if (first) first.focus();
      }, 0);
    });
    menu.addEventListener("click", (e) => {
      if (!e.target.closest("a")) return;
      menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); veil(false); label(false);
    });
    document.addEventListener("click", (e) => {
      if (!menu.classList.contains("open") || btn.contains(e.target) || menu.contains(e.target)) return;
      menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); veil(false); label(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !menu.classList.contains("open")) return;
      menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); veil(false); label(false); btn.focus();
    });
  }
  // wide tables scroll inside their own box. The directory already uses .dc-tablewrap; anything else gets .dc-hscroll.
  function scrollTables() {
    const HINT = "Scroll sideways for more columns";
    const hostOf = (table) => table.closest(".dc-tablewrap, .dc-hscroll, .dc-cmp-wrap");
    function mark(el) {
      if (!el || !el.isConnected) return;
      const wide = el.scrollWidth > el.clientWidth + 1;
      el.classList.toggle("is-wide", wide);
      const next = el.nextElementSibling;
      if (!wide) {
        if (next && next.classList.contains("dc-hscroll-hint")) next.remove();
        return;
      }
      if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
      if (!el.getAttribute("role")) el.setAttribute("role", "group");
      if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", "Scrollable table");
      if (!el.__odcRO && "ResizeObserver" in window) { el.__odcRO = new ResizeObserver(() => mark(el)); el.__odcRO.observe(el); }
      if (next && next.classList.contains("dc-hscroll-hint")) return;
      const p = document.createElement("p"); p.className = "dc-hscroll-hint"; p.textContent = HINT;
      el.insertAdjacentElement("afterend", p);
    }
    let queued = false;
    function scan() {
      queued = false;
      document.querySelectorAll("main table").forEach((table) => {
        if (hostOf(table)) return;
        const wrap = document.createElement("div"); wrap.className = "dc-hscroll";
        table.parentNode.insertBefore(wrap, table); wrap.appendChild(table);
      });
      document.querySelectorAll(".dc-tablewrap, .dc-hscroll, .dc-cmp-wrap").forEach(mark);
    }
    const kick = () => { if (!queued) { queued = true; requestAnimationFrame(scan); } };
    kick();
    if ("MutationObserver" in window) new MutationObserver((ms) => {
      if (ms.some((m) => !(m.target.closest && m.target.closest(".leaflet-container")))) kick();
    }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", kick);
  }
  // icon-only controls that never got a name: a title, a known map class, or a single symbol.
  function nameIcons() {
    const known = { "leaflet-control-zoom-in": "Zoom in", "leaflet-control-zoom-out": "Zoom out" };
    const pass = (root) => {
      const scope = root && root.querySelectorAll ? root : document;
      const els = [...scope.querySelectorAll("button, a")];
      if (root && root.matches && root.matches("button, a")) els.unshift(root);
      els.forEach((el) => {
        if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")) return;
        const text = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (text.length > 1) return;
        const title = el.getAttribute("title");
        if (title) { el.setAttribute("aria-label", title); return; }
        for (const cls of el.classList) if (known[cls]) { el.setAttribute("aria-label", known[cls]); return; }
        if (text === "×" || text === "✕") el.setAttribute("aria-label", "Close");
        else if (text === "+") el.setAttribute("aria-label", "Zoom in");
        else if (text === "−" || text === "-" || text === "–") el.setAttribute("aria-label", "Zoom out");
      });
    };
    pass(document);
    if ("MutationObserver" in window) new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType !== 1 || (n.closest && n.closest(".leaflet-pane"))) return;
      pass(n);
    }))).observe(document.body, { childList: true, subtree: true });
  }
  // skip-to-content lands under the sticky header unless the scroll is shortened by the header's height, and the target has to take focus.
  function skipLink() {
    const skip = document.querySelector("a.skip"); if (!skip) return;
    skip.addEventListener("click", (e) => {
      const t = document.querySelector(skip.getAttribute("href") || ""); if (!t) return;
      e.preventDefault();
      if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
      const bar = document.querySelector("header.top");
      const y = t.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0) - 8;
      window.scrollTo({ top: Math.max(0, y), behavior: "auto" });
      t.focus({ preventScroll: true });
    });
  }
  function barHeight() {
    const h = document.querySelector("header.top"); if (!h) return;
    document.documentElement.style.setProperty("--odc-bar", h.offsetHeight + "px");
  }
  // 3. The homepage globe: World Pulse in its data centre mode (tenshisystems.com/viz/world-pulse.html?embed&dc), put into
  //    .dc-globe here because the CMS only lets YouTube, Vimeo and map iframes through. It loads when it nears the screen,
  //    Drag, pinch and tap work at once; the wheel scrolls the page until the globe has been touched (World Pulse ?dc).
  const GLOBE = "https://tenshisystems.com/viz/world-pulse.html?embed&dc";
  function globes() {
    document.querySelectorAll(".dc-globe").forEach((box) => {
      const band = box.closest(".band"); if (band) band.classList.add("dc-globe-band");   // for browsers without :has()
      if (box.querySelector("iframe")) return;
      const load = () => {
        if (box.querySelector("iframe")) return;
        const f = document.createElement("iframe");
        f.src = GLOBE; f.title = "Interactive 3D globe of every data center in the catalogue"; f.loading = "lazy";
        f.allow = "fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin";
        box.prepend(f);
      };
      if ("IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "400px" }); io.observe(box); }
      else load();
    });
  }
  function boot() {
    const sb = document.querySelector("main > .hero + .band .dc-stats"); if (sb) sb.closest(".band").classList.add("dc-stats-band");   // the blue stats band, for browsers without :has()
    barHeight(); window.addEventListener("resize", barHeight);
    globes();
    submenus();
    phoneMenu();
    skipLink();
    scrollTables();
    nameIcons();
    const img = document.querySelector(".top .brand img");
    if (!img) return;
    img.alt = "Only Data Centers";
    const sharp = new Image();
    sharp.onload = () => { img.removeAttribute("srcset"); img.src = sharp.src; };
    sharp.src = root() + "brand/logo.svg";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
