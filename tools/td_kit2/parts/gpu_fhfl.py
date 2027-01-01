"""KIT-002 · a full-height, full-length class, double-width accelerator card, cooled by the server's own fans.

It seats where KIT-001's plain card seats: the same origin, the same bracket and finger positions, so kit.js seat() takes it
in the live chassis. Where that differs from makers' drawings it is said below.
"""
from ..core import fillet
from ..labels import Sheet, WHITE, INK

KEY = "gpu-fhfl"
SLOT = 20.32
SPEC = {
    "file": "kit2-gpu-fhfl", "root": "kit2_gpu_fhfl", "kind": "gpu", "standard": "PCIe",
    "origin": "the mount anchor, as KIT-001: centre of its two slots, outer face of its bracket, bottom edge of the board above the contacts",
    "length": 267.0,            # vendor-typical: two makers' passive cards are 266.70 and 267.70 without the bracket
    "height": 111.15,           # PCIe full height, contacts included
    "contacts": 8.25,           # KIT-001's figure for the depth of the edge fingers; not re-checked against the card specification
    "bracket": 120.0, "tab": 11.43, "slots": 2, "pitch": 2 * SLOT, "thickness": 39.0,      # 39.04 is the dual-slot limit
    "bracket_sheet": 0.86, "fingers": [11, 71], "finger_pitch": 1.0,                      # an x16 edge: 11 + 71 contacts a side at 1.0 mm
    "fins": 42, "fin_pitch": 2.0, "fin": 0.3,                                             # choice: read off a maker's end view, not counted exactly
    "power": "one 8-position (2 x 4) header at the far end, upper corner; the plug goes in along the card",
    "mount": "seats in a slot connector and bolts by its bracket to the rear panel",
    "budget": [14000, 3200, 400],
    "notes": "The bracket stands where KIT-001's chassis expects it, 17.4 mm higher on the card than in makers' drawings. Finger position along the card is KIT-001's too.",
    "sources": {
        "outline": "PCI Express card limits as publicly summarised: 111.15 high, 312 full length, 39.04 dual slot, 20.32 pitch, bracket 120",
        "makers": "two makers' drawings of passive 250 W and 300 W cards: length, open-ended shroud, fins along the card, 2 x 4 header at the far end, three extender holes",
        "detail": "review/game-asset-fidelity-003/inventory/standards-liquid-trays-card.md, section 4",
    },
}


def pictures():
    s = Sheet("gpu", 512, 192); lab = s.area(62, 22, px_mm=8.0); lab.fill(WHITE).frame(0.6, 0.6, 61.4, 21.4, INK, 0.35)
    lab.text(2.2, 15.2, "ODC MATRIX", 4.6).text(2.2, 10.6, "ACCELERATOR  K2-A16  300 W", 2.3).text(2.2, 7.4, "PCIe x16   12 V   PASSIVE: NEEDS DUCTED AIR", 1.7)
    lab.barcode(2.2, 1.8, 34, 4.2, seed=16).matrix(48.5, 8.2, 11.2, n=16, seed=61).text(59.8, 2.0, "S/N K2A16 0417", 1.9, align="right").text(47.5, 2.0, "", 1.0)
    global _LABEL; _LABEL = lab; return {"gpu": s}


_LABEL = None


def build(p):
    S = SPEC; L = S["length"]; board = S["height"] - S["contacts"]; half = S["thickness"] / 2; bw = (SLOT + 18.42) / 2; t = S["bracket_sheet"]
    px0, px1 = -17.5, -15.93            # the board, component side looking to +x
    top = board; far = -L
    # ---- bracket: two slots wide, vented, with a bent tab and two tongues
    tab_z = S["bracket"] - 6.0
    if p.lod == 0: p.honeycomb("nickel", "d", 0.0, -t, (-bw, bw), (6.0, tab_z - t), pitch=5.4, web=1.5, rim=2.4)
    elif p.lod == 1:
        p.plate("nickel", "d", 0.0, -t, (-bw, bw), (6.0, tab_z - t), rects=[(-bw + 3, bw - 3, 9.0, tab_z - t - 3)]); p.box("vent", -bw + 2, bw - 2, -0.8, -0.5, 8.0, tab_z - t - 2)
    else: p.box("nickel", -bw, bw, -t, 0, 6.0, tab_z - t)
    if p.upto(1):
        p.plate("nickel", "z", tab_z, -t, (-bw, bw), (-t, S["tab"]), rects=[(c - 2.3, c + 2.3, 5.5, S["tab"] + 1) for c in (-SLOT / 2, SLOT / 2)])
        for c in (-SLOT / 2, SLOT / 2):
            with p.frame((0, -t, 0), "d"): p.prism("nickel", [(6.0, c - 6.5), (-6.0, c - 4.6), (-6.0, c + 4.6), (6.0, c + 6.5)], 0, t)
    else: p.box("nickel", -bw, bw, -t, S["tab"], tab_z - t, tab_z); p.box("nickel", -bw + 4, bw - 4, -t, 0, -6.0, 6.0)
    # ---- the board, its edge fingers and the retention hook
    p.box("pcb", px0, px1, far, -t - 0.6, 0, top)
    f0 = -62.0; groups = []; d = f0
    for n in S["fingers"]: groups.append((d, d - n * S["finger_pitch"] - 0.65)); d -= n * S["finger_pitch"] + 0.65 + 1.9
    for a, b in groups:
        p.box("pcb", px0, px1, b, a, -S["contacts"], 0)
        if p.lod == 0:
            k = 0; q = a - 0.5
            while q - 0.7 > b:
                for x0, x1 in ((px0 - 0.04, px0), (px1, px1 + 0.04)): p.box("gold", x0, x1, q - 0.7, q, -S["contacts"] + 0.5, -1.4)
                q -= S["finger_pitch"]; k += 1
        else:
            for x0, x1 in ((px0 - 0.04, px0), (px1, px1 + 0.04)): p.box("gold", x0, x1, b + 0.3, a - 0.3, -S["contacts"] + 0.5, -1.4)
    hook = groups[-1][1] - 2.0
    if p.upto(1):
        with p.frame((px0, 0, 0), "x"): p.prism("pcb", [(hook, 0), (hook - 11, 0), (hook - 11, -3.2), (hook - 7.5, -3.2), (hook - 7.5, -6.8), (hook - 3.5, -6.8), (hook - 3.5, -3.0), (hook, -3.0)], 0.001, px1 - px0 - 0.001)
    # ---- solder side: a full backplate, its screws, the spring cross behind the processor, and the data label
    # everything on this side stays inside the 39 mm of two slots: the plate is 0.7 in from the limit, and the cross and its screws use that
    bx = -half + 0.7
    p.box("alu_dark", bx, px0 - 0.3, far + 2.5, -4.5, 2.0, top - 1.5, bevel=p.bevel(0.3))
    if p.lod == 0:
        for d, z in ((-14, 8), (-14, 94), (-96, 8), (-96, 94), (-190, 8), (-190, 94), (-256, 8), (-256, 94)):
            p.cyl("steel_dark", (bx - 0.2, d, z), "x", 2.0, 0.21, 12, bevel=0.08); p.cyl("vent", (bx - 0.27, d, z), "x", 0.95, 0.08, 6)
        for a, lo, hi in ((45, 0.0, 0.5), (-45, 0.06, 0.56)):        # two crossed leaves; the second lies a little deeper so their faces never share a plane
            with p.frame((bx - 0.45, -112, 51), "x", a): p.box("steel", -27, 27, -3.6, 3.6, lo, hi, bevel=0.15)
        for sd, sz in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            p.cyl("steel_dark", (-half + 0.07, -112 + sd * 17.5, 51 + sz * 17.5), "x", 2.4, 0.4, 14, bevel=0.12); p.cyl("vent", (-half, -112 + sd * 17.5, 51 + sz * 17.5), "x", 1.1, 0.08, 6)
    if p.upto(1) and _LABEL: p.label("gpu", "x", bx, (-236, -174), (14, 36), _LABEL.uv, facing=-1, quarter=0)
    # ---- component side: a black mid-plate, the base and heat pipes, the fins, and a shroud open at both ends
    p.box("alu_dark", px1, -13.6, far + 6, -8, 4.0, top - 3.0)
    s0, s1, sz0, sz1 = far + 3.0, -6.0, 3.0, top - 2.0; w = 1.3; ch = 4.2; xo = half - 1.0      # the shroud's face is 1 mm in from the limit, which its panel and screws use
    if p.upto(1):
        outline = [(sz0, px1 + 0.05), (sz0, xo - ch), (sz0 + ch, xo), (sz1 - ch, xo), (sz1, xo - ch), (sz1, px1 + 0.05),
                   (sz1 - w, px1 + 0.05), (sz1 - w, xo - ch - 0.54), (sz1 - ch - 0.54, xo - w), (sz0 + ch + 0.54, xo - w), (sz0 + w, xo - ch - 0.54), (sz0 + w, px1 + 0.05)]
        with p.frame((0, s0, 0), "d"): p.prism("alu_dark", outline, 0, s1 - s0, bevel=p.bevel(0.3))
        f1, f2 = far + 19.0, -8.5                      # the fins stop short of the far end, where the power header sits
        n = S["fins"] if p.lod == 0 else 14; pitch = (sz1 - sz0 - 2 * w - 7.0) / (n - 1); ft = S["fin"] if p.lod == 0 else 0.9
        for k in range(n):
            z = sz0 + w + 3.5 + k * pitch; p.box("alu", -9.4, xo - w - 0.25, f1, f2, z - ft / 2, z + ft / 2)
        p.box("copper", -13.6, -9.6, f1 + 40, f2 - 30, 16, top - 16, bevel=p.bevel(0.4))
        if p.lod == 0:
            for z in (24.0, 41.0, 61.0, 78.0): p.sweep("nickel", [(-8.2, f1 + 1.5, z), (-8.2, f2 - 1.5, z)], 0, 10, flat=(2.6, 8.4))
        # a lighter centre panel on the shroud's face, held by four screws in bosses
        p.box("alu", xo - 0.05, xo + 0.45, -228, -40, 21.0, top - 21.0, bevel=p.bevel(0.2))
        if p.lod == 0:
            for d in (-221, -47):
                for z in (27.5, top - 27.5):
                    p.cyl("alu_dark", (xo + 0.4, d, z), "x", 3.3, 0.3, 16, bevel=0.12); p.cyl("steel_dark", (xo + 0.65, d, z), "x", 1.9, 0.28, 12, bevel=0.1); p.cyl("vent", (xo + 0.91, d, z), "x", 0.9, 0.09, 6)
    else:
        p.box("alu_dark", px1 + 0.05, xo, s0, s1, sz0, sz1, front="vent", rear="vent")
    # ---- far end: the power header in the upper corner, and the plate with three extender holes under it
    hz0, hz1 = top - 27.5 - 9.0, top - 27.5 + 9.0; hx0, hx1 = px1 + 0.1, px1 + 9.7; hd = far + 12.8
    if p.lod == 0:
        cav = [(hx0 + 1.1 + i * 4.2, hx0 + 4.3 + i * 4.2, hz0 + 1.0 + j * 4.2, hz0 + 4.2 + j * 4.2) for i in range(2) for j in range(4)]
        p.plate("plastic_white", "d", far, 1.0, (hx0, hx1), (hz0, hz1), rects=cav)
        p.box("plastic_white", hx0, hx1, far + 1.0, hd, hz0, hz1, front="vent")
        p.box("plastic_white", hx1, hx1 + 1.3, far + 2.0, far + 8.0, hz0 + 6.0, hz1 - 6.0, bevel=0.3)
        p.plate("steel", "d", far + 1.2, 1.0, (hx0, hx1 + 4.0), (9.0, hz0 - 2.0), rounds=[(hx0 + 6.8, 19.0 + 14.5 * k, 1.7) for k in range(3)])
        p.box("plastic", px1, px1 + 4.6, -46, -22, top - 3.0, top, bevel=0.3)                # a capped bridge connector on the top edge
        p.box("led_green", px1, px1 + 1.6, -16.5, -14.0, top - 1.2, top + 0.05)              # a status light by the bracket
    else: p.box("plastic_white", hx0, hx1, far, hd, hz0, hz1)
    p.anchor("mount", 0, 0, 0)
    p.anchor("power", (hx0 + hx1) / 2, far, (hz0 + hz1) / 2, out="-d")
