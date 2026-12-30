/* ===================== ODC MATRIX: THE BRAND (styles: cms/brand.css) =====================
   1. The CMS provides a PNG fallback. Replace it with the local vector after it loads.
   2. Submenus. The CMS menu is a flat list of links, so the dropdowns are built here: a menu link whose page is a key of SUB
      gets an arrow button and a submenu (hover or click on wide screens; tap to expand inside the phone menu). */
(function () {
  "use strict";
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TOP_LINKS = [   // Home is always first and Contact is always in the main menu (the owner's rule)
    ["Home", "index"],
    ["Map", "map"],
    ["AI Campuses", "ai"],
    ["News", "news"],
    ["Places", "places"],
    ["AI Hub", "ai-hub"],
    ["About", "about"],
    ["Contact", "contact"],
  ];
  const SUB = {
    map: [["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Compare sites", "compare"], ["From space", "satellite"], ["What runs here?", "what-runs-here"]],
    ai: [["All AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["Companies", "companies"]],
    places: [["All places", "places"], ["What's near me", "near"], ["Noise and heat", "neighbors"], ["Remarkable sites", "remarkable"]],
    "ai-hub": [["AI hub overview", "ai-hub"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"],
      ["Calculators", "calculators"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"],
      ["The debate", "debate"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]],
    about: [["About ODC Matrix", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data & embeds", "data"]],
  };
  const FOOTER_COLS = [
    ["Explore", [["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Compare sites", "compare"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]],
    ["AI & Pipeline", [["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]],
    ["Learn", [["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]],
    ["About", [["About", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]],
  ];
  const SITE_PAGES = [
    ["Command Center", "command.html", "Live dashboard", "industry live dashboard map kpis power news"],
    ["3D Campus Builder & Play Engineer", "campus-3d.html", "3D studio", "3d builder rack servers liquid cooling hall game engineer"],
    ["Compare data centers", "compare.html", "Tool", "compare side by side shortlist power grid water capex"],
    ["Data center calculators", "calculators.html", "Tool", "calculator pue wue gpu power cost cooling generators latency training"],
    ["What's near me?", "near.html", "Tool", "near me zip code city radius local briefing"],
    ["The data center pipeline", "pipeline.html", "Data", "pipeline timeline construction gw megawatts coming online"],
    ["Proposed U.S. projects", "projects.html", "Daily tracker", "proposed projects county zoning moratoriums approvals opposition"],
    ["AI models", "models.html", "Data", "ai models training compute flops parameters epoch"],
    ["AI chips", "chips.html", "Data", "ai chips gpu tpu h100 b200 gb200 hbm power price"],
    ["Who owns the AI compute", "compute.html", "Data", "compute ownership nvidia shipments imports h100 equivalents"],
    ["AI campuses from space", "satellite.html", "Visual", "satellite sentinel space timelapse construction"],
    ["What runs here?", "what-runs-here.html", "Explorer", "what runs here cables subsea cloud streaming gaming trading"],
    ["Inside a data center", "inside.html", "Interactive", "inside anatomy substation ups chillers redundancy tier"],
    ["Field guide to data centers", "field-guide.html", "Explainer", "field guide cooling towers plumes generators fiber racks"],
    ["The data center debate", "debate.html", "Analysis", "debate pros cons jobs tax grid water community"],
    ["Noise and heat reuse", "neighbors.html", "For neighbors", "noise decibels generators district heating neighbors"],
    ["What is a data center?", "learn-data-centers.html", "Explainer", "what is a data center basics colocation hyperscale enterprise"],
    ["How AI is trained", "learn-training.html", "Explainer", "how ai is trained clusters pretraining checkpoints"],
    ["Training vs. answering (inference)", "learn-answering.html", "Explainer", "training vs answering inference latency tokens"],
    ["AI chips, explained", "learn-chips.html", "Explainer", "ai chips explained tensor cores hbm memory nvlink"],
    ["Power and the grid", "learn-power.html", "Explainer", "power grid interconnection substations nuclear gas renewables"],
    ["Cooling and water", "learn-cooling.html", "Explainer", "cooling water evaporative dry coolers direct to chip immersion wue"],
    ["The energy of one AI answer", "learn-energy-per-answer.html", "Explainer", "energy per answer prompt watt hours query electricity"],
    ["Where data centers go, and why", "learn-siting.html", "Explainer", "siting where data centers go land fiber taxes climate"],
    ["How the cloud physically works", "learn-cloud.html", "Explainer", "cloud works fiber internet exchange latency packets"],
    ["History of data centers & AI", "history.html", "Timeline", "history eniac mainframe arpanet cloud gpu"],
    ["Careers in data centers", "careers.html", "Careers", "careers jobs technicians electricians hvac fiber noc"],
    ["Glossary", "glossary.html", "Reference", "glossary terms definitions pue wue mw flops"],
    ["Open data & map embeds", "data.html", "Downloads", "open data csv geojson download iframe embed"],
    ["Methodology", "methodology.html", "About", "methodology sources confidence osm epoch verification"],
  ];
  const page = (href) => (href || "").split("?")[0].split("#")[0].split("/").pop().replace(/\.html$/, "") || "index";

  function closeMobileMenu() {
    const m = document.getElementById("menu");
    const mb = document.querySelector(".menu-btn");
    if (m && m.classList.contains("open")) {
      m.classList.remove("open");
      if (mb) mb.setAttribute("aria-expanded", "false");
    }
  }
  function closeDropdowns(except) {
    document.querySelectorAll(".top .dd.open").forEach((dd) => {
      if (dd === except) return;
      dd.classList.remove("open");
      const b = dd.querySelector(".dd-btn");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  function normalizeHeader() {
    const menu = document.getElementById("menu");
    if (!menu) return;
    const here = page(location.pathname);
    menu.innerHTML =
      TOP_LINKS.map(([label, p]) => '<a href="' + p + '.html"' + (p === here ? ' aria-current="page"' : "") + ">" + esc(label) + "</a>").join("") +
      '<a class="btn tc-cta' + (here === "directory" ? " is-active" : "") + '" href="directory.html"' + (here === "directory" ? ' aria-current="page"' : "") + ">Find a Data Center</a>";
  }

  function normalizeFooter() {
    const footer = document.querySelector("footer");
    if (!footer) return;
    // Only rebuild when stale (missing command/compare/campus-3d/remarkable or outdated column count)
    const links = [...footer.querySelectorAll("a[href]")].map((a) => page(a.getAttribute("href")));
    const hasAll = links.includes("command") && links.includes("compare") && links.includes("campus-3d") && links.includes("remarkable") && links.includes("learn-cloud") && links.includes("calculators");
    const headings = [...footer.querySelectorAll("h2, h3, h4")].filter((h) => /^(Explore|AI & Pipeline|The AI hub|Learn|About)$/i.test(h.textContent.trim()));
    if (!headings.length) return;
    if (hasAll && headings.length === 4) return;
    const firstCol = headings[0].parentElement;
    const grid = firstCol && firstCol.parentElement;
    if (!grid) return;
    const colTag = firstCol.tagName.toLowerCase();
    const colCls = firstCol.className;
    const hTag = headings[0].tagName.toLowerCase();
    const hCls = headings[0].className;
    const usesUl = Boolean(firstCol.querySelector("ul"));
    const listEl = usesUl ? firstCol.querySelector("ul") : null;
    const ulCls = listEl ? listEl.className : "";
    // Remove old link columns (keep non-link columns such as brand/about blurb)
    [...grid.children].forEach((ch) => {
      if (ch.querySelector("h2, h3, h4") && /^(Explore|AI & Pipeline|The AI hub|Learn|About)$/i.test(ch.querySelector("h2, h3, h4").textContent.trim())) {
        ch.remove();
      }
    });
    FOOTER_COLS.forEach(([heading, items]) => {
      const col = document.createElement(colTag);
      if (colCls) col.className = colCls;
      const h = document.createElement(hTag);
      if (hCls) h.className = hCls;
      h.textContent = heading;
      col.appendChild(h);
      const htmlItems = items.map(([t, p]) => '<a href="' + p + '.html">' + esc(t) + "</a>");
      if (usesUl) {
        const ul = document.createElement("ul");
        if (ulCls) ul.className = ulCls;
        ul.innerHTML = htmlItems.map((a) => "<li>" + a + "</li>").join("");
        col.appendChild(ul);
      } else {
        col.insertAdjacentHTML("beforeend", htmlItems.join(""));
      }
      grid.appendChild(col);
    });
  }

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
      menu.innerHTML = items.map(([t, p]) => '<a href="' + p + '.html"' + (p === here ? ' aria-current="page"' : "") + ">" + esc(t) + "</a>").join("");
      dd.appendChild(btn); dd.appendChild(menu);
      if (items.some(([, p]) => p === here)) a.setAttribute("aria-current", "page");
      const set = (open) => {
        if (open) closeDropdowns(dd);
        dd.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", String(open));
      };
      btn.addEventListener("click", (e) => { e.stopPropagation(); set(!dd.classList.contains("open")); });
      document.addEventListener("click", (e) => { if (!dd.contains(e.target)) set(false); });
      dd.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
    });
  }

  function quickSearch() {
    const host = document.querySelector("header .top-in");
    if (!host || host.querySelector(".dc-qsearch")) return;
    const box = document.createElement("div");
    box.className = "dc-qsearch";
    box.innerHTML =
      '<button type="button" class="dc-qsearch-btn" aria-label="Search sites (press /)" aria-expanded="false" aria-controls="dc-qsearch-pop">' +
      '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<span class="dc-qsearch-kbd">/</span></button>' +
      '<div class="dc-qsearch-pop" id="dc-qsearch-pop" hidden>' +
      '<input type="search" class="dc-qsearch-in" placeholder="Search 3,600+ sites, operators, states, AI campuses…" autocomplete="off" aria-label="Quick search">' +
      '<div class="dc-qsearch-res" role="listbox"><p class="dc-qsearch-hint">Type a site, operator, city, or state…</p></div>' +
      "</div>";
    const langEl = host.querySelector(".dc-lang");
    if (langEl) host.insertBefore(box, langEl);
    else {
      const mBtn = host.querySelector(".menu-btn");
      if (mBtn) host.insertBefore(box, mBtn);
      else host.appendChild(box);
    }
    const btn = box.querySelector(".dc-qsearch-btn");
    const pop = box.querySelector(".dc-qsearch-pop");
    const inp = box.querySelector(".dc-qsearch-in");
    const res = box.querySelector(".dc-qsearch-res");
    let idx = null, loading = null;
    const loadIdx = () => idx ? Promise.resolve(idx) : loading || (loading = Promise.all([
      fetch(root() + "dc/points.json").then((r) => r.json()),
      fetch(root() + "dc/pages.json").then((r) => r.ok ? r.json() : null).catch(() => null),
    ]).then(([pts, pg]) => {
      const c = {}; pts.cols.forEach((k, i) => (c[k] = i));
      const rows = pts.rows.map((r) => ({
        id: r[c.id], name: r[c.name] || "", op: r[c.operator] || "", cc: r[c.cc] || "",
        st: r[c.state] || "", county: r[c.county] || "", town: c.town != null ? r[c.town] || "" : "",
        ai: (r[c.flags] || "").includes("a"), mw: r[c.power_mw] || 0,
        q: ((r[c.name] || "") + " " + (r[c.operator] || "") + " " + (c.town != null ? r[c.town] || "" : "") + " " + (r[c.county] || "") + " " + (r[c.state] || "") + " " + (r[c.cc] || "")).toLowerCase(),
      }));
      idx = { rows, pg };
      return idx;
    }));
    const siteHref = (pg, id) => (pg && pg.site && pg.site[id]) || "site.html?id=" + encodeURIComponent(id);
    const setOpen = (v) => {
      if (v) {
        closeMobileMenu();
        closeDropdowns();
        document.dispatchEvent(new CustomEvent("dc:popover", { detail: "search" }));
      }
      pop.hidden = !v;
      btn.setAttribute("aria-expanded", String(v));
      if (v) { setTimeout(() => inp.focus(), 10); loadIdx().then(() => { if (inp.value.trim()) draw(); }).catch(() => {}); }
    };
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      if (!q) { res.innerHTML = '<p class="dc-qsearch-hint">Type a site, operator, city, state, or guide…</p>'; return; }
      const words = q.split(/\s+/);
      const pageHits = SITE_PAGES.filter(([title, , cat, kw]) => {
        const hay = (title + " " + cat + " " + kw).toLowerCase();
        return words.every((w) => hay.includes(w));
      }).slice(0, 3);
      const pageHtml = pageHits.length
        ? '<div class="dc-qsearch-sec">Guides &amp; tools</div>' +
          pageHits.map(([title, href, cat]) =>
            '<a class="dc-qsearch-item dc-qsearch-page" href="' + esc(href) + '"><b>' + esc(title) + '</b><small>' + esc(cat) + '</small></a>'
          ).join("")
        : "";
      if (!idx) {
        res.innerHTML = pageHtml + '<p class="dc-qsearch-hint">Loading catalogue…</p>';
        return;
      }
      const hits = idx.rows.filter((r) => words.every((w) => r.q.includes(w)))
        .sort((a, b) => (b.ai - a.ai) || (b.mw - a.mw) || a.name.localeCompare(b.name));
      if (!hits.length && !pageHits.length) {
        res.innerHTML = '<p class="dc-qsearch-hint">No matches for "' + esc(inp.value.trim()) + '".</p>' +
          '<a class="dc-qsearch-all" href="directory.html?q=' + encodeURIComponent(inp.value.trim()) + '">Open Directory →</a>';
        return;
      }
      const facHtml = hits.length
        ? '<div class="dc-qsearch-sec">Facilities</div>' +
          hits.slice(0, 8).map((r) => {
            const loc = [r.town, r.county, r.st, r.cc].filter(Boolean).slice(0, 3).join(", ");
            const sub = [r.op, loc, r.mw ? (r.mw >= 1000 ? (r.mw / 1000).toFixed(2) + " GW" : Math.round(r.mw) + " MW") : ""].filter(Boolean).join(" · ");
            return '<a class="dc-qsearch-item" href="' + esc(siteHref(idx.pg, r.id)) + '">' +
              '<b>' + (r.ai ? '<i class="dc-tag ai">AI</i> ' : "") + esc(r.name) + '</b>' +
              (sub ? '<small>' + esc(sub) + '</small>' : "") + '</a>';
          }).join("")
        : "";
      res.innerHTML = pageHtml + facHtml +
        '<a class="dc-qsearch-all" href="directory.html?q=' + encodeURIComponent(inp.value.trim()) + '">' +
        (hits.length ? "Search all " + hits.length.toLocaleString("en-US") + " in Directory →" : "Open Directory →") + "</a>";
    };
    btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(pop.hidden); });
    inp.addEventListener("input", draw);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { setOpen(false); btn.focus(); }
      else if (e.key === "Enter" && inp.value.trim()) { location.href = "directory.html?q=" + encodeURIComponent(inp.value.trim()); }
    });
    document.addEventListener("click", (e) => { if (!box.contains(e.target)) setOpen(false); });
    document.addEventListener("dc:popover", (e) => { if (e.detail !== "search") setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || "";
        if (!/^(INPUT|TEXTAREA|SELECT)$/.test(tag) && !(document.activeElement && document.activeElement.isContentEditable)) {
          e.preventDefault(); setOpen(true);
        }
      }
    });
  }

  function wirePopoverSync() {
    document.addEventListener("dc:popover", (e) => {
      if (e.detail !== "menu") closeMobileMenu();
      closeDropdowns();
    });
    const mBtn = document.querySelector(".menu-btn");
    if (mBtn) {
      mBtn.addEventListener("click", () => {
        setTimeout(() => {
          const m = document.getElementById("menu");
          if (m && m.classList.contains("open")) {
            document.dispatchEvent(new CustomEvent("dc:popover", { detail: "menu" }));
          }
        }, 0);
      });
    }
  }

  function contactEnhancements() {
    if (page(location.pathname) !== "contact") return;
    const form = document.querySelector("main form");
    if (!form) return;
    const subj = form.querySelector('input[name="subject"], input[id*="subject" i], input[placeholder*="subject" i]');
    const msg = form.querySelector("textarea");
    const sp = new URLSearchParams(location.search).get("subject");
    if (sp && subj && !subj.value) subj.value = sp;
    if (!form.previousElementSibling || !form.previousElementSibling.classList.contains("dc-contact-topics")) {
      const topics = [
        ["Suggest a site correction", "Correction: ", "Site name & city/state:\nWhat should be updated:\nPublic source link:\n"],
        ["Add a missing data center", "Missing data center: ", "Site name & city/state:\nOperator / owner:\nPublic source link:\n"],
        ["Methodology / data question", "Data question: ", ""],
        ["General message", "General inquiry", ""],
      ];
      const bar = document.createElement("div");
      bar.className = "dc-contact-topics";
      bar.setAttribute("aria-label", "Quick message topics");
      bar.innerHTML = topics.map(([label], i) => '<button type="button" data-i="' + i + '">' + esc(label) + "</button>").join("");
      bar.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-i]");
        if (!b) return;
        const [, sVal, tpl] = topics[+b.dataset.i];
        bar.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
        if (subj) subj.value = sVal;
        if (msg && (!msg.value.trim() || msg.dataset.tpl === "1")) {
          msg.value = tpl;
          msg.dataset.tpl = tpl ? "1" : "";
        }
        (subj && !subj.value ? subj : msg || subj)?.focus();
      });
      if (msg) msg.addEventListener("input", () => { if (msg.dataset.tpl === "1") msg.dataset.tpl = ""; });
      form.parentNode.insertBefore(bar, form);
    }
  }

  // 3. The homepage globe: World Pulse in its data centre mode (tenshisystems.com/viz/world-pulse.html?embed&dc)
  const GLOBE = "https://tenshisystems.com/viz/world-pulse.html?embed&dc";
  function globes() {
    document.querySelectorAll(".dc-globe").forEach((box) => {
      const band = box.closest(".band"); if (band) band.classList.add("dc-globe-band");
      if (box.querySelector("iframe")) return;
      const load = () => {
        if (box.querySelector("iframe")) return;
        const f = document.createElement("iframe");
        f.src = GLOBE; f.title = "Interactive 3D globe of every data center in the catalogue"; f.loading = "lazy";
        f.allow = "fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin";
        box.prepend(f);
        // the globe's info panel starts at the logo's left edge: tell the globe where the header's column begins
        const align = () => {
          const col = document.querySelector(".top .top-in");
          if (col && f.contentWindow) f.contentWindow.postMessage({ type: "odc-align", left: col.getBoundingClientRect().left - f.getBoundingClientRect().left }, new URL(GLOBE).origin);
        };
        f.addEventListener("load", align); window.addEventListener("resize", align);
      };
      if ("IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "400px" }); io.observe(box); }
      else load();
    });
  }
  const HERO_WHAT_DEFAULT =
    "An open intelligence platform and 3D engineering studio mapping where the internet, cloud, and AI physically run: 3,634 data centers across 119 countries and 101 frontier AI megacampuses (21 GW operating, 53.9 GW planned), each linked to nearby substations, power plants, grid rates, water stress, satellite imagery, SEC capex filings, and daily county zoning news. Track the global buildout in the live Command Center and GW pipeline, run power and cooling calculators, or step inside our 3D Campus Studio to generate a megawatt facility, rack liquid-cooled AI servers and power rails in the hall, and work live shifts in Play Engineer.";
  const HERO_WHO_SEGMENTS = [
    ["Engineers, developers & utilities", "sizing power, cooling, and grid capacity"],
    ["Investors, analysts & journalists", "verifying AI compute, capex, and build timelines"],
    ["Policymakers & neighbors", "checking what operates or is proposed nearby"],
    ["Students & builders", "learning how data centers work from substation to rack"],
  ];
  function heroCopy() {
    if (page(location.pathname) !== "index") return;
    const lead = document.querySelector("main > .hero .lead");
    if (!lead || lead.querySelector(".dc-hero-what") || lead.isContentEditable) return;
    const raw = (lead.textContent || "").trim();
    const isLegacy = raw.startsWith("Where the internet and artificial intelligence physically live:");
    const isNew = raw.startsWith("An open intelligence platform and 3D engineering studio");
    if (!isLegacy && !isNew) return;
    const whatText = isNew ? raw.split(/\n\s*\n|Built for:/)[0].trim() : HERO_WHAT_DEFAULT;
    lead.innerHTML =
      '<span class="dc-hero-what">' + esc(whatText) + "</span>" +
      '<span class="dc-hero-who"><b class="dc-who-k">Built for</b> ' +
      HERO_WHO_SEGMENTS.map(([who, desc]) => '<span class="dc-who-seg"><b>' + esc(who) + "</b> <span>" + esc(desc) + "</span></span>").join('<i class="dc-who-dot" aria-hidden="true">·</i>') +
      ' <em class="dc-who-free">Free, open, and cited to public sources.</em></span>';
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
    pic.alt = "ODC Matrix"; pic.width = 652; pic.height = 87;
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
  const PAGE_GUIDES = {
    command: [".dc-cc", "How to read the Command Center", [
      ["What is counted", "The map shows every data center site we can find, mapped by OpenStreetMap volunteers. The largest AI campuses come from Epoch AI, which follows them one by one through satellite images, permits and announcements."],
      ["What comes next", "“Due in the next 12 months” adds up the power Epoch AI expects AI campuses to bring online in the coming year. The country table shows how clean each national grid is, from Ember’s yearly figures."],
      ["Where the news comes from", "Headlines are found through the GDELT Project and sorted by topic: approvals, votes, opposition, pauses, power and water. Each one links to its publisher."],
    ], [["World map", "map.html"], ["Build pipeline", "pipeline.html"], ["Proposed projects", "projects.html"], ["Calculators", "calculators.html"], ["Open data", "data.html"]]],
    directory: [".dc-dir", "What is in the directory", [
      ["What counts as a site", "Anything OpenStreetMap volunteers have tagged as a data center, from a small telecom building to a cloud campus, plus the AI campuses Epoch AI tracks. Buildings on one campus count as one site."],
      ["What each record shows", "Who runs it, its status and its mapped size. Each page also gives the nearest substation and power plants, the local electricity mix and the water stress. We have power figures only for the AI campuses."],
      ["Use it or fix it", "Compare up to four sites side by side, or download the whole list as CSV or GeoJSON. If a record is wrong, send us a link that shows it."],
    ], [["Compare sites", "compare.html"], ["World map", "map.html"], ["Open data", "data.html"], ["Methodology", "methodology.html"], ["Submit a correction", "contact.html"]]],
    map: [".dc-map", "How to read the map", [
      ["Small dots, big dots", "Ordinary sites are small dots, all the same size. AI campuses grow with their power, so the largest ones stand out."],
      ["Substations and power plants", "Switch on these layers to see the high-voltage substations near mapped sites, and the power plants of 1 MW or more within 50 km. They cover the area around data centers, not the whole world."],
      ["Water stress", "Color the sites by WRI’s Aqueduct 4.0 scores to see how much of the local water supply is already spoken for, from low stress to extremely high. Very dry places that use little water get their own label."],
    ], [["What's near me", "near.html"], ["AI campuses from space", "satellite.html"], ["What runs here?", "what-runs-here.html"], ["Open data", "data.html"]]],
    ai: [".dc-ai", "Understanding the AI campuses", [
      ["Why they get so big", "Training a large model ties tens of thousands of chips together, and they work best side by side. That puts a city’s worth of power demand on one site, often with its own substation and liquid cooling."],
      ["How sure are the figures?", "Owners and users are marked confirmed, likely or speculative. Power, chips and costs are Epoch AI’s estimates from satellite images, permits and announcements."],
      ["Where the money goes", "Cushman & Wakefield’s 2026 guide puts construction at $8.9 million to $23.3 million per megawatt in the U.S. and Canada, chips excluded. Add the AI chips and the total can more than double."],
    ], [["3D Campus Builder", "campus-3d.html"], ["AI campuses from space", "satellite.html"], ["Build pipeline", "pipeline.html"], ["How AI is trained", "learn-training.html"], ["Cooling and water", "learn-cooling.html"]]],
    places: [".dc-places", "Why data centers cluster where they do", [
      ["Close to people and networks", "Cloud regions and internet exchanges grow where many networks already meet. Northern Virginia, Dallas, Frankfurt, London, Singapore and Tokyo are well-known examples."],
      ["Close to power", "Training AI does not have to happen near its users, so new campuses go where there is land and a utility can supply hundreds of megawatts. Texas, Wisconsin, Ohio, Indiana and Louisiana have the most planned AI power in our U.S. data."],
      ["What each place page shows", "Pick a country, state or county to see its mapped sites and the companies that run the most of them, with local electricity figures where we have them."],
    ], [["Where data centers go", "learn-siting.html"], ["What's near me", "near.html"], ["Proposed projects", "projects.html"], ["Noise and heat", "neighbors.html"]]],
    pipeline: [".dc-pipeline", "How a campus gets built", [
      ["The wait for power", "A campus needs land, zoning approval and a grid connection before it can run. The connection can take years, because the lines, substations and transformers often have to be built first."],
      ["Planned is not built", "The planned figure is what a campus would draw with every phase finished. The first halls often switch on years before that, and some phases may never be built."],
      ["How sure are the dates?", "They are Epoch AI’s estimates. Check them against the votes, permits and pauses in the news and on the projects page."],
    ], [["Proposed projects", "projects.html"], ["Data center news", "news.html"], ["Power and the grid", "learn-power.html"], ["Calculators", "calculators.html"]]],
    projects: [".dc-projects", "How this list is put together", [
      ["It comes from headlines", "We gather news about data center proposals every day and group it by county. The list shows what reporters have covered, so a project nobody has written about will be missing."],
      ["Reported, not confirmed", "The investment, megawatts and acres are the ones the headlines give. Projects are often resized, split into phases or paused before any work begins."],
      ["Is one planned near you?", "Search your ZIP code to see what already operates nearby, find out how far the noise carries, or read the arguments for and against."],
    ], [["What's near me", "near.html"], ["Noise and heat", "neighbors.html"], ["The debate", "debate.html"], ["Data center news", "news.html"]]],
    news: [".dc-news", "How the news is sorted", [
      ["Every headline gets a topic", "Headlines are found through the GDELT Project and tagged automatically from the words in them. Now and then one ends up under the wrong topic."],
      ["Pick a state or a company", "Use the filters to follow local decisions as they are reported, or to see what one company is building and where."],
      ["Check before you quote", "Each headline links to its publisher. Before you use a figure, read the story and look for the permit, filing or vote behind it."],
    ], [["Proposed projects", "projects.html"], ["Build pipeline", "pipeline.html"], ["Command Center", "command.html"], ["The debate", "debate.html"]]],
    compare: [".dc-compare", "How to compare sites fairly", [
      ["A dash is not a zero", "Only the AI campuses have power figures, estimated by Epoch AI. A dash means we have no public figure for that site."],
      ["Footprint is not land", "Footprint is the area outlined in OpenStreetMap, usually the buildings themselves. It is not the size of the whole property."],
      ["Grid figures are regional", "The electricity mix and the industrial power price are averages for the state or country. A data center may have its own contract at a different price."],
    ], [["Methodology", "methodology.html"], ["Calculators", "calculators.html"], ["Power and the grid", "learn-power.html"], ["Open data", "data.html"]]],
    models: [".ai-models", "What training compute means", [
      ["Why the curve climbs", "A FLOP is one calculation. As a rule of thumb, training takes about six of them for every parameter and every token of text, so larger models trained on more text need far more computing."],
      ["What it means for buildings", "In Epoch AI’s data, the computing behind the largest models has grown nearly fivefold a year since 2018. That is why whole campuses are now built for AI."],
      ["Training is only the start", "A model is trained once. Answering questions goes on every day, and it takes a growing share of the world’s AI chips."],
    ], [["How AI is trained", "learn-training.html"], ["Training vs. answering", "learn-answering.html"], ["Energy per answer", "learn-energy-per-answer.html"], ["Calculators", "calculators.html"]]],
    chips: [".ai-chips", "Three numbers to look for", [
      ["Speed", "How many calculations a chip does each second. Chips run faster on shorter numbers (FP8) than on longer ones (BF16), so compare them at the same precision."],
      ["Memory", "A model has to fit in the fast memory beside the chips. How much there is, and how quickly it can be read, often matters more than raw speed."],
      ["Heat", "Nearly every watt a chip draws turns into heat. NVIDIA’s and AMD’s top chips draw 1,000 watts or more, too much for air alone in a full rack, so many are cooled with liquid."],
    ], [["AI chips, explained", "learn-chips.html"], ["Inside a data center", "inside.html"], ["Field guide", "field-guide.html"], ["3D Campus Builder", "campus-3d.html"]]],
    compute: [".ai-compute", "How AI computing is counted", [
      ["One yardstick", "Companies own many kinds of chips. Epoch AI converts them all into H100-equivalents, so one company’s total can be compared with another’s."],
      ["What holds back supply", "Making the chip is only one step. Fast memory, chip packaging, transformers and grid connections can all limit how much computing comes online."],
      ["Owning is not hosting", "Many owners rent space in someone else’s data center. The company that owns the chips may not own the building, or be in the same country."],
    ], [["AI campuses", "ai.html"], ["Companies", "companies.html"], ["AI chips", "chips.html"], ["AI models", "models.html"]]],
  };
  function editorialGuides() {
    if (document.querySelector(".dc-page-guide")) return;
    const g = PAGE_GUIDES[page(location.pathname)];
    if (!g) return;
    const [sel, heading, cards, links] = g;
    const mount = document.querySelector(sel);
    if (!mount) return;
    const wrap = mount.closest(".wrap") || mount.parentElement;
    if (!wrap) return;
    const sec = document.createElement("section");
    sec.className = "dc-page-guide";
    sec.setAttribute("aria-label", heading);
    sec.innerHTML =
      "<h2>" + esc(heading) + "</h2>" +
      '<div class="dc-pg-grid">' +
      cards.map(([t, p]) => '<article class="dc-pg-card"><h3>' + esc(t) + "</h3><p>" + esc(p) + "</p></article>").join("") +
      "</div>" +
      '<nav class="dc-pg-links" aria-label="Related guides and data">' +
      links.map(([t, u]) => '<a href="' + esc(u) + '">' + esc(t) + " →</a>").join("") +
      "</nav>";
    wrap.appendChild(sec);
    if (window.dcT) document.dispatchEvent(new CustomEvent("dc:translate"));
  }
  function boot() {
    const sb = document.querySelector("main > .hero + .band .dc-stats"); if (sb) sb.closest(".band").classList.add("dc-stats-band");
    normalizeHeader();
    normalizeFooter();
    heroCopy();
    heroActions();
    heroWord();
    credit();
    globes();
    submenus();
    quickSearch();
    wirePopoverSync();
    contactEnhancements();
    editorialGuides();
    const img = document.querySelector(".top .brand img");
    if (!img) return;
    img.alt = "ODC Matrix";
    const sharp = new Image();
    sharp.onload = () => { img.removeAttribute("srcset"); img.width = 806; img.height = 94; img.src = sharp.src; };
    sharp.src = root() + "brand/logo.svg?v=matrix-fold-2";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
