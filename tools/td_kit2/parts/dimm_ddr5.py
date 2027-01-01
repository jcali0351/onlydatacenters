"""KIT-002 · a DDR5 registered memory module, 288 contacts, the 20-chip layout.

Its own frame: x along the module from its middle, z up from the contact edge (the end portions of that edge), d through the
board, the labelled face looking to the front. The outline, notches and contact rows are the published module outline; what is on
the board is a plausible layout inside the published height limits, not a copy of any maker's module.
"""
import math
from ..labels import Sheet, WHITE, INK

KEY = "dimm-ddr5"
L, H, T = 133.35, 31.25, 1.27
SPEC = {
    "file": "kit2-dimm-ddr5", "root": "kit2_dimm_ddr5", "kind": "dimm", "standard": "DDR5",
    "origin": "the mount anchor: the middle of the module's length, the middle of its board, on its contact edge",
    "length": L, "height": H, "board": T,
    "contacts": 288, "contact_pitch": 0.85, "contact_rows": [75, 69],          # a face has 144: 75, the key, 69
    "key": 3.875,                                                             # the key notch, from the middle toward the 69-contact side
    "key_width": 1.5, "key_depth": 3.85, "edge_step": 0.5,
    "side_notches": [[8.0, 11.0], [14.6, 17.6]], "side_notch_depth": 2.1,
    "chips": 20, "thickness": 3.47,                                           # over the tallest parts modelled; the published limit is 5.57
    "seated_top": 33.25,                                                      # above the main board, in a socket whose seating plane is 2.0 up
    "mount": "stands in a 288-contact socket; two latches hold it by its lower side notches",
    "budget": [8200, 1500, 260],
    "notes": "Chip, driver and regulator sizes and places are a choice inside the published component height zones. The 1.5 mm tooling holes are drawn as dark discs, not drilled.",
    "sources": {
        "outline": "a socket maker's customer drawing of the mating module and two module makers' data sheets, which agree: 133.35 x 31.25 x 1.27, key at 70.55 from the pin-1 end, 144 contacts a face at 0.85",
        "detail": "review/game-asset-fidelity-003/inventory/standards-memory-cooling.md, part 1",
    },
}
X0 = -L / 2            # the pin-1 end


def edge(xm):
    """The height of the contact edge at xm mm from the pin-1 end: the middle portion sits lower."""
    s = SPEC["edge_step"]
    if xm <= 36.08 or xm >= 110.87: return 0.0
    if xm < 45.43: return -s * (xm - 36.08) / 9.35
    if xm > 101.52: return -s * (110.87 - xm) / 9.35
    return -s


def pictures():
    s = Sheet("dimm", 512, 128); lab = s.area(50, 10, px_mm=10.0); lab.fill(WHITE)
    lab.text(1.2, 6.4, "32GB 2Rx8 DDR5 RDIMM", 2.9).text(1.2, 3.6, "PC5-6400  1.1 V  ODC MATRIX K2-M32", 1.75).barcode(1.2, 0.7, 30, 1.9, seed=32)
    lab.matrix(41.0, 1.0, 8.0, n=14, seed=5).text(39.6, 0.8, "S/N 0417 2231", 1.3, align="right")
    global _LABEL; _LABEL = lab; return {"dimm": s}


_LABEL = None


def outline(lod):
    """The board, counter-clockwise seen from the labelled face, as (x, z) from the pin-1 bottom corner round."""
    S = SPEC; k0, k1 = 69.8, 71.3; kd = S["key_depth"]; pts = []
    bottom = [0.0, 36.08, 45.43, k0] if lod == 0 else [0.0, k0]
    pts += [(X0 + x, edge(x) if lod == 0 else 0.0) for x in bottom]
    if lod == 0:                                       # the key's full-round top
        r = S["key_width"] / 2
        pts += [(X0 + 70.55 - r * math.cos(math.pi * k / 6), kd - r + r * math.sin(math.pi * k / 6)) for k in range(7)]
    else: pts += [(X0 + k0, kd), (X0 + k1, kd)]
    pts += [(X0 + x, edge(x) if lod == 0 else 0.0) for x in ([k1, 101.52, 110.87, L] if lod == 0 else [k1, L])]
    nd = S["side_notch_depth"]
    if lod < 2:
        for a, b in S["side_notches"]: pts += [(X0 + L, a), (X0 + L - nd, a), (X0 + L - nd, b), (X0 + L, b)]
    pts += [(X0 + L, H), (X0, H)]
    if lod < 2:
        for a, b in S["side_notches"][::-1]: pts += [(X0, b), (X0 + nd, b), (X0 + nd, a), (X0, a)]
    return pts


def build(p):
    S = SPEC; f = -T / 2; b = T / 2                   # the labelled face looks to the front (-d), the other to the rear
    with p.frame((0, f, 0), "d"): p.prism("pcb", [(z, x) for x, z in outline(p.lod)], 0, T)
    # ---- contacts: 75 and 69 a face, longer pads in the lowered middle
    pins = [3.35 + 0.85 * i for i in range(75)] + [72.2 + 0.85 * i for i in range(69)]
    if p.lod == 0:
        for xm in pins:
            z0 = edge(xm) + 0.25
            for d0, d1 in ((f - 0.035, f), (b, b + 0.035)): p.box("gold", X0 + xm - 0.3, X0 + xm + 0.3, d0, d1, z0, 2.35)
    else:
        for a, c in ((pins[0], pins[74]), (pins[75], pins[143])):
            for d0, d1 in ((f - 0.035, f), (b, b + 0.035)): p.box("gold", X0 + a - 0.3, X0 + c + 0.3, d0, d1, 0.25, 2.35)
    # ---- memory chips: ten a face, five each side of the middle
    cx = [8.5, 19.5, 30.5, 41.5, 52.5]; cx = cx + [L - x for x in cx[::-1]]; ch = 0.9
    for side, (d0, d1) in enumerate(((f - ch, f), (b, b + ch))):
        if p.upto(1):
            for xm in cx:
                p.box("chip", X0 + xm - 3.75, X0 + xm + 3.75, d0, d1, 8.5, 19.5, bevel=p.bevel(0.12))
                if p.lod == 0:
                    dot = (X0 + xm - 2.9, d0 if side == 0 else d1, 18.6)
                    p.cyl("plastic_grey", (dot[0], dot[1] + (0.012 if side == 0 else -0.012), dot[2]), "d", 0.32, -0.03 if side == 0 else 0.03, 6)
                    for k in (-2.6, 0.0, 2.6):          # small capacitors under each chip, and two over it
                        p.box("ceramic", X0 + xm + k - 0.5, X0 + xm + k + 0.5, d0 + (ch - 0.5 if side == 0 else 0), d1 - (0 if side == 0 else ch - 0.5), 5.4, 6.0)
                    for k in (-1.8, 1.8):
                        p.box("chip", X0 + xm + k - 0.4, X0 + xm + k + 0.4, d0 + (ch - 0.35 if side == 0 else 0), d1 - (0 if side == 0 else ch - 0.35), 21.2, 21.7)
        else:
            for a, c in ((cx[0], cx[4]), (cx[5], cx[9])): p.box("chip", X0 + a - 3.75, X0 + c + 3.75, d0, d1, 8.5, 19.5)
    # ---- the labelled face: the clock driver in the middle, a hub chip and two temperature sensors along the top
    if p.upto(1):
        p.box("chip", -4.0, 4.0, f - 1.0, f, 8.0, 21.5, bevel=p.bevel(0.15))
        if p.lod == 0:
            p.cyl("plastic_grey", (-3.1, f - 1.0 + 0.012, 20.5), "d", 0.4, -0.03, 6)
            p.box("chip", -1.5, 1.5, f - 0.75, f, 24.6, 27.6, bevel=0.08)
            for x in (-40.0, 40.0): p.box("chip", x - 1.0, x + 1.0, f - 0.6, f, 25.0, 27.0, bevel=0.06)
            for k in range(6): p.box("ceramic", -9.0 + k * 3.6 - 0.5, -9.0 + k * 3.6 + 0.5, f - 0.5, f, 29.0, 29.6)
    # ---- the other face: the power regulator and its four inductors, the tallest things on the board
    if p.upto(1):
        for k in range(4): p.box("ferrite", -7.6 + k * 3.9, -7.6 + k * 3.9 + 3.5, b, b + 2.0, 26.6, 30.1, bevel=p.bevel(0.25))
        p.box("chip", -2.5, 2.5, b, b + 0.9, 20.4, 25.4, bevel=p.bevel(0.1))
        if p.lod == 0:
            for x in (-6.4, -4.6, 4.6, 6.4): p.box("ceramic", x - 0.55, x + 0.55, b, b + 0.8, 21.6, 24.2)
    else: p.box("ferrite", -7.6, 7.6, b, b + 2.0, 26.6, 30.1)
    # ---- tooling holes near the bottom corners, as dark discs on both faces
    if p.lod == 0:
        for xm in (1.75, L - 1.75):
            p.cyl("vent", (X0 + xm, f + 0.001, 3.0), "d", 0.75, -0.02, 10); p.cyl("vent", (X0 + xm, b - 0.001, 3.0), "d", 0.75, 0.02, 10)
    if p.upto(1) and _LABEL: p.label("dimm", "d", f - ch, (X0 + 77.7, X0 + 127.7), (9.0, 19.0), _LABEL.uv, facing=-1)
    p.anchor("mount", 0, 0, 0)
    p.anchor("latch_a", X0, 0, 9.5, out="-x"); p.anchor("latch_b", X0 + L, 0, 9.5, out="+x")
