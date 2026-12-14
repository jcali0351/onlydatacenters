"""Small logos (website icons) for the organisations named in the site's lists: AI developers, chip makers, compute owners,
data center companies and operators.

Names -> domains come from data/logo_domains.json (hand-checked), plus operators whose catalogued sites list a website that
clearly matches their name. Each domain's icon is fetched once at build time through Google's favicon service (64 px), kept
in data/logos/<domain>.png and served from GitHub, so visitors' browsers never contact a third party. Domains without an
icon of their own (Google answers with a generic globe) or with one smaller than 32 px are left out, as are any listed in
data/logo_skip.json after checking the contact sheet by eye. Writes data/logos/index.json: {name: file}, organisations and every AI campus (by the company its name starts with,
else its owner, else its main user).
Run: python tools/logos.py [--sheet OUT.png]
"""
import collections, concurrent.futures as cf, glob, hashlib, io, json, os, re, sys, time, urllib.request
from urllib.parse import urlparse
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "logos")
SITE = os.path.join(ROOT, "data", "site")
S2 = "https://www.google.com/s2/favicons?domain={}&sz=64"
UA = "OnlyDataCentersBuilder/1.0 (https://onlydatacenters.tenshisystems.com)"

def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())

def operator_domains():
    """Operators with 2+ sites whose catalogued websites agree on a domain that contains part of their name."""
    pts = json.load(open(os.path.join(SITE, "points.json"), encoding="utf-8"))
    c = {k: i for i, k in enumerate(pts["cols"])}
    op = {r[c["id"]]: r[c["operator"]] for r in pts["rows"] if r[c["operator"]]}
    n = collections.Counter(op.values())
    dom = collections.defaultdict(collections.Counter)
    for f in glob.glob(os.path.join(SITE, "sites", "*.json")):
        for s in json.load(open(f, encoding="utf-8")):
            w, o = s.get("website"), op.get(s["id"])
            if w and o and n[o] >= 2:
                h = (urlparse(w if "//" in w else "http://" + w).hostname or "").lower()
                h = re.sub(r"^(www\d?|local|us|uk|en)\.", "", h)
                if h: dom[o][h] += 1
    out = {}
    for o, cnt in dom.items():
        d, k = cnt.most_common(1)[0]
        label = norm(d.split(".")[0])
        words = [norm(w) for w in re.split(r"[\s\-_/]+", o) if len(norm(w)) >= 3]
        if len(label) >= 3 and any(w in label or label in w for w in words + [norm(o)]):
            out[o] = d
    return out

def fetch(domain):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(S2.format(domain), headers={"User-Agent": UA}), timeout=30) as r:
                return r.read()
        except Exception:
            time.sleep(2 * (i + 1))
    return None

def main():
    table = {k: v for k, v in json.load(open(os.path.join(ROOT, "data", "logo_domains.json"), encoding="utf-8")).items() if not k.startswith("_")}
    names = dict(operator_domains())
    names.update(table)                                   # hand-checked wins
    skip = set(json.load(open(os.path.join(ROOT, "data", "logo_skip.json"), encoding="utf-8"))) if os.path.exists(os.path.join(ROOT, "data", "logo_skip.json")) else set()
    os.makedirs(OUT, exist_ok=True)
    globe = hashlib.md5(fetch("no-such-domain-onlydatacenters.invalid") or b"").hexdigest()
    domains = sorted({d for d in names.values() if d not in skip})
    good = {}
    with cf.ThreadPoolExecutor(6) as ex:
        for d, raw in zip(domains, ex.map(fetch, domains)):
            if not raw or hashlib.md5(raw).hexdigest() == globe: continue
            try:
                im = Image.open(io.BytesIO(raw)).convert("RGBA")
            except Exception:
                continue
            if im.width < 32: continue
            im = im.resize((64, 64), Image.LANCZOS) if im.width != 64 else im
            f = re.sub(r"[^a-z0-9.-]", "_", d) + ".png"
            im.save(os.path.join(OUT, f), optimize=True)
            good[d] = f
    for f in os.listdir(OUT):                             # icons no name uses any more
        if f.endswith(".png") and f not in good.values(): os.remove(os.path.join(OUT, f))
    idx = {n: good[d] for n, d in sorted(names.items()) if d in good}
    # every AI campus by its own name: the company its name starts with ("OpenAI Stargate Abilene"), else its owner
    # (Colossus 2 -> xAI), else its main user; lists of campuses then get logos by exact name, never by guessing
    low = {k.lower(): v for k, v in idx.items()}
    for e in json.load(open(os.path.join(SITE, "ai.json"), encoding="utf-8")):
        n = e["name"].lower()
        pre = next((low[k] for k in sorted(low, key=len, reverse=True) if n.startswith(k + " ") or n.startswith(k + "-")), None)
        own = next((idx[o["name"]] for o in e["owner"] if o["name"] in idx), None)
        use = next((idx[u["name"]] for u in e["users"] if u["name"] in idx), None)
        f = pre or own or use
        if f and e["name"] not in idx: idx[e["name"]] = f
    json.dump(idx, open(os.path.join(OUT, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(names), "names,", len(domains), "domains,", len(good), "icons,", len(idx), "names with a logo")
    if "--sheet" in sys.argv:
        fs = sorted(good.items())
        cols = 10; W = 150
        sheet = Image.new("RGB", (cols * W, ((len(fs) + cols - 1) // cols) * 64), "white"); dr = ImageDraw.Draw(sheet)
        for i, (d, f) in enumerate(fs):
            x, y = (i % cols) * W, (i // cols) * 64
            im = Image.open(os.path.join(OUT, f)).resize((36, 36))
            sheet.paste(im, (x + 4, y + 4), im); dr.text((x + 4, y + 44), d[:24], fill="black")
        sheet.save(sys.argv[sys.argv.index("--sheet") + 1])

if __name__ == "__main__":
    main()
