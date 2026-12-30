"""Search titles, descriptions and opening paragraphs for the generated pages (used by build_pages.py).

Every text is written from that page's own facts and no two pages share a title or a description. Titles stay within
65 characters and descriptions within 160, so search engines show them whole.
"""
import collections, re, unicodedata

BRAND = " | ODC Matrix"
T_MAX, D_MIN, D_MAX = 65, 70, 160
GENERIC = re.compile(r"^data cent(er|re) in ", re.I)
HAS_KIND = re.compile(r"data\b.{0,14}cent|data.{0,2}cent|datacent|rechenzentrum|centro de dato|centro dati|centre de donn|campus|veri merkezi|データセンター|数据中心|數據中心|データセンタ|дата|цод|servercent", re.I)
SHORT = {"United Kingdom": "UK", "United States": "USA", "United Arab Emirates": "UAE", "Bosnia and Herzegovina": "Bosnia"}
CITY_STATES = {"SG", "HK", "MO", "MC", "GI", "VA", "SM", "LI", "BH"}      # the nearest town may be over the border
# the same company under two spellings with equal counts: which one to show
PREFER = {"visa": "Visa", "bankofamerica": "Bank of America", "natwestgroup": "NatWest Group", "nextstream": "NextStream", "bt": "BT",
          "thales": "Thales", "telefonica": "Telefónica", "cineca": "CINECA", "groupecanal": "Groupe CANAL", "coltdatacentreservices": "Colt Data Centre Services"}
LATIN = {"中国电信": "China Telecom", "万国数据": "GDS", "電算": "Densan", "ООО «ДатаПорт»": "DataPort"}    # an address and a second name in Latin letters
# one building mapped twice in OpenStreetMap (a point inside its own outline): the point's page names the outline's as the main one
SAME = {"n8208598779": "w453391020",      # Global Switch, Singapore
        "n8208595607": "w453391021",      # China Mobile International, Singapore
        "n8208598755": "w882664449",      # 1-Net North, Singapore
        "n12536185445": "w32338593",      # TTC DC1, Prague
        "n13996258080": "w1577553229"}    # Glesys
THE = re.compile(r"^(United |Netherlands|Philippines|People's|Czech Republic|Dominican Republic|Bahamas|Maldives|Democratic|Republic|Isle|Faroe)")


def nk(s):
    """a name for comparing: case, accents, spaces and punctuation don't count, other alphabets do"""
    s = unicodedata.normalize("NFD", unicodedata.normalize("NFKC", s or "").casefold())
    return "".join(c for c in s if c.isalnum())


def merge_operators(rows):
    """one spelling per company -> {spelling shown: [every spelling in the data]}"""
    n = collections.Counter(r["operator"] for r in rows if r["operator"])
    groups = collections.defaultdict(list)
    for o in n:
        groups[nk(o) or o].append(o)
    out, to = {}, {}
    for k, v in groups.items():
        best = sorted(v, key=lambda o: (-n[o], -sum(ord(c) > 127 for c in o), o))[0]
        if len(v) > 1 and len({n[o] for o in v}) == 1 and PREFER.get(k):
            best = PREFER[k]
        out[best] = sorted(set(v) | {best})
        for o in v:
            to[o] = best
    for r in rows:
        r["operator"] = to.get(r["operator"], r["operator"])
    return out


def shown(op):
    return f"{op} ({LATIN[op]})" if op in LATIN else op


def heading(op):
    """'Equinix data centers', but not 'Aligned Data Centers data centers'"""
    return shown(op) if re.search(r"data.?cent(er|re)s?\b", op, re.I) else shown(op) + " data centers"


def the(c):
    return "the " + c if THE.match(c) else c


def join(l):
    l = list(l)
    return l[0] if len(l) == 1 else ", ".join(l[:-1]) + " and " + l[-1] if l else ""


def cut(s, n):
    if len(s) <= n:
        return s
    s = s[: n - 1].rsplit(" ", 1)[0].rstrip(" ,:;-–(")
    return s + "…"


def fill(parts, more=(), top=D_MAX):
    """whole sentences only, as many as fit"""
    out = cut(parts[0], top)
    for p in list(parts[1:]) + list(more):
        if p and len(out) + 1 + len(p) <= top:
            out += " " + p
    return out


def sqft(m2):
    v = m2 * 10.7639
    return f"{round(v, -3 if v >= 10000 else -2):,.0f} sq ft"


# ------------------------------------------------------------------ one data center
def street(s):
    a = (s.get("address") or "").strip()
    if not a:
        return ""
    a = a.split(",")[0].strip()
    return a if len(a) <= 40 and re.search(r"\d", a) else ""


def spot(r, s, cx, stname, cname):
    """(city or district, region, country) — only a town that is really here"""
    t = cx.get("town") or {}
    city = (s.get("city") or "").strip()
    a = [x.strip() for x in (s.get("address") or "").split(",")]
    if not city and r["cc"] == "US" and len(a) >= 3 and re.match(r"[A-Z]{2}\b", a[-1]) and not re.search(r"\d", a[-2]):
        city = a[-2]
    if not city and t.get("name") and t.get("km", 99) <= 4 and r["cc"] not in CITY_STATES:
        city = t["name"]
    if nk(city) == nk(cname):
        city = ""
    return city, stname or "", cname


def site_texts(rows, recs, ctx, ai, US, cn, mw):
    """{id: (title, description, opening paragraph)} for every data center"""
    base, facts = {}, {}
    for r in rows:
        s, cx = recs.get(r["id"], {}), ctx.get(r["id"], {})
        e = ai.get(s.get("ai")) if s.get("ai") else None
        cname = cn.get(r["cc"], r["cc"])
        stname = US.get(r["state"], r["state"]) if r["cc"] == "US" else r["state"]
        city, region, country = spot(r, s, cx, stname, cname)
        name, op, gen = r["name"], r["operator"] or "", bool(GENERIC.match(r["name"]))
        kind = "AI data center" if e else "data center"
        # --- title: the name, what it is, where it is
        far = region if r["cc"] == "US" else SHORT.get(country, country)
        near = city or (r["county"] if r["cc"] == "US" else region)
        where = [x for x in ([near, far] if nk(near) != nk(far) else [far]) if x]
        if gen:
            label = (op + " data center") if op else "Data center"
        else:
            label = name if HAS_KIND.search(name) else f"{name} {kind}"
            where = [x for x in where if nk(x) not in nk(name)] or where[-1:]
            where = [x for x in where if nk(x) not in nk(name)]
        head = label + ((" in " if gen else ", ") + ", ".join(where) if where else "")
        if r["cc"] == "US" and len(head) > T_MAX - len(BRAND) and r["state"]:
            head = head.replace(", " + region, ", " + r["state"])
        if not gen:
            pl = ", ".join(where)
            c = [head, f"{label}, {where[0]}" if where else label, label, f"{name}, {pl}" if pl else name, name]
            head = next((x for x in c if len(x) <= T_MAX), name)
        base[r["id"]] = head
        # --- the facts, as sentences
        place = ", ".join(dict.fromkeys(x for x in [r["county"], stname, cname] if x))
        at = "" if e else street(s)
        st = {"Under construction": " under construction", "Closed": ""}.get(r["status"], "")
        adj = {"Planned": "planned ", "Closed": "closed "}.get(r["status"], "")
        noun = f"{adj}{'AI data center campus' if e else 'data center'}{st}"
        art = "an" if noun[0].lower() == "a" else "a"
        by = "" if not op or nk(op) in nk(name) or nk(name) in nk(op) else op
        town = city or ((cx.get("town") or {}).get("name") if r["cc"] not in CITY_STATES else "")
        loc = (f"at {at}{', ' + city if city else ''}, in {place}" if at else
               f"{'in' if city else 'near'} {town}, {place}" if town and nk(town) not in nk(place) else f"in {place}")
        if gen or nk(name) == nk(op) or (op and re.search(r" data cent(er|re) in ", name, re.I)):
            first = f"{art.capitalize()} {noun} {loc}" + (f", run by {op}" if op else "") + "."
        else:
            first = f"{name}{', operated by ' + by + ',' if by else ''} is {art} {noun} {loc}."
        more = []
        if e and e.get("power_mw_planned"):
            now = e.get("power_mw") or 0
            more.append(f"Facility power: {mw(now)} today, {mw(e['power_mw_planned'])} when finished." if now and e["power_mw_planned"] > now * 1.05 else f"Facility power: {mw(e['power_mw_planned'])}{'' if now else ' planned'}.")
        if s.get("area_m2"):
            more.append(f"Mapped footprint: {sqft(s['area_m2'])}.")
        if cx.get("substation"):
            more.append(f"Nearest substation: {cx['substation']['kv']} kV, {cx['substation']['km']:.1f} km away.")
        if cx.get("plants"):
            more.append(f"{cx['plants']['count']} power plants within 50 km." if cx["plants"]["count"] != 1 else "One power plant within 50 km.")
        if cx.get("water") and "no data" not in (cx["water"].get("stress") or "no data").lower():
            more.append(f"Water stress: {cx['water']['stress'].lower()}.")
        facts[r["id"]] = (first, more, at, r)
    # --- no two titles the same: add the operator, the street, the county or the coordinates
    ids = {r["id"]: r for r in rows}
    coord = lambda r: f"{abs(r['lat']):.4f}°{'N' if r['lat'] >= 0 else 'S'} {abs(r['lon']):.4f}°{'E' if r['lon'] >= 0 else 'W'}"
    tags = [lambda r: "" if not r["operator"] or nk(r["operator"]) in nk(r["name"]) or GENERIC.match(r["name"]) else r["operator"],
            lambda r: facts[r["id"]][2], lambda r: r["county"] if nk(r["county"]) not in nk(base[r["id"]]) else "", coord]
    same, title = collections.defaultdict(list), {}
    for i, t in base.items():
        same[cut(t, T_MAX).casefold()].append(i)
    for l in same.values():
        left = list(l) if len(l) > 1 else []
        if len(l) == 1:
            title[l[0]] = base[l[0]]
        for f in tags:
            vals = collections.Counter(f(ids[i]).casefold() for i in left)
            for i in list(left):
                v = f(ids[i])
                if v and vals[v.casefold()] == 1:
                    room = T_MAX - len(v) - 3
                    if room >= 18:
                        title[i] = cut(base[i], room) + f" ({v})"; left.remove(i)
        for i in left:
            title[i] = cut(base[i], T_MAX - len(coord(ids[i])) - 3) + f" ({coord(ids[i])})"
    used = collections.Counter(t.casefold() for t in title.values())
    out, seen = {}, set()
    for i, (first, more, at, r) in facts.items():
        t = title[i]
        if used[t.casefold()] > 1:
            t = cut(base[i], T_MAX - len(i) - 3) + f" ({i})"
        t = t + BRAND if len(t) + len(BRAND) <= T_MAX else cut(t, T_MAX)
        end = ["See it on the map, with its power, water and nearby sites.", "Map, power, water and nearby sites."]
        d = fill([first] + more)
        if len(d) < D_MIN:
            d = fill([first] + more, end[:1])
        if d.casefold() in seen:
            tag = f"Location: {coord(r)}."
            d = fill([cut(first, D_MAX - len(tag) - 1), tag] + more)
        seen.add(d.casefold())
        tail = "Profile pairs mapped data center geometry with nearby high-voltage substations, power-plant capacity, regional grid carbon mix, and river-basin water stress."
        out[i] = (t, d, " ".join([first] + more + [tail]))
    return out


# ------------------------------------------------------------------ places and companies
def pick(cands):
    return next((c for c in cands if len(c) <= T_MAX), cut(cands[-1], T_MAX))


def big(rows):
    a = [r for r in rows if r["area_m2"] and not GENERIC.match(r["name"]) and len(nk(r["name"])) > 3 and nk(r["name"]) != nk(r["operator"])]
    return max(a, key=lambda r: r["area_m2"]) if a and len(rows) > 1 else None


def towns(rows, skip=""):
    n = collections.Counter(r["town"] for r in rows if r.get("town") and r["cc"] not in CITY_STATES and nk(r["town"]) != nk(skip))
    return [t for t, _ in n.most_common(3)]


def place_texts(name, rows, mw, extra=(), full=""):
    """(title, description, opening paragraph) for a country, state or county; full: the name when it needs telling apart"""
    n, t = len(rows), full or name
    s = "" if n == 1 else "s"
    title = pick([f"Data centers in {t}: {n:,} site{s}, map and operators{BRAND}", f"Data centers in {t}: map and operators{BRAND}",
                  f"Data centers in {t}: {n:,} site{s} on a map{BRAND}", f"Data centers in {t}: map{BRAND}", f"Data centers in {t}{BRAND}", f"Data centers in {t}"])
    ai = [r for r in rows if "a" in r["flags"]]
    p = sum(r["power_mw"] or 0 for r in ai)
    ops = collections.Counter(r["operator"] for r in rows if r["operator"]).most_common(3)
    a = f"{t[0].upper() + t[1:]} has {n:,} data center site{s} in our catalogue" + ((", a frontier AI campus" if n == 1 else f", including {len(ai)} frontier AI campus{'es' if len(ai) > 1 else ''}") + (f" planned to reach {mw(p)}" if p else "") if ai else "") + "."
    top = [(k, v) for k, v in ops if v > 1]
    o = (f"The operators with the most sites are {join(f'{shown(k)} ({v:,})' for k, v in top)}." if len(top) > 1 else
         f"Operators here include {join(shown(k) for k, _ in ops)}." if len(ops) > 1 else f"{shown(ops[0][0])} is the only operator named so far." if ops else "")
    b = big(rows)
    l = f"The largest mapped site is {b['name']}, at about {sqft(b['area_m2'])}." if b else ""
    w = towns(rows, name)
    w = f"Most are in or near {join(w)}." if n > 3 and len(w) > 1 else f"{'It is' if n == 1 else 'They are'} in or near {join(w)}." if w else ""
    more = [x for x in extra if x]
    d = fill([a, o] + ([w] if n < 40 else []) + more, ["See each one on a map, with its size, power and the local grid."])
    scope = "Records span colocation facilities, cloud regions, carrier hotels, enterprise halls, and AI compute clusters paired with local grid and watershed data."
    return title, d, " ".join(x for x in [a, o, l, w] + more + [scope] if x)


def company_texts(op, rows, countries, mw, extra=""):
    n, h = len(rows), heading(op)
    c = countries.most_common()
    s = "" if n == 1 else "s"
    title = pick([f"{h}: {n:,} location{s} and map{BRAND}", f"{h}: locations and map{BRAND}", f"{h}: map{BRAND}", f"{h}{BRAND}", h])
    ai = [r for r in rows if "a" in r["flags"]]
    p = sum(r["power_mw"] or 0 for r in ai)
    a = f"{shown(op)} runs {n:,} of the data center sites in our catalogue, " + (f"{'both' if n == 2 else 'all'} in {the(c[0][0])}." if len(c) == 1 else f"in {len(c)} countries, {'' if c[0][1] == c[-1][1] else 'led by '}{join(the(k) if c[0][1] == c[-1][1] else f'{the(k)} ({v:,})' for k, v in c[:3])}.")
    g = f"Its {'AI campus is' if len(ai) == 1 else 'AI campuses are'} planned to reach {mw(p)}." if p else ""
    b, w = big(rows), towns(rows)
    l = f"The largest mapped site is {b['name']}, at about {sqft(b['area_m2'])}." if b else ""
    w = f"Sites are in or near {join(w)}." if len(w) > 1 else f"They are in or near {w[0]}." if w else ""
    d = fill([a, g, w], ["See every site on a map, with its size and power."])
    scope = "Explore the interactive fleet map and directory below to inspect each facility's building footprint, AI compute capacity, nearby substations, and regional electricity grid."
    return title, d, " ".join(x for x in [a, g, l, w, extra, scope] if x)
