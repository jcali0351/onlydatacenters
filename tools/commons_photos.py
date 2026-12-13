"""Candidate photos from Wikimedia Commons for each topic, with licence and author, plus contact sheets to review by eye.

  python tools/commons_photos.py search      -> data/raw/photos/candidates.json + data/raw/photos/sheet-<topic>.jpg
  python tools/commons_photos.py build       -> data/site/photos.json from data/photo_picks.json (the chosen files)

Only free licences (CC0, public domain, CC BY, CC BY-SA) are kept. Every photo shown on the site carries its author,
licence and a link to its Commons page.
"""
import html, io, json, os, re, sys, time, urllib.parse, urllib.request

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw", "photos")
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com)"
API = "https://commons.wikimedia.org/w/api.php?"

TOPICS = {
    "server-aisle": ["data center server aisle", "server room racks datacenter", "Datacenter hall servers"],
    "hyperscale-exterior": ["Google data center exterior", "Facebook data center Prineville", "Microsoft datacenter building", "Amazon data center Virginia"],
    "loudoun": ["data center Ashburn Virginia", "data centers Loudoun County", "Data Center Alley"],
    "colocation": ["Equinix data center", "Interxion data centre", "Digital Realty data center"],
    "construction": ["data center construction site", "datacenter under construction"],
    "generators": ["data center backup generator", "diesel generator data center"],
    "ups-batteries": ["UPS battery room data center", "data center battery"],
    "racks-cables": ["server rack cabling", "network cables data center rack"],
    "supercomputer": ["supercomputer", "Frontier supercomputer", "GPU cluster data center", "NVIDIA DGX"],
    "gpu": ["NVIDIA H100", "NVIDIA A100", "NVIDIA V100 SXM", "graphics processing unit board"],
    "tpu": ["Tensor Processing Unit", "Google TPU"],
    "wafer": ["silicon wafer chips", "TSMC wafer"],
    "substation": ["electrical substation transformer", "high voltage substation"],
    "transmission": ["high voltage transmission lines towers", "power lines pylons sunset"],
    "nuclear": ["nuclear power plant cooling towers", "Three Mile Island nuclear"],
    "solar": ["solar farm aerial", "photovoltaic power station"],
    "wind": ["wind farm turbines"],
    "gas-turbine": ["gas turbine power plant", "combined cycle power plant"],
    "cooling-tower": ["cooling tower data center roof", "evaporative cooling tower"],
    "chillers": ["data center chillers roof", "rooftop chillers"],
    "liquid-cooling": ["liquid cooling server cold plate", "water cooling server"],
    "immersion": ["immersion cooling servers", "immersion cooling tank"],
    "district-heating": ["district heating data center", "district heating pipes"],
    "fiber": ["fiber optic cable", "optical fiber cables"],
    "farmland": ["data center farmland", "data center rural"],
    "kettle": ["electric kettle"],
    "datacenter-night": ["data center night"],
    "h-eniac": ["cat:ENIAC", "ENIAC"],
    "h-univac": ["UNIVAC I", "cat:UNIVAC I"],
    "h-ibm704": ["IBM 704", "IBM 7090 computer room"],
    "h-s360": ["IBM System/360", "cat:IBM System/360"],
    "h-perceptron": ["Mark I Perceptron", "perceptron Rosenblatt"],
    "h-arpanet": ["ARPANET IMP", "Interface Message Processor", "ARPANET map"],
    "h-cray": ["Cray-1", "cat:Cray-1"],
    "h-www": ["first web server CERN NeXT", "NeXTcube World Wide Web server"],
    "h-google-early": ["Google first production server", "Google corkboard server", "Google server rack 1999"],
    "h-deepblue": ["Deep Blue IBM", "Deep Blue Kasparov"],
    "h-alphago": ["AlphaGo Lee Sedol", "AlphaGo"],
    "h-serverfarm": ["server farm 2000s", "rack servers 2005", "blade servers"],
    "h-gpu-early": ["GeForce 8800", "NVIDIA Tesla GPU 2008"],
    "h-mainframe-room": ["mainframe computer room 1960s", "computer room 1970s"],
    "h-pc": ["IBM PC 5150"],
    "c-server-rooms": ["cat:Server rooms"],
    "c-google": ["cat:Google data centers"],
    "c-wikimedia": ["cat:Wikimedia servers in Amsterdam (Haarlem)"],
    "c-modular": ["cat:Modular data centers"],
    "c-sweden": ["cat:Data centers in Sweden"],
    "c-waterblocks": ["cat:Water blocks"],
    "c-datacenters": ["cat:Data centers"],
}

def get(params):
    url = API + urllib.parse.urlencode(dict(params, format="json", formatversion=2))
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            print("  retry", e)
            time.sleep(5 * (i + 1))
    return {}

def clean(s):
    s = re.sub(r"<[^>]+>", "", html.unescape(s or ""))
    return re.sub(r"\s+", " ", s).strip()

FREE = re.compile(r"^(cc0|public domain|pd|cc by(-sa)? \d|cc-by(-sa)?-\d|cc by(-sa)?$)", re.I)

def search(q, n=12):
    info = {"prop": "imageinfo", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": 1280}
    if q.startswith("cat:"):   # a curated Commons category: its files
        d = get(dict({"action": "query", "generator": "categorymembers", "gcmtitle": "Category:" + q[4:], "gcmtype": "file", "gcmlimit": 30}, **info))
    else:
        d = get(dict({"action": "query", "generator": "search", "gsrsearch": "filetype:bitmap " + q, "gsrnamespace": 6, "gsrlimit": n}, **info))
    out = []
    for p in (d.get("query", {}) or {}).get("pages", []):
        ii = (p.get("imageinfo") or [{}])[0]
        m = ii.get("extmetadata", {})
        lic = clean((m.get("LicenseShortName") or {}).get("value"))
        if not FREE.match(lic) or ii.get("mime") not in ("image/jpeg", "image/png", "image/webp") or ii.get("width", 0) < 900:
            continue
        out.append({"file": p["title"][5:], "thumb": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height"),
                    "page": ii.get("descriptionurl"), "license": lic, "license_url": (m.get("LicenseUrl") or {}).get("value", ""),
                    "author": clean((m.get("Artist") or {}).get("value"))[:120], "desc": clean((m.get("ImageDescription") or {}).get("value"))[:240],
                    "query": q})
    return out

def sheet(topic, cands):
    tiles = []
    for i, c in enumerate(cands):
        try:
            u = c["thumb"].replace("/1280px-", "/330px-")
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=60) as r:
                im = Image.open(io.BytesIO(r.read())).convert("RGB")
            im.thumbnail((300, 200))
            t = Image.new("RGB", (300, 222), "white"); t.paste(im, ((300 - im.width) // 2, 0))
            ImageDraw.Draw(t).text((4, 204), f"{i}: {c['file'][:44]}", fill="black")
            tiles.append(t)
            time.sleep(0.2)
        except Exception as e:
            print("  thumb failed", c["file"], e)
            tiles.append(Image.new("RGB", (300, 222), "#ddd"))
    cols = 5
    rows = (len(tiles) + cols - 1) // cols
    s = Image.new("RGB", (cols * 300, max(1, rows) * 222), "white")
    for i, t in enumerate(tiles):
        s.paste(t, ((i % cols) * 300, (i // cols) * 222))
    s.save(os.path.join(RAW, f"sheet-{topic}.jpg"), quality=80)

def main_search(only=None):
    os.makedirs(RAW, exist_ok=True)
    path = os.path.join(RAW, "candidates.json")
    allc = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
    for topic, qs in TOPICS.items():
        if only and topic not in only:
            continue
        seen, cands = set(), []
        for q in qs:
            for c in search(q):
                if c["file"] not in seen:
                    seen.add(c["file"]); cands.append(c)
            time.sleep(0.5)
        cands = cands[:25]
        allc[topic] = cands
        sheet(topic, cands)
        print(topic, len(cands))
        json.dump(allc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=0)

def main_build():
    picks = json.load(open(os.path.join(ROOT, "data", "photo_picks.json"), encoding="utf-8"))
    cands = json.load(open(os.path.join(RAW, "candidates.json"), encoding="utf-8"))
    byfile = {c["file"]: c for v in cands.values() for c in v}
    photos = {}
    for key, p in picks["photos"].items():
        c = byfile.get(p["file"])
        if not c:
            print("not in candidates:", p["file"]); continue
        photos[key] = {"src": c["thumb"], "w": c["w"], "h": c["h"], "page": c["page"], "license": c["license"], "license_url": c["license_url"],
                       "author": c["author"], "alt": p["alt"], "caption": p.get("caption", "")}
    out = {"photos": photos, "pages": picks["pages"], "records": picks.get("records", {})}
    json.dump(out, open(os.path.join(ROOT, "data", "site", "photos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(photos), "photos for", len(picks["pages"]), "pages")

if __name__ == "__main__":
    if sys.argv[1:2] == ["build"]:
        main_build()
    else:
        main_search(set(sys.argv[2:]) or None)
