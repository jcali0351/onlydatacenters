"""Make a packaged site ready for search engines, then check every page. Runs before the look is applied (publish-odcmatrix.sh).

  python -I tools/seo_finish.py site-814.zip ready.zip      finish it
  python -I tools/seo_finish.py --check final.zip           check it; exits 1 and names the pages if anything is wrong

The empty templates (site.html, place.html) stay out of search: each data center and place has a page of its own.
Sitemaps list exactly the pages that may be indexed and name themselves as the main address, with the day they changed.
"""
import collections, datetime, html, json, re, sys, zipfile
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as XML
from pathlib import Path

BASE = "https://odcmatrix.com/"
EMPTY = {"site.html", "place.html"}
GROUPS = [("sitemap-sites.xml", lambda n: n.startswith("data-center-")), ("sitemap-places.xml", lambda n: n.startswith("data-centers-in-")),
          ("sitemap-companies.xml", lambda n: n == "companies.html" or (n.endswith("-data-centers.html") and n != "learn-data-centers.html")),
          ("sitemap-pages.xml", lambda n: True)]
attr = lambda t, k: html.unescape((re.search(r"\b" + k + r'\s*=\s*"([^"]*)"', t) or ["", ""])[1])
url = lambda n: BASE + ("" if n == "index.html" else n)


def read(t):
    h = t[: t.find("</head>")]
    m = collections.defaultdict(list)
    for x in re.findall(r"<meta\b[^>]*>", h):
        m[attr(x, "name") or attr(x, "property")].append(attr(x, "content"))
    return {"title": [html.unescape(x) for x in re.findall(r"<title>([\s\S]*?)</title>", h)], "meta": m,
            "main": [attr(x, "href") for x in re.findall(r"<link\b[^>]*>", h) if attr(x, "rel") == "canonical"],
            "ld": re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', t),
            "h1": len(re.findall(r"<h1\b", t)), "open": "noindex" not in " ".join(m["robots"])}


def datasets(z):
    kinds = {".csv": "text/csv", ".geojson": "application/geo+json", ".json": "application/json", ".zip": "application/zip"}
    files = [n for n in z.namelist() if n.startswith("downloads/") and Path(n).suffix in kinds]
    if not files:
        return ""
    d = {"@context": "https://schema.org", "@type": "Dataset", "name": "ODC Matrix data center catalogue", "url": BASE + "data.html",
         "description": "Data center sites worldwide with name, operator, location, size and status, plus the largest AI campuses with their power, chips and cost. Built from OpenStreetMap and Epoch AI.",
         "license": "https://opendatacommons.org/licenses/odbl/1-0/", "isAccessibleForFree": True, "creator": {"@type": "Organization", "name": "ODC Matrix", "url": BASE},
         "distribution": [{"@type": "DataDownload", "encodingFormat": kinds[Path(n).suffix], "contentUrl": BASE + n} for n in sorted(files)]}
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + "</script>\n"


def scopes(t):
    """Says which way each table heading reads, for screen readers (the CMS removes the attribute)."""
    for part, way in (("thead", "col"), ("tbody", "row")):
        t = re.sub(rf"<{part}>.*?</{part}>", lambda m: re.sub(r"<th(?=[\s>])(?![^>]*scope=)", f'<th scope="{way}"', m[0]), t, flags=re.S)
    return t


def finish(src, out):
    today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    with zipfile.ZipFile(src) as z, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as o:
        pages = json.loads(z.read("dc/pages.json"))
        old = dict(re.findall(r"<url><loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", z.read("sitemap.xml").decode()))
        clean = {}
        for cc, f in pages["country"].items(): clean[(cc, "", "")] = f
        for st, f in pages["state"].items(): clean[("US", st, "")] = f
        for k, f in pages["county"].items(): clean[("US", *k.split("|", 1))] = f
        maps = collections.defaultdict(list)

        def direct(m):          # place.html?cc=US&st=VA&county=Loudoun%20County -> that county's own page
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(html.unescape(m[1])).items()}
            f = clean.get((q.get("cc", ""), q.get("st", ""), q.get("county", "")))
            return f'href="{f}"' if f in names else m[0]
        names = set(z.namelist())
        for n in z.namelist():
            if n.endswith("/") or n == "robots.txt" or re.fullmatch(r"sitemap[\w-]*\.(xml|txt)", n):
                continue
            data = z.read(n)
            if n.endswith(".html") and not n.startswith("embed/"):
                t = data.decode()
                i = t.find("</head>")
                add = ""
                if n in EMPTY:
                    add = '<meta name="robots" content="noindex,follow">\n'
                elif 'name="robots"' not in t[:i]:
                    add = '<meta name="robots" content="index,follow,max-image-preview:large">\n'
                if n == "data.html":
                    add += datasets(z)
                t = t[:i] + add + t[i:]
                t = re.sub(r'href="place\.html\?([^"#]+)"', direct, t).replace(BASE + 'index.html"', BASE + '"')
                t = scopes(t)
                p = read(t)
                if p["open"] and p["main"] == [url(n)]:
                    day = (p["meta"]["og:updated_time"] or [old.get(url(n), today)])[0]
                    maps[next(g for g, f in GROUPS if f(n))].append((url(n), min(day, today)))
                data = t.encode()
            o.writestr(n, data)
        head = '<?xml version="1.0" encoding="UTF-8"?>\n'
        ns = ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        for g, l in maps.items():
            o.writestr(g, head + "<urlset" + ns + "".join(f"<url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in sorted(l)) + "</urlset>\n")
        index = head + "<sitemapindex" + ns + "".join(f"<sitemap><loc>{BASE}{g}</loc><lastmod>{max(d for _, d in maps[g])}</lastmod></sitemap>\n" for g, _ in reversed(GROUPS) if maps[g]) + "</sitemapindex>\n"
        o.writestr("sitemap-index.xml", index)
        o.writestr("sitemap.xml", index)        # the address search engines already know
        o.writestr("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap-index.xml\n")
    print("finished", {g: len(l) for g, l in maps.items()})


def check(path):
    bad, T, D = collections.defaultdict(list), collections.defaultdict(list), collections.defaultdict(list)
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        listed = [u for g, _ in GROUPS for u in re.findall(r"<loc>([^<]+)</loc>", z.read(g).decode())]
        if len(listed) != len(set(listed)): bad["listed twice in the sitemaps"].append(path)
        if "static/js/odc-busbar.js" in names:
            sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "intelligence"))
            from conduit import ENGINE
            engine_map = "sitemap-intelligence.xml"
            for index in ("sitemap.xml", "sitemap-index.xml"):
                if BASE+engine_map not in [node.text for node in XML.fromstring(z.read(index)).iterfind(".//{*}loc")]:
                    bad["missing intelligence index"].append(index)
            urls = [node.text for node in XML.fromstring(z.read(engine_map)).iterfind(".//{*}loc")]
            if sorted(urls) != sorted(BASE.rstrip("/") + p for p in ENGINE):
                bad["intelligence sitemap mismatch"].append(engine_map)
        want, links = set(), set()
        for n in sorted(names):
            if not n.endswith(".html") or n.startswith("embed/"):
                continue
            t = z.read(n).decode(); p = read(t); m = p["meta"]
            # Use the document URL and its base element, as the browser does for /jobs/.
            base = urljoin(BASE, n)
            root = re.search(r'<base\b[^>]*href="([^"]+)"', t, re.I)
            if root:
                base = urljoin(base, root[1])
            for href in re.findall(r'<a\b[^>]*\bhref="([^"]+)"', t):
                target = urlsplit(urljoin(base, html.unescape(href)))
                if target.netloc == urlsplit(BASE).netloc and target.path.endswith((".html", "/")):
                    links.add(target.path.lstrip("/") + ("index.html" if target.path.endswith("/") else ""))
            if re.search(r'href="[^"]*(site|place)\.html\?', t): bad["links to a template address"].append(n)
            if "onlydatacenters.tenshisystems" in t: bad["names the old address"].append(n)
            if not p["open"]:
                continue
            one = lambda k, l: None if len(l) == 1 and l[0].strip() else bad[k].append(n)
            one("title", p["title"]); one("description", m["description"]); one("main address", p["main"])
            for k in ("og:title", "og:description", "og:image", "og:url", "twitter:card"): one(k, m[k])
            t0, d0, c0 = (p["title"] or [""])[0], (m["description"] or [""])[0], (p["main"] or [""])[0]
            T[t0.casefold()].append(n); D[d0.casefold()].append(n)
            if not 15 <= len(t0) <= 65: bad["title length"].append(n)
            if not 70 <= len(d0) <= 160: bad["description length"].append(n)
            f = c0.replace(BASE, "", 1) + ("index.html" if c0.endswith("/") else "")
            if not c0.startswith(BASE) or f not in names: bad["main address leads nowhere"].append(n)
            elif f != n:
                q = read(z.read(f).decode())
                if q["main"] != [c0]: bad["main address points on again"].append(n)
            else: want.add(c0)
            if p["h1"] != 1: bad["needs one h1"].append(n)
            img = (m["og:image"] or [""])[0]
            if img.startswith(BASE) and img[len(BASE):].split("?")[0] not in names: bad["share picture missing"].append(n)
            for s in p["ld"]:
                try: json.loads(s)
                except ValueError: bad["structured data"].append(n)
            if not p["ld"]: bad["structured data"].append(n)
        for k, G in (("same title", T), ("same description", D)):
            for l in G.values():
                if len(l) > 1: bad[k] += l
        if set(listed) != want: bad["sitemaps and pages differ"] += sorted(set(listed) ^ want)
        for f in sorted(links - names): bad["link leads nowhere"].append(f)
        for u in want:
            f = u.replace(BASE, "", 1) + ("index.html" if u.endswith("/") else "")
            if f and f not in links: bad["no page links to it"].append(f)
    for k, l in bad.items():
        print(f"  {k}: {len(l)}, e.g. {', '.join(l[:4])}")
    print(("STOP: " if bad else "OK: ") + f"{len(want):,} pages to index, each with its own title, description and main address")
    return 1 if bad else 0


if __name__ == "__main__":
    if sys.argv[1] == "--check":
        sys.exit(check(sys.argv[2]))
    finish(sys.argv[1], sys.argv[2])
