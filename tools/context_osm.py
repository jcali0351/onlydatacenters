"""Context from OpenStreetMap for every site (QLever): towns, high-voltage substations, power plants.

Writes data/raw/ctx/towns.json, substations.json, plants.json (gitignored; big). (c) OpenStreetMap contributors, ODbL.
Run: python tools/context_osm.py
"""
import json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "raw", "ctx")
os.makedirs(OUT, exist_ok=True)
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com)"
PRE = """PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
"""
K = lambda t: "<https://www.openstreetmap.org/wiki/Key:" + t + ">"

def run(q):
    req = urllib.request.Request("https://qlever.dev/api/osm-planet", data=urllib.parse.urlencode({"query": PRE + q}).encode(),
                                 headers={"Accept": "application/sparql-results+json", "User-Agent": UA})
    for i in range(4):
        try:
            with urllib.request.urlopen(req, timeout=900) as r:
                return json.load(r)["results"]["bindings"]
        except Exception as e:
            print("  retry", e)
            time.sleep(20 * (i + 1))
    raise SystemExit("QLever failed")

def pt(b):
    w = b["c"]["value"]
    lon, lat = map(float, w[w.index("(") + 1: w.index(")")].split())
    return round(lat, 5), round(lon, 5)

def v(b, k):
    return b[k]["value"] if k in b else ""

def towns():
    rows = run(f"""SELECT ?o ?c ?p ?name ?en ?pop WHERE {{
  ?o osmkey:place ?p . FILTER(?p IN ("city", "town")) ?o osmkey:name ?name .
  ?o geo:hasGeometry/geo:asWKT ?g . BIND(geof:centroid(?g) AS ?c)
  OPTIONAL {{ ?o {K("name:en")} ?en }} OPTIONAL {{ ?o osmkey:population ?pop }} }}""")
    out = {}
    for b in rows:
        lat, lon = pt(b)
        pop = re.sub(r"[^\d]", "", v(b, "pop").split(";")[0].split(".")[0])
        out[b["o"]["value"]] = [lat, lon, v(b, "en") or v(b, "name"), v(b, "p"), int(pop) if pop and len(pop) < 10 else 0]
    json.dump(list(out.values()), open(os.path.join(OUT, "towns.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "towns")

def maxv(s):
    best = 0
    for p in re.split(r"[;,/ ]+", s or ""):
        p = p.strip().lower().replace("kv", "000")
        if re.fullmatch(r"\d{3,7}", p):
            best = max(best, int(p))
    return best

def substations():
    rows = run(f"""SELECT ?o ?c ?v ?name ?op WHERE {{
  ?o osmkey:power "substation" . ?o osmkey:voltage ?v .
  ?o geo:hasGeometry/geo:asWKT ?g . BIND(geof:centroid(?g) AS ?c)
  OPTIONAL {{ ?o osmkey:name ?name }} OPTIONAL {{ ?o osmkey:operator ?op }} }}""")
    out = {}
    for b in rows:
        kv = maxv(v(b, "v")) // 1000
        if kv < 60:          # distribution substations are everywhere; keep transmission (60 kV and up)
            continue
        lat, lon = pt(b)
        out[b["o"]["value"]] = [lat, lon, kv, v(b, "name"), v(b, "op")]
    json.dump(list(out.values()), open(os.path.join(OUT, "substations.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "substations of 60 kV and up")

def mw(s):
    s = (s or "").strip().lower().replace(",", ".")
    m = re.match(r"([\d.]+)\s*(gw|mw|kw|w)?", s)
    if not m:
        return 0
    try:
        x = float(m.group(1))
    except ValueError:
        return 0
    return x * {"gw": 1000, "mw": 1, "kw": 0.001, "w": 1e-6}.get(m.group(2) or "mw", 1)

def plants():
    rows = run(f"""SELECT ?o ?c ?name ?src ?out ?op WHERE {{
  ?o osmkey:power "plant" .
  ?o geo:hasGeometry/geo:asWKT ?g . BIND(geof:centroid(?g) AS ?c)
  OPTIONAL {{ ?o osmkey:name ?name }} OPTIONAL {{ ?o {K("plant:source")} ?src }}
  OPTIONAL {{ ?o {K("plant:output:electricity")} ?out }} OPTIONAL {{ ?o osmkey:operator ?op }} }}""")
    out = {}
    for b in rows:
        cap = mw(v(b, "out"))
        if cap < 1:          # rooftop solar and small units
            continue
        lat, lon = pt(b)
        out[b["o"]["value"]] = [lat, lon, round(cap, 1), v(b, "src").split(";")[0], v(b, "name"), v(b, "op")]
    json.dump(list(out.values()), open(os.path.join(OUT, "plants.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "power plants of 1 MW and up")

if __name__ == "__main__":
    for f in (towns, substations, plants):
        t = time.time(); f(); print(f"  {time.time() - t:.0f}s")
