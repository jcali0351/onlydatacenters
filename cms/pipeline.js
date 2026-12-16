/* ===================== ONLY DATA CENTERS: THE PIPELINE AND THE NEWS (styles: cms/pipeline.css) =====================
   Blocks, found by class:
     .dc-pipeline   what is being built: totals, a timeline of every AI campus still growing (Epoch AI's construction
                    histories and projections), and the power coming online quarter by quarter
     .dc-news       the news feed: headlines tagged by kind, state and company, filterable
     .dc-newsbox    a short "latest news" list (homepage)
     .dc-ticker     a moving strip of the latest headlines (homepage and the Command Center); still for reduced motion
     .dc-projects   data center activity by U.S. county, grouped from the news (data/news/projects.json)
   Records and place pages get an "In the news" list: dc.js fires dc:record and dc:place when it has drawn them.
   News: data/news/news.json, refreshed daily by .github/workflows/news.yml (tools/news.py, GDELT), read from GitHub. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function slHtml(id, name, cc) {
    if (!window.ODCShortlist || !id) return "";
    const on = !!window.ODCShortlist.has(id);
    const key = on ? "shortlist.in" : "shortlist.add", en = on ? "In your shortlist" : "Add to shortlist";
    let label = en;
    try {
      if (typeof window.dcT === "function") {
        const byKey = window.dcT(key);
        if (byKey && byKey !== key) label = byKey;
        else { const byEn = window.dcT(en); if (byEn && byEn !== en) label = byEn; }
      }
    } catch (e) {}
    let attrs = ' type="button" class="dc-slbtn' + (on ? " on" : "") + '" data-sl="' + esc(id) + '" data-sl-name="' + esc(name || "") + '"';
    if (cc != null) attrs += ' data-sl-cc="' + esc(cc) + '"';
    return "<button" + attrs + ' aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>";
  }
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "—" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";
  const NEWS = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/news.json";
  let newsP = null;
  const news = () => newsP || (newsP = fetch(NEWS, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("news " + r.status); return r.json(); }));
  const aiP = () => fetch(root() + "dc/ai.json").then((r) => r.json());
  const ptsP = () => fetch(root() + "dc/points.json").then((r) => r.json());
  const TODAY = new Date().toISOString().slice(0, 10);
  const yr = (d) => +d.slice(0, 4) + ((+d.slice(5, 7) || 1) - 1) / 12 + ((+d.slice(8, 10) || 1) - 1) / 365;
  const KC = { "Paused or cancelled": "#DC2626", "Rules and moratoriums": "#0F766E", Approved: "#16A34A", "Votes and hearings": "#0EA5E9", Opposition: "#F97316",
    Environment: "#65A30D", "Power and energy": "#F59E0B", Water: "#3B82F6", "Investment and plans": "#0068E8", "Openings and jobs": "#10B981", "Other news": "#94A3B8" };
  const ago = (d) => { const n = Math.round((Date.parse(TODAY) - Date.parse(d)) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 14 ? n + " days ago" : d; };
  function item(i) {
    return '<li class="dc-ni"><span class="k" style="--k:' + (KC[i.kind] || "#94A3B8") + '">' + esc(i.kind) + '</span><a href="' + esc(i.url) + '" target="_blank" rel="nofollow noopener">' + esc(i.title) + "</a>" +
      "<small>" + metaLine(i, PAGES) + "</small></li>";
  }
  const credit = (j) => '<p class="dc-small">Headlines found through <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener">GDELT</a>, updated daily' + (j && j.updated ? " (last " + esc(j.updated) + ")" : "") +
    ". Topics are tagged automatically from each headline and can be wrong. Links go to the publishers.</p>";
  const noNews = '<p class="dc-small">The news feed is being gathered and will appear here soon.</p>';

  /* === sprint-5: internal links ===
     Cross-links use dc/pages.json, which lists only pages tools/build_pages.py writes.
     ALIAS_TO matches ALIAS in tools/build_pages.py and tools/news.py. A headline's own wording stays the link text. */
  const USN = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware",
    DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas",
    KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
    MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
    ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
    TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico" };
  const ALIAS_TO = { Amazon: "Amazon Web Services", AWS: "Amazon Web Services", Alphabet: "Google", Facebook: "Meta" };
  let pagesP = null, sumP = null, PAGES = {};
  const pagesOf = () => pagesP || (pagesP = fetch(root() + "dc/pages.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})));
  const sumOf = () => sumP || (sumP = fetch(root() + "dc/summary.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})));
  function companyHref(pages, name) {
    if (!name || !pages || !pages.company) return "";
    if (pages.company[name]) return pages.company[name];
    const canon = ALIAS_TO[name];
    return (canon && pages.company[canon]) || "";
  }
  function companyNames(co) {
    const s = new Set([co]);
    Object.keys(ALIAS_TO).forEach((a) => { if (a === co || ALIAS_TO[a] === co) { s.add(a); s.add(ALIAS_TO[a]); } });
    return s;
  }
  function companyHit(i, co) {
    if (!co) return true;
    const want = companyNames(co);
    return (i.companies || []).some((c) => want.has(c));
  }
  function ent(href, label) {
    return href ? '<a class="dc-ent" href="' + esc(href) + '">' + esc(label) + "</a>" : esc(label);
  }
  function metaLine(i, pages) {
    const pg = pages || {};
    const bits = [esc(i.source), esc(ago(i.date))];
    const covered = {};
    (i.counties || []).forEach((lab) => {
      const p = String(lab).split(", ");
      if (p.length < 2) return;
      const st = p.pop(), cn = p.join(", ");
      const href = pg.county && pg.county[st + "|" + cn];
      const label = cn + ", " + (USN[st] || st);
      if (href) { covered[st] = 1; bits.push(ent(href, label)); }
      else bits.push(esc(label));
    });
    (i.states || []).forEach((st) => {
      if (covered[st]) return;
      const href = pg.state && pg.state[st];
      const label = USN[st] || st;
      if (href) bits.push(ent(href, label));
      else bits.push(esc(label));
    });
    (i.companies || []).forEach((co) => bits.push(ent(companyHref(pg, co), co)));
    (i.links || []).forEach((l) => { if (l && l.type === "site" && l.href && l.name && l.name !== l.id) bits.push(ent(l.href, l.name)); });
    return bits.filter(Boolean).join(" · ");
  }
  function facilityHref(e, row, pages) {
    const id = (row && row.id) || "";
    if (id && pages.site && pages.site[id]) return pages.site[id];
    if (e && e.slug && pages.site && pages.site[e.slug]) return pages.site[e.slug];
    if (id) return "site.html?id=" + encodeURIComponent(id);
    return "ai.html";
  }
  function knownSet(pages) {
    const s = new Set();
    ["site", "state", "country", "county", "company"].forEach((k) => Object.keys(pages[k] || {}).forEach((key) => s.add(pages[k][key])));
    return s;
  }
  window.ODCLinks = { metaLine: metaLine, companyHref: companyHref, companyHit: companyHit, pagesOf: pagesOf, USN: USN, ALIAS_TO: ALIAS_TO };
  /* === end sprint-5 === */

  // ------------------------------------------------------------------ .dc-pipeline
  function pipeline(host) {
    host.innerHTML = '<div class="dc-loading">Loading the pipeline…</div>';
    Promise.all([aiP(), ptsP(), pagesOf(), sumOf()]).then(([ai, pts, pages, sum]) => {
      PAGES = pages || {};
      const c = {}; pts.cols.forEach((k, i) => (c[k] = i));
      const idOf = {}, byId = {};
      pts.rows.forEach((r) => {
        byId[r[c.id]] = { id: r[c.id], op: r[c.operator], cc: r[c.cc], st: r[c.state], county: r[c.county] };
        if (String(r[c.flags] || "").includes("a")) idOf[r[c.name]] = r[c.id];
      });
      const ccOfName = {};
      Object.keys((sum && sum.country_names) || {}).forEach((cc) => { ccOfName[sum.country_names[cc]] = cc; });
      const rowOf = (e) => byId[idOf[e.name]] || byId[e.slug] || null;
      const countryHref = (name) => { const cc = ccOfName[name]; return (cc && PAGES.country && PAGES.country[cc]) || ""; };
      const link = (e) => facilityHref(e, rowOf(e), PAGES);
      const slCampus = (e) => {
        const row = rowOf(e);
        const id = (row && row.id) || (e && e.slug && PAGES.site && PAGES.site[e.slug] ? e.slug : "");
        const href = link(e);
        if (!id || !href || href === "ai.html") return "";
        return slHtml(id, e.name, row ? row.cc : undefined);
      };
      const ownerBit = (e, row) => {
        const owner = (e.owner && e.owner[0] && e.owner[0].name) || "";
        const op = (row && row.op) || "";
        const bits = [];
        if (owner) bits.push(ent(companyHref(PAGES, owner), owner));
        if (op && op !== owner) {
          const href = companyHref(PAGES, op);
          if (href) bits.push(ent(href, op));
        }
        return bits.join(", ");
      };
      const marketBit = (e, row) => {
        const bits = [];
        if (row && row.county && row.cc === "US" && PAGES.county && PAGES.county[row.st + "|" + row.county]) bits.push(ent(PAGES.county[row.st + "|" + row.county], row.county));
        if (row && row.cc === "US" && PAGES.state && PAGES.state[row.st]) bits.push(ent(PAGES.state[row.st], USN[row.st] || row.st));
        const cname = (row && (sum.country_names || {})[row.cc]) || e.country || "";
        if (cname) bits.push(ent(countryHref(cname), cname));
        return bits.filter(Boolean).join(" · ");
      };
      const growing = ai.filter((e) => e.power_mw_planned > (e.power_mw || 0) * 1.02 && e.timeline.length);
      const toCome = growing.reduce((a, e) => a + e.power_mw_planned - (e.power_mw || 0), 0);
      const steps = [];
      ai.forEach((e) => { let prev = null; e.timeline.forEach((t) => { if (prev && t.power_mw > (prev.power_mw || 0) && t.date > TODAY) steps.push({ e, date: t.date, add: t.power_mw - (prev.power_mw || 0) }); prev = t; }); });
      const by = {}; steps.forEach((s) => { const q = s.date.slice(0, 4) + " Q" + Math.ceil(+s.date.slice(5, 7) / 3); by[q] = by[q] || {};
        if (by[q][s.e.name]) by[q][s.e.name].add += s.add; else by[q][s.e.name] = Object.assign({}, s); });
      Object.keys(by).forEach((q) => (by[q] = Object.values(by[q])));
      const next12 = steps.filter((s) => s.date <= new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10)).reduce((a, s) => a + s.add, 0);
      const owners = [...new Set(growing.map((e) => (e.owner[0] || {}).name).filter(Boolean))].sort();
      host.innerHTML =
        '<div class="dc-stats"><div><b>' + growing.length + "</b><span>AI campuses still being built or expanded</span></div><div><b>" + mw(toCome) + "</b><span>of power still to come at those campuses</span></div>" +
        "<div><b>" + mw(next12) + "</b><span>due to come online in the next 12 months</span></div><div><b>" + steps.length + "</b><span>expansion steps scheduled</span></div></div>" +
        '<h2>The build timeline</h2><p>Each bar is an AI campus, from the first sign of construction to its last planned expansion. The solid part is built; the striped part is still to come, as projected by Epoch AI from permits, filings and announcements. Bars are labeled with the power when finished.</p>' +
        '<form class="dc-filters"><label><span>Owner</span><select name="o"><option value="">All owners</option>' + owners.map((o) => "<option>" + esc(o) + "</option>").join("") + '</select></label>' +
        '<label><span>Sort</span><select name="s"><option value="mw">Biggest first</option><option value="end">Finishing first</option><option value="start">Started first</option></select></label></form>' +
        '<div class="dc-gantt"></div>' +
        "<h2>Coming online, quarter by quarter</h2><p>Each step is new power Epoch AI expects a campus to bring online.</p>" +
        '<div class="dc-quarters">' + Object.keys(by).sort().map((q) => { const list = by[q].sort((a, b) => b.add - a.add), tot = list.reduce((a, s) => a + s.add, 0);
          return '<div class="q"><h3>' + q + " <small>+" + mw(tot) + "</small></h3><ul>" + list.map((s) => {
            const row = rowOf(s.e), who = ownerBit(s.e, row), where = marketBit(s.e, row);
            return '<li><a href="' + link(s.e) + '">' + esc(s.e.name) + "</a>" + slCampus(s.e) + (who || where ? "<small>" + [who, where].filter(Boolean).join(" · ") + "</small>" : "") + "<span>+" + mw(s.add) + "</span></li>";
          }).join("") + "</ul></div>"; }).join("") + "</div>" +
        '<p class="dc-small">Data: <a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI, AI data centers</a> (CC BY 4.0). Projections are estimates and plans change.</p>';
      const f = $("form", host), g = $(".dc-gantt", host);
      function draw() {
        const o = f.o.value, so = f.s.value;
        const list = growing.filter((e) => !o || (e.owner[0] || {}).name === o).map((e) => ({ e, a: e.timeline[0].date, b: e.timeline[e.timeline.length - 1].date }))
          .sort((x, y) => so === "end" ? x.b.localeCompare(y.b) : so === "start" ? x.a.localeCompare(y.a) : y.e.power_mw_planned - x.e.power_mw_planned);
        if (!list.length) { g.innerHTML = '<p class="dc-small">No campuses match.</p>'; return; }
        const t0 = Math.floor(Math.min(...list.map((x) => yr(x.a)))), t1 = Math.ceil(Math.max(...list.map((x) => yr(x.b)), yr(TODAY) + 0.5));
        const pos = (d) => ((yr(d) - t0) / (t1 - t0) * 100).toFixed(2) + "%";
        const ticks = []; for (let y = t0; y <= t1; y++) ticks.push('<i style="left:' + pos(y + "-01-01") + '"><span>' + y + "</span></i>");
        g.innerHTML = '<div class="gh"><div></div><div class="ax">' + ticks.join("") + '<b class="now" style="left:' + pos(TODAY) + '"><span>today</span></b></div><div></div></div>' +
          list.map(({ e, a, b }) => { const nowEnd = TODAY < a ? a : TODAY > b ? b : TODAY;
            const row = rowOf(e), who = ownerBit(e, row), where = marketBit(e, row);
            return '<div class="gr"><span class="n"><a href="' + link(e) + '">' + esc(e.name) + "</a>" + slCampus(e) + "<small>" + [who, where].filter(Boolean).join(" · ") + '</small></span><span class="tr">' +
              '<i class="built" style="left:' + pos(a) + ";width:calc(" + pos(nowEnd) + " - " + pos(a) + ')"></i><i class="plan" style="left:' + pos(nowEnd) + ";width:calc(" + pos(b) + " - " + pos(nowEnd) + ')"></i>' +
              '<b class="now" style="left:' + pos(TODAY) + '"></b></span><span class="v">' + mw(e.power_mw_planned) + "</span></div>"; }).join("");
      }
      f.addEventListener("input", draw);
      draw();
    }).catch((e) => { console.error(e); host.innerHTML = '<p class="dc-small">The pipeline could not be loaded right now.</p>'; });
  }

  // ------------------------------------------------------------------ .dc-news
  function feed(host) {
    host.innerHTML = '<div class="dc-loading">Loading the news…</div>';
    Promise.all([news(), pagesOf()]).then(([j, pages]) => {
      PAGES = pages || {};
      const all = j.items || [];
      if (!all.length) { host.innerHTML = noNews; return; }
      const count = (k) => { const m = {}; all.forEach((i) => (i[k] ? [].concat(i[k]) : []).forEach((v) => (m[v] = (m[v] || 0) + 1))); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
      const kinds = count("kind"), states = count("states"), cos = count("companies");
      host.innerHTML = '<p class="dc-chips dc-kinds">' + '<a href="#" data-k="" class="on">All <b>' + fmt(all.length) + "</b></a>" + kinds.map(([k, n]) => '<a href="#" data-k="' + esc(k) + '"><i style="background:' + (KC[k] || "#94A3B8") + '"></i>' + esc(k) + " <b>" + n + "</b></a>").join("") + "</p>" +
        '<form class="dc-filters"><label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="Words in the headline"></label>' +
        '<label><span>U.S. state</span><select name="st"><option value="">All</option>' + states.map(([s, n]) => '<option value="' + s + '">' + esc(USN[s] || s) + " (" + n + ")</option>").join("") + "</select></label>" +
        '<label><span>Company</span><select name="co"><option value="">All</option>' + cos.slice(0, 40).map(([s, n]) => "<option>" + esc(s) + "</option>").join("") + "</select></label></form>" +
        '<ul class="dc-newslist"></ul>' + credit(j);
      const f = $("form", host), ul = $(".dc-newslist", host);
      let kind = "", shown = 60;
      const p = new URLSearchParams(location.search); if (p.get("st")) f.st.value = p.get("st"); if (p.get("co")) f.co.value = p.get("co");
      if (p.get("kind")) { kind = p.get("kind"); $$(".dc-kinds a", host).forEach((x) => x.classList.toggle("on", x.getAttribute("data-k") === kind)); }
      function draw() {
        const q = f.q.value.trim().toLowerCase(), st = f.st.value, co = f.co.value;
        const list = all.filter((i) => (!kind || i.kind === kind) && (!st || (i.states || []).includes(st)) && companyHit(i, co) && (!q || i.title.toLowerCase().includes(q)));
        let day = "";
        ul.innerHTML = list.slice(0, shown).map((i) => (i.date !== day ? '<li class="dc-nd">' + esc((day = i.date)) + "</li>" : "") + item(i)).join("") +
          (list.length > shown ? '<li><button type="button" class="dc-more">Show more (' + fmt(list.length - shown) + " left)</button></li>" : "") + (list.length ? "" : '<li class="dc-small">No headlines match.</li>');
      }
      host.addEventListener("click", (e) => {
        const a = e.target.closest(".dc-kinds a"); if (a) { e.preventDefault(); kind = a.getAttribute("data-k"); $$(".dc-kinds a", host).forEach((x) => x.classList.toggle("on", x === a)); shown = 60; draw(); }
        if (e.target.closest(".dc-more")) { shown += 120; draw(); }
      });
      f.addEventListener("input", () => { shown = 60; draw(); }); f.addEventListener("submit", (e) => e.preventDefault());
      draw();
    }).catch(() => { host.innerHTML = noNews; });
  }
  function newsbox(host) {
    Promise.all([news(), pagesOf()]).then(([j, pages]) => {
      PAGES = pages || {};
      const items = (j.items || []).filter((i) => i.kind !== "Other news").slice(0, 8);
      host.innerHTML = items.length ? '<ul class="dc-newslist">' + items.map(item).join("") + '</ul><p><a href="news.html">All the news →</a></p>' : noNews;
    }).catch(() => { host.innerHTML = noNews; });
  }

  // ------------------------------------------------------------------ .dc-ticker
  function ticker(host) {
    news().then((j) => {
      const items = (j.items || []).filter((i) => i.kind !== "Other news").slice(0, 14);
      if (!items.length) { host.hidden = true; return; }
      const one = items.map((i) => '<a href="' + esc(i.url) + '" target="_blank" rel="nofollow noopener"><span class="k" style="--k:' + (KC[i.kind] || "#94A3B8") + '">' + esc(i.kind) + "</span>" + esc(i.title) + " <small>" + esc(i.source) + " · " + esc(ago(i.date)) + "</small></a>").join("");
      host.innerHTML = '<a class="dc-tk-lab" href="news.html">Latest</a><div class="dc-tk-win"><div class="dc-tk-run">' + one + '<span aria-hidden="true">' + one.replace(/<a /g, '<a tabindex="-1" ') + "</span></div></div>";
      const run = $(".dc-tk-run", host);
      run.style.setProperty("--dur", Math.max(40, items.length * 7) + "s");
    }).catch(() => { host.hidden = true; });
  }

  // ------------------------------------------------------------------ news on records and place pages
  function addNews(host, list, title, more) {
    if (!host || !list.length) return;
    const box = document.createElement("section");
    box.className = "dc-recnews";
    box.innerHTML = "<h2>" + title + '</h2><ul class="dc-newslist">' + list.slice(0, 8).map(item).join("") + "</ul>" + (more ? '<p><a href="' + more + '">More news →</a></p>' : "") + credit();
    const src = [...host.querySelectorAll("h2")].find((h) => /^Sources$/i.test(h.textContent.trim()));
    if (src) host.insertBefore(box, src); else host.appendChild(box);
  }
  document.addEventListener("dc:record", (ev) => {
    const r = ev.detail.r, host = ev.detail.host;
    Promise.all([news(), pagesOf()]).then(([j, pages]) => {
      PAGES = pages || {};
      const all = j.items || [];
      const mine = all.filter((i) => (i.sites || []).includes(r.id));
      const local = all.filter((i) => !mine.includes(i) && ((r.county && (i.counties || []).includes(r.county + ", " + r.st)) || (r.town && (i.towns || []).includes(r.town + ", " + r.st))) &&
        (!r.op || !(i.companies || []).length || companyHit(i, r.op)));
      addNews(host, mine.concat(local), "In the news", r.cc === "US" && r.st ? "news.html?st=" + r.st : "news.html");
    }).catch(() => {});
  });
  document.addEventListener("dc:place", (ev) => {
    const { cc, st, county, host } = ev.detail;
    if (cc !== "US" || !st) return;
    Promise.all([news(), pagesOf()]).then(([j, pages]) => {
      PAGES = pages || {};
      const list = (j.items || []).filter((i) => county ? (i.counties || []).includes(county + ", " + st) : (i.states || []).includes(st));
      addNews(host, list, "In the news", "news.html?st=" + st);
    }).catch(() => {});
  });

  // ------------------------------------------------------------------ .dc-projects
  // Data center activity by U.S. county, grouped from the news feed by tools/projects.py (data/news/projects.json on GitHub).
  const PROJ = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/projects.json";
  const SC = { "Proposed or planned": "#0068E8", "Vote or hearing": "#0EA5E9", "Writing the rules": "#0F766E", "Moratorium or pause": "#A16207",
    Opposition: "#F97316", Approved: "#16A34A", "Rejected or halted": "#DC2626", "Building or opening": "#10B981", "In the news": "#94A3B8" };
  const usd = (v) => !v ? "" : v >= 1e9 ? "$" + fmt(v / 1e9, 1) + " billion" : "$" + fmt(v / 1e6) + " million";
  function leaflet() {
    return new Promise((ok) => {
      if (window.L && window.L.map) return ok(window.L);
      if (!$("link[href*='vendor/leaflet.css']")) { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = root() + "vendor/leaflet.css"; document.head.appendChild(c); }
      const s = document.createElement("script"); s.src = root() + "vendor/leaflet.js"; s.onload = () => ok(window.L); document.head.appendChild(s);
    });
  }
  let KNOWN = new Set();
  function card(p) {
    const place = p.page && KNOWN.has(p.page) ? p.page : "";
    const stHref = PAGES.state && PAGES.state[p.state];
    const stLink = stHref && stHref !== place ? ent(stHref, USN[p.state] || p.state) : "";
    const cos = (p.companies || []).map((co) => ent(companyHref(PAGES, co), co)).filter(Boolean).join(", ");
    const here = p.sites ? (place ? '<a href="' + esc(place) + '">' + fmt(p.sites) + " catalogued data center" + (p.sites > 1 ? "s" : "") + "</a>" : fmt(p.sites) + " catalogued") : "None catalogued yet";
    const facts = [p.invest_usd && ["Investment named", usd(p.invest_usd)], p.mw && ["Power named", mw(p.mw)], p.acres && ["Land named", fmt(p.acres) + " acres"],
      ["Headlines", p.n + (p.n > 1 ? " since " + p.first : " on " + p.first)], ["Already here", here]].filter(Boolean);
    const who = [cos, stLink].filter(Boolean).join(" · ");
    return '<article class="dc-pj" id="' + esc(p.id) + '"><header><span class="k" style="--k:' + (SC[p.status] || "#94A3B8") + '">' + esc(p.status) + "</span><h3>" +
      (place ? '<a href="' + esc(place) + '">' + esc(p.name) + "</a>" : esc(p.name)) + "</h3>" +
      "<small>Latest " + esc(ago(p.last)) + (who ? " · " + who : "") + "</small></header>" +
      "<dl>" + facts.map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>").join("") + "</dl>" +
      '<ul class="dc-newslist">' + p.headlines.slice(0, 3).map(item).join("") + "</ul>" +
      (p.headlines.length > 3 ? "<details><summary>" + (p.headlines.length - 3) + " more headline" + (p.headlines.length > 4 ? "s" : "") + '</summary><ul class="dc-newslist">' + p.headlines.slice(3).map(item).join("") + "</ul></details>" : "") + "</article>";
  }
  function projects(host) {
    host.innerHTML = '<div class="dc-loading">Loading the projects…</div>';
    Promise.all([fetch(PROJ, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("projects " + r.status); return r.json(); }), pagesOf()]).then(([j, pages]) => {
      PAGES = pages || {};
      KNOWN = knownSet(PAGES);
      const all = j.projects || [];
      if (!all.length) { host.innerHTML = '<p class="dc-small">The project records are being gathered from the news and will appear here soon.</p>'; return; }
      const stats = Object.entries(all.reduce((m, p) => ((m[p.status] = (m[p.status] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
      const states = [...new Set(all.map((p) => p.state))].sort();
      const named = all.reduce((a, p) => a + (p.invest_usd || 0), 0);
      host.innerHTML = '<div class="dc-pj-sum"><div><b>' + fmt(all.length) + "</b>U.S. counties with data center news</div><div><b>" + fmt(all.reduce((a, p) => a + p.n, 0)) + "</b>headlines behind them</div>" +
        (named ? "<div><b>" + usd(named) + "</b>in investments named in headlines</div>" : "") + "<div><b>" + fmt(all.filter((p) => /Moratorium/.test(p.status)).length) + "</b>where a moratorium or pause is in the latest news</div></div>" +
        '<div class="dc-pj-map" role="region" aria-label="Map of counties with data center news"></div>' +
        '<p class="dc-chips dc-kinds">' + '<a href="#" data-k="" class="on">All <b>' + all.length + "</b></a>" + stats.map(([k, n]) => '<a href="#" data-k="' + esc(k) + '"><i style="background:' + (SC[k] || "#94A3B8") + '"></i>' + esc(k) + " <b>" + n + "</b></a>").join("") + "</p>" +
        '<form class="dc-filters"><label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="County, town, company or words in a headline"></label>' +
        '<label><span>State</span><select name="st"><option value="">All</option>' + states.map((s) => '<option value="' + esc(s) + '">' + esc(USN[s] || s) + "</option>").join("") + "</select></label>" +
        '<label><span>Sort</span><select name="so"><option value="last">Latest news</option><option value="n">Most headlines</option><option value="usd">Largest investment</option></select></label></form>' +
        '<div class="dc-pj-list"></div><p class="dc-small">Gathered automatically from the <a href="news.html">news feed</a>' + (j.updated ? " (last " + esc(j.updated) + ")" : "") +
        ": each record is every headline in the last four months that names the county or a town in it. The label says what the newest telling headline is about; it is not a legal status, and figures are the largest the headlines name. Read the headlines for the full story. Links go to the publishers.</p>";
      const f = $("form", host), list = $(".dc-pj-list", host);
      let kind = "", layer = null, mm = null;
      const p0 = new URLSearchParams(location.search); if (p0.get("st")) f.st.value = p0.get("st");
      function draw() {
        const q = f.q.value.trim().toLowerCase(), st = f.st.value, so = f.so.value;
        const rows = all.filter((p) => (!kind || p.status === kind) && (!st || p.state === st) && (!q || (p.name + " " + p.companies.join(" ") + " " + p.headlines.map((h) => h.title).join(" ")).toLowerCase().includes(q)))
          .sort((a, b) => so === "n" ? b.n - a.n : so === "usd" ? (b.invest_usd || 0) - (a.invest_usd || 0) : b.last.localeCompare(a.last) || b.n - a.n);
        list.innerHTML = rows.length ? rows.map(card).join("") : '<p class="dc-small">No county matches those filters.</p>';
        if (mm) {
          layer.clearLayers();
          rows.forEach((p) => L.circleMarker([p.lat, p.lon], { radius: 5 + Math.min(10, Math.sqrt(p.n) * 2.4), color: "#fff", weight: 1.5, fillColor: SC[p.status] || "#94A3B8", fillOpacity: .9 })
            .bindTooltip(esc(p.name) + "<br>" + esc(p.status) + " · " + p.n + " headline" + (p.n > 1 ? "s" : ""))
            .on("click", () => { const el = document.getElementById(p.id); if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); el.classList.add("hl"); setTimeout(() => el.classList.remove("hl"), 1600); } })
            .addTo(layer));
        }
      }
      var L;
      leaflet().then((LL) => {
        L = LL;
        mm = L.map($(".dc-pj-map", host), { scrollWheelZoom: false }).setView([38.5, -96], 4);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(mm);
        layer = L.layerGroup().addTo(mm); draw();
      });
      f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault());
      host.addEventListener("click", (e) => { const a = e.target.closest(".dc-kinds a"); if (a) { e.preventDefault(); kind = a.getAttribute("data-k"); $$(".dc-kinds a", host).forEach((x) => x.classList.toggle("on", x === a)); draw(); } });
      draw();
    }).catch(() => { host.innerHTML = '<p class="dc-small">The project records could not be loaded just now. Please try again in a moment.</p>'; });
  }

  window.dcTicker = ticker;
  function boot() { $$(".dc-projects").forEach(projects); $$(".dc-pipeline").forEach(pipeline); $$(".dc-news").forEach(feed); $$(".dc-newsbox").forEach(newsbox); $$(".dc-ticker").forEach(ticker); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
