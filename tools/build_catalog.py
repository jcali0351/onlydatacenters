"""Merge the sources into one catalogue of data center sites -> data/site/.

Inputs: data/raw/osm.json (tools/osm_dc.py), data/raw/epoch_dc.json (tools/epoch.py), boundaries in data/raw/geo/
(Natural Earth countries and states/provinces, U.S. Census counties).

1. OpenStreetMap features close together (300 m) that are the same operator, or that have no name or operator, are one
   site: a campus outline and its buildings become one record (largest footprint kept, buildings counted).
2. Each site gets its country, state/province and (U.S.) county.
3. Each Epoch AI campus joins the OSM site it sits on (within 3 km, same owner or operator), or stands as its own site.
4. Output:
   data/site/points.json   compact rows for the map, directory and search (one array per site, see COLS)
   data/site/ai.json       the AI campuses in full (Epoch AI, CC BY 4.0)
   data/site/sites/<CC>.json  per-country detail records for the record page
   data/site/summary.json  counts by country, state, county and operator
Run: python tools/build_catalog.py
"""
import datetime, collections, json, math, os, re, shutil, unicodedata, zipfile, io

import shapefile  # pyshp
from shapely.geometry import shape, Point
from shapely.strtree import STRtree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
SITE = os.path.join(ROOT, "data", "site")

OPERATOR_ALIASES = {
    "amazon web services": "Amazon Web Services", "aws": "Amazon Web Services", "amazon": "Amazon Web Services",
    "amazon data services": "Amazon Web Services", "amazon.com": "Amazon Web Services",
    "quality technology services": "QTS", "qts data centers": "QTS", "qts": "QTS",
    "vantage": "Vantage Data Centers", "vantage data centers": "Vantage Data Centers",
    "data4 italia": "Data4", "data4": "Data4", "cogent communications": "Cogent", "apple inc.": "Apple", "apple": "Apple",
    "meta platforms": "Meta", "facebook": "Meta", "meta": "Meta", "google llc": "Google", "google": "Google",
    "microsoft corporation": "Microsoft", "microsoft": "Microsoft", "equinix, inc.": "Equinix", "equinix": "Equinix",
    "digital realty trust": "Digital Realty", "digital realty": "Digital Realty", "stack infrastructure": "STACK Infrastructure",
    "ntt global data centers": "NTT", "ntt": "NTT", "ntt data": "NTT", "cyrusone": "CyrusOne", "switch": "Switch",
    "coresite": "CoreSite", "aligned": "Aligned Data Centers", "aligned data centers": "Aligned Data Centers",
    "oracle": "Oracle", "oracle corporation": "Oracle", "coreweave": "CoreWeave", "xai": "xAI", "spacexai": "xAI",
}

SHORT = {"US": "United States", "GB": "United Kingdom", "RU": "Russia", "KR": "South Korea", "KP": "North Korea", "CZ": "Czechia",
         "CD": "DR Congo", "CG": "Republic of the Congo", "TW": "Taiwan", "VN": "Vietnam", "LA": "Laos", "IR": "Iran", "SY": "Syria",
         "BO": "Bolivia", "VE": "Venezuela", "TZ": "Tanzania", "MD": "Moldova", "MK": "North Macedonia", "BN": "Brunei", "PS": "Palestine"}
US_STATES = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut",
    "DE": "Delaware", "DC": "District of Columbia", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana",
    "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan",
    "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire",
    "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas",
    "UT": "Utah", "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming", "PR": "Puerto Rico"}

def norm_op(v):
    v = (v or "").strip()
    if not v:
        return ""
    return OPERATOR_ALIASES.get(v.lower(), v)

EXCLUDE_NAME_RE = re.compile(
    r"\b(chick-fil-a|hiring center|process server|nail salon|barber\s*shop|hair salon|auto repair|car wash|laundromat|pizza|restaurant|cafe|coffee shop|dentist|dental|chiropractic|veterinar\w*|pet grooming|daycare|preschool)\b",
    re.I,
)

def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:70] or "site"

def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))

# ---------- boundaries ----------
def load_polys():
    ne0 = json.load(open(os.path.join(RAW, "geo", "ne_10m_admin_0_countries.geojson"), encoding="utf-8"))
    countries = []
    for f in ne0["features"]:
        p = f["properties"]
        iso = p.get("ISO_A2_EH") if p.get("ISO_A2_EH") not in (None, "-99") else p.get("ISO_A2")
        if iso in (None, "-99"):
            iso = {"France": "FR", "Norway": "NO", "Kosovo": "XK"}.get(p.get("NAME"), "")
        countries.append((shape(f["geometry"]), iso, SHORT.get(iso) or p.get("NAME_EN") or p.get("NAME")))
    ne1 = json.load(open(os.path.join(RAW, "geo", "admin1.geojson"), encoding="utf-8"))
    states = [(shape(f["geometry"]), f["properties"].get("iso_a2"), f["properties"].get("name_en") or f["properties"].get("name"),
               (f["properties"].get("iso_3166_2") or "").split("-")[-1]) for f in ne1["features"]]
    z = zipfile.ZipFile(os.path.join(RAW, "geo", "counties.zip"))
    r = shapefile.Reader(shp=io.BytesIO(z.read("cb_2024_us_county_500k.shp")), dbf=io.BytesIO(z.read("cb_2024_us_county_500k.dbf")))
    flds = [f[0] for f in r.fields[1:]]
    counties = []
    for sr in r.iterShapeRecords():
        rec = dict(zip(flds, sr.record))
        counties.append((shape(sr.shape.__geo_interface__), rec["GEOID"], rec["NAMELSAD"], rec["STUSPS"]))
    return countries, states, counties

class Finder:
    def __init__(self, items):
        self.items = items
        self.tree = STRtree([i[0] for i in items])
    def find(self, lon, lat, near_km=0):
        p = Point(lon, lat)
        for k in self.tree.query(p):
            if self.items[k][0].contains(p):
                return self.items[k]
        if near_km:   # on the coast: nearest shape within ~near_km
            k = self.tree.nearest(p)
            if k is not None and self.items[k][0].distance(p) < near_km / 111:
                return self.items[k]
        return None

# ---------- 1. OSM features -> sites ----------
def osm_sites():
    feats = json.load(open(os.path.join(RAW, "osm.json"), encoding="utf-8"))
    for f in feats:
        f["op"] = norm_op(f.get("operator") or f.get("owner") or f.get("brand"))
        f["nm"] = (f.get("name:en") or f.get("name") or "").strip()
    parent = list(range(len(feats)))
    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    grid = collections.defaultdict(list)
    for i, f in enumerate(feats):
        grid[(round(f["lat"] / 0.005), round(f["lon"] / 0.005))].append(i)
    for i, f in enumerate(feats):
        gy, gx = round(f["lat"] / 0.005), round(f["lon"] / 0.005)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                for j in grid.get((gy + dy, gx + dx), []):
                    if j <= i:
                        continue
                    g = feats[j]
                    if km((f["lat"], f["lon"]), (g["lat"], g["lon"])) > 0.3:
                        continue
                    same_op = f["op"] and f["op"] == g["op"]
                    blank = (not f["nm"] and not f["op"]) or (not g["nm"] and not g["op"])
                    same_name = f["nm"] and f["nm"] == g["nm"]
                    if same_op or blank or same_name:
                        parent[root(j)] = root(i)
    groups0 = collections.defaultdict(list)
    for i in range(len(feats)):
        groups0[root(i)].append(feats[i])
    groups = []
    for g in groups0.values():
        ops = sorted({f["op"] for f in g if f["op"]})
        if len(ops) <= 1:
            groups.append(g)
            continue
        parts = {o: [f for f in g if f["op"] == o] for o in ops}
        for f in g:
            if not f["op"]:
                o = min(ops, key=lambda o: min(km((f["lat"], f["lon"]), (h["lat"], h["lon"])) for h in parts[o]))
                parts[o].append(f)
        groups.extend(parts.values())
    sites = []
    for g in groups:
        g.sort(key=lambda f: (-(f.get("area_m2") or 0)))
        main = next((f for f in g if f["nm"]), g[0])
        named = sorted({f["nm"] for f in g if f["nm"]})
        ops = collections.Counter(f["op"] for f in g if f["op"])
        area = max((f.get("area_m2") or 0) for f in g) or None
        biggest = g[0]
        s = {
            "osm": [f["id"] for f in g], "lat": biggest["lat"], "lon": biggest["lon"],
            "name": main["nm"], "aka": [n for n in named if n != main["nm"]][:6],
            "operator": ops.most_common(1)[0][0] if ops else "", "area_m2": area,
            "buildings": sum(1 for f in g if "building" in f["kinds"]) or None,
            "website": next((f["website"] for f in g if f.get("website")), ""),
            "opened": next((f["start_date"] for f in g if f.get("start_date")), ""),
            "levels": next((f["building:levels"] for f in g if f.get("building:levels")), ""),
            "wikidata": next((f["wikidata"] for f in g if f.get("wikidata")), ""),
            "address": next((" ".join(x for x in (f.get("addr:housenumber"), f.get("addr:street")) if x) for f in g if f.get("addr:street")), ""),
            "city": next((f["addr:city"] for f in g if f.get("addr:city")), ""),
            "postcode": next((f["addr:postcode"] for f in g if f.get("addr:postcode")), ""),
            "status": "Under construction" if any(f.get("construction") for f in g) else
                      ("Closed" if all(f.get("disused") or f.get("abandoned") for f in g) else "Operating"),
            "sources": ["osm"],
        }
        sites.append(s)
    print(len(feats), "OSM features ->", len(sites), "sites")
    return sites

# ---------- 3. AI campuses ----------
def owner_names(e):
    return {norm_op(o["name"]).lower() for o in e["owner"]} | {norm_op(e["name"].split()[0]).lower()}

def attach_ai(sites):
    ai = json.load(open(os.path.join(RAW, "epoch_dc.json"), encoding="utf-8"))
    joined = 0
    for e in ai:
        e["slug"] = slugify(e["name"])
        best = None
        if e["lat"] is not None and not e.get("approx"):
            names = owner_names(e)
            for s in sites:
                if s["lat"] is None or abs(s["lat"] - e["lat"]) > 0.05 or abs(s["lon"] - e["lon"]) > 0.07:
                    continue
                d = km((s["lat"], s["lon"]), (e["lat"], e["lon"]))
                op = (s["operator"] or "").lower()
                same = op and any(n and (n in op or op in n) for n in names)
                ok = (d < 3.0 and same) or (d < 1.0 and not op)
                if ok and (best is None or d < best[0]) and "ai" not in s:
                    best = (d, s)
        if best:
            s = best[1]
            joined += 1
        else:
            if e["lat"] is None:
                print("  AI campus without a place, listed only:", e["name"])
            s = {"osm": [], "lat": e["lat"], "lon": e["lon"], "name": "", "aka": [], "operator": "", "area_m2": None, "buildings": None,
                 "website": "", "opened": "", "levels": "", "wikidata": "", "address": e["address"], "city": "", "postcode": "",
                 "status": e["status"], "sources": []}
            sites.append(s)
        s["ai"] = e["slug"]
        s["ai_name"] = e["name"]
        if s["name"] and s["name"] != e["name"]:   # the AI campus is known by Epoch's name; OSM's becomes an alias
            s["aka"] = [s["name"]] + [a for a in s["aka"] if a != e["name"]]
        s["name"] = e["name"]
        owner = next((o["name"] for o in e["owner"]), "")
        if owner and not s["operator"]:
            s["operator"] = norm_op(owner)
        s["status"] = e["status"]
        s["power_mw"] = e["power_mw"]
        s["power_mw_planned"] = e["power_mw_planned"]
        s["approx"] = bool(e.get("approx"))
        if not s["address"]:
            s["address"] = e["address"]
        s["sources"].append("epoch")
    print(len(ai), "AI campuses,", joined, "joined to an OSM site")
    return ai

# ---------- main ----------
COLS = ["id", "lat", "lon", "name", "operator", "cc", "state", "county", "area_m2", "status", "flags", "power_mw"]

def main():
    sites = osm_sites()
    ai = attach_ai(sites)
    countries, states, counties = load_polys()
    fc, fs, fk = Finder(countries), Finder(states), Finder(counties)
    names = {}
    for s in sites:
        if s["lat"] is None:
            s.update(cc="", country="", state="", state_code="", county="", fips="")
            continue
        c = fc.find(s["lon"], s["lat"], near_km=15)
        s["cc"], s["country"] = (c[1], c[2]) if c else ("", "")
        st = fs.find(s["lon"], s["lat"], near_km=15)
        s["state"], s["state_code"] = (st[2], st[3]) if st else ("", "")
        if s["cc"] == "US":
            k = fk.find(s["lon"], s["lat"], near_km=5)
            s["county"], s["fips"] = (k[2], k[1]) if k else ("", "")
            if k:   # the Census county is exact at state lines; Natural Earth's states are not
                s["state_code"] = k[3]
                s["state"] = US_STATES.get(k[3], k[3])
        else:
            s["county"], s["fips"] = "", ""
    # ids: the AI campus slug, else the OSM id of the biggest feature
    for s in sites:
        s["id"] = s["ai"] if s.get("ai") else s["osm"][0]
        base = s["name"] or ((s["operator"] + " data center") if s["operator"] else "Data center")
        place = s["city"] or s.get("county") or s["state"] or s["country"]
        s["title"] = s["name"] or (base + (" in " + place if place else ""))
        s["slug"] = slugify(s["title"] + ("-" + place if s["name"] and place else ""))
        n = names.get(s["slug"], 0)
        names[s["slug"]] = n + 1
        if n:
            s["slug"] += "-" + str(n + 1)
    sites = [s for s in sites if s["lat"] is not None and (s.get("ai") or not EXCLUDE_NAME_RE.search(s.get("name") or ""))]
    sites.sort(key=lambda s: (-(s.get("power_mw_planned") or 0), -(s["area_m2"] or 0)))

    os.makedirs(os.path.join(SITE, "sites"), exist_ok=True)
    for f in os.listdir(os.path.join(SITE, "sites")):   # clear old files, not the folder (OneDrive can lock folders)
        os.remove(os.path.join(SITE, "sites", f))
    pts = []
    by_cc = collections.defaultdict(list)
    for s in sites:
        flags = ("a" if s.get("ai") else "") + ("~" if s.get("approx") else "") + ("n" if s["name"] else "")
        pts.append([s["id"], round(s["lat"], 5), round(s["lon"], 5), s["title"], s["operator"], s["cc"], (s["state_code"] if s["cc"] == "US" else "") or s["state"],
                    s["county"], s["area_m2"] or 0, s["status"], flags, round(s.get("power_mw_planned") or s.get("power_mw") or 0)])
        rec = {k: v for k, v in s.items() if v not in ("", None, [], 0) or k in ("lat", "lon")}
        by_cc[s["cc"] or "XX"].append(rec)
    json.dump({"cols": COLS, "rows": pts}, open(os.path.join(SITE, "points.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for cc, recs in by_cc.items():
        json.dump(recs, open(os.path.join(SITE, "sites", cc + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(ai, open(os.path.join(SITE, "ai.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    summ = {"updated": datetime.date.today().isoformat(), "total": len(sites), "named": sum(1 for s in sites if s["name"]), "ai": len(ai),
            "ai_power_mw": round(sum(e["power_mw"] or 0 for e in ai)), "ai_power_mw_planned": round(sum(e["power_mw_planned"] or 0 for e in ai)),
            "countries": collections.Counter(s["cc"] for s in sites if s["cc"]).most_common(),
            "country_names": {s["cc"]: s["country"] for s in sites if s["cc"]},
            "us_states": collections.Counter(s["state_code"] for s in sites if s["cc"] == "US" and s["state_code"]).most_common(),
            "us_counties": collections.Counter(f'{s["county"]}, {s["state_code"]}' for s in sites if s.get("county")).most_common(),
            "operators": collections.Counter(s["operator"] for s in sites if s["operator"]).most_common(200)}
    json.dump(summ, open(os.path.join(SITE, "summary.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    size = os.path.getsize(os.path.join(SITE, "points.json"))
    print(f"{len(sites)} sites in {len(summ['countries'])} countries; points.json {size/1e6:.2f} MB")
    print("top countries", summ["countries"][:10])
    print("top US states", summ["us_states"][:10])
    print("top operators", summ["operators"][:12])

if __name__ == "__main__":
    main()
