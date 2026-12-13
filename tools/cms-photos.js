/* Only Data Centers: photos -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-photos.js")).text())
   Uploads dc/photos.json (tools/commons_photos.py build), puts cms/photos.js and cms/photos.css in the template as the PHOTO
   block, and allows the Wikimedia image hosts. The photos themselves load from Wikimedia Commons with their credits. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  const LOG = (window.ODC_LOG = []); window.ODC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ODC-PHOTO]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (method, url, body) => { const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const sid = O.siteId, TPL = "only-data-centers";
  const put = (path, text) => api("PUT", "/api/templates/" + TPL + "/file", { path, text });
  await put("dc/photos.json", await raw("data/site/photos.json"));
  const block = (live, body) => live.replace(/\n?\/\* PHOTO-START \*\/[\s\S]*?\/\* PHOTO-END \*\/\n?/g, "\n").trimEnd() + "\n/* PHOTO-START */\n" + body + "\n/* PHOTO-END */\n";
  for (const [path, src] of [["site.js", "cms/photos.js"], ["style.css", "cms/photos.css"]]) {
    const live = await (await fetch("/t/" + TPL + "/" + path, { cache: "no-store" })).text();
    await put(path, block(live, await raw(src)));
  }
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: [...new Set((st.extra_hosts || []).concat(["upload.wikimedia.org", "thumb.wikimedia.org", "commons.wikimedia.org"]))], report_only: !!st.report_only });
  say("photos.json, PHOTO block, image hosts");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Data Centers: photos" }); say("deployed: " + (d.build && d.build.status)); }
  window.ODC_DONE = true;
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
