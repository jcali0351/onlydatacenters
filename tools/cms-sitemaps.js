/* Only Data Centers: the XML sitemaps (tools/build_sitemaps.py -> data/sitemaps/) -> the site's root, then deploy.
   Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-sitemaps.js")).text())
   Submit https://onlydatacenters.tenshisystems.com/sitemap-index.xml in Google Search Console. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  for (const f of ["sitemap-index.xml", "sitemap-pages.xml", "sitemap-facilities.xml", "sitemap-places.xml", "sitemap-companies.xml", "robots.txt"]) {
    const text = await (await fetch(O.raw + "data/sitemaps/" + f, { cache: "no-store" })).text();
    const r = await fetch("/api/templates/only-data-centers/file", { method: "PUT", headers: H, body: JSON.stringify({ path: f, text }) });
    if (!r.ok) throw new Error(f + " " + r.status + " " + (await r.text()).slice(0, 200));
    LOG.push(f + ": " + Math.round(text.length / 1024) + " KB");
  }
  if (O.deploy) { const d = await (await fetch("/api/sites/" + O.siteId + "/deploy", { method: "POST", headers: H, body: JSON.stringify({ note: "Only Data Centers: XML sitemaps" }) })).json(); LOG.push("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
