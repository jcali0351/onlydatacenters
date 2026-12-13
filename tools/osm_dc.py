"""Every data center in OpenStreetMap (telecom=data_center or building=data_center), worldwide, from QLever.

Writes data/raw/osm.json: [{id, name, operator, lat, lon, area_m2, tags...}]. OSM data is (c) OpenStreetMap
contributors, ODbL: keep the credit on the site. Run: python tools/osm_dc.py
"""
import json, os, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "raw", "osm.json")
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com)"
TAGS = ["name", "name:en", "operator", "owner", "brand", "website", "start_date", "addr:street", "addr:housenumber",
        "addr:city", "addr:state", "addr:postcode", "addr:country", "building:levels", "wikidata", "ref", "description",
        "construction", "disused", "abandoned", "telecom", "building"]

def var(t):
    return "v_" + t.replace(":", "_")

def query():
    opts = "\n".join(f'  OPTIONAL {{ ?o osmkey:{t.replace(":", "%3A") if False else t} ?{var(t)} }}' for t in TAGS if t not in ("telecom", "building"))
    q = f"""PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
PREFIX osm2rdf: <https://osm2rdf.cs.uni-freiburg.de/rdf#>
SELECT ?o ?kind ?c ?area {" ".join("?" + var(t) for t in TAGS if t not in ("telecom", "building"))} WHERE {{
  {{ ?o osmkey:telecom "data_center" . BIND("telecom" AS ?kind) }} UNION {{ ?o osmkey:building "data_center" . BIND("building" AS ?kind) }}
  ?o geo:hasGeometry/geo:asWKT ?g . BIND(geof:centroid(?g) AS ?c)
  OPTIONAL {{ ?o osm2rdf:area ?area }}
{opts}
}}"""
    # prefixed names can't hold ':' in the local part: use full IRIs for keys like addr:street
    q = q.replace("osmkey:" , "osmkey:")
    for t in TAGS:
        if ":" in t:
            q = q.replace(f"osmkey:{t} ", f"<https://www.openstreetmap.org/wiki/Key:{t}> ")
    return q

def main():
    q = query()
    req = urllib.request.Request("https://qlever.dev/api/osm-planet", data=urllib.parse.urlencode({"query": q}).encode(),
                                 headers={"Accept": "application/sparql-results+json", "User-Agent": UA})
    t0 = time.time()
    with urllib.request.urlopen(req, timeout=600) as r:
        d = json.load(r)
    rows = d["results"]["bindings"]
    out = {}
    for b in rows:
        iri = b["o"]["value"]
        oid = iri.rsplit("/", 2)[-2][0] + iri.rsplit("/", 1)[-1]   # .../way/123 -> w123
        wkt = b["c"]["value"]  # POINT(lon lat)
        lon, lat = map(float, wkt[wkt.index("(") + 1: wkt.index(")")].split())
        e = out.setdefault(oid, {"id": oid, "lat": round(lat, 6), "lon": round(lon, 6), "kinds": []})
        if b["kind"]["value"] not in e["kinds"]:
            e["kinds"].append(b["kind"]["value"])
        if "area" in b:
            e["area_m2"] = round(float(b["area"]["value"]))
        for t in TAGS:
            v = b.get(var(t))
            if v and t not in e:
                e[t] = v["value"]
    data = sorted(out.values(), key=lambda e: e["id"])
    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    named = sum(1 for e in data if e.get("name"))
    print(f"{len(data)} data centers ({named} named) in {time.time() - t0:.0f}s -> {OUT}")

if __name__ == "__main__":
    main()
