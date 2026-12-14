/* ===================== ONLY DATA CENTERS: INSIDE A DATA CENTER (styles: cms/inside.css) =====================
   Three hands-on explainers (the CMS strips <svg> from pages, so each is drawn here from HTML and CSS):
     .dc-anatomy   the stages power and heat pass through, from the substation to the GPU and out to the cooling tower; click a
                   stage for a plain-English or an engineer's view
     .dc-failsim   a Tier III/IV-style A/B power path: click any part to fail it and see whether a dual-corded server stays up
     .dc-flow      where 100 MW goes: the losses from the grid to the silicon at a chosen PUE and cooling mode, with water use
   Figures are typical, rounded values for illustration; each site's design differs. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });

  // ---------------------------------------------------------------- anatomy
  const STAGES = [
    ["sub", "power", "Substation", "Where the data center plugs into the grid.", "High-voltage feed (69–500 kV) stepped down by on-site power transformers, often to 13.8–34.5 kV medium voltage; large AI campuses build their own substation, sometimes with two utility feeds."],
    ["swg", "power", "Switchgear & transformers", "Big switches and transformers that split the power up safely around the building.", "Medium-voltage switchgear, then unit transformers down to 400–480 V; automatic transfer switches (ATS) hand the load to generators when the grid fails."],
    ["gen", "power", "Backup generators", "Rows of engines, usually diesel, that start when the grid goes down.", "Typically 2–3 MW diesel gensets in N+1 or 2N, reaching full load in about 10–15 seconds, with fuel on site for 24–48 hours; some newer sites use gas engines, turbines or batteries instead."],
    ["ups", "power", "UPS & batteries", "Batteries that keep everything running for the seconds until the generators take over.", "Uninterruptible power supplies (double-conversion, ~95–97% efficient, or flywheel) bridge the gap with 5–10 minutes of lithium-ion battery; AI racks also add battery shelves to smooth sudden power swings."],
    ["pdu", "power", "Busways & PDUs", "The wiring overhead that delivers power to each row of racks.", "Overhead busways and power distribution units feed each rack from two independent sides (A and B), so one side can fail or be serviced."],
    ["rack", "it", "GPU racks", "The computers: thousands of AI chips packed into cabinets.", "Classic racks draw 5–15 kW; AI racks 40–140 kW (an NVIDIA GB200 NVL72 rack is about 120–130 kW), joined by NVLink inside the rack and InfiniBand or Ethernet fabrics between racks."],
    ["cdu", "cool", "Liquid cooling (CDU)", "Pipes of cool liquid run right onto the hottest chips.", "Direct-to-chip cold plates carry heat to coolant distribution units (CDUs), which pass it to the facility water loop; air handles the rest. Immersion tanks are a rarer alternative."],
    ["chill", "cool", "Chillers & heat exchangers", "Big machines that take the heat out of the water.", "Chillers or dry coolers reject heat from the water loop; in cool weather economizers skip the compressors (free cooling), which is why PUE improves in winter."],
    ["tower", "cool", "Cooling towers or dry coolers", "Where the heat finally leaves, into the outside air.", "Evaporative cooling towers use water to reject heat efficiently; dry coolers use little or no water but more electricity. The choice sets the site's water use (WUE)."],
    ["mmr", "net", "Meet-me room & fibre", "Where the building's network connects to the rest of the internet.", "Carrier fibre enters through diverse paths to the meet-me room, where networks cross-connect; inside, a spine-and-leaf fabric links every server."]];
  function anatomy(host) {
    host.innerHTML = '<div class="dc-an-tabs" role="group" aria-label="View"><button type="button" class="on" data-v="plain" aria-pressed="true">Plain English</button><button type="button" data-v="eng" aria-pressed="false">Engineer view</button></div>' +
      '<ol class="dc-an-flow">' + STAGES.map(([k, kind, name], i) => '<li><button type="button" class="dc-an-st dc-an-' + kind + (i === 0 ? " on" : "") + '" data-i="' + i + '"><span>' + (i + 1) + "</span>" + esc(name) + "</button></li>").join("") + "</ol>" +
      '<div class="dc-an-legend"><span class="power">Power</span><span class="it">Computing</span><span class="cool">Cooling</span><span class="net">Network</span></div>' +
      '<div class="dc-an-card" aria-live="polite"></div>';
    let i = 0, v = "plain";
    const card = $(".dc-an-card", host);
    const show = () => { const s = STAGES[i]; card.className = "dc-an-card dc-an-" + s[1]; card.innerHTML = "<h3>" + (i + 1) + ". " + esc(s[2]) + "</h3><p>" + esc(v === "plain" ? s[3] : s[4]) + "</p>" +
      '<p class="nav"><button type="button" data-step="-1"' + (i ? "" : " disabled") + ">← Back</button><button type=\"button\" data-step=\"1\"" + (i < STAGES.length - 1 ? "" : " disabled") + ">Next stage →</button></p>"; };
    host.addEventListener("click", (e) => {
      const st = e.target.closest(".dc-an-st"), tab = e.target.closest(".dc-an-tabs button"), step = e.target.closest("[data-step]");
      if (st) i = +st.getAttribute("data-i");
      if (step) i = Math.max(0, Math.min(STAGES.length - 1, i + +step.getAttribute("data-step")));
      if (tab) { v = tab.getAttribute("data-v"); host.querySelectorAll(".dc-an-tabs button").forEach((b) => { b.classList.toggle("on", b === tab); b.setAttribute("aria-pressed", String(b === tab)); }); }
      if (st || tab || step) { host.querySelectorAll(".dc-an-st").forEach((b, k) => b.classList.toggle("on", k === i)); show(); }
    });
    show();
  }

  // ---------------------------------------------------------------- failure simulator
  const PARTS = [["ua", "Utility feed A"], ["ub", "Utility feed B"], ["gen", "Generators"], ["upsa", "UPS A"], ["upsb", "UPS B"], ["pdua", "PDU A"], ["pdub", "PDU B"]];
  function failsim(host) {
    const down = new Set();
    host.innerHTML = '<p class="dc-fs-help">Click any part to fail it, then click again to repair it.</p><div class="dc-fs-grid">' +
      '<div class="col"><b class="lab">Side A</b>' + ["ua", "upsa", "pdua"].map((k) => btn(k)).join('<i class="ln a"></i>') + "</div>" +
      '<div class="col mid">' + btn("gen") + '<small>start in ~10–15 s, carrying either side</small></div>' +
      '<div class="col"><b class="lab">Side B</b>' + ["ub", "upsb", "pdub"].map((k) => btn(k)).join('<i class="ln b"></i>') + "</div></div>" +
      '<div class="dc-fs-srv"><div class="srv"><span class="psu a">PSU A</span><b>Dual-corded server</b><span class="psu b">PSU B</span></div></div>' +
      '<div class="dc-fs-status" aria-live="polite"></div><p><button type="button" class="dc-fs-reset">Repair everything</button></p>';
    function btn(k) { return '<button type="button" class="dc-fs-p" data-k="' + k + '" aria-pressed="false">' + esc(PARTS.find((p) => p[0] === k)[1]) + "</button>"; }
    function draw() {
      const ok = (k) => !down.has(k);
      // a side has power when its UPS and PDU work and its utility feed or the generators do (the UPS rides through the start)
      const side = (s) => ok("ups" + s) && ok("pdu" + s) && (ok("u" + s) || ok("gen"));
      const A = side("a"), B = side("b"), up = A || B;
      host.querySelectorAll(".dc-fs-p").forEach((b) => { const d = down.has(b.getAttribute("data-k")); b.classList.toggle("down", d); b.setAttribute("aria-pressed", String(d)); });
      host.querySelector(".psu.a").classList.toggle("off", !A); host.querySelector(".psu.b").classList.toggle("off", !B);
      host.querySelectorAll(".ln.a").forEach((l) => l.classList.toggle("off", !A)); host.querySelectorAll(".ln.b").forEach((l) => l.classList.toggle("off", !B));
      const srv = host.querySelector(".srv"); srv.classList.toggle("dead", !up); srv.classList.toggle("warn", up && !(A && B));
      let why;
      if (!down.size) why = "Everything works: both power supplies in the server are fed, each able to carry it alone.";
      else if (!up) why = "Outage. Both sides have lost power, so the server is down. This is why critical sites avoid any single point that can take out both A and B.";
      else if (A && B) why = (down.has("ua") || down.has("ub")) && !down.has("gen") ? "Still fully protected. When a utility feed fails, that side’s UPS batteries carry the load for the seconds it takes the generators to start, then the generators take over." : "Still fully protected on both sides.";
      else why = "Running on one side only. The server stays up on its other power supply with no interruption, but there is no spare left: the next failure on that side would take it down. In a Tier III or IV site, staff would fix the failed part without shutting anything down.";
      host.querySelector(".dc-fs-status").className = "dc-fs-status " + (!up ? "dead" : A && B ? "ok" : "warn");
      host.querySelector(".dc-fs-status").innerHTML = "<b>" + (!up ? "Server down" : A && B ? "Server up, both sides fed" : "Server up on one side") + "</b>" + esc(why);
    }
    host.addEventListener("click", (e) => {
      const b = e.target.closest(".dc-fs-p"); if (b) { const k = b.getAttribute("data-k"); down.has(k) ? down.delete(k) : down.add(k); draw(); }
      if (e.target.closest(".dc-fs-reset")) { down.clear(); draw(); }
    });
    draw();
  }

  // ---------------------------------------------------------------- where the power goes
  const MODES = { free: ["Free air cooling (economizer)", 1.15, 0.2], evap: ["Evaporative assist", 1.25, 1.6], chill: ["Mechanical chillers, air-cooled", 1.45, 0.05], liquid: ["Direct-to-chip liquid + dry coolers", 1.12, 0.1] };
  function flow(host) {
    host.innerHTML = '<form class="dc-fl-form"><label><span>Power from the grid</span><select name="mw"><option value="10">10 MW (enterprise)</option><option value="100" selected>100 MW (hyperscale)</option><option value="1000">1,000 MW (AI gigawatt campus)</option></select></label>' +
      '<label><span>Cooling</span><select name="mode">' + Object.entries(MODES).map(([k, m]) => '<option value="' + k + '"' + (k === "evap" ? " selected" : "") + ">" + m[0] + "</option>").join("") + "</select></label></form>" +
      '<div class="dc-fl-bar" role="img"></div><div class="dc-fl-legend"></div><div class="dc-fl-out"></div>';
    const f = $("form", host);
    function draw() {
      const total = +f.mw.value, [name, pue, wue] = MODES[f.mode.value];
      const it = total / pue, facility = total - it;   // what reaches the IT equipment, and what the building itself uses
      const xfmr = total * 0.01, ups = it * 0.04, cooling = Math.max(0, facility - xfmr - ups - total * 0.01), light = total * 0.01;
      const psu = it * 0.06, fans = it * 0.04, chips = it - psu - fans;
      const parts = [["Cooling", cooling, "#38A3FF"], ["Transformers", xfmr, "#94A3B8"], ["UPS losses", ups, "#64748B"], ["Lights & offices", light, "#CBD5E1"], ["Server power supplies", psu, "#F59E0B"], ["Server fans", fans, "#FBBF24"], ["Chips, memory & network", chips, "#0068E8"]];
      host.querySelector(".dc-fl-bar").setAttribute("aria-label", "Where " + fmt(total) + " MW goes");
      host.querySelector(".dc-fl-bar").innerHTML = parts.map(([n, v, c]) => '<i style="width:' + (v / total * 100).toFixed(2) + "%;background:" + c + '" title="' + n + " " + fmt(v, 1) + ' MW"></i>').join("");
      host.querySelector(".dc-fl-legend").innerHTML = parts.map(([n, v, c]) => '<span><i style="background:' + c + '"></i>' + n + " <b>" + fmt(v, total < 50 ? 2 : 1) + " MW</b> (" + fmt(v / total * 100, 1) + "%)</span>").join("");
      const water = it * 1000 * wue;   // litres an hour: WUE (L/kWh of IT energy) x IT kW
      host.querySelector(".dc-fl-out").innerHTML = '<div class="dc-c-out"><div><b>' + fmt(pue, 2) + "</b>PUE: total power ÷ IT power</div><div><b>" + fmt(chips / total * 100, 0) + "%</b>of the grid power reaches the chips, memory and network</div>" +
        "<div><b>" + fmt(water * 24 / 3.78541, 0) + "</b>gallons of water a day on site (WUE " + fmt(wue, 2) + " L/kWh)</div><div><b>" + fmt(total, 0) + " MW</b>all of it ends as heat, carried away by the cooling</div></div>" +
        '<p class="dc-small">Illustrative, typical values: transformers ~1%, double-conversion UPS ~4% of IT power, server power supplies ~6% and fans ~4%; PUE and on-site water use (WUE) for ' + esc(name.toLowerCase()) + " are typical of new sites, and real sites vary with design and weather. Water used at the power plants is not counted.</p>";
    }
    f.addEventListener("input", draw); f.addEventListener("submit", (e) => e.preventDefault()); draw();
  }

  function boot() { document.querySelectorAll(".dc-anatomy").forEach(anatomy); document.querySelectorAll(".dc-failsim").forEach(failsim); document.querySelectorAll(".dc-flow").forEach(flow); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
