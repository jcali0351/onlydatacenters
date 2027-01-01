#!/usr/bin/env python3
"""Review sheets from td-capture output: the same scene from two or more runs, side by side, with labels.

  python tools/td_pairs.py OUT_DIR SHOTS_DIR LABEL[=caption] LABEL[=caption] ... [--only s01,s03] [--width 1363]

Reads SHOTS_DIR/LABEL-scene.png for every scene the first label has, writes OUT_DIR/scene.jpg. Needs Pillow.
A label may name another folder: "C:/shots/before:before=Before" reads that folder's before-*.png.

  python tools/td_pairs.py OUT_DIR SHOTS_DIR --moods AFTER_LABEL BEFORE_FOLDER:BEFORE_LABEL [--only s01] [--width 1800]

One sheet for each camera: the build before (day, dry: it has no other weather or hour) beside the new build by day and by night, dry and wet.
"""
import site, sys
site.addsitedir(site.getusersitepackages())
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


def tile(path, w, cap, font):
    im = Image.open(path).convert("RGB")
    im = im.resize((w, round(im.height * w / im.width)), Image.Resampling.LANCZOS)
    g = ImageDraw.Draw(im)
    box = g.textbbox((0, 0), cap, font=font)
    g.rectangle([0, 0, box[2] + 20, box[3] + 14], fill=(12, 14, 16))
    g.text((10, 6), cap, fill=(255, 255, 255), font=font)
    return im


def moods(out, shots, after, before, only, width, font):
    bdir, _, blabel = before.rpartition(":")
    grid = [[("before", "day-dry", "Before"), ("after", "day-dry", "After: day, dry"), ("after", "day-wet", "After: day, wet")],
            [None, ("after", "night-dry", "After: night, dry"), ("after", "night-wet", "After: night, wet")]]
    w, n = (width - 12) // 3, 0
    for p in sorted(shots.glob(after + "-*-day-dry.png")):
        scene = p.stem[len(after) + 1:-len("-day-dry")]
        if only and not any(o in scene for o in only):
            continue
        rows = []
        for row in grid:
            cells = []
            for c in row:
                q = None if c is None else (Path(bdir) / f"{blabel}-{scene}-{c[1]}.png" if c[0] == "before" else shots / f"{after}-{scene}-{c[1]}.png")
                cells.append(tile(q, w, c[2], font) if q and q.exists() else None)
            rows.append(cells)
        h = max(c.height for r in rows for c in r if c)
        sheet = Image.new("RGB", (w * 3 + 12, h * 2 + 6), (12, 14, 16))
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c:
                    sheet.paste(c, (i * (w + 6), j * (h + 6)))
                else:
                    ImageDraw.Draw(sheet).text((i * (w + 6) + 14, j * (h + 6) + 14), "The build before has no night and no rain.", fill=(150, 156, 162), font=font)
        sheet.save(out / f"{scene}.jpg", quality=86, optimize=True)
        n += 1
    print(n, "mood sheets in", out)


def main(a):
    only, width = None, 1363
    if "--only" in a:
        i = a.index("--only"); only = a[i + 1].split(","); del a[i:i + 2]
    if "--width" in a:
        i = a.index("--width"); width = int(a[i + 1]); del a[i:i + 2]
    out, shots, runs = Path(a[0]), Path(a[1]), []
    try:
        font = ImageFont.truetype("arial.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
    if a[2] == "--moods":
        out.mkdir(parents=True, exist_ok=True)
        return moods(out, shots, a[3], a[4], only, width, font)
    for r in a[2:]:
        spec, _, cap = r.partition("=")
        folder, _, label = spec.rpartition(":") if ":" in spec[2:] else ("", "", spec)
        runs.append((Path(folder) if folder else shots, label, cap or label))
    out.mkdir(parents=True, exist_ok=True)
    d0, l0, _ = runs[0]
    n = 0
    for p in sorted(d0.glob(l0 + "-*.png")):
        scene = p.stem[len(l0) + 1:]
        if only and not any(o in scene for o in only):
            continue
        tiles = []
        for d, label, cap in runs:
            q = d / f"{label}-{scene}.png"
            if not q.exists():
                continue
            im = Image.open(q).convert("RGB")
            w = width // len(runs)
            im = im.resize((w, round(im.height * w / im.width)), Image.Resampling.LANCZOS)
            g = ImageDraw.Draw(im)
            box = g.textbbox((0, 0), cap, font=font)
            g.rectangle([0, 0, box[2] + 20, box[3] + 14], fill=(12, 14, 16))
            g.text((10, 6), cap, fill=(255, 255, 255), font=font)
            tiles.append(im)
        if len(tiles) < 2:
            continue
        sheet = Image.new("RGB", (sum(t.width for t in tiles) + 6 * (len(tiles) - 1), max(t.height for t in tiles)), (12, 14, 16))
        x = 0
        for t in tiles:
            sheet.paste(t, (x, 0)); x += t.width + 6
        sheet.save(out / f"{scene}.jpg", quality=88, optimize=True)
        n += 1
    print(n, "sheets in", out)


if __name__ == "__main__":
    if len(sys.argv) < 5:
        print(__doc__); sys.exit(2)
    main(sys.argv[1:])
