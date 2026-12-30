/* ODC Matrix: "A history of data centers, the cloud and AI" -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true, refresh: false };
     eval(await (await fetch(ODC.raw + "tools/cms-history.js")).text())
   Writes history.html (kept if edited in the CMS unless refresh), adds a card on the AI hub and a footer link.
   Illustrations: .dc-fig fig-history and fig-power-history (drawn by cms/ai.js); photos come from dc/photos.json. */
(async () => {
  const O = Object.assign({ deploy: true, refresh: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-HISTORY]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (method, url, body) => { const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.siteId;
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  const blocksOf = async (id) => JSON.parse(new DOMParser().parseFromString(await (await fetch("/sites/" + sid + "/builder/" + id, { cache: "no-store" })).text(), "text/html").querySelector("#builder-data").textContent).blocks;

  const tl = (items) => '<ol class="dc-timeline">' + items.map(([d, t]) => "<li><time>" + d + "</time><p>" + t + "</p></li>").join("") + "</ol>";

  const html =
    '<div class="ai-read"><p class="dc-kicker">The AI hub · History</p><h1>A history of data centers, the cloud and AI</h1>' +
    '<p class="dc-lead">Today\'s gigawatt AI campuses are the latest chapter in a story that began with a single room of vacuum tubes in 1946. Three threads run through it, and they have now come together: the buildings that house computers, the networks that link them, and the long effort to make machines that learn.</p></div>' +
    '<div class="dc-fig fig-history"></div><p class="dc-small">Hover a dot for the story behind it.</p>' +
    '<div class="ai-read">' +

    "<h2>The computer room (1940s–1950s)</h2>" +
    "<p>The first data centers were simply the rooms that held the first computers. ENIAC, unveiled at the University of Pennsylvania in February 1946, filled about 1,800 square feet with some 18,000 vacuum tubes and drew around 150 kilowatts. Tubes burned out constantly, and the heat they gave off was a problem from the first day: keeping computers cool has been part of the job ever since.</p>" +
    "<p>Within five years computers became products. UNIVAC I went to the U.S. Census Bureau in 1951, and IBM's 701 and 704 followed into government labs, aircraft makers and insurers. Each needed its own room, its own power and air conditioning, and a staff to run it.</p>" +
    tl([["1946", "ENIAC is unveiled: the first general-purpose electronic computer."], ["1951", "UNIVAC I, the first commercial computer in the United States, is dedicated at the Census Bureau."], ["1954", "IBM's 704 brings floating-point arithmetic to scientific computing; NASA's predecessors and the national labs buy them."]]) +

    "<h2>Mainframes and the machine room (1960s–1970s)</h2>" +
    "<p>IBM's System/360, announced in 1964, gave businesses a family of compatible computers and set the shape of the corporate machine room for decades: rows of cabinets on a raised floor, cables and chilled air running beneath, an operator's console and a wall of tape drives. Time-sharing let many people use one machine from terminals, and in 1961 John McCarthy suggested that computing might one day be sold like electricity or water, an idea that would return as the cloud.</p>" +
    "<p>At the top end, supercomputers pushed power and cooling to the limit. Seymour Cray's Cray-1 of 1976 was shaped like a horseshoe to keep its wires short, and was cooled by Freon refrigerant flowing through its frame.</p>" +
    tl([["1961", "John McCarthy proposes computing as a public utility."], ["1964", "IBM announces System/360."], ["1976", "The Cray-1 supercomputer is delivered to Los Alamos."]]) +

    "<h2>Thinking machines: the first age of AI (1950–1997)</h2>" +
    "<p>The idea of artificial intelligence is as old as the computer. In 1950 Alan Turing asked whether machines could think and proposed a test. A 1956 workshop at Dartmouth gave the field its name, and in 1958 Frank Rosenblatt's Mark I Perceptron, funded by the U.S. Navy, learned to tell letters apart: an early ancestor of today's neural networks.</p>" +
    "<p>Progress was slower than promised. Funding collapsed in the 1970s and again in the late 1980s, the two \"AI winters\". Meanwhile the key idea for training deep networks, backpropagation, was popularized in 1986 but waited decades for enough data and computing power. The public milestone of the era came in 1997, when IBM's Deep Blue beat the world chess champion Garry Kasparov, using specialized chips and brute-force search rather than learning.</p>" +
    tl([["1950", "Alan Turing publishes \"Computing Machinery and Intelligence\"."], ["1956", "The Dartmouth workshop names the field of artificial intelligence."], ["1958", "The Mark I Perceptron is unveiled."], ["1970s", "The first AI winter."], ["1986", "Rumelhart, Hinton and Williams popularize backpropagation."], ["1997", "Deep Blue beats Garry Kasparov."]]) +

    "<h2>Networks and the internet (1969–2001)</h2>" +
    "<p>On October 29, 1969, the first message crossed the ARPANET, from UCLA to the Stanford Research Institute. By December it linked four sites. On January 1, 1983, the network switched to TCP/IP, the protocols the internet still uses, and in 1991 the World Wide Web, served from a NeXT computer at CERN, opened to everyone.</p>" +
    "<p>Personal computers spread computing to every desk, and businesses linked them to servers in back rooms. When the web took off in the late 1990s, companies needed somewhere to put servers with power, cooling and fast connections to many networks. Carrier hotels and colocation companies such as Equinix, founded in 1998, built them, and the term data center came into common use. The dot-com crash of 2000 to 2001 left a glut of buildings and fiber that the next wave would fill.</p>" +
    tl([["1969", "The first ARPANET message, from UCLA to SRI."], ["1981", "The IBM PC."], ["1983", "The ARPANET adopts TCP/IP: the birth of the internet."], ["1991", "The World Wide Web goes public."], ["1998", "Equinix is founded; colocation and internet exchanges spread."], ["2000–2001", "The dot-com bust leaves spare data centers and fiber behind."]]) +

    "<h2>Google and the warehouse-scale computer (1998–2010)</h2>" +
    "<p>Google, founded in 1998, took a different path from the expensive servers of the day. It built racks from cheap PC parts, at first even laying motherboards on sheets of cork, and wrote software that expected hardware to fail. At enough scale, the building itself became the computer: Google's engineers later called it the warehouse-scale computer.</p>" +
    "<p>In 2006 Google opened a data center at The Dalles, Oregon, beside cheap hydropower on the Columbia River, an early sign that data centers would follow power rather than people. Virtualization let one server act as many, blade servers packed more into each rack, and in 2007 the industry group The Green Grid introduced PUE to measure how much power reached the computers.</p>" +
    tl([["1998", "Google is founded."], ["1999", "VMware ships virtualization for PCs; Salesforce launches software sold as a service."], ["2006", "Google opens The Dalles, Oregon."], ["2007", "The Green Grid introduces the PUE measure of efficiency."], ["2009", "Google engineers publish \"The Datacenter as a Computer\"."]]) +

    "<h2>The cloud (2006–2020)</h2>" +
    "<p>McCarthy's utility arrived in 2006, when Amazon Web Services began renting storage (S3) and computers (EC2) by the hour. Microsoft Azure and Google's cloud followed, and businesses began closing their own server rooms. The giant campuses of the cloud companies became known as hyperscale data centers.</p>" +
    "<p>Scale brought efficiency. Facebook opened its Prineville, Oregon, data center in 2011 and published its designs through the Open Compute Project, and in 2013 it opened Luleå, near the Arctic Circle, cooled largely by outside air. A study in the journal Science estimated that from 2010 to 2018 the computing done in the world's data centers grew about 550% while their energy use grew only about 6%.</p>" +
    tl([["2006", "Amazon Web Services launches S3 and EC2."], ["2010", "Microsoft Azure becomes generally available."], ["2011", "Facebook opens Prineville and starts the Open Compute Project."], ["2013", "Facebook opens Luleå, Sweden."], ["2010–2018", "Data center computing grows about 550%, energy use about 6% (Masanet and others, Science, 2020)."]]) +

    "<h2>Deep learning and the GPU (2006–2021)</h2>" +
    "<p>Graphics chips made for video games turned out to be ideal for neural networks. NVIDIA's CUDA, introduced with its GeForce 8800 generation in 2006 and 2007, let programmers use them for general computing. In 2012 AlexNet, trained on two gaming GPUs, won the ImageNet image-recognition contest by a wide margin and set off the deep learning boom.</p>" +
    "<p>Google bought DeepMind in 2014 and began running its own AI chip, the TPU, in its data centers in 2015. In 2016 DeepMind's AlphaGo beat Lee Sedol, one of the world's best Go players, four games to one. In 2017 Google researchers published the Transformer, the design behind today's language models, and in 2020 OpenAI's GPT-3, with 175 billion parameters, was trained on a supercomputer Microsoft built for it with 10,000 GPUs.</p>" +
    tl([["2006–2007", "NVIDIA introduces CUDA."], ["2012", "AlexNet wins ImageNet."], ["2015", "Google's TPU goes into service."], ["2016", "AlphaGo beats Lee Sedol."], ["2017", "\"Attention Is All You Need\" introduces the Transformer."], ["2020", "GPT-3, trained on a 10,000-GPU Microsoft supercomputer."]]) +

    "<h2>The generative AI boom (2022–today)</h2>" +
    "<p>ChatGPT launched on November 30, 2022, and became one of the fastest-adopted consumer products ever. The race to train ever larger models, and to serve them to hundreds of millions of people, turned AI chips into the scarcest product in technology and set off the largest data center building wave in history. The same year, Frontier at Oak Ridge became the first supercomputer to pass an exaflop.</p>" +
    "<p>In 2024 xAI built its Colossus cluster in Memphis in months, and Microsoft agreed to buy the output of the Three Mile Island Unit 1 nuclear reactor once restarted. In January 2025 OpenAI, Oracle and SoftBank announced Stargate, planning up to $500 billion of AI infrastructure. Today the largest AI campuses draw well over a gigawatt each: Epoch AI tracks 101 of them using about 21 GW now and about 54 GW when finished. See <a href=\"ai.html\">the AI campuses</a> and <a href=\"pipeline.html\">the pipeline</a>.</p>" +
    tl([["2022", "Frontier becomes the first exascale supercomputer; NVIDIA's H100 ships; ChatGPT launches on November 30."], ["2023", "GPT-4; data center spending on AI chips soars."], ["2024", "xAI's Colossus is built in Memphis; Microsoft signs for Three Mile Island's power."], ["2025", "Stargate is announced; AI campuses of a gigawatt and more rise in Texas, Louisiana, Ohio and beyond."], ["Today", "The 101 largest AI campuses draw about 21 GW, rising to about 54 GW (Epoch AI)."]]) +

    "<h2>Then and now</h2><p>Eighty years of computing in five machines.</p></div>" +
    '<div class="dc-fig fig-power-history"></div>' +
    '<div class="dc-tablewrap"><table class="dc-table dc-then"><thead><tr><th>Machine</th><th>Year</th><th>Power</th><th>Speed</th><th>Size</th></tr></thead><tbody>' +
    "<tr><td>ENIAC</td><td>1946</td><td>about 150 kW</td><td>about 5,000 additions a second</td><td>one room, about 1,800 sq ft</td></tr>" +
    "<tr><td>Cray-1</td><td>1976</td><td>about 115 kW</td><td>up to 160 million operations a second</td><td>one machine, with a bench of power supplies around it</td></tr>" +
    "<tr><td>Roadrunner</td><td>2008</td><td>about 2.3 MW</td><td>about 1 quadrillion operations a second (64-bit)</td><td>278 racks, about 5,200 sq ft</td></tr><tr><td>Frontier</td><td>2022</td><td>about 21 MW</td><td>about 1.1 quintillion operations a second (64-bit)</td><td>74 cabinets</td></tr>" +
    "<tr><td>Colossus 2 (AI campus)</td><td>today</td><td>about 1.7 GW (Epoch AI)</td><td>about 1.5 million H100-equivalents of AI chips</td><td>several buildings</td></tr>" +
    "</tbody></table></div>" +
    '<p class="dc-small">Speeds are not directly comparable: AI chips count lower-precision operations. Figures are rounded.</p>' +

    '<div class="ai-read"><h2>What the history suggests</h2>' +
    "<ul class=\"dc-checks\"><li><b>Efficiency and growth go together.</b> Every generation has done far more computing per watt, and every generation has found uses for even more computing.</li>" +
    "<li><b>Location follows power.</b> Computers moved from city basements to carrier hotels near networks, then to rivers and cold climates for cheap power and cooling, and now wherever a gigawatt can be found.</li>" +
    "<li><b>Booms overbuild, and the overbuild gets used.</b> The fiber and buildings left by the dot-com bust carried the cloud a decade later.</li>" +
    "<li><b>AI waited for the hardware.</b> The ideas behind neural networks are decades old; what changed was data, GPUs and data centers big enough to train on them.</li></ul>" +
    '<p class="ai-note"><b>See it in numbers:</b> every notable AI model since 1950 is on <a href="models.html">one chart</a>, and the <a href="debate.html">debate page</a> weighs what today\'s building wave means for communities.</p>' +
    '<p class="dc-small">Sources: Computer History Museum; U.S. Census Bureau; IBM archives; Lawrence Livermore, Los Alamos and Oak Ridge National Laboratories; L. A. Barroso and U. Hölzle, <i>The Datacenter as a Computer</i> (2009); E. Masanet and others, "Recalibrating global data center energy-use estimates", <i>Science</i> (2020); Epoch AI, <a href="https://epoch.ai/data" target="_blank" rel="noopener">AI models and AI data centers</a> (CC BY 4.0); company announcements. Photos from Wikimedia Commons, credited under each.</p>' +
    '<p><a href="ai-hub.html">← The AI hub</a></p></div>';

  let id = P.history, isNew = !id;
  if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title: "History", slug: "history" })).id; P.history = id; }
  if (isNew || O.refresh) await api("PATCH", "/api/pages/" + id, { title: "History", blocks: [nb("html", { html })], in_menu: false,
    seo_title: "A history of data centers, the cloud and AI, 1946 to today | ODC Matrix",
    seo_description: "From ENIAC's room of vacuum tubes to gigawatt AI campuses: the history of data centers, the internet and cloud computing, and artificial intelligence, with photos and a timeline." });
  say("history page " + id);

  if (P["ai-hub"]) {
    const blocks = await blocksOf(P["ai-hub"]);
    const b = blocks.find((x) => x.type === "html");
    if (b && !b.data.html.includes("history.html")) {
      b.data.html = b.data.html.replace('<a href="debate.html">', '<a href="history.html"><small>History</small><b>From ENIAC to AI campuses</b><span>Eighty years of data centers, the cloud and AI, with photos and a timeline.</span></a><a href="debate.html">');
      await api("PATCH", "/api/pages/" + P["ai-hub"], { blocks });
      say("AI hub card");
    }
  }
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = (ch.footer.columns || []).find((c) => c.heading === "The AI hub");
  if (col && !col.links.some((l) => l.link === "history")) { col.links.splice(1, 0, { label: "History", link: "history" }); await api("PUT", "/api/sites/" + sid + "/chrome", ch); say("footer link"); }
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "ODC Matrix: history of data centers, the cloud and AI" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
