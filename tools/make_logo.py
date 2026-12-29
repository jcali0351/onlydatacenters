"""The ODC Matrix logo (img/brand/source.webp, the owner's artwork on near-black) -> web files in img/brand/.

The flat background is keyed out (including the holes in O, D, A and R), the silver "ODC" and blue "MATRIX" are closed up,
and the emblem sits a small gap before the words: any closer and it reads as "MODC". The silver needs a dark background,
so the site header is dark (cms/brand.css).
Outputs: logo.png / logo-600.png / logo.svg (emblem and words), word.svg (the words, for the homepage hero),
icon-512 / 180 / 32.png and favicon.svg (the emblem), og.png (1200 x 630 link preview). Run: python tools/make_logo.py
"""
import base64, io, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "img", "brand")
BG = (0, 5, 17)
A = np.asarray(Image.open(os.path.join(B, "source.webp")).convert("RGB")).astype(int)
d = np.abs(A - np.array(BG)).max(2)
lab, n = nd.label(d < 20)
clear = lab == lab[3, 3]
sizes = nd.sum(d < 20, lab, range(n + 1))
for i in range(1, n + 1):
    if sizes[i] > 400 and i != lab[3, 3] and np.where(lab == i)[1].min() > 505:
        clear |= lab == i                                   # the holes in the letters
near = nd.binary_dilation(clear, iterations=2)
alpha = np.where(clear, 0, np.where(near, np.clip((d - 14) / 46, 0, 1), 1.0))
art = np.dstack([A, (alpha * 255).round()]).astype("uint8")

emblem = Image.fromarray(art).crop((50, 122, 478, 550))
word = art[231:427, 505:1963]
word = Image.fromarray(np.concatenate([word[:, :531], word[:, 548:]], axis=1))
GAP = 40
logo = Image.new("RGBA", (428 + GAP + word.width, 428))
logo.paste(emblem, (0, 0)); logo.paste(word, (428 + GAP, 116))

path = lambda f: os.path.join(B, f)
fit = lambda im, w: im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def svg(im, name, title):
    """The CMS template only takes text files, so the picture goes inside an SVG."""
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=90, method=6)
    open(path(name), "w", encoding="utf-8", newline="\n").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {im.width} {im.height}" width="{im.width}" height="{im.height}"><title>{title}</title>'
        f'<image width="{im.width}" height="{im.height}" href="data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}"/></svg>')

logo.save(path("logo.png"), optimize=True)
fit(logo, 600).save(path("logo-600.png"), optimize=True)
svg(fit(logo, 800), "logo.svg", "ODC Matrix")
svg(fit(word, 1280), "word.svg", "ODC Matrix")
for s in (512, 32):
    fit(emblem, s).save(path(f"icon-{s}.png"), optimize=True)
apple = Image.new("RGB", (180, 180), BG); e = fit(emblem, 156); apple.paste(e, (12, 12), e); apple.save(path("icon-180.png"), optimize=True)
svg(fit(emblem, 128), "favicon.svg", "ODC Matrix")

og = Image.new("RGB", (1200, 630), BG)
glow = Image.new("RGB", og.size, (0, 0, 0)); ImageDraw.Draw(glow).ellipse((150, 90, 1050, 540), fill=(0, 42, 110))
og = Image.fromarray(np.clip(np.asarray(og).astype(int) + np.asarray(glow.filter(ImageFilter.GaussianBlur(120))), 0, 255).astype("uint8"))
l = fit(logo, 1040); og.paste(l, (80, (630 - l.height) // 2), l); og.save(path("og.png"), optimize=True)
pv = Image.new("RGB", (640, 180), BG); s = fit(logo, 600); pv.paste(s, (20, 20), s); pv.save(path("preview-dark.png"))
for f in sorted(os.listdir(B)): print(f, round(os.path.getsize(path(f)) / 1024), "KB")
