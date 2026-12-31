# Premium 42U rack exemplar (Lane 2). Original geometry; PBR surface detail from Poly Haven CC0 "blue_metal_plate".
# Units: metres. Front faces +Z, origin at floor centre.
import numpy as np, json, struct, io, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
EX = os.path.join(HERE, '..')
PH = os.path.join(HERE, 'ph')
TEX = os.path.join(EX, 'textures')
os.makedirs(TEX, exist_ok=True)
rng = np.random.default_rng(42)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'

# ---------------------------------------------------------------- texture atlas
S = 2048
def ph(name):
    return np.asarray(Image.open(os.path.join(PH, 'blue_metal_plate_' + name + '.jpg')).convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float32) / 255

diff = ph('diff'); nor = ph('nor_gl'); rough = ph('rough')[..., 0]; ao = ph('ao')[..., 0]
lum = diff.mean(axis=2)

# regions in pixels (x0, y0, x1, y1), y down
REG = {
    'paint':   (0, 0, 1024, 2048),        # powder-coated charcoal rack steel (tileable source)
    'paint2':  (1024, 0, 1536, 1024),     # slightly lighter panel paint
    'server':  (1536, 0, 2048, 1536),     # server / switch faces, 512 x 1536
    'trim':    (1024, 1024, 1536, 1280),  # bare brushed metal / rails
    'cableB':  (1024, 1280, 1152, 2048),
    'cableY':  (1152, 1280, 1280, 2048),
    'cableK':  (1280, 1280, 1408, 2048),
    'cableR':  (1408, 1280, 1536, 2048),
    'label':   (1536, 1536, 2048, 1664),  # KUROGANE label plate
    'plastic': (1536, 1664, 2048, 1856),  # black plastic bezels / handles
    'rubber':  (1536, 1856, 1792, 2048),
    'pcb':     (1792, 1856, 2048, 2048),
}

alb = np.zeros((S, S, 3), np.float32)
nrm = np.zeros((S, S, 3), np.float32); nrm[...] = (0.5, 0.5, 1.0)
mr = np.zeros((S, S, 3), np.float32); mr[..., 0] = 1.0  # R=occlusion, G=roughness, B=metalness
emi = np.zeros((S, S, 3), np.float32)

def put(region, a, n, r, m, o=None):
    x0, y0, x1, y1 = REG[region]
    h, w = y1 - y0, x1 - x0
    def rs(img):
        im = Image.fromarray(np.clip(img * 255, 0, 255).astype(np.uint8))
        return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    alb[y0:y1, x0:x1] = rs(a) if a.ndim == 3 else rs(np.repeat(a[..., None], 3, 2))
    nrm[y0:y1, x0:x1] = rs(n)
    mr[y0:y1, x0:x1, 1] = rs(r)
    mr[y0:y1, x0:x1, 2] = m
    mr[y0:y1, x0:x1, 0] = rs(o) if o is not None else 1.0

# painted steel: desaturate the blue paint and darken to charcoal, keep scratches as lighter flecks
grey = np.repeat(lum[..., None], 3, 2)
scratch = np.clip((lum - np.percentile(lum, 80)) * 3.0, 0, 1)[..., None]
base = np.array([0.085, 0.092, 0.102])
paint = base * (0.75 + 0.5 * grey) + scratch * np.array([0.22, 0.23, 0.25])
paint2 = np.array([0.13, 0.14, 0.155]) * (0.75 + 0.5 * grey) + scratch * np.array([0.2, 0.2, 0.22])
put('paint', paint, nor, np.clip(rough * 0.9 + 0.08, 0, 1), 0.25, ao)
put('paint2', paint2, nor, np.clip(rough * 0.9 + 0.05, 0, 1), 0.2, ao)
put('trim', np.repeat((0.45 + 0.25 * lum)[..., None], 3, 2) * np.array([1.0, 1.0, 1.02]), nor, np.clip(rough * 0.6 + 0.15, 0, 1), 0.9, ao)
for key, col in [('cableB', (0.05, 0.18, 0.55)), ('cableY', (0.75, 0.55, 0.05)), ('cableK', (0.03, 0.03, 0.035)), ('cableR', (0.5, 0.06, 0.05))]:
    put(key, np.repeat((0.7 + 0.3 * lum)[..., None], 3, 2) * np.array(col), nor, np.full_like(rough, 0.55), 0.0)
put('plastic', np.repeat((0.05 + 0.05 * lum)[..., None], 3, 2), nor, np.full_like(rough, 0.5), 0.0)
put('rubber', np.repeat((0.04 + 0.03 * lum)[..., None], 3, 2), nor, np.full_like(rough, 0.85), 0.0)
put('pcb', np.repeat((0.1 + 0.1 * lum)[..., None], 3, 2) * np.array([0.4, 1.0, 0.6]), nor, np.full_like(rough, 0.5), 0.1)

def region_img(region):
    x0, y0, x1, y1 = REG[region]
    return x0, y0, x1, y1

# ---- server faces drawn into the atlas (albedo + emissive), 512 wide x 1536 tall = 12 slots of 128 px
sx0, sy0, sx1, sy1 = REG['server']
A = Image.fromarray(np.clip(alb * 255, 0, 255).astype(np.uint8))
E = Image.new('RGB', (S, S), (0, 0, 0))
AD = ImageDraw.Draw(A); ED = ImageDraw.Draw(E)
slot_h = (sy1 - sy0) / 12
server_slots = []  # (kind, y0, y1) in atlas pixels
for i in range(12):
    y0 = int(sy0 + i * slot_h); y1 = int(sy0 + (i + 1) * slot_h)
    kind = ['compute', 'compute', 'storage', 'switch', 'compute', 'blank'][i % 6] if i not in (10,) else 'storage'
    server_slots.append((kind, y0, y1))
    X0, X1 = sx0, sx1
    AD.rectangle([X0, y0, X1 - 1, y1 - 1], fill=(26, 28, 31))
    AD.rectangle([X0, y0, X1 - 1, y0 + 2], fill=(60, 64, 70))
    AD.rectangle([X0, y1 - 3, X1 - 1, y1 - 1], fill=(10, 11, 12))
    # rack ears
    for ex in (X0, X1 - 26):
        AD.rectangle([ex, y0 + 3, ex + 25, y1 - 4], fill=(40, 43, 48))
        cy = (y0 + y1) // 2
        AD.ellipse([ex + 8, cy - 5, ex + 18, cy + 5], fill=(18, 19, 21), outline=(90, 94, 100))
    if kind == 'compute':
        n = 10; bw = (X1 - X0 - 52 - 90) / n
        for b in range(n):
            x = X0 + 30 + b * bw
            AD.rectangle([x, y0 + 10, x + bw - 4, y1 - 12], fill=(44, 47, 52), outline=(12, 13, 15), width=2)
            AD.rectangle([x + 4, y0 + 16, x + bw - 8, y0 + 22], fill=(70, 74, 80))
            AD.line([(x + 4, y1 - 22), (x + bw - 8, y1 - 22)], fill=(20, 22, 24), width=2)
            if rng.random() < 0.85:
                ED.rectangle([x + bw - 12, y1 - 20, x + bw - 8, y1 - 16], fill=(70, 255, 120))
    elif kind == 'storage':
        n = 12; bw = (X1 - X0 - 52 - 90) / n
        for b in range(n):
            x = X0 + 30 + b * bw
            AD.rectangle([x, y0 + 8, x + bw - 3, y1 - 8], fill=(36, 38, 42), outline=(10, 11, 12), width=2)
            for yy in range(y0 + 14, y1 - 14, 6):
                AD.line([(x + 3, yy), (x + bw - 6, yy)], fill=(52, 55, 60))
            if rng.random() < 0.9:
                ED.rectangle([x + 3, y1 - 14, x + 7, y1 - 11], fill=(70, 255, 120))
    elif kind == 'switch':
        for row in range(2):
            for p in range(24):
                x = X0 + 32 + p * 14.5
                yy = y0 + 14 + row * 48
                AD.rectangle([x, yy, x + 11, yy + 36], fill=(8, 9, 10), outline=(70, 74, 80))
                if rng.random() < 0.8:
                    ED.rectangle([x + 2, yy + 30, x + 5, yy + 34], fill=(70, 255, 120) if rng.random() < 0.8 else (255, 180, 50))
    elif kind == 'blank':
        AD.rectangle([X0 + 28, y0 + 6, X1 - 28, y1 - 6], fill=(30, 32, 36))
        for yy in range(y0 + 14, y1 - 10, 8):
            AD.line([(X0 + 40, yy), (X1 - 40, yy)], fill=(22, 24, 27), width=2)
    # status LEDs + power button on right
    if kind != 'blank':
        px = X1 - 84
        cy = (y0 + y1) // 2
        AD.ellipse([px, cy - 9, px + 18, cy + 9], fill=(50, 54, 60), outline=(100, 104, 110))
        ED.ellipse([px + 5, cy - 4, px + 13, cy + 4], fill=(80, 200, 255))
        for k, col in enumerate([(70, 255, 120), (255, 180, 50), (70, 255, 120)]):
            yy = y0 + 18 + k * 30
            AD.ellipse([px + 34, yy, px + 46, yy + 12], fill=(16, 17, 19))
            if not (k == 1 and rng.random() < 0.6):
                ED.ellipse([px + 35, yy + 1, px + 45, yy + 11], fill=col)
        AD.text((X0 + 34, y1 - 16), 'KUROGANE', font=ImageFont.truetype(FONT, 9), fill=(120, 124, 130))

# label plate
lx0, ly0, lx1, ly1 = REG['label']
AD.rectangle([lx0, ly0, lx1 - 1, ly1 - 1], fill=(18, 20, 24))
AD.rectangle([lx0 + 4, ly0 + 4, lx1 - 5, ly1 - 5], outline=(255, 208, 101), width=3)
f = ImageFont.truetype(FONT, 62)
AD.text((lx0 + 40, ly0 + 14), 'KUROGANE', font=f, fill=(255, 208, 101))
AD.text((lx0 + 360, ly0 + 44), '42U', font=ImageFont.truetype(MONO, 40), fill=(76, 201, 240))

alb = np.asarray(A).astype(np.float32) / 255
emi = np.asarray(E).astype(np.float32) / 255
# server normal: subtle panel lines
Image.fromarray(np.clip(alb * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'rack_albedo.png'), optimize=True)
Image.fromarray(np.clip(nrm * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'rack_normal.png'), optimize=True)
Image.fromarray(np.clip(mr * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'rack_orm.png'), optimize=True)
Image.fromarray(np.clip(emi * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'rack_emissive.png'), optimize=True)

# ---- perforated door texture (1024x2048), alpha mask for hex holes, plus normal from holes
DW, DH = 1024, 2048
door_rgb = np.zeros((DH, DW, 3), np.float32)
src = paint[:DH, :DW] if paint.shape[0] >= DH else paint
dpaint = np.array([0.10, 0.108, 0.12]) * (0.75 + 0.5 * grey[:DH, :DW]) + scratch[:DH, :DW] * 0.22
door_rgb[...] = dpaint
alpha = np.ones((DH, DW), np.float32)
dn = nor[:DH, :DW].copy()
yy, xx = np.mgrid[0:DH, 0:DW]
pitch = 22
row = yy // (pitch * 0.866)
offx = np.where(row % 2 == 0, 0, pitch / 2)
cx = ((xx - offx + pitch / 2) % pitch) - pitch / 2
cy = ((yy + pitch * 0.433) % (pitch * 0.866)) - pitch * 0.433
dist = np.sqrt(cx ** 2 + cy ** 2)
hole = dist < 6.2
margin = (xx < 70) | (xx > DW - 70) | (yy < 70) | (yy > DH - 70)
hole &= ~margin
alpha[hole] = 0.0
# soft edge
edge = (dist >= 6.2) & (dist < 7.4) & ~margin
alpha[edge] = np.clip((dist[edge] - 6.2) / 1.2, 0, 1)
rim = (dist >= 6.2) & (dist < 8.6) & ~margin
door_rgb[rim] *= 1.35
# normal: holes dip
nx = dn[..., 0] * 2 - 1; ny = dn[..., 1] * 2 - 1
inside = (dist < 8.6) & ~margin
nx[inside] += (cx[inside] / 8.6) * 0.6
ny[inside] -= (cy[inside] / 8.6) * 0.6
dn = np.stack([nx * 0.5 + 0.5, ny * 0.5 + 0.5, np.ones_like(nx)], 2)
door = np.dstack([door_rgb, alpha])
Image.fromarray(np.clip(door * 255, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(TEX, 'door_perf_albedo.png'), optimize=True)
Image.fromarray(np.clip(dn * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'door_perf_normal.png'), optimize=True)
dorm = np.zeros((DH, DW, 3), np.float32); dorm[..., 0] = 1; dorm[..., 1] = np.clip(rough[:DH, :DW] * 0.9 + 0.08, 0, 1); dorm[..., 2] = 0.3
Image.fromarray(np.clip(dorm * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'door_perf_orm.png'), optimize=True)
json.dump({'REG': REG, 'slots': server_slots}, open(os.path.join(HERE, 'atlas_layout.json'), 'w'))
print('textures ok')
