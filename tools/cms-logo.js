/* ODC Matrix: the logo -> Tenshi CMS (files from tools/make_logo.py in img/brand/). Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-logo.js")).text())
   1. uploads the logo (logo-600.png) and the link-preview card (og.png) to the media library (reused if already there)
   2. sets the logo in the business profile and the header (name hidden), the header button "Find a data center"
   3. template: the BRAND block (cms/brand.css, cms/brand.js) at the end of style.css and site.js, brand/logo.svg (the sharp
      header logo) and favicon.svg, and the tab icon in the layout
   4. puts the logo artwork on the About page (so the published site carries the card), deploys, reads the card's published
      address and sets it as the layout's default link-preview picture (tc-default-image), and deploys again. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-LOGO]", m); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body, form) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : { "X-Tenshi": "1", "Content-Type": "application/json" }, body: form || (body ? JSON.stringify(body) : undefined) });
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
  const deploy = async (note) => { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note }); say("deployed: " + (d.build && d.build.status)); };

  // 1. media
  const media = {};
  for (const x of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (x.title) media[x.title] = x.id;
  async function upload(title, path, alt, caption) {
    if (media[title]) return media[title];
    const blob = await (await raw(path)).blob();
    const fd = new FormData(); fd.append("files", new File([blob], path.split("/").pop(), { type: "image/png" }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!res.items || !res.items[0]) throw new Error("upload refused " + title);
    media[title] = res.items[0].id;
    await api("PATCH", "/api/media/" + media[title], { title, alt, caption, category: "Brand", tags: "logo" });
    say("uploaded " + title + " " + media[title]);
    return media[title];
  }
  // a new version of the artwork gets new titles (ODC.v), so the library keeps the old files and the new ones go up
  const V = O.v || "v2";
  const logo = await upload("only-data-centers-logo-" + V, "img/brand/logo-600.png", "ODC Matrix", "ODC Matrix logo");
  const card = await upload("only-data-centers-card-" + V, "img/brand/og.png", "ODC Matrix: data centers and AI, mapped", "The ODC Matrix logo");

  // 2. profile and header
  const biz = (await (await fetch("/sites/" + sid + "/business")).text()).match(/<script id="biz-data" type="application\/json">([\s\S]*?)<\/script>/);
  if (biz) {
    const profile = JSON.parse(biz[1]).profile || {};
    profile.company = Object.assign({}, profile.company || {}, { logo_media: logo });
    await api("POST", "/api/sites/" + sid + "/profile", profile);
  }
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const L = (a) => a.map(([label, link]) => ({ label, link }));
  ch.header = Object.assign(ch.header || {}, { enabled: true, logo_media: logo, show_name: false, cta_text: "Find a data center", cta_link: "directory",
    links: L([["Home", "index"], ["Map", "map"], ["AI campuses", "ai"], ["Pipeline", "pipeline"], ["News", "news"], ["AI hub", "ai-hub"], ["Places", "places"], ["Contact", "contact"]]) });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("profile and header logo " + logo);

  // 3. template
  const block = (live, body) => live.replace(/\n?\/\* BRAND-START \*\/[\s\S]*?\/\* BRAND-END \*\/\n?/g, "\n").trimEnd() + "\n/* BRAND-START */\n" + body + "\n/* BRAND-END */\n";
  for (const [path, src] of [["site.js", "cms/brand.js"], ["style.css", "cms/brand.css"]]) {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    await put(path, block(live, await (await raw(src)).text()));
  }
  await put("brand/logo.svg", await (await raw("img/brand/logo.svg")).text());
  if (!O.keepIcon) await put("favicon.svg", await (await raw("img/brand/favicon.svg")).text());   // keepIcon: leave the live tab icon alone
  const layoutText = async () => (new DOMParser().parseFromString(await (await fetch("/templates/" + TPL + "?file=layout.html.j2", { cache: "no-store" })).text(), "text/html").querySelector("textarea") || {}).value || "";
  const NL = String.fromCharCode(10);
  async function setHead(extra) {
    const lay = await layoutText();
    if (!lay.includes("</head>")) { say("layout: no </head> found, head links not set"); return; }
    const kept = lay.split(NL).filter((l) => !/rel=["']icon["']|apple-touch-icon|tc-default-image/.test(l)).join(NL);
    const next = kept.replace("</head>", extra.join(NL) + NL + "</head>");
    if (next !== lay) await put("layout.html.j2", next);
  }
  const ICON = ['  <link rel="icon" href="{{ asset(' + "'favicon.svg'" + ') }}" type="image/svg+xml">'];
  await setHead(ICON);
  say("template: BRAND block, logo.svg, favicon");

  // 4. the card on the About page, then its published address as the default link-preview picture
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { P[s || "index"] = +id; return ""; });
  if (P.about) {
    const bd = new DOMParser().parseFromString(await (await fetch("/sites/" + sid + "/builder/" + P.about, { cache: "no-store" })).text(), "text/html");
    const blocks = JSON.parse((bd.querySelector("#builder-data") || {}).textContent || "{}").blocks || [];
    if (blocks.length && !blocks.some((b) => b.type === "image" && String((b.data || {}).image) === String(card))) {
      const keep = blocks.filter((b) => !(b.type === "image" && (b.data || {}).caption === "The ODC Matrix logo"));   // replace an older logo picture
      keep.push(nb("image", { image: String(card), caption: "The ODC Matrix logo", width: "narrow" }));
      await api("PATCH", "/api/pages/" + P.about, { blocks: keep });
      say("About page: logo picture");
    }
  }
  if (!O.deploy) { window.ODC_DONE = true; return; }
  await deploy("ODC Matrix: the logo");
  const host = (typeof location !== "undefined" && /^https?:/.test(location.origin) && !/cms\.tenshisystems\.com/i.test(location.host) ? location.origin : "https://odcmatrix.com") + "/";
  let about = "";   // usually blocked across domains: then set tc-default-image by hand from the live about.html
  try { about = await (await fetch(host + "about.html?x=" + Date.now(), { cache: "no-store" })).text(); } catch (e) {}
  const m = about.match(/<main[\s\S]*?<img[^>]+src="([^"]*media\/[^"]+)"/);
  if (m) {
    const url = new URL(m[1], host).href;
    await setHead(ICON.concat(['  <meta name="tc-default-image" content="' + url + '">']));
    say("default link-preview picture " + url);
    await deploy("ODC Matrix: link-preview picture");
  } else say("could not read the card's address from about.html (cross-origin?): set tc-default-image by hand");
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
