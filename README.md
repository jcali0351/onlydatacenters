# Only Data Centers

Every data center we can find, and the giant AI campuses being built, on one map:
https://onlydatacenters.tenshisystems.com (a native Tenshi CMS site, template `only-data-centers`).

## Rebuild the catalogue
1. `python tools/osm_dc.py` - every OpenStreetMap data center worldwide (QLever) -> data/raw/osm.json
2. Download Epoch AI's data into data/raw/epoch/ (https://epoch.ai/data/data_centers/data_centers.zip unzipped to
   data_centers/, plus gpu_clusters.csv), then `python tools/epoch.py` -> data/raw/epoch_dc.json (Nominatim geocodes cached in data/raw/geocode.json)
3. Boundaries in data/raw/geo/: Natural Earth admin 0 and admin 1 GeoJSON, Census cb_2024_us_county_500k.zip
4. `python tools/build_catalog.py` -> data/site/ (points.json, ai.json, summary.json, sites/<CC>.json)

## Context (why here)
5. `python tools/context_osm.py` - towns, transmission substations, power plants from OpenStreetMap -> data/raw/ctx/
6. Downloads into data/raw/ctx/: owid-energy.csv (github.com/owid/energy-data), EIA annual_generation_state.xls and
   electricity/monthly/xls/table_5_06_b.xlsx, ACS 5-year table files acs-b01003/b19013/b17001.dat (www2.census.gov table-based
   summary file), WRI aqueduct-4-0-water-risk-data.zip unzipped to aq/ (needs pyogrio, openpyxl, xlrd)
7. `python tools/build_context.py` -> data/site/ctx/<CC>.json, data/site/grid.json, and the nearest town in points.json
8. `python tools/build_ai.py` -> data/site/ai/ (the AI hub)

## Publish to the CMS
Commit and push, then in a tab signed in to cms.tenshisystems.com:
```js
window.ODC = { raw: "https://raw.githubusercontent.com/jcali0351/onlydatacenters/<commit>/", siteId: <id>, deploy: true };
eval(await (await fetch(ODC.raw + "tools/cms-build.js")).text())
```
Then the AI hub: the same with tools/cms-ai.js. Options: refreshPages: ["sources"] rewrites just those pages.
Front end: cms/dc.js and cms/dc.css (appended to Atlas's site.js and style.css).

## Licences
Sites (c) OpenStreetMap contributors, ODbL; our catalogue is a derived database under the ODbL.
AI campuses: Epoch AI, CC BY 4.0. Boundaries: Natural Earth and U.S. Census (public domain).
Tone: neutral and factual, fair to the industry; a source for every fact.
