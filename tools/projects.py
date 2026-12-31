"""The proposed-projects tracker: data center activity by U.S. county, gathered from the news feed's headlines.

For every headline that names a U.S. county (with its state when the name exists in several states) or a known town, it
reads the companies, dollar amounts, megawatts and acres in the headline, and groups headlines by county. Each record's
status says what its newest telling headline is about (proposed or planned, vote or hearing, opposition, approved, moratorium
or pause, writing the rules, rejected or halted, building or opening). It is not a legal status. Records keep their headlines as evidence. Gathered automatically: the page says so.

Reads data/news/news.json, data/ref/us_counties.json, data/ref/us_towns.json, data/site/pages.json, data/site/points.json.
Writes data/news/projects.json (read by the site from GitHub, like the news). Runs after tools/news.py in news.yml.
Run: python tools/projects.py
"""
import collections, datetime, json, os, re

if __package__:
    from .news import location_title
else:
    from news import location_title

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = lambda *p: os.path.join(ROOT, *p)
US = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
      "DC": "District of Columbia", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa",
      "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
      "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey",
      "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon",
      "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah",
      "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming", "PR": "Puerto Rico"}
# What the newest headline is about. Words in the headline win over the news feed's broader kind.
WORDS = [("Moratorium or pause", re.compile(r"moratori|\bpaus(e|es|ed|ing)\b", re.I)),
         ("Rejected or halted", re.compile(r"\b(rejects|rejected|denies|denied|halts|halted|scraps|scrapped|withdraws|withdrawn|cancels|cancell?ed|vetoes|vetoed)\b", re.I)),
         ("Writing the rules", re.compile(r"\b(regulations?|rules|ordinance|standards|guardrails|setbacks|restrictions|zoning (plan|rules|changes))\b", re.I)),
         ("Approved", re.compile(r"\b(approves?|approved|approval|greenlights?|okays)\b", re.I)),
         ("Vote or hearing", re.compile(r"\b(vote|votes|hearing|weighs|considers?|to discuss|public comment)\b", re.I)),
         ("Opposition", re.compile(r"\b(lawsuit|sues?|petition|referendum|protests?|pushback|opposition|outcry|residents)\b", re.I)),
         ("Building or opening", re.compile(r"\b(breaks ground|groundbreaking|opens|opened|construction begins|comes online)\b", re.I))]
KIND = {"Approved": "Approved", "Votes and hearings": "Vote or hearing", "Opposition": "Opposition",
        "Rules and moratoriums": "Writing the rules", "Investment and plans": "Proposed or planned"}
STATE_NAMES = set(US.values())  #: towns that share a state's name ("New York", "Washington") are never matched as towns
STOP_TOWNS = {"Aurora", "Niagara", "Niagara Falls", "Lux", "Stargate", "Colossus"}  # project or company names more often than places
MONEY = re.compile(r"\$\s?(\d+(?:[.,]\d+)?)\s*(trillion|billion|bn|million|mn|m)\b", re.I)
POWER = re.compile(r"(\d+(?:[.,]\d+)?)\s*-?\s*(gigawatts?|gw|megawatts?|mw)\b", re.I)
ACRES = re.compile(r"(\d{2,3}(?:,\d{3})*|\d+)\s*-?\s*acres?\b", re.I)

def num(s):
    return float(s.replace(",", ""))

def main():
    news = json.load(open(R("data", "news", "news.json"), encoding="utf-8"))["items"]
    counties = json.load(open(R("data", "ref", "us_counties.json"), encoding="utf-8"))
    towns = json.load(open(R("data", "ref", "us_towns.json"), encoding="utf-8"))
    pages = json.load(open(R("data", "site", "pages.json"), encoding="utf-8"))
    pts = json.load(open(R("data", "site", "points.json"), encoding="utf-8"))
    c = {k: i for i, k in enumerate(pts["cols"])}
    sites = collections.Counter((r[c["state"]], r[c["county"]]) for r in pts["rows"] if r[c["cc"]] == "US" and r[c["county"]])
    ai = collections.Counter((r[c["state"]], r[c["county"]]) for r in pts["rows"] if r[c["cc"]] == "US" and r[c["county"]] and "a" in r[c["flags"]])
    by_name = collections.defaultdict(list)                     # "Loudoun County" -> [(state, lat, lon)]
    for st, name, lat, lon, fips in counties:
        by_name[name].append((st, lat, lon))
    coord = {(st, name): (lat, lon) for st, name, lat, lon, fips in counties}
    # longest names first, so "Prince William County" wins over "William County"
    cty_re = re.compile(r"\b(" + "|".join(re.escape(n) for n in sorted(by_name, key=len, reverse=True)) + r")\b")
    town_by = collections.defaultdict(list)
    for st, t, lat, lon, cty in towns:
        town_by[t].append((st, cty))
    town_re = re.compile(r"\b(" + "|".join(re.escape(t) for t in sorted(town_by, key=len, reverse=True)) + r")\b")
    st_abbr = re.compile(r",\s*(" + "|".join(US) + r")\b")

    groups = collections.defaultdict(list)
    for it in news:
        t = location_title(it["title"])
        states = set(it.get("states") or [])
        states |= {m.group(1) for m in st_abbr.finditer(t)}
        hit = None
        for m in cty_re.finditer(t):
            cand = by_name[m.group(1)]
            pick = [x for x in cand if x[0] in states] if states else []
            if len(pick) == 1:
                hit = (pick[0][0], m.group(1)); break
            if not states and len(cand) == 1:
                hit = (cand[0][0], m.group(1)); break
        if not hit:
            for m in town_re.finditer(t):
                if m.group(1) in STATE_NAMES or m.group(1) in STOP_TOWNS: continue
                if re.match(r"\s+(County|Parish)\b", t[m.end():]) or re.search(r"\b(St|Saint|Fort|Port|Lake|Mount|Mt)\.?\s+$", t[:m.start()]): continue
                # Plain City spans two Ohio counties. A council story cannot select one
                # from a town centroid. Explicit county matches above still take priority.
                if m.group(1) == "Plain City" and re.match(
                        r"(?:,\s*(?:OH|Ohio),?)?\s+(?:Village\s+)?Council\b", t[m.end():], re.I):
                    continue
                cand = town_by[m.group(1)]
                pick = [x for x in cand if x[0] in states] if states else []
                if len(pick) == 1 and pick[0][1]:
                    hit = (pick[0][0], pick[0][1]); break
                if not states and len(cand) == 1 and cand[0][1] and len(m.group(1)) >= 6:
                    hit = (cand[0][0], cand[0][1]); break
        if hit and hit in coord:
            groups[hit].append(it)

    out = []
    for (st, cty), items in groups.items():
        items.sort(key=lambda i: i["date"], reverse=True)
        money = [num(m.group(1)) * {"trillion": 1e12, "billion": 1e9, "bn": 1e9, "million": 1e6, "mn": 1e6, "m": 1e6}[m.group(2).lower()] for i in items for m in MONEY.finditer(i["title"])]
        power = [num(m.group(1)) * (1000 if m.group(2).lower().startswith("g") else 1) for i in items for m in POWER.finditer(i["title"])]
        acres = [num(m.group(1)) for i in items for m in ACRES.finditer(i["title"])]
        cos = collections.Counter(co for i in items for co in (i.get("companies") or []))
        status = "In the news"
        for i in items:  # the newest headline that says something about where things stand
            w = next((lab for lab, rx in WORDS if rx.search(i["title"])), None) or KIND.get(i["kind"])
            if w: status = w; break
        lead = cos.most_common(1)[0][0] if cos else ""
        name = (f"{lead} data center plans" if lead and cos[lead] >= max(1, len(items) // 2) else "Data center activity") + f" in {cty}, {US.get(st, st)}"
        lat, lon = coord[(st, cty)]
        out.append({"id": re.sub(r"[^a-z0-9]+", "-", f"{cty}-{st}".lower()).strip("-"), "name": name, "county": cty, "state": st, "lat": lat, "lon": lon,
                    "status": status, "companies": [k for k, _ in cos.most_common(6)], "invest_usd": max(money) if money else None,
                    "mw": max(power) if power else None, "acres": max(acres) if acres else None, "first": items[-1]["date"], "last": items[0]["date"],
                    "n": len(items), "sites": sites.get((st, cty), 0), "ai_campuses": ai.get((st, cty), 0),
                    "page": pages["county"].get(f"{st}|{cty}") or pages["state"].get(st, ""),
                    "headlines": [{k: i.get(k) for k in ("date", "title", "url", "source", "kind")} for i in items[:15]]})
    out.sort(key=lambda p: (p["last"], p["n"]), reverse=True)
    res = {"updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), "projects": out,
           "statuses": collections.Counter(p["status"] for p in out).most_common()}
    json.dump(res, open(R("data", "news", "projects.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(out), "places from", sum(len(v) for v in groups.values()), "headlines;", res["statuses"])

if __name__ == "__main__":
    main()
