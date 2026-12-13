"""Satellite time-lapses of the AI campuses: one clear Sentinel-2 picture per year (2017-2023), then one per half year,
cut from the Copernicus Sentinel-2 L2A archive on Microsoft's Planetary Computer (no key needed).

For each campus in data/site/ai.json with a real address (approximate ones are skipped), and each period, it searches the
scenes over the campus, checks the scene classification layer (SCL) over the campus itself, prefers growing-season days and keeps the
first scene with under 1% cloud, cloud shadow, snow or missing data there (else the cleanest under 4%: older scenes call some
bright roofs cloud) that is not mostly white, and saves a crop of its true-colour image (about 4.4 x 3.2 km, 10 m pixels,
brightened as far as each frame allows without washing bright ground out) as data/sat/<slug>/<date>.jpg. data/sat/index.json lists the frames.
Reruns only fill periods still missing, and the current half year is refreshed to its newest clear scene, so the monthly
GitHub job (.github/workflows/satellite.yml) adds new frames as they come. The site reads the pictures from GitHub.

Contains modified Copernicus Sentinel data, processed by ESA.
Run: python tools/satellite.py [slug ...]
"""
import concurrent.futures as cf, datetime, io, json, math, os, sys, time, urllib.parse, urllib.request
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "sat")
STAC = "https://planetarycomputer.microsoft.com/api/stac/v1/search"
DATA = "https://planetarycomputer.microsoft.com/api/data/v1/item/crop/"
HALF_W, HALF_H = 2.2, 1.6          # km either side of the campus
BAD = {0, 1, 3, 8, 9, 10, 11}      # no data, saturated, cloud shadow, cloud (medium, high), cirrus, snow
TODAY = datetime.date.today()

def periods():
    out = [(f"{y}", f"{y}-01-01", f"{y}-12-31") for y in range(2017, 2024)]
    for y in range(2024, TODAY.year + 1):
        for h, (a, b) in enumerate((("01-01", "06-30"), ("07-01", "12-31"))):
            if f"{y}-{a}" <= TODAY.isoformat():
                out.append((f"{y}-H{h + 1}", f"{y}-{a}", f"{y}-{b}"))
    return out

def get(url, body=None, tries=5):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                         headers={"Content-Type": "application/json", "User-Agent": "onlydatacenters-satellite/1.0"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except Exception as e:
            if i == tries - 1: raise
            time.sleep(4 * (i + 1))

def bbox(lat, lon):
    dy, dx = HALF_H / 111.0, HALF_W / (111.0 * math.cos(math.radians(lat)))
    return [round(lon - dx, 5), round(lat - dy, 5), round(lon + dx, 5), round(lat + dy, 5)]

def crop(item, bb, assets, fmt, extra=""):
    return get(DATA + ",".join(map(str, bb)) + "." + fmt + "?collection=sentinel-2-l2a&item=" + urllib.parse.quote(item) + "&assets=" + assets + extra)

def clear(item, bb):
    a = np.load(io.BytesIO(crop(item, bb, "SCL", "npy", "&max_size=128")))
    scl, mask = a[0], a[-1]
    bad = np.isin(scl, list(BAD)) | (mask == 0)
    return float(bad.mean())

def season(date, lat):
    """0 for growing-season days (April to October in the north, October to April in the south), else 1, so frames
    compare without the ground flipping between green and brown."""
    m = int(date[5:7])
    grow = 4 <= m <= 10 if lat >= 0 else (m >= 10 or m <= 4)
    return 0 if grow else 1

def frame(slug, lat, lon, key, a, b, newest, skip=()):
    bb = bbox(lat, lon)
    body = {"collections": ["sentinel-2-l2a"], "intersects": {"type": "Point", "coordinates": [lon, lat]}, "datetime": f"{a}/{b}",
            "query": {"eo:cloud_cover": {"lt": 40}}, "limit": 20,
            "sortby": [{"field": "datetime", "direction": "desc"}] if newest else [{"field": "eo:cloud_cover", "direction": "asc"}]}
    feats = [f for f in json.loads(get(STAC, body)).get("features", []) if f["id"] not in skip]
    # in-season first (stable sort: then the clearest, or for the current half year the newest)
    feats.sort(key=lambda f: season(f["properties"]["datetime"], lat))
    good, fair = [], []
    for f in feats[:10]:
        bad = clear(f["id"], bb)     # older scenes call some bright roofs cloud, so a few percent is allowed
        if bad < 0.01: good.append(f)
        elif bad < 0.04: fair.append((bad, f))
        if len(good) >= 2: break
    fair.sort(key=lambda x: x[0])
    for f in good + [f for _, f in fair]:
        png = crop(f["id"], bb, "visual", "png", "&asset_bidx=visual%7C1%2C2%2C3&nodata=0&max_size=520")
        im = Image.open(io.BytesIO(png)).convert("RGB")
        v = np.asarray(im).astype(np.float32) / 255.0
        if (v.min(axis=2) > 0.85).mean() > 0.2: continue      # mostly white: snow or haze the classification missed
        v = np.power(v, 0.82)
        v = np.clip(v * min(1.12, 0.97 / max(float(np.percentile(v, 99.5)), 1e-3)), 0, 1)   # lift, but never wash bright ground out
        date = f["properties"]["datetime"][:10]
        name = f"{date}.jpg"
        os.makedirs(os.path.join(OUT, slug), exist_ok=True)
        Image.fromarray((v * 255).astype(np.uint8)).save(os.path.join(OUT, slug, name), quality=82, optimize=True, progressive=True)
        return {"period": key, "date": date, "file": f"{slug}/{name}", "scene": f["id"], "w": im.width, "h": im.height}
    return None

def looks(f):
    """Brightness, contrast and blueness of a saved frame."""
    v = np.asarray(Image.open(os.path.join(OUT, f["file"])).convert("RGB").resize((110, 80), Image.BILINEAR)).astype(np.float32) / 255
    g = v.mean(axis=2)
    return float(g.mean()), float(g.std()), float(v[..., 2].mean() - (v[..., 0].mean() + v[..., 1].mean()) / 2)

def outliers(frames):
    """Frames much darker, flatter (haze) or bluer (snow under a low sun) than the campus's own typical frame."""
    if len(frames) < 4: return []
    L = [looks(f) for f in frames]
    mb, ms = float(np.median([x[0] for x in L])), float(np.median([x[1] for x in L]))
    return [f for f, (b, sd, blue) in zip(frames, L) if b < 0.6 * mb or sd < 0.62 * ms or blue > 0.045]

def roofs(f):
    """Share of the picture that looks like big flat roofs: bright and nearly grey (fields, desert and water are coloured)."""
    v = np.asarray(Image.open(os.path.join(OUT, f["file"])).convert("RGB").resize((220, 160), Image.BILINEAR)).astype(np.float32) / 255
    mx, mn = v.max(axis=2), v.min(axis=2)
    return float(((mn > 0.62) & ((mx - mn) < 0.09)).mean())

def change(frames):
    """How much new roof appeared: the roof share of the newest three frames (their most) minus that of the first frame.
    Used to sort the gallery by how much was built; 0 when there are fewer than two frames."""
    if len(frames) < 2: return 0
    return round(max(0.0, max(roofs(f) for f in frames[-3:]) - roofs(frames[0])), 4)

def main():
    ai = json.load(open(os.path.join(ROOT, "data", "site", "ai.json"), encoding="utf-8"))
    only = set(sys.argv[1:])
    camps = [e for e in ai if not e.get("approx") and e.get("lat") is not None and (not only or e["slug"] in only)]
    ipath = os.path.join(OUT, "index.json")
    idx = json.load(open(ipath, encoding="utf-8")) if os.path.exists(ipath) else {"campuses": {}}
    for rec in idx["campuses"].values():   # forget frames whose picture is gone
        rec["frames"] = [f for f in rec["frames"] if os.path.exists(os.path.join(OUT, f["file"]))]
    P = periods()
    cur = P[-1][0]
    jobs = []
    for e in camps:
        rec = idx["campuses"].setdefault(e["slug"], {"name": e["name"], "lat": e["lat"], "lon": e["lon"], "bbox": bbox(e["lat"], e["lon"]), "frames": [], "tried": []})
        have = {f["period"] for f in rec["frames"]}
        for key, a, b in P:
            if key == cur or (key not in have and key not in rec["tried"]):
                jobs.append((e["slug"], e["lat"], e["lon"], key, a, b, key == cur, tuple(rec.get("skip", []))))
    print(len(camps), "campuses,", len(jobs), "frames to look for")
    done = 0
    with cf.ThreadPoolExecutor(6) as ex:
        futs = {ex.submit(frame, *j): j for j in jobs}
        for fu in cf.as_completed(futs):
            slug, key = futs[fu][0], futs[fu][3]
            rec = idx["campuses"][slug]
            try:
                fr = fu.result()
            except Exception as err:
                print("  failed", slug, key, str(err)[:120]); continue
            old = [f for f in rec["frames"] if f["period"] == key]
            if fr:
                for o in old:
                    if o["file"] != fr["file"]:
                        try: os.remove(os.path.join(OUT, o["file"]))
                        except OSError: pass
                rec["frames"] = [f for f in rec["frames"] if f["period"] != key] + [fr]
            elif key != cur and key not in rec["tried"]:
                rec["tried"].append(key)       # no clear scene: not looked for again
            done += 1
            if done % 50 == 0:
                print(" ", done, "/", len(jobs)); json.dump(idx, open(ipath, "w", encoding="utf-8"), separators=(",", ":"))
    json.dump(idx, open(ipath, "w", encoding="utf-8"), separators=(",", ":"))
    # second look: swap out frames that are hazy, dark or snow-blue next to the campus's others (up to two rounds)
    pos = {e["slug"]: e for e in camps}
    for _ in range(2):
        redo = []
        for slug, rec in idx["campuses"].items():
            if slug not in pos: continue
            for f in outliers(rec["frames"]):
                rec.setdefault("skip", []).append(f["scene"])
                rec["frames"].remove(f)
                try: os.remove(os.path.join(OUT, f["file"]))
                except OSError: pass
                k = next(p for p in P if p[0] == f["period"])
                redo.append((slug, pos[slug]["lat"], pos[slug]["lon"], k[0], k[1], k[2], k[0] == cur, tuple(rec["skip"])))
        print("second look:", len(redo), "frames swapped")
        if not redo: break
        def safe(j):
            try: return frame(*j)
            except Exception as err: print("  failed", j[0], j[3], str(err)[:120]); return None
        with cf.ThreadPoolExecutor(6) as ex:
            for j, fu in zip(redo, ex.map(safe, redo)):
                if fu: idx["campuses"][j[0]]["frames"].append(fu)
    for rec in idx["campuses"].values():
        rec["frames"].sort(key=lambda f: f["date"])
        rec["change"] = change(rec["frames"])
    keep = {f["file"] for r in idx["campuses"].values() for f in r["frames"]}
    for slug in os.listdir(OUT):                      # pictures no frame points at any more
        d = os.path.join(OUT, slug)
        if os.path.isdir(d):
            for name in os.listdir(d):
                if f"{slug}/{name}" not in keep: os.remove(os.path.join(d, name))
    idx["updated"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    idx["credit"] = "Contains modified Copernicus Sentinel data, processed by ESA; via Microsoft Planetary Computer"
    json.dump(idx, open(ipath, "w", encoding="utf-8"), separators=(",", ":"))
    print("frames:", sum(len(r["frames"]) for r in idx["campuses"].values()))

if __name__ == "__main__":
    main()
