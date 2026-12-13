"""The Only Data Centers logo (img/brand/source.webp, the owner's artwork) -> web files in img/brand/.

The artwork is on white. Its "ONLY" letters are pale blue-grey (about 226-245), not white (254), so only near-white pixels
are keyed out: min(R,G,B) >= 252 becomes clear, 238-252 fades, darker stays. That keeps the letters, the blue wordmark,
the glowing towers and ring, and drops the page white, so the logo sits on the dark navy header.
Outputs: logo.png (cropped, transparent), logo-600.png, icon-512.png / icon-180.png / icon-32.png (the towers and ring,
square; 180 on navy for Apple), favicon.svg (icon-512 inside), og.png (1200 x 630 on white for link previews),
preview-dark.png (to check by eye). Run: python tools/make_logo.py
"""
import base64, io, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "img", "brand")
NAVY = (13, 27, 42)

src = Image.open(os.path.join(B, "source.webp")).convert("RGB")
a = np.asarray(src).astype(np.float32)
mn = a.min(axis=2)
alpha = np.clip((252.0 - mn) / 14.0, 0, 1)
rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
im = Image.fromarray(rgba, "RGBA")

def crop(img, pad=8):
    al = np.asarray(img)[:, :, 3]
    ys, xs = np.where(al > 24)
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(img.width, xs.max() + pad), max(0, ys.min() - pad), min(img.height, ys.max() + pad)
    return img.crop((x0, y0, x1, y1))

logo = crop(im)
logo.save(os.path.join(B, "logo.png"), optimize=True)
w600 = logo.resize((600, round(logo.height * 600 / logo.width)), Image.LANCZOS)
w600.save(os.path.join(B, "logo-600.png"), optimize=True)
print("logo", logo.size, "-> 600 x", w600.height)

# the towers and ring: the left part of the artwork, up to where the wordmark starts
icon = crop(im.crop((0, 0, 752, im.height)), pad=4)
side = max(icon.size)
sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
sq.paste(icon, ((side - icon.width) // 2, (side - icon.height) // 2), icon)
for n in (512, 32):
    sq.resize((n, n), Image.LANCZOS).save(os.path.join(B, f"icon-{n}.png"), optimize=True)
apple = Image.new("RGBA", (180, 180), (255, 255, 255, 255))
small = sq.resize((160, 160), Image.LANCZOS)
apple.paste(small, (10, 10), small)
apple.convert("RGB").save(os.path.join(B, "icon-180.png"), optimize=True)
buf = io.BytesIO(); sq.resize((128, 128), Image.LANCZOS).save(buf, "WEBP", quality=90, method=6)
open(os.path.join(B, "favicon.svg"), "w", encoding="utf-8").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode() + '"/></svg>')

# link preview: the original artwork, on white, 1200 x 630
og = Image.new("RGB", (1200, 630), (255, 255, 255))
art = crop(Image.fromarray(np.dstack([a, (mn < 250) * 255]).astype(np.uint8), "RGBA"), pad=20).convert("RGB")
s = min(1100 / art.width, 520 / art.height)
art = art.resize((round(art.width * s), round(art.height * s)), Image.LANCZOS)
og.paste(art, ((1200 - art.width) // 2, (630 - art.height) // 2))
og.save(os.path.join(B, "og.png"), optimize=True)

# the header logo for the template: the CMS only takes text files there, so an 800 px WebP goes inside an SVG
w800 = logo.resize((800, round(logo.height * 800 / logo.width)), Image.LANCZOS)
buf = io.BytesIO(); w800.save(buf, "WEBP", quality=90, method=6)
open(os.path.join(B, "logo.svg"), "w", encoding="utf-8").write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w800.width} {w800.height}" width="{w800.width}" height="{w800.height}">'
    f'<title>Only Data Centers</title><image width="{w800.width}" height="{w800.height}" href="data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode() + '"/></svg>')

# a check on the white header
pv = Image.new("RGBA", (w600.width + 40, w600.height + 40), (255, 255, 255, 255))
pv.paste(w600, (20, 20), w600)
pv.convert("RGB").save(os.path.join(B, "preview-white.png"))
if os.path.exists(os.path.join(B, "preview-dark.png")):
    os.remove(os.path.join(B, "preview-dark.png"))
for f in sorted(os.listdir(B)):
    print(f, round(os.path.getsize(os.path.join(B, f)) / 1024), "KB")
