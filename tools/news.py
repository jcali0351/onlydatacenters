"""The data center news feed: headlines from the GDELT 2.0 DOC API (open), tagged by kind, place and company.

Keeps 120 days in data/news/news.json; the site reads it straight from GitHub (raw.githubusercontent.com), so the daily
GitHub Action (.github/workflows/news.yml) updates the site without a CMS deploy. Only headline, link, source, date and
our tags are kept, never article text. GDELT asks for at most one request every 5 seconds.
Run: python tools/news.py
"""
import datetime, json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "news", "news.json")
SITE = os.path.join(ROOT, "data", "site")
UA = "OnlyDataCentersNews/1.0 (https://odcmatrix.com)"
KEEP_DAYS = 120
QUERIES = [
    '"data center" sourcelang:english',
    '"data centre" sourcelang:english',
    '"data center" (rezoning OR zoning OR approves OR approved OR vote OR council OR commissioners OR moratorium) sourcelang:english',
    '"data center" (megawatt OR gigawatt OR substation OR utility OR nuclear OR "power plant") sourcelang:english',
    '"AI data center" OR "AI campus" OR hyperscale sourcelang:english',
]
KINDS = [  # first match wins; plain-language labels shown on the site
    ("Paused or cancelled", r"\b(cancel\w*|scrap\w*|withdr[ae]w\w*|halt\w*|paus\w*|shelv\w*|abandon\w*|pull\w* out|suspend\w*|scuttle\w*|stall\w*|reject\w*|den(y|ies|ied)|block\w*|kill(s|ed)?)\b"),
    ("Approved", r"\b(approv\w*|green.?light\w*|clear(s|ed) the way|wins? (approval|vote)|signs? off|okays?|ok's)\b"),
    ("Opposition", r"\b(oppos\w*|protest\w*|lawsuit\w*|sues?|sued|pushback|push back|backlash|petition\w*|outcry|dividing|divides|angry residents|(residents|neighbors)\s+(oppose\w*|fight\w*|protest\w*|push\w*|sue\w*|rally|speak out|blast\w*|reject\w*|warn\w*|fear\w*)|fight(s|ing)?\s+against)\b"),
    ("Votes and hearings", r"\b(vote\w*|hearing\w*|council\w*|commission\w*|supervisors|zoning|rezon\w*|planning board|public comment|referendum|town meeting)\b"),
    ("Rules and moratoriums", r"\b(moratorium\w*|ordinance\w*|regulat\w*|legislat\w*|lawmakers|bill|bills|tariffs?|rate case|permit\w*|policy|policies)\b"),
    ("Environment", r"\b(pollut\w*|emission\w*|climate|carbon|noise|air quality|environment\w*|wildlife|farmland)\b"),
    ("Power and energy", r"\b(power|energy|electric\w*|grid|megawatt\w*|gigawatt\w*|nuclear|reactor\w*|gas|turbine\w*|solar|wind|utility|utilities|substation\w*|batter\w*|ppa|renewable\w*|clean energy|natural gas|coal|geothermal|transmission|interconnection|kwh|mwh|watt\w*|energy savings)\b"),
    ("Water", r"\b(water|drought|aquifer|cooling)\b"),
    ("Investment and plans", r"\b(invest\w*|billion|million|plans?|propos\w*|announc\w*|unveil\w*|to build|expan\w*|campus|acquir\w*|acquisition|buys?|purchase\w*|lease\w*|deal|funding|raises?|build\w*|develop\w*|construct\w*|project\w*|site|facility|hyperscale\w*|colocation|cloud|ai\s+infrastructure|spend\w*|capex|demand|growth|market)\b"),
    ("Openings and jobs", r"\b(open\w*|jobs?|hiring|break(s)? ground|groundbreaking|ribbon|launch\w*|online|construction begins|workforce|employ\w*|career\w*|technic\w*|operat\w*)\b"),
]
RELEVANT = re.compile(r"\b(data ?cent(er|re)s?|datacent(er|re)s?|hyperscale\w*|server farm|ai campus|compute campus)\b", re.I)

def gdelt(q, timespan):
    url = "https://api.gdeltproject.org/api/v2/doc/doc?" + urllib.parse.urlencode(
        {"query": q, "mode": "artlist", "format": "json", "maxrecords": 250, "timespan": timespan, "sort": "datedesc"})
    for i in range(2):
        time.sleep(15 if i == 0 else 60)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                t = r.read().decode("utf-8", "replace")
            if not t.lstrip().startswith("{"):
                print("  gdelt said:", t[:100].replace("\n", " "))
                continue
            return json.loads(t).get("articles", [])
        except Exception as e:
            print("  gdelt error", e)
    return None

GN_QUERIES = ['"data center"', '"data centre"', '"data center" zoning OR rezoning OR council OR vote', '"data center" moratorium OR approved OR cancelled',
              '"data center" power OR grid OR megawatts OR nuclear', '"AI data center"', '"data center" water']

def google_news(q, days):
    """Fallback when GDELT can't be reached: Google News search feeds. Only headline, link, source and date are kept."""
    import html, email.utils
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:" + str(days) + "d", "hl": "en-US", "gl": "US", "ceid": "US:en"})
    try:
        time.sleep(2)
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; " + UA + ")"}), timeout=60) as r:
            t = r.read().decode("utf-8", "replace")
    except Exception as e:
        print("  google news error", e)
        return None
    out = []
    for it in re.findall(r"<item>(.*?)</item>", t, re.S):
        g = lambda tag: (re.search("<" + tag + r"[^>]*>(.*?)</" + tag + ">", it, re.S) or [None, ""])[1]
        src = g("source")
        title = html.unescape(g("title"))
        if src and title.endswith(" - " + html.unescape(src)):
            title = title[: -len(src) - 3]
        try:
            d = email.utils.parsedate_to_datetime(g("pubDate")).strftime("%Y%m%d")
        except Exception:
            d = ""
        su = re.search(r'<source url="([^"]+)"', it)
        out.append({"url": html.unescape(g("link")), "title": title, "domain": (su.group(1).split("//")[-1].split("/")[0] if su else html.unescape(src)).replace("www.", ""),
                    "seendate": d, "sourcecountry": ""})
    return out

# A publisher's coverage area and a separate comparison are not the subject's location.
# Only the geographical matchers use this view. Keep the stored headline intact.
_INFORUM_SUFFIX = re.compile(
    r"\s+[-\u2013\u2014]\s+InForum\s*\|\s*Fargo,\s+Moorhead and West Fargo news, weather and sports\s*\Z", re.I)
_EFFINGHAM_COMPARISON = re.compile(
    r"\s+in addition to (?:two|2) in Effingham County[.!]?\s*\Z", re.I)

def location_title(title):
    subject = _INFORUM_SUFFIX.sub("", title)
    return _EFFINGHAM_COMPARISON.sub("", subject)

def matcher():
    """Names to look for in headlines: AI campuses, distinctive site names, companies, U.S. states and counties, towns."""
    pts = json.load(open(os.path.join(SITE, "points.json"), encoding="utf-8"))
    c = {k: i for i, k in enumerate(pts["cols"])}
    summ = json.load(open(os.path.join(SITE, "summary.json"), encoding="utf-8"))
    sites, towns = {}, {}
    for r in pts["rows"]:
        n = r[c["name"]]
        if "a" in r[c["flags"]]:   # only the AI campuses' names: OSM names are too often a company or a place
            sites[n.lower()] = r[c["id"]]
        t = r[c["town"]] if "town" in c else ""
        if t and len(t) >= 5 and r[c["cc"]] == "US":
            towns.setdefault(t, set()).add(r[c["state"]])
    ops = [o for o, n in summ["operators"] if n >= 3 and len(o) >= 3 and o not in ("Amazon Web Services",)]
    for extra in ["Amazon", "AWS", "Google", "Microsoft", "Meta", "Apple", "Oracle", "OpenAI", "Anthropic", "xAI", "SpaceX", "Nvidia", "CoreWeave", "Crusoe",
                  "Nebius", "Stargate", "QTS", "Blackstone", "Brookfield", "Applied Digital", "Equinix", "Digital Realty", "Vantage", "Aligned", "CyrusOne",
                  "IREN", "Core Scientific", "Lambda", "Tract", "Compass", "EdgeCore", "Blue Owl", "Nscale", "Fermi America", "Tesla", "Intel", "AMD"]:
        if extra not in ops:
            ops.append(extra)
    company_names = {o.lower() for o in ops} | {"applied digital", "amazon web services", "microsoft azure", "google cloud"}
    sites = {n: i for n, i in sites.items() if n not in company_names and not any(n == o + " data center" for o in company_names)}
    US = {"Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
          "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY",
          "Louisiana": "LA", "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO",
          "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
          "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI",
          "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA",
          "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"}
    counties = {}
    for k, n in summ["us_counties"]:
        cn, st = k.rsplit(", ", 1)
        counties[cn] = counties.get(cn, []) + [st]
    def tag(title):
        t = " " + title + " "
        out = {}
        s = [sid for n, sid in sites.items() if len(n) >= 12 and n in t.lower()]
        if s:
            out["sites"] = s[:3]
        co = [o for o in ops if re.search(r"(?<![\w-])" + re.escape(o) + r"(?![\w-])", t)]
        if co:
            out["companies"] = co[:4]
        t = " " + location_title(title) + " "
        st = [ab for name, ab in US.items() if re.search(r"\b" + name + r"\b", t) and not (name == "Washington" and "Washington Post" in t) and not (name == "Virginia" and "West Virginia" in t)]
        st += [ab for name, ab in US.items() if re.search(r",\s*" + ab + r"\b", t)]
        if st:
            out["states"] = sorted(set(st))
        cc = [(cn, sts) for cn, sts in counties.items() if re.search(r"\b" + re.escape(cn) + r"\b", t)]
        if cc:
            out["counties"] = [cn + ", " + (sts[0] if len(sts) == 1 or not st else next((x for x in sts if x in st), sts[0])) for cn, sts in cc][:3]
        tw = [(n, sts) for n, sts in towns.items() if re.search(r"\b" + re.escape(n) + r"\b", t)]
        if tw:
            out["towns"] = [n + ", " + sorted(sts)[0] for n, sts in tw][:3]
        for k, rx in KINDS:
            if re.search(rx, title, re.I):
                out["kind"] = k
                break
        else:
            out["kind"] = "Other news"
        return out
    return tag

CONTRACTIONS = {
    "cant": "can't", "dont": "don't", "wont": "won't", "isnt": "isn't", "arent": "aren't",
    "doesnt": "doesn't", "didnt": "didn't", "wouldnt": "wouldn't", "couldnt": "couldn't",
    "shouldnt": "shouldn't", "heres": "here's", "whats": "what's", "thats": "that's",
}

def _restore_contraction(m):
    w = m.group(0)
    rep = CONTRACTIONS[w.lower()]
    if w.isupper():
        return rep.upper()
    if w[0].isupper():
        return rep[0].upper() + rep[1:]
    return rep

CONTRACTION_RE = re.compile(r"\b(" + "|".join(CONTRACTIONS) + r")\b", re.I)

def clean(title):
    t = re.sub(r"[\x00-\x1f\x7f]+", " ", str(title or ""))
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"\$\s+(\d)", r"$\1", t)
    t = re.sub(r"(\d)\s*\.\s*(\d)", r"\1.\2", t)
    t = re.sub(r"(\d)\s*,\s*(\d{3})\b", r"\1,\2", t)
    t = re.sub(r"(\b\d+|\b[a-z]{2,})\s+-\s+([a-z]{2,}\b)", lambda m: m.group(1) + "-" + m.group(2) if m.group(2)[0].islower() else m.group(0), t)
    t = re.sub(r"\s+([,.;:?!%])", r"\1", t)
    t = re.sub(r"([(\[])\s+", r"\1", t)
    t = re.sub(r"\s+([)\]])", r"\1", t)
    t = CONTRACTION_RE.sub(_restore_contraction, t)
    return t

def main():
    timespan = sys.argv[1] if len(sys.argv) > 1 else "2d"
    old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {"items": []}
    have = {i["url"]: i for i in old["items"]}
    tag = matcher()
    new = 0
    ok = False
    days = int(re.sub(r"\D", "", timespan) or 2) * (7 if timespan.endswith("w") else 1)
    batches = []
    for q in QUERIES:
        arts = gdelt(q, timespan)
        if arts is None:
            break   # GDELT is refusing this machine: don't hammer it
        batches.append((q, arts))
    if not batches:
        print("GDELT unreachable; using Google News search feeds")
        for q in GN_QUERIES:
            arts = google_news(q, min(days, 30))
            if arts is not None:
                batches.append((q, arts))
    for q, arts in batches:
        ok = True
        for a in arts:
            url, title = a.get("url", ""), clean(a.get("title", ""))
            if not url or not title or url in have or not RELEVANT.search(title):
                continue
            d = a.get("seendate", "")
            date = d[:4] + "-" + d[4:6] + "-" + d[6:8] if len(d) >= 8 else ""
            item = {"url": url, "title": title, "source": a.get("domain", ""), "date": date, "country": a.get("sourcecountry", "")}
            item.update(tag(title))
            have[url] = item
            new += 1
        print(f"{q[:60]}: {len(arts)} articles")
    if not ok:
        raise SystemExit("GDELT could not be reached; nothing changed")
    # retag everything (the catalogue may have changed), drop near-duplicate titles and anything older than KEEP_DAYS
    cutoff = (datetime.date.today() - datetime.timedelta(days=KEEP_DAYS)).isoformat()
    seen, items = set(), []
    for i in sorted(have.values(), key=lambda i: i["date"], reverse=True):
        key = re.sub(r"[^a-z0-9]+", " ", i["title"].lower()).strip()[:80]
        if i["date"] < cutoff or key in seen:
            continue
        seen.add(key)
        i = {k: i[k] for k in ("url", "title", "source", "date", "country") if k in i}
        i.update(tag(i["title"]))
        items.append(i)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), "items": items}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"{new} new, {len(items)} kept")

if __name__ == "__main__":
    main()
