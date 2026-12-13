# Only Data Centers

Every data center we can find, and the giant AI campuses being built, on one map:
https://onlydatacenters.tenshisystems.com (a native Tenshi CMS site, template `only-data-centers`).

## Rebuild the catalogue
1. `python tools/osm_dc.py` - every OpenStreetMap data center worldwide (QLever) -> data/raw/osm.json
2. Download Epoch AI's data into data/raw/epoch/ (https://epoch.ai/data/data_centers/data_centers.zip unzipped to
   data_centers/, plus gpu_clusters.csv), then `python tools/epoch.py` -> data/raw/epoch_dc.json (Nominatim geocodes cached in data/raw/geocode.json)
3. Boundaries in data/raw/geo/: Natural Earth admin 0 and admin 1 GeoJSON, Census cb_2024_us_county_500k.zip
4. `python tools/build_catalog.py` -> data/site/ (points.json, ai.json, summary.json, sites/<CC>.json)

## Publish to the CMS
Commit and push, then in a tab signed in to cms.tenshisystems.com:
```js
window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: <id>, deploy: true };
eval(await (await fetch(ODC.raw + "tools/cms-build.js")).text())
```
Front end: cms/dc.js and cms/dc.css (appended to Atlas's site.js and style.css).

## Licences
Sites (c) OpenStreetMap contributors, ODbL; our catalogue is a derived database under the ODbL.
AI campuses: Epoch AI, CC BY 4.0. Boundaries: Natural Earth and U.S. Census (public domain).
Tone: neutral and factual, fair to the industry; a source for every fact.
