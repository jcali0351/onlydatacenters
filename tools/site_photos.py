"""Photos of the data centers themselves, from Wikimedia Commons -> data/site/site_photos.json (+ review sheets)

For every site with an exact location, Commons is asked for photos taken within a few hundred metres (geosearch on the
files' own coordinates). A photo is kept only when its title, description or categories say what it shows: a data center
(in any of a dozen languages), the operator, or the site's own name. Maps, logos, plans and diagrams are dropped, and only
free licences (CC0, public domain, CC BY, CC BY-SA) are kept, with their author and licence. Sites with a Wikidata item
also get that item's main image (P18). Nothing is a stand-in: a site with no real photo gets none.

  python tools/site_photos.py            search every site -> data/site/site_photos.json, review/photos-*.jpg
  python tools/site_photos.py --limit 50 a quick trial

data/photo_block.json lists Commons files (or site ids) to leave out after review: {"files": [...], "sites": [...]}.
Run by .github/workflows/site-photos.yml, since Commons is reached from GitHub's runners.
"""
import html, io, json, math, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "data", "site")
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com; photos of data centers)"
API = "https://commons.wikimedia.org/w/api.php?"
FREE = re.compile(r"^(cc0|public domain|pd|pdm|cc by(-sa)? \d|cc-by(-sa)?-\d|cc by(-sa)?$)", re.I)
DC = re.compile(r"data ?cent(er|re)s?|datacent(er|re|rum|ret)|rechenzentrum|centre de donn|centro de (datos|dados|procesamiento)|centro dati|datasenter|datakeskus|"
                r"centrum danych|datov[ée] centrum|serverpark|server farm|server room|serverraum|colocation|hyperscale|supercomput|computing cent|rechencent|computer cent|"
                r"データセンター|数据中心|데이터 ?센터|центр обработки данных|дата-центр", re.I)
BAD = re.compile(r"\b(map|logo|plan|diagram|chart|graph|screenshot|flag|coat of arms|signature|svg|seal|poster|portrait|selfie|interior of a car)\b", re.I)
OPS = {"google": ["google", "alphabet"], "microsoft": ["microsoft", "azure"], "amazon": ["amazon", "aws "], "meta": ["meta platforms", "facebook"],
       "apple": ["apple"], "equinix": ["equinix"], "digital realty": ["digital realty", "interxion"], "qts": ["qts "], "oracle": ["oracle"], "ibm": ["ibm "],
       "coreweave": ["coreweave"], "switch": ["switch "], "cyrusone": ["cyrusone"], "vantage": ["vantage data"], "stack": ["stack infrastructure"],
       "ntt": ["ntt "], "telstra": ["telstra"], "ovh": ["ovh"], "hetzner": ["hetzner"], "iron mountain": ["iron mountain"], "aligned": ["aligned data"]}
GENERIC = set("data center centre centers centres datacenter campus building park the and of de la le du der die das site phase dc data inc llc ltd gmbh ag sa company "
              "corporation corp group cloud services service technologies technology systems north south east west new".split())


def get(params):
    url = API + urllib.parse.urlencode(dict(params, format="json", formatversion=2, maxlag=5))
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                j = json.load(r)
            if (j.get("error") or {}).get("code") == "maxlag":
                time.sleep(5 * (i + 1)); continue
            return j
        except Exception as e:
            time.sleep(3 * (i + 1))
    return {}


def clean(s):
    s = re.sub(r"<[^>]+>", " ", html.unescape(s or ""))
    return re.sub(r"\s+", " ", s).strip()


def words(s):
    return {w for w in re.findall(r"[a-z0-9]{4,}", (s or "").lower()) if w not in GENERIC}


def radius(s):
    a = s.get("area_m2") or 0
    return int(min(1000, max(300, math.sqrt(a) * 1.6 if a else 300)))


def candidates(s):
    info = {"prop": "imageinfo|categories|coordinates", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": 1280, "cllimit": 30, "clshow": "!hidden"}
    d = get(dict({"action": "query", "generator": "geosearch", "ggscoord": "%f|%f" % (s["lat"], s["lon"]), "ggsradius": radius(s),
                  "ggsnamespace": 6, "ggslimit": 40}, **info))
    return (d.get("query") or {}).get("pages") or []


def wikidata_image(q):
    try:
        with urllib.request.urlopen(urllib.request.Request("https://www.wikidata.org/wiki/Special:EntityData/%s.json" % q, headers={"User-Agent": UA}), timeout=60) as r:
            e = json.load(r)["entities"][q]
        c = e.get("claims", {}).get("P18") or []
        return c[0]["mainsnak"]["datavalue"]["value"] if c else None
    except Exception:
        return None


def file_info(title):
    d = get({"action": "query", "titles": "File:" + title, "prop": "imageinfo|categories", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": 1280, "cllimit": 30, "clshow": "!hidden"})
    return ((d.get("query") or {}).get("pages") or [None])[0]


def judge(p, s, block, via=""):
    ii = (p.get("imageinfo") or [{}])[0]
    m = ii.get("extmetadata", {})
    lic = clean((m.get("LicenseShortName") or {}).get("value"))
    title = p.get("title", "")[5:]
    if not title or title in block or not FREE.match(lic) or ii.get("mime") not in ("image/jpeg", "image/png", "image/webp"):
        return None
    if ii.get("width", 0) < 800 or ii.get("height", 0) < 450:
        return None
    desc = clean((m.get("ImageDescription") or {}).get("value"))[:400]
    cats = " ".join(c.get("title", "")[9:] for c in p.get("categories") or [])
    text = title + " " + desc + " " + cats
    if BAD.search(title):
        return None
    op = (s.get("operator") or "").lower()
    low = text.lower()
    # a photo that names another big operator is of their building, not this one
    others = [k for k, alias in OPS.items() if any(a in low for a in alias) and not any(a in op for a in alias + [k])]
    why = ""
    if via == "wikidata":
        why = "Wikidata image of this site"
    elif others:
        return None
    elif DC.search(text):
        # said to be a data center: best when it also names this operator or this site
        nw = words(s.get("name") or s.get("title"))
        why = "names the operator" if op and len(op) >= 3 and op in low else "names the site" if (nw and len(nw & words(text)) >= 1 and s.get("named")) else "described as a data center"
    if not why:
        return None
    co = (p.get("coordinates") or [{}])[0]
    return {"file": title, "src": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height"), "page": ii.get("descriptionurl"),
            "license": lic, "license_url": (m.get("LicenseUrl") or {}).get("value", ""), "author": clean((m.get("Artist") or {}).get("value"))[:120],
            "desc": desc[:240], "date": clean((m.get("DateTimeOriginal") or {}).get("value"))[:20], "why": why,
            "ll": (co.get("lat"), co.get("lon")) if co.get("lat") is not None else None}


def caption(c, s):
    base = re.sub(r"\.(jpe?g|png|webp)$", "", c["file"], flags=re.I).replace("_", " ")
    base = re.sub(r"\s*\((\d+|cropped)\)$", "", base).strip()
    d = c["desc"]
    text = d if 12 <= len(d) <= 160 and not re.search(r"https?://|\{\{", d) else base
    return text[:160]


def main():
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    blk = {}
    bp = os.path.join(ROOT, "data", "photo_block.json")
    if os.path.exists(bp):
        blk = json.load(open(bp, encoding="utf-8"))
    block, bsites = set(blk.get("files", [])), set(blk.get("sites", []))
    sites = []
    for f in sorted(os.listdir(os.path.join(SITE, "sites"))):
        sites += [s for s in json.load(open(os.path.join(SITE, "sites", f), encoding="utf-8")) if not s.get("approx") and s["id"] not in bsites]
    pts = json.load(open(os.path.join(SITE, "points.json"), encoding="utf-8"))
    named = {r[0] for r in pts["rows"] if "n" in r[pts["cols"].index("flags")]}
    for s in sites:
        s["named"] = s["id"] in named
    sites.sort(key=lambda s: (-(s.get("power_mw_planned") or 0), -(s.get("area_m2") or 0)))
    if limit:
        sites = sites[:limit]

    def one(s):
        found, seen = [], set()
        if s.get("wikidata"):
            t = wikidata_image(s["wikidata"])
            if t:
                p = file_info(t)
                c = p and judge(p, s, block, "wikidata")
                if c:
                    found.append(c); seen.add(c["file"])
        for p in candidates(s):
            c = judge(p, s, block)
            if c and c["file"] not in seen:
                found.append(c); seen.add(c["file"])
        order = {"Wikidata image of this site": 0, "names the site": 1, "described as a data center": 2, "names the operator": 3}
        found.sort(key=lambda c: (order[c["why"]], -(c["w"] or 0)))
        time.sleep(0.15)
        return s, found[:6]

    photos, records, n = {}, {}, 0
    results = []
    with ThreadPoolExecutor(max_workers=4) as ex:
        for s, found in ex.map(one, sites):
            n += 1
            if n % 200 == 0:
                print(n, "sites searched", flush=True)
            if found:
                results.append((s, found))
    def km(a, b):
        return math.hypot((a[0] - b[0]) * 111.0, (a[1] - b[1]) * 111.0 * math.cos(math.radians(a[0])))
    best = {}
    for s, found in results:
        for c in found:
            d = 0 if c["why"] == "Wikidata image of this site" else km((s["lat"], s["lon"]), c["ll"] or (s["lat"], s["lon"]))
            rank = (0 if c["why"] in ("Wikidata image of this site", "names the operator", "names the site") else 1, d)
            if c["file"] not in best or rank < best[c["file"]][0]:
                best[c["file"]] = (rank, s["id"])
    for s, found in results:
        found = [c for c in found if best[c["file"]][1] == s["id"]][:3]
        if not found:
            continue
        if True:
            keys = []
            for c in found:
                k = "c-" + re.sub(r"[^a-z0-9]+", "-", c["file"].lower())[:80].strip("-")
                photos[k] = {"src": c["src"], "w": c["w"], "h": c["h"], "page": c["page"], "license": c["license"], "license_url": c["license_url"],
                             "author": c["author"] or "unknown", "alt": caption(c, s), "caption": caption(c, s), "why": c["why"], "date": c["date"]}
                keys.append(k)
            records[s["id"]] = keys
            if s.get("ai"):
                records[s["ai"]] = keys
    out = {"photos": photos, "records": records, "sites_searched": n, "built": time.strftime("%Y-%m-%d")}
    json.dump(out, open(os.path.join(SITE, "site_photos.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(n, "sites searched;", len(set(map(tuple, records.values()))), "with photos;", len(photos), "photos")
    sheets(out, sites)


def sheets(out, sites):
    """Contact sheets for review by eye: each tile is a photo with its site's name."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("no Pillow: no review sheets"); return
    os.makedirs(os.path.join(ROOT, "review"), exist_ok=True)
    byid = {s["id"]: s for s in sites}
    tiles = [(byid[sid]["title"], k) for sid, ks in out["records"].items() if sid in byid for k in ks]
    W, H, cols = 300, 220, 6
    per = cols * 8
    for pg in range(0, len(tiles), per):
        chunk = tiles[pg:pg + per]
        sheet = Image.new("RGB", (W * cols, (H + 30) * math.ceil(len(chunk) / cols)), "white")
        dr = ImageDraw.Draw(sheet)
        for i, (name, k) in enumerate(chunk):
            x, y = (i % cols) * W, (i // cols) * (H + 30)
            try:
                url = out["photos"][k]["src"].replace("/1280px-", "/330px-")
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                    im = Image.open(io.BytesIO(r.read())).convert("RGB")
                im.thumbnail((W - 6, H - 6)); sheet.paste(im, (x + 3, y + 3))
            except Exception:
                dr.rectangle([x + 3, y + 3, x + W - 3, y + H - 3], outline="red")
            dr.text((x + 4, y + H + 2), ("%d %s" % (pg + i, name))[:46], fill="black")
            dr.text((x + 4, y + H + 15), k[2:48], fill="gray")
        sheet.save(os.path.join(ROOT, "review", "photos-%02d.jpg" % (pg // per)), quality=70)
        time.sleep(1)
    print("review sheets:", math.ceil(len(tiles) / per))


if __name__ == "__main__":
    main()
