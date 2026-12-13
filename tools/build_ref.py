"""Small reference files the project tracker needs in the daily GitHub job (which has no raw data):
  data/ref/us_counties.json  [state, county name, lat, lon, fips] for every U.S. county (Census gazetteer 2025)
  data/ref/us_towns.json     [state, town, lat, lon, county] for the towns next to catalogued sites (from data/site/points.json)
Run: python tools/build_ref.py   (downloads the gazetteer if data/raw/gaz_counties.zip is missing)
"""
import collections, io, json, os, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "data", "ref")
os.makedirs(REF, exist_ok=True)
gz = os.path.join(ROOT, "data", "raw", "gaz_counties.zip")
if not os.path.exists(gz):
    urllib.request.urlretrieve("https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_counties_national.zip", gz)
z = zipfile.ZipFile(gz)
lines = z.read(z.namelist()[0]).decode("latin-1").splitlines()
head = lines[0].split("|")
rows = []
for l in lines[1:]:
    r = dict(zip(head, [x.strip() for x in l.split("|")]))
    rows.append([r["USPS"], r["NAME"], round(float(r["INTPTLAT"]), 4), round(float(r["INTPTLONG"]), 4), r["GEOID"]])
json.dump(rows, open(os.path.join(REF, "us_counties.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
pts = json.load(open(os.path.join(ROOT, "data", "site", "points.json"), encoding="utf-8"))
c = {k: i for i, k in enumerate(pts["cols"])}
acc = collections.defaultdict(list)
for r in pts["rows"]:
    if r[c["cc"]] == "US" and r[c["town"]] and len(r[c["town"]]) >= 4:
        acc[(r[c["state"]], r[c["town"]])].append((r[c["lat"]], r[c["lon"]], r[c["county"]]))
towns = [[st, t, round(sum(p[0] for p in v) / len(v), 4), round(sum(p[1] for p in v) / len(v), 4), collections.Counter(p[2] for p in v if p[2]).most_common(1)[0][0] if any(p[2] for p in v) else ""]
         for (st, t), v in sorted(acc.items())]
json.dump(towns, open(os.path.join(REF, "us_towns.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(rows), "counties,", len(towns), "towns")
