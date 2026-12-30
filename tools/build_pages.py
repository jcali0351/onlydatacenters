"""Real, indexable HTML pages for every site, country, U.S. state, U.S. county and company -> data/pages/ (gitignored),
wrapped in the live site's own header, footer, styles and scripts, plus sitemaps, robots.txt and data/site/pages.json
(the address of each page, for the site's own links). The interactive record, place and company views still load on top
(dc.js reads the data- attributes), so people get the maps and search engines get the text.

  python tools/build_pages.py              build data/pages/ from data/site/ and the live shell
  python tools/build_pages.py --pack OUT   also pack them as a tar for the template folder (see README: publish pages)
  ODC_SITE=DIR ODC_SHELL=FILE              use this data folder and this saved site.html instead

Run after build_catalog.py, build_context.py and build_ai.py.
"""
import collections, datetime, html, json, math, os, re, sys, tarfile, unicodedata, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import page_seo as seo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.environ.get("ODC_SITE") or os.path.join(ROOT, "data", "site")
OUT = os.path.join(ROOT, "data", "pages")
BASE = os.environ.get("ODC_BASE", "https://odcmatrix.com/").rstrip("/") + "/"
UA = f"OnlyDataCentersBuilder/1.0 ({BASE.rstrip('/')})"
TODAY = datetime.date.today().isoformat()
US = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
      "DC": "District of Columbia", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa",
      "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
      "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey",
      "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon",
      "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah",
      "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming", "PR": "Puerto Rico"}
MIXN = [("coal", "coal"), ("gas", "gas"), ("oil", "oil"), ("nuclear", "nuclear"), ("hydro", "hydro"), ("wind", "wind"), ("solar", "solar"),
        ("biofuel", "bioenergy"), ("other_renewables", "other renewables")]

E = lambda s: html.escape(str(s if s is not None else ""), quote=True)
def slugify(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:80] or "x"
def fmt(n, d=0):
    return f"{n:,.{d}f}"
def mw(v):
    return "" if not v else (f"{v / 1000:,.2f} GW" if v >= 1000 else f"{v:,.0f} MW")
def km(a, b, c, d):
    la1, lo1, la2, lo2 = map(math.radians, (a, b, c, d))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(min(1, h)))

# ------------------------------------------------------------------ data
def load():
    pts = json.load(open(os.path.join(SITE, "points.json"), encoding="utf-8"))
    c = {k: i for i, k in enumerate(pts["cols"])}
    rows = [{k: r[i] for k, i in c.items()} for r in pts["rows"]]
    summ = json.load(open(os.path.join(SITE, "summary.json"), encoding="utf-8"))
    grid = json.load(open(os.path.join(SITE, "grid.json"), encoding="utf-8"))
    ai = {e["slug"]: e for e in json.load(open(os.path.join(SITE, "ai.json"), encoding="utf-8"))}
    recs, ctx = {}, {}
    for cc in {r["cc"] or "XX" for r in rows}:
        for s in json.load(open(os.path.join(SITE, "sites", cc + ".json"), encoding="utf-8")):
            recs[s["id"]] = s
        p = os.path.join(SITE, "ctx", cc + ".json")
        if os.path.exists(p):
            ctx.update(json.load(open(p, encoding="utf-8")))
    return pts, rows, summ, grid, ai, recs, ctx

CO = {"companies": {}}
def companies():
    p = os.path.join(SITE, "companies.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {"companies": {}}

def names(rows, summ, recs):
    """file name for every page"""
    cn = summ["country_names"]
    site = {r["id"]: "data-center-" + recs.get(r["id"], {}).get("slug", slugify(r["name"])) + ".html" for r in rows}
    state = {st: "data-centers-in-" + slugify(US[st]) + ".html" for st in US}
    country = {}
    for cc, name in cn.items():
        f = "data-centers-in-" + slugify(name) + ".html"
        if f in state.values():
            f = "data-centers-in-" + slugify(name) + "-country.html"
        country[cc] = f
    county = {}
    for r in rows:
        if r["cc"] == "US" and r["county"] and r["state"] in US:
            county[(r["state"], r["county"])] = "data-centers-in-" + slugify(r["county"] + " " + US[r["state"]]) + ".html"
    ops = collections.Counter(r["operator"] for r in rows if r["operator"])
    company, taken = {}, {}
    for o, n in ops.items():
        if n < 2:
            continue
        f = slugify(seo.LATIN.get(o, o)) + "-data-centers.html"
        if f == "x-data-centers.html":
            raise SystemExit(f"{o} has no Latin letters: give it a name for its address in LATIN in page_seo.py")
        if taken.setdefault(f, o) != o:
            raise SystemExit(f"{o} and {taken[f]} would share {f}: add one of them to LATIN in page_seo.py")
        company[o] = f
    return {"site": site, "state": state, "country": country, "county": county, "company": company}

# ------------------------------------------------------------------ the shell
def shell():
    if os.environ.get("ODC_SHELL"):
        s = open(os.environ["ODC_SHELL"], encoding="utf-8").read()
    else:
        req = urllib.request.Request(BASE + "site.html", headers={"User-Agent": UA})
        s = urllib.request.urlopen(req, timeout=60).read().decode("utf-8")
    if "mx-links" in s:
        raise SystemExit("this shell already has the odcmatrix.com look; use site.html from the CMS build (ODC_SHELL)")
    global CARD
    CARD = (re.search(r'<meta property="og:image" content="([^"]+)"', s) or ["", ""])[1]
    s = re.sub(r"<title>[\s\S]*?</title>", "", s, flags=re.I)
    s = re.sub(r'<meta\s+(name="description"|property="og:(title|description|url|image|image:alt|image:width|image:height|type)"|name="twitter:[a-z]+")[^>]*>\s*', "", s, flags=re.I)
    s = re.sub(r'<link rel="canonical"[^>]*>\s*', "", s, flags=re.I)
    s = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>', "", s, flags=re.I)
    s = re.sub(r'(href|src)="(style\.css|site\.js|favicon\.svg|brand/[^"?]+)\?v=[^"]*"', r'\1="\2"', s)
    m = re.search(r"(<main\b[^>]*>)[\s\S]*?(</main>)", s)
    if not m or "</head>" not in s:
        raise SystemExit("the live page doesn't look like a site page")
    return s, m

CARD = ""
def page(sh, f, title, desc, body, ld=None, image=None, main=None):
    """main: the page this one repeats, if any; search engines then keep only that one"""
    s, m = sh
    head = (f"<title>{E(title)}</title>\n<meta name=\"description\" content=\"{E(desc)}\">\n<link rel=\"canonical\" href=\"{BASE}{main or f}\">\n"
            f"<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:title\" content=\"{E(title.replace(' | ODC Matrix', ''))}\">\n"
            f"<meta property=\"og:description\" content=\"{E(desc)}\">\n<meta property=\"og:url\" content=\"{BASE}{f}\">\n"
            f"<meta property=\"og:updated_time\" content=\"{TODAY}\">\n"
            + (f"<meta property=\"og:image\" content=\"{E(image or CARD)}\">\n" if image or CARD else "")
            + "<meta name=\"twitter:card\" content=\"summary_large_image\">\n"
            + "".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False).replace("<", "\\u003c") + "</script>\n" for x in (ld or [])))
    out = s[: m.start()] + m.group(1) + '<div class="wrap">' + body + "</div>" + m.group(2) + s[m.end():]
    return out.replace("</head>", head + "</head>", 1)

def crumbs(items):
    return '<nav class="dc-crumbs">' + " / ".join(f'<a href="{E(u)}">{E(t)}</a>' if u else E(t) for t, u in items) + "</nav>"
def bc_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement":
            [{"@type": "ListItem", "position": i + 1, "name": t, "item": BASE + ("" if u == "index.html" else u)} for i, (t, u) in enumerate(items) if u] }
def site_list(rows, N, limit=None):
    rows = sorted(rows, key=lambda r: (-(r["power_mw"] or 0), -(r["area_m2"] or 0), r["name"]))
    lim = rows[:limit] if limit else rows
    return '<ul class="dc-seo-list">' + "".join(
        f'<li><a href="{N["site"][r["id"]]}">{E(r["name"])}</a><span>' + " · ".join(x for x in [E(r["operator"] or ""), E(r["town"]) if r.get("town") else "", mw(r["power_mw"]) if r["power_mw"] else "", "AI campus" if "a" in r["flags"] else ""] if x) + "</span></li>" for r in lim) + "</ul>"
UPDATED = TODAY
def updated(note=""):
    return f'<p class="dc-small dc-updated">Last updated {UPDATED}{". " + note if note else ""}. <a href="methodology.html">How this is built</a> · <a href="contact.html">Suggest a correction</a></p>'

# ------------------------------------------------------------------ site pages
def site_page(r, s, cx, e, G, N, near, cname, texts):
    stname = US.get(r["state"], r["state"]) if r["cc"] == "US" else r["state"]
    where = ", ".join(x for x in dict.fromkeys([r["county"], stname, cname]) if x)
    kind = "AI data center campus" if e else "data center"
    title, desc, lead = texts
    items = [("Home", "index.html"), (cname, N["country"].get(r["cc"]))]
    if r["cc"] == "US" and r["state"] in US:
        items.append((stname, N["state"][r["state"]]))
        if r["county"] and (r["state"], r["county"]) in N["county"]:
            items.append((r["county"], N["county"][(r["state"], r["county"])]))
    items.append((r["name"], N["site"][r["id"]]))
    rows = []
    add = lambda k, v: rows.append(f"<tr><th>{k}</th><td>{v}</td></tr>") if v else None
    op = r["operator"]
    add("Company", f'<a href="{N["company"][op]}">{E(op)}</a>' if op in N["company"] else E(op))
    if e:
        add("Owner", E(", ".join(o["name"] for o in e["owner"])))
        add("Used by", E(", ".join(o["name"] for o in e["users"])))
    add("Status", E(r["status"]))
    if cx.get("town"):
        add("Nearest town", f'{E(cx["town"]["name"])}, {fmt(cx["town"]["km"], 1)} km')
    add("Location", E(where) + (("<br>" + E(s.get("address", ""))) if s.get("address") else "") + (" (approximate)" if "~" in r["flags"] else ""))
    if e:
        add("Power today", mw(e.get("power_mw")))
        add("Power when finished", mw(e.get("power_mw_planned")))
        if e.get("h100e"):
            add("AI computing power", f'about {fmt(round(e["h100e"], -3))} H100-equivalents')
        add("Chips", E(", ".join(e.get("chips_all") or [])))
        if e.get("capex_busd"):
            add("Capital cost", f'about ${fmt(e["capex_busd"], 1)} billion' + (f', about ${fmt(e["capex_busd_planned"], 1)} billion when finished' if (e.get("capex_busd_planned") or 0) > e["capex_busd"] * 1.05 else ""))
    if s.get("area_m2"):
        add("Footprint", f'{fmt(round(s["area_m2"] * 10.7639, -3))} sq ft ({fmt(s["area_m2"])} m²)')
    add("Buildings mapped", fmt(s["buildings"]) if s.get("buildings") else "")
    add("Opened", E(s.get("opened", "")))
    add("Also known as", E(" · ".join(s.get("aka", []))))
    ctxp = []
    if cx.get("substation"):
        sb = cx["substation"]
        ctxp.append(f'The nearest transmission substation{" (" + E(sb["name"]) + ")" if sb.get("name") else ""} is {sb["kv"]} kV, {fmt(sb["km"], 1)} km away.')
    if cx.get("plants"):
        pl = cx["plants"]
        top = ", ".join(f'{E(x["name"])} ({E(x["source"]).lower()}, {fmt(x["mw"])} MW)' for x in pl["top"][:3])
        ctxp.append(f'There are {pl["count"]} power plants of 1 MW or more within 50 km, about {mw(pl["mw"])} in all, including {top}.')
    g = (G["us_states"].get(r["state"]) if r["cc"] == "US" else None) or G["countries"].get(r["cc"])
    if g and g.get("mix"):
        mix = sorted(((g["mix"].get(k) or 0, n) for k, n in MIXN), reverse=True)[:3]
        ctxp.append(f'{E(stname if r["cc"] == "US" else cname)} got {fmt(g["low_carbon"], 0)}% of its electricity from low-carbon sources in {g["year"]}; the largest sources were '
                    + ", ".join(f"{n} ({v:.0f}%)" for v, n in mix) + ".")
        if g.get("price", {}).get("residential"):
            p = g["price"]
            ctxp.append(f'Average electricity prices this year: {p["residential"]:.1f}¢ per kWh for homes and {p["industrial"]:.1f}¢ for industry.')
    if cx.get("water"):
        w = cx["water"]
        ctxp.append(f'Water stress in the area is {E(w["stress"]).lower()} today and projected to be {E(w["stress_2050"]).lower()} by 2050 (WRI Aqueduct).')
    if cx.get("county") and r["county"]:
        k = cx["county"]
        ctxp.append(f'{E(r["county"])} has about {fmt(k["pop"] or 0)} residents' + (f' and a median household income of ${fmt(k["income"])}' if k.get("income") else "") + ".")
    tl = ""
    if e and e.get("timeline"):
        tl = "<h2>How it was built</h2><ol class=\"dc-timeline\">" + "".join(
            f'<li><time>{E(t["date"])}{" · projected" if t["projected"] else ""}</time><p>{E(re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t["note"]))}</p></li>' for t in e["timeline"]) + "</ol>"
    near_html = ""
    if near:
        near_html = "<h2>Nearby data centers</h2>" + '<ul class="dc-seo-list">' + "".join(
            f'<li><a href="{N["site"][x["id"]]}">{E(x["name"])}</a><span>{E(x["operator"] or "")} · {fmt(d, 1)} km</span></li>' for x, d in near) + "</ul>"
    src = [f'<li><a href="https://www.openstreetmap.org/{ {"n": "node", "w": "way", "r": "relation"}[o[0]] }/{o[1:]}" rel="noopener">OpenStreetMap {E(o)}</a></li>' for o in s.get("osm", [])[:6]]
    if e:
        src.append('<li><a href="https://epoch.ai/data/ai-data-centers" rel="noopener">Epoch AI, AI data centers</a> (CC BY 4.0)</li>')
        src += [f'<li><a href="{E(x["url"])}" rel="nofollow noopener">{E(x["title"])}</a></li>' for x in (e.get("sources") or [])[:8]]
    body = (f'<div class="dc-record" data-id="{E(r["id"])}">' + crumbs(items[:-1] + [(r["name"], None)]) +
            f'<header class="dc-head"><p class="dc-kicker">{"AI campus · " if e else "Data center · "}{E(where)}</p><h1>{E(r["name"])}</h1>'
            f'<p class="dc-lead">{E(lead)}</p></header><table class="dc-facts">{"".join(rows)}</table>'
            + ("<h2>Why here: power, water and people</h2>" + "".join(f"<p>{x}</p>" for x in ctxp) if ctxp else "")
            + tl + near_html + "<h2>Sources</h2><ul class=\"dc-sources\">" + "".join(src) + "</ul></div>" + updated())
    ld = [{"@context": "https://schema.org", "@type": "Place", "name": r["name"], "description": desc, "url": BASE + N["site"][r["id"]],
           "geo": {"@type": "GeoCoordinates", "latitude": r["lat"], "longitude": r["lon"]},
           "address": {k: v for k, v in {"@type": "PostalAddress", "streetAddress": seo.street(s), "addressLocality": seo.spot(r, s, cx, stname, cname)[0],
                       "addressRegion": stname or "", "postalCode": s.get("postcode"), "addressCountry": r["cc"]}.items() if v}},
          bc_ld(items)]
    return title, desc, body, ld

# ------------------------------------------------------------------ place and company pages
def place_page(title_place, rows, N, items, data_attrs, extra=(), sub=None, full=""):
    title, desc, intro = seo.place_texts(title_place, rows, mw, extra, full)
    ops = collections.Counter(r["operator"] for r in rows if r["operator"]).most_common(12)
    body = f'<div class="dc-place" {data_attrs}>' + crumbs(items[:-1] + [(items[-1][0], None)]) + f'<header class="dc-head"><p class="dc-kicker">Data centers in</p><h1>{E(title_place)}</h1>' \
        f'<p class="dc-lead">{E(intro)}</p></header>'
    if ops:
        body += "<h2>Biggest operators</h2><p class=\"dc-chips\">" + "".join(
            (f'<a href="{N["company"][o]}">{E(o)} <b>{n}</b></a>' if o in N["company"] else f"<span>{E(o)} <b>{n}</b></span>") for o, n in ops) + "</p>"
    if sub:
        body += sub
    body += f"<h2>Every site ({len(rows):,})</h2>" + site_list(rows, N) + "</div>" + updated()
    return title, desc, body, [collection_ld(title_place, desc, items[-1][1]), bc_ld(items)]
def collection_ld(name, desc, f):
    return {"@context": "https://schema.org", "@type": "CollectionPage", "name": f"Data centers in {name}", "description": desc, "url": BASE + f}
def grid_line(name, g):
    if not g or g.get("low_carbon") is None or not g.get("mix"):
        return ""
    top = max(((g["mix"].get(k) or 0, n) for k, n in MIXN), default=(0, ""))
    return f'{name} got {fmt(g["low_carbon"], 0)}% of its electricity from low-carbon sources in {g["year"]}' + (f"; {top[1]} was the largest source" if top[0] else "") + "."
def people_line(name, rows, ctx):
    k = next((ctx[r["id"]]["county"] for r in rows if (ctx.get(r["id"]) or {}).get("county")), None)
    return f'{name} has about {fmt(k["pop"])} residents' + (f' and a median household income of ${fmt(k["income"])}' if k.get("income") else "") + "." if k and k.get("pop") else ""

# ------------------------------------------------------------------ company profiles
# names a company goes by in Epoch AI's campus data and in the news, beyond its operator name on the site
ALIAS = {"Amazon Web Services": {"Amazon", "AWS"}, "Google": {"Alphabet"}, "Meta": {"Facebook"}}
def bn(v):
    return "" if v is None else (f"${v / 1e9:,.1f} billion" if abs(v) >= 1e9 else f"${v / 1e6:,.0f} million")
def fy(end):
    """fiscal-year label: the calendar year the year ends in"""
    return "FY" + end[:4] if end[5:7] != "12" else end[:4]
def qlabel(end):
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][int(end[5:7]) - 1] + " " + end[:4]

def money_html(op, c):
    if not c: return ""
    ys, t = c["years"], c["ttm"]
    last, prev = ys[-1], (ys[-2] if len(ys) > 1 else None)
    grow = (last["capex"] / prev["capex"] - 1) * 100 if prev and prev["capex"] else None
    share = t["capex"] / t["revenue"] * 100 if t and t.get("revenue") else None
    bars = [(fy(y["end"]), y["capex"], False) for y in ys[-10:]] + ([("Last 12 mo.", t["capex"], True)] if t and t["end"] > last["end"] else [])
    top = max(b[1] for b in bars) or 1
    who = c["note"] or c["entity"]
    cards = [(bn(t["capex"]) if t else "", f"spent on buildings and equipment in the 12 months to {qlabel(t['end'])}" if t else ""),
             (bn(last["capex"]), (f"in fiscal year {last['end'][:4]}" if last["end"][5:7] != "12" else f"in {last['end'][:4]}") + (f", {'up' if grow >= 0 else 'down'} {abs(grow):.0f}% on the year before" if grow is not None else "")),
             (f"{share:.0f}%" if share else "", "of revenue went back into buildings and equipment over the last 12 months" if share else "")]
    qs = c["quarters"][-8:]
    return ('<section class="dc-co-money"><h2>Spending on data centers and equipment</h2>'
            f'<p>Capital spending is the cash a company pays for buildings, land, servers, chips and other equipment. At {E(op)} most of it now goes into data centers. These are the whole company\'s figures from its own filings with the U.S. Securities and Exchange Commission{" (" + E(who) + ")" if c["note"] else ""}: filings don\'t split out data centers, and equipment taken on finance leases is not included.</p>'
            '<div class="dc-co-cards">' + "".join(f"<div><b>{E(v)}</b>{E(k)}</div>" for v, k in cards if v) + "</div>"
            '<figure class="dc-co-bars" role="img" aria-label="' + E(op) + ' capital spending by year"><div class="bars">' +
            "".join(f'<div class="bar{" ttm" if x else ""}"><span class="v">{E(bn(v).replace(" billion", "B").replace(" million", "M"))}</span><i style="height:{max(1.5, v / top * 100):.1f}%"></i><span class="k">{E(k)}</span></div>' for k, v, x in bars) +
            "</div><figcaption>Capital spending by fiscal year" + (", and over the last 12 months" if t and t["end"] > last["end"] else "") + ".</figcaption></figure>"
            + ('<table class="dc-co-q"><caption>By quarter</caption><thead><tr><th>Quarter ending</th><th>Capital spending</th><th>Revenue</th></tr></thead><tbody>' +
               "".join(f"<tr><td>{qlabel(q['end'])}</td><td>{bn(q['capex'])}</td><td>{bn(q.get('revenue'))}</td></tr>" for q in reversed(qs)) + "</tbody></table>" if qs else "")
            + f'<p class="dc-small">Source: <a href="{E(c["filings"])}" target="_blank" rel="noopener">{E(c["entity"])} filings on SEC EDGAR</a> (10-K and 10-Q, XBRL tag {E(c["capex_concept"])}). Quarters are worked out from the year-to-date figures where a filing gives only those.</p></section>')

def race_html(N):
    """The spending race on the companies index: each company's last 12 months of capital spending."""
    lst = sorted(((op, c) for op, c in CO["companies"].items() if c.get("ttm")), key=lambda x: -x[1]["ttm"]["capex"])
    if not lst: return ""
    top = lst[0][1]["ttm"]["capex"]
    row = lambda op, c: (f'<li><a href="{N["company"][op]}">{E(op)}</a>' if op in N["company"] else f"<li><span>{E(op)}</span>") +         f'<i style="width:{max(0.8, c["ttm"]["capex"] / top * 100):.1f}%"></i><b>{E(bn(c["ttm"]["capex"]))}</b></li>'
    tot = sum(c["ttm"]["capex"] for _, c in lst)
    return ('<section class="dc-co-race"><h2>The spending race</h2>'
            f'<p>What the public companies behind the biggest data center fleets spent on buildings and equipment over their last four reported quarters: {E(bn(tot))} between them. Most of it is data centers, servers and AI chips.</p>'
            '<ul class="dc-race">' + "".join(row(op, c) for op, c in lst) + "</ul>"
            '<p class="dc-small">Whole-company capital spending from each company’s own SEC filings (10-K and 10-Q), finance leases excluded; four-quarter periods end on each company’s latest reported quarter. Amazon is Amazon.com and Google is Alphabet.</p></section>')

def ai_html(op, ai, N):
    names = {op} | ALIAS.get(op, set())
    mine = []
    for e in ai.values():
        role = "Owner" if any(o["name"] in names for o in e["owner"]) else "User" if any(u["name"] in names for u in e["users"]) else None
        if role: mine.append((role, e))
    if not mine: return ""
    mine.sort(key=lambda x: (x[0] != "Owner", -(x[1].get("power_mw_planned") or 0)))
    plan = sum(e.get("power_mw_planned") or 0 for _, e in mine)
    capex = sum(e.get("capex_busd_planned") or 0 for r, e in mine if r == "Owner")
    energy = collections.Counter(x["name"] for _, e in mine for x in e.get("energy") or [])
    link = lambda e: f'<a href="{N["site"][e["slug"]]}">{E(e["name"])}</a>' if e["slug"] in N["site"] else E(e["name"])
    return ('<section class="dc-co-ai"><h2>AI campuses</h2>'
            f'<p>{E(op)} owns or uses {len(mine)} of the frontier AI campuses tracked by Epoch AI, with about {mw(plan)} of power planned across them'
            + (f" and an estimated ${capex:,.0f} billion of building and chip costs at the ones it owns" if capex else "") + ".</p>"
            '<table class="dc-co-camps"><thead><tr><th>Campus</th><th>Role</th><th>Where</th><th>Power today</th><th>When finished</th><th>Status</th></tr></thead><tbody>' +
            "".join(f"<tr><td>{link(e)}</td><td>{r}</td><td>{E(e.get('country') or '')}</td><td>{mw(e.get('power_mw')) or '—'}</td><td>{mw(e.get('power_mw_planned')) or '—'}</td><td>{E(e.get('status') or '')}</td></tr>" for r, e in mine) +
            "</tbody></table>"
            + (('<h3>Energy partners at these campuses</h3><p class="dc-chips">' + "".join(f"<span>{E(k)} <b>{n}</b></span>" for k, n in energy.most_common()) + "</p>") if energy else "")
            + '<p class="dc-small">Campus figures: <a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI, Frontier AI data centers</a> (CC BY 4.0), estimated from satellite images, permits and announcements. Costs are in 2025 U.S. dollars and include chips.</p></section>')

def main():
    pts, rows, summ, G, ai, recs, ctx = load()
    spell = seo.merge_operators(rows)
    N = names(rows, summ, recs)
    global UPDATED
    UPDATED = summ.get("updated") or TODAY
    global CO
    CO = companies()
    cn = summ["country_names"]
    sh = shell()
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    files = {}
    # nearby: a coarse grid
    cells = collections.defaultdict(list)
    for r in rows:
        cells[(round(r["lat"]), round(r["lon"]))].append(r)
    texts = seo.site_texts(rows, recs, ctx, ai, US, cn, mw)
    for r in rows:
        cand = [x for dy in (-1, 0, 1) for dx in (-1, 0, 1) for x in cells.get((round(r["lat"]) + dy, round(r["lon"]) + dx), []) if x["id"] != r["id"]]
        near = sorted(((x, km(r["lat"], r["lon"], x["lat"], x["lon"])) for x in cand), key=lambda p: p[1])
        near = [p for p in near if p[1] <= 50][:10]
        s = recs.get(r["id"], {})
        e = ai.get(s.get("ai")) if s.get("ai") else None
        t, d, b, ld = site_page(r, s, ctx.get(r["id"], {}), e, G, N, near, cn.get(r["cc"], r["cc"]), texts[r["id"]])
        files[N["site"][r["id"]]] = page(sh, N["site"][r["id"]], t, d, b, ld, main=N["site"].get(seo.SAME.get(r["id"])))
    # countries
    by_cc = collections.defaultdict(list)
    for r in rows:
        by_cc[r["cc"]].append(r)
    for cc, lst in by_cc.items():
        if cc not in N["country"]:
            continue
        name = cn[cc]
        sub = ""
        if cc == "US":
            st = collections.Counter(r["state"] for r in lst if r["state"] in US)
            sub = "<h2>By state</h2><p class=\"dc-chips\">" + "".join(f'<a href="{N["state"][k]}">{E(US[k])} <b>{n}</b></a>' for k, n in sorted(st.items(), key=lambda x: -x[1])) + "</p>"
            lst_show = [r for r in lst if "a" in r["flags"]]
            items = [("Home", "index.html"), (name, N["country"][cc])]
            t, d, b, ld = place_page(name, lst, N, items, f'data-cc="{cc}"', [grid_line("The country", G["countries"].get(cc))], sub, full="the United States")
            b = b.replace(f"<h2>Every site ({len(lst):,})</h2>" + site_list(lst, N), "<h2>AI campuses</h2>" + site_list(lst_show, N))
        else:
            items = [("Home", "index.html"), (name, N["country"][cc])]
            t, d, b, ld = place_page(name, lst, N, items, f'data-cc="{cc}"', [grid_line("The country", G["countries"].get(cc))], full=name + " (country)" if name in US.values() else "")
        files[N["country"][cc]] = page(sh, N["country"][cc], t, d, b, ld)
    # U.S. states and counties
    us = by_cc.get("US", [])
    for st, name in US.items():
        lst = [r for r in us if r["state"] == st]
        if not lst:
            continue
        co = collections.Counter(r["county"] for r in lst if r["county"])
        sub = "<h2>By county</h2><p class=\"dc-chips\">" + "".join(f'<a href="{N["county"][(st, k)]}">{E(k)} <b>{n}</b></a>' for k, n in co.most_common()) + "</p>"
        grid = grid_line(name, G["us_states"].get(st))
        items = [("Home", "index.html"), ("United States", N["country"]["US"]), (name, N["state"][st])]
        t, d, b, ld = place_page(name, lst, N, items, f'data-cc="US" data-st="{st}"', [grid], sub, full="Georgia, USA" if st == "GA" else "")
        files[N["state"][st]] = page(sh, N["state"][st], t, d, b, ld)
        for cty in co:
            l2 = [r for r in lst if r["county"] == cty]
            items2 = items + [(cty, N["county"][(st, cty)])]
            t, d, b, ld = place_page(f"{cty}, {name}", l2, N, items2, f'data-cc="US" data-st="{st}" data-county="{E(cty)}"', [people_line(cty, l2, ctx), grid])
            files[N["county"][(st, cty)]] = page(sh, N["county"][(st, cty)], t, d, b, ld)
    # companies
    for op, f in N["company"].items():
        lst = [r for r in rows if r["operator"] == op]
        ccs = collections.Counter(cn.get(r["cc"], r["cc"]) for r in lst)
        sub = "<h2>Where</h2><p class=\"dc-chips\">" + "".join(f"<span>{E(k)} <b>{n}</b></span>" for k, n in ccs.most_common(20)) + "</p>"
        items = [("Home", "index.html"), ("Companies", "companies.html"), (op, f)]
        co = CO["companies"].get(op)
        spent = f"It spent {bn(co['ttm']['capex'])} on buildings and equipment in the 12 months to {qlabel(co['ttm']['end'])}." if co and co.get("ttm") else ""
        title, desc, intro = seo.company_texts(op, lst, ccs, mw, spent)
        also = sorted((ALIAS.get(op, set()) | set(spell.get(op, []))) - {op})
        body = crumbs(items[:-1] + [(op, None)]) + f'<div class="dc-company" data-op="{E(op)}" data-alias="{E("|".join(also))}"><header class="dc-head"><p class="dc-kicker">Company</p><h1>{E(seo.heading(op))}</h1><p class="dc-lead">{E(intro)}</p></header>' \
            + sub + money_html(op, co) + ai_html(op, ai, N) + f'<h2>Map</h2><div class="dc-map" data-op="{E("|".join([op] + [x for x in spell.get(op, []) if x != op]))}"></div><h2>Every site ({len(lst):,})</h2>' + site_list(lst, N) + "</div>" + updated()
        files[f] = page(sh, f, title, desc, body,
                        [{"@context": "https://schema.org", "@type": "CollectionPage", "name": seo.heading(op), "description": desc, "url": BASE + f, "about": {"@type": "Organization", "name": op}}, bc_ld(items)])
    # the companies index
    ops = collections.Counter(r["operator"] for r in rows if r["operator"] in N["company"])
    body = crumbs([("Home", "index.html"), ("Companies", None)]) + '<header class="dc-head"><p class="dc-kicker">Directory</p><h1>Data center companies</h1>' \
        f'<p class="dc-lead">{len(ops):,} companies that run two or more of the sites in our catalogue, from the cloud giants to local operators.</p></header>' \
        + race_html(N) + '<h2>Every company</h2><p class="dc-chips">' + "".join(f'<a href="{N["company"][o]}">{E(o)} <b>{n}</b></a>' for o, n in ops.most_common()) + "</p>" + updated()
    files["companies.html"] = page(sh, "companies.html", "Data center companies and operators | ODC Matrix",
                                   f"Compare {len(ops):,} data center companies and operators, from cloud giants to local hosts: how many sites each runs, where they are and what they spend.", body, [bc_ld([("Home", "index.html"), ("Companies", "companies.html")])])
    # an old shared address: x-data-centers.html showed three companies whose names have no Latin letters
    gone = {"x-data-centers.html": "companies.html"}
    for f, to in gone.items():
        files[f] = f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Moved | ODC Matrix</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url={to}"></head><body><main id="main"><p>This page moved to <a href="{to}">{to}</a>.</p></main></body></html>'
    skip = set(gone) | {N["site"][i] for i in seo.SAME if i in N["site"]}
    for f, h in files.items():
        open(os.path.join(OUT, f), "w", encoding="utf-8").write(h)
    # sitemaps and robots.txt
    groups = {"sitemap-sites.txt": [f for f in files if f.startswith("data-center-")],
              "sitemap-places.txt": [f for f in files if f.startswith("data-centers-in-")],
              "sitemap-companies.txt": [f for f in files if f.endswith("-data-centers.html") or f == "companies.html"]}
    for g, lst in groups.items():
        open(os.path.join(OUT, g), "w", encoding="utf-8").write("\n".join(BASE + f for f in sorted(lst) if f not in skip) + "\n")
    # robots.txt points at the XML sitemaps from tools/build_sitemaps.py (run it after this script)
    open(os.path.join(OUT, "robots.txt"), "w", encoding="utf-8").write("User-agent: *\nAllow: /\n\nSitemap: " + BASE + "sitemap-index.xml\nSitemap: " + BASE + "sitemap.xml\n")
    # the pages' addresses, for dc.js
    pages = {"site": N["site"], "state": N["state"], "country": N["country"], "county": {f"{k[0]}|{k[1]}": v for k, v in N["county"].items()}, "company": {o: N["company"][k] for k, l in spell.items() if k in N["company"] for o in sorted({k, *l})}}      # every spelling in the data finds its page
    json.dump(pages, open(os.path.join(SITE, "pages.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{len(files):,} pages ({sum(len(v) for v in groups.values()):,} in sitemaps), {sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) / 1e6:.1f} MB")
    if "--pack" in sys.argv:
        out = sys.argv[sys.argv.index("--pack") + 1]
        with tarfile.open(out, "w") as t:
            for f in os.listdir(OUT):
                t.add(os.path.join(OUT, f), arcname=f)
        print("packed", out)

if __name__ == "__main__":
    main()
