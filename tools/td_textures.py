#!/usr/bin/env python3
"""Total Demolition surface textures (GAME-MATERIALS-001).

  python -I tools/td_textures.py fetch CACHE   download the pinned CC0 originals into CACHE, checking bytes and MD5
  python -I tools/td_textures.py build CACHE   make the game's layers in cms/cast/, refresh the table in cms/rampage/surfaces.js
                                            and the record in tools/td-textures.built.json
  python -I tools/td_textures.py check         compare every built file with the hashes recorded when it was built

CACHE is a folder outside the repository. The originals never enter the repository: tools/td-textures.sources.json
pins their addresses, sizes and MD5, so anyone can fetch the same bytes again. Needs Pillow and numpy.

Every layer is three JPEG files of the same size:
  surf-KEY-c.jpg  colour (sRGB), with a little of the source's ambient occlusion folded in
  surf-KEY-n.jpg  red and green: the surface normal (OpenGL convention, green is up); blue: roughness
  surf-KEY-h.jpg  height, stretched to the full range (used for wet ground and for blending one surface into another)
"""
import hashlib, json, os, site, sys, urllib.request
from pathlib import Path

# Run this with "python -I": the originals are downloads, and isolated mode keeps Python from loading code that sits beside them.
# Isolated mode also leaves out the user's own package folder, where Pillow and numpy usually live, so that one folder is added back.
site.addsitedir(site.getusersitepackages())

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "tools" / "td-textures.sources.json"
BUILT = ROOT / "tools" / "td-textures.built.json"
CAST = ROOT / "cms" / "cast"
MODULE = ROOT / "cms" / "rampage" / "surfaces.js"
SIZE = 1024
# The order is the layer number the game uses.
#  tint   how far the surface takes the colour the game paints it (0 keeps the photograph, 1 keeps only its light and dark)
#  ao     how much of the source's ambient occlusion goes into the colour
#  scale  the repeat in the game, as a multiple of the photographed size: bricks and slates a little larger than life read better from the street
#  rows   the rows of the 2K original to keep (the slate picture has a flashing strip and a cut course along its top)
#  green  how far the colour is pulled toward lawn green, keeping its light and dark (the grass scans are autumn-brown)
#  gain   a plain multiplier on the colour after that
LAYERS = [
    dict(key="asphalt", src="asphalt_02", tint=0.0, ao=0.45, metal=0.0),
    dict(key="concrete", src="concrete_floor_worn_001", tint=0.55, ao=0.4, metal=0.0),
    dict(key="brick", src="red_brick_03", tint=0.55, ao=0.5, metal=0.0, scale=1.25),
    dict(key="slate", src="roof_slates_03", tint=0.78, ao=0.5, metal=0.0, scale=1.8, rows=(136, 2046)),
    dict(key="metal", src="corrugated_iron_02", tint=0.85, ao=0.4, metal=0.4),
    dict(key="plaster", src="white_plaster_02", tint=1.0, ao=0.3, metal=0.0, scale=2.0),
    dict(key="lawn", src="leafy_grass", tint=0.0, ao=0.35, metal=0.0, green=0.85, gain=0.7),
    dict(key="turf", src="grass_ground", tint=0.0, ao=0.35, metal=0.0, green=0.6),
    dict(key="soil", src="brown_mud_03", tint=0.0, ao=0.4, metal=0.0, scale=1.5),
    dict(key="gravel", src="gravel_floor_02", tint=0.0, ao=0.45, metal=0.0),
    dict(key="siding", src=None, tint=1.0, ao=0.0, metal=0.0, tile=1.44),  # made here, see siding()
]
LAWN = (0.645, 1.173, 0.329)  # lawn green with a luminance of one


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def sources():
    return json.loads(SOURCES.read_text(encoding="utf-8"))


def original(cache, asset, kind, entry):
    return Path(cache) / "polyhaven" / asset / entry["url"].rsplit("/", 1)[1]


def fetch(cache):
    src, bad = sources(), 0
    for asset, a in src["assets"].items():
        for kind, e in a["files"].items():
            p = original(cache, asset, kind, e)
            if p.exists() and p.stat().st_size == e["bytes"] and md5(p) == e["md5"]:
                print("have ", p.name)
                continue
            if not e["url"].startswith("https://dl.polyhaven.org/file/ph-assets/Textures/jpg/"):
                raise SystemExit("refusing an address outside Poly Haven's texture store: " + e["url"])
            p.parent.mkdir(parents=True, exist_ok=True)
            req = urllib.request.Request(e["url"], headers={"User-Agent": "td-textures/1 (texture build tool)"})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            if len(data) != e["bytes"] or hashlib.md5(data).hexdigest() != e["md5"]:
                print("WRONG", p.name, len(data), "bytes, expected", e["bytes"])
                bad += 1
                continue
            tmp = p.with_suffix(".part")
            tmp.write_bytes(data)
            tmp.replace(p)
            print("got  ", p.name, len(data))
    if bad:
        raise SystemExit(str(bad) + " files did not match their pinned size or MD5")
    print("all originals present and verified")


def to_linear(c):
    import numpy as np
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def to_srgb(c):
    import numpy as np
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def load(p, mode, size, rows=None):
    from PIL import Image
    import numpy as np
    im = Image.open(p).convert(mode)
    if rows:
        im = im.crop((0, rows[0], im.size[0], rows[1]))
    if im.size != (size, size):
        im = im.reduce(im.size[0] // size) if im.size[0] == im.size[1] and im.size[0] % size == 0 else im.resize((size, size), Image.Resampling.LANCZOS)
    return np.asarray(im, dtype=np.float32) / 255.0


def save(arr, p, quality, **kw):
    from PIL import Image, ImageFile
    import numpy as np
    ImageFile.MAXBLOCK = max(ImageFile.MAXBLOCK, arr.shape[0] * arr.shape[1] * 4)  # room for an optimised high-quality JPEG in one pass
    a = np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(a, "L" if a.ndim == 2 else "RGB").save(p, "JPEG", quality=quality, optimize=True, **kw)


def tileable_noise(n, sx, sy, seed):
    """Smooth noise that repeats exactly: white noise filtered in the frequency domain. sx, sy: feature size in pixels."""
    import numpy as np
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * sy
    fx = np.fft.fftfreq(n)[None, :] * sx
    out = np.real(np.fft.ifft2(f * np.exp(-(fx * fx + fy * fy) * 18.0)))
    return (out - out.mean()) / (out.std() + 1e-9)


def siding(n, tile, boards=8):
    """Painted lap siding, made in code so the boards line up with the 0.18 m courses the game's houses are built in.
    Returns colour (linear, near white: the house supplies the colour), normal xy, roughness and height, all n by n."""
    import numpy as np
    rng = np.random.default_rng(11)
    rows = (np.arange(n) + 0.5) / n
    up = 1.0 - rows[:, None]                       # 0 at the bottom of the tile, 1 at the top
    b = up * boards
    course = np.floor(b).astype(int) % boards
    f = np.broadcast_to(b - np.floor(b), (n, n)).copy()   # 0 at a board's lower edge, 1 where the next board covers it
    course = np.broadcast_to(course, (n, n))
    step = np.clip(f / 0.035, 0, 1)
    step = step * step * (3 - 2 * step)
    height = 0.0125 * (1.0 - f) * step              # metres: the lower edge stands proud, the face leans back
    grain = tileable_noise(n, 90.0, 2.2, 3) * 0.6 + tileable_noise(n, 300.0, 6.0, 5) * 0.4   # long horizontal streaks
    fine = tileable_noise(n, 3.0, 3.0, 9)
    height += grain * 0.00022 + fine * 0.00006
    tone = 1.0 + (rng.random(boards)[course] - 0.5) * 0.05
    colour = np.full((n, n), 0.80, np.float32) * tone * (1.0 + grain * 0.022)
    # end joints: some boards have one, a hairline gap with a slight step across it
    xs = (np.arange(n) + 0.5) / n
    for k in range(boards):
        if rng.random() < 0.6:
            at, lift = rng.random(), (rng.random() - 0.5) * 0.0012
            d = np.abs(((xs - at + 0.5) % 1.0) - 0.5) * tile   # metres from the joint
            gap = np.exp(-(d / 0.0016) ** 2)
            m = course == k
            height -= m * gap[None, :] * 0.004
            height += m * np.where(((xs - at) % 1.0) < 0.5, lift, 0.0)[None, :]
            colour *= 1.0 - m * gap[None, :] * 0.45
    under = np.exp(-(1.0 - f) / 0.055)               # the strip shaded by the board above
    colour *= 1.0 - 0.30 * under
    colour *= 1.0 - 0.10 * np.exp(-f / 0.02)          # dirt that gathers on the lower edge
    rough = np.clip(0.56 + grain * 0.05 + under * 0.18 + fine * 0.02, 0.2, 1.0)
    px = tile / n
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * px)
    dy = (np.roll(height, 1, 0) - np.roll(height, -1, 0)) / (2 * px)   # toward the top of the picture
    nz = 1.0 / np.sqrt(dx * dx + dy * dy + 1.0)
    lo, hi = np.percentile(height, 0.5), np.percentile(height, 99.5)
    return np.stack([colour] * 3, -1), -dx * nz, -dy * nz, rough, np.clip((height - lo) / (hi - lo), 0, 1)


def build(cache):
    import numpy as np
    src, table, record = sources(), [], {"about": "Written by tools/td_textures.py build. Hashes of the game's surface layers and of the originals they came from.", "size": SIZE, "layers": {}}
    for i, L in enumerate(LAYERS):
        key = L["key"]
        if L["src"]:
            a = src["assets"][L["src"]]
            files = {k: original(cache, L["src"], k, e) for k, e in a["files"].items()}
            for k, e in a["files"].items():
                if not files[k].exists() or md5(files[k]) != e["md5"]:
                    raise SystemExit("missing or changed original: " + str(files[k]) + " (run fetch)")
            rows = L.get("rows")
            colour = to_linear(load(files["diff"], "RGB", SIZE, rows))
            arm = load(files["arm"], "RGB", SIZE, rows)
            nor = load(files["nor_gl"], "RGB", SIZE, rows) * 2.0 - 1.0
            length = np.sqrt((nor ** 2).sum(-1, keepdims=True)) + 1e-6
            nor = nor / length
            nx, ny, rough = nor[..., 0], nor[..., 1], arm[..., 1]
            colour = colour * (1.0 - L["ao"] * (1.0 - arm[..., :1]))
            if L.get("green"):
                lum = (colour * np.array([0.2126, 0.7152, 0.0722], np.float32)).sum(-1, keepdims=True)
                colour = (colour + (lum * np.array(LAWN, np.float32) - colour) * L["green"]) * L.get("gain", 1.0)
            h = load(files["disp"], "L", SIZE, rows)
            lo, hi = np.percentile(h, 0.5), np.percentile(h, 99.5)
            height = np.clip((h - lo) / max(hi - lo, 1e-4), 0, 1)
            k = L.get("scale", 1.0)
            tile = [a["size_m"][0] * k, a["size_m"][1] * k * ((rows[1] - rows[0]) / 2048 if rows else 1.0)]
            origin = {"asset": L["src"], "page": a["page"], "authors": a["authors"], "licence": src["licence"],
                      "originals": {k: {"file": files[k].name, "bytes": files[k].stat().st_size, "md5": a["files"][k]["md5"], "sha256": sha256(files[k])} for k in files}}
        else:
            colour, nx, ny, rough, height = siding(SIZE, L["tile"])
            tile = [L["tile"], L["tile"]]
            origin = {"asset": None, "made": "tools/td_textures.py siding()", "licence": "Original work for this project"}
        out = {s: CAST / f"surf-{key}-{s}.jpg" for s in "cnh"}
        save(to_srgb(colour), out["c"], 86)
        save(np.stack([nx * 0.5 + 0.5, ny * 0.5 + 0.5, rough], -1), out["n"], 92, subsampling=0)
        save(height, out["h"], 86)
        digests = {s: sha256(p) for s, p in out.items()}
        version = hashlib.sha256("".join(digests[s] for s in "cnh").encode()).hexdigest()[:8]
        mean = [round(float(v), 4) for v in colour.reshape(-1, 3).mean(0)]
        table.append(dict(key=key, tile=[round(t, 3) for t in tile], mean=mean, rough=round(float(rough.mean()), 3), tint=L["tint"], metal=L["metal"], v=version))
        record["layers"][key] = {"index": i, "tile_m": [round(t, 3) for t in tile], "from": origin,
                                 "files": {p.name: {"bytes": p.stat().st_size, "sha256": digests[s]} for s, p in out.items()},
                                 "steps": ("Made in code, %d px." % SIZE) if not L["src"] else
                                 ("2K JPEG originals%s reduced to %d px. Colour: %d%% of the ambient occlusion folded in%s, JPEG quality 86. "
                                  "Normal (red, green) renormalised and roughness (blue) from the ARM map's green channel, JPEG quality 92 at 4:4:4. "
                                  "Height: displacement stretched from its 0.5th to 99.5th percentile, JPEG quality 86. Repeat in the game: %s times the photographed size."
                                  % ((", rows %d to %d only," % L["rows"]) if L.get("rows") else "", SIZE, round(L["ao"] * 100),
                                     (", then pulled %d%% toward lawn green at the same brightness and multiplied by %s" % (round(L["green"] * 100), L.get("gain", 1.0))) if L.get("green") else "", L.get("scale", 1.0)))}
        print("%-9s tile %s m  mean %s  rough %.2f  %s" % (key, tile, mean, rough.mean(), "  ".join("%s %d KB" % (s, out[s].stat().st_size // 1024) for s in "cnh")))
    BUILT.write_text(json.dumps(record, indent=1) + "\n", encoding="utf-8")
    js = "export const LAYERS=[\n" + ",\n".join("  " + json.dumps(t, separators=(",", ":")) for t in table) + "];"
    if MODULE.exists():
        text = MODULE.read_text(encoding="utf-8")
        a, b = "/* LAYERS: written by tools/td_textures.py build, do not edit by hand */\n", "\n/* /LAYERS */"
        if a in text and b in text:
            MODULE.write_text(text.split(a)[0] + a + js + b + text.split(b, 1)[1], encoding="utf-8", newline="\n")
            print("table written to", MODULE.relative_to(ROOT))
        else:
            print("no LAYERS block in", MODULE.name, "- table not written")
    total = sum(f["bytes"] for L in record["layers"].values() for f in L["files"].values())
    print("%d layers, %d files, %.2f MB" % (len(table), len(table) * 3, total / 1048576))


def check():
    record, bad = json.loads(BUILT.read_text(encoding="utf-8")), 0
    for key, L in record["layers"].items():
        for name, f in L["files"].items():
            p = CAST / name
            if not p.exists() or p.stat().st_size != f["bytes"] or sha256(p) != f["sha256"]:
                print("MISMATCH", name)
                bad += 1
    listed = {n for L in record["layers"].values() for n in L["files"]}
    for p in sorted(CAST.glob("surf-*.jpg")):
        if p.name not in listed:
            print("UNRECORDED", p.name)
            bad += 1
    print("checked %d files, %d problems" % (len(listed), bad))
    return bad


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "fetch" and len(sys.argv) == 3:
        fetch(sys.argv[2])
    elif cmd == "build" and len(sys.argv) == 3:
        build(sys.argv[2])
    elif cmd == "check":
        sys.exit(1 if check() else 0)
    else:
        print(__doc__)
        sys.exit(2)
