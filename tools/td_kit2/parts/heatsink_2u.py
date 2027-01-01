"""KIT-002 · an air-cooled processor heat sink of the 2U class, with its four spring screws.

Its own frame: x across the air stream, d along it (the air comes in at -d and leaves at +d), z up from the top of the main board;
the origin is the middle of its footprint on the board. A generic pattern on purpose: every number sits inside the range of the
real parts found, and it matches none of them.
"""
import math
from ..labels import Sheet, WHITE, INK, BLUE

KEY = "heatsink-2u"
W, D, TOP = 100.0, 110.0, 60.0
SPEC = {
    "file": "kit2-heatsink-2u", "root": "kit2_heatsink_2u", "kind": "heatsink", "standard": "generic 2U",
    "origin": "the mount anchor: the middle of its footprint, on the top of the main board",
    "width": W, "depth": D, "height": TOP,
    "base": 4.5, "base_under": 6.0,                       # the base plate, and how far its underside stands above the board
    "fins": 57, "fin": 0.3, "fin_pitch": 1.5, "fin_height": 49.5,
    "pipes": 4, "pipe": 6.0,
    "screws": [80.0, 94.0],                               # the pattern of the four spring screws, across and along
    "patch": [72.0, 50.0],                                # the flat that meets the processor
    "airflow": "along d, front to back",
    "mass_g": 560,
    "mount": "four captive spring screws into the socket's frame",
    "budget": [11000, 2600, 400],
    "notes": "Fin thickness, pitch, base thickness and the contact patch are from makers' sheets. The footprint, the screw pattern, the pipe diameter and the socket stand-in under the base are choices. "
             "The pipes cross the fins and turn back at one side, so the fins stop 14 mm short of that side.",
    "sources": {
        "makers": "three makers' drawings of 2U passive heat sinks: 118 to 127 long, 78 to 98 wide, 64 high, base 4.5, fins 0.3 at 1.5 to 1.6, three to five pipes",
        "detail": "review/game-asset-fidelity-003/inventory/standards-memory-cooling.md, part 2",
    },
}


def pictures():
    s = Sheet("heatsink", 512, 256); lab = s.area(60, 26, px_mm=8.0); lab.fill(WHITE).frame(0.6, 0.6, 59.4, 25.4, INK, 0.35)
    lab.text(2.4, 19.6, "AIRFLOW", 3.4).rect(26.0, 20.2, 40.0, 21.8, BLUE).tris([[(40.0, 18.4), (46.5, 21.0), (40.0, 23.6)]], BLUE)
    lab.text(2.4, 14.4, "TIGHTEN IN ORDER  1 - 2 - 3 - 4", 2.3).text(2.4, 10.6, "LOOSEN IN ORDER  4 - 3 - 2 - 1", 2.3)
    lab.text(2.4, 6.6, "ODC MATRIX  K2-H2U   560 g", 2.0).barcode(2.4, 1.8, 30, 3.2, seed=72).matrix(48.0, 2.0, 9.5, n=14, seed=9)
    lab.warning(48.5, 13.0, 8.0, "hot")
    global _LABEL; _LABEL = lab; return {"heatsink": s}


_LABEL = None


def build(p):
    S = SPEC; hw, hd = W / 2, D / 2; zb = S["base_under"]; zt = zb + S["base"]; ft = S["fin"]; pitch = S["fin_pitch"]
    pocket_d = hd - 16.0                                  # the corner pockets reach this far in along d
    # ---- what it sits on: a dark socket frame with a bright steel edge, and the processor's lid
    p.box("plastic", -45, 45, -52, 52, 0, zb - 0.6, bevel=p.bevel(0.3))
    if p.upto(1): p.plate("steel", "z", zb - 0.6, 0.45, (-46, 46), (-53, 53), rects=[(-40, 40, -47, 47)])
    p.box("nickel", -S["patch"][0] / 2, S["patch"][0] / 2, -S["patch"][1] / 2, S["patch"][1] / 2, 0.4, zb)
    # ---- the base plate
    p.box("nickel", -hw, hw, -hd, hd, zb, zt, bevel=p.bevel(0.4, 0.4))
    # ---- the fins: thin plates along the air stream, each folded over at the top to meet the next
    x_first = -hw + 0.35; n = S["fins"]; x_last = x_first + (n - 1) * pitch; stack_end = x_last + ft
    fh = TOP - zt
    if p.lod == 0:
        for i in range(n):
            x = x_first + i * pitch; short = x < -35.0; d0, d1 = (-pocket_d, pocket_d) if short else (-hd, hd)
            if i == n - 1: p.box("alu", x, x + ft, d0, d1, zt, TOP); continue
            prof = [(zt, x), (zt, x + ft), (TOP - ft, x + ft), (TOP - ft, x + pitch - 0.05), (TOP, x + pitch - 0.05), (TOP, x)]
            with p.frame((0, d0, 0), "d"): p.prism("alu", prof, 0, d1 - d0)
        for d in (-35.0, 0.0, 35.0): p.box("alu", x_first + 0.6, stack_end - 0.6, d - 0.7, d + 0.7, TOP - 0.1, TOP + 0.22)      # lock lines across the folded tops
    elif p.lod == 1:
        for i in range(0, n, 4):
            x = x_first + i * pitch; short = x < -35.0; d0, d1 = (-pocket_d, pocket_d) if short else (-hd, hd)
            p.box("alu", x, x + 1.2, d0, d1, zt, TOP - 0.4)
        xs = x_first + 10 * pitch
        p.box("alu", x_first, xs, -pocket_d, pocket_d, TOP - 0.4, TOP); p.box("alu", xs, stack_end, -hd, hd, TOP - 0.4, TOP)
        p.box("vent", x_first + 0.3, xs, -pocket_d + 0.3, pocket_d - 0.3, zt + 0.06, TOP - 0.5); p.box("vent", xs, stack_end - 0.3, -hd + 0.3, hd - 0.3, zt + 0.06, TOP - 0.5)
    else:
        xs = x_first + 10 * pitch
        p.box("alu", x_first, xs, -pocket_d, pocket_d, zt, TOP); p.box("alu", xs, stack_end, -hd, hd, zt, TOP, front="vent", rear="vent")
    # ---- heat pipes: across the fins near the top, round the open side in a U, and back along the base
    r = S["pipe"] / 2; up, low = zt + 30.0, zt + r; xa = 38.0; ra = 8.8
    for k, d in enumerate((-30.0, -10.0, 10.0, 30.0)):
        if p.upto(1):
            steps = p.seg(6, 3, 0)
            arc = lambda cz, a0, a1: [(xa + ra * math.cos(math.radians(a0 + (a1 - a0) * i / steps)), d, cz + ra * math.sin(math.radians(a0 + (a1 - a0) * i / steps))) for i in range(steps + 1)]
            path = [(-hw + 0.6, d, up), (-hw + 2.2, d, up), (-hw + 6.0, d, up)] + arc(up - ra, 90, 0) + arc(low + ra, 0, -90) + [(-hw + 12.0, d, low)]
            radii = [0.9, 2.3, r] + [r] * (2 * steps + 2) + [r]
            p.sweep("copper", path, r, p.seg(12, 6, 4), radii=radii)
        else: p.box("copper", xa - 2, xa + ra + r, d - r, d + r, zt, up + r)
    # ---- four captive spring screws in the corner pockets
    sx, sd = S["screws"][0] / 2, S["screws"][1] / 2
    for i, (ax, ad) in enumerate(((-1, -1), (1, 1), (1, -1), (-1, 1))):
        c = (ax * sx, ad * sd)
        if p.lod == 0:
            p.cyl("steel", (c[0], c[1], zt), "z", 4.3, 0.6, 16)
            p.cyl("steel_dark", (c[0], c[1], zt + 0.6), "z", 1.6, 10.2, 8)
            turns, per = 4.5, 10; coil = [(c[0] + 3.0 * math.cos(2 * math.pi * j / per), c[1] + 3.0 * math.sin(2 * math.pi * j / per), zt + 1.1 + 9.0 * j / (turns * per)) for j in range(int(turns * per) + 1)]
            p.sweep("steel", coil, 0.5, 5)
            p.cyl("steel", (c[0], c[1], zt + 10.6), "z", 4.0, 2.8, 16, bevel=0.5)
            p.cyl("vent", (c[0], c[1], zt + 13.35), "z", 1.7, 0.1, 6)
        elif p.lod == 1:
            p.cyl("steel", (c[0], c[1], zt), "z", 3.4, 10.6, 8); p.cyl("steel", (c[0], c[1], zt + 10.6), "z", 4.0, 2.8, 8)
        else: p.cyl("steel", (c[0], c[1], zt), "z", 3.8, 13.4, 6)
        p.anchor("screw%d" % (i + 1), c[0], c[1], 0, out="-z")
    if p.upto(1) and _LABEL: p.label("heatsink", "z", TOP + (0.22 if p.lod == 0 else 0.0), (-28, 32), (-31, -5), _LABEL.uv, facing=1)
    p.anchor("mount", 0, 0, 0)
