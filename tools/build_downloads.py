"""Open data downloads for the Data page -> data/downloads/ (gitignored; copied into the template's downloads/ folder by SSH
like the indexable pages).

  data-centers.csv / data-centers.geojson   every site in the catalogue (OpenStreetMap + Epoch AI): ODbL 1.0
  ai-campuses.csv                           the frontier AI campuses (Epoch AI, CC BY 4.0) with our page links
  company-capital-spending.csv              capital spending and revenue by fiscal year and quarter (SEC EDGAR, public domain)
  README.txt                                what each file holds, the licences and how to credit them

The project tracker is not offered: it is built from publishers' headlines.
Run after build_catalog.py, build_ai.py, edgar.py and build_pages.py (for the page addresses).
"""
import csv, datetime, glob, io, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "data", "site")
OUT = os.path.join(ROOT, "data", "downloads")
BASE = os.environ.get("ODC_BASE", "https://onlydatacenters.tenshisystems.com/").rstrip("/") + "/"
TODAY = datetime.date.today().isoformat()

def write_csv(name, header, rows):
    with open(os.path.join(OUT, name), "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f); w.writerow(header); w.writerows(rows)

def main():
    os.makedirs(OUT, exist_ok=True)
    pts = json.load(open(os.path.join(SITE, "points.json"), encoding="utf-8"))
    pages = json.load(open(os.path.join(SITE, "pages.json"), encoding="utf-8"))
    summ = json.load(open(os.path.join(SITE, "summary.json"), encoding="utf-8"))
    cn = summ["country_names"]
    c = {k: i for i, k in enumerate(pts["cols"])}
    osm = {}
    for f in glob.glob(os.path.join(SITE, "sites", "*.json")):
        for s in json.load(open(f, encoding="utf-8")):
            osm[s["id"]] = s.get("osm") or []
    OSMT = {"n": "node", "w": "way", "r": "relation"}
    head = ["id", "name", "operator", "latitude", "longitude", "location_approximate", "country_code", "country", "state", "county", "nearest_town",
            "status", "footprint_m2", "power_mw", "ai_campus", "page", "openstreetmap"]
    rows, feats = [], []
    for r in pts["rows"]:
        g = lambda k: r[c[k]]
        flags = g("flags") or ""
        page = BASE + (pages["site"].get(g("id")) or "site.html?id=" + g("id"))
        refs = " ".join("https://www.openstreetmap.org/" + OSMT[o[0]] + "/" + o[1:] for o in osm.get(g("id"), []) if o and o[0] in OSMT)
        row = [g("id"), g("name"), g("operator") or "", g("lat"), g("lon"), "yes" if "~" in flags else "no", g("cc") or "", cn.get(g("cc"), ""), g("state") or "",
               g("county") or "", g("town") or "", g("status") or "", round(g("area_m2")) if g("area_m2") else "", g("power_mw") or "", "yes" if "a" in flags else "no", page, refs]
        rows.append(row)
        feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [g("lon"), g("lat")]},
                      "properties": {k: v for k, v in zip(head, row) if k not in ("latitude", "longitude")}})
    write_csv("data-centers.csv", head, rows)
    json.dump({"type": "FeatureCollection", "name": "Only Data Centers catalogue", "license": "ODbL-1.0",
               "attribution": "Only Data Centers; © OpenStreetMap contributors (ODbL); Epoch AI (CC BY 4.0)", "updated": TODAY, "features": feats},
              open(os.path.join(OUT, "data-centers.geojson"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    ai = json.load(open(os.path.join(SITE, "ai.json"), encoding="utf-8"))
    who = lambda lst: "; ".join(x["name"] for x in lst or [])
    write_csv("ai-campuses.csv",
              ["name", "owner", "users", "country", "address", "latitude", "longitude", "location_approximate", "status", "power_mw_today", "power_mw_planned",
               "it_power_mw", "h100_equivalents_today", "h100_equivalents_planned", "capex_billion_usd_2025_today", "capex_billion_usd_2025_planned",
               "water_million_gallons_per_day", "chips", "investors", "builders", "energy_partners", "page"],
              [[e["name"], who(e["owner"]), who(e["users"]), e.get("country") or "", e.get("address") or "", e.get("lat"), e.get("lon"), "yes" if e.get("approx") else "no",
                e.get("status") or "", e.get("power_mw") or "", e.get("power_mw_planned") or "", e.get("it_power_mw") or "", round(e["h100e"]) if e.get("h100e") else "",
                round(e["h100e_planned"]) if e.get("h100e_planned") else "", round(e["capex_busd"], 2) if e.get("capex_busd") else "",
                round(e["capex_busd_planned"], 2) if e.get("capex_busd_planned") else "", e.get("water_mgd") or "", "; ".join(e.get("chips_all") or []),
                who(e.get("investors")), who(e.get("builders")), who(e.get("energy")), BASE + (pages["site"].get(e["slug"]) or "ai.html")] for e in ai])

    co = json.load(open(os.path.join(SITE, "companies.json"), encoding="utf-8"))["companies"]
    out = []
    for name, d in co.items():
        for y in d["years"]:
            out.append([name, d["entity"], d["ticker"], "fiscal year", y["end"], y["capex"], y.get("revenue") or ""])
        for q in d["quarters"]:
            out.append([name, d["entity"], d["ticker"], "quarter", q["end"], q["capex"], q.get("revenue") or ""])
    write_csv("company-capital-spending.csv", ["company", "filer", "ticker", "period", "period_end", "capital_spending_usd", "revenue_usd"], out)

    open(os.path.join(OUT, "README.txt"), "w", encoding="utf-8").write(f"""Only Data Centers: open data (updated {TODAY})
{BASE}data.html

data-centers.csv, data-centers.geojson
  Every data center site in our catalogue ({len(rows):,} sites). Built from OpenStreetMap, merged with the frontier AI campuses
  from Epoch AI. Licence: Open Database License (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/
  If you share a database made from it, share it under the ODbL too.
  Credit: "Only Data Centers (onlydatacenters.tenshisystems.com); © OpenStreetMap contributors; Epoch AI".
  location_approximate = yes: placed at the town or county, the exact site isn't public.

ai-campuses.csv
  The frontier AI data center campuses tracked by Epoch AI ({len(ai)} campuses): owners, users, power, AI chips (as H100
  equivalents), capital cost estimates in 2025 U.S. dollars, water, chips and partners. Licence: CC BY 4.0.
  Credit: "Epoch AI, Frontier AI data centers (epoch.ai/data/ai-data-centers); compiled by Only Data Centers".

company-capital-spending.csv
  Whole-company capital spending (cash paid for property, plant and equipment; finance leases not included) and revenue,
  by fiscal year and by quarter, from each company's 10-K and 10-Q filings on SEC EDGAR. U.S. government data: public domain.
  Credit appreciated: "SEC EDGAR, compiled by Only Data Centers".

Corrections: {BASE}contact.html
""")
    for f in sorted(os.listdir(OUT)):
        print(f, f"{os.path.getsize(os.path.join(OUT, f)) / 1e3:,.0f} KB")

if __name__ == "__main__":
    main()
