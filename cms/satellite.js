/* ===================== ONLY DATA CENTERS: FROM SPACE (styles: cms/satellite.css) =====================
   Sentinel-2 time-lapses of the AI campuses, built by tools/satellite.py into data/sat/ on GitHub and read from there.
     .dc-satgallery   every campus as a card with its own time-lapse, sortable by how much the ground changed
     AI campus records get a "Seen from space" time-lapse above "How it was built" (dc:record from dc.js).
   Each picture is about 4.4 km across, 10 m to a pixel. Contains modified Copernicus Sentinel data, processed by ESA. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const mw = (v) => !v ? "" : v >= 1000 ? fmt(v / 1000, 2) + " GW" : fmt(v) + " MW";
  const BASE = window.ODC_SAT_BASE || "https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/sat/";   // ODC_SAT_BASE: local testing only
  const WIDTH_KM = 4.4;
  let idxP = null;
  const index = () => idxP || (idxP = fetch(BASE + "index.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("sat " + r.status); return r.json(); }));
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const when = (d) => MONTHS[+d.slice(5, 7) - 1] + " " + d.slice(0, 4);
  const CREDIT = 'Sentinel-2 pictures: contains modified <a href="https://dataspace.copernicus.eu/" target="_blank" rel="noopener">Copernicus Sentinel data</a>, processed by ESA, via <a href="https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a" target="_blank" rel="noopener">Microsoft Planetary Computer</a>.';

  // A time-lapse player: the frames stacked, a slider, play and pause, the date and a 1 km scale bar. Only the frame
  // showing (and the next) are loaded until someone plays or slides, so a page of cards stays light.
  function player(rec, opts) {
    opts = opts || {};
    const fr = rec.frames, n = fr.length, start = opts.start === "first" ? 0 : n - 1;
    const fig = document.createElement("figure");
    fig.className = "dc-sat" + (opts.small ? " small" : "");
    fig.innerHTML = '<div class="stage" style="aspect-ratio:' + fr[n - 1].w + "/" + fr[n - 1].h + '">' +
      fr.map((f, i) => '<img alt="' + esc(rec.name) + " from space, " + esc(when(f.date)) + '" data-src="' + BASE + esc(f.file) + '" decoding="async"' + (i === start ? ' class="on"' : "") + ">").join("") +
      '<span class="date"></span><span class="scale" style="width:' + (100 / WIDTH_KM).toFixed(2) + '%"><i></i>1 km</span><i class="pin" aria-hidden="true"></i></div>' +
      '<div class="ctl"><button type="button" class="play" aria-label="Play the time-lapse"><span>▶</span></button>' +
      '<input type="range" min="0" max="' + (n - 1) + '" value="' + start + '" step="1" aria-label="Choose a date">' +
      '<span class="ends"><b>' + esc(fr[0].date.slice(0, 4)) + "</b>–<b>" + esc(fr[n - 1].date.slice(0, 4)) + "</b></span></div>" +
      (opts.small ? "" : '<figcaption>' + n + " clear views of " + esc(rec.name) + " from " + esc(when(fr[0].date)) + " to " + esc(when(fr[n - 1].date)) +
        ", about " + WIDTH_KM + " km across. " + CREDIT + "</figcaption>");
    const imgs = $$("img", fig), range = $("input", fig), date = $(".date", fig), btn = $(".play", fig);
    const load = (i) => { const im = imgs[i]; if (im && !im.src) im.src = im.getAttribute("data-src"); };
    let cur = start, timer = null;
    function show(i) {
      cur = i; load(i); load(i + 1);
      imgs.forEach((im, k) => im.classList.toggle("on", k === i));
      range.value = i; date.textContent = when(fr[i].date);
    }
    function stop() { clearInterval(timer); timer = null; btn.classList.remove("on"); btn.setAttribute("aria-label", "Play the time-lapse"); $("span", btn).textContent = "▶"; }
    function play() {
      imgs.forEach((_, k) => load(k));
      if (cur === n - 1) show(0);
      btn.classList.add("on"); btn.setAttribute("aria-label", "Pause"); $("span", btn).textContent = "❚❚";
      timer = setInterval(() => { if (cur >= n - 1) { stop(); return; } show(cur + 1); }, 900);
    }
    btn.addEventListener("click", () => (timer ? stop() : play()));
    range.addEventListener("input", () => { stop(); imgs.forEach((_, k) => load(k)); show(+range.value); });
    fig.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" && cur > 0) { stop(); show(cur - 1); } if (e.key === "ArrowRight" && cur < n - 1) { stop(); show(cur + 1); } });
    const go = () => show(start);
    if (opts.lazy && "IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "300px" }); io.observe(fig); }
    else go();
    date.textContent = when(fr[start].date);
    return fig;
  }

  // "Then and now": the first and the latest picture on top of each other, with a handle to drag between them (a range
  // input over the picture does the work, so it also answers to the keyboard and to touch)
  function compare(rec) {
    const fr = rec.frames, a = fr[0], b = fr[fr.length - 1];
    const fig = document.createElement("figure");
    fig.className = "dc-satcmp";
    fig.innerHTML = '<h3>Then and now</h3><div class="stage" style="aspect-ratio:' + b.w + "/" + b.h + '">' +
      '<img class="then" alt="' + esc(rec.name) + " from space, " + esc(when(a.date)) + '" src="' + BASE + esc(a.file) + '" loading="lazy" decoding="async">' +
      '<img class="now" alt="' + esc(rec.name) + " from space, " + esc(when(b.date)) + '" src="' + BASE + esc(b.file) + '" loading="lazy" decoding="async">' +
      '<span class="lab l">' + esc(when(a.date)) + '</span><span class="lab r">' + esc(when(b.date)) + '</span><i class="bar" aria-hidden="true"><b></b></i>' +
      '<input type="range" min="0" max="100" value="50" step="0.5" aria-label="Slide between ' + esc(when(a.date)) + " and " + esc(when(b.date)) + '"></div>' +
      "<figcaption>Drag across the picture: " + esc(when(a.date)) + " on the left, " + esc(when(b.date)) + " on the right.</figcaption>";
    const range = fig.querySelector("input"), now = fig.querySelector(".now"), bar = fig.querySelector(".bar");
    const set = () => { const v = range.value; now.style.clipPath = "inset(0 0 0 " + v + "%)"; bar.style.left = v + "%"; };
    range.addEventListener("input", set); set();
    return fig;
  }

  // ------------------------------------------------------------------ AI campus records
  document.addEventListener("dc:record", (ev) => {
    const { r, host } = ev.detail;
    if (!r.ai || r.approx) return;
    index().then((j) => {
      const rec = (j.campuses || {})[r.id];
      if (!rec || rec.frames.length < 2) return;
      const sec = document.createElement("section");
      sec.className = "dc-satrec"; sec.id = "from-space";
      sec.innerHTML = "<h2>Seen from space</h2><p>The same patch of ground photographed by the European Sentinel-2 satellites, one clear day each year and then every six months. Press play to watch the campus appear.</p>";
      sec.appendChild(player(rec, { start: "first" }));
      sec.appendChild(compare(rec));
      const h = [...host.querySelectorAll("h2")].find((x) => /^(How it was built|Sources)$/i.test(x.textContent.trim()));
      if (h) h.before(sec); else host.appendChild(sec);
      if (location.hash === "#from-space") requestAnimationFrame(() => sec.scrollIntoView({ block: "start" }));
    }).catch(() => {});
  });

  // ------------------------------------------------------------------ .dc-satgallery
  function gallery(host) {
    host.innerHTML = '<div class="dc-loading">Loading the pictures…</div>';
    Promise.all([index(), fetch(root() + "dc/ai.json").then((r) => r.json()), fetch(root() + "dc/pages.json").then((r) => r.ok ? r.json() : {}).catch(() => ({}))]).then(([j, ai, pages]) => {
      const byId = {}; ai.forEach((e) => (byId[e.slug] = e));
      const all = Object.entries(j.campuses || {}).filter(([, c]) => c.frames.length >= 2).map(([id, c]) => Object.assign({ id, e: byId[id] || {} }, c));
      if (!all.length) { host.innerHTML = '<p class="dc-small">The pictures are being gathered and will appear here soon.</p>'; return; }
      const url = (id) => ((pages.site || {})[id]) || "site.html?id=" + encodeURIComponent(id);
      const countries = [...new Set(all.map((c) => c.e.country).filter(Boolean))].sort();
      host.innerHTML = '<form class="dc-filters"><label class="dc-f-q"><span>Search</span><input type="search" name="q" placeholder="Campus, owner or place"></label>' +
        '<label><span>Country</span><select name="cc"><option value="">All</option>' + countries.map((c) => "<option>" + esc(c) + "</option>").join("") + "</select></label>" +
        '<label><span>Sort</span><select name="so"><option value="change">Most changed</option><option value="mw">Most power when finished</option><option value="new">Newest picture</option><option value="name">Name</option></select></label></form>' +
        '<div class="dc-satgrid"></div><p class="dc-small">' + all.length + " campuses with an exact address. " + CREDIT + " Pictures are picked automatically: the clearest day of each year to 2023, then of each half year, checked for cloud over the campus itself; a few may still show haze or seasonal colour. New pictures are added every month" + (j.updated ? " (last " + esc(j.updated) + ")" : "") + ".</p>";
      const f = $("form", host), grid = $(".dc-satgrid", host);
      function draw() {
        const q = f.q.value.trim().toLowerCase(), cc = f.cc.value, so = f.so.value;
        const list = all.filter((c) => (!cc || c.e.country === cc) && (!q || [c.name, c.e.country, c.e.address, ...(c.e.owner || []).map((o) => o.name), ...(c.e.users || []).map((o) => o.name)].join(" ").toLowerCase().includes(q)))
          .sort((a, b) => so === "mw" ? (b.e.power_mw_planned || 0) - (a.e.power_mw_planned || 0) : so === "new" ? b.frames[b.frames.length - 1].date.localeCompare(a.frames[a.frames.length - 1].date) : so === "name" ? a.name.localeCompare(b.name) : (b.change || 0) - (a.change || 0));
        grid.innerHTML = "";
        list.forEach((c) => {
          const card = document.createElement("article");
          card.className = "dc-satcard";
          const owner = ((c.e.owner || [])[0] || {}).name;
          card.appendChild(player(c, { small: true, lazy: true }));
          card.insertAdjacentHTML("beforeend", '<h3><a href="' + esc(url(c.id)) + '#from-space">' + esc(c.name) + "</a></h3><p>" +
            [owner, c.e.country, mw(c.e.power_mw_planned) && mw(c.e.power_mw_planned) + " when finished"].filter(Boolean).map(esc).join(" · ") + "</p>");
          grid.appendChild(card);
        });
        if (!list.length) grid.innerHTML = '<p class="dc-small">No campus matches those filters.</p>';
      }
      f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault());
      draw();
    }).catch(() => { host.innerHTML = '<p class="dc-small">The pictures could not be loaded just now. Please try again in a moment.</p>'; });
  }

  function boot() { $$(".dc-satgallery").forEach(gallery); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
