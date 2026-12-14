/* Only Data Centers: facility profiles -> Tenshi CMS. Run in a tab signed in to the CMS:
     window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: 218, deploy: true };
     eval(await (await fetch(ODC.raw + "tools/cms-facility.js")).text())
   Lets the pages reach OpenStreetMap's API (outlines and edit history), USGS and EOX satellite tiles, then runs
   tools/cms-refresh.js (dc.js with the new record page, and the FAC block: cms/facility.js and .css) and deploys. */
(async () => {
  const O = Object.assign({ deploy: true }, window.ODC || {});
  const sid = O.siteId; if (!sid) throw new Error("set ODC.siteId");
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const sec = await (await fetch("/api/sites/" + sid + "/security", { headers: H })).json(); const st = sec.settings || sec;
  const hosts = ["api.openstreetmap.org", "basemap.nationalmap.gov", "tiles.maps.eox.at"];
  const r = await fetch("/api/sites/" + sid + "/security", { method: "PUT", headers: H, body: JSON.stringify({ extra_hosts: [...new Set((st.extra_hosts || []).concat(hosts))], report_only: !!st.report_only }) });
  if (!r.ok) throw new Error("security " + r.status + " " + (await r.text()).slice(0, 200));
  console.log("[ODC-FAC] security hosts added");
  eval(await (await fetch(O.raw + "tools/cms-refresh.js", { cache: "no-store" })).text());
})().catch((e) => { (window.ODC_LOG = window.ODC_LOG || []).push("STOPPED: " + e.message); window.ODC_DONE = true; });
