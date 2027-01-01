#!/usr/bin/env python3
"""Review sheets from td-capture output: the same scene from two or more runs, side by side, with labels.

  python tools/td_pairs.py OUT_DIR SHOTS_DIR LABEL[=caption] LABEL[=caption] ... [--only s01,s03] [--width 1363]

Reads SHOTS_DIR/LABEL-scene.png for every scene the first label has, writes OUT_DIR/scene.jpg. Needs Pillow.
A label may name another folder: "C:/shots/before:before=Before" reads that folder's before-*.png.
"""
import site, sys
site.addsitedir(site.getusersitepackages())
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


def main(a):
    only, width = None, 1363
    if "--only" in a:
        i = a.index("--only"); only = a[i + 1].split(","); del a[i:i + 2]
    if "--width" in a:
        i = a.index("--width"); width = int(a[i + 1]); del a[i:i + 2]
    out, shots, runs = Path(a[0]), Path(a[1]), []
    for r in a[2:]:
        spec, _, cap = r.partition("=")
        folder, _, label = spec.rpartition(":") if ":" in spec[2:] else ("", "", spec)
        runs.append((Path(folder) if folder else shots, label, cap or label))
    out.mkdir(parents=True, exist_ok=True)
    try:
        font = ImageFont.truetype("arial.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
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
