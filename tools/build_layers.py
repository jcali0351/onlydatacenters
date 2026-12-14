"""Map layers for the main map and the Command Center -> data/site/layers.json

Reads the per-site context files (data/site/ctx/<CC>.json, from tools/build_context.py) and keeps, without repeats:
  subs    transmission substations nearest to a data center:      [lat, lon, kV, name]
  plants  power plants of 1 MW or more within 50 km of one:        [lat, lon, MW, source index, name]
  water   each site's water stress today (WRI Aqueduct 4.0) as 0-4 (low to extremely high), -1 for arid / low water use
They cover the land around the sites only, not every substation or plant on Earth; the map says so.
"""
import json, glob, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..", "data", "site")
SOURCES = ["Coal", "Gas", "Oil", "Nuclear", "Hydro", "Wind", "Solar", "Bioenergy", "Geothermal", "Battery", "Other"]


def stress(s):
    s = (s or "").lower()
    if not s:
        return None
    if "arid" in s:
        return -1
    if "extremely" in s:
        return 4
    if "medium" in s and "high" in s:
        return 2
    if "high" in s:
        return 3
    if "low" in s and "medium" in s:
        return 1
    if "low" in s:
        return 0
    return None


def main():
    subs, plants, water = {}, {}, {}
    for f in sorted(glob.glob(os.path.join(SITE, "ctx", "*.json"))):
        for sid, cx in json.load(open(f)).items():
            sb = cx.get("substation") or {}
            if sb.get("ll"):
                k = (round(sb["ll"][0], 4), round(sb["ll"][1], 4))
                subs.setdefault(k, [k[0], k[1], sb.get("kv") or 0, sb.get("name") or ""])
            for p in (cx.get("plants") or {}).get("top") or []:
                if not p.get("ll"):
                    continue
                k = (round(p["ll"][0], 4), round(p["ll"][1], 4))
                src = p.get("source") or "Other"
                plants.setdefault(k, [k[0], k[1], round(p.get("mw") or 0, 1),
                                      SOURCES.index(src) if src in SOURCES else len(SOURCES) - 1, p.get("name") or ""])
            w = stress((cx.get("water") or {}).get("stress"))
            if w is not None:
                water[sid] = w
    out = {"sources": SOURCES, "subs": list(subs.values()), "plants": sorted(plants.values(), key=lambda p: -p[2]), "water": water}
    with open(os.path.join(SITE, "layers.json"), "w") as fh:
        json.dump(out, fh, separators=(",", ":"), ensure_ascii=False)
    print(len(subs), "substations,", len(plants), "plants,", len(water), "sites with water stress")


if __name__ == "__main__":
    main()
