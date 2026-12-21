/* ===================== ONLY DATA CENTERS: FACILITY PROFILES (styles: cms/facility.css) =====================
   The interactive parts of every site's page (the page itself is drawn by dc.js, record()):
     · a sticky menu of the page's sections, built from its headings once the other blocks have added theirs
     · the site's outline and edit history, read live from OpenStreetMap (api.openstreetmap.org) for its mapped elements
     · map tools: map or satellite picture (USGS orthoimagery in the U.S., public domain; elsewhere Sentinel-2 cloudless 2016
       by EOX, CC BY 4.0), a distance ruler, full screen
     · the energy calculator under "Power and energy": published figures where Epoch AI has them, the visitor's own otherwise
     · "Download report (PDF)": the browser's print dialog with a print layout, so the page saves as a clean PDF
   Every estimate says it is one; nothing here fills a gap with a guess. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const T = (s) => (window.dcT ? window.dcT(s) : s);
  const OSM = "https://api.openstreetmap.org/api/0.6/";
  const KIND = { n: "node", w: "way", r: "relation" };
  const day = (iso) => new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  // the section menu sits just under the site's header when that header stays on screen
  function stickTop() {
    const hd = document.querySelector("header.top, .tc-header"); if (!hd) return;
    const pos = getComputedStyle(hd).position, h = /sticky|fixed/.test(pos) ? Math.round(hd.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty("--fp-top", h + "px");
  }
  window.addEventListener("resize", () => stickTop());

  // ---------------------------------------------------------------- the sticky section menu
  const SHORT = [[/^Specifications/, "Specifications"], [/^Location/, "Location & map"], [/^Power and energy/, "Power & energy"], [/^Why here/, "Why here"],
    [/^Seen from space/, "From space"], [/^(How it was built|Record history)/, "Timeline"], [/^Ownership/, "Ownership"], [/^In the news/, "News"], [/^Sources/, "Sources"], [/^Suggest a correction/, "Correction"]];
  function nav(host) {
    let bar = $(".fp-nav", host);
    const hs = $$(":scope > h2, :scope > section > h2", host).filter((h) => !h.closest(".dc-cc"));
    const items = [["overview", "Overview"]];
    hs.forEach((h) => {
      const m = SHORT.find(([re]) => re.test(h.textContent.trim())); if (!m) return;
      if (!h.id) h.id = m[1].toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "");
      if (!items.some((x) => x[0] === h.id)) items.push([h.id, m[1]]);
    });
    if (!bar) { bar = document.createElement("nav"); bar.className = "fp-nav"; bar.setAttribute("aria-label", "Sections of this page"); const t = $(".fp-tiles", host); (t || $(".fp-hero", host)).after(bar); }
    bar.innerHTML = '<div class="fp-nav-in">' + items.map(([id, t]) => '<a href="#' + id + '" data-id="' + id + '">' + esc(T(t)) + "</a>").join("") + "</div>";
    if (window.IntersectionObserver) {
      if (bar._io) bar._io.disconnect();
      const io = new IntersectionObserver((ents) => {
        ents.forEach((en) => { if (en.isIntersecting) $$("a", bar).forEach((a) => a.classList.toggle("on", a.dataset.id === en.target.id)); });
      }, { rootMargin: "-20% 0px -70% 0px" });
      items.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
      bar._io = io;
    }
  }

  // ---------------------------------------------------------------- OpenStreetMap: history and outline
  const J = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
  function history(host, s) {
    const ids = (s.osm || []).slice(0, 4); if (!ids.length) return;
    Promise.all(ids.map((o) => J(OSM + KIND[o[0]] + "/" + o.slice(1) + "/history.json").catch(() => null))).then((hs) => {
      const vers = hs.filter(Boolean).flatMap((h) => h.elements || []);
      if (!vers.length) return;
      const ts = vers.map((v) => v.timestamp).sort(), first = ts[0], last = ts[ts.length - 1];
      const ed = $(".fp-osm-edit", host); if (ed) { ed.hidden = false; $("b", ed).textContent = day(last); }
      const fr = $(".fp-osm-first", host); if (fr) { fr.hidden = false; $("b", fr).textContent = day(first); }
      const hist = $(".fp-history", host);
      if (hist) {
        const li = (d, t) => "<li><time>" + esc(d) + "</time><p>" + t + "</p></li>";
        hist.insertAdjacentHTML("beforeend", li(first.slice(0, 10), "First mapped in OpenStreetMap.") +
          (last.slice(0, 10) !== first.slice(0, 10) ? li(last.slice(0, 10), "Last edited in OpenStreetMap (" + fmt(vers.length) + (vers.length === 1 ? " version" : " versions") + " in all).") : ""));
        const items = $$("li", hist).sort((a, b) => $("time", a).textContent.localeCompare($("time", b).textContent));
        items.forEach((x) => hist.appendChild(x));
      }
      document.dispatchEvent(new CustomEvent("dc:translate"));
    });
  }
  function outline(L, map, s) {
    const ids = (s.osm || []).filter((o) => o[0] !== "n").slice(0, 8); if (!ids.length) return;
    const g = L.featureGroup().addTo(map);
    Promise.all(ids.map((o) => J(OSM + KIND[o[0]] + "/" + o.slice(1) + "/full.json").then((j) => {
      const nodes = {}; (j.elements || []).forEach((x) => { if (x.type === "node") nodes[x.id] = [x.lat, x.lon]; });
      const ways = (j.elements || []).filter((x) => x.type === "way");
      const rel = (j.elements || []).find((x) => x.type === "relation");
      const inner = new Set(rel ? rel.members.filter((m) => m.type === "way" && m.role === "inner").map((m) => m.ref) : []);
      ways.forEach((w) => { const ll = (w.nodes || []).map((n) => nodes[n]).filter(Boolean); if (ll.length > 2)
        L.polygon(ll, { color: "#0068E8", weight: 2.5, fillColor: "#38A3FF", fillOpacity: inner.has(w.id) ? 0 : 0.18, dashArray: inner.has(w.id) ? "4 4" : null, interactive: false }).addTo(g); });
    }).catch(() => null))).then(() => {
      if (g.getLayers().length) { const b = g.getBounds(); if (b.isValid() && !map.getBounds().contains(b)) map.fitBounds(b.pad(0.3), { maxZoom: 17 }); }
    });
  }

  // ---------------------------------------------------------------- map tools
  function tools(L, map, r, host) {
    const wrap = $(".fp-mapwrap", host); if (!wrap || $(".fp-maptools", wrap)) return;
    const street = (() => { let t = null; map.eachLayer((l) => { if (l instanceof L.TileLayer) t = l; }); return t; })();
    const sat = r.cc === "US" ? L.tileLayer("https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, maxNativeZoom: 16,
      attribution: 'Imagery: <a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noopener">USGS The National Map</a> (public domain)' })
      : L.tileLayer("https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg", { maxZoom: 19, maxNativeZoom: 15,
        attribution: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless 2016</a> by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0' });
    const bar = document.createElement("div"); bar.className = "fp-maptools";
    bar.innerHTML = '<div class="fp-seg" role="group" aria-label="Map style"><button type="button" data-v="map" class="on">Map</button><button type="button" data-v="sat">Satellite</button></div>' +
      '<button type="button" data-a="measure" aria-pressed="false">Measure distance</button><button type="button" data-a="full">Full screen</button><span class="fp-measure" aria-live="polite"></span>';
    wrap.prepend(bar);
    const note = document.createElement("p"); note.className = "fp-satnote dc-small"; note.hidden = true;
    note.innerHTML = r.cc === "US" ? "Satellite: USGS aerial imagery (public domain), sharp to about 1 m." :
      'Satellite: Sentinel-2 at 10 m a pixel (2016), the sharpest free picture we can show outside the U.S. For a closer look, <a href="https://www.google.com/maps/@' + r.lat + "," + r.lon + ',600m/data=!3m1!1e3" target="_blank" rel="noopener">open Google satellite view</a>.';
    wrap.after(note);
    const out = $(".fp-measure", bar);
    let measuring = false, pts = [], ml = L.layerGroup().addTo(map);
    function drawMeasure() {
      ml.clearLayers();
      pts.forEach((p) => L.circleMarker(p, { radius: 5, color: "#fff", weight: 2, fillColor: "#DC2626", fillOpacity: 1 }).addTo(ml));
      if (pts.length > 1) {
        L.polyline(pts, { color: "#DC2626", weight: 3, dashArray: "6 6" }).addTo(ml);
        let m = 0; for (let i = 1; i < pts.length; i++) m += map.distance(pts[i - 1], pts[i]);
        out.textContent = (m < 1000 ? fmt(m) + " m" : fmt(m / 1000, 2) + " km") + " (" + (m < 1609 ? fmt(m * 3.281) + " ft" : fmt(m / 1609.34, 2) + " mi") + ")";
      } else out.textContent = measuring ? T("Click on the map to measure") : "";
    }
    map.on("click", (ev) => { if (!measuring) return; pts.push(ev.latlng); drawMeasure(); });
    bar.addEventListener("click", (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.v) {
        $$(".fp-seg button", bar).forEach((x) => x.classList.toggle("on", x === b));
        if (b.dataset.v === "sat") { if (street) map.removeLayer(street); sat.addTo(map); sat.bringToBack(); }
        else { map.removeLayer(sat); if (street) { street.addTo(map); street.bringToBack(); } }
        note.hidden = b.dataset.v !== "sat";
      }
      if (b.dataset.a === "measure") {
        measuring = !measuring; b.setAttribute("aria-pressed", measuring ? "true" : "false"); b.classList.toggle("on", measuring);
        wrap.classList.toggle("measuring", measuring); if (!measuring) pts = []; drawMeasure();
      }
      if (b.dataset.a === "full") {
        const el = wrap;
        if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.toggle("fp-fake-full"));
        else el.classList.toggle("fp-fake-full");
        setTimeout(() => map.invalidateSize(), 250);
      }
    });
    document.addEventListener("fullscreenchange", () => { $('[data-a="full"]', bar).textContent = T(document.fullscreenElement ? "Exit full screen" : "Full screen"); setTimeout(() => map.invalidateSize(), 250); });
    map.scrollWheelZoom.disable();
    $(".fp-map", host).addEventListener("click", () => map.scrollWheelZoom.enable(), { once: true });
  }

  // ---------------------------------------------------------------- the energy calculator
  function calc(box) {
    const mode = box.dataset.known, co2 = parseFloat(box.dataset.co2);
    const lead = mode === "it" || mode === "1" ? "Starts from Epoch AI's estimate of this site's IT power. Change any number. Every result below is an estimate, not a measurement."
      : mode === "fac" ? "Starts from Epoch AI's estimate of facility power, which includes cooling, not the servers alone. Change any number. Every result below is an estimate, not a measurement."
      : "This site's power is not in these sources, so these start from an example. Put in your own figures. Every result below is an estimate, not a measurement.";
    box.innerHTML = '<h3>' + T("Estimate the energy bill") + '</h3><p class="dc-small">' + lead + "</p>" +
      '<form class="fp-cform"><label><span>IT load (MW)</span><input type="number" name="it" min="0.1" max="10000" step="0.1" value="' + box.dataset.it + '"></label>' +
      '<label><span>Average use (%)</span><input type="number" name="u" min="5" max="100" step="1" value="80"></label>' +
      '<label><span>PUE</span><input type="number" name="pue" min="1.02" max="3" step="0.01" value="1.3"></label>' +
      '<label><span>¢ per kWh</span><input type="number" name="p" min="1" max="60" step="0.1" value="' + box.dataset.price + '"></label></form><div class="fp-cout"></div>' +
      '<p class="dc-small">Price: ' + "the area's average industrial price where we have it (U.S. Energy Information Administration), otherwise 8¢. " +
      (co2 ? "CO₂: the country's average grid intensity (Ember via Our World in Data). " : "") + "No demand charges, taxes or supply contracts.</p>";
    const f = $("form", box), o = $(".fp-cout", box);
    const draw = () => {
      const it = +f.it.value * f.u.value / 100, tot = it * f.pue.value, mwh = tot * 8760, cost = mwh * 1000 * f.p.value / 100;
      const money = (v) => "$" + (v >= 1e9 ? fmt(v / 1e9, 2) + " billion" : v >= 1e6 ? fmt(v / 1e6, 1) + " million" : fmt(v));
      const c = (v, k) => "<div><b>" + v + "</b><span>" + k + "</span></div>";
      o.innerHTML = c(fmt(tot, 1) + " MW", "average draw from the grid") + c((mwh >= 1e6 ? fmt(mwh / 1e6, 2) + " TWh" : fmt(mwh / 1000, 1) + " GWh"), "a year") +
        c(money(cost), "power bill a year") + c(fmt(mwh * 1000 / 10500), "U.S. homes use as much a year") + (co2 ? c(fmt(mwh * co2 / 1000) + " t", "of CO₂ a year at the grid average") : "");
      document.dispatchEvent(new CustomEvent("dc:translate"));
    };
    f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault()); draw();
  }

  // ---------------------------------------------------------------- the report
  function printBtn(host, r) {
    const b = $(".fp-print", host); if (!b) return;
    b.addEventListener("click", () => {
      const t = document.title; document.title = r.name + " · Facility report · Only Data Centers";
      document.body.classList.add("fp-printing");
      $$("details", host).forEach((d) => { d.dataset.wasOpen = d.open ? "1" : ""; d.open = true; });
      setTimeout(() => { window.print(); setTimeout(() => { document.title = t; document.body.classList.remove("fp-printing"); $$("details", host).forEach((d) => (d.open = !!d.dataset.wasOpen)); }, 500); }, 200);
    });
  }

  // The contact form does not read the query string itself. A correction link from a record
  // carries subject, name and record, and this fills the empty subject and message.
  function prefillContact() {
    const q = new URLSearchParams(location.search);
    const subject = q.get("subject"), record = q.get("record"), name = q.get("name");
    if (!subject && !record && !name) return;
    const form = document.querySelector("form.tw-form"); if (!form) return;
    const sub = form.querySelector('[name="f_subject"]');
    const msg = form.querySelector('[name="f_message"]');
    if (sub && subject && !sub.value) sub.value = subject.slice(0, 300);
    if (msg && !msg.value) {
      const lines = ["Suggest a correction"];
      if (name) lines.push("Record: " + name);
      if (record) lines.push("Id: " + record);
      lines.push("", "What should change:", "");
      msg.value = lines.join("\n");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", prefillContact);
  else prefillContact();

  document.addEventListener("dc:record", (ev) => {
    const { r, s, host } = ev.detail;
    if (!$(".fp-hero", host)) return;
    $$(".fp-calc", host).forEach(calc);
    printBtn(host, r);
    history(host, s);
    // the other blocks add their sections when they are ready: rebuild the menu as they arrive
    stickTop(); nav(host); let t = 0;
    const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => nav(host), 300); });
    mo.observe(host, { childList: true });
    setTimeout(() => mo.disconnect(), 15000);
  });
  document.addEventListener("dc:recordmap", (ev) => {
    const { r, s, host, map, L } = ev.detail;
    tools(L, map, r, host);
    outline(L, map, s);
  });
})();
