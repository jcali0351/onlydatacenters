/* ===================== ONLY DATA CENTERS: THE PIPELINE AND THE NEWS (styles: cms/pipeline.css) =====================
   Blocks, found by class:
     .dc-pipeline   what is being built: totals, a timeline of every AI campus still growing (Epoch AI's construction
                    histories and projections), and the power coming online quarter by quarter
     .dc-news       the news feed: headlines tagged by kind, state and company, filterable
     .dc-newsbox    a short "latest news" list (homepage)
   Records and place pages get an "In the news" list: dc.js fires dc:record and dc:place when it has drawn them.
   News: data/news/news.json, refreshed daily by .github/workflows/news.yml (tools/news.py, GDELT), read from GitHub. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "—" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";
  const NEWS = "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/news.json";
  let newsP = null;
  const news = () => newsP || (newsP = fetch(NEWS, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("news " + r.status); return r.json(); }));
  const aiP = () => fetch(root() + "dc/ai.json").then((r) => r.json());
  const ptsP = () => fetch(root() + "dc/points.json").then((r) => r.json());
  const TODAY = new Date().toISOString().slice(0, 10);
  const yr = (d) => +d.slice(0, 4) + ((+d.slice(5, 7) || 1) - 1) / 12 + ((+d.slice(8, 10) || 1) - 1) / 365;
  const KC = { "Paused or cancelled": "#DC2626", "Rules and moratoriums": "#7C3AED", Approved: "#16A34A", "Votes and hearings": "#0EA5E9", Opposition: "#F97316",
    Environment: "#65A30D", "Power and energy": "#F59E0B", Water: "#3B82F6", "Investment and plans": "#8B5CF6", "Openings and jobs": "#10B981", "Other news": "#94A3B8" };
  const ago = (d) => { const n = Math.round((Date.parse(TODAY) - Date.parse(d)) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 14 ? n + " days ago" : d; };
  function item(i) {
    return '<li class="dc-ni"><span class="k" style="--k:' + (KC[i.kind] || "#94A3B8") + '">' + esc(i.kind) + '</span><a href="' + esc(i.url) + '" target="_blank" rel="nofollow noopener">' + esc(i.title) + "</a>" +
      "<small>" + esc(i.source) + " · " + esc(ago(i.date)) + ((i.states || []).length ? " · " + esc(i.states.join(", ")) : "") + ((i.companies || []).length ? " · " + esc(i.companies.join(", ")) : "") + "</small></li>";
  }
  const credit = (j) => '<p class="dc-small">Headlines found through <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener">GDELT</a>, updated daily' + (j && j.updated ? " (last " + esc(j.updated) + ")" : "") +
    ". Topics are tagged automatically from each headline and can be wrong. Links go to the publishers.</p>";
  const noNews = '<p class="dc-small">The news feed is being gathered and will appear here soon.</p>';

  // ------------------------------------------------------------------ .dc-pipeline
  function pipeline(host) {
    host.innerHTML = '<div class="dc-loading">Loading the pipeline…</div>';
    Promise.all([aiP(), ptsP()]).then(([ai, pts]) => {
      const c = {}; pts.cols.forEach((k, i) => (c[k] = i));
      const idOf = {}; pts.rows.forEach((r) => { if (r[c.flags].includes("a")) idOf[r[c.name]] = r[c.id]; });
      const growing = ai.filter((e) => e.power_mw_planned > (e.power_mw || 0) * 1.02 && e.timeline.length);
      const toCome = growing.reduce((a, e) => a + e.power_mw_planned - (e.power_mw || 0), 0);
      const steps = [];
      ai.forEach((e) => { let prev = null; e.timeline.forEach((t) => { if (prev && t.power_mw > (prev.power_mw || 0) && t.date > TODAY) steps.push({ e, date: t.date, add: t.power_mw - (prev.power_mw || 0) }); prev = t; }); });
      const by = {}; steps.forEach((s) => { const q = s.date.slice(0, 4) + " Q" + Math.ceil(+s.date.slice(5, 7) / 3); by[q] = by[q] || {};
        if (by[q][s.e.name]) by[q][s.e.name].add += s.add; else by[q][s.e.name] = Object.assign({}, s); });
      Object.keys(by).forEach((q) => (by[q] = Object.values(by[q])));
      const link = (e) => idOf[e.name] ? "site.html?id=" + encodeURIComponent(idOf[e.name]) : "ai.html";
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
          return '<div class="q"><h3>' + q + " <small>+" + mw(tot) + "</small></h3><ul>" + list.map((s) => '<li><a href="' + link(s.e) + '">' + esc(s.e.name) + "</a><span>+" + mw(s.add) + "</span></li>").join("") + "</ul></div>"; }).join("") + "</div>" +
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
            return '<a class="gr" href="' + link(e) + '"><span class="n">' + esc(e.name) + "<small>" + esc((e.owner[0] || {}).name || "") + " · " + esc(e.country) + '</small></span><span class="tr">' +
              '<i class="built" style="left:' + pos(a) + ";width:calc(" + pos(nowEnd) + " - " + pos(a) + ')"></i><i class="plan" style="left:' + pos(nowEnd) + ";width:calc(" + pos(b) + " - " + pos(nowEnd) + ')"></i>' +
              '<b class="now" style="left:' + pos(TODAY) + '"></b></span><span class="v">' + mw(e.power_mw_planned) + "</span></a>"; }).join("");
      }
      f.addEventListener("input", draw);
      draw();
    }).catch((e) => { console.error(e); host.innerHTML = '<p class="dc-small">The pipeline could not be loaded right now.</p>'; });
  }

  // ------------------------------------------------------------------ .dc-news
  function feed(host) {
    host.innerHTML = '<div class="dc-loading">Loading the news…</div>';
    news().then((j) => {
      const all = j.items || [];
      if (!all.length) { host.innerHTML = noNews; return; }
      const count = (k) => { const m = {}; all.forEach((i) => (i[k] ? [].concat(i[k]) : []).forEach((v) => (m[v] = (m[v] || 0) + 1))); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
      const kinds = count("kind"), states = count("states"), cos = count("companies");
      host.innerHTML = '<p class="dc-chips dc-kinds">' + '<a href="#" data-k="" class="on">All <b>' + fmt(all.length) + "</b></a>" + kinds.map(([k, n]) => '<a href="#" data-k="' + esc(k) + '"><i style="background:' + (KC[k] || "#94A3B8") + '"></i>' + esc(k) + " <b>" + n + "</b></a>").join("") + "</p>" +
        '<form class="dc-filters"><label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="Words in the headline"></label>' +
        '<label><span>U.S. state</span><select name="st"><option value="">All</option>' + states.map(([s, n]) => '<option value="' + s + '">' + s + " (" + n + ")</option>").join("") + "</select></label>" +
        '<label><span>Company</span><select name="co"><option value="">All</option>' + cos.slice(0, 40).map(([s, n]) => "<option>" + esc(s) + "</option>").join("") + "</select></label></form>" +
        '<ul class="dc-newslist"></ul>' + credit(j);
      const f = $("form", host), ul = $(".dc-newslist", host);
      let kind = "", shown = 60;
      const p = new URLSearchParams(location.search); if (p.get("st")) f.st.value = p.get("st"); if (p.get("co")) f.co.value = p.get("co");
      function draw() {
        const q = f.q.value.trim().toLowerCase(), st = f.st.value, co = f.co.value;
        const list = all.filter((i) => (!kind || i.kind === kind) && (!st || (i.states || []).includes(st)) && (!co || (i.companies || []).includes(co)) && (!q || i.title.toLowerCase().includes(q)));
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
    news().then((j) => {
      const items = (j.items || []).filter((i) => i.kind !== "Other news").slice(0, 8);
      host.innerHTML = items.length ? '<ul class="dc-newslist">' + items.map(item).join("") + '</ul><p><a href="news.html">All the news →</a></p>' : noNews;
    }).catch(() => { host.innerHTML = noNews; });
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
    news().then((j) => {
      const all = j.items || [];
      const mine = all.filter((i) => (i.sites || []).includes(r.id));
      const local = all.filter((i) => !mine.includes(i) && ((r.county && (i.counties || []).includes(r.county + ", " + r.st)) || (r.town && (i.towns || []).includes(r.town + ", " + r.st))) &&
        (!r.op || !(i.companies || []).length || (i.companies || []).includes(r.op)));
      addNews(host, mine.concat(local), "In the news", r.cc === "US" && r.st ? "news.html?st=" + r.st : "news.html");
    }).catch(() => {});
  });
  document.addEventListener("dc:place", (ev) => {
    const { cc, st, county, host } = ev.detail;
    if (cc !== "US" || !st) return;
    news().then((j) => {
      const list = (j.items || []).filter((i) => county ? (i.counties || []).includes(county + ", " + st) : (i.states || []).includes(st));
      addNews(host, list, "In the news", "news.html?st=" + st);
    }).catch(() => {});
  });

  function boot() { $$(".dc-pipeline").forEach(pipeline); $$(".dc-news").forEach(feed); $$(".dc-newsbox").forEach(newsbox); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
