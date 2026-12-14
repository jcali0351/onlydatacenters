"""Company money from SEC filings: what the public data center companies spend on buildings and equipment (capital
spending: cash paid for property, plant and equipment, which is mostly data centers, servers and chips at the cloud
companies), and their revenue, year by year and for the last twelve months. From SEC EDGAR's XBRL company facts API
(free, no key; SEC asks automated clients to name themselves, so a generic client name pointing at the site is sent).

Writes data/site/companies.json, keyed by the company name used on the site (its operator name), for build_pages.py.
Figures are the whole company's: SEC filings don't split out data centers. Finance leases are not included.
Companies whose filings stop using the standard tags (some REITs and telecoms) are left out rather than shown stale.
Run: python tools/edgar.py
"""
import collections, datetime, json, os, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "OnlyDataCenters research bot (https://onlydatacenters.tenshisystems.com/contact.html)"
# site operator name -> (CIK, ticker, what the filer is to that name)
COMPANIES = {
    "Amazon Web Services": (1018724, "AMZN", "Amazon.com, Inc., the parent of Amazon Web Services"),
    "Microsoft": (789019, "MSFT", ""),
    "Google": (1652044, "GOOGL", "Alphabet Inc., the parent of Google"),
    "Meta": (1326801, "META", ""),
    "Oracle": (1341439, "ORCL", ""),
    "Apple": (320193, "AAPL", ""),
    "IBM": (51143, "IBM", ""),
    "CoreWeave": (1769628, "CRWV", ""),
    "Equinix": (1101239, "EQIX", ""),
    "Digital Realty": (1297996, "DLR", ""),
    "Iron Mountain": (1020569, "IRM", ""),
    "Applied Digital": (1144879, "APLD", ""),
    "Cipher Mining": (1819989, "CIFR", ""),
}
# the filers' names as they write them (SEC's capitalised names title-case badly)
FILER = {"Amazon Web Services": "Amazon.com, Inc.", "Microsoft": "Microsoft Corporation", "Google": "Alphabet Inc.", "Meta": "Meta Platforms, Inc.",
         "Oracle": "Oracle Corporation", "Apple": "Apple Inc.", "IBM": "International Business Machines Corporation", "CoreWeave": "CoreWeave, Inc.",
         "Iron Mountain": "Iron Mountain Incorporated", "Applied Digital": "Applied Digital Corporation", "Cipher Mining": "Cipher Digital Inc. (formerly Cipher Mining)"}
CAPEX = ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets", "PaymentsForCapitalImprovements",
         "PaymentsToAcquireAndDevelopRealEstate", "PaymentsToDevelopRealEstateAssets"]
REVENUE = ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "RevenueFromContractWithCustomerIncludingAssessedTax", "SalesRevenueNet"]

def days(a, b):
    return (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days

def series(facts, names):
    """The concept with the newest data: {(start, end): value} from 10-K and 10-Q filings, newest filing wins."""
    best = None
    for n in names:
        u = facts.get(n, {}).get("units", {}).get("USD")
        if not u: continue
        rows = [v for v in u if v.get("start") and v.get("form", "").startswith(("10-K", "10-Q"))]
        if not rows: continue
        last = max(v["end"] for v in rows)
        if best is None or last > best[0]: best = (last, n, rows)
    if not best: return None, {}
    out = {}
    for v in sorted(best[2], key=lambda v: v.get("filed", "")):
        out[(v["start"], v["end"])] = (v["val"], v.get("accn"), v.get("form"))
    return best[1], out

def annual(s):
    """Fiscal years (350-380 days) from annual reports (10-K) only: some 10-Qs carry trailing-twelve-month columns."""
    return {e: v for (a, e), v in s.items() if 350 <= days(a, e) <= 380 and v[2].startswith("10-K")}

def quarters(s):
    """Three-month figures: given directly, or the difference of two year-to-date figures with the same start."""
    q = {e: v[0] for (a, e), v in s.items() if 80 <= days(a, e) <= 100}
    by = collections.defaultdict(list)
    for (a, e), v in s.items(): by[a].append((e, v[0]))
    for a, lst in by.items():
        lst.sort()
        for (e0, v0), (e1, v1) in zip(lst, lst[1:]):
            if 80 <= days(e0, e1) <= 100 and e1 not in q: q[e1] = v1 - v0
    return dict(sorted(q.items()))

def ttm(q):
    ks = sorted(q)[-4:]
    if len(ks) < 4 or days(ks[0], ks[-1]) > 300: return None
    return ks[-1], sum(q[k] for k in ks)

def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"}), timeout=90) as r:
                return json.loads(r.read())
        except Exception:
            if i == 3: raise
            time.sleep(3 * (i + 1))

def main():
    out = {}
    for name, (cik, tick, what) in COMPANIES.items():
        d = get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json")
        g = d["facts"].get("us-gaap", {})
        cn, cs = series(g, CAPEX)
        rn, rs = series(g, REVENUE)
        if not cs:
            print("  no capital spending for", name); continue
        ca, ra = annual(cs), annual(rs)
        years = [e for e in sorted(ca) if e >= "2015-01-01"]
        cq, rq = quarters(cs), quarters(rs)
        t, tr = ttm(cq), ttm(rq)
        # only figures that are current: a last twelve months ending within about seven months, and an annual report
        # in the last 15 months (some filers switch to their own tags, and the standard ones then stop)
        if not t or days(t[0], datetime.date.today().isoformat()) > 215 or not years or days(years[-1], datetime.date.today().isoformat()) > 460:
            print("  not current, left out:", name, t and t[0], years and years[-1]); continue
        last = ca[years[-1]] if years else None
        out[name] = {
            "entity": FILER.get(name) or d["entityName"].title(), "cik": cik, "ticker": tick, "note": what,
            "capex_concept": cn, "revenue_concept": rn,
            "years": [{"end": e, "capex": ca[e][0], "revenue": ra.get(e, (None,))[0], "accn": ca[e][1], "form": ca[e][2]} for e in years],
            "quarters": [{"end": e, "capex": v, "revenue": rq.get(e)} for e, v in list(cq.items())[-12:]],
            "ttm": {"end": t[0], "capex": t[1], "revenue": tr[1] if tr and tr[0] == t[0] else None} if t else None,
            "filings": f"https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK={cik:010d}&type=10-K",
        }
        y = out[name]["years"][-1] if out[name]["years"] else {}
        print(f"  {name:22} {cn[:40]:40} FY{y.get('end', '')[:4]} {y.get('capex', 0) / 1e9:7.1f}B  TTM {(t[1] / 1e9 if t else 0):7.1f}B to {t[0] if t else ''}")
        time.sleep(0.25)   # SEC allows 10 requests a second; stay far below
    res = {"updated": datetime.date.today().isoformat(), "source": "SEC EDGAR XBRL company facts", "companies": out}
    json.dump(res, open(os.path.join(ROOT, "data", "site", "companies.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "companies")

if __name__ == "__main__":
    main()
