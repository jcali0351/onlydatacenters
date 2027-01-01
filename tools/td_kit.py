"""GAME-ASSET-FIDELITY-001 · the rack, chassis and GPU kit for Total Demolition, built to measure.

Run it in a Blender of its own, in the background, so no open Blender session is touched:

    blender --background --factory-startup --python tools/td_kit.py -- [REPO]

It models five parts from the numbers in SPEC below, and writes
    cms/cast/kit-*.glb                    the game files (metres, +Y up, front faces +Z, no pictures)
    cms/cast/kit.js                       the same numbers for the game, and the snap helpers
    cms/cast/source/kit-rack-gpu.blend    the source, every part in its own collection
    tools/td-kit.built.json               triangles, size and SHA-256 of each file

Every length in this file is in millimetres. In a part's own frame X is to the right as you face it, D is depth behind its
front reference plane, and Z is up. Each SPEC entry says where its numbers come from; "modelled" marks a choice of this kit
and not a figure taken from a standard.

Owner: Fable (visual direction). Checked by cms/rampage/tests/kit.test.mjs.
"""
import bpy, bmesh, hashlib, json, sys
from pathlib import Path

MM = 0.001
VERSION = "KIT-001"

# ------------------------------------------------------------------------------------------------------------ numbers
U = 44.45            # EIA-310 rack unit, 1.75 in
OU = 48.0            # Open Rack unit
EIA_HOLES = (6.35, 22.225, 38.1)   # hole centres above the bottom of each U: the 15.875 / 15.875 / 12.7 pattern
SLOT = 20.32         # PCI Express card slot pitch, 0.8 in

SPEC = {
    "version": VERSION,
    "units": "millimetres here; the models are in metres",
    "frame": "in a loaded model +X is right, +Y is up and the front faces +Z, so depth d behind a front plane is z = -d",
    "sources": {
        "EIA-310": "EIA-310-D / IEC 60297-3-100: 1U = 44.45 mm; holes 15.875, 15.875, 12.7 mm apart; hole centres 465.1 mm; panel 482.6 mm; opening at least 450 mm",
        "ORv3": "Open Compute Project, Open Rack V3 base specification, and vendor sheets for ORv3 frames (600 x 1068 mm, 2286 mm tall, 44 OU, one 48 V busbar at the rear centre); 1 OU = 48 mm",
        "PCIe": "PCI Express Card Electromechanical specification: full-height card 111.15 mm, full-length limit 312 mm, slot pitch 20.32 mm",
        "modelled": "a representative size chosen for this kit; not taken from a standard",
    },
    "parts": {
        "rack-eia": {
            "file": "kit-rack-eia.glb", "root": "kit_rack_eia", "kind": "rack", "standard": "EIA-310",
            "origin": "floor, centre of the footprint",
            "width": 600.0, "depth": 1200.0, "height": 2000.0,          # modelled: a common 42U enclosure frame
            "units": 42, "unit": U, "first_unit_z": 66.55,              # modelled: 42U centred in the 2000 mm height
            "rail_face_depth": 100.0,                                    # modelled: front mounting face behind the frame front
            "rail_depth": 736.6,                                         # modelled: 29 in between the outer faces of front and rear rails
            "opening": 450.85, "hole_centres": 465.12, "panel": 482.6,   # EIA-310 (opening: 17.75 in, the common figure; the standard asks for 450 or more)
            "hole": 9.5, "hole_offsets": list(EIA_HOLES),                # EIA-310: square cage-nut holes
            "mount": "square-hole rails front and rear; gear bolts on by its ears and rides on slide rails",
        },
        "rack-orv3": {
            "file": "kit-rack-orv3.glb", "root": "kit_rack_orv3", "kind": "rack", "standard": "ORv3",
            "origin": "floor, centre of the footprint",
            "width": 600.0, "depth": 1068.0, "height": 2286.0,          # ORv3 frame, from vendor sheets
            "units": 44, "unit": OU, "first_unit_z": 87.0,               # 44 OU from vendor sheets; the height of the first one is modelled
            "bay": 538.0,                                                # modelled: clear width for 21 in gear between the side posts
            "slot": [13.0, 24.0],                                        # modelled: one latch slot per OU in each front post
            "busbar_depth": 800.0, "busbar_bars": [4.0, 14.0],           # modelled: contact plane behind the post fronts; the two bars' X range each side of centre
            "mount": "no cage nuts: gear rests on ledges, latches into a post slot every 48 mm, and takes 48 V from the busbar at the rear centre",
        },
        "chassis-4u-eia": {
            "file": "kit-chassis-4u-eia.glb", "root": "kit_chassis_4u_eia", "kind": "chassis", "standard": "EIA-310",
            "origin": "the mount anchor: centre, bottom of its four units, on the plane where its ears meet the rack rails",
            "units": 4, "pitch": 4 * U,                                  # EIA-310: 177.8 mm
            "panel": [482.6, 177.0],                                     # EIA-310: 19 in wide; 4U less 0.8 mm clearance
            "body": [438.0, 174.0, 800.0],                               # modelled on 8-GPU 4U servers (about 440 x 174.5 x 800)
            "wall": 1.2, "inner": [435.6, 171.6, 797.6], "body_z": 1.9,        # the body sits 1.9 mm up: 177.8 less 174, halved                 # body less its sheet metal
            "front": -2.0,                                               # the body's front face is 2 mm in front of the mount plane (ear thickness)
            "ear_holes": [6.35, 38.1, 139.7, 171.45], "ear_hole": 7.0,   # EIA-310 positions: first and third hole of its lowest and highest unit
            "rail_depth": 736.6,                                         # its slide rails reach a rear rail 29 in back
            "gpu_slots": 8, "gpu_pitch": 2 * SLOT, "gpu_first_x": -188.68, "gpu_seat_z": 53.0, "gpu_bay_min": 312.0,
            "power": "four AC supplies at the rear, 73.5 x 40 x 185 mm each",
            "mount": "ears with four holes a side, bolted to the front rails, and a pair of slide rails that reach the rear rails",
        },
        "chassis-4u-orv3": {
            "file": "kit-chassis-4u-orv3.glb", "root": "kit_chassis_4u_orv3", "kind": "chassis", "standard": "ORv3",
            "origin": "the mount anchor: centre, bottom of its four units, on the front plane of the rack posts",
            "units": 4, "pitch": 4 * OU,                                 # it takes four 48 mm units: 192 mm
            "body": [533.4, 174.0, 770.0],                               # 21 in wide; the same 174 mm body as the EIA one, so 18 mm of its 192 mm is left free
            "wall": 1.2, "inner": [531.0, 171.6, 767.6], "body_z": 1.9,        # it rests on ledges 1.9 mm thick
            "front": 0.0,
            "busbar_depth": 800.0,                                       # its clip reaches the rack's busbar contact plane
            "latch_z": 24.0,                                             # each latch hooks the post slot of its lowest unit, 24 mm up
            "gpu_slots": 8, "gpu_pitch": 2 * SLOT, "gpu_first_x": -228.38, "gpu_seat_z": 53.0, "gpu_bay_min": 312.0,
            "power": "48 V from the rack busbar through a clip at the rear centre; no supplies of its own",
            "mount": "no ears: two ledges fixed to the rack carry it, a latch each side hooks a post slot, and the busbar clip mates as it slides home",
        },
        "gpu-fhfl": {
            "file": "kit-gpu-fhfl.glb", "root": "kit_gpu_fhfl", "kind": "gpu", "standard": "PCIe",
            "origin": "the mount anchor: centre of its two slots, outer face of its bracket, bottom edge of the board above the contacts",
            "length": 267.0,                                             # modelled: 10.5 in, under the 312 mm full-length limit
            "height": 111.15, "contacts": 8.25,                          # PCIe full height, contacts included
            "bracket": 120.0, "tab": 11.43, "slots": 2, "pitch": 2 * SLOT, "thickness": 39.0,
            "mount": "seats in a slot connector and bolts by its bracket to the rear panel",
        },
    },
}

# colours, linear. m = metal
PAINT = {
    "frame": ((0.040, 0.043, 0.050), 0), "sheet": ((0.34, 0.35, 0.37), 0), "shade": ((0.045, 0.047, 0.052), 0), "face": ((0.20, 0.205, 0.21), 0), "zinc": ((0.55, 0.56, 0.58), 1), "alu": ((0.62, 0.63, 0.64), 1), "steel": ((0.12, 0.125, 0.13), 1),
    "plastic": ((0.018, 0.018, 0.020), 0), "grey": ((0.10, 0.10, 0.11), 0), "pcb": ((0.015, 0.070, 0.040), 0), "gold": ((0.90, 0.62, 0.22), 1),
    "copper": ((0.85, 0.45, 0.28), 1), "blue": ((0.03, 0.20, 0.75), 0), "green": ((0.05, 0.50, 0.12), 0), "shroud": ((0.42, 0.43, 0.45), 1),
}


# ------------------------------------------------------------------------------------------------------------ modelling
def materials():
    out = []
    for name, metal, rough in (("kit_matte", 0.0, 0.62), ("kit_metal", 1.0, 0.45)):
        m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False
        nodes, links = m.node_tree.nodes, m.node_tree.links
        bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Metallic"].default_value = metal; bsdf.inputs["Roughness"].default_value = rough
        col = nodes.new("ShaderNodeVertexColor"); col.layer_name = "Col"; links.new(col.outputs["Color"], bsdf.inputs["Base Color"])
        out.append(m)
    return out


class Part:
    """One part of the kit: a root, a few named meshes under it, and its snap anchors."""
    def __init__(self, key, mats, d0=0.0):
        self.spec = SPEC["parts"][key]; self.key = key; self.d0 = d0; self.mats = mats; self.meshes = {}; self.objects = []; self.anchors = {}
        self.col = bpy.data.collections.new(self.spec["root"]); bpy.context.scene.collection.children.link(self.col)
        self.root = bpy.data.objects.new(self.spec["root"], None); self.root.empty_display_size = 0.05; self.col.objects.link(self.root); self.objects.append(self.root)
        for k, v in self.spec.items():
            if k not in ("file", "root"): self.root["kit_" + k] = json.dumps(v) if isinstance(v, (list, dict)) else v
        self.root["kit_version"] = VERSION

    def P(self, x, d, z): return (x * MM, (d - self.d0) * MM, z * MM)

    def bm(self, node):
        if node not in self.meshes:
            b = bmesh.new(); self.meshes[node] = (b, b.loops.layers.float_color.new("Col"))
        return self.meshes[node]

    def face(self, node, paint, pts):
        b, layer = self.bm(node); rgb, metal = PAINT[paint]
        f = b.faces.new([b.verts.new(self.P(*p)) for p in pts]); f.material_index = metal
        for loop in f.loops: loop[layer] = (*rgb, 1.0)

    def box(self, node, paint, x0, x1, d0, d1, z0, z1, **other):     # other: left, right, front, rear, bottom or top = another paint for that face
        (x0, x1), (d0, d1), (z0, z1) = sorted((x0, x1)), sorted((d0, d1)), sorted((z0, z1))
        assert x1 > x0 and d1 > d0 and z1 > z0, (node, paint, x0, x1, d0, d1, z0, z1)
        a, b, c, d = (x0, d0, z0), (x1, d0, z0), (x1, d1, z0), (x0, d1, z0); e, f, g, h = (x0, d0, z1), (x1, d0, z1), (x1, d1, z1), (x0, d1, z1)
        assert not set(other) - {"left", "right", "front", "rear", "bottom", "top"}, other
        for key, pts in (("bottom", (a, d, c, b)), ("top", (e, f, g, h)), ("front", (a, b, f, e)), ("rear", (d, h, g, c)), ("left", (a, e, h, d)), ("right", (b, c, g, f))):
            self.face(node, other.get(key, paint), pts)

    def plate(self, node, paint, axis, at, ur, vr, rects=(), facing=1):
        """A flat sheet with rectangular openings, cut on one grid so no edge ends part way along another.
        axis "d": a sheet at depth `at`, u is X and v is Z. axis "x": at X, u is D and v is Z. axis "z": at height, u is X and v is D.
        facing is the side its face looks to along that axis. Returns how many openings were cut."""
        us = sorted({ur[0], ur[1], *[r[k] for r in rects for k in (0, 1) if ur[0] < r[k] < ur[1]]})
        vs = sorted({vr[0], vr[1], *[r[k] for r in rects for k in (2, 3) if vr[0] < r[k] < vr[1]]})
        at3 = {"d": lambda u, v: (u, at, v), "x": lambda u, v: (at, u, v), "z": lambda u, v: (u, v, at)}[axis]
        turn = facing > 0 if axis == "d" else facing < 0
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
                if any(r[0] < cu < r[1] and r[2] < cv < r[3] for r in rects): continue
                pts = [at3(us[i], vs[j]), at3(us[i + 1], vs[j]), at3(us[i + 1], vs[j + 1]), at3(us[i], vs[j + 1])]
                self.face(node, paint, pts[::-1] if turn else pts)
        return len(rects)

    def disc(self, node, paint, at, cx, cz, r, facing=1, n=8):
        import math
        pts = [(cx + r * math.cos(2 * math.pi * (k + .5) / n), at, cz + r * math.sin(2 * math.pi * (k + .5) / n)) for k in range(n)]
        self.face(node, paint, pts[::-1] if facing > 0 else pts)

    def anchor(self, name, x, d, z, **props):
        o = bpy.data.objects.new("snap_" + name, None); o.empty_display_type = "ARROWS"; o.empty_display_size = 0.02
        o.location = self.P(x, d, z); o.parent = self.root; self.col.objects.link(o); self.objects.append(o); self.anchors[name] = [x, d, z]
        for k, v in props.items(): o[k] = v

    def finish(self):
        tris = 0
        for node, (b, _) in self.meshes.items():
            me = bpy.data.meshes.new(node); b.to_mesh(me); tris += sum(len(f.verts) - 2 for f in b.faces); b.free()
            for m in self.mats: me.materials.append(m)
            me.color_attributes.active_color = me.color_attributes["Col"]; me.color_attributes.render_color_index = 0
            o = bpy.data.objects.new(node, me); o.parent = self.root; self.col.objects.link(o); self.objects.append(o)
        self.meshes = {}; self.tris = tris
        return tris

    def export(self, path):
        bpy.ops.object.select_all(action="DESELECT")
        for o in self.objects: o.select_set(True)
        bpy.context.view_layer.objects.active = self.root
        bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True,
                                  export_tangents=False, export_materials="EXPORT", export_vertex_color="MATERIAL", export_all_vertex_colors=False, export_extras=True,
                                  export_cameras=False, export_lights=False, export_animations=False, export_skins=False, export_morph=False, export_shared_accessors=True)
        # in the source file every object carries its part's name, so five parts can sit side by side
        for o in self.objects:
            if o is not self.root: o.name = self.spec["root"] + ":" + o.name
            if o.type == "MESH": o.data.name = o.name


def mirror(f, *x, **kw):
    """Call f once for each side: f(side, lo, hi) with the X range turned over for the left."""
    for s in (-1, 1): f(s, *sorted((s * x[0], s * x[1])), **kw)


# ---- the 19 inch rack: four posts, four square-hole rails, and a power strip up the back
def rack_eia(mats):
    S = SPEC["parts"]["rack-eia"]; W, DP, H = S["width"], S["depth"], S["height"]; z0 = S["first_unit_z"]; n = S["units"]
    p = Part("rack-eia", mats, d0=DP / 2); f = "part_frame"; hw = W / 2; post = 50.0; top = H - 20.0
    for s in (-1, 1):
        for d in (0.0, DP - post): p.box(f, "frame", s * (hw - post), s * hw, d, d + post, 0, top)
        p.box(f, "frame", s * (hw - post), s * hw, post, DP - post, 0, 50); p.box(f, "frame", s * (hw - post), s * hw, post, DP - post, top - 40, top)
    for d in (0.0, DP - post):
        p.box(f, "frame", -(hw - post), hw - post, d, d + post, 0, 50); p.box(f, "frame", -(hw - post), hw - post, d, d + post, top - 40, top)
    p.box(f, "frame", -hw, hw, 0, DP, top, H)
    # rails: a strip 15.875 mm wide from the edge of the opening to the edge of a 19 in panel, three square holes a unit
    xa, xb, hc, h = S["opening"] / 2, S["panel"] / 2, S["hole_centres"] / 2, S["hole"] / 2; lo, hi = 50.0, top - 40.0
    front, rear = S["rail_face_depth"], S["rail_face_depth"] + S["rail_depth"]; cut = 0
    for s in (-1, 1):
        ux = sorted((s * xa, s * xb)); holes = [(*sorted((s * (hc - h), s * (hc + h))), z0 + k * U + c - h, z0 + k * U + c + h) for k in range(n) for c in EIA_HOLES]
        for face_d, facing, web in ((front, -1, 40.0), (rear, 1, -40.0)):
            cut += p.plate("part_rails", "zinc", "d", face_d, ux, (lo, hi), holes, facing)
            p.plate("part_rails", "zinc", "x", s * xb, sorted((face_d, face_d + web)), (lo, hi), (), s)
            for z in (60.0, (lo + hi) / 2 - 15, hi - 40.0): p.box(f, "frame", s * xb, s * (hw - post), face_d, face_d + web, z, z + 30)
    assert cut == 4 * n * 3
    # side panels, a node of their own so a cutaway can leave them out
    for s in (-1, 1): p.box("part_sides", "frame", s * (hw - 4), s * (hw - 1), post, DP - post, 50, top - 40)
    # a power strip up the rear left: the way a 19 in rack feeds its gear
    p.box(f, "plastic", -245, -195, 1080, 1130, 200, 1800); p.box(f, "blue", -238, -202, 1074, 1080, 1700, 1780)
    for k in range(12): p.box(f, "grey", -236, -204, 1077, 1080, 300 + k * 110, 340 + k * 110)
    for k in range(n): p.anchor("u%02d" % (k + 1), 0, front, z0 + k * U, kit_unit=k + 1)
    p.anchor("rear", 0, rear, z0)
    return p


# ---- the 21 inch Open Rack: slotted posts, no rails, and a copper busbar up the rear centre
def rack_orv3(mats):
    S = SPEC["parts"]["rack-orv3"]; W, DP, H = S["width"], S["depth"], S["height"]; z0 = S["first_unit_z"]; n = S["units"]
    p = Part("rack-orv3", mats, d0=DP / 2); f = "part_frame"; hw = W / 2; bay = S["bay"] / 2; pd = 60.0; top = H - 20.0; zt = z0 + n * OU
    sw, sh = S["slot"]; sc = (bay + hw) / 2; cut = 0
    for s in (-1, 1):
        # a front post is a channel: its slotted face, two sides and a back, so a slot shows the dark inside
        slots = [(*sorted((s * (sc - sw / 2), s * (sc + sw / 2))), z0 + k * OU + OU / 2 - sh / 2, z0 + k * OU + OU / 2 + sh / 2) for k in range(n)]
        cut += p.plate("part_posts", "frame", "d", 0.0, sorted((s * bay, s * hw)), (0, top), slots, -1)
        p.plate("part_posts", "frame", "x", s * hw, (0, pd), (0, top), (), s); p.plate("part_posts", "frame", "x", s * bay, (0, pd), (0, top), (), -s)
        p.plate("part_posts", "plastic", "d", pd, sorted((s * bay, s * hw)), (0, top), (), 1)
        p.box(f, "frame", s * bay, s * hw, DP - pd, DP, 0, top)
        p.box(f, "frame", s * bay, s * hw, pd, DP - pd, 0, 80); p.box(f, "frame", s * bay, s * hw, pd, DP - pd, top - 60, top)
        p.box("part_sides", "frame", s * (hw - 4), s * (hw - 1), pd, DP - pd, 80, top - 60)
        p.box("part_busbar", "copper", s * S["busbar_bars"][0], s * S["busbar_bars"][1], S["busbar_depth"], S["busbar_depth"] + 26, z0, zt)
    assert cut == 2 * n
    for d in (0.0, DP - pd): p.box(f, "frame", -bay, bay, d, d + pd, 0, 80); p.box(f, "frame", -bay, bay, d, d + pd, top - 60, top)
    p.box(f, "frame", -hw, hw, 0, DP, top, H)
    b = S["busbar_depth"]; p.box("part_busbar", "plastic", -25, 25, b + 26, b + 34, z0, zt)
    for z in (z0, (z0 + zt) / 2 - 20, zt - 40): p.box(f, "frame", -bay, bay, b + 34, b + 74, z, z + 40)
    for k in range(n): p.anchor("ou%02d" % (k + 1), 0, 0, z0 + k * OU, kit_unit=k + 1)
    p.anchor("busbar", 0, b, z0)
    return p


# ---- a 4U GPU server, in two mountings
def chassis(mats, key):
    S = SPEC["parts"][key]; eia = S["standard"] == "EIA-310"; p = Part(key, mats); b = "part_body"
    bw, bh, bl = S["body"]; hw = bw / 2; t = S["wall"]; df = S["front"]; dr = df + bl; zb = S["body_z"]; zt = zb + bh; wi = hw - t
    fl, ce, back = zb + t, zt - t, dr - t                                   # floor top, underside of the cover, inside of the rear panel
    p.box(b, "sheet", -hw, hw, df, dr, zb, fl, top="shade")                 # the faces that look into the closed box are shaded: no sky reaches them
    for s in (-1, 1): p.box(b, "sheet", s * wi, s * hw, df, dr, fl, ce, **{"left" if s > 0 else "right": "shade"})
    p.box("part_cover", "sheet", -hw, hw, df, dr, ce, zt, bottom="shade")
    # front: a grille over the fans, and two rows of drive carriers
    cols = int((2 * wi - 8) // 52); x0 = -(cols * 52 + 8) / 2
    vents = [(x0 + 8 + i * 52, x0 + 52 + i * 52, z, z + 24) for i in range(cols) for z in (80.0, 112.0, 144.0)]
    p.plate(b, "plastic", "d", df, (-wi, wi), (fl, ce), vents, -1); p.plate(b, "plastic", "d", df + t, (-wi, wi), (fl, ce), vents, 1)
    bays = int((2 * wi - 10) // 105); x0 = -bays * 105 / 2
    for i in range(bays):
        for z in (10.0, 40.0):
            a = x0 + i * 105; p.box(b, "zinc", a + 1, a + 104, df - 4, df, z + 1, z + 27); p.box(b, "blue" if eia else "green", a + 84, a + 100, df - 6, df - 4, z + 9, z + 19)
    p.box(b, "grey", x0, x0 + bays * 105, df + t + .2, 168, fl + .2, 70)      # the drive cage behind the carriers
    # a wall of fans
    fans = int((2 * wi + 6) // 86); x0 = -(fans * 86 - 6) / 2
    for i in range(fans):
        for z in (6.0, 90.0):
            a = x0 + i * 86; p.box(b, "plastic", a, a + 80, 180, 218, z, z + 80)
            for d, facing in ((179.7, -1), (218.3, 1)): p.disc(b, "steel", d, a + 40, z + 40, 35, facing); p.disc(b, "alu", d + .2 * facing, a + 40, z + 40, 12, facing)
    # processors and memory on the main board
    p.box(b, "pcb", -wi + 14, wi - 14, 230, 480, 12, 14); cx = 105.0 if eia else 130.0
    for s in (-1, 1):
        c = s * cx; p.box(b, "alu", c - 50, c + 50, 300, 410, 14, 22)
        for i in range(6): p.box(b, "alu", c - 48 + i * 18.6, c - 45 + i * 18.6, 300, 410, 22, 74)
        for side in (-1, 1):
            for i in range(5): a = c + side * (58 + i * 7.5); p.box(b, "pcb", a - 1.5, a + 1.5, 288, 421, 14, 45)
    # the GPU board: eight double-width positions, each with a slot connector, and an opening in the rear panel for each bracket
    pitch, first, seat = S["gpu_pitch"], S["gpu_first_x"], S["gpu_seat_z"]; n = S["gpu_slots"]; edge = first - pitch / 2
    assert edge > -wi and edge + n * pitch < wi
    p.box(b, "pcb", edge - 3, edge + n * pitch + 3, back - 312, back - 2, 40, 42)
    G = SPEC["parts"]["gpu-fhfl"]; tab = seat + G["bracket"] - 6.0         # the height where a card's bracket folds out over the rear panel
    openings, inner = [], [(edge - .5, edge + n * pitch + .5, seat - 7.0, tab + 2.5)]   # the inside skin is cut clear of the brackets that lie against it
    for k in range(n):
        c = first + k * pitch; p.box(b, "plastic", c - 20.2, c - 13.2, back - 149, back - 60, 42, seat)
        openings.append((c - 18, c + 18, 58, tab + 2.5)); p.anchor("gpu%d" % (k + 1), c, back, seat, kit_slot=k + 1)
    p.box(b, "sheet", edge - 3, edge + n * pitch + 3, dr, dr + G["tab"] + 1, tab - 2.5, tab)   # the lip those tabs screw down on
    for x in ((-200, -170), (-160, -140)) if eia else ((-262, -252),): p.box(b, "steel", x[0], x[1], dr, dr + 2, 12, 28)
    if eia:
        for k in range(4):
            z = 6.0 + 40 * k; p.box(b, "zinc", 130, 203.5, back - 185, back - .5, z, z + 38); openings.append((131, 202.5, z + 1, z + 37))
            p.box(b, "face", 131.5, 202, back - .5, dr + 1, z + 1.5, z + 36.5); p.box(b, "blue", 172, 196, dr + 1, dr + 14, z + 14, z + 24); p.disc(b, "plastic", dr + 1.2, 150, z + 19, 13, 1)
    else:
        p.box(b, "pcb", 150, 250, 600, 760, 6, 8); p.box(b, "steel", 160, 240, 620, 740, 8, 40)
        openings.append((-22, 22, 6, 40)); reach = S["busbar_depth"]; bar = SPEC["parts"]["rack-orv3"]["busbar_bars"]
        p.box(b, "plastic", -21.5, 21.5, dr - 30, reach - 8, 6.5, 39.5)
        for s in (-1, 1): p.box(b, "copper", s * bar[0], s * bar[1], reach - 8, reach, 10, 36)
        p.anchor("busbar", 0, reach, 0)
    p.plate(b, "sheet", "d", dr, (-wi, wi), (fl, ce), openings, 1); p.plate(b, "shade", "d", back, (-wi, wi), (fl, ce), inner + openings[n:], -1)
    # what holds it in the rack
    m = "part_mount"
    if eia:
        pw, ph = S["panel"]; ez = (S["pitch"] - ph) / 2; hc = SPEC["parts"]["rack-eia"]["hole_centres"] / 2; h = S["ear_hole"] / 2
        for s in (-1, 1):
            holes = [(*sorted((s * (hc - h), s * (hc + h))), z - h, z + h) for z in S["ear_holes"]]
            assert p.plate(m, "sheet", "d", df, sorted((s * hw, s * pw / 2)), (ez, ez + ph), holes, -1) == 4
            for z in S["ear_holes"]: p.box("part_bolts", "steel", s * hc - 4.5, s * hc + 4.5, df - 3, df, z - 4.5, z + 4.5)   # the bolts, a piece of their own: leave them out for a chassis on the bench
            for z in (50.0, 120.0): p.box(m, "steel", s * 224, s * 232, df - 33, df, z, z + 8)
            p.box(m, "steel", s * 224, s * 232, df - 33, df - 25, 58, 120)
            rd = S["rail_depth"]; p.box(m, "zinc", s * hw, s * (hw + 3), 30, 700, 66, 110); p.box(m, "zinc", s * (hw + 3), s * (hw + 12), 4, rd - 4, 64, 112)
            for d in (2.0, rd - 4): p.box(m, "zinc", s * (hw + 3), s * pw / 2, d, d + 2, 60, 116)
        p.anchor("rail_rear", 0, S["rail_depth"], 0)
    else:
        bay = SPEC["parts"]["rack-orv3"]["bay"] / 2
        for s in (-1, 1):
            p.box(m, "green", s * 236, s * 262, df - 14, df, 8, 40)
            sc, lz = (bay + SPEC["parts"]["rack-orv3"]["width"] / 2) / 2, S["latch_z"]      # the post slot this latch hooks: its centre across, and its height
            p.box(m, "zinc", s * 262, s * (sc + 5), df - 3, df, lz - 5, lz + 5); p.box(m, "zinc", s * (sc - 4), s * (sc + 4), df, df + 8, lz - 4, lz + 4)
            p.box(m, "zinc", s * (bay - 17), s * (bay - .2), 10, 760, 0, zb); p.box(m, "zinc", s * (bay - 1.8), s * (bay - .2), 10, 760, zb, 30)
    p.anchor("mount", 0, 0, 0)
    return p


# ---- a full-height, double-width card, cooled by the server's own fans
def gpu(mats):
    S = SPEC["parts"]["gpu-fhfl"]; p = Part("gpu-fhfl", mats); c = "part_card"; L = S["length"]; half = S["thickness"] / 2; bw = (SLOT + 18.42) / 2
    board = S["height"] - S["contacts"]
    p.plate(c, "zinc", "d", 0.0, (-bw, bw), (-6.0, S["bracket"] - 6.0), [(-10, 16, z, z + 12) for z in (14.0, 32.0, 50.0, 68.0, 86.0)], 1)
    p.box(c, "zinc", -bw, bw, 0, S["tab"], S["bracket"] - 6.0, S["bracket"] - 6.0 + .86)
    p.box(c, "pcb", -17.5, -15.93, -L, -.86, 0, board); p.box(c, "gold", -17.6, -15.83, -147, -62, -S["contacts"], 0)
    p.box(c, "steel", -half, -17.5, -L + 5, -4, 4, board - 3); p.box(c, "shroud", -15.93, half, -L + 3, -6, 3, board - 2)
    p.plate(c, "plastic", "d", -L + 2.8, (-12, 16), (10, board - 9), (), -1); p.box(c, "grey", -6, 10, -240, -40, board - 2, board - 1.4)
    p.box(c, "plastic", -2, 16, -L, -L + 3, 76, 92)
    p.anchor("mount", 0, 0, 0)
    return p


# ------------------------------------------------------------------------------------------------------------ the game's side
KIT_JS = r'''// Total Demolition · the rack, chassis and GPU kit: what each part measures, and how the parts snap together.
// Written by tools/td_kit.py from the numbers it models with. Do not edit by hand: change the tool and build again.
// Owner: Fable (visual direction). Looks only. Nothing here is read by movement, aiming, damage, scoring or saves.
//
// Lengths in KIT are millimetres; a loaded model is in metres, +Y up, front facing +Z. Every part carries snap anchors: empty nodes
// named snap_*. A rack has one for each unit (snap_u01 ... or snap_ou01 ...), a chassis has snap_mount and one for each GPU position,
// a GPU has snap_mount. Two parts join by putting one anchor exactly on another.
export const KIT_VERSION="__VERSION__";
export const KIT=__SPEC__;
export const MM=.001;
// the part a loaded file holds: its root node, which carries the part's numbers in userData
export function partOf(scene){let r=null;scene.traverse(o=>{if(!r&&o.userData&&o.userData.kit_kind)r=o});if(!r)throw new Error("not a kit part");return r}
// a part's own anchors, by name without the snap_ prefix (not those of whatever is mounted in it)
export function anchors(root){const a={};for(const o of root.children)if(o.name.startsWith("snap_"))a[o.name.slice(5)]=o;return a}
const unit=(rack,n)=>(rack.userData.kit_standard==="ORv3"?"ou":"u")+String(n).padStart(2,"0");
// Put `child` so that its anchor sits on the parent's anchor, same place and same turn. The child becomes a child of that anchor.
export function snap(THREE,parentAnchor,child,childAnchor){
  child.position.set(0,0,0);child.quaternion.identity();child.scale.set(1,1,1);child.updateMatrixWorld(true);
  const m=new THREE.Matrix4().copy(child.matrixWorld).invert().multiply(childAnchor.matrixWorld).invert();
  parentAnchor.add(child);m.decompose(child.position,child.quaternion,child.scale);child.updateMatrixWorld(true);return child}
// Why a chassis cannot go in a rack at a unit, or "" if it can. The two mountings do not mix: ears and slide rails need square-hole
// rails, and a busbar clip needs a busbar.
export function refusal(rack,chassis,n){const r=rack.userData,c=chassis.userData;
  if(r.kit_kind!=="rack"||c.kit_kind!=="chassis")return"a chassis goes in a rack";
  if(r.kit_standard!==c.kit_standard)return`${c.kit_standard} gear does not mount in an ${r.kit_standard} rack`;
  if(!Number.isInteger(n)||n<1||n+c.kit_units-1>r.kit_units)return`units ${n} to ${n+c.kit_units-1} are not all in a ${r.kit_units} unit rack`;
  return""}
// Mount a chassis with its lowest unit at n (1 is the bottom). Throws with the reason if it cannot go there.
export function mount(THREE,rack,chassis,n){const why=refusal(rack,chassis,n);if(why)throw new Error(why);
  return snap(THREE,anchors(rack)[unit(rack,n)],chassis,anchors(chassis).mount)}
// Seat a GPU in a chassis position, 1 to the number of positions.
export function seat(THREE,chassis,gpu,k){const a=anchors(chassis)["gpu"+k];if(!a||gpu.userData.kit_kind!=="gpu")throw new Error("no GPU position "+k);
  return snap(THREE,a,gpu,anchors(gpu).mount)}
'''


def main():
    # This clears the scene it starts in. It must never do that to somebody's open work, so it runs only in a background Blender with no file open.
    if not bpy.app.background or bpy.data.filepath:
        raise SystemExit("td_kit.py builds in a Blender of its own: blender --background --factory-startup --python tools/td_kit.py")
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    repo = Path(argv[0]).resolve() if argv else Path(__file__).resolve().parents[1]
    cast = repo / "cms" / "cast"; blend = cast / "source" / "kit-rack-gpu.blend"; blend.parent.mkdir(parents=True, exist_ok=True)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    mats = materials(); built = {"version": VERSION, "blender": bpy.app.version_string, "files": {}}; x = 0.0
    for make, key in ((rack_eia, "rack-eia"), (rack_orv3, "rack-orv3"), (chassis, "chassis-4u-eia"), (chassis, "chassis-4u-orv3"), (gpu, "gpu-fhfl")):
        p = make(mats, key) if make is chassis else make(mats); tris = p.finish(); path = cast / p.spec["file"]; p.export(path)
        data = path.read_bytes(); built["files"][p.spec["file"]] = {"part": key, "triangles": tris, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(), "anchors": len(p.anchors)}
        p.root.location.x = x; x += 0.9                                # side by side in the source file; each was exported at the origin
        print("KIT", p.spec["file"], tris, "triangles", len(data), "bytes", len(p.anchors), "anchors")
    note = bpy.data.texts.new("KIT-README"); note.write("Total Demolition rack, chassis and GPU kit, " + VERSION + ".\nBuilt by tools/td_kit.py; change the numbers there and build again.\n"
                                                        "Each part was exported with its root at the origin; the roots are moved apart here only so they can be seen side by side.\n\n" + json.dumps(SPEC, indent=1))
    (cast / "kit.js").write_text(KIT_JS.replace("__VERSION__", VERSION).replace("__SPEC__", json.dumps(SPEC, separators=(",", ":"))), encoding="utf-8", newline="\n")
    (repo / "tools" / "td-kit.built.json").write_text(json.dumps(built, indent=1) + "\n", encoding="utf-8", newline="\n")
    bpy.context.preferences.filepaths.save_version = 0                   # no .blend1 beside it; this process was started with factory settings and saves none
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True, copy=True, check_existing=False)
    print("KIT saved", blend, blend.stat().st_size, "bytes")


main()
