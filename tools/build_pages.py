"""Real, indexable HTML pages for every site, country, U.S. state, U.S. county and company -> data/pages/ (gitignored),
wrapped in the live site's own header, footer, styles and scripts, plus sitemaps, robots.txt and data/site/pages.json
(the address of each page, for the site's own links). The interactive record, place and company views still load on top
(dc.js reads the data- attributes), so people get the maps and search engines get the text.

  python tools/build_pages.py              build data/pages/ from data/site/ and the live shell
  python tools/build_pages.py --pack OUT   also pack them as a tar for the template folder (see README: publish pages)

Run after build_catalog.py, build_context.py and build_ai.py.
"""
import collections, datetime, hashlib, html, json, math, os, re, sys, tarfile, unicodedata, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "data", "site")
OUT = os.path.join(ROOT, "data", "pages")
BASE = "https://onlydatacenters.tenshisystems.com/"
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com)"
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
    company = company_slugs(ops)
    return {"site": site, "state": state, "country": country, "county": county, "company": company}

# ------------------------------------------------------------------ the shell
def shell():
    req = urllib.request.Request(BASE + "site.html", headers={"User-Agent": UA})
    s = urllib.request.urlopen(req, timeout=60).read().decode("utf-8")
    s = re.sub(r"<title>[\s\S]*?</title>", "", s, flags=re.I)
    s = re.sub(r'<meta\s+(name="description"|property="og:(title|description|url|image|image:alt|image:width|image:height|type)"|name="twitter:[a-z]+")[^>]*>\s*', "", s, flags=re.I)
    s = re.sub(r'<link rel="canonical"[^>]*>\s*', "", s, flags=re.I)
    s = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>', "", s, flags=re.I)
    s = re.sub(r'(href|src)="(style\.css|site\.js)\?v=[^"]*"', r'\1="\2"', s)
    m = re.search(r"(<main\b[^>]*>)[\s\S]*?(</main>)", s)
    if not m or "</head>" not in s:
        raise SystemExit("the live page doesn't look like a site page")
    return s, m

def page(sh, f, title, desc, body, ld=None, image=None):
    s, m = sh
    plain = title.replace(" | Only Data Centers", "")
    head = (f"<title>{E(title)}</title>\n<meta name=\"description\" content=\"{E(desc)}\">\n<link rel=\"canonical\" href=\"{BASE}{f}\">\n"
            f"<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"Only Data Centers\">\n"
            f"<meta property=\"og:title\" content=\"{E(plain)}\">\n"
            f"<meta property=\"og:description\" content=\"{E(desc)}\">\n<meta property=\"og:url\" content=\"{BASE}{f}\">\n"
            + (f"<meta property=\"og:image\" content=\"{E(image)}\">\n" if image else "")
            + "<meta name=\"twitter:card\" content=\"summary_large_image\">\n"
            + f"<meta name=\"twitter:title\" content=\"{E(plain)}\">\n<meta name=\"twitter:description\" content=\"{E(desc)}\">\n"
            + "".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False).replace("<", "\\u003c") + "</script>\n" for x in (ld or [])))
    out = s[: m.start()] + m.group(1) + '<div class="wrap">' + body + "</div>" + m.group(2) + s[m.end():]
    return out.replace("</head>", head + "</head>", 1)

def crumbs(items):
    return '<nav class="dc-crumbs">' + " / ".join(f'<a href="{E(u)}">{E(t)}</a>' if u else E(t) for t, u in items) + "</nav>"
def bc_ld(items, page=None):
    el = []
    for t, u in items:
        if not t or not u:
            continue
        el.append({"@type": "ListItem", "position": len(el) + 1, "name": t, "item": BASE + u})
    out = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": el}
    if page:
        out["@id"] = BASE + page + "#breadcrumb"
    return out
def site_list(rows, N, limit=None):
    rows = sorted(rows, key=lambda r: (-(r["power_mw"] or 0), -(r["area_m2"] or 0), r["name"]))
    lim = rows[:limit] if limit else rows
    return '<ul class="dc-seo-list">' + "".join(
        f'<li><a href="{N["site"][r["id"]]}">{E(r["name"])}</a><span>{E(r["operator"] or "")}{" · " + E(r["town"]) if r.get("town") else ""}'
        f'{" · " + mw(r["power_mw"]) if r["power_mw"] else ""}{" · AI campus" if "a" in r["flags"] else ""}</span></li>' for r in lim) + "</ul>"
def updated(note="", correction=None):
    """Page-build date is TODAY. Pass correction to prefill the contact form for one record."""
    href = E(correction) if correction else "contact.html"
    extra = (". " + note) if note else ""
    return (f'<p class="dc-small dc-updated">Last updated {TODAY}{extra}. '
            f'<a href="methodology.html">How this is built</a> · '
            f'<a href="{href}">Suggest a correction</a></p>')

# ------------------------------------------------------------------ links, titles, schema (markets, operators, projects)
# Hand-made pages the CMS already publishes. Linked only by these exact filenames.
CMS = {"places": "places.html", "companies": "companies.html", "pipeline": "pipeline.html", "projects": "projects.html", "news": "news.html", "ai": "ai.html"}
# News and Epoch sometimes use another name for an operator that has a page. Same map as cms/pipeline.js and tools/news.py.
ALIAS_TO = {"Amazon": "Amazon Web Services", "AWS": "Amazon Web Services", "Alphabet": "Google", "Facebook": "Meta"}

def company_slugs(ops):
    """One file per operator with at least two sites. A bigger fleet keeps the plain slug when two names collapse to one."""
    used, out = set(), {}
    for o, n in sorted(ops.items(), key=lambda kv: (-kv[1], kv[0].lower(), kv[0])):
        if n < 2:
            continue
        base = slugify(o)
        if not base or base == "x" or len(base) < 2:
            base = "operator-" + hashlib.sha1(o.encode("utf-8")).hexdigest()[:8]
        s = base if base not in used else base + "-" + hashlib.sha1(o.encode("utf-8")).hexdigest()[:6]
        root, k = s, 2
        while s in used:
            s = f"{root}-{k}"
            k += 1
        used.add(s)
        out[o] = s + "-data-centers.html"
    return out

def place_desc(rows, scope):
    n = len(rows)
    ai = sum(1 for r in rows if "a" in (r.get("flags") or ""))
    ops = len({r["operator"] for r in rows if r.get("operator")})
    site = "data center site" if n == 1 else "data center sites"
    s = f"{n:,} {site} in {scope}"
    if ai == 1:
        s += ", 1 of them an AI campus"
    elif ai:
        s += f", {ai:,} of them AI campuses"
    if ops == 1:
        s += ", operated by 1 operator"
    elif ops:
        s += f", operated by {ops:,} operators"
    return s + "."

def item_list(pairs, name=None):
    node = {"@type": "ItemList", "numberOfItems": len(pairs), "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "url": BASE + h} for i, (n, h) in enumerate(pairs) if h]}
    node["numberOfItems"] = len(node["itemListElement"])
    if name:
        node["name"] = name
    return node

def webpage_ld(f, title, desc, crumbs, kind="CollectionPage", main=None, about=None):
    name = title.split(" | Only Data Centers")[0]
    node = {"@context": "https://schema.org", "@type": kind, "@id": BASE + f, "url": BASE + f, "name": name, "description": desc,
            "inLanguage": "en", "isPartOf": {"@type": "WebSite", "name": "Only Data Centers", "url": BASE},
            "breadcrumb": {"@id": BASE + f + "#breadcrumb"}}
    if about:
        node["about"] = about
    if main and main.get("numberOfItems"):
        node["mainEntity"] = main
    return [node, bc_ld(crumbs, f)]

def chips(pairs):
    """(label, href, count or None). href is omitted when that page is not built."""
    bits = []
    for label, href, count in pairs:
        inner = E(label) + (f" <b>{count}</b>" if count is not None else "")
        bits.append(f'<a href="{E(href)}">{inner}</a>' if href else f"<span>{inner}</span>")
    return '<p class="dc-chips">' + "".join(bits) + "</p>" if bits else ""

def rel_section(blocks):
    body = "".join(f"<h2>{E(h)}</h2>{html}" for h, html in blocks if html)
    return '<section class="dc-rel" aria-label="Related pages">' + body + "</section>" if body else ""

def same_company(tag, op):
    return tag == op or tag in ALIAS.get(op, ())

def catalogue_pages(rows, N):
    """Files main() will write. Empty states and countries are not included."""
    files = {N["site"][r["id"]] for r in rows}
    by_cc = collections.defaultdict(list)
    for r in rows:
        by_cc[r["cc"]].append(r)
    for cc in by_cc:
        if cc in N["country"]:
            files.add(N["country"][cc])
    us = by_cc.get("US", [])
    for st in US:
        lst = [r for r in us if r["state"] == st]
        if not lst:
            continue
        files.add(N["state"][st])
        for cty in {r["county"] for r in lst if r["county"]}:
            if (st, cty) in N["county"]:
                files.add(N["county"][(st, cty)])
    files.update(N["company"].values())
    files.add("companies.html")
    return files

def pages_index(N, built):
    return {"site": {i: f for i, f in N["site"].items() if f in built},
            "state": {st: f for st, f in N["state"].items() if f in built},
            "country": {cc: f for cc, f in N["country"].items() if f in built},
            "county": {f"{a}|{b}": f for (a, b), f in N["county"].items() if f in built},
            "company": {o: f for o, f in N["company"].items() if f in built}}

def load_mentions():
    """States, counties and companies the news and the project tracker actually name. Missing files yield empty sets."""
    news_states, news_ops, items = set(), set(), []
    p = os.path.join(ROOT, "data", "news", "news.json")
    if os.path.exists(p):
        items = json.load(open(p, encoding="utf-8")).get("items") or []
        for i in items:
            news_states.update(i.get("states") or [])
            for c in i.get("companies") or []:
                news_ops.add(c)
                if c in ALIAS_TO and ALIAS_TO[c] :
                    news_ops.add(ALIAS_TO[c])
    projects, by_county = [], {}
    p = os.path.join(ROOT, "data", "news", "projects.json")
    if os.path.exists(p):
        projects = json.load(open(p, encoding="utf-8")).get("projects") or []
        for pr in projects:
            if pr.get("state") and pr.get("county") and pr.get("id"):
                by_county[(pr["state"], pr["county"])] = pr
    return {"news_states": news_states, "news_ops": news_ops, "projects": projects, "by_county": by_county,
            "project_states": {pr.get("state") for pr in projects if pr.get("state")}}

def href_ok(N, built, kind, key):
    f = N[kind].get(key) if kind != "county" else N["county"].get(key)
    return f if f and f in built else ""

# ------------------------------------------------------------------ site pages
# Kind and source labels for one facility record. Only values the record actually carries.
_KIND = {"reported": "Reported", "estimated": "Estimated", "derived": "Derived", "modelled": "Modelled", "unknown": "Unknown"}
_SRC = {"osm": ("OpenStreetMap", "dc-src-osm"), "epoch": ("Epoch AI estimate", "dc-src-epoch"),
        "epochr": ("Epoch AI", "dc-src-epochr"), "geo": ("Location data", "dc-src-geo"),
        "mix": ("OpenStreetMap or Epoch AI", "dc-src-mix")}

def _kind(k):
    label = _KIND.get(k or "")
    return f' <span class="fp-kind fp-kind-{k}">{label}</span>' if label else ""

def _src(key):
    pair = _SRC.get(key or "")
    return f' <span class="dc-src {pair[1]}">{pair[0]}</span>' if pair else ""

def _fact(label, value, src="", kind="", note=""):
    if value:
        bits = f"{value}{_src(src)}{_kind(kind)}"
    else:
        bits = f'<span class="fp-unknown">Unknown</span>{_kind("unknown")}'
    if note:
        bits += f"<small>{note}</small>"
    return f"<tr><th>{label}</th><td>{bits}</td></tr>"

def _party(o):
    name = E((o or {}).get("name") or "")
    c = (o or {}).get("confidence") or ""
    if c in ("confident", "likely", "speculative"):
        name += f' <i class="dc-conf {c}" title="Epoch AI label on this name">{c}</i>'
    return name

def _merged(s, e):
    sources = s.get("sources") or []
    osm = "osm" in sources or bool(s.get("osm"))
    epoch = "epoch" in sources or bool(e)
    return "mix" if osm and epoch else "epochr" if epoch else "osm" if osm else ""

def site_page(r, s, cx, e, G, N, near, cname, built=""):
    stname = US.get(r["state"], r["state"]) if r["cc"] == "US" else r["state"]
    where = ", ".join(x for x in dict.fromkeys([r["county"], stname, cname]) if x)
    kind = "AI data center campus" if e else "data center"
    desc = f'{r["name"]}{", operated by " + r["operator"] + "," if r["operator"] else ""} is {"an" if e else "a"} {kind} in {where}.'
    if e and e.get("power_mw_planned"):
        desc += f' Planned power: {mw(e["power_mw_planned"])}.'
    if cx.get("town"):
        desc += f' Near {cx["town"]["name"]}.'
    items = [("Home", "index.html"), (cname, N["country"].get(r["cc"]))]
    if r["cc"] == "US" and r["state"] in US:
        items.append((stname, N["state"][r["state"]]))
        if r["county"] and (r["state"], r["county"]) in N["county"]:
            items.append((r["county"], N["county"][(r["state"], r["county"])]))
    items.append((r["name"], N["site"][r["id"]]))
    merged = _merged(s, e)
    approx = bool(s.get("approx")) or ("~" in (r.get("flags") or ""))
    osm_ids = s.get("osm") or []
    oid = osm_ids[0] if osm_ids else ""
    op = r["operator"]
    op_html = f'<a href="{N["company"][op]}">{E(op)}</a>' if op and op in N["company"] else (E(op) if op else "")
    if approx:
        coord_src, coord_kind = "geo", "derived"
        coord_note = "Placed at the town or county. This record is flagged approximate because the exact site is not in the sources."
        loc_words = "Approximate (town or county)"
    elif merged == "epochr":
        coord_src, coord_kind = "geo", "derived"
        coord_note = "Geocoded from the published address, or taken from Epoch AI GPU-cluster coordinates when that address did not geocode."
        loc_words = "Geocoded address"
    else:
        coord_src, coord_kind = "osm", "reported"
        coord_note = "A building or campus outline mapped in OpenStreetMap." if oid[:1] in "wr" else "A point mapped in OpenStreetMap."
        loc_words = "Mapped outline" if oid[:1] in "wr" else "Mapped point"
    addr_src = "epochr" if merged == "epochr" else "mix" if merged == "mix" else "osm"
    rows = [
        _fact("Record id", f'<code>{E(r["id"])}</code>', kind="derived", note="The id used in the page address and in a correction."),
        _fact("Operator", op_html, merged if op else "", "reported", "The mapped operator, or the Epoch AI owner when the map names none." if merged == "mix" and op else ""),
        _fact("Owner", ", ".join(_party(o) for o in (e or {}).get("owner") or []), "epochr" if e else "", "reported", "Epoch's label is shown beside a name only when Epoch recorded one." if e else ""),
        _fact("Used by", ", ".join(_party(o) for o in (e or {}).get("users") or []), "epochr" if e else "", "reported"),
        _fact("Status", E(r["status"]), "epoch" if e else "osm", "derived" if e else "reported",
              "Classified here from Epoch AI's power figures." if e else "From OpenStreetMap tags. Operating unless the feature is tagged under construction, disused or abandoned."),
        _fact("Opened", E(s.get("opened") or ""), "osm", "reported", "The start_date tag on the OpenStreetMap feature, as mapped." if s.get("opened") else ""),
        _fact("Facility power today", mw(e.get("power_mw")) if e else "", "epoch", "estimated"),
        _fact("Facility power when finished", mw(e.get("power_mw_planned")) if e else "", "epoch", "estimated"),
        _fact("IT power today", mw(e.get("it_power_mw")) if e else "", "epoch", "estimated", "Epoch AI's estimate of the power the computers themselves draw." if e and e.get("it_power_mw") else ""),
        _fact("AI computing power", f'about {fmt(round(e["h100e"], -3))} H100-equivalents' if e and e.get("h100e") else "", "epoch", "estimated", "Epoch AI's estimate, rounded here to the nearest thousand." if e and e.get("h100e") else ""),
        _fact("Chips", E(", ".join(e.get("chips_all") or [])) if e else "", "epochr" if e else "", "reported"),
        _fact("Capital cost", (f'about ${fmt(e["capex_busd"], 1)} billion' + (f', about ${fmt(e["capex_busd_planned"], 1)} billion when finished' if (e.get("capex_busd_planned") or 0) > e["capex_busd"] * 1.05 else "")) if e and e.get("capex_busd") else "", "epoch", "estimated", "Epoch AI's estimate, 2025 U.S. dollars, chips included." if e and e.get("capex_busd") else ""),
        _fact("Footprint", f'{fmt(round(s["area_m2"] * 10.7639, -3))} sq ft ({fmt(s["area_m2"])} m²)' if s.get("area_m2") else "", "osm", "derived", "Area of the mapped outline, converted here to square feet." if s.get("area_m2") else ""),
        _fact("Buildings mapped", fmt(s["buildings"]) if s.get("buildings") else "", "osm", "derived"),
        _fact("Address", E(s.get("address") or ""), addr_src if s.get("address") else "", "reported"),
        _fact("Location", E(where), "geo", "derived", "Worked out from the coordinates: U.S. Census county boundaries, Natural Earth country and state borders."),
        _fact("Coordinates", f'{r["lat"]:.5f}, {r["lon"]:.5f}', coord_src, coord_kind, coord_note),
    ]
    if cx.get("town"):
        twn = cx["town"]
        rows.append(_fact("Nearest town", f'{E(twn["name"])}, {fmt(twn["km"], 1)} km', "osm", "derived", "Straight-line distance calculated here."))
    if s.get("aka"):
        rows.append(_fact("Also known as", E(" · ".join(s.get("aka") or [])), "osm", "reported"))
    ctxp = []
    if cx.get("substation"):
        sb = cx["substation"]
        ctxp.append(f'From OpenStreetMap, straight-line distance calculated here: the nearest transmission substation{" (" + E(sb["name"]) + ")" if sb.get("name") else ""} is {sb["kv"]} kV, {fmt(sb["km"], 1)} km away. Near does not mean connected.')
    if cx.get("plants"):
        pl = cx["plants"]
        top = ", ".join(f'{E(x["name"])} ({E(x["source"]).lower()}, {fmt(x["mw"])} MW)' for x in pl["top"][:3])
        ctxp.append(f'From OpenStreetMap, within a 50 km straight line calculated here: {pl["count"]} power plants of 1 MW or more, about {mw(pl["mw"])} in all, including {top}.')
    g = (G["us_states"].get(r["state"]) if r["cc"] == "US" else None) or G["countries"].get(r["cc"])
    if g and g.get("mix"):
        mix = sorted(((g["mix"].get(k) or 0, n) for k, n in MIXN), reverse=True)[:3]
        gsrc = E(g.get("source") or "grid statistics")
        ctxp.append(f'{E(stname if r["cc"] == "US" else cname)} got {fmt(g["low_carbon"], 0)}% of its electricity from low-carbon sources in {g["year"]} ({gsrc}, reported); the largest sources were '
                    + ", ".join(f"{n} ({v:.0f}%)" for v, n in mix) + ".")
        if g.get("price", {}).get("residential"):
            p = g["price"]
            when = p.get("this") or p.get("period") or ""
            ctxp.append(f'Average electricity prices{", " + E(when) if when else ""}: {p["residential"]:.1f}¢ per kWh for homes and {p["industrial"]:.1f}¢ for industry ({gsrc}, reported).')
    if cx.get("water"):
        w = cx["water"]
        ctxp.append(f'Water stress in the area is {E(w["stress"]).lower()} today and modelled to be {E(w["stress_2050"]).lower()} by 2050 (WRI Aqueduct 4.0, modelled for the river basin, not this site). This record has no separate date for that layer.')
    if cx.get("county") and r["county"]:
        k = cx["county"]
        cy = (G.get("census") or {}).get("year") or ""
        ctxp.append(f'{E(r["county"])} has about {fmt(k["pop"] or 0)} residents' + (f' and a median household income of ${fmt(k["income"])}' if k.get("income") else "")
                    + f' (U.S. Census Bureau, American Community Survey{", " + E(cy) if cy else ""}, reported for the county).')
    epoch_notes = [t["date"] for t in (e.get("timeline") or []) if t.get("date") and not t.get("projected")] if e else []
    epoch_asof = epoch_notes[-1] if epoch_notes else ""
    fresh = []
    if built:
        fresh.append(f'<li><span>Catalogue built</span><b><time datetime="{E(built)}">{E(built)}</time></b></li>')
    if epoch_asof:
        fresh.append(f'<li><span>Newest Epoch AI note</span><b><time datetime="{E(epoch_asof)}">{E(epoch_asof)}</time></b></li>')
    if g and g.get("year"):
        fresh.append(f'<li><span>Electricity mix year</span><b>{E(g["year"])}</b></li>')
    fresh.append(f'<li><span>Location</span><b>{E(loc_words)}</b></li>')
    if e and merged != "epochr":
        trust = "The place and the mapped outline come from OpenStreetMap. Power, chips and cost are Epoch AI estimates. A name carries Epoch's own label only when Epoch recorded one."
    elif e:
        trust = "This campus is from Epoch AI. Power, chips and cost are their estimates. A name carries Epoch's own label only when Epoch recorded one."
    else:
        trust = "Facts on this record come from OpenStreetMap, as mapped. Figures calculated here are marked derived."
    tl = ""
    if e and e.get("timeline"):
        tl = '<h2>How it was built</h2><p class="dc-small">Notes from Epoch AI. A date marked projected is Epoch\'s forward estimate, not a completed event.</p><ol class="dc-timeline">' + "".join(
            f'<li><time>{E(t["date"])}{" · projected" if t["projected"] else ""}</time><p>{E(re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t["note"]))}</p></li>' for t in e["timeline"]) + "</ol>"
    near_html = ""
    if near:
        near_html = '<h2>Nearby data centers</h2><p class="dc-small"><span class="fp-kind fp-kind-derived">Derived</span> Straight-line distances calculated here.</p>' + '<ul class="dc-seo-list">' + "".join(
            f'<li><a href="{N["site"][x["id"]]}">{E(x["name"])}</a><span>{E(x["operator"] or "")} · {fmt(d, 1)} km</span></li>' for x, d in near) + "</ul>"
    src = [f'<li><a href="https://www.openstreetmap.org/{ {"n": "node", "w": "way", "r": "relation"}[o[0]] }/{o[1:]}" rel="noopener">OpenStreetMap {E(o)}</a></li>' for o in osm_ids[:6]]
    if e:
        src.append('<li><a href="https://epoch.ai/data/ai-data-centers" rel="noopener">Epoch AI, AI data centers</a> (CC BY 4.0)</li>')
        src += [f'<li><a href="{E(x["url"])}" rel="nofollow noopener">{E(x["title"])}</a></li>' for x in (e.get("sources") or [])[:8]]
    if s.get("wikidata"):
        src.append(f'<li><a href="https://www.wikidata.org/wiki/{E(s["wikidata"])}" rel="noopener">Wikidata {E(s["wikidata"])}</a></li>')
    subject = f'Correction: {r["name"]} ({r["id"]})'[:300]
    corr = "contact.html?" + urllib.parse.urlencode({"subject": subject, "name": r["name"], "record": str(r["id"])})
    correct = ('<section class="fp-correct"><h2>Suggest a correction</h2>'
               f'<p>Something wrong or missing on <b>{E(r["name"])}</b>? The form opens with this record\'s name and id filled in. A source for the right figure helps.</p>'
               f'<p><a class="fp-btn" href="{E(corr)}">Suggest a fix for {E(r["name"])}</a></p>'
               f'<p class="dc-small">Record id <code>{E(r["id"])}</code>.</p></section>')
    body = (crumbs(items[:-1] + [(r["name"], None)]) +
            f'<div class="dc-record" data-id="{E(r["id"])}"><header class="dc-head"><p class="dc-kicker">{"AI campus · " if e else "Data center · "}{E(where)}</p><h1>{E(r["name"])}</h1>'
            f'<p class="dc-lead">{E(desc)}</p></header>'
            f'<section class="fp-trust"><p>{trust} A field these sources do not have says unknown.</p><ul class="fp-dates">{"".join(fresh)}</ul></section>'
            f'<table class="dc-facts">{"".join(rows)}</table>'
            + ("<h2>Why here: power, water and people</h2>" + "".join(f"<p>{x}</p>" for x in ctxp) if ctxp else "")
            + tl + near_html + "<h2>Sources</h2><ul class=\"dc-sources\">" + "".join(src) + "</ul>" + correct + "</div>"
            + updated(f"Catalogue data as of {built}" if built else "", corr))
    ld = [{"@context": "https://schema.org", "@type": "Place", "name": r["name"], "description": desc, "url": BASE + N["site"][r["id"]],
           "geo": {"@type": "GeoCoordinates", "latitude": r["lat"], "longitude": r["lon"]},
           "address": {"@type": "PostalAddress", "addressLocality": (cx.get("town") or {}).get("name", ""), "addressRegion": stname or "", "addressCountry": r["cc"]}},
          bc_ld(items)]
    return f'{r["name"]}: {kind} in {where} | Only Data Centers', desc, body, ld

# ------------------------------------------------------------------ place and company pages
def place_page(title_place, rows, N, items, data_attrs, intro, sub=None, seo_title=None, seo_desc=None, after="", listed=None, list_name="Every site"):
    desc = seo_desc or place_desc(rows, title_place)
    title = seo_title or f"Data centers in {title_place} | Only Data Centers"
    f = items[-1][1]
    show = rows if listed is None else listed
    ordered = sorted(show, key=lambda r: (-(r["power_mw"] or 0), -(r["area_m2"] or 0), r["name"]))
    main = item_list([(r["name"], N["site"][r["id"]]) for r in ordered if r["id"] in N["site"]], list_name)
    ld = webpage_ld(f, title, desc, items, main=main, about={"@type": "AdministrativeArea", "name": title_place})
    # The interactive map replaces everything inside .dc-place. Cross-links stay outside so they remain in the rendered page.
    body = (crumbs(items[:-1] + [(items[-1][0], None)])
            + f'<div class="dc-place" {data_attrs}><header class="dc-head"><p class="dc-kicker">Data centers in</p><h1>{E(title_place)}</h1>'
            + f'<p class="dc-lead">{E(intro)}</p></header>' + (sub or "") + "</div>" + after + updated())
    return title, desc, body, ld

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

def ai_html(op, ai, N, where=None):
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
    link = lambda e: f'<a href="{N["site"][e["slug"]]}">{E(e["name"])}</a>' if e.get("slug") in N["site"] else E(e["name"])
    loc = lambda e: where(e) if where else E(e.get("country") or "")
    return ('<section class="dc-co-ai"><h2>AI campuses</h2>'
            f'<p>{E(op)} owns or uses {len(mine)} of the frontier AI campuses tracked by Epoch AI, with about {mw(plan)} of power planned across them'
            + (f" and an estimated ${capex:,.0f} billion of building and chip costs at the ones it owns" if capex else "") + ".</p>"
            '<table class="dc-co-camps"><thead><tr><th>Campus</th><th>Role</th><th>Where</th><th>Power today</th><th>When finished</th><th>Status</th></tr></thead><tbody>' +
            "".join(f"<tr><td>{link(e)}</td><td>{r}</td><td>{loc(e)}</td><td>{mw(e.get('power_mw')) or '—'}</td><td>{mw(e.get('power_mw_planned')) or '—'}</td><td>{E(e.get('status') or '')}</td></tr>" for r, e in mine) +
            "</tbody></table>"
            + (('<h3>Energy partners at these campuses</h3><p class="dc-chips">' + "".join(f"<span>{E(k)} <b>{n}</b></span>" for k, n in energy.most_common()) + "</p>") if energy else "")
            + '<p class="dc-small">Campus figures: <a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI, Frontier AI data centers</a> (CC BY 4.0), estimated from satellite images, permits and announcements. Costs are in 2025 U.S. dollars and include chips.</p></section>')

def campus_where(e, by_id, N, built, cn):
    r = by_id.get(e.get("slug"))
    parts = []
    if r:
        if r["cc"] == "US" and r.get("county") and r.get("state") in US:
            href = href_ok(N, built, "county", (r["state"], r["county"]))
            if href:
                parts.append(f'<a href="{href}">{E(r["county"])}</a>')
        if r["cc"] == "US" and r.get("state") in US:
            href = href_ok(N, built, "state", r["state"])
            if href:
                parts.append(f'<a href="{href}">{E(US[r["state"]])}</a>')
        href = href_ok(N, built, "country", r.get("cc"))
        if href:
            parts.append(f'<a href="{href}">{E(cn.get(r["cc"], r["cc"]))}</a>')
        if parts:
            return ", ".join(parts)
    name = e.get("country") or ""
    for cc, nm in cn.items():
        if nm == name:
            href = href_ok(N, built, "country", cc)
            if href:
                return f'<a href="{href}">{E(nm)}</a>'
    return E(name)

def market_tail(op_rows, list_rows, N, built, sig, cc, st=None, county=None, ai_only=False):
    """Operators, projects and the site index. Rendered outside .dc-place so the map script does not remove the links."""
    blocks = []
    ops = collections.Counter(r["operator"] for r in op_rows if r.get("operator") in N["company"] and N["company"][r["operator"]] in built)
    if ops:
        html = chips([(o, N["company"][o], n) for o, n in ops.most_common()])
        html += '<p class="dc-small"><a href="companies.html">All companies</a></p>'
        blocks.append(("Operators with a page here", html))
    links = []
    if any("a" in (r.get("flags") or "") for r in op_rows):
        links.append('<a href="pipeline.html">AI campus pipeline</a>')
    if county and st and (st, county) in sig["by_county"]:
        pr = sig["by_county"][(st, county)]
        links.append(f'<a href="projects.html#{E(pr["id"])}">Proposed projects</a>')
    elif st and st in sig["project_states"]:
        links.append(f'<a href="projects.html?st={E(st)}">Proposed projects</a>')
    elif cc == "US" and not st and sig["project_states"]:
        links.append('<a href="projects.html">Proposed projects</a>')
    if st and st in sig["news_states"]:
        links.append(f'<a href="news.html?st={E(st)}">News</a>')
    elif cc == "US" and not st and sig["news_states"]:
        links.append('<a href="news.html">News</a>')
    if links:
        blocks.append(("Projects and news", '<p class="dc-chips">' + "".join(links) + "</p>"))
    list_name = "Every site"
    if list_rows:
        list_name = "AI campuses" if ai_only else "Every site"
        heading = "AI campuses" if ai_only else f"Every site ({len(list_rows):,})"
        blocks.append((heading, site_list(list_rows, N)))
    return rel_section(blocks), list_name

def company_where(lst, N, built, cn):
    blocks = []
    ccs = collections.Counter(r["cc"] for r in lst if r.get("cc"))
    pairs = [(cn.get(cc, cc), href_ok(N, built, "country", cc), n) for cc, n in ccs.most_common()]
    pairs = [(a, h, n) for a, h, n in pairs if h]
    if pairs:
        blocks.append(("Countries", chips(pairs)))
    sts = collections.Counter(r["state"] for r in lst if r["cc"] == "US" and r.get("state") in US)
    pairs = [(US[st], href_ok(N, built, "state", st), n) for st, n in sts.most_common()]
    pairs = [(a, h, n) for a, h, n in pairs if h]
    if pairs:
        blocks.append(("U.S. states", chips(pairs)))
    ctys = collections.Counter((r["state"], r["county"]) for r in lst if r["cc"] == "US" and r.get("state") in US and r.get("county"))
    pairs = [(f"{cty}, {US[st]}", href_ok(N, built, "county", (st, cty)), n) for (st, cty), n in ctys.most_common()]
    pairs = [(a, h, n) for a, h, n in pairs if h]
    if pairs:
        blocks.append(("U.S. counties", chips(pairs)))
    inner = "".join(f"<h3>{E(h)}</h3>{html}" for h, html in blocks)
    return "<h2>Where</h2>" + inner if inner else ""

def company_projects(op, lst, sig):
    links = []
    if any("a" in (r.get("flags") or "") for r in lst):
        links.append('<a href="pipeline.html">AI campus pipeline</a>')
    seen = set()
    for pr in sig["projects"]:
        if not pr.get("id") or pr["id"] in seen:
            continue
        if not any(same_company(c, op) for c in (pr.get("companies") or [])):
            continue
        seen.add(pr["id"])
        label = ", ".join(x for x in (pr.get("county"), US.get(pr.get("state"), pr.get("state"))) if x)
        links.append(f'<a href="projects.html#{E(pr["id"])}">{E(label)}</a>')
    if op in sig["news_ops"]:
        links.append(f'<a href="news.html?co={urllib.parse.quote(op)}">News</a>')
    if not links:
        return ""
    return '<h2>Projects and news</h2><p class="dc-chips">' + "".join(links) + "</p>"

def company_desc(op, lst, cn):
    ccs = [r["cc"] for r in lst if r.get("cc")]
    n, k = len(lst), len(set(ccs))
    site = "data center site" if n == 1 else "data center sites"
    where = cn.get(ccs[0], ccs[0]) if k == 1 and ccs else ("1 country" if k == 1 else f"{k} countries")
    s = f"{op} operates {n:,} {site} in {where} in this catalogue."
    ai_n = sum(1 for r in lst if "a" in (r.get("flags") or ""))
    if ai_n == 1:
        s += " 1 is an AI campus."
    elif ai_n:
        s += f" {ai_n:,} are AI campuses."
    return s

def main():
    pts, rows, summ, G, ai, recs, ctx = load()
    N = names(rows, summ, recs)
    global CO
    CO = companies()
    cn = summ["country_names"]
    built = catalogue_pages(rows, N)
    sig = load_mentions()
    by_id = {r["id"]: r for r in rows}
    if "--pages-only" in sys.argv:
        idx = pages_index(N, built)
        json.dump(idx, open(os.path.join(SITE, "pages.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print(f"pages.json: {len(idx['site'])} sites, {len(idx['country'])} countries, {len(idx['state'])} states, {len(idx['county'])} counties, {len(idx['company'])} companies")
        return
    sh = shell()
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    files = {}
    # nearby: a coarse grid
    cells = collections.defaultdict(list)
    for r in rows:
        cells[(round(r["lat"]), round(r["lon"]))].append(r)
    for r in rows:
        cand = [x for dy in (-1, 0, 1) for dx in (-1, 0, 1) for x in cells.get((round(r["lat"]) + dy, round(r["lon"]) + dx), []) if x["id"] != r["id"]]
        near = sorted(((x, km(r["lat"], r["lon"], x["lat"], x["lon"])) for x in cand), key=lambda p: p[1])
        near = [p for p in near if p[1] <= 50][:10]
        s = recs.get(r["id"], {})
        e = ai.get(s.get("ai")) if s.get("ai") else None
        # === sprint-3: facility trust (catalogue build date on the record page) ===
        t, d, b, ld = site_page(r, s, ctx.get(r["id"], {}), e, G, N, near, cn.get(r["cc"], r["cc"]), summ.get("updated") or "")
        # === end sprint-3 ===
        files[N["site"][r["id"]]] = page(sh, N["site"][r["id"]], t, d, b, ld)
    # countries, U.S. states and U.S. counties
    by_cc = collections.defaultdict(list)
    for r in rows:
        by_cc[r["cc"]].append(r)
    us = by_cc.get("US", [])
    live_state_names = {US[st] for st in {r["state"] for r in us if r["state"] in US}}
    for cc, lst in by_cc.items():
        if cc not in N["country"] or N["country"][cc] not in built:
            continue
        name = cn[cc]
        if cc == "US":
            stc = collections.Counter(r["state"] for r in lst if r["state"] in US and N["state"].get(r["state"]) in built)
            sub = "<h2>By state</h2>" + chips([(US[k], N["state"][k], n) for k, n in sorted(stc.items(), key=lambda x: -x[1])])
            ai_rows = [r for r in lst if "a" in (r.get("flags") or "")]
            intro = "Every data center we can find in the United States, by state."
            if ai_rows:
                intro += f" {len(ai_rows):,} of them are AI campuses."
            items = [("Home", "index.html"), ("Places", "places.html"), (name, N["country"][cc])]
            tail, list_name = market_tail(lst, ai_rows, N, built, sig, cc, ai_only=True)
            t, d, b, ld = place_page(name, lst, N, items, f'data-cc="{cc}"', intro, sub,
                                     f"Data centers in {name} | Only Data Centers", place_desc(lst, "the United States"), tail, ai_rows, list_name)
        else:
            label = f"{name}, the country" if name in live_state_names else name
            items = [("Home", "index.html"), ("Places", "places.html"), (label, N["country"][cc])]
            intro = f"Every data center we can find in {label}, with its operator, size and power."
            tail, list_name = market_tail(lst, lst, N, built, sig, cc)
            t, d, b, ld = place_page(label, lst, N, items, f'data-cc="{cc}"', intro, "",
                                     f"Data centers in {label} | Only Data Centers", place_desc(lst, label), tail, lst, list_name)
        files[N["country"][cc]] = page(sh, N["country"][cc], t, d, b, ld)
    for st, name in US.items():
        lst = [r for r in us if r["state"] == st]
        if not lst or N["state"][st] not in built:
            continue
        co = collections.Counter(r["county"] for r in lst if r["county"] and N["county"].get((st, r["county"])) in built)
        county_chips = chips([(k, N["county"][(st, k)], n) for k, n in co.most_common()])
        sub = "<h2>By county</h2>" + county_chips if county_chips else ""
        g = G["us_states"].get(st, {})
        scope = f"{name}, United States"
        intro = f"Every data center we can find in {scope}." + (f' {name} got {fmt(g["low_carbon"], 0)}% of its electricity from low-carbon sources in {g["year"]}.' if g.get("low_carbon") is not None else "")
        items = [("Home", "index.html"), ("Places", "places.html"), ("United States", N["country"]["US"]), (name, N["state"][st])]
        tail, list_name = market_tail(lst, lst, N, built, sig, "US", st)
        t, d, b, ld = place_page(name, lst, N, items, f'data-cc="US" data-st="{st}"', intro, sub,
                                 f"Data centers in {scope} | Only Data Centers", place_desc(lst, scope), tail, lst, list_name)
        files[N["state"][st]] = page(sh, N["state"][st], t, d, b, ld)
        for cty, _n in co.items():
            l2 = [r for r in lst if r["county"] == cty]
            place = f"{cty}, {name}"
            items2 = [("Home", "index.html"), ("Places", "places.html"), ("United States", N["country"]["US"]), (name, N["state"][st]), (place, N["county"][(st, cty)])]
            tail, list_name = market_tail(l2, l2, N, built, sig, "US", st, cty)
            t, d, b, ld = place_page(place, l2, N, items2, f'data-cc="US" data-st="{st}" data-county="{E(cty)}"',
                                     f"Every data center we can find in {place}.", "",
                                     f"Data centers in {place} | Only Data Centers", place_desc(l2, place), tail, l2, list_name)
            files[N["county"][(st, cty)]] = page(sh, N["county"][(st, cty)], t, d, b, ld)
    # companies
    locate = lambda e: campus_where(e, by_id, N, built, cn)
    for op, f in N["company"].items():
        if f not in built:
            continue
        lst = [r for r in rows if r["operator"] == op]
        ccs = {r["cc"] for r in lst if r.get("cc")}
        ai_mw = sum(r["power_mw"] or 0 for r in lst if "a" in (r.get("flags") or ""))
        intro = f"{op} runs {len(lst):,} of the data center sites in our catalogue, in {len(ccs)} {'country' if len(ccs) == 1 else 'countries'}" + (f", with about {mw(ai_mw)} planned at its AI campuses" if ai_mw else "") + "."
        items = [("Home", "index.html"), ("Companies", "companies.html"), (op, f)]
        co = CO["companies"].get(op)
        if co and co.get("ttm"):
            intro += f" It spent {bn(co['ttm']['capex'])} on buildings and equipment in the 12 months to {qlabel(co['ttm']['end'])}."
        ordered = sorted(lst, key=lambda r: (-(r["power_mw"] or 0), -(r["area_m2"] or 0), r["name"]))
        title = f"{op} data centers | Only Data Centers"
        desc = company_desc(op, lst, cn)
        body = crumbs(items[:-1] + [(op, None)]) + f'<div class="dc-company" data-op="{E(op)}" data-alias="{E("|".join(sorted(ALIAS.get(op, set()))))}"><header class="dc-head"><p class="dc-kicker">Company</p><h1>{E(op)} data centers</h1><p class="dc-lead">{E(intro)}</p></header>' \
            + company_where(lst, N, built, cn) + company_projects(op, lst, sig) + money_html(op, co) + ai_html(op, ai, N, locate) \
            + f'<h2>Map</h2><div class="dc-map" data-op="{E(op)}"></div><h2>Every site ({len(lst):,})</h2>' + site_list(lst, N) + "</div>" + updated()
        files[f] = page(sh, f, title, desc, body, webpage_ld(f, title, desc, items, main=item_list([(r["name"], N["site"][r["id"]]) for r in ordered], "Every site"),
                                                                about={"@type": "Organization", "name": op}))
    # the companies index
    ops = collections.Counter(r["operator"] for r in rows if r["operator"] in N["company"] and N["company"][r["operator"]] in built)
    title = "Data center companies | Only Data Centers"
    desc = f"{len(ops):,} operators with at least two sites in the catalogue, each with its own page."
    items = [("Home", "index.html"), ("Companies", "companies.html")]
    body = crumbs([("Home", "index.html"), ("Companies", None)]) + '<header class="dc-head"><p class="dc-kicker">Directory</p><h1>Data center companies</h1>' \
        f'<p class="dc-lead">{E(desc)} Markets, the build pipeline, proposed projects and the news are linked from each company.</p></header>' \
        + '<p class="dc-chips"><a href="places.html">Places</a><a href="pipeline.html">AI campus pipeline</a><a href="projects.html">Proposed projects</a><a href="news.html">News</a></p>' \
        + race_html(N) + '<h2>Every company</h2><p class="dc-chips">' + "".join(f'<a href="{N["company"][o]}">{E(o)} <b>{n}</b></a>' for o, n in ops.most_common()) + "</p>" + updated()
    files["companies.html"] = page(sh, "companies.html", title, desc, body, webpage_ld("companies.html", title, desc, items, main=item_list([(o, N["company"][o]) for o, _n in ops.most_common()], "Every company")))
    for f, h in files.items():
        open(os.path.join(OUT, f), "w", encoding="utf-8").write(h)
    # sitemaps and robots.txt
    groups = {"sitemap-sites.txt": [f for f in files if f.startswith("data-center-")],
              "sitemap-places.txt": [f for f in files if f.startswith("data-centers-in-")],
              "sitemap-companies.txt": [f for f in files if f.endswith("-data-centers.html") or f == "companies.html"]}
    for g, lst in groups.items():
        open(os.path.join(OUT, g), "w", encoding="utf-8").write("\n".join(BASE + f for f in sorted(lst)) + "\n")
    # robots.txt points at the XML sitemaps from tools/build_sitemaps.py (run it after this script)
    open(os.path.join(OUT, "robots.txt"), "w", encoding="utf-8").write(
        "User-agent: *\nAllow: /\nDisallow: /place.html\nDisallow: /site.html\n\nSitemap: " + BASE + "sitemap-index.xml\nSitemap: " + BASE + "sitemap.xml\n")
    # the pages' addresses, for dc.js. Only pages this build writes: empty states are not listed.
    pages = pages_index(N, built)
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
