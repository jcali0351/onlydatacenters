/* ===================== ODC MATRIX: THE BRAND (styles: cms/brand.css) =====================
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
      btn.type = "button"; btn.className = "dd-btn"; btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "More in " + a.textContent.trim()); btn.setAttribute("aria-controls", "dd-" + i);
      btn.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const menu = document.createElement("div");
      menu.className = "dd-menu"; menu.id = "dd-" + i;
      menu.innerHTML = items.map(([t, p]) => '<a href="' + p + '.html"' + (p === here ? ' aria-current="page"' : "") + ">" + t + "</a>").join("");
      dd.appendChild(btn); dd.appendChild(menu);
      if (items.some(([, p]) => p === here)) a.setAttribute("aria-current", "page");
      const set = (open) => { dd.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
      btn.addEventListener("click", (e) => { e.stopPropagation(); set(!dd.classList.contains("open")); });
      document.addEventListener("click", (e) => { if (!dd.contains(e.target)) set(false); });
      dd.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
    });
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
  function heroActions() {
    if (page(location.pathname) !== "index") return;
    const actions = document.querySelector("main > .hero .actions");
    if (!actions) return;
    const primary = actions.querySelector("a.btn");
    if (primary) {
      primary.href = "directory.html";
      primary.textContent = "Find a Data Center";
    } else {
      const a = document.createElement("a");
      a.className = "btn";
      a.href = "directory.html";
      a.textContent = "Find a Data Center";
      actions.appendChild(a);
    }
    if (!actions.querySelector(".dc-hero-secondary")) {
      const build = document.createElement("a");
      build.className = "btn dc-hero-secondary";
      build.href = "campus-3d.html";
      build.textContent = "Build a Data Center";
      actions.appendChild(build);
    }
  }
  // 4. The homepage's name in the logo's own letters. The words stay as the picture's text, and come back if it can't load.
  function heroWord() {
    const h1 = page(location.pathname) === "index" && document.querySelector("main > .hero h1");
    if (!h1 || h1.textContent.trim() !== "ODC Matrix") return;
    const pic = new Image(); let done = false;
    pic.alt = "ODC Matrix"; pic.width = 1280; pic.height = 177;
    const show = (ok) => { if (done) return; done = true; if (ok) { const s = document.createElement("span"); s.className = "odcm-word"; s.append(pic); h1.replaceChildren(s); } h1.style.opacity = ""; h1.classList.add("odcm-in"); };
    h1.style.opacity = "0"; setTimeout(() => show(false), 1500);
    pic.onload = () => show(true); pic.onerror = () => show(false);
    pic.src = root() + "brand/word.svg";
  }
  // 5. The footer's design credit links to Tenshi Systems (the CMS's copyright line is plain text).
  function credit() {
    const p = document.querySelector("footer .made"), t = p && !p.querySelector("a") && [...p.childNodes].find((n) => n.nodeType === 3 && n.data.includes("Design by Tenshi Systems"));
    if (!t) return;
    const name = t.splitText(t.data.indexOf("Tenshi Systems")); name.splitText("Tenshi Systems".length);
    const a = document.createElement("a"); a.href = "https://tenshisystems.com/"; name.replaceWith(a); a.append(name);
  }
  function boot() {
    const sb = document.querySelector("main > .hero + .band .dc-stats"); if (sb) sb.closest(".band").classList.add("dc-stats-band");   // the blue stats band, for browsers without :has()
    heroActions();
    heroWord();
    credit();
    globes();
    submenus();
    const img = document.querySelector(".top .brand img");
    if (!img) return;
    img.alt = "ODC Matrix";
    const sharp = new Image();
    sharp.onload = () => { img.removeAttribute("srcset"); img.src = sharp.src; };
    sharp.src = root() + "brand/logo.svg";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
