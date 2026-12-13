"""Epoch AI's frontier AI data centers (CC BY 4.0) -> data/raw/epoch_dc.json, with a place on the map.

Reads data/raw/epoch/data_centers/*.csv (download: https://epoch.ai/data/data_centers/data_centers.zip).
Each site gets: today's power, H100 equivalents and capital cost; its projected final size; status; owner and users with
Epoch's confidence tags; chip types; the timeline of construction notes; sources. Addresses are geocoded once with
OpenStreetMap Nominatim (1 request a second, cached in data/raw/geocode.json); a site Nominatim can't find falls back
to the nearest Epoch GPU cluster of the same name, or is left off the map.
Run: python tools/epoch.py
"""
import csv, datetime, json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
EP = os.path.join(RAW, "epoch", "data_centers")
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com)"
TODAY = datetime.date.today().isoformat()

def rows(name):
    return list(csv.DictReader(open(os.path.join(EP, name), encoding="utf-8")))

def num(v):
    try:
        return float(str(v).replace(",", ""))
    except ValueError:
        return None

def tagged(v):
    """'Microsoft #confident, OpenAI #speculative' -> [{name, confidence}]"""
    out = []
    for part in [p.strip() for p in (v or "").split(",") if p.strip()]:
        m = re.match(r"(.*?)\s*#(\w+)\s*$", part)
        out.append({"name": m.group(1).strip(), "confidence": m.group(2)} if m else {"name": part, "confidence": ""})
    return out

def links(md):
    return [{"title": t.strip(), "url": u} for t, u in re.findall(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", md or "")]

CACHE_F = os.path.join(RAW, "geocode.json")
CACHE = json.load(open(CACHE_F, encoding="utf-8")) if os.path.exists(CACHE_F) else {}

def geocode(q):
    if q in CACHE:
        return CACHE[q]
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": q, "format": "jsonv2", "limit": 1})
    time.sleep(1.1)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
            d = json.load(r)
    except Exception as e:
        print("  geocode failed", q, e)
        return None
    CACHE[q] = [float(d[0]["lat"]), float(d[0]["lon"])] if d else None
    json.dump(CACHE, open(CACHE_F, "w", encoding="utf-8"), indent=0)
    return CACHE[q]

# Sites without a usable street address: placed at their town or county and marked approximate on the site.
APPROX = {
    "DayOne Nusajaya": "Iskandar Puteri, Johor, Malaysia", "Google Mesa": "Mesa, Arizona", "OpenAI Stargate UAE": "Al Dhafra, Abu Dhabi",
    "Bridge Data Centres MY06": "Sedenak, Johor, Malaysia", "Amazon Madison Mega Site": "Canton, Mississippi",
    "Google Kansas City East": "Kansas City, Missouri", "YTL Johor": "Kulai, Johor, Malaysia", "Google Storey County": "Storey County, Nevada",
    "Google Waltham Cross": "Cheshunt, Hertfordshire", "Oracle Batam": "Batam, Indonesia", "Huawei Horinger": "Horinger County, Inner Mongolia",
    "China Mobile Horinger": "Horinger County, Inner Mongolia", "China Unicom Hohhot": "Hohhot, Inner Mongolia", "Nebius Mantsala": "Mantsala, Finland",
    "Envision Galaxy Ulanqab": "Ulanqab, Inner Mongolia", "Southgate Melbourne": "Melbourne, Victoria, Australia",
    "Alibaba Zhangbei": "Zhangbei County, Hebei", "Start Campus Sines Data Campus": "Sines, Portugal", "Microsoft Narvik Norway": "Narvik, Norway",
    "OpenAI Stargate Michigan": "Saline Township, Michigan", "OpenAI Stargate Milam": "Milam County, Texas",
    "OpenAI Stargate New Mexico": "Dona Ana County, New Mexico", "OpenAI Stargate Shackelford": "Shackelford County, Texas",
    "OpenAI Stargate Wisconsin": "Port Washington, Wisconsin",
}

def main():
    sites = rows("data_centers.csv")
    tl = {}
    for t in rows("data_center_timelines.csv"):
        tl.setdefault(t["Data center"], []).append(t)
    chips = {}
    for c in rows("data_center_chip_quantities.csv"):
        chips.setdefault(c["Data center"], []).append(c)
    gpu = list(csv.DictReader(open(os.path.join(RAW, "epoch", "gpu_clusters.csv"), encoding="utf-8")))
    gpu_ll = {g["Name"]: (num(g["latitude"]), num(g["longitude"])) for g in gpu if num(g["latitude"]) is not None}
    out = []
    for s in sites:
        name = s["Name"]
        steps = sorted(tl.get(name, []), key=lambda t: t["Date"])
        past = [t for t in steps if t["Date"] <= TODAY]
        now = past[-1] if past else None
        last = steps[-1] if steps else None
        power_now = num(now["Power (MW)"]) if now else num(s["Current power (MW)"])
        power_end = num(last["Power (MW)"]) if last else power_now
        if power_now and power_end and power_end > power_now * 1.05:
            status = "Operating and expanding"
        elif power_now:
            status = "Operating"
        elif steps:
            status = "Under construction"
        else:
            status = "Planned"
        ll = None
        addr = s["Address"].strip()
        if addr:
            ll = geocode(addr) or geocode(re.sub(r"^[^,]*\d[^,]*,\s*", "", addr))   # drop the street if the full address fails
        if not ll and name in gpu_ll:
            ll = list(gpu_ll[name])
        approx = False
        if not ll and name in APPROX:
            ll, approx = geocode(APPROX[name]), True
        out.append({
            "name": name, "country": s["Country"], "address": addr, "lat": ll[0] if ll else None, "lon": ll[1] if ll else None, "approx": approx,
            "status": status, "project": s["Project"],
            "power_mw": power_now, "power_mw_planned": power_end,
            "it_power_mw": num(now["IT power (MW)"]) if now else None,
            "h100e": num(s["Current H100 equivalents"]), "h100e_planned": num(last["H100 equivalents"]) if last else None,
            "capex_busd": num(s["Current total capital cost (2025 USD billions)"]),
            "capex_busd_planned": num(last["Total capital cost (2025 USD billions)"]) if last else None,
            "water_mgd": num(now["Water use (MGD)"]) if now and now["Water use (MGD)"] else None,
            "chips_now": [c.strip() for c in s["Current chip types"].split(",") if c.strip()],
            "chips_all": [c.strip() for c in s["All chip types"].split(",") if c.strip()],
            "owner": tagged(s["Owner"]), "users": tagged(s["Users"]),
            "investors": tagged(s["Investors"]), "builders": tagged(s["Construction companies"]), "energy": tagged(s["Energy companies"]),
            "timeline": [{"date": t["Date"], "note": t["Construction status"].strip(), "buildings": num(t["Buildings operational"]),
                          "power_mw": num(t["Power (MW)"]), "h100e": num(t["H100 equivalents"]), "projected": t["Date"] > TODAY} for t in steps],
            "chip_batches": [{"date": c["Date"], "chip": c["Chip type"], "units": num(c["Number of Units"])} for c in chips.get(name, [])],
            "sources": links(s["Selected Sources"]),
        })
        print(f"{name}: {status}, {power_now or 0:.0f} MW now -> {power_end or 0:.0f} MW, {'mapped' if ll else 'NOT MAPPED'}")
    json.dump(out, open(os.path.join(RAW, "epoch_dc.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(out), "sites,", sum(1 for o in out if o["lat"] is not None), "mapped")

if __name__ == "__main__":
    main()
