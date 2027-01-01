"""KIT-002 · a hot-swap fan module: an 80 x 80 x 38 server fan in a lift-out carrier.

Its own frame: x across, z up from the underside of the carrier, d along the air stream from the carrier's front plane (the air
comes in at the front, past a wire guard, and leaves at the rear past the fixed blades). The fan frame is the industry-common one.
The carrier is each server maker's own and no open standard fixes it, so every carrier number here is a choice.
The impeller is a node of its own, part_rotor, with its pivot on the fan's axis, so it can be turned.
"""
import math
from ..core import Shell, orient, rounded_rect
from ..labels import Sheet, WHITE, INK, BLUE, BLACK

KEY = "fan-8038"
CW, CH, CD = 84.0, 83.0, 46.0          # the carrier
F, FT = 80.0, 38.0                     # the fan's frame
SPEC = {
    "file": "kit2-fan-8038", "root": "kit2_fan_8038", "kind": "fan", "standard": "80 x 80 x 38",
    "origin": "the mount anchor: the middle of the carrier's front edge, on its underside",
    "width": CW, "height": CH, "depth": CD, "over_handle": 86.0,
    "fan": [F, F, FT], "hole_pitch": 71.5, "bore": 77.0, "flange": 4.0,
    "blades": 5, "static_blades": 9, "hub": 46.0,
    "axis": [0.0, 23.0, 41.5],                                # a point on the fan's axis, which runs along d
    "connector": "2 x 3 blind-mate, in the lower rear corner, opening downward",
    "airflow": "along d, front to back",
    "mass_g": 280,
    "mount": "drops into a fan cage; its connector meets a header on the cooling board below",
    "budget": [15000, 4200, 600],
    "notes": "Frame, hole pitch, flange, five swept blades, the large hub and nine fixed blades are from a fan maker's sheets. Carrier size, handle, latch, connector and wire run are choices. "
             "The mounting holes are not drilled: push pins cover them.",
    "sources": {
        "fan": "a fan maker's catalogue pages and technical report for 80 x 80 x 38 fans: frame 80, thickness 38, holes at 71.5, flanges 4, five blades, nine static blades, wire guard of 1.6 wire",
        "signals": "the public four-wire fan specification: ground, 12 V, speed sense, control",
        "detail": "review/game-asset-fidelity-003/inventory/standards-memory-cooling.md, part 3",
    },
}
AX = SPEC["axis"][2]


def pictures():
    s = Sheet("fan", 512, 256); top = s.area(56, 11, px_mm=8.0); top.fill(WHITE)
    top.text(1.6, 3.4, "FAN", 5.2).rect(17.0, 4.6, 33.0, 6.4, BLUE).tris([[(33.0, 2.6), (39.5, 5.5), (33.0, 8.4)]], BLUE).text(54.6, 6.4, "HOT SWAP", 2.3, align="right").text(54.6, 2.6, "12 V  58 W", 2.3, align="right")
    hub = s.area(34, 34, px_mm=4.6); hub.fill((30, 30, 34)); n = 40
    hub.tris([[(17, 17), (17 + 16 * math.cos(2 * math.pi * k / n), 17 + 16 * math.sin(2 * math.pi * k / n)), (17 + 16 * math.cos(2 * math.pi * (k + 1) / n), 17 + 16 * math.sin(2 * math.pi * (k + 1) / n))] for k in range(n)], WHITE)
    hub.text(17, 24.2, "ODC MATRIX", 2.5, align="centre").text(17, 21.2, "K2-F8038", 2.2, align="centre").text(17, 10.6, "DC 12 V  4.8 A", 2.2, align="centre").text(17, 7.6, "18 300 / min", 2.0, align="centre")
    hub.barcode(9.0, 3.4, 16, 2.4, seed=80)
    global _TOP, _HUB; _TOP, _HUB = top, hub; return {"fan": s}


_TOP = _HUB = None


def squircle(half, r, n):
    """n points round a square of that half width with rounded corners, evenly by angle, counter-clockwise from +u."""
    out = []; c = half - r
    for k in range(n):
        a = 2 * math.pi * k / n; ca, sa = math.cos(a), math.sin(a); t = half / max(abs(ca), abs(sa)); x, y = ca * t, sa * t
        if abs(x) > c and abs(y) > c:                     # in a corner: where the ray meets the corner's arc
            cx, cy = math.copysign(c, x), math.copysign(c, y); b = ca * cx + sa * cy; t = b + math.sqrt(max(0.0, b * b - (cx * cx + cy * cy - r * r))); x, y = ca * t, sa * t
        out.append((x, y))
    return out


def vane(p, mat, r0, r1, a0, sweep, span0, span1, t0, t1, thick, nr, nc, camber=0.0):
    """A twisted blade about the frame's Z: from radius r0 to r1, its chord turning from span0 to span1 radians and leaning `sweep`
    radians by the tip, rising from t0 at its leading edge to t1 at its trailing edge."""
    s = Shell(); top, bot = [], []
    for i in range(nr + 1):
        f = i / nr; r = r0 + (r1 - r0) * f; mid = a0 + sweep * f ** 1.4; span = span0 + (span1 - span0) * f; rt, rb = [], []
        for j in range(nc + 1):
            g = j / nc - 0.5; a = mid + span * g; t = (t0 + t1) / 2 + (t1 - t0) * g + camber * (1 - 4 * g * g)
            rt.append(s.vert(r * math.cos(a), r * math.sin(a), t + thick / 2)); rb.append(s.vert(r * math.cos(a), r * math.sin(a), t - thick / 2))
        top.append(rt); bot.append(rb)
    for i in range(nr):
        for j in range(nc):
            s.face([top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]], mat); s.face([bot[i][j], bot[i][j + 1], bot[i + 1][j + 1], bot[i + 1][j]], mat)
        s.face([top[i][0], bot[i][0], bot[i + 1][0], top[i + 1][0]], mat); s.face([top[i][nc], top[i + 1][nc], bot[i + 1][nc], bot[i][nc]], mat)
    for j in range(nc):
        s.face([top[0][j], top[0][j + 1], bot[0][j + 1], bot[0][j]], mat); s.face([top[nr][j], bot[nr][j], bot[nr][j + 1], top[nr][j + 1]], mat)
    return p.commit(orient(s))


def torus(p, mat, c, axis, R, r, segs, ring=6):
    p.revolve(mat, [(R + r * math.cos(2 * math.pi * k / ring), r * math.sin(2 * math.pi * k / ring)) for k in range(ring)], segs, c, axis, closed_profile=True)


def build(p):
    S = SPEC; hw = CW / 2; f0 = 4.0; f1 = f0 + FT; fl = S["flange"]; bore = S["bore"] / 2; hp = S["hole_pitch"] / 2
    ax = (0, 0, AX)
    # ---- the carrier: a thin-walled sleeve, open at the front and the rear
    n = p.seg(3, 2, 0)
    with p.frame((0, 0, CH / 2), "d"):
        p.ring("plastic_grey", rounded_rect(-CH / 2, CH / 2, -hw, hw, 2.0, n) if n else [(-CH / 2, -hw), (CH / 2, -hw), (CH / 2, hw), (-CH / 2, hw)],
               rounded_rect(-CH / 2 + 1.5, CH / 2 - 1.5, -hw + 1.5, hw - 1.5, 0.8, n) if n else [(-CH / 2 + 1.5, -hw + 1.5), (CH / 2 - 1.5, -hw + 1.5), (CH / 2 - 1.5, hw - 1.5), (-CH / 2 + 1.5, hw - 1.5)], 0, CD)
    # ---- the fan's frame: two flanges with a round bore, a waist between them, and a rib at each corner
    if p.upto(1):
        k = p.seg(64, 32, 0); sq = squircle(F / 2, 3.5, k); ci = [(bore * math.cos(2 * math.pi * i / k), bore * math.sin(2 * math.pi * i / k)) for i in range(k)]
        with p.frame(ax, "d"):
            p.ring("plastic", sq, ci, f0, f0 + fl); p.ring("plastic", sq, ci, f1 - fl, f1)
        p.tube("plastic", (0, f0 + fl, AX), "d", F / 2 - 0.25, bore, FT - 2 * fl, k)
        for sx in (-1, 1):
            for sz in (-1, 1): p.box("plastic", sx * 33.6, sx * 39.4, f0 + fl, f1 - fl, AX + sz * 33.6, AX + sz * 39.4)
    else:
        sq = [(-F / 2, -F / 2), (F / 2, -F / 2), (F / 2, F / 2), (-F / 2, F / 2)]; ci = [(bore * math.cos(math.pi / 4 + math.pi * i / 2) * 1.32, bore * math.sin(math.pi / 4 + math.pi * i / 2) * 1.32) for i in range(4)]
        with p.frame(ax, "d"): p.ring("plastic", [sq[(i + 2) % 4] for i in range(4)], ci, f0, f1)
    # ---- the impeller: a large hub and five swept blades
    hub = S["hub"] / 2
    with p.into("part_rotor", pivot=(0, S["axis"][1], AX)):
        p.revolve("plastic", [(hub - 1.6, f0 + 3.0), (hub, f0 + 4.6), (hub, f0 + 23.0)], p.seg(40, 16, 8), (0, 0, AX), "d")
        nb = S["blades"]
        for b in range(nb):
            with p.frame(ax, "d"):
                if p.upto(1): vane(p, "plastic", hub - 0.8, bore - 0.9, 2 * math.pi * b / nb, -0.5, 1.02, 0.78, f0 + 5.5, f0 + 21.5, 1.3, p.seg(5, 2, 1), p.seg(7, 3, 1), camber=1.2)
                else: vane(p, "plastic", hub - 0.8, bore - 0.9, 2 * math.pi * b / nb, -0.5, 1.02, 0.78, f0 + 5.5, f0 + 21.5, 1.3, 1, 1)
        if p.lod == 0:
            for k in range(10):                           # a ring of vent windows in the hub's face, and the vent at its middle
                with p.frame(ax, "d", turn=36 * k): p.box("vent", 11.5, 17.0, -1.7, 1.7, f0 + 2.9, f0 + 3.05)
            p.cyl("vent", (0, f0 + 2.9, AX), "d", 8.5, 0.15, 24)
    # ---- the outlet side: the motor base, nine fixed blades out to the frame, the bearing, a round label
    mb = 23.5
    p.cyl("plastic", (0, f0 + 24.5, AX), "d", mb, f1 - f0 - 24.5 - 0.6, p.seg(40, 16, 8), bevel=p.bevel(0.6))
    if p.upto(1):
        ns = S["static_blades"]
        for b in range(ns):
            with p.frame(ax, "d"): vane(p, "plastic", mb - 0.8, bore + 0.25, 2 * math.pi * b / ns + 0.2, 0.42, 0.30, 0.16, f0 + 26.0, f1 - 1.0, 2.4, p.seg(4, 2, 1), p.seg(3, 1, 1), camber=-0.6)
        if p.lod == 0: p.cyl("steel", (0, f1 - 0.6, AX), "d", 4.2, 0.9, 16, bevel=0.2)
        if _HUB: p.label("fan", "d", f1 - 0.6, (-16, 16), (AX - 16, AX + 16), tuple(_HUB.uv[i] + (1, 1, -1, -1)[i] * (_HUB.uv[2] - _HUB.uv[0]) / 34 for i in range(4)), facing=1, round_n=p.seg(32, 16, 0))
    else:
        for b in range(3):
            with p.frame(ax, "d", turn=60 * b): p.box("plastic", -bore - 0.2, bore + 0.2, -1.6, 1.6, f1 - 9.0 + 0.06 * b, f1 - 1.0 - 0.06 * b)
    # ---- the inlet side: a wire guard with rings to the middle, on four double legs to the corner pins
    gd = 1.5                                              # the plane of the rings, behind the carrier's front plane
    if p.lod == 0:
        for R, segs in ((37.5, 48), (30.0, 40), (22.5, 32), (15.0, 24), (7.5, 16)): torus(p, "steel_dark", (0, gd, AX), "d", R, 0.8, segs)
        for q in range(4):
            with p.frame(ax, "d", turn=45 + 90 * q):
                for off in (-1.5, 1.5): p.sweep("steel_dark", [(7.0, off, gd + 1.55), (38.0, off, gd + 1.55), (46.0, off * 1.9, gd + 1.75)], 0.75, 6)
                torus(p, "steel_dark", (hp * math.sqrt(2), 0, gd + 1.75), "z", 3.0, 0.75, 14)
                p.cyl("rubber", (hp * math.sqrt(2), 0, gd - 0.9), "z", 3.6, 1.9, 14, bevel=0.5); p.cyl("rubber", (hp * math.sqrt(2), 0, f1), "z", 2.7, 1.3, 12, bevel=0.3)
    elif p.lod == 1:
        for R, segs in ((37.5, 24), (22.5, 16), (7.5, 8)): torus(p, "steel_dark", (0, gd, AX), "d", R, 0.9, segs, ring=4)
        for q in range(4):
            with p.frame(ax, "d", turn=45 + 90 * q): p.box("steel_dark", 7.0, 49.5, -0.9, 0.9, gd + 0.9, gd + 2.4)
    # ---- the blind-mate connector in the lower rear corner, and the four wires down to it
    cx0, cx1 = -hw + 2.0, -hw + 12.0
    if p.upto(1):
        p.box("plastic_white", cx0, cx1, f1 + 0.2, CD - 0.2, 0.25, 10.0, bevel=p.bevel(0.25))
        if p.lod == 0:
            for i in range(3):
                for j in range(2): p.box("vent", cx0 + 1.2 + i * 2.8, cx0 + 3.2 + i * 2.8, f1 + 0.55 + j * 1.5, f1 + 1.65 + j * 1.5, 0.2, 0.3)
            for k, mat in enumerate(("rubber", "cable_yellow", "cable_aqua", "cable_blue")):
                x = cx0 + 2.0 + k * 1.75
                p.sweep(mat, [(x, f1 - 0.4, 23.8), (x, f1 + 1.0, 23.6), (x, f1 + 1.9, 22.2), (x, f1 + 1.9, 12.0), (x, f1 + 1.9, 9.9)], 0.6, 6)
            p.box("plastic", cx0 + 0.6, cx1 - 0.6, f1 + 1.0, f1 + 2.9, 15.0, 17.4)
    # ---- on top: the strap handle with its latch tab in the hot-swap colour, a label with the air arrow, a light pipe
    if p.upto(1):
        strap = [(-30, CH), (-24, CH), (-21, CH + 1.4), (21, CH + 1.4), (24, CH), (30, CH), (30, CH + 1.4), (25, CH + 1.4), (22, CH + 2.8), (-22, CH + 2.8), (-25, CH + 1.4), (-30, CH + 1.4)]
        with p.frame((0, 8.0, 0), "d"): p.prism("touch", [(z, x) for x, z in strap], 0, 12.0)
        p.box("touch", 27.0, 41.0, 6.5, 21.5, CH - 0.2, CH + 2.2, bevel=p.bevel(0.4))
        if p.lod == 0:
            for k in range(4): p.box("touch", 30.0 + k * 2.6, 31.2 + k * 2.6, 8.0, 20.0, CH + 2.2, CH + 3.0)
            p.cyl("lens", (-35.5, 14.0, CH - 0.2), "z", 1.8, 0.7, 12, bevel=0.2)
        if _TOP: p.label("fan", "z", CH, (-28, 28), (27.0, 38.0), _TOP.uv, facing=1)
    else: p.box("touch", -30, 41, 8.0, 20.0, CH, CH + 2.6)
    p.anchor("mount", 0, 0, 0)
    p.anchor("plug", (cx0 + cx1) / 2, (f1 + CD) / 2, 0, out="-z")
    p.anchor("axis", 0, S["axis"][1], AX, out="+d")
