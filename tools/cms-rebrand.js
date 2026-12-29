/* ODC Matrix: the new name and logo -> Tenshi CMS. Run in a tab signed in to the CMS, after pushing the commit:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, write: false };
     eval(await (await fetch(ODC.raw + "tools/cms-rebrand.js")).text())
   write: false only lists what would change. write: true takes a CMS backup, then:
   1. uploads the logo and the link-preview card (img/brand/), and puts the old name's replacement and the logo in the
      business profile, header and footer (menus are kept as they are)
   2. renames every page whose blocks, title or search text carry the old name, and swaps the logo picture on About
   3. template: brand/logo.svg, brand/word.svg, favicon.svg, embed/map.html (then run tools/cms-refresh.js for the code)
   Then run tools/rebrand_pages.py on the server for the generated pages and translations, and deploy. cardUrl: sets the default link-preview picture. */
(async () => {
  const O = Object.assign({ write: false }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-REBRAND]", m); };
  const OLD = "Only Data" + " Centers", NEW = "ODC Matrix", TPL = "only-data-centers", sid = O.siteId;
  if (!sid || !O.raw) throw new Error("set ODC.siteId and ODC.raw");
  async function api(method, url, body, form) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : { "X-Tenshi": "1", "Content-Type": "application/json" }, body: form || (body ? JSON.stringify(body) : undefined) });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((f) => setTimeout(f, 2500 * (i + 1))); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 200));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const swap = (v) => typeof v === "string" ? v.replaceAll(OLD, NEW) : Array.isArray(v) ? v.map(swap) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) : v;
  const has = (v) => JSON.stringify(v).includes(OLD);
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });
  const dom = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");

  // read everything first
  const biz = JSON.parse((await dom("/sites/" + sid + "/business")).querySelector("#biz-data").textContent).profile;
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const ids = [...new Set([...(await dom("/sites/" + sid + "/pages")).querySelectorAll("[data-id]")].map((e) => +e.dataset.id).filter(Boolean))];
  const pages = [];
  for (let i = 0; i < ids.length; i += 6) pages.push(...await Promise.all(ids.slice(i, i + 6).map(async (id) => {
    const el = (await dom("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data"); if (!el) throw new Error("page " + id + " can't be read");
    const d = JSON.parse(el.textContent), p = d.page || d; return { id, blocks: d.blocks || p.blocks, title: p.title, seo_title: p.seo_title, seo_description: p.seo_description, slug: p.slug };
  })));
  if (pages.some((p) => !Array.isArray(p.blocks) || p.seo_title === undefined)) throw new Error("page data has an unexpected shape: " + JSON.stringify(Object.keys(pages[0])));
  const todo = pages.filter((p) => has(p) || p.slug === "sources");   // Sources becomes the Credits page, at the same address
  say("profile " + has(biz) + ", header/footer " + has(ch) + ", pages " + pages.length + ", to rename " + todo.length + ": " + todo.map((p) => p.slug).join(" "));
  if (!O.write) { window.ODC_DONE = true; return; }

  if (!O.cardUrl) {
    const b = await api("POST", "/api/sites/" + sid + "/backup", { note: "Before the ODC Matrix branding" }); say("backup " + JSON.stringify(b.backup).slice(0, 120));
    const media = {}; for (const x of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (x.title) media[x.title] = x.id;
    const up = async (title, path, alt) => {
      if (media[title]) return media[title];
      const fd = new FormData(); fd.append("files", new File([await (await raw(path)).blob()], title + ".png", { type: "image/png" }));
      const res = await api("POST", "/api/sites/" + sid + "/media", null, fd); if (!res.items || !res.items[0]) throw new Error("upload refused " + title);
      await api("PATCH", "/api/media/" + res.items[0].id, { title, alt, caption: "The ODC Matrix logo", category: "Brand", tags: "logo" }); say("uploaded " + title); return res.items[0].id;
    };
    const logo = await up("odc-matrix-logo", "img/brand/logo-600.png", NEW), card = await up("odc-matrix-card", "img/brand/og.png", NEW + ": data centers and AI, mapped");
    const profile = swap(biz); profile.company = Object.assign({}, profile.company, { logo_media: logo }); await api("POST", "/api/sites/" + sid + "/profile", profile);
    const chrome2 = swap(ch); chrome2.header = Object.assign({}, chrome2.header, { logo_media: logo, show_name: false }); let creditLinks = 0; (function walk(o) { if (!o || typeof o !== "object") return; if (/^sources(\.html)?$/.test(o.link || "")) { o.label = "Credits"; creditLinks++; } Object.values(o).forEach(walk); })(chrome2.footer); if (creditLinks !== 1) throw new Error("footer: expected one Sources link, found " + creditLinks);
    chrome2.footer.copyright = "© 2027 · Design by Tenshi Systems"; await api("PUT", "/api/sites/" + sid + "/chrome", chrome2); say("profile, header and footer");
    for (const p of todo) {
      const q = swap(p), body = {};
      if (p.slug === "index") {   // the small line above the hero logo keeps the old name, by the owner's choice
        const hero = q.blocks.find((b) => b.data && b.data.heading === NEW && "kicker" in b.data); if (!hero) throw new Error("homepage hero not found");
        hero.data.kicker = OLD;
      }
      if (p.slug === "about") q.blocks.forEach((b) => { if (b.type === "image" && (b.data || {}).caption === "The ODC Matrix logo") b.data.image = String(card); });
      if (has(p.blocks) || p.slug === "sources") body.blocks = q.blocks;
      if (p.slug === "sources") {
        const text = q.blocks.find((b) => b.data && /licences/.test(b.data.heading || "") && /<\/ul>\s*$/.test(b.data.body || "")); if (!text) throw new Error("Sources page: list not found");
        if (!text.data.body.includes("<strong>Design:</strong>")) text.data.body = text.data.body.replace("<ul>", '<ul><li><strong>Design:</strong> <a href="https://tenshisystems.com/">Tenshi Systems</a>.</li>').replace(/<\/ul>\s*$/, '<li><strong>News:</strong> headlines found through <a href="https://www.gdeltproject.org/">the GDELT Project</a>, each linking to its publisher.</li><li><strong>Fonts and software:</strong> <a href="https://rsms.me/inter/">Inter</a> and <a href="https://github.com/adobe-fonts/source-sans">Source Sans 3</a> (SIL Open Font License); 3D scenes drawn with <a href="https://threejs.org/">three.js</a> (MIT License).</li></ul>');
        text.data.heading = "Credits and licences"; q.title = "Credits"; if (q.seo_title) q.seo_title = "Credits and licences | " + NEW;
      }
      for (const k of ["title", "seo_title", "seo_description"]) if (q[k] !== p[k]) body[k] = q[k];
      await api("PATCH", "/api/pages/" + p.id, body);
    }
    say("pages renamed " + todo.length);
    for (const [to, from] of [["brand/logo.svg", "img/brand/logo.svg"], ["brand/word.svg", "img/brand/word.svg"], ["favicon.svg", "img/brand/favicon.svg"], ["embed/map.html", "cms/embed-map.html"],
      ...["es", "zh", "hi", "ar", "pt", "fr", "ru", "ja", "de", "ko", "id", "it", "nl", "sv"].map((c) => ["dc/i18n/" + c + ".json", "data/site/i18n/" + c + ".json"])]) await put(to, await (await raw(from)).text());
    await api("PATCH", "/api/templates/" + TPL, { name: NEW, description: "Server-room navy, steel and electric blue, for ODC Matrix. Copied from Atlas." });
    say("template files");
  } else {
    const box = (await dom("/templates/" + TPL + "?file=layout.html.j2")).querySelector("textarea"), lay = box ? box.value : "";
    if ((lay.match(/<meta name="tc-default-image"[^>]*>/g) || []).length !== 1) throw new Error("layout: tc-default-image not found once");
    await put("layout.html.j2", lay.replace(/<meta name="tc-default-image"[^>]*>/, '<meta name="tc-default-image" content="' + O.cardUrl + '">')); say("default link-preview picture " + O.cardUrl);
  }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
