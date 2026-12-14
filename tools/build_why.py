"""Only Data Centers: the "Why it's built here" facts for place pages -> data/site/why.json.

For every U.S. state, every U.S. county with 5+ sites and every country with 10+ sites, at the median position of its data
center sites:
  * climate over a full year (2025, hourly, Open-Meteo historical weather API, from ERA5 reanalysis; CC BY 4.0):
      free  = hours outside air can cool the servers on its own: dry bulb <= 24 C and dew point <= 15 C
              (ASHRAE's recommended server intake is 18-27 C; 3 C is left for the fans and the approach)
      evap  = hours outside air can do it with evaporative help: wet bulb <= 21 C (but not "free")
      chill = the remaining hours, when mechanical chillers carry the load
      mean temperature and the year's rain
  * the nearest major internet exchange metro (curated HUBS list below) and its distance
  * for U.S. states: the grid operator(s) and interconnection (GRID below; organised markets per FERC/EIA maps)
Run: python tools/build_why.py   (about 140 requests, paced; reuses data/raw/why-cache.json)
"""
import json, math, os, statistics, sys, time, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "data", "raw", "why-cache.json")
OUT = os.path.join(ROOT, "data", "site", "why.json")
YEAR = 2025

HUBS = [  # major internet exchange / interconnection metros [name, lat, lon]
    ("Ashburn / Northern Virginia", 39.04, -77.49), ("New York", 40.71, -74.01), ("Chicago", 41.88, -87.63), ("Dallas", 32.78, -96.80),
    ("Atlanta", 33.75, -84.39), ("Miami", 25.76, -80.19), ("Los Angeles", 34.05, -118.25), ("Silicon Valley", 37.37, -121.92),
    ("Seattle", 47.61, -122.33), ("Denver", 39.74, -104.99), ("Phoenix", 33.45, -112.07), ("Kansas City", 39.10, -94.58),
    ("Minneapolis", 44.98, -93.27), ("Houston", 29.76, -95.37), ("Salt Lake City", 40.76, -111.89), ("Portland / Hillsboro", 45.52, -122.68),
    ("Boston", 42.36, -71.06), ("Philadelphia", 39.95, -75.17), ("Columbus", 39.96, -83.00), ("Charlotte", 35.23, -80.84),
    ("Nashville", 36.16, -86.78), ("St. Louis", 38.63, -90.20), ("Las Vegas", 36.17, -115.14), ("Honolulu", 21.31, -157.86),
    ("Anchorage", 61.22, -149.90), ("San Juan", 18.47, -66.11), ("Toronto", 43.65, -79.38), ("Montreal", 45.50, -73.57),
    ("Vancouver", 49.28, -123.12), ("Mexico City", 19.43, -99.13), ("Querétaro", 20.59, -100.39), ("São Paulo", -23.55, -46.63),
    ("Fortaleza", -3.73, -38.52), ("Buenos Aires", -34.60, -58.38), ("Santiago", -33.45, -70.67), ("Bogotá", 4.71, -74.07),
    ("Lima", -12.05, -77.04), ("London", 51.51, -0.13), ("Amsterdam", 52.37, 4.90), ("Frankfurt", 50.11, 8.68), ("Paris", 48.86, 2.35),
    ("Dublin", 53.35, -6.26), ("Madrid", 40.42, -3.70), ("Marseille", 43.30, 5.37), ("Milan", 45.46, 9.19), ("Zurich", 47.38, 8.54),
    ("Vienna", 48.21, 16.37), ("Stockholm", 59.33, 18.07), ("Copenhagen", 55.68, 12.57), ("Oslo", 59.91, 10.75), ("Helsinki", 60.17, 24.94),
    ("Warsaw", 52.23, 21.01), ("Prague", 50.08, 14.44), ("Lisbon", 38.72, -9.14), ("Athens", 37.98, 23.73), ("Istanbul", 41.01, 28.98),
    ("Moscow", 55.76, 37.62), ("Tel Aviv", 32.09, 34.78), ("Dubai", 25.20, 55.27), ("Riyadh", 24.71, 46.68), ("Mumbai", 19.08, 72.88),
    ("Chennai", 13.08, 80.27), ("Delhi", 28.61, 77.21), ("Singapore", 1.35, 103.82), ("Jakarta", -6.21, 106.85), ("Kuala Lumpur", 3.14, 101.69),
    ("Bangkok", 13.76, 100.50), ("Hong Kong", 22.32, 114.17), ("Tokyo", 35.68, 139.69), ("Osaka", 34.69, 135.50), ("Seoul", 37.57, 126.98),
    ("Taipei", 25.03, 121.57), ("Shanghai", 31.23, 121.47), ("Beijing", 39.90, 116.41), ("Manila", 14.60, 120.98), ("Sydney", -33.87, 151.21),
    ("Melbourne", -37.81, 144.96), ("Perth", -31.95, 115.86), ("Auckland", -36.85, 174.76), ("Johannesburg", -26.20, 28.05),
    ("Cape Town", -33.92, 18.42), ("Lagos", 6.52, 3.38), ("Nairobi", -1.29, 36.82), ("Cairo", 30.04, 31.24)]

# U.S. grid: [operators, interconnection]. Organised wholesale markets (RTO/ISO) where they exist; elsewhere the utilities run
# their own balancing areas. "Mostly ... ; parts in ..." where a state is split.
GRID = {
    "AL": ["No organised market: Southeast utilities (Southern Company); TVA in the north", "Eastern"],
    "AK": ["Alaska's own small grids (Railbelt), not connected to the lower 48", "Alaska"],
    "AZ": ["No organised market: utilities (APS, SRP, TEP), most in the Western energy imbalance market", "Western"],
    "AR": ["MISO for most of the state; SPP in the west", "Eastern"],
    "CA": ["CAISO", "Western"],
    "CO": ["No organised RTO yet: utilities (Xcel) in western markets", "Western"],
    "CT": ["ISO New England", "Eastern"], "DE": ["PJM", "Eastern"], "DC": ["PJM", "Eastern"],
    "FL": ["No organised market: Florida utilities (FPL, Duke, TECO)", "Eastern"],
    "GA": ["No organised market: Georgia Power (Southern Company)", "Eastern"],
    "HI": ["Island grids (Hawaiian Electric), not connected to the mainland", "Hawaii"],
    "ID": ["No organised market: utilities (Idaho Power) in the Western energy imbalance market", "Western"],
    "IL": ["PJM in the Chicago area (ComEd); MISO downstate", "Eastern"],
    "IN": ["MISO for most of the state; PJM in the north-east", "Eastern"],
    "IA": ["MISO", "Eastern"], "KS": ["SPP", "Eastern"],
    "KY": ["PJM, MISO and TVA in different parts; LG&E-KU on its own", "Eastern"],
    "LA": ["MISO for most of the state; SPP in the north-west", "Eastern"],
    "ME": ["ISO New England", "Eastern"], "MD": ["PJM", "Eastern"], "MA": ["ISO New England", "Eastern"],
    "MI": ["MISO for most of the state; PJM in the south-west", "Eastern"], "MN": ["MISO", "Eastern"],
    "MS": ["MISO in the west and south; TVA in the north-east; Southern Company in the south-east", "Eastern"],
    "MO": ["MISO in the east; SPP in the west", "Eastern"],
    "MT": ["No organised market for most of the state (NorthWestern); MISO and SPP in the far east", "Western"],
    "NE": ["SPP", "Eastern"],
    "NV": ["No organised market: NV Energy, in the Western energy imbalance market", "Western"],
    "NH": ["ISO New England", "Eastern"], "NJ": ["PJM", "Eastern"],
    "NM": ["No organised market in the west (PNM, in the Western energy imbalance market); SPP in the east", "Western"],
    "NY": ["NYISO", "Eastern"],
    "NC": ["No organised market for most of the state (Duke Energy); PJM in the north-east", "Eastern"],
    "ND": ["MISO in the east; SPP in the west", "Eastern"],
    "OH": ["PJM", "Eastern"], "OK": ["SPP", "Eastern"],
    "OR": ["No organised market: utilities and the Bonneville Power Administration's federal hydro grid", "Western"],
    "PA": ["PJM", "Eastern"], "RI": ["ISO New England", "Eastern"],
    "SC": ["No organised market: Dominion Energy SC, Duke Energy and Santee Cooper", "Eastern"],
    "SD": ["SPP for most of the state; MISO in the east", "Eastern"],
    "TN": ["Tennessee Valley Authority (TVA)", "Eastern"],
    "TX": ["ERCOT for most of the state; SPP in the panhandle, MISO in the south-east, El Paso in the Western grid", "ERCOT"],
    "UT": ["No organised market: Rocky Mountain Power (PacifiCorp), in the Western energy imbalance market", "Western"],
    "VT": ["ISO New England", "Eastern"], "VA": ["PJM", "Eastern"],
    "WA": ["No organised market: utilities and the Bonneville Power Administration's federal hydro grid", "Western"],
    "WV": ["PJM", "Eastern"], "WI": ["MISO", "Eastern"],
    "WY": ["No organised market for most of the state (PacifiCorp, Black Hills); SPP in the east", "Western"],
    "PR": ["Puerto Rico's island grid (LUMA, PREPA)", "Puerto Rico"],
}


def km(a, b, c, d):
    p = math.pi / 180
    h = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def wetbulb(t, rh):  # Stull (2011), degrees C, rh in %
    return (t * math.atan(0.151977 * math.sqrt(rh + 8.313659)) + math.atan(t + rh) - math.atan(rh - 1.676331)
            + 0.00391838 * rh ** 1.5 * math.atan(0.023101 * rh) - 4.686035)


def climate(lat, lon, cache):
    key = "%.2f,%.2f" % (lat, lon)
    if key in cache:
        return cache[key]
    q = urllib.parse.urlencode({"latitude": round(lat, 2), "longitude": round(lon, 2), "start_date": "%d-01-01" % YEAR, "end_date": "%d-12-31" % YEAR,
                                "hourly": "temperature_2m,relative_humidity_2m,dew_point_2m,precipitation", "timezone": "UTC"})
    for i in range(5):
        try:
            req = urllib.request.Request("https://archive-api.open-meteo.com/v1/archive?" + q, headers={"User-Agent": "only-data-centers-build/1.0"})
            h = json.load(urllib.request.urlopen(req, timeout=90))["hourly"]
            break
        except Exception as e:
            print("  retry", key, e, file=sys.stderr)
            time.sleep(20 * (i + 1))
    else:
        raise SystemExit("open-meteo failed for " + key)
    free = evap = chill = 0
    ts = []
    for t, rh, dp in zip(h["temperature_2m"], h["relative_humidity_2m"], h["dew_point_2m"]):
        if t is None or rh is None or dp is None:
            continue
        ts.append(t)
        if t <= 24 and dp <= 15:
            free += 1
        elif wetbulb(t, rh) <= 21:
            evap += 1
        else:
            chill += 1
    n = free + evap + chill
    r = {"free": round(free * 8760 / n), "evap": round(evap * 8760 / n), "chill": round(chill * 8760 / n),
         "temp": round(statistics.mean(ts), 1), "rain": round(sum(p for p in h["precipitation"] if p)), "year": YEAR}
    cache[key] = r
    json.dump(cache, open(CACHE, "w", encoding="utf-8"))
    time.sleep(1.5)
    return r


def main():
    p = json.load(open(os.path.join(ROOT, "data", "site", "points.json"), encoding="utf-8"))
    c = {k: i for i, k in enumerate(p["cols"])}
    groups = {}
    for r in p["rows"]:
        cc, st, co = r[c["cc"]], r[c["state"]], r[c["county"]]
        groups.setdefault(("cc", cc), []).append(r)
        if cc == "US" and st:
            groups.setdefault(("st", st), []).append(r)
            if co:
                groups.setdefault(("co", st + "|" + co), []).append(r)
    cache = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
    out = {"year": YEAR, "source": "Open-Meteo historical weather (ERA5), CC BY 4.0", "us": {}, "county": {}, "cc": {}}
    for (kind, k), rows in sorted(groups.items()):
        if kind == "cc" and (len(rows) < 10 or k == "US"):
            continue
        if kind == "co" and len(rows) < 5:
            continue
        if kind == "st" and k not in GRID:
            continue
        lat = statistics.median(r[c["lat"]] for r in rows)
        lon = statistics.median(r[c["lon"]] for r in rows)
        hub = min(HUBS, key=lambda h: km(lat, lon, h[1], h[2]))
        rec = {"lat": round(lat, 2), "lon": round(lon, 2), "n": len(rows), "hub": hub[0], "hub_km": round(km(lat, lon, hub[1], hub[2]))}
        rec.update(climate(lat, lon, cache))
        if kind == "st":
            rec["grid"], rec["ic"] = GRID[k]
        print(kind, k, rec["free"], rec["hub"], rec["hub_km"])
        out[{"st": "us", "co": "county", "cc": "cc"}[kind]][k] = rec
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
