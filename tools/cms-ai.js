/* ODC Matrix: the AI hub -> Tenshi CMS. Run after tools/cms-build.js, in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-ai.js")).text())
   Adds the AI hub's data files and script (cms/ai.js, cms/ai.css, appended to the template as the AIHUB block), the hub,
   eight explainers, the glossary and the models / chips / compute pages, and puts "AI hub" in the menu and footer.
   Pages someone has edited in the CMS keep their text unless refresh: true. (The CMS strips <nav>, <svg> and <header> from HTML blocks.) */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-AI]", m); };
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
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.siteId; if (!sid) throw new Error("set ODC.siteId");
  const TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });

  // 1. template: the AIHUB block at the end of site.js and style.css, replaced on every run
  const block = (live, body) => live.replace(/\n?\/\* AIHUB-START \*\/[\s\S]*?\/\* AIHUB-END \*\/\n?/g, "\n").trimEnd() + "\n/* AIHUB-START */\n" + body + "\n/* AIHUB-END */\n";
  for (const [path, src] of [["site.js", "cms/ai.js"], ["style.css", "cms/ai.css"]]) {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    await put(path, block(live, await (await raw(src)).text()));
  }
  for (const f of ["models.json", "chips.json", "compute.json"]) await put("dc/ai/" + f, await (await raw("data/site/ai/" + f)).text());
  const M = (await (await raw("data/site/ai/models.json")).json()).meta;
  say("template: AI hub script, styles and data");

  // 2. pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  async function page(slug, title, html, seoTitle, seoDesc) {
    let id = P[slug], isNew = !id;
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title, blocks: [nb("html", { html })], in_menu: false, seo_title: seoTitle + " | ODC Matrix", seo_description: seoDesc });
  }
  const fig = (k) => '<div class="dc-fig ' + k + '"></div>';
  const LEARN = [
    ["learn-data-centers", "What is a data center?", "The buildings where the internet lives: what is inside, how power and cooling work, and the kinds of data centers."],
    ["learn-training", "How AI is trained", "Why teaching an AI model takes tens of thousands of chips, months of work and a building full of power."],
    ["learn-answering", "Training vs. answering", "The two jobs AI data centers do, and why answering questions is becoming the bigger one."],
    ["learn-chips", "AI chips, explained", "GPUs, TPUs, memory, precision and the H100-equivalent: what the numbers mean."],
    ["learn-power", "Power and the grid", "Megawatts and gigawatts, PUE, and how data centers get and pay for their electricity."],
    ["learn-cooling", "Cooling and water", "How heat leaves a data center, when water is used, and the designs that use almost none."],
    ["learn-energy-per-answer", "The energy of one AI answer", "What the AI companies have published, compared with everyday things."],
    ["learn-siting", "Where data centers go, and why", "Power, fiber, land and people: how sites are chosen, and what they bring to a community."],
  ];
  const next = (slug) => { const i = LEARN.findIndex((l) => l[0] === slug); const pick = [LEARN[(i + 1) % LEARN.length], LEARN[(i + 2) % LEARN.length], ["ai-hub", "The AI hub", "Every explainer and data page."]];
    return '<h2>Keep reading</h2><div class="ai-next">' + pick.map(([s, t]) => '<a href="' + s + '.html"><small>Explainer</small>' + t + "</a>").join("").replace('<small>Explainer</small>The AI hub', "<small>Back to</small>The AI hub") + "</div>"; };
  const read = (slug, h1, lead, body) => '<div class="ai-read"><p class="dc-kicker">The AI hub · Explainer</p><h1>' + h1 + '</h1><p class="dc-lead">' + lead + "</p>" + body + next(slug) + "</div>";

  await page("ai-hub", "AI hub",
    '<p class="dc-kicker">The AI hub</p><h1>AI and data centers, explained</h1><p class="dc-lead">Artificial intelligence lives in data centers. Here is how it works, in plain language: how models are trained and answer questions, what the chips do, how much power and water it all takes, and who is building it. Every explainer links to its sources, and the data pages let you explore the numbers yourself.</p>' +
    "<h2>Learn</h2><div class=\"ai-hubgrid\">" + LEARN.map(([s, t, d]) => '<a href="' + s + '.html"><small>Explainer</small><b>' + t + "</b><span>" + d + "</span></a>").join("") +
    '<a href="glossary.html"><small>Reference</small><b>Glossary</b><span>Every term on the site, from accelerator to WUE, in a sentence or two.</span></a></div>' +
    "<h2>Explore the data</h2><div class=\"ai-hubgrid\">" +
    '<a href="models.html"><small>Data</small><b>AI models</b><span>' + M.count.toLocaleString("en-US") + " notable models since 1950 on one chart: training compute has grown about " + M.growth_per_year + "× a year at the frontier.</span></a>" +
    '<a href="chips.html"><small>Data</small><b>AI chips</b><span>Every major AI accelerator with its speed, memory, power and price, and how fast they are improving.</span></a>' +
    '<a href="compute.html"><small>Data</small><b>Who owns the compute</b><span>The AI chips owned by Google, Microsoft, Meta, Amazon and others, the chips each designer has sold, and where they go.</span></a>' +
    '<a href="ai.html"><small>Data</small><b>The AI campuses</b><span>The largest AI data centers on Earth, with their power, chips, owners and costs.</span></a></div>' +
    '<p class="dc-small">The data pages use <a href="https://epoch.ai/data" target="_blank" rel="noopener">Epoch AI</a>\'s open databases (CC BY 4.0).</p>',
    "AI and data centers, explained", "How AI models are trained and answer questions, what AI chips do, how much power and water data centers use, with interactive data on models, chips and compute.");

  await page("learn-data-centers", "What is a data center?", read("learn-data-centers", "What is a data center?",
    "A data center is a building designed to keep thousands of computers running safely, around the clock. Every website, video, payment, message and AI answer passes through one.",
    "<h2>What is inside</h2><p>Most of the floor is <b>data halls</b>: long rows of <b>racks</b>, tall steel cabinets each holding dozens of servers, storage drives and network switches. Cables run overhead or under a raised floor to connect every rack to the others and to the outside world through fiber-optic lines.</p>" +
    "<p>The rest of the building exists to keep those racks powered and cool: electrical rooms, battery rooms, backup generators, pumps, chillers and cooling towers, and security at every door. A modern campus may have several of these buildings side by side, plus its own electrical substation.</p>" +
    "<h2>How power gets to the chips</h2>" + fig("fig-power") +
    "<p>Electricity arrives from the grid at high voltage and is stepped down in stages. Uninterruptible power supplies (UPS) and batteries smooth out any flicker, and diesel or gas generators start within seconds if the grid fails, so the computers never notice. Designs are rated by how much can fail without stopping anything: the Uptime Institute's Tier I to Tier IV scale runs from a single path for power and cooling to fully duplicated, fault-tolerant systems.</p>" +
    "<h2>The kinds of data centers</h2><ul><li><b>Enterprise</b> data centers belong to one organization, such as a bank, a hospital or a university, and run its own systems.</li>" +
    "<li><b>Colocation</b> data centers rent out space, power and cooling. Companies bring their own servers. Equinix and Digital Realty are the largest operators, and their buildings are also where networks meet and exchange traffic.</li>" +
    "<li><b>Hyperscale</b> data centers are the giant campuses of the cloud companies, such as Amazon Web Services, Microsoft, Google and Meta, built to run millions of servers as one system.</li>" +
    "<li><b>AI campuses</b> are the newest kind: built around tens or hundreds of thousands of AI chips packed so densely that they need liquid cooling and their own power plants or substations. See <a href=\"ai.html\">the AI campuses</a>.</li></ul>" +
    "<h2>How much electricity they use</h2><p>The International Energy Agency estimates that data centers used about 415 terawatt-hours of electricity worldwide in 2024, around 1.5% of the world's total, and expects that to roughly double by 2030 as AI grows. In the United States, Lawrence Berkeley National Laboratory found that data centers used 4.4% of the country's electricity in 2023 and could use between 6.7% and 12% by 2028.</p>" +
    '<p class="ai-note"><b>On the map:</b> Loudoun County, Virginia, is often called the world\'s largest data center market. <a href="place.html?cc=US&amp;st=VA&amp;county=Loudoun%20County">See its data centers</a>.</p>' +
    '<p class="dc-small">Sources: IEA, <a href="https://www.iea.org/reports/energy-and-ai" target="_blank" rel="noopener">Energy and AI</a> (2025); Lawrence Berkeley National Laboratory, <a href="https://eta.lbl.gov/publications/2024-lbnl-data-center-energy-usage-report" target="_blank" rel="noopener">2024 United States Data Center Energy Usage Report</a>; Uptime Institute, Tier Standard.</p>'),
    "What is a data center?", "What is inside a data center, how power and cooling reach the servers, the kinds of data centers and how much electricity they use.");

  await page("learn-training", "How AI is trained", read("learn-training", "How AI is trained",
    "Training is how an AI model learns: it is shown an enormous amount of text, code or images and slowly adjusts itself until it can predict them well. It is one of the largest computing jobs people have ever run.",
    "<h2>Learning by predicting</h2><p>A language model is a very large set of numbers called <b>parameters</b>, arranged as a neural network. During training it reads a passage, tries to predict the next word, compares its guess with the real word and nudges its parameters so the next guess is a little better. Repeat that trillions of times over a large share of the written internet, books and code, and the model picks up grammar, facts, reasoning patterns and the ability to follow instructions.</p>" +
    fig("fig-train") +
    "<h2>Why it takes a data center</h2><p>The work is measured in <b>FLOP</b>, single arithmetic operations. In 2012 AlexNet, the model that started the deep-learning era, was trained with about 5×10<sup>17</sup> FLOP. The largest training run Epoch AI knows of today used about 9×10<sup>26</sup>, some two billion times more. Since 2018 the compute behind frontier models has grown about " + M.growth_per_year + " times every year.</p>" +
    "<p>No single chip could do that in a lifetime, so training is split across tens of thousands of AI chips working in lockstep. Every few moments they must share what they have learned with each other, which is why they are packed into one building, or one campus, joined by the fastest networks in computing. Epoch AI estimates that xAI's Grok 3, for example, trained on about 80,000 NVIDIA H100 chips drawing around 110 megawatts for roughly three months.</p>" +
    "<h2>What it costs</h2><p>The largest runs now cost hundreds of millions of dollars in computing alone: Epoch AI puts the most expensive known run at around $390 million. Training also never quite ends. Models are fine-tuned, taught to follow instructions safely and to reason step by step, which adds more computation after the main run.</p>" +
    '<p class="ai-note"><b>Explore:</b> every notable model since 1950 on one chart, with its compute, chips and cost: <a href="models.html">AI models</a>.</p>' +
    '<p class="dc-small">Sources: Epoch AI, <a href="https://epoch.ai/data/ai-models" target="_blank" rel="noopener">AI models database</a> (CC BY 4.0); figures for individual models are Epoch\'s estimates.</p>'),
    "How AI is trained", "How AI models learn, why training takes tens of thousands of chips in one data center, and what the largest training runs cost.");

  await page("learn-answering", "Training vs. answering", read("learn-answering", "Training vs. answering",
    "AI data centers do two jobs. Training builds a model once; answering, which engineers call inference, runs that model every time someone asks it something.",
    "<h2>Two very different jobs</h2><p>Training is one enormous project: a single model, tens of thousands of chips, weeks or months. Answering is the opposite: billions of small jobs a day, each needing a few chips for a few seconds. A chatbot writes its answer one small piece of text (a <b>token</b>) at a time, running the whole model again for each piece.</p>" + fig("fig-train") +
    "<h2>Why answering is growing faster</h2><p>Each answer is cheap, but there are a great many of them, and they are getting longer. Reasoning models think step by step before replying, which can take many times more computation than a quick answer, and generating images or video takes more again. As more people and businesses use AI every day, a growing share of the world's AI chips is spent on answering rather than training.</p>" +
    "<h2>Where answers are made</h2><p>Training can happen anywhere with enough power, so the biggest campuses are rising wherever electricity and land are available. Answering benefits from being closer to people, so it also runs in cloud data centers in and near big cities. Small models can even run on phones and laptops. The same chips can often do both jobs, and companies shift them back and forth as demand changes.</p>" +
    '<p class="ai-note"><b>How much energy is one answer?</b> See <a href="learn-energy-per-answer.html">the energy of one AI answer</a>.</p>'),
    "Training vs. answering (inference)", "The difference between training an AI model and running it to answer questions, and why answering is a growing share of AI computing.");

  await page("learn-chips", "AI chips, explained", read("learn-chips", "AI chips, explained",
    "AI runs on chips built to do one kind of math, multiplying large grids of numbers, as fast as possible and many times over in parallel.",
    "<h2>GPUs, TPUs and other accelerators</h2><p>An ordinary processor (a CPU) does a few complex tasks at a time. A <b>GPU</b>, first made for video games, does thousands of simple calculations at once, which turned out to be exactly what neural networks need. NVIDIA's GPUs power most AI today. Google designs its own <b>TPUs</b>, Amazon its Trainium chips, and Meta and Microsoft their own accelerators; AMD, Huawei and others make GPUs too. Almost all of the most advanced chips are manufactured by TSMC in Taiwan.</p>" +
    "<h2>What the numbers mean</h2><ul><li><b>FLOP/s</b>: operations per second. NVIDIA's H100 does about 990 trillion 16-bit operations a second; its successors do more than twice that.</li>" +
    "<li><b>Precision</b>: AI can work with shorter numbers (16, 8 or even 4 bits) and the shorter the number, the more operations a chip can do. That is why spec sheets list several speeds.</li>" +
    "<li><b>Memory</b>: models must sit in very fast memory stacked right beside the chip (HBM). Memory size and bandwidth often limit an AI chip more than raw speed.</li>" +
    "<li><b>Power</b>: an H100 draws up to about 700 watts, and the newest chips 1,000 to 1,200 watts each, about as much as a hair dryer, running all day.</li></ul>" +
    "<h2>The H100-equivalent</h2><p>Because there are so many different chips, Epoch AI counts AI computing power in <b>H100-equivalents (H100e)</b>: how many NVIDIA H100 chips would do the same work. A campus with \"500,000 H100e\" might really hold 200,000 newer chips.</p>" +
    "<h2>From chip to rack</h2><p>Chips come eight to a server, and the newest designs link 72 chips in one rack so they act like a single giant processor. That packs so much power into one cabinet that air can no longer carry the heat away, which is why AI data centers are moving to liquid cooling.</p>" + fig("fig-rack") +
    '<p class="ai-note"><b>Explore:</b> <a href="chips.html">every AI chip</a> with its specs, and <a href="compute.html">who owns them</a>.</p>' +
    '<p class="dc-small">Sources: Epoch AI, <a href="https://epoch.ai/data/machine-learning-hardware" target="_blank" rel="noopener">machine learning hardware</a> (CC BY 4.0); manufacturers\' specifications. Rack figures are typical values.</p>'),
    "AI chips, explained", "GPUs, TPUs and AI accelerators: what FLOP/s, precision, memory and H100-equivalents mean, and why AI racks need liquid cooling.");

  await page("learn-power", "Power and the grid", read("learn-power", "Power and the grid",
    "Power is the first thing a data center needs and usually the hardest to get. Here is how to read the numbers, and how the industry is finding the electricity.",
    "<h2>Watts and watt-hours</h2><p>A <b>megawatt</b> (MW) is a rate of power: a million watts, at any moment. A <b>megawatt-hour</b> (MWh) is energy: a megawatt kept up for an hour. Data centers are described by their power capacity because they run day and night: a 100 MW data center at full load uses 876,000 MWh a year. A <b>gigawatt</b> (GW) is a thousand megawatts, roughly the output of a large nuclear reactor, and about the average use of 800,000 American homes.</p>" + fig("fig-scale") +
    "<h2>PUE: how much goes to the computers</h2><p>Power usage effectiveness (<b>PUE</b>) is the facility's total power divided by the power that reaches the computers. A PUE of 1.5 means that for every watt of computing, half a watt more goes to cooling, power conversion and lights. The Uptime Institute's surveys put the industry average at around 1.5 to 1.6; the best large campuses report around 1.1.</p>" +
    "<h2>Getting connected</h2><p>A new campus may ask a utility for hundreds of megawatts, as much as a city. Building the lines, substations and power plants to supply that can take years, and in many regions new projects wait in long queues to connect. The industry is responding in several ways at once: buying power from new wind, solar and battery projects; signing agreements to restart or extend nuclear plants and to buy from future small reactors; building gas turbines and batteries on site; and agreeing to cut their use when the grid is stretched.</p>" +
    "<h2>Who pays for the grid</h2><p>When a utility builds for a data center, the question is who covers the cost. Many utilities and states now set special rates for very large customers so that data centers pay for the upgrades they need and other customers do not. Each campus record on this site shows its power where it is known.</p>" +
    '<p class="dc-small">Sources: Uptime Institute, Global Data Center Survey; U.S. Energy Information Administration (household use). Figures are rounded.</p>'),
    "Data center power and the grid", "Megawatts vs. megawatt-hours, PUE, how data centers connect to the grid, where their power comes from and who pays for upgrades.");

  await page("learn-cooling", "Cooling and water", read("learn-cooling", "Cooling and water",
    "Almost every watt a data center uses turns into heat, and that heat has to go somewhere. Water is one of the best ways to move it, which is why water use and cooling design go together.",
    fig("fig-cooling") +
    "<h2>Air, liquid and immersion</h2><p>Most data centers still blow cool air through the racks and carry the warm air away. AI racks produce too much heat for air alone, so the newest designs pump liquid through <b>cold plates</b> fixed directly onto the chips, and a few submerge whole servers in special fluids (<b>immersion cooling</b>). Liquid carries heat thousands of times better than air, which also saves electricity.</p>" +
    "<h2>When water is used</h2><p>The heat ends up in a building-wide water loop, which then has to shed it outdoors. <b>Cooling towers</b> do that by evaporating some of the water. That uses water but very little electricity, which is why it is common in hot, dry places. <b>Chillers and dry coolers</b> work like a car radiator or an air conditioner: a closed loop that uses almost no water but more electricity. In cool climates, outside air or cold sea or lake water can do most of the work for free.</p>" +
    "<p>The measure is water usage effectiveness (<b>WUE</b>), liters of water per kilowatt-hour of computing. It ranges from close to zero for closed-loop and air-cooled sites to a few liters per kilowatt-hour for evaporative cooling on hot days. Power plants use water too, so a data center's full water footprint also depends on where its electricity comes from.</p>" +
    "<h2>Designs that use less</h2><p>Operators are moving toward closed-loop liquid cooling. Microsoft, for example, has announced new data center designs that use no water for cooling at all. Others capture the heat instead of wasting it: in Finland, Sweden and Denmark, data centers warm thousands of homes through district heating networks.</p>" +
    '<p class="ai-note"><b>On the map:</b> where Epoch AI has an estimate, an AI campus\'s record shows its water use. <a href="ai.html">See the AI campuses</a>.</p>'),
    "Data center cooling and water use", "How data centers remove heat with air, liquid and immersion cooling, when they use water, what WUE means and the designs that use almost none.");

  await page("learn-energy-per-answer", "The energy of one AI answer", read("learn-energy-per-answer", "The energy of one AI answer",
    "How much electricity does it take to ask an AI a question? Two of the largest AI companies have published figures, and they are smaller than many people expect.",
    "<h2>What the companies have said</h2><ul><li><b>Google</b> (August 2025): the median text prompt to its Gemini apps uses about <b>0.24 watt-hours</b> of energy and about 0.26 milliliters of water, about five drops. It also reported that the energy per median prompt fell 33-fold over the previous year as its software and hardware improved.</li>" +
    "<li><b>OpenAI</b> (June 2025): its chief executive wrote that the average ChatGPT query uses about <b>0.34 watt-hours</b>, and about one fifteenth of a teaspoon of water.</li></ul>" + fig("fig-energy") +
    "<h2>Putting it in perspective</h2><p>0.24 watt-hours is about what a microwave oven uses in one second, or a 10-watt LED bulb in under a minute and a half. Boiling one liter of water in a kettle takes about as much energy as 400 such answers.</p>" +
    "<h2>Why the total still matters</h2><p>Three things make the full picture bigger than one answer. Long answers, step-by-step reasoning, image generation and video take much more energy than a short text reply. Billions of requests a day add up. And training the models comes on top, as a one-time cost for each model. That is why AI is driving a wave of new data center building even as each answer gets more efficient.</p>" +
    '<p class="dc-small">Sources: Google, <a href="https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference" target="_blank" rel="noopener">Measuring the environmental impact of AI inference</a> (2025); Sam Altman, <a href="https://blog.samaltman.com/the-gentle-singularity" target="_blank" rel="noopener">The Gentle Singularity</a> (2025). These are the companies\' own figures and methods; independent estimates vary.</p>'),
    "How much energy does one AI answer use?", "What Google and OpenAI have published about the energy and water used by one AI prompt, compared with everyday things.");

  await page("learn-siting", "Where data centers go, and why", read("learn-siting", "Where data centers go, and why",
    "Data centers cluster in surprising places: farm towns, desert valleys, near rivers and power plants. The reasons come down to a short list.",
    fig("fig-siting") +
    "<h2>What a site needs</h2><p><b>Power</b> comes first: an existing high-voltage line or substation with room to spare, or a utility able to build one. <b>Fiber</b> connects the site to networks and to other data centers. <b>Land</b> must be flat, zoned for the use and big enough to grow. <b>Cooling</b> favors cool climates or plentiful water. And builders look for skilled workers, a clear path through permits and taxes, and a community that wants them.</p>" +
    "<h2>What a data center brings</h2><p>Building a large campus employs hundreds or thousands of construction workers for years. Once running, a data center employs far fewer people, but in well-paid technical jobs, and it buys services from local businesses. The biggest local effect is usually tax revenue: data centers hold enormously valuable equipment and buildings, and in some counties they pay a large share of all property taxes, funding schools and roads. Many states offer tax breaks to attract them, which communities weigh against that revenue.</p>" +
    "<h2>What a community weighs</h2><p>Neighbors ask about the demand on the power grid and on water supplies, the noise of cooling fans and backup generators, new transmission lines, and how much farmland or open space is used. Good projects answer those questions early: closed-loop cooling, quiet equipment, paying for the grid upgrades they need, screening buildings with landscaping, and community benefit agreements that fund local priorities.</p>" +
    '<p class="ai-note"><b>Explore:</b> data centers <a href="places.html">by country, state and county</a>.</p>'),
    "Where data centers are built, and why", "What a data center site needs, from power and fiber to land and water, and what data centers bring to and ask of the communities around them.");

  const G = [
    ["Accelerator", "A chip built to speed up one kind of work, such as the matrix math of AI. GPUs and TPUs are accelerators."],
    ["AI campus", "A data center site built around a very large number of AI chips, often with its own substation or power plant."],
    ["Backup generator", "A diesel or gas engine that powers a data center if the grid fails. Most run only for testing and emergencies."],
    ["Bandwidth (memory)", "How fast data moves between a chip and its memory, in terabytes per second. Often the real limit on AI speed."],
    ["Campus", "Several data center buildings on one site, sharing power, cooling and security."],
    ["Cold plate", "A metal plate fixed to a chip with liquid flowing through it, carrying the chip's heat away."],
    ["Colocation", "A data center that rents space, power and cooling to many customers, who bring their own servers."],
    ["Compute", "Computing work, or the hardware that does it. In AI, usually counted in FLOP or H100-equivalents."],
    ["Cooling tower", "Equipment that sheds heat by evaporating some water into the air. Efficient with electricity, but it uses water."],
    ["CPU", "Central processing unit: the general-purpose processor in every computer."],
    ["Data hall", "A large room of a data center filled with rows of racks."],
    ["Dry cooler", "A radiator-like unit that cools a closed water loop with outside air, using almost no water."],
    ["Edge data center", "A small data center close to users, so responses arrive faster."],
    ["Fine-tuning", "Further training of a finished model on a smaller, focused dataset, for example to follow instructions."],
    ["FLOP", "A floating-point operation: one arithmetic calculation. Training compute is counted in FLOP."],
    ["FLOP/s", "Floating-point operations per second: a chip's speed."],
    ["Frontier model", "One of the most capable and most expensive AI models of its time."],
    ["Gigawatt (GW)", "A thousand megawatts. Roughly a large nuclear reactor's output, or the average use of 800,000 U.S. homes."],
    ["GPU", "Graphics processing unit: a chip with thousands of small cores, first for graphics and now the workhorse of AI."],
    ["H100-equivalent (H100e)", "The computing power of one NVIDIA H100 chip, used to compare clusters built from different chips."],
    ["HBM", "High-bandwidth memory: memory chips stacked beside an AI processor for very fast access."],
    ["Hyperscaler", "One of the giant cloud companies (such as Amazon Web Services, Microsoft, Google and Meta) that build data centers at the largest scale."],
    ["Immersion cooling", "Cooling servers by submerging them in a fluid that does not conduct electricity."],
    ["Inference", "Running a trained model to produce an answer. Every chatbot reply is an inference."],
    ["Interconnection queue", "The line of projects waiting for permission and upgrades to connect to the power grid."],
    ["IT load", "The power used by the computers themselves, before cooling and power conversion."],
    ["Large language model (LLM)", "An AI model trained on huge amounts of text to understand and write language."],
    ["Latency", "The delay before a response arrives. Lower is better for live services."],
    ["Liquid cooling", "Cooling with liquid that flows close to or onto the chips, far more effective than air."],
    ["Megawatt (MW)", "A million watts: a measure of power at a given moment."],
    ["Megawatt-hour (MWh)", "Energy: one megawatt for one hour."],
    ["Neural network", "A model made of layers of simple connected units whose connection strengths (parameters) are learned from data."],
    ["Parameters", "The numbers inside a model that are adjusted during training. Large models have hundreds of billions."],
    ["Power purchase agreement (PPA)", "A long-term contract to buy electricity from a specific power plant, often a new wind or solar farm."],
    ["Precision", "How many bits are used for each number (for example 16, 8 or 4). Lower precision means more operations per second."],
    ["PUE", "Power usage effectiveness: total facility power divided by the power reaching the computers. 1.0 would be perfect."],
    ["Rack", "A standard steel cabinet holding servers and network gear, about the size of a tall refrigerator."],
    ["Reasoning model", "An AI model that works through a problem step by step before answering, using more computation per answer."],
    ["Redundancy", "Spare equipment (N+1, 2N) that takes over if something fails, so service never stops."],
    ["Server", "A computer built to run in a data center, without a screen or keyboard."],
    ["Substation", "A facility that steps electricity down from transmission voltage; large campuses often have their own."],
    ["Tier (Uptime)", "The Uptime Institute's rating of a data center's resilience, from Tier I (basic) to Tier IV (fault tolerant)."],
    ["Token", "A small piece of text (often part of a word) that language models read and write one at a time."],
    ["TPU", "Tensor processing unit: Google's own AI chip."],
    ["Training", "Teaching a model by showing it data and adjusting its parameters to reduce its errors."],
    ["Training run", "One full training of a model, from the first step to the finished model."],
    ["UPS", "Uninterruptible power supply: batteries and electronics that keep power steady and bridge the seconds before generators start."],
    ["WUE", "Water usage effectiveness: liters of water used per kilowatt-hour of computing."],
  ];
  const letters = [...new Set(G.map((g) => g[0][0].toUpperCase()))];
  await page("glossary", "Glossary",
    '<p class="dc-kicker">The AI hub · Reference</p><h1>Glossary</h1><p class="dc-lead">The words you will meet on this site, from accelerator to WUE.</p><p class="ai-gloss-nav">' + letters.map((l) => '<a href="#g-' + l + '">' + l + "</a>").join("") + "</p>" +
    '<dl class="ai-gloss">' + G.map((g, i) => { const l = g[0][0].toUpperCase(), first = G.findIndex((x) => x[0][0].toUpperCase() === l) === i; return "<dt" + (first ? ' id="g-' + l + '"' : "") + ">" + g[0] + "</dt><dd>" + g[1] + "</dd>"; }).join("") + "</dl>" +
    '<p><a href="ai-hub.html">← The AI hub</a></p>',
    "Glossary of data center and AI terms", "Plain-language definitions of data center and AI terms: FLOP, GPU, H100-equivalent, inference, PUE, WUE, liquid cooling and more.");

  await page("models", "AI models", '<p class="dc-kicker">The AI hub · Data</p><h1>AI models</h1><p class="dc-lead">Every notable AI model since 1950 that Epoch AI tracks, placed by how much computation it took to train. The upward sweep is why AI needs ever larger data centers.</p><div class="ai-models"></div>',
    "Every notable AI model: training compute, chips and cost", M.count.toLocaleString("en-US") + " notable AI models since 1950 on one interactive chart, with training compute, parameters, chips, training cost and access.");
  await page("chips", "AI chips", '<p class="dc-kicker">The AI hub · Data</p><h1>AI chips</h1><p class="dc-lead">The accelerators that train and run AI, by speed, memory, power and launch price. Read <a href="learn-chips.html">AI chips, explained</a> for what the numbers mean.</p><div class="ai-chips"></div>',
    "AI chips compared: speed, memory, power and price", "Every major AI accelerator from NVIDIA, Google, AMD, Amazon, Huawei and others, with performance, memory, power and launch price.");
  await page("compute", "Who owns the compute", '<p class="dc-kicker">The AI hub · Data</p><h1>Who owns the AI compute</h1><p class="dc-lead">How much AI computing power the largest companies own, how many AI chips each designer has sold, and which countries import them.</p><div class="ai-compute"></div>',
    "Who owns the world's AI chips", "AI computing power owned by Google, Microsoft, Meta, Amazon, Oracle and others, AI chips sold by NVIDIA and others, and AI chip imports by country.");
  say("pages: hub, " + LEARN.length + " explainers, glossary, models, chips, compute");

  // 3. menu, footer and the homepage card
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header.links = L([["Home", "index"], ["Map", "map"], ["AI Campuses", "ai"], ["News", "news"], ["Places", "places"], ["AI Hub", "ai-hub"], ["About", "about"], ["Contact", "contact"]]);
  ch.footer.columns = [
    { heading: "Explore", links: L([["World map", "map"], ["Command Center", "command"], ["Directory", "directory"], ["Compare sites", "compare"], ["Places", "places"], ["What's near me", "near"], ["Companies", "companies"], ["From space", "satellite"], ["What runs here?", "what-runs-here"], ["Remarkable sites", "remarkable"]]) },
    { heading: "AI & Pipeline", links: L([["AI campuses", "ai"], ["3D Campus Builder", "campus-3d"], ["Build timeline", "pipeline"], ["Proposed projects", "projects"], ["News", "news"], ["AI models", "models"], ["AI chips", "chips"], ["Who owns the compute", "compute"], ["Calculators", "calculators"]]) },
    { heading: "Learn", links: L([["AI hub", "ai-hub"], ["Inside a data center", "inside"], ["How the cloud works", "learn-cloud"], ["Field guide", "field-guide"], ["The debate", "debate"], ["Noise and heat", "neighbors"], ["History", "history"], ["Careers", "careers"], ["Glossary", "glossary"]]) },
    { heading: "About", links: L([["About", "about"], ["Methodology", "methodology"], ["Credits", "sources"], ["Open data", "data"], ["Contact", "contact"], ["Privacy", "privacy"], ["Terms", "terms"]]) },
  ];
  ch.footer.copyright = "© {year} Tenshi Systems · Sites © OpenStreetMap contributors (ODbL) · AI data: Epoch AI (CC BY 4.0)";
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  // the page editor carries a page's blocks as JSON (#builder-data); there is no read API for pages
  const bd = new DOMParser().parseFromString(await (await fetch("/sites/" + sid + "/builder/" + P.index, { cache: "no-store" })).text(), "text/html");
  const blocks = JSON.parse((bd.querySelector("#builder-data") || {}).textContent || "{}").blocks || [];
  if (blocks.length && !JSON.stringify(blocks).includes("ai-hub")) {
    const i = blocks.findIndex((b) => b.type === "columns");
    const cols = blocks[i];
    if (cols) {
      cols.data.areas.push({ heading: "The AI hub", text: "<p>How AI is trained and answers questions, what the chips do, how much power and water it takes, and every notable AI model since 1950 on one chart.</p>", button_text: "Open the AI hub", button_link: "ai-hub" });
      await api("PATCH", "/api/pages/" + P.index, { blocks });
    }
  }
  say("menu, footer and homepage card");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "ODC Matrix: the AI hub" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
