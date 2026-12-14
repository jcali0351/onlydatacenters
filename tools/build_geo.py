"""Lookup files for "What's near me": every U.S. ZIP code and every U.S. city, town and place with its coordinates, so the
finder can place a visitor without sending what they type to anyone (Census Bureau 2025 Gazetteer files, public domain).

  data/site/geo/zips.json    {"cols": ["zip", "lat", "lon"], "rows": [...]}           ZIP Code Tabulation Areas
  data/site/geo/places.json  {"cols": ["name", "st", "lat", "lon", "km2"], "rows": [...]}  incorporated places and CDPs

Run: python tools/build_geo.py  (downloads the gazetteers into data/raw/ if they are missing)
"""
import json, os, re, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(ROOT, "data", "raw"), os.path.join(ROOT, "data", "site", "geo")
URL = "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_{}_national.zip"
SUFFIX = re.compile(r"\s+(city and borough|city|town|township|village|borough|CDP|municipality|comunidad|zona urbana|urban county|"
                    r"consolidated government( \(balance\))?|metropolitan government( \(balance\))?|unified government( \(balance\))?|"
                    r"\(balance\)|city \(balance\))$", re.I)

def rows(kind):
    p = os.path.join(RAW, "gaz_" + kind + ".zip")
    if not os.path.exists(p):
        urllib.request.urlretrieve(URL.format(kind), p)
    z = zipfile.ZipFile(p)
    lines = z.read(z.namelist()[0]).decode("latin-1").splitlines()
    head = [h.strip() for h in lines[0].split("|")]
    return [dict(zip(head, [x.strip() for x in l.split("|")])) for l in lines[1:]]

def main():
    os.makedirs(OUT, exist_ok=True)
    zips = [[r["GEOID"], round(float(r["INTPTLAT"]), 4), round(float(r["INTPTLONG"]), 4)] for r in rows("zcta")]
    json.dump({"cols": ["zip", "lat", "lon"], "rows": zips, "source": "U.S. Census Bureau, 2025 Gazetteer (ZCTAs)"},
              open(os.path.join(OUT, "zips.json"), "w", encoding="utf-8"), separators=(",", ":"))
    places = []
    for r in rows("place"):
        name = SUFFIX.sub("", r["NAME"]).strip()
        places.append([name, r["USPS"], round(float(r["INTPTLAT"]), 4), round(float(r["INTPTLONG"]), 4), round(float(r["ALAND_SQMI"]) * 2.59, 1)])
    json.dump({"cols": ["name", "st", "lat", "lon", "km2"], "rows": places, "source": "U.S. Census Bureau, 2025 Gazetteer (places)"},
              open(os.path.join(OUT, "places.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for f in ("zips.json", "places.json"):
        print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
    print(len(zips), "ZIPs,", len(places), "places; e.g.", [p for p in places if p[0] in ("Ashburn", "Memphis", "Abilene")][:4])

if __name__ == "__main__":
    main()
