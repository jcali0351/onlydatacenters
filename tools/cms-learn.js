/* Only Data Centers: the explainer pages -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-learn.js")).text())
   1. the template blocks EXPL (cms/explore.*), GUIDE (cms/guide.*) and WHY (cms/why.*), and dc/why.json
   2. the pages what-runs-here, field-guide, neighbors, learn-cloud and careers (refresh: true rewrites existing ones)
   3. the footer gets links to them (added into the existing columns, nothing else changes). */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-LEARN]", m); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.siteId; if (!sid) throw new Error("set ODC.siteId");
  const TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });

  // 1. template blocks and data
  const block = (live, name, body) => {
    const re = new RegExp("/\\* " + name + "-START \\*/[\\s\\S]*?/\\* " + name + "-END \\*/");
    const b = "/* " + name + "-START */\n" + body + "\n/* " + name + "-END */";
    return re.test(live) ? live.replace(re, () => b) : live.trimEnd() + "\n" + b + "\n";
  };
  for (const path of ["site.js", "style.css"]) {
    let live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    const ext = path === "site.js" ? "js" : "css";
    for (const [name, file] of [["EXPL", "explore"], ["GUIDE", "guide"], ["WHY", "why"], ["BRAND", "brand"]]) live = block(live, name, await raw("cms/" + file + "." + ext));
    await put(path, live);
  }
  await put("dc/why.json", await raw("data/site/why.json"));
  say("template blocks and dc/why.json");

  // 2. pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  async function page(slug, title, html, seoTitle, seoDesc) {
    let id = P[slug], isNew = !id;
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title, blocks: [nb("html", { html })], in_menu: false, seo_title: seoTitle + " | Only Data Centers", seo_description: seoDesc });
    say("page: " + slug + (isNew ? " (new)" : O.refresh ? " (rewritten)" : " (kept)"));
  }
  await page("what-runs-here", "What runs here?",
    '<p class="dc-kicker">Places · Explorer</p><h1>What runs here?</h1><p class="dc-lead">You know the apps and the AI models; this is where they physically live. Pick something you use and the map lights up the kinds of places, and the cables between them, that serve it.</p>' +
    '<div class="dc-whatruns"></div>' +
    "<h2>Training sites and inference sites</h2><p>AI needs two very different kinds of data center, and they are built in different places.</p>" +
    '<div class="dc-tablewrap"><table class="dc-tvi"><thead><tr><th></th><th>Training</th><th>Inference</th></tr></thead><tbody>' +
    "<tr><th>What it does</th><td>Teaches a new model: one enormous job, weeks or months long</td><td>Runs a finished model to answer people: millions of small jobs, all day</td></tr>" +
    "<tr><th>Where it goes</th><td>Wherever the power is: often rural power corridors, near big substations, gas or hydro</td><td>In or near big metros, close to the internet exchanges and the people asking</td></tr>" +
    "<tr><th>Size</th><td>Hundreds of megawatts to gigawatts on one campus</td><td>Spread across many sites, from a few megawatts upward</td></tr>" +
    "<tr><th>Latency</th><td>Doesn’t matter: 50–100 ms away is fine</td><td>Matters: the answer should start in well under a second</td></tr>" +
    "<tr><th>Network</th><td>Huge links between the chips inside the campus</td><td>Many connections out to internet providers</td></tr>" +
    '</tbody></table></div><p>The line is blurring: big campuses also serve answers, and inference is a fast-growing share of new demand. Our <a href="ai.html">AI campuses</a> are the training-scale sites; <a href="calculators.html">the latency calculator</a> shows why inference stays near people.</p>',
    "What runs here? The data centers and cables behind AI, gaming, streaming and trading", "Pick something you use every day (AI chat, training a frontier model, cloud gaming, 4K streaming, stock trading, the public cloud) and see the data centers and cable corridors that serve it.");
  await page("field-guide", "Field guide to data centers",
    '<p class="dc-kicker">The AI hub · Field guide</p><h1>Field guide to data centers</h1><p class="dc-lead">What you can see from the road, what it does and what it means, from cooling towers and their winter plumes to substations and fibre vaults. Then a look inside: how much a single rack has changed.</p>' +
    "<h2>Outside: what you can see from the road</h2><div class=\"dc-fieldguide\"></div>" +
    "<h2>Inside: one rack, then and now</h2><p>A rack is the standard 42-unit steel cabinet that servers slide into. The cabinet has barely changed; what goes in it has.</p><div class=\"dc-racks\"></div>" +
    '<p>More on what happens inside: <a href="inside.html">Inside a data center</a>, from the substation to the chips.</p>',
    "Field guide to data centers: cooling towers, generators, substations and racks", "How to recognise the equipment outside a data center (cooling towers, dry coolers, generators, substations, fibre vaults) and how a rack changed from 2010 web servers to 2026 liquid-cooled AI.");
  await page("neighbors", "Noise and heat: questions neighbors ask",
    '<p class="dc-kicker">Places · For neighbors</p><h1>Noise and heat</h1><p class="dc-lead">Two practical questions people living near a data center, or a proposed one, ask most: how loud will it be at my house, and does all that heat just go to waste?</p>' +
    "<h2>How far does the noise carry?</h2><p>The steady sound of a data center comes from cooling fans, the hum of transformers and, a few times a month, generator tests. Pick a source and a distance.</p><div class=\"dc-noise\"></div>" +
    "<h2>Where data center heat warms towns</h2><p>Every watt a data center uses ends up as heat. Most of it goes into the sky, but a growing number of sites pass it on to homes, pools, greenhouses and fish farms.</p><div class=\"dc-heatreuse\"></div>" +
    '<p>Looking at a specific site? <a href="near.html">What’s near me</a> shows the data centers around any address, and <a href="projects.html">proposed projects</a> lists the ones in planning.</p>',
    "Data center noise and heat reuse: what neighbors want to know", "How data center noise from generators, cooling fans and transformers falls off with distance, compared with everyday sounds, and where data center waste heat already warms homes, pools and farms.");
  await page("learn-cloud", "How the cloud physically works",
    '<p class="dc-kicker">The AI hub · Explainer</p><h1>How the cloud physically works</h1><p class="dc-lead">“The cloud” is buildings, cables and radio. Follow one photo upload from your phone to the drives where it lives, and watch the milliseconds add up as you scroll.</p>' +
    '<div class="dc-cloudwalk"></div>' +
    '<p>Next: <a href="inside.html">inside the data center</a>, <a href="what-runs-here.html">which data centers serve what</a>, and <a href="glossary.html">the glossary</a>.</p>',
    "How the cloud physically works: from your phone to the data center", "A five-minute walk through what happens when you upload a photo or ask an AI a question: phone, cell tower, underground fibre, internet exchange, data center, server and flash storage.");
  const JOBS = [
    ["Critical facilities technician", "Keeps the power and cooling running around the clock: rounds, readings, switching, maintenance and the first response when an alarm sounds. The backbone of every data center's operations team.", "Often from the military, power plants, building maintenance or a trade. Electrical or mechanical basics, then site training; 24/7 shift rotations are common."],
    ["High-voltage electrician", "Installs and maintains switchgear, transformers, busways and power distribution, and does the careful, permitted switching that lets equipment be serviced without an outage.", 'An apprenticeship and an electrician\'s licence, then medium and high-voltage training and arc-flash safety (NFPA 70E). <a href="https://www.bls.gov/ooh/construction-and-extraction/electricians.htm" target="_blank" rel="noopener">Electricians: BLS outlook</a>.'],
    ["HVAC and chiller specialist", "Looks after chillers, cooling towers, pumps, air handlers and now the coolant loops and CDUs of liquid-cooled AI halls.", 'HVAC-R trade school or apprenticeship and the EPA Section 608 refrigerant certification. <a href="https://www.bls.gov/ooh/installation-maintenance-and-repair/heating-air-conditioning-and-refrigeration-mechanics-and-installers.htm" target="_blank" rel="noopener">HVAC-R: BLS outlook</a>.'],
    ["Fiber splicer and cabling technician", "Pulls, terminates, splices and tests fibre and copper, from the long-haul cable at the property line to the thousands of links between racks in an AI hall.", 'Short courses and certifications (for example the Fiber Optic Association\'s CFOT or BICSI). <a href="https://www.bls.gov/ooh/installation-maintenance-and-repair/line-installers-and-repairers.htm" target="_blank" rel="noopener">Line installers: BLS outlook</a>.'],
    ["Network operations engineer", "Watches the network from the NOC, chases down faults, works with carriers and changes routing and switches without dropping traffic.", 'Entry certifications such as CompTIA Network+ or Cisco\'s CCNA, often after a help-desk or data center technician job. <a href="https://www.bls.gov/ooh/computer-and-information-technology/network-and-computer-systems-administrators.htm" target="_blank" rel="noopener">Network administrators: BLS outlook</a>.'],
    ["Data center technician", "Racks and cables servers, swaps failed drives, memory and GPUs, and works through hands-on tickets for customers and the operations team. A common first job in the industry.", "Comfort with hardware and some IT basics (CompTIA A+ is a common start); many employers train on the job."],
    ["Construction trades", "Every new campus needs ironworkers, concrete crews, pipefitters, electricians and equipment operators for years at a time; a single AI campus can employ thousands at peak.", "Union apprenticeships and trade programs; the data center boom is among the largest sources of construction work in the regions that host it."],
    ["Security officer", "Runs the gates, patrols and the strict access rules: who may enter, with what, and to which cage.", "Security licensing where the state requires it; often a way into the operations side."]];
  await page("careers", "Careers in data centers",
    '<p class="dc-kicker">The AI hub · Careers</p><h1>Careers in data centers</h1><p class="dc-lead">Most people who work in a data center don’t write software. They keep megawatts of power and cooling running every minute of the year, pull and splice the cables, and build the campuses. Here are the jobs, and how people get into them.</p>' +
    '<div class="dc-jobs">' + JOBS.map(([t, what, path]) => "<article><h3>" + t + "</h3><p>" + what + '</p><p class="path"><b>Getting in:</b> ' + path + "</p></article>").join("") + "</div>" +
    "<h2>What it is like</h2><p>Data centers never close, so operations teams often work rotating 12-hour shifts, including nights and weekends. The work rewards calm, careful people: much of it is following procedures exactly, because a slip on live equipment can take down a service for millions. Many sites sit in small towns and rural counties, where they can be among the best-paid local employers; ask at community colleges near a campus, as many now run data center technician programs with the operators.</p>" +
    '<p>See how it all fits together in <a href="inside.html">Inside a data center</a>, or what you would be looking at in the <a href="field-guide.html">field guide</a>.</p>',
    "Careers in data centers: technicians, electricians, HVAC, fibre and network jobs", "The non-software jobs inside a data center (critical facilities technicians, high-voltage electricians, HVAC and chiller specialists, fibre splicers, network engineers) and how people get into them.");

  // 3. footer: add the links into the existing columns
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const addAfter = (col, after, label, link) => { const c = ch.footer.columns.find((x) => x.heading === col); if (!c || c.links.some((l) => l.link === link)) return; const i = c.links.findIndex((l) => l.link === after); c.links.splice(i < 0 ? c.links.length : i + 1, 0, { label, link }); };
  addAfter("Explore", "near", "What runs here?", "what-runs-here");
  addAfter("Explore", "what-runs-here", "Noise and heat", "neighbors");
  addAfter("The AI hub", "ai-hub", "How the cloud works", "learn-cloud");
  addAfter("The AI hub", "inside", "Field guide", "field-guide");
  addAfter("The AI hub", "calculators", "Careers", "careers");
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer links");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: explainers, field guide, why here" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
