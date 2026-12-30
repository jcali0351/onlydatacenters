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
    command: [".dc-cc", "How to read the live data center & AI Command Center", [
      ["Global colocation, cloud & AI baseline", "Unifies 3,634 mapped OpenStreetMap colocation, cloud, carrier-hotel, and enterprise data centers across 119 countries with 101 frontier AI megacampuses audited by Epoch AI."],
      ["Forward GW pipeline & grid carbon", "Tracks dated megawatt step-ups due online over the next 12 months alongside U.S. state (EIA) and national (Ember) low-carbon electricity shares and gCO₂/kWh grid carbon intensity."],
      ["Daily permitting, power & moratorium signals", "Classifies global data center journalism twice daily via GDELT across county rezoning votes, hearings, moratoriums, gigawatt utility power contracts, and cooling-water debates."],
    ], [["Interactive world map", "map.html"], ["GW build pipeline", "pipeline.html"], ["Proposed U.S. projects", "projects.html"], ["Engineering calculators", "calculators.html"], ["Open data downloads", "data.html"]]],
    directory: [".dc-dir", "What is inside the global data center directory", [
      ["Five data center architectures", "Covers carrier-hotel fiber exchanges, multi-tenant colocation buildings, hyperscale cloud availability zones, enterprise server halls, and liquid-cooled frontier AI training megacampuses."],
      ["Facility specs paired with grid & water physics", "Connects OpenStreetMap building footprints (m² / sq ft) and Epoch AI megawatt/H100e ratings to nearby 60–500+ kV substations, 50 km power plants, grid carbon, and WRI Aqueduct water stress."],
      ["Benchmarking, exports & verification", "Compare up to four facilities side by side, download full ODbL / CC BY 4.0 CSV and GeoJSON bundles, or submit updates backed by public permits and utility filings."],
    ], [["Compare data centers", "compare.html"], ["World map", "map.html"], ["Companies & capex", "companies.html"], ["CSV & GeoJSON downloads", "data.html"], ["Methodology", "methodology.html"], ["Submit a correction", "contact.html"]]],
    map: [".dc-map", "Reading the global data center map and grid overlays", [
      ["Power-scaled AI megacampuses vs. metro pins", "Standard colocation, cloud, and enterprise sites render as uniform markers for metro clarity, while Epoch AI frontier megacampuses scale by planned MW/GW electrical capacity."],
      ["High-voltage substations & generation corridors", "Overlay 60–500+ kV transmission substations and utility power plants of 1 MW or larger within 50 km of mapped data centers—highlighting regional power corridors rather than private interconnects."],
      ["Watershed stress & open-data coverage", "WRI Aqueduct 4.0 river-basin scores show baseline water stress from low to extremely high around each facility where evaporative cooling towers face tightening municipal scrutiny."],
    ], [["What's near me", "near.html"], ["AI campuses from space", "satellite.html"], ["What runs here?", "what-runs-here.html"], ["Compare sites", "compare.html"], ["Open data & GeoJSON", "data.html"]]],
    ai: [".dc-ai", "Understanding gigawatt-scale frontier AI data center campuses", [
      ["Why frontier AI training demands gigawatts", "Synchronized LLM pretraining links tens or hundreds of thousands of GPUs over low-latency NVLink and InfiniBand/RoCE fabrics, driving 100 MW–2.8 GW campuses, 345–500 kV substations, and direct-to-chip liquid cooling."],
      ["Epoch AI verification & confidence tiers", "Active and planned megawatts, NVIDIA H100-equivalent compute, owners, and timelines carry confirmed, likely, or speculative ratings verified against satellite imagery and building/air permits."],
      ["Powered-shell construction vs. AI silicon capex", "2026 benchmarks place core powered shell, switchgear, UPS, and liquid-cooling plant construction near $10M–$15M/MW, while high-density AI GPUs and optical networking add $25M–$35M+/MW."],
    ], [["3D Campus Studio", "campus-3d.html"], ["AI campuses from space", "satellite.html"], ["GW build pipeline", "pipeline.html"], ["How AI is trained", "learn-training.html"], ["Cooling & water", "learn-cooling.html"]]],
    places: [".dc-places", "Why data centers and AI clusters concentrate in specific geographies", [
      ["Tier-1 metro interconnection & cloud hubs", "Northern Virginia, Dallas, Silicon Valley, Chicago, Frankfurt, London, Dublin, Singapore/Johor, and Tokyo anchor cloud availability zones, IXPs, and low-latency AI inference near dense user populations."],
      ["Emerging gigawatt AI training power corridors", "Multi-hundred-megawatt to 2+ GW AI training campuses expand into power-rich heartland and Nordic corridors—Texas, Louisiana, Wisconsin, Indiana, Ohio, Oklahoma, and Sweden/Finland—where land and 345–500 kV power align."],
      ["Grid, tariff & demographic context per market", "Every country, U.S. state, and county profile pairs mapped facilities and operator fleets with Ember/EIA low-carbon electricity mixes, industrial ¢/kWh tariffs, and active local siting proposals."],
    ], [["Where data centers go, and why", "learn-siting.html"], ["What's near me", "near.html"], ["Proposed county projects", "projects.html"], ["Noise & heat reuse", "neighbors.html"], ["World map", "map.html"]]],
    pipeline: [".dc-pipeline", "From announced AI megacampus to energized megawatts", [
      ["The four-stage physical critical path", "New capacity clears land assembly and county rezoning, 3–7 year high-voltage utility interconnection and transformer queues, 12–24 month MEP shell erection, and phased CDU liquid-cooling and GPU bring-up."],
      ["Energized phases vs. master-plan ceiling GW", "Operators announce multi-gigawatt decade master plans while energizing initial 100–250 MW data halls first as utility substation bays and generation come online."],
      ["Monitoring schedule slip & regulatory friction", "Cross-check projected completion quarters against county rezoning votes, large-load utility tariff dockets, transformer backlogs, and moratoriums updated daily in News and Projects."],
    ], [["Proposed U.S. projects", "projects.html"], ["Daily data center news", "news.html"], ["Power & the grid", "learn-power.html"], ["AI campuses", "ai.html"], ["Facility calculators", "calculators.html"]]],
    projects: [".dc-projects", "How proposed U.S. data center projects are compiled and verified", [
      ["Early-warning public-record & local news signals", "Daily updates aggregate county reporting on planning-commission dockets, NDA development filings, tax-abatement votes, municipal water agreements, utility resource plans, and moratoriums."],
      ["Headline-reported ceilings vs. built capacity", "Reported investment dollars, megawatts, and acreage reflect figures cited in local filings; speculative land options routinely resize, convert to closed-loop cooling, or build in phases."],
      ["Tools for residents, planners & journalists", "Enter any U.S. ZIP code in What's Near Me to inspect existing facilities and substations nearby, test acoustic falloff and district heat reuse, and review balanced siting policy arguments."],
    ], [["What's near me (ZIP lookup)", "near.html"], ["Noise & heat guide", "neighbors.html"], ["The data center debate", "debate.html"], ["Data center news", "news.html"], ["Where data centers go", "learn-siting.html"]]],
    news: [".dc-news", "How global data center & AI infrastructure news is organized", [
      ["Automated siting & energy topic taxonomy", "Twice daily, headlines indexed through GDELT are classified across zoning approvals, council votes and hearings, opposition, moratoriums, gigawatt utility power deals, cooling water, and new AI builds."],
      ["Filtering by U.S. state & operator fleet", "Narrow reporting to any U.S. state or major cloud, colocation, or AI neocloud operator to track regional permitting rules, large-load utility tariffs, and campus expansion milestones."],
      ["Cross-checking headlines against primary filings", "Every item links straight to its reporting publisher; pair breaking coverage with Epoch AI campus timelines, county planning agendas, PUC dockets, and SEC 10-K/10-Q filings."],
    ], [["Proposed U.S. projects", "projects.html"], ["GW build pipeline", "pipeline.html"], ["Live Command Center", "command.html"], ["Companies & capex", "companies.html"], ["The data center debate", "debate.html"]]],
    compare: [".dc-compare", "How to interpret side-by-side data center & AI campus benchmarks fairly", [
      ["IT server load vs. total facility power (PUE)", "Critical IT power excludes cooling and UPS overhead (Facility MW = IT MW × PUE). Verified MW, H100e chips, and capex appear for Epoch AI frontier campuses; dashes mean undisclosed in open sources, not zero."],
      ["Mapped building roof footprint vs. campus acreage", "OpenStreetMap footprints (m² / sq ft) measure mapped data-hall roofs rather than fenced parcel acreage, substations, or expansion pads—and 120 kW liquid-cooled AI halls pack 10× more power per sq ft."],
      ["State/national grid averages vs. bilateral PPAs", "Low-carbon electricity share, fuel mix, and industrial ¢/kWh rates come from U.S. state (EIA) or country (Ember) grid baselines rather than bilateral operator nuclear, solar, wind, or gas PPAs."],
    ], [["Catalogue methodology", "methodology.html"], ["Power & PUE calculators", "calculators.html"], ["Power & the grid", "learn-power.html"], ["All AI campuses", "ai.html"], ["Open data CSVs", "data.html"]]],
    models: [".ai-models", "How AI model training compute translates into megawatts and data halls", [
      ["From parameters and tokens to GPU-months (6ND)", "Dense transformer pretraining scales roughly as C ≈ 6 × parameters × tokens, converting trillion-parameter runs (~10²⁶+ FLOP) directly into thousands of GPU-months and continuous megawatt-hours."],
      ["Why frontier runs require single-campus superclusters", "Roughly 4.9× annual frontier compute growth forces 30,000–100,000+ GPUs into single liquid-cooled campuses wired with low-latency NVLink, InfiniBand, or RoCEv2 optical fabrics."],
      ["Post-training, reasoning & global inference load", "Reinforcement-learning reasoning post-training and 24/7 token serving across billions of daily prompts and autonomous agents now drive continuous fleet power alongside pretraining runs."],
    ], [["How AI is trained", "learn-training.html"], ["Training vs. inference", "learn-answering.html"], ["Energy of one AI answer", "learn-energy-per-answer.html"], ["AI training calculator", "calculators.html"], ["Frontier AI campuses", "ai.html"]]],
    chips: [".ai-chips", "Four AI accelerator specifications that dictate data center design", [
      ["Low-precision tensor throughput (BF16 / FP8 / FP4)", "Dense matrix compute per watt determines how many NVIDIA H100-equivalents an operator can deploy inside a constrained 100 MW or 500 MW utility substation envelope."],
      ["High-Bandwidth Memory (HBM3e / HBM4) & the memory wall", "LLM inference speed and maximum unsharded model size hinge on 3D-stacked HBM capacity and multi-TB/s bandwidth paired with NVLink or optical pod interconnects."],
      ["Chip TDP, 120 kW racks & direct-to-chip liquid cooling", "Accelerators drawing 700–1,400+ W packed 36–72 per cabinet push racks to 80–135+ kW—past forced-air limits into microchannel cold plates, Coolant Distribution Units (CDUs), and rear-door exchangers."],
    ], [["AI chips, explained", "learn-chips.html"], ["Who owns the AI compute", "compute.html"], ["Inside an AI data center", "inside.html"], ["Field guide to racks", "field-guide.html"], ["3D Campus Studio", "campus-3d.html"]]],
    compute: [".ai-compute", "How global AI accelerator fleets, shipments & host markets are measured", [
      ["Normalizing fleets into H100-equivalents (H100e)", "Mixed fleets of NVIDIA Hopper/Blackwell GPUs, Google TPUs, AWS Trainium, and AMD Instinct chips are normalized to NVIDIA H100 dense tensor throughput for apples-to-apples comparison."],
      ["Foundry, CoWoS, HBM & grid bottlenecks", "Deployed AI capacity is gated upstream by TSMC leading-edge wafers, CoWoS packaging, and HBM stacks—and downstream by energized 345 kV transformers and liquid-cooled white space."],
      ["Legal ownership vs. colocation hosting & export rules", "Hyperscalers and AI labs frequently lease powered shells from colocation REITs and GPU neoclouds across jurisdictions, while export controls and electricity tariffs shape international chip flows."],
    ], [["Frontier AI campuses", "ai.html"], ["Companies & SEC capex", "companies.html"], ["AI chip specs", "chips.html"], ["AI models curve", "models.html"], ["GW build pipeline", "pipeline.html"]]],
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
      '<div class="dc-pg-links">' +
      links.map(([t, u]) => '<a href="' + esc(u) + '">' + esc(t) + " →</a>").join("") +
      "</div>";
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
