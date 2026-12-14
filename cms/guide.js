/* ===================== ONLY DATA CENTERS: FIELD GUIDE, RACKS, NOISE, HEAT REUSE, THE CLOUD WALK (styles: cms/guide.css) =====================
   .dc-fieldguide  cards for the equipment you can see from the road, each with a line drawing (SVG is drawn here because the
                   CMS strips it from page HTML)
   .dc-racks       a 2010 web server rack beside a 2026 liquid-cooled AI rack, drawn to the same scale, with the numbers
   .dc-noise       how sound from generators, coolers and transformers falls off with distance, against everyday sounds
   .dc-heatreuse   places where data center heat warms homes, pools and fish farms
   .dc-cloudwalk   one photo upload, step by step from the phone to flash storage, with the milliseconds adding up */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const svg = (w, h, body) => '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + "</svg>";
  const search = (q) => "https://duckduckgo.com/?q=" + encodeURIComponent(q);

  // ------------------------------------------------------------------ field guide
  const ART = {
    tower: svg(200, 120, '<path d="M30 110V55h140v55"/><path d="M30 55l10-15h120l10 15"/><ellipse cx="70" cy="40" rx="22" ry="5"/><ellipse cx="130" cy="40" rx="22" ry="5"/>' +
      '<path d="M50 70h100M50 82h100M50 94h100" stroke-width="1.2"/><path class="plume" d="M62 30c-8-8 4-14-2-22M74 30c6-9-4-13 4-22M122 30c-8-8 4-14-2-22M134 30c6-9-4-13 4-22" stroke-width="1.6"/>'),
    dry: svg(200, 120, '<path d="M15 100h170M25 100V60h150v40"/><path d="M25 60l15-12h120l15 12"/>' + [45, 80, 115, 150].map((x) => '<circle cx="' + (x + 5) + '" cy="54" r="11"/><path d="M' + (x - 2) + " 54h14M" + (x + 5) + ' 47v14" stroke-width="1.2"/>').join("") +
      '<path d="M35 72v20M50 72v20M65 72v20M80 72v20M95 72v20M110 72v20M125 72v20M140 72v20M155 72v20M165 72v20" stroke-width="1"/><path d="M40 100v10M160 100v10"/>'),
    gen: svg(200, 120, '<rect x="20" y="50" width="160" height="55" rx="3"/><path d="M20 105h160M28 112h144"/><path d="M150 50V22h12v28"/><path d="M146 22h20" stroke-width="2.4"/>' +
      '<path d="M35 62v30M45 62v30M55 62v30M65 62v30M75 62v30" stroke-width="1"/><rect x="95" y="62" width="40" height="30" rx="2"/><path d="M115 62v30"/><path d="M156 18c-3-5 3-8 0-13" stroke-width="1.4"/>'),
    sub: svg(200, 120, '<path d="M20 110h160"/><path d="M40 110V35M40 35l-14 10M40 35l14 10M40 50l-12 8M40 50l12 8M26 45h28M28 58h24"/><path d="M160 110V35M160 35l-14 10M160 35l14 10M146 45h28"/>' +
      '<rect x="75" y="70" width="50" height="40" rx="2"/><path d="M80 70V58M95 70V55M110 70V55M120 70V58"/><path d="M75 82h-8v14h8M125 82h8v14h-8" stroke-width="1.3"/><path d="M0 30h40M54 45c30 0 40 10 46 13M146 45c-25 0-36 8-42 13M174 45h26" stroke-width="1"/>'),
    vault: svg(200, 120, '<path d="M10 70h180"/><path d="M10 70l20 40h140l20-40" stroke-width="1"/><rect x="60" y="56" width="80" height="14" rx="2"/><path d="M70 63h60" stroke-width="1.2"/>' +
      '<path d="M20 98c40-6 120-6 160 0" stroke-dasharray="4 4"/><path d="M100 70v26"/><path d="M160 30v40M160 30h22v12h-22" stroke-width="1.4"/><text x="166" y="40" font-size="8" fill="currentColor" stroke="none">FIBER</text>'),
    fence: svg(200, 120, '<path d="M10 105h180"/>' + [20, 50, 80, 110, 140, 170].map((x) => '<path d="M' + x + ' 105V40"/>').join("") + '<path d="M20 50h150M20 75h150M20 95h150" stroke-width="1"/>' +
      '<path d="M15 40c5-6 10 6 15 0s10 6 15 0 10 6 15 0 10 6 15 0 10 6 15 0 10 6 15 0 10 6 15 0 10 6 15 0 10 6 15 0 10 6 15 0" stroke-width="1.2"/><rect x="40" y="96" width="26" height="9" rx="2" fill="currentColor" stroke="none" opacity=".25"/><rect x="120" y="96" width="26" height="9" rx="2" fill="currentColor" stroke="none" opacity=".25"/>') };
  const GEAR = [
    ["tower", "Evaporative cooling towers", "Boxy units with big fans on top, often in a row beside the building. In cold weather they can wear a white plume.",
      "Warm water from the building trickles over packing inside while fans pull air through; a little of it evaporates, which carries the heat away. They use far less electricity than chillers alone, but they use water.",
      "That white plume is not smoke. It is water vapour condensing in cold air, the same thing as your breath on a winter morning, and it vanishes within a few metres."],
    ["dry", "Closed-loop dry coolers", "Long, low rows of large horizontal fans, on the roof or on pads beside the building, with no plume at all.",
      "Coolant runs in a sealed loop through finned coils, like a car radiator, and the fans blow outside air across them. They use little or no water, so they are the choice where water is scarce; on hot days they need more electricity or help from chillers.",
      "Quiet in winter, busiest in summer: they work hardest on the hottest afternoons."],
    ["gen", "Backup generators in acoustic enclosures", "Rows of container-sized boxes with exhaust stacks, often with fuel tanks underneath and silencers on top.",
      "If the grid fails, batteries carry the load for the few seconds it takes these engines (mostly diesel, some gas) to start and take over. Large sites have dozens.",
      "You will mostly hear them during short routine tests, often monthly, usually on weekdays in daytime; permits limit how many hours a year they may run outside emergencies."],
    ["sub", "A dedicated substation", "A fenced yard of steel frames, insulators and large transformers, with high-voltage lines (often 138 kV, 230 kV or 345 kV) coming in.",
      "It steps transmission-line voltage down to the medium voltage (such as 34.5 kV or 13.8 kV) that runs to the buildings. Big campuses get their own, sometimes several, and new transmission lines to reach them.",
      "The steady hum is the transformers' cores vibrating at twice the grid frequency (120 Hz in North America)."],
    ["vault", "Carrier vaults and fibre manholes", "Small concrete lids and handholes along the road or at the edge of the site, sometimes stamped with a carrier's name, often with bright marker posts.",
      "Underground ducts bring fibre from several network carriers into the building's meet-me room. Good sites have at least two entrances on opposite sides, so one backhoe cannot cut them off.",
      "Orange or white posts saying “fiber optic cable” mark the route: call 811 before you dig."],
    ["fence", "The security perimeter", "Tall anti-climb fences, crash-rated barriers and bollards, a guard house, cameras and a long empty strip between the fence and the building.",
      "Inside, getting to a server usually means several layers: gate, lobby, badge and biometric doors, and a cage or locked rack.",
      "The empty strip is deliberate: clear sight lines and distance from the road."]];
  function fieldguide(host) {
    host.innerHTML = '<div class="dc-fg-grid">' + GEAR.map(([k, t, spot, what, note]) =>
      '<article class="dc-fg-card"><div class="dc-fg-art">' + ART[k] + "</div><h3>" + esc(t) + "</h3>" +
      "<dl><div><dt>How to spot it</dt><dd>" + esc(spot) + "</dd></div><div><dt>What it does</dt><dd>" + esc(what) + "</dd></div></dl>" +
      '<p class="dc-fg-note">' + esc(note) + "</p></article>").join("") + "</div>";
  }

  // ------------------------------------------------------------------ racks then and now
  function rackSvg(kind) {
    const u = 6, top = 20, x0 = 30, w = 110, n = 42;
    let b = '<rect x="' + x0 + '" y="' + top + '" width="' + w + '" height="' + n * u + '" rx="3" stroke-width="2.5"/>';
    if (kind === "old") {
      for (let i = 0; i < n; i++) {
        const y = top + i * u;
        if (i < 2 || (i >= 20 && i < 22)) { b += '<rect x="' + (x0 + 4) + '" y="' + (y + 1) + '" width="' + (w - 8) + '" height="' + (u - 2) + '" fill="#CBD5E1" stroke="none"/>'; continue; }
        if (i % 2) continue;
        b += '<rect x="' + (x0 + 4) + '" y="' + (y + 1) + '" width="' + (w - 8) + '" height="' + (u * 2 - 2) + '" rx="1" stroke-width="1" fill="#F1F5F9"/><circle cx="' + (x0 + 12) + '" cy="' + (y + u) + '" r="1.4" fill="#22C55E" stroke="none"/>';
      }
      b += '<path d="M10 ' + (top + 120) + 'h14M10 ' + (top + 160) + 'h14M10 ' + (top + 200) + 'h14" stroke="#0068E8" stroke-width="2"/><path d="M18 ' + (top + 116) + 'l6 4-6 4M18 ' + (top + 156) + 'l6 4-6 4M18 ' + (top + 196) + 'l6 4-6 4" stroke="#0068E8" stroke-width="1.6"/>' +
        '<path d="M146 ' + (top + 120) + 'h14M146 ' + (top + 160) + 'h14M146 ' + (top + 200) + 'h14" stroke="#DC2626" stroke-width="2"/><path d="M154 ' + (top + 116) + 'l6 4-6 4M154 ' + (top + 156) + 'l6 4-6 4M154 ' + (top + 196) + 'l6 4-6 4" stroke="#DC2626" stroke-width="1.6"/>';
    } else {
      for (let i = 0; i < n; i++) {
        const y = top + i * u;
        if (i >= 18 && i < 24) { b += '<rect x="' + (x0 + 4) + '" y="' + (y + 0.5) + '" width="' + (w - 8) + '" height="' + (u - 1) + '" fill="#334155" stroke="none"/>'; continue; }
        if (i < 2 || i >= 40) { b += '<rect x="' + (x0 + 4) + '" y="' + (y + 0.5) + '" width="' + (w - 8) + '" height="' + (u - 1) + '" fill="#94A3B8" stroke="none"/>'; continue; }
        b += '<rect x="' + (x0 + 4) + '" y="' + (y + 0.5) + '" width="' + (w - 8) + '" height="' + (u - 1) + '" rx="1" stroke-width=".8" fill="#0D1B2A"/><rect x="' + (x0 + 60) + '" y="' + (y + 2) + '" width="30" height="' + (u - 4) + '" fill="#0068E8" stroke="none" opacity=".85"/>';
      }
      b += '<path d="M' + (x0 + w + 6) + " " + (top + 4) + "v" + (n * u - 8) + '" stroke="#0068E8" stroke-width="4"/><path d="M' + (x0 + w + 14) + " " + (top + 4) + "v" + (n * u - 8) + '" stroke="#DC2626" stroke-width="4"/>' +
        '<path d="M' + (x0 + w + 6) + " " + (top + n * u) + "v18M" + (x0 + w + 14) + " " + (top + n * u) + 'v18" stroke-width="3" stroke="#64748B"/>';
    }
    b += '<path d="M' + x0 + " " + (top + n * u) + "v10M" + (x0 + w) + " " + (top + n * u) + 'v10"/>';
    return svg(180, top + n * u + 30, b);
  }
  const RACKS = [
    ["2010: a general-purpose web server rack", "old", [["Power", "about 5–8 kW", 6.5], ["Inside", "20 or so 1U and 2U servers with two CPUs each, plus network switches"], ["Cooling", "air: cold air from a raised floor in the front, fans push hot air out the back"], ["Weight", "around half a tonne"], ["Like", "the average draw of about 5 U.S. homes"]]],
    ["2026: a liquid-cooled AI rack", "new", [["Power", "about 120–140 kW", 130], ["Inside", "72 GPUs and 36 CPUs on compute trays, joined by copper switch trays into one giant accelerator (NVIDIA GB200 NVL72 class)"], ["Cooling", "direct-to-chip cold plates on every GPU and CPU, fed by coolant manifolds; rear-door heat exchangers or room air catch the rest"], ["Weight", "about 1.4 tonnes"], ["Like", "the average draw of about 105 U.S. homes"]]]];
  function racks(host) {
    host.innerHTML = '<div class="dc-rk-grid">' + RACKS.map(([t, k, rows]) => '<figure class="dc-rk ' + k + '"><div class="dc-rk-art">' + rackSvg(k) + "</div><figcaption><h3>" + esc(t) + "</h3>" +
      '<div class="dc-rk-bar"><i style="width:' + Math.max(4, rows[0][2] / 140 * 100) + '%"></i></div>' +
      "<dl>" + rows.map(([a, b]) => "<div><dt>" + esc(a) + "</dt><dd>" + esc(b) + "</dd></div>").join("") + "</dl></figcaption></figure>").join("") + "</div>" +
      '<p class="dc-rk-sum">Same 42-unit cabinet, about <b>20 times</b> the power: 2010\'s whole row of racks now fits in one, and moving that much heat is why AI data halls are switching from air to liquid. The blue and red lines are the cold supply and warm return of the coolant.</p>';
  }

  // ------------------------------------------------------------------ noise
  const SOURCES = { gen: ["A backup generator during a test, in an acoustic enclosure", 75, 7, 1], cool: ["A large dry cooler or air-cooled chiller", 70, 10, 20], xfmr: ["A large substation transformer", 62, 10, 2] };
  const EVERY = [[20, "Rustling leaves"], [30, "A quiet bedroom at night"], [40, "A quiet library; a refrigerator"], [50, "Light traffic far away; a quiet office"],
    [60, "Normal conversation; a home AC unit from 3 m (10 ft)"], [70, "A busy highway from 15 m (50 ft)"], [80, "A garbage disposal; a loud truck passing"], [90, "A lawn mower at the handle"]];
  function noise(host) {
    host.innerHTML = '<div class="dc-nz-ctl"><label>Source<select data-k="src">' + Object.entries(SOURCES).map(([k, s]) => '<option value="' + k + '">' + esc(s[0]) + "</option>").join("") + "</select></label>" +
      '<label>How many <b data-o="n"></b><input type="range" data-k="n" min="1" max="60" value="1"></label>' +
      '<label>Distance <b data-o="d"></b><input type="range" data-k="d" min="0" max="1000" value="350"></label></div>' +
      '<div class="dc-nz-out"><div class="dc-nz-big"><b data-o="db"></b><span>dB(A), estimated, at that distance</span></div><div class="dc-nz-scale"></div></div>' +
      '<p class="dc-nz-low"></p>' +
      '<p class="dc-nz-note">Estimate for open, flat ground: sound spreads out and falls about 6 dB each time the distance doubles, and the air soaks up a little more over long distances. Walls, berms, buildings, trees and hills take off more; wind toward you and night-time temperature inversions can carry sound further. Levels add up: 10 identical sources are 10 dB louder than one. Many local noise rules limit sound at a home\'s property line to around 50–60 dB(A) by day and 45–55 dB(A) at night; check your own town\'s ordinance.</p>';
    const S = { src: "gen", n: 1, d: 350 };
    const dist = (v) => 15 * Math.pow(3200 / 15, v / 1000); // 15 m to 3.2 km, logarithmic
    function draw() {
      const [, L0, d0, ] = SOURCES[S.src], d = dist(S.d);
      const level = L0 - 20 * Math.log10(d / d0) - 0.005 * Math.max(0, d - d0) + 10 * Math.log10(S.n);
      const lowExtra = (0.005 - 0.0002) * Math.max(0, d - d0);
      host.querySelector('[data-o="n"]').textContent = S.n;
      host.querySelector('[data-o="d"]').textContent = fmt(d) + " m (" + (d < 1609 ? fmt(d * 3.281, 0) + " ft" : fmt(d / 1609.34, 1) + " miles") + ")";
      host.querySelector('[data-o="db"]').textContent = level < 10 ? "under 10" : fmt(level);
      host.querySelector(".dc-nz-scale").innerHTML = EVERY.map(([v, t]) => '<div class="' + (Math.abs(level - v) < 5 ? "on" : "") + '"><b>' + v + "</b><span>" + esc(t) + "</span></div>").join("");
      host.querySelector(".dc-nz-low").innerHTML = "<b>Why the low hum carries:</b> the air absorbs high-pitched sound much faster than low rumble, so at this distance the low-frequency part of the noise has lost about <b>" + fmt(lowExtra, 1) +
        " dB less</b> than the rest. dB(A) under-counts low sound, and low hum also passes through walls and windows more easily, which is why neighbours notice a drone even when the A-weighted number looks small.";
    }
    host.querySelectorAll("[data-k]").forEach((i) => i.addEventListener("input", () => {
      S[i.dataset.k] = i.tagName === "SELECT" ? i.value : +i.value;
      if (i.tagName === "SELECT") { S.n = SOURCES[S.src][3]; host.querySelector('input[data-k="n"]').value = S.n; }
      draw();
    }));
    draw();
  }

  // ------------------------------------------------------------------ heat reuse
  const REUSE = [
    ["Odense, Denmark", "District heating", "Running", "Meta's data center feeds heat pumps that pass its waste heat into the city's district heating network (Fjernvarme Fyn). Meta says it can supply up to 100,000 MWh a year, enough for about 6,900 homes.", search("Meta Odense data center district heating Fjernvarme Fyn")],
    ["Tallaght, Dublin, Ireland", "District heating", "Running", "Heat from an Amazon Web Services data center warms public buildings, a college campus and apartments through Heatworks, South Dublin County Council's district heating network, Ireland's first large one.", search("Heatworks Tallaght district heating Amazon data center")],
    ["Stockholm, Sweden", "District heating", "Running", "Stockholm Data Parks, run by the city's heating company Stockholm Exergi, buys waste heat from data centers and puts it into the city's district heating.", search("Stockholm Data Parks waste heat")],
    ["Mäntsälä, Finland", "District heating", "Running", "A data center built by Yandex and now run by Nebius sends its heat into the town's district heating network, covering a large share of local heating.", search("Mäntsälä data center district heating Nebius")],
    ["Exmouth, England", "Swimming pool", "Running", "A small data center unit, about the size of a washing machine and immersed in oil, from the start-up Deep Green, heats a public swimming pool at a leisure centre.", search("Deep Green Exmouth swimming pool data center")],
    ["Espoo region, Finland", "District heating", "Being built", "Fortum and Microsoft plan to heat homes and businesses in Espoo, Kauniainen and Kirkkonummi with waste heat from new Microsoft data centers; Fortum says it could cover around 40% of the area's district heating.", search("Fortum Microsoft data center waste heat Espoo")],
    ["Lévis, Québec, Canada", "Greenhouses", "Planned", "QScale designed its Q01 campus to pass waste heat to neighbouring greenhouses so they can grow food through Québec winters.", search("QScale Levis greenhouses waste heat")],
    ["Rjukan, Norway", "Fish farm", "Planned", "Green Mountain agreed to supply waste heat from its Rjukan data center to a land-based trout farm, which needs warm water all year.", search("Green Mountain Rjukan trout farm waste heat")]];
  function heatreuse(host) {
    host.innerHTML = '<div class="dc-hr-grid">' + REUSE.map(([pl, kind, st, txt, url]) => '<article class="dc-hr-card"><p class="k"><span class="kind">' + esc(kind) + '</span><span class="st st-' + st.replace(/\s/g, "").toLowerCase() + '">' + esc(st) + "</span></p><h3>" + esc(pl) + "</h3><p>" + esc(txt) + '</p><p class="more"><a href="' + url + '" target="_blank" rel="noopener">Find reports on this project</a></p></article>').join("") + "</div>" +
      '<p class="dc-hr-note">Why it is not everywhere: data center exhaust is warm rather than hot (often 25–40 °C, warmer with liquid cooling), so it usually needs heat pumps to reach district heating temperatures, and it only pays where a heating network or a big heat user sits close by. Northern Europe, with its district heating pipes, leads; most U.S. towns have no such network.</p>';
  }

  // ------------------------------------------------------------------ the cloud walk
  const WALK = [
    ["phone", "Your phone", 0, "You tap Upload. The phone compresses the photo (a few megabytes), wraps it in encrypted packets and sends them over the radio."],
    ["tower", "The cell tower", 15, "The nearest base station receives the radio signal. Turning radio into packets on a wire takes most of the delay in the whole trip: around 10–30 ms on 4G, less on 5G."],
    ["conduit", "Underground fibre", 2, "The tower's equipment sends the packets down fibre-optic cable buried in conduit along roads and rail lines, as pulses of light. Light in glass covers about 200 km every millisecond."],
    ["ix", "The internet exchange", 1, "Your carrier hands the traffic to the cloud provider's network, at an internet exchange or a private connection inside a carrier hotel, where hundreds of networks meet in one building."],
    ["dc", "The data center", 3, "The packets cross the provider's own backbone to a cloud region. A load balancer picks a server, and the request crosses the hall's switches, a few microseconds each."],
    ["server", "A server blade", 2, "Software on a server checks who you are, picks a name for the photo and decides where it will live. If you asked an AI a question instead, this is where a GPU would work out the answer, word by word."],
    ["flash", "Flash storage, three times", 4, "The photo is written to solid-state drives, and copies go to at least two other buildings in the region before you get a tick, so one fire or flood cannot lose it."]];
  const ICON = {
    phone: svg(48, 48, '<rect x="14" y="4" width="20" height="40" rx="4"/><path d="M21 38h6"/>'),
    tower: svg(48, 48, '<path d="M24 14L14 44M24 14l10 30M18 32h12M16 38h16"/><path d="M15 10a12 12 0 0 1 18 0M10 6a18 18 0 0 1 28 0"/><circle cx="24" cy="14" r="2"/>'),
    conduit: svg(48, 48, '<path d="M4 18h40" stroke-dasharray="3 3"/><circle cx="24" cy="32" r="10"/><circle cx="20" cy="30" r="2"/><circle cx="27" cy="29" r="2"/><circle cx="24" cy="36" r="2"/>'),
    ix: svg(48, 48, '<rect x="8" y="6" width="32" height="38" rx="2"/><path d="M14 14h20M14 22h20M14 30h20M14 38h20"/><circle cx="31" cy="14" r="1.5"/><circle cx="31" cy="22" r="1.5"/>'),
    dc: svg(48, 48, '<path d="M4 42h40M8 42V20h32v22M8 20l16-10 16 10"/><path d="M14 28h8M26 28h8M14 34h8M26 34h8"/>'),
    server: svg(48, 48, '<rect x="6" y="16" width="36" height="16" rx="2"/><path d="M12 24h10"/><circle cx="34" cy="24" r="2"/><path d="M10 36v4M38 36v4"/>'),
    flash: svg(48, 48, '<rect x="10" y="8" width="28" height="32" rx="3"/><rect x="16" y="14" width="16" height="10" rx="1"/><path d="M16 30h4M22 30h4M28 30h4"/>') };
  function cloudwalk(host) {
    let t = 0;
    host.innerHTML = '<div class="dc-cw-clock" aria-live="polite"><span>Time so far</span><b>0 ms</b></div><ol class="dc-cw">' + WALK.map(([k, title, ms, txt], i) => {
      t += ms;
      return '<li data-t="' + t + '"><div class="ic">' + ICON[k] + '</div><div class="tx"><p class="n">Step ' + (i + 1) + (ms ? " · about " + ms + " ms" : "") + "</p><h3>" + esc(title) + "</h3><p>" + esc(txt) + "</p></div></li>";
    }).join("") + "</ol>" +
      '<p class="dc-cw-sum">About <b>' + t + " ms</b> one way for the first packet, typical for a nearby cloud region; the answer travels back the same road. A big photo takes longer to send than the trip itself, so most of the waiting is your upload speed.</p>";
    const clock = host.querySelector(".dc-cw-clock b"), steps = [...host.querySelectorAll(".dc-cw li")];
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) e.target.classList.add("on"); });
      const on = steps.filter((s) => s.classList.contains("on")); clock.textContent = (on.length ? on[on.length - 1].dataset.t : 0) + " ms";
    }, { rootMargin: "0px 0px -45% 0px" });
    steps.forEach((s) => io.observe(s));
  }

  function boot() {
    [[".dc-fieldguide", fieldguide], [".dc-racks", racks], [".dc-noise", noise], [".dc-heatreuse", heatreuse], [".dc-cloudwalk", cloudwalk]]
      .forEach(([sel, fn]) => document.querySelectorAll(sel).forEach((h) => { if (!h.dataset.ready) { h.dataset.ready = 1; fn(h); } }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
