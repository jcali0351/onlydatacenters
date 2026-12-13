"""Context for every site and place -> data/site/ctx/<CC>.json and data/site/grid.json; adds the nearest town to points.json.

Per site (by id): nearest town; nearest transmission substation (60 kV+) and how many of 230 kV+ are within 10 km;
power plants (1 MW+) within 50 km, by source; WRI Aqueduct 4.0 water risks (baseline water stress, drought, river flood,
overall, water stress in 2050 business as usual); U.S. county census figures.
Per place (grid.json): each country's electricity mix (Our World in Data / Ember, CC BY), each U.S. state's mix (EIA,
2024) and average prices (EIA Electric Power Monthly table 5.6.B), state and county census figures (ACS 2024 5-year).

Inputs (tools/context_osm.py and downloads listed in README.md) in data/raw/ctx/. Run after tools/build_catalog.py:
python tools/build_context.py
"""
import collections, csv, glob, io, json, math, os, re, zipfile

import numpy as np
import openpyxl, xlrd, pyogrio, shapely
from shapely.geometry import Point
from shapely.strtree import STRtree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
CTX = os.path.join(RAW, "ctx")
SITE = os.path.join(ROOT, "data", "site")
US = {"Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
      "District of Columbia": "DC", "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
      "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN",
      "Mississippi": "MS", "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ",
      "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR",
      "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT",
      "Vermont": "VT", "Virginia": "VA", "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY", "Puerto Rico": "PR"}
FIPS = {"01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE", "11": "DC", "12": "FL", "13": "GA", "15": "HI",
        "16": "ID", "17": "IL", "18": "IN", "19": "IA", "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN",
        "28": "MS", "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND", "39": "OH",
        "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA",
        "54": "WV", "55": "WI", "56": "WY", "72": "PR"}

def km(a, b, c, d):
    la1, lo1, la2, lo2 = map(math.radians, (a, b, c, d))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(min(1, h)))

class Near:
    """Points [lat, lon, ...] with a tree for 'within r km' lookups."""
    def __init__(self, rows):
        self.rows = rows
        self.tree = STRtree(shapely.points(np.array([[r[1], r[0]] for r in rows])))
    def within(self, lat, lon, r_km):
        dl = r_km / 111.0
        dlo = dl / max(0.2, math.cos(math.radians(lat)))
        idx = self.tree.query(shapely.box(lon - dlo, lat - dl, lon + dlo, lat + dl))
        out = [(km(lat, lon, self.rows[i][0], self.rows[i][1]), self.rows[i]) for i in idx]
        return sorted((x for x in out if x[0] <= r_km), key=lambda x: x[0])

SRC = {"solar": "Solar", "wind": "Wind", "hydro": "Hydro", "nuclear": "Nuclear", "gas": "Gas", "coal": "Coal", "oil": "Oil", "diesel": "Oil",
       "biomass": "Bioenergy", "biogas": "Bioenergy", "waste": "Bioenergy", "geothermal": "Geothermal", "battery": "Battery"}

def water():
    p = os.path.join(CTX, "aq", "Aqueduct40_waterrisk_download_Y2023M07D05", "GDB", "Aq40_Y2023D07M05.gdb")
    meta, _, wkb, data = pyogrio.raw.read(p, layer="baseline_annual", columns=["pfaf_id", "bws_label", "drr_label", "rfr_label", "w_awr_def_tot_label"])
    geoms = shapely.from_wkb(wkb)
    fields = dict(zip(meta["fields"], data))
    fm, _, _, fd = pyogrio.raw.read(p, layer="future_annual", columns=["pfaf_id", "bau50_ws_x_l"], read_geometry=False)
    ff = dict(zip(fm["fields"], fd))
    f50 = dict(zip(ff["pfaf_id"], ff["bau50_ws_x_l"]))
    keep = [i for i, g in enumerate(geoms) if g is not None]
    tree = STRtree([geoms[i] for i in keep])
    def at(lat, lon):
        pt = Point(lon, lat)
        for k in tree.query(pt, predicate="intersects"):
            i = keep[k]
            lab = lambda f: (fields[f][i] or "").strip()
            return {"stress": lab("bws_label"), "drought": lab("drr_label"), "flood": lab("rfr_label"), "overall": lab("w_awr_def_tot_label"),
                    "stress_2050": (f50.get(fields["pfaf_id"][i]) or "").strip()}
        return None
    print("water: Aqueduct ready,", len(keep), "areas")
    return at

def census():
    def table(t):
        rows = {}
        with open(os.path.join(CTX, "acs-" + t + ".dat"), encoding="utf-8") as f:
            head = f.readline().strip().split("|")
            for line in f:
                if line.startswith(("0400000US", "0500000US")):
                    v = line.strip().split("|")
                    rows[v[0]] = dict(zip(head, v))
        return rows
    pop, inc, pov = table("b01003"), table("b19013"), table("b17001")
    out = {}
    for g, r in pop.items():
        def n(d, k):
            try:
                x = float(d.get(g, {}).get(k, ""))
                return x if x >= 0 else None
            except ValueError:
                return None
        p_all, p_pov = n(pov, "B17001_E001"), n(pov, "B17001_E002")
        out[g] = {"pop": n(pop, "B01003_E001"), "income": n(inc, "B19013_E001"), "poverty": round(p_pov / p_all * 100, 1) if p_all and p_pov is not None else None}
    print("census:", len(out), "states and counties")
    return out

def grid_countries():
    ne = json.load(open(os.path.join(RAW, "geo", "ne_10m_admin_0_countries.geojson"), encoding="utf-8"))
    a3 = {}
    for f in ne["features"]:
        p = f["properties"]
        i2 = p.get("ISO_A2_EH") if p.get("ISO_A2_EH") not in (None, "-99") else p.get("ISO_A2")
        i3 = p.get("ISO_A3_EH") if p.get("ISO_A3_EH") not in (None, "-99") else p.get("ISO_A3")
        if i2 and i3 and i2 != "-99":
            a3[i3] = i2
    a3.update({"FRA": "FR", "NOR": "NO"})
    keys = ["coal", "gas", "oil", "nuclear", "hydro", "wind", "solar", "biofuel", "other_renewables"]
    best = {}
    for r in csv.DictReader(open(os.path.join(CTX, "owid-energy.csv"), encoding="utf-8")):
        cc = a3.get(r["iso_code"])
        if not cc or not r[keys[0] + "_share_elec"]:
            continue
        y = int(r["year"])
        if cc not in best or y > best[cc]["year"]:
            def f(k):
                try:
                    return round(float(r[k]), 1)
                except (ValueError, KeyError):
                    return None
            mix = {k: f(k + "_share_elec") for k in keys}
            mix["other_renewables"] = f("other_renewables_share_elec_exc_biofuel")   # the plain column includes bioenergy again
            best[cc] = {"year": y, "mix": mix, "low_carbon": f("low_carbon_share_elec"),
                        "carbon": f("carbon_intensity_elec"), "demand_twh": f("electricity_demand"), "source": "Ember via Our World in Data"}
    print("grid: countries", len(best))
    return best

def grid_states():
    b = xlrd.open_workbook(os.path.join(CTX, "annual_generation_state.xls")).sheet_by_index(0)
    rows = [b.row_values(i) for i in range(2, b.nrows)]
    y = int(max(r[0] for r in rows if r[0]))
    gen = collections.defaultdict(lambda: collections.defaultdict(float))
    MAP = {"Coal": "coal", "Natural Gas": "gas", "Petroleum": "oil", "Nuclear": "nuclear", "Hydroelectric Conventional": "hydro", "Wind": "wind",
           "Solar Thermal and Photovoltaic": "solar", "Wood and Wood Derived Fuels": "biofuel", "Other Biomass": "biofuel", "Geothermal": "other_renewables",
           "Other Gases": "gas", "Other": "other", "Pumped Storage": "storage", "Total": "total"}
    for r in rows:
        if int(r[0] or 0) == y and r[2] == "Total Electric Power Industry" and r[1] != "US-TOTAL":
            gen[r[1].strip()][MAP.get(r[3], "other")] += float(r[4] or 0)
    out = {}
    for st, g in gen.items():
        tot = g.get("total") or 0
        if tot <= 0:
            continue
        mix = {k: round(max(0, g.get(k, 0)) / tot * 100, 1) for k in ["coal", "gas", "oil", "nuclear", "hydro", "wind", "solar", "biofuel", "other_renewables"]}
        out[st] = {"year": y, "mix": mix, "low_carbon": round(sum(mix[k] for k in ["nuclear", "hydro", "wind", "solar", "biofuel", "other_renewables"]), 1),
                   "generation_twh": round(tot / 1e6, 1), "source": "U.S. Energy Information Administration"}
    # prices: Electric Power Monthly table 5.6.B (year to date, this year and last)
    ws = openpyxl.load_workbook(os.path.join(CTX, "table_5_06_b.xlsx"), read_only=True).worksheets[0]
    vals = list(ws.iter_rows(values_only=True))
    period = (vals[1][0] or "").replace("by State, ", "").replace(" (Cents per Kilowatthour)", "").strip()
    cols = vals[3]
    for r in vals[4:]:
        st = US.get((r[0] or "").strip())
        if not st:
            continue
        num = lambda v: v if isinstance(v, (int, float)) else None
        out.setdefault(st, {})["price"] = {"residential": num(r[1]), "residential_prev": num(r[2]), "commercial": num(r[3]), "industrial": num(r[5]),
                                           "industrial_prev": num(r[6]), "all": num(r[9]), "all_prev": num(r[10]), "period": period, "this": cols[1], "last": cols[2]}
    print("grid: US states", len(out), "year", y, "prices", period)
    return out

def main():
    towns = Near(json.load(open(os.path.join(CTX, "towns.json"), encoding="utf-8")))
    subs = Near(json.load(open(os.path.join(CTX, "substations.json"), encoding="utf-8")))
    plants = Near(json.load(open(os.path.join(CTX, "plants.json"), encoding="utf-8")))
    at_water = water()
    acs = census()
    os.makedirs(os.path.join(SITE, "ctx"), exist_ok=True)
    for f in os.listdir(os.path.join(SITE, "ctx")):
        os.remove(os.path.join(SITE, "ctx", f))
    town_of = {}
    n_sub = n_wat = 0
    for path in glob.glob(os.path.join(SITE, "sites", "*.json")):
        cc = os.path.basename(path)[:-5]
        out = {}
        for s in json.load(open(path, encoding="utf-8")):
            lat, lon = s["lat"], s["lon"]
            c = {}
            t = towns.within(lat, lon, 30)
            if t:
                # prefer a bigger place when it is barely further away than a small one
                d, best = min(t[:8], key=lambda x: x[0] - min(6, math.log10(max(10, x[1][4] or 1000)) * 1.2))
                c["town"] = {"name": best[2], "km": round(d, 1), "pop": best[4] or None, "kind": best[3]}
                town_of[s["id"]] = best[2]
            ss = subs.within(lat, lon, 50)
            if ss:
                d, x = ss[0]
                c["substation"] = {"name": x[3], "kv": x[2], "operator": x[4], "km": round(d, 1), "ll": [x[0], x[1]],
                                   "hv_10km": sum(1 for dd, y in ss if dd <= 10 and y[2] >= 230), "within_10km": sum(1 for dd, _ in ss if dd <= 10)}
                n_sub += 1
            pp = plants.within(lat, lon, 50)
            if pp:
                by = collections.Counter()
                for d, x in pp:
                    by[SRC.get((x[3] or "").lower(), "Other")] += x[2]
                c["plants"] = {"count": len(pp), "mw": round(sum(x[2] for _, x in pp)), "by_source": {k: round(v) for k, v in by.most_common()},
                               "top": [{"name": x[4] or (SRC.get((x[3] or "").lower(), "Power") + " plant"), "source": SRC.get((x[3] or "").lower(), "Other"),
                                        "mw": x[2], "km": round(d, 1), "operator": x[5], "ll": [x[0], x[1]]} for d, x in sorted(pp, key=lambda p: -p[1][2])[:6]]}
            w = at_water(lat, lon)
            if w:
                c["water"] = w
                n_wat += 1
            if s.get("fips"):
                k = acs.get("0500000US" + s["fips"])
                if k:
                    c["county"] = k
            if c:
                out[s["id"]] = c
        json.dump(out, open(os.path.join(SITE, "ctx", cc + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    # the nearest town goes into points.json too, so the directory can search and show it
    pts = json.load(open(os.path.join(SITE, "points.json"), encoding="utf-8"))
    if "town" not in pts["cols"]:
        pts["cols"].append("town")
        for r in pts["rows"]:
            r.append(town_of.get(r[0], ""))
    else:
        i = pts["cols"].index("town")
        for r in pts["rows"]:
            r[i] = town_of.get(r[0], "")
    json.dump(pts, open(os.path.join(SITE, "points.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    grid = {"countries": grid_countries(), "us_states": grid_states(),
            "census": {"states": {FIPS[g[-2:]]: v for g, v in acs.items() if g.startswith("0400000US") and g[-2:] in FIPS},
                       "year": "2020-2024 (ACS 5-year)"}}
    json.dump(grid, open(os.path.join(SITE, "grid.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    total = sum(1 for _ in town_of)
    print(f"towns for {total} sites, substations for {n_sub}, water for {n_wat}")
    for f in ["grid.json", "points.json"]:
        print(f, round(os.path.getsize(os.path.join(SITE, f)) / 1e3), "kB")
    print("ctx", round(sum(os.path.getsize(p) for p in glob.glob(os.path.join(SITE, "ctx", "*.json"))) / 1e3), "kB")

if __name__ == "__main__":
    main()
