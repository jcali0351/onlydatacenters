/* Search titles and descriptions of the hand-made pages, the privacy page's text, and two repairs: the CMS removes <nav> tags,
   which left the guides' links run together and the 3D builder's path twice.
   Run in the CMS (signed in, any cms.tenshisystems.com page): paste this file into the console, or fetch and eval it.
   It changes only those; publish afterwards. Titles stay within 65 characters and descriptions within 160. */
const ODC_SEO = {
  index: ["ODC Matrix: data center map, AI campuses and 3D builder", "Map of 3,634 data centers in 119 countries and 101 AI campuses, with their power, owners, costs and news, plus calculators and a 3D campus builder."],
  ai: ["Largest AI data centers: power, chips and costs | ODC Matrix", null],
  calculators: ["Data center calculators: power, cooling, GPU cost | ODC Matrix", "Free data center calculators: power, water and carbon, GPU sizing, racks, cooling, construction and AI training cost, uptime tiers and latency."],
  careers: ["Data center careers: technician and trade jobs | ODC Matrix", "The jobs inside a data center, from facilities technicians and electricians to HVAC, fibre and network engineers, and how people get into them."],
  command: ["Command Center: live data center dashboard | ODC Matrix", null],
  data: ["Download data center data: CSV and GeoJSON | ODC Matrix", null],
  debate: [null, "The case for and against large data centers and AI campuses: jobs, taxes, electricity bills, water, emissions, land and noise, with the evidence."],
  "field-guide": ["Field guide to data center equipment | ODC Matrix", "How to recognise the equipment outside a data center: cooling towers, generators, substations and fibre vaults, and how racks changed since 2010."],
  history: ["History of data centers, the cloud and AI | ODC Matrix", "From ENIAC's vacuum tubes to gigawatt AI campuses: the history of data centers, the internet, the cloud and AI, with photos and a timeline."],
  inside: ["Inside a data center: power and cooling | ODC Matrix", null],
  "learn-answering": ["AI training vs. inference, explained | ODC Matrix", null],
  "learn-cloud": ["How the cloud works: from phone to data center | ODC Matrix", "What happens when you upload a photo or ask an AI a question: phone, cell tower, underground fibre, internet exchange, data center and storage."],
  methodology: ["How ODC Matrix is built: sources and method", null],
  models: ["AI models: training compute, chips and cost | ODC Matrix", null],
  near: ["Data centers near me: search by ZIP or city | ODC Matrix", null],
  neighbors: ["Data center noise and heat reuse explained | ODC Matrix", "How loud data centers are at different distances, compared with everyday sounds, and where their waste heat already warms homes, pools and farms."],
  pipeline: ["AI data center pipeline: what's being built | ODC Matrix", null],
  projects: ["Proposed data centers in the U.S. by county | ODC Matrix", null],
  remarkable: ["Remarkable data centers: bunkers and mines | ODC Matrix", "A nuclear bunker under Stockholm, old mines in Norway and Pennsylvania, 60 Hudson Street, a chapel in Barcelona and a capsule on the sea bed."],
  privacy: [null, "How ODC Matrix handles your data: no accounts or ads, visitor statistics with Google Analytics, contact messages and the services its maps use."],
  terms: [null, "Terms of use for ODC Matrix: how the map, data and downloads may be used, and how to credit the open-data sources behind them."],
  "what-runs-here": ["Which data centers run AI, games and streaming? | ODC Matrix", "Pick AI chat, cloud gaming, 4K streaming, stock trading or the public cloud and see the data centers and cable corridors that serve it."],
};
const ODC_PRIVACY =
  '<h1>Privacy</h1>' +
  '<p class="dc-lead">ODC Matrix has no accounts and no advertising. It counts visits with Google Analytics and loads some maps and pictures from other services. This page says what that involves.</p>' +
  '<h2>Visitor statistics</h2>' +
  '<p>Google Analytics, loaded through Google Tag Manager, records the pages you open, how far you scroll, searches on the site, links you follow to other sites, file downloads, video plays and whether a form was started or sent. It also records your device, browser, approximate location and the site that sent you here. It sets cookies whose names start with <code>_ga</code>, which can last up to two years. <a href="https://policies.google.com/technologies/partner-sites" rel="noopener" target="_blank">How Google uses this information</a>.</p>' +
  '<p>To opt out, block cookies for this site in your browser or install <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener" target="_blank">Google\'s opt-out add-on</a>. Everything on the site works without them.</p>' +
  '<h2>Messages you send</h2>' +
  '<p>Messages sent through the <a href="contact.html">contact form</a> reach the project inbox. Your email address is used only to reply.</p>' +
  '<h2>Saved in your own browser</h2>' +
  '<p>Your language, your list of sites to compare and your progress in the 3D campus builder stay in your browser. They are not sent to us. Clearing your browser\'s site data removes them.</p>' +
  '<h2>Services that load as you browse</h2>' +
  '<p>Some pages load content straight from other services, which see your IP address as any website does: map tiles from OpenStreetMap, aerial and satellite pictures from the U.S. Geological Survey and EOX, photographs from Wikimedia Commons, weather from Open-Meteo, British grid data from the Carbon Intensity API, news files from GitHub, and the homepage globe from tenshisystems.com.</p>' +
  '<h2>Questions</h2>' +
  '<p>Ask through the <a href="contact.html">contact form</a>. How the site and its data are licensed is on the <a href="terms.html">terms</a> and <a href="sources.html">credits</a> pages.</p>';
const ODC_GUIDES = ["map", "ai", "directory", "places", "models", "chips", "compute", "pipeline", "news", "projects", "compare", "command"];
const ODC_REPAIR = (slug, html) => slug === "campus-3d"
  ? html.replace(/^\s*<a href="index\.html">Home<\/a> \/ <a href="ai\.html">AI Campuses<\/a> \/ 3D Campus Builder/, "")
  : html.replace(/<\/div>((?:<a href="[^"]+">[^<]+<\/a>\s*){2,})<\/section>/, '</div><div class="dc-pg-links">$1</div></section>');
(async () => {
  const api = async (method, path, body) => {
    const r = await fetch(path, { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(method + " " + path + " " + r.status + " " + (await r.text()).slice(0, 200));
    return r.json().catch(() => ({}));
  };
  const ids = {};
  (await (await fetch("/sites/218/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { ids[s || "index"] = +id; return ""; });
  const missing = Object.keys(ODC_SEO).filter((s) => !ids[s]);
  if (missing.length) throw new Error("pages not found: " + missing.join(", "));
  const done = [];
  for (const [slug, [title, desc]] of Object.entries(ODC_SEO)) {
    const body = {};
    if (title) body.seo_title = title;
    if (desc) body.seo_description = desc;
    if (slug === "privacy") body.blocks = [{ id: "1951af53", type: "html", data: { html: ODC_PRIVACY } }];
    await api("PATCH", "/api/pages/" + ids[slug], body);
    done.push(slug);
  }
  for (const slug of ODC_GUIDES.concat("campus-3d")) {
    const doc = new DOMParser().parseFromString(await (await fetch("/sites/218/builder/" + ids[slug], { cache: "no-store" })).text(), "text/html");
    const bd = JSON.parse(doc.querySelector("#builder-data").textContent), blocks = bd.blocks || (bd.page || bd).blocks;
    if (!blocks || !blocks.length) throw new Error("no blocks for " + slug);
    let changed = false;
    blocks.forEach((b) => { if (b.type !== "html") return; const h = ODC_REPAIR(slug, b.data.html); if (h !== b.data.html) { b.data.html = h; changed = true; } });
    if (changed) { await api("PATCH", "/api/pages/" + ids[slug], { blocks }); done.push(slug + " repaired"); }
  }
  console.log("ODC SEO: " + done.length + " pages updated");
  return done;
})();
