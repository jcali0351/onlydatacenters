#!/usr/bin/env python3
"""
Creates 1024x1024 PBR painted-metal, dark-armor, and rubber-track diffuse maps
by compositing CC0 Poly Haven metal_plate_02 and rusty_metal_02 detail maps
with industrial ODC amber/slate paint, subtle edge wear, grime, and original
fictional ODC-DZ80 stencil markings. No real brands or logos.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TEX = os.path.dirname(os.path.abspath(__file__)) + "/../textures"

metal_diff = np.array(Image.open(f"{TEX}/metal_plate_02_diff_1k.jpg").convert("RGB"), dtype=np.float32) / 255.0
rust_diff = np.array(Image.open(f"{TEX}/rusty_metal_02_diff_1k.jpg").convert("RGB"), dtype=np.float32) / 255.0
metal_arm = np.array(Image.open(f"{TEX}/metal_plate_02_arm_1k.jpg").convert("RGB"), dtype=np.float32) / 255.0

# Extract high-frequency micro-grain from Poly Haven metal_plate_02
gray = metal_diff.mean(axis=2, keepdims=True)
grain = gray / max(1e-4, float(gray.mean()))
rust_gray = rust_diff.mean(axis=2, keepdims=True)

# 1. Painted Industrial Amber Metal (ODC heavy machinery ochre-amber with grime & micro-scratches)
base_amber = np.array([0.84, 0.54, 0.10], dtype=np.float32)
grime_col = np.array([0.22, 0.17, 0.12], dtype=np.float32)
# Subtle mottled grime mask from Poly Haven rusty_metal_02
grime_mask = np.clip((0.52 - rust_gray) * 1.4, 0.0, 0.42)
amber = base_amber * (0.76 + 0.30 * grain)
amber = amber * (1.0 - grime_mask) + grime_col * grime_mask
# Subtle panel seam grid & bolt wear
im_amber = Image.fromarray(np.clip(amber * 255, 0, 255).astype(np.uint8), "RGB")
d = ImageDraw.Draw(im_amber)
for y in (0, 512):
    d.line([(0, y + 2), (1024, y + 2)], fill=(75, 48, 18), width=3)
    d.line([(0, y + 5), (1024, y + 5)], fill=(235, 178, 72), width=1)
for x in (0, 512):
    d.line([(x + 2, 0), (x + 2, 1024)], fill=(75, 48, 18), width=3)
# Subtle rivets along seam
for x in range(32, 1024, 64):
    for y in (16, 496, 528, 1008):
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(95, 62, 22), outline=(228, 168, 65))
im_amber.save(f"{TEX}/odc_amber_paint_diff_1k.jpg", "JPEG", quality=92)

# 2. Dark Gunmetal / Slate Steel Armor (for chassis, roof, fenders, push arms)
base_dark = np.array([0.21, 0.25, 0.29], dtype=np.float32)
dark = base_dark * (0.72 + 0.36 * grain)
dark = dark * (1.0 - grime_mask * 0.7) + grime_col * (grime_mask * 0.7)
im_dark = Image.fromarray(np.clip(dark * 255, 0, 255).astype(np.uint8), "RGB")
d2 = ImageDraw.Draw(im_dark)
for y in (0, 512):
    d2.line([(0, y + 2), (1024, y + 2)], fill=(24, 28, 34), width=3)
    d2.line([(0, y + 5), (1024, y + 5)], fill=(86, 98, 110), width=1)
im_dark.save(f"{TEX}/odc_dark_armor_diff_1k.jpg", "JPEG", quality=92)

# 3. Vulcanized Track Rubber / Muddy Steel (for track shoes & undercarriage)
base_rub = np.array([0.13, 0.13, 0.14], dtype=np.float32)
mud_col = np.array([0.28, 0.22, 0.16], dtype=np.float32)
mud_mask = np.clip((0.55 - rust_gray) * 1.6, 0.0, 0.45)
rub = base_rub * (0.75 + 0.35 * grain) * (1.0 - mud_mask) + mud_col * mud_mask
im_rub = Image.fromarray(np.clip(rub * 255, 0, 255).astype(np.uint8), "RGB")
im_rub.save(f"{TEX}/odc_track_rubber_diff_1k.jpg", "JPEG", quality=92)

# 4. ODC-DZ80 Livery Decal (512x256 RGBA PNG for hood/cab side panels, original fictional)
liv = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
dl = ImageDraw.Draw(liv)
try:
    f_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
    f_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
except Exception:
    f_big = f_sm = ImageFont.load_default()
# Hazard stripe bar
for k in range(-2, 16):
    x0 = k * 42
    dl.polygon([(x0, 210), (x0 + 22, 210), (x0 + 38, 242), (x0 + 16, 242)], fill=(26, 26, 28, 230))
dl.rectangle([16, 18, 496, 198], fill=(24, 29, 36, 225), outline=(235, 165, 36, 240), width=5)
dl.text((40, 40), "ODC · DZ80", font=f_big, fill=(244, 186, 48, 255))
dl.text((42, 114), "BREACHER  //  HEAVY DEMO", font=f_sm, fill=(215, 224, 234, 240))
dl.text((42, 150), "UNIT 04 · 1U=1M · ORIGINAL", font=f_sm, fill=(110, 212, 230, 220))
liv.save(f"{TEX}/odc_dz80_livery.png", "PNG")

print("Generated 4 exemplar PBR/livery textures.")
