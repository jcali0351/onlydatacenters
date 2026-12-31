#!/usr/bin/env python3
"""
Renders concept sheets (Front, Side, 3/4 views + palette swatches + specs)
and standalone PNG preview renders directly from the actual 3D Three.js blockout
geometry exported in _render_data.json.
Uses only Python stdlib + numpy + PIL. All PNGs are <= 1024px.
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
LANE_DIR = os.path.dirname(SCRIPT_DIR)
CONCEPTS_DIR = os.path.join(LANE_DIR, "concepts")
PREVIEWS_DIR = os.path.join(LANE_DIR, "previews")

def load_font(size, bold=False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

FONT_TITLE = load_font(21, bold=True)
FONT_SUB = load_font(12, bold=False)
FONT_LABEL = load_font(12, bold=True)
FONT_SMALL = load_font(10, bold=False)
FONT_TINY = load_font(9, bold=False)

def normalize(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else v

def make_camera(eye, target, up=(0.0, 1.0, 0.0)):
    eye = np.array(eye, dtype=np.float64)
    target = np.array(target, dtype=np.float64)
    up = np.array(up, dtype=np.float64)
    fwd = normalize(target - eye)
    right = normalize(np.cross(fwd, up))
    cam_up = np.cross(right, fwd)
    return eye, right, cam_up, fwd

def render_tris(tris, width, height, eye, target, ortho=True, bg=(34, 46, 62), grid_y=0.0, draw_grid=True, fov_deg=34.0, pad=1.22):
    """Fast vectorized numpy z-buffer triangle rasterizer with key+fill+rim lighting."""
    img = np.zeros((height, width, 3), dtype=np.uint8)
    grad = np.linspace(0, 1, height, dtype=np.float32)[:, None, None]
    top_c = np.array(bg, dtype=np.float32)
    bot_c = np.clip(top_c * 0.62, 0, 255)
    img[:] = (top_c * (1 - grad) + bot_c * grad).astype(np.uint8)

    zbuf = np.full((height, width), np.inf, dtype=np.float32)
    eye_v, right, cam_up, fwd = make_camera(eye, target)

    v0 = np.array([t[0] for t in tris], dtype=np.float64)
    v1 = np.array([t[1] for t in tris], dtype=np.float64)
    v2 = np.array([t[2] for t in tris], dtype=np.float64)
    cols = np.array([t[3] for t in tris], dtype=np.float32)
    emis = np.array([t[4] for t in tris], dtype=np.float32)

    def to_cam(pts):
        d = pts - eye_v
        return d @ right, d @ cam_up, d @ fwd

    x0, y0, z0 = to_cam(v0)
    x1, y1, z1 = to_cam(v1)
    x2, y2, z2 = to_cam(v2)

    if ortho:
        all_x = np.concatenate([x0, x1, x2])
        all_y = np.concatenate([y0, y1, y2])
        cx_mid = 0.5 * (all_x.min() + all_x.max())
        cy_mid = 0.5 * (all_y.min() + all_y.max())
        span_x = max(0.2, (all_x.max() - all_x.min()) * pad)
        span_y = max(0.2, (all_y.max() - all_y.min()) * pad)
        scale = min(width / span_x, height / span_y)

        sx0 = (x0 - cx_mid) * scale + width * 0.5
        sy0 = height * 0.5 - (y0 - cy_mid) * scale
        sx1 = (x1 - cx_mid) * scale + width * 0.5
        sy1 = height * 0.5 - (y1 - cy_mid) * scale
        sx2 = (x2 - cx_mid) * scale + width * 0.5
        sy2 = height * 0.5 - (y2 - cy_mid) * scale

        def project_pt(pt):
            d = np.array(pt, dtype=np.float64) - eye_v
            px = (d @ right - cx_mid) * scale + width * 0.5
            py = height * 0.5 - (d @ cam_up - cy_mid) * scale
            return float(px), float(py)
    else:
        f = 0.5 * height / math.tan(math.radians(fov_deg * 0.5))
        sx0 = (x0 / np.maximum(z0, 0.1)) * f + width * 0.5
        sy0 = height * 0.5 - (y0 / np.maximum(z0, 0.1)) * f
        sx1 = (x1 / np.maximum(z1, 0.1)) * f + width * 0.5
        sy1 = height * 0.5 - (y1 / np.maximum(z1, 0.1)) * f
        sx2 = (x2 / np.maximum(z2, 0.1)) * f + width * 0.5
        sy2 = height * 0.5 - (y2 / np.maximum(z2, 0.1)) * f

        def project_pt(pt):
            d = np.array(pt, dtype=np.float64) - eye_v
            pz = max(0.1, float(d @ fwd))
            px = (float(d @ right) / pz) * f + width * 0.5
            py = height * 0.5 - (float(d @ cam_up) / pz) * f
            return float(px), float(py)

    pil_bg = Image.fromarray(img, "RGB")
    if draw_grid:
        gdraw = ImageDraw.Draw(pil_bg)
        for i in range(-6, 7):
            p1 = project_pt([i * 0.5, grid_y, -3.5])
            p2 = project_pt([i * 0.5, grid_y, 3.5])
            gdraw.line([p1, p2], fill=(48, 63, 82), width=1)
            p3 = project_pt([-3.5, grid_y, i * 0.5])
            p4 = project_pt([3.5, grid_y, i * 0.5])
            gdraw.line([p3, p4], fill=(48, 63, 82), width=1)
        img = np.array(pil_bg)

    key_dir = normalize(np.array([0.55, 0.80, 0.55]))
    fill_dir = normalize(np.array([-0.68, 0.40, 0.35]))
    rim_dir = normalize(np.array([-0.25, 0.55, -0.78]))

    normals = np.cross(v1 - v0, v2 - v0)
    norms_len = np.linalg.norm(normals, axis=1, keepdims=True)
    valid = norms_len[:, 0] > 1e-10
    normals = np.where(norms_len > 1e-10, normals / np.maximum(norms_len, 1e-10), 0.0)

    ndotl_key = np.maximum(0.0, normals @ key_dir)
    ndotl_fill = np.maximum(0.0, normals @ fill_dir)
    ndotl_rim = np.maximum(0.0, normals @ rim_dir)
    area = (sx1 - sx0) * (sy2 - sy0) - (sx2 - sx0) * (sy1 - sy0)

    # Studio lift so dark graphite/slate steel reads crisply
    shade = 0.40 + 0.65 * ndotl_key + 0.28 * ndotl_fill + 0.20 * ndotl_rim
    shade = np.where(emis > 0.5, 1.22, shade)
    lit_cols = np.clip(cols * shade[:, None] + np.where(emis[:, None] > 0.5, 12.0, 6.0), 0, 255).astype(np.uint8)

    for i in range(len(tris)):
        if not valid[i]:
            continue
        a = area[i]
        if abs(a) < 0.25 or a > 0:
            continue
        ax, ay, az = sx0[i], sy0[i], z0[i]
        bx, by, bz = sx1[i], sy1[i], z1[i]
        cx, cy, cz = sx2[i], sy2[i], z2[i]

        min_x = max(0, int(math.floor(min(ax, bx, cx))))
        max_x = min(width - 1, int(math.ceil(max(ax, bx, cx))))
        min_y = max(0, int(math.floor(min(ay, by, cy))))
        max_y = min(height - 1, int(math.ceil(max(ay, by, cy))))
        if min_x > max_x or min_y > max_y:
            continue

        xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
        ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
        gx, gy = np.meshgrid(xs, ys)

        inv_a = 1.0 / a
        w0 = ((bx - gx) * (cy - gy) - (cx - gx) * (by - gy)) * inv_a
        w1 = ((cx - gx) * (ay - gy) - (ax - gx) * (cy - gy)) * inv_a
        w2 = 1.0 - w0 - w1

        mask = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(mask):
            continue

        zz = w0 * az + w1 * bz + w2 * cz
        sub_z = zbuf[min_y:max_y + 1, min_x:max_x + 1]
        upd = mask & (zz < sub_z)
        if np.any(upd):
            sub_z[upd] = zz[upd]
            sub_img = img[min_y:max_y + 1, min_x:max_x + 1]
            sub_img[upd] = lit_cols[i]

    return Image.fromarray(img, "RGB"), project_pt

def hex_to_rgb(hex_int):
    return ((hex_int >> 16) & 255, (hex_int >> 8) & 255, hex_int & 255)

def hex_str(hex_int):
    return f"#{hex_int:06X}"

def render_concept_sheet(asset):
    W, H = 1024, 768
    sheet = Image.new("RGB", (W, H), (12, 18, 27))
    draw = ImageDraw.Draw(sheet)

    meta = asset["meta"]
    tris = asset["tris"]
    bmin = np.array(asset["bboxMin"])
    bmax = np.array(asset["bboxMax"])
    center = 0.5 * (bmin + bmax)
    dims = bmax - bmin
    radius = max(0.5, float(np.linalg.norm(dims)) * 0.5)

    # Header bar (clean, zero text overlap)
    draw.rectangle([0, 0, W, 68], fill=(17, 25, 38))
    draw.line([0, 68, W, 68], fill=(41, 211, 232), width=2)
    draw.text((20, 11), f"{meta['name']}  —  {meta['role']}", fill=(242, 247, 252), font=FONT_TITLE)
    lod1_pct = (asset["triLod1"] / asset["triLod0"]) * 100.0
    sub = (
        f"ID: {meta['id']}  |  {meta['category'].upper()}  |  "
        f"{dims[0]:.2f}×{dims[1]:.2f}×{dims[2]:.2f}m  |  "
        f"LOD0: {asset['triLod0']} tris  |  LOD1: {asset['triLod1']} tris ({lod1_pct:.1f}%)  |  "
        f"Pivots: {len(meta['pivots'])}"
    )
    draw.text((20, 42), sub, fill=(162, 182, 204), font=FONT_SUB)
    draw.text((W - 214, 14), "TOTAL DEMOLITION · LANE 4", fill=(232, 156, 36), font=FONT_LABEL)
    draw.text((W - 156, 44), "1U = 1M · ORIGINAL", fill=(120, 144, 168), font=FONT_SMALL)

    dist = radius * 3.05
    vp_34_eye = center + np.array([dist * 0.72, dist * 0.42, dist * 0.76])
    vp_34, _ = render_tris(tris, 544, 476, vp_34_eye, center, ortho=False, bg=(34, 46, 62), draw_grid=True, fov_deg=32.0)

    vp_front_eye = center + np.array([0.0, 0.0, dist])
    vp_front, _ = render_tris(tris, 432, 232, vp_front_eye, center, ortho=True, bg=(28, 39, 53), draw_grid=False, pad=1.26)

    vp_side_eye = center + np.array([dist, 0.0, 0.0])
    vp_side, _ = render_tris(tris, 432, 232, vp_side_eye, center, ortho=True, bg=(28, 39, 53), draw_grid=False, pad=1.26)

    def place_vp(im, x, y, label):
        sheet.paste(im, (x, y))
        draw.rectangle([x, y, x + im.width - 1, y + im.height - 1], outline=(58, 78, 102), width=1)
        draw.rectangle([x + 1, y + 1, x + 168, y + 23], fill=(12, 18, 27))
        draw.text((x + 8, y + 5), label, fill=(41, 211, 232), font=FONT_LABEL)

    place_vp(vp_34, 18, 84, "3/4 PERSPECTIVE VIEW")
    place_vp(vp_front, 574, 84, "FRONT ORTHO (+Z)")
    place_vp(vp_side, 574, 328, "SIDE ORTHO (+X)")

    # Palette Swatch Row
    draw.rectangle([18, 576, W - 18, 672], fill=(17, 25, 38), outline=(58, 78, 102), width=1)
    draw.text((28, 584), "SHARED INDUSTRIAL PALETTE SWATCHES (opts.colors overridable)", fill=(232, 156, 36), font=FONT_LABEL)
    pal_keys = [
        ("primary", "Primary Armor"),
        ("secondary", "Slate Steel"),
        ("dark", "Graphite"),
        ("metal", "Titanium"),
        ("accent", "Optic Cyan"),
        ("alert", "Beacon Alert"),
        ("glass", "Canopy Glass"),
        ("stripe", "Hazard")
    ]
    sw_x = 28
    sw_w = 114
    for key, lbl in pal_keys:
        c_int = asset["palette"][key]
        rgb = hex_to_rgb(c_int)
        draw.rectangle([sw_x, 606, sw_x + sw_w - 10, 636], fill=rgb, outline=(92, 110, 134), width=1)
        draw.text((sw_x, 640), lbl, fill=(225, 234, 244), font=FONT_SMALL)
        draw.text((sw_x, 653), hex_str(c_int), fill=(144, 164, 186), font=FONT_TINY)
        sw_x += sw_w + 5

    # Pivot Hierarchy Footer
    draw.rectangle([18, 684, W - 18, 752], fill=(17, 25, 38), outline=(58, 78, 102), width=1)
    draw.text((28, 692), "RIG-READY NAMED JOINT PIVOTS (Antigravity):", fill=(41, 211, 232), font=FONT_LABEL)
    piv_str = "  ·  ".join(meta["pivots"])
    if len(piv_str) > 120:
        mid = len(meta["pivots"]) // 2
        draw.text((28, 712), "  ·  ".join(meta["pivots"][:mid]), fill=(214, 226, 240), font=FONT_SMALL)
        draw.text((28, 728), "  ·  ".join(meta["pivots"][mid:]), fill=(214, 226, 240), font=FONT_SMALL)
    else:
        draw.text((28, 716), piv_str, fill=(214, 226, 240), font=FONT_SMALL)

    out_path = os.path.join(CONCEPTS_DIR, f"{meta['id']}-sheet.png")
    sheet.save(out_path, "PNG")
    return out_path

def render_preview(asset):
    W, H = 768, 576
    meta = asset["meta"]
    tris = asset["tris"]
    bmin = np.array(asset["bboxMin"])
    bmax = np.array(asset["bboxMax"])
    center = 0.5 * (bmin + bmax)
    dims = bmax - bmin
    radius = max(0.5, float(np.linalg.norm(dims)) * 0.5)
    dist = radius * 2.95

    eye = center + np.array([dist * 0.74, dist * 0.40, dist * 0.76])
    im, proj = render_tris(tris, W, H, eye, center, ortho=False, bg=(34, 46, 62), draw_grid=True, fov_deg=32.0)
    draw = ImageDraw.Draw(im)

    for pname, ppos in asset["pivots"].items():
        px, py = proj(ppos)
        if 8 <= px <= W - 8 and 8 <= py <= H - 56:
            draw.ellipse([px - 3, py - 3, px + 3, py + 3], fill=(41, 211, 232), outline=(10, 15, 22))

    draw.rectangle([0, H - 48, W, H], fill=(12, 18, 27))
    draw.line([0, H - 48, W, H - 48], fill=(232, 156, 36), width=2)
    draw.text((16, H - 40), f"{meta['name']}  ({meta['role']})", fill=(242, 247, 252), font=FONT_LABEL)
    draw.text((16, H - 22), f"LOD0: {asset['triLod0']} tris  |  LOD1: {asset['triLod1']} tris  |  {len(meta['pivots'])} pivots  |  {dims[0]:.1f}×{dims[1]:.1f}×{dims[2]:.1f}m", fill=(162, 182, 204), font=FONT_SMALL)

    out_path = os.path.join(PREVIEWS_DIR, f"{meta['id']}-preview.png")
    im.save(out_path, "PNG")
    return out_path

def render_fleet_lineup(assets):
    """All 6 assets side-by-side at true 1:1 relative scale (1 unit = 1 meter)."""
    W, H = 1024, 576
    combined_tris = []
    x_cursor = 0.0
    centers = []
    for a in assets:
        bmin = np.array(a["bboxMin"])
        bmax = np.array(a["bboxMax"])
        w = bmax[0] - bmin[0]
        cx = x_cursor + w * 0.5
        offset = np.array([cx, 0.0, 0.0])
        for t in a["tris"]:
            combined_tris.append([
                (np.array(t[0]) + offset).tolist(),
                (np.array(t[1]) + offset).tolist(),
                (np.array(t[2]) + offset).tolist(),
                t[3], t[4]
            ])
        centers.append((cx, a["meta"]["name"], a["meta"]["id"]))
        x_cursor += w + 1.05

    total_w = x_cursor - 1.05
    mid_x = total_w * 0.5
    target = np.array([mid_x, 1.10, 0.0])
    # Pulled back so all 6 assets sit comfortably inside frame with margins
    eye = np.array([mid_x + 4.2, 6.2, 25.5])

    im, proj = render_tris(combined_tris, W, H, eye, target, ortho=False, bg=(32, 44, 60), draw_grid=False, fov_deg=30.0)
    draw = ImageDraw.Draw(im)

    draw.rectangle([0, 0, W, 52], fill=(12, 18, 27))
    draw.line([0, 52, W, 52], fill=(41, 211, 232), width=2)
    draw.text((20, 16), "TOTAL DEMOLITION · LANE 4 WAVE 1 FLEET LINEUP (TRUE 1:1 SCALE, 1U = 1M)", fill=(242, 247, 252), font=FONT_LABEL)
    draw.text((W - 210, 16), "3 ROBOTS  +  3 VEHICLES", fill=(232, 156, 36), font=FONT_LABEL)

    # Staggered clean labels along bottom
    for idx, (cx, label, aid) in enumerate(centers):
        px, py = proj([cx, 0.0, 2.8])
        ly = min(H - 36, max(70, int(py) + (18 if idx % 2 == 1 else 2)))
        lx = max(10, min(W - 130, int(px) - 48))
        draw.text((lx, ly), label, fill=(224, 236, 248), font=FONT_SMALL)

    out_path = os.path.join(PREVIEWS_DIR, "fleet-lineup-preview.png")
    im.save(out_path, "PNG")
    return out_path

def main():
    with open(os.path.join(SCRIPT_DIR, "_render_data.json"), "r") as f:
        assets = json.load(f)
    for a in assets:
        p1 = render_concept_sheet(a)
        p2 = render_preview(a)
        print("Rendered:", os.path.relpath(p1, LANE_DIR), "|", os.path.relpath(p2, LANE_DIR))
    p3 = render_fleet_lineup(assets)
    print("Rendered:", os.path.relpath(p3, LANE_DIR))

if __name__ == "__main__":
    main()
