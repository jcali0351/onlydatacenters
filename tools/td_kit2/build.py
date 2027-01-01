"""KIT-002 · builds the parts: from a part's module to Blender objects, a .glb for each level, and the numbers of what was built.

A part is a module in tools/td_kit2/parts with
    KEY      "fan-8038"
    SPEC     its numbers in millimetres and where each comes from (see parts/_template.py)
    build(p) models it with the kernel; p.lod is 0 (close), 1 (middle) or 2 (far)
    pictures()   optional: {name: labels.Sheet}, the part's label pictures

Owner: Fable (visual direction).
"""
import bpy, hashlib, importlib, json, math, pkgutil
from pathlib import Path
from mathutils import Matrix, Vector
from . import core, glb, mats

LEVELS = ("", "-lod1", "-lod2")
SKIP = ("file", "root", "sources", "budget", "must_show", "notes")      # not copied onto the model's root
_DIRS = {"+x": (1, 0, 0), "-x": (-1, 0, 0), "+z": (0, 1, 0), "-z": (0, -1, 0), "+d": (0, 0, -1), "-d": (0, 0, 1)}      # part axes, in glTF's frame


def modules(only=None):
    from . import parts
    found = {}
    for info in pkgutil.iter_modules(parts.__path__):
        if info.name.startswith("_"): continue
        m = importlib.import_module(parts.__name__ + "." + info.name)
        if only and m.KEY not in only: continue
        found[m.KEY] = m
    return found


def turn(out, up="+z"):
    """The glTF rotation (x, y, z, w) of an anchor whose +Z looks along part axis `out` and whose +Y looks along `up`."""
    if not out or (out == "-d" and up == "+z"): return None
    z = Vector(_DIRS[out]); y = Vector(_DIRS[up]); x = y.cross(z)
    q = Matrix((x, y, z)).transposed().to_quaternion()
    return (q.x, q.y, q.z, q.w)


def make(mod, lod, pics=None, images=None):
    """Build one level of a part in the open Blender file. Returns (part, root object, [(node, object)], what check found)."""
    p = core.Part(mod.KEY, mod.SPEC, lod); mod.build(p); flick = p.flicker(); lo, hi, ext = p.size(); meshes = p.finish()
    spec = mod.SPEC; rootname = spec["root"]; col = bpy.data.collections.new(rootname + ("" if lod == 0 else ".lod%d" % lod)); bpy.context.scene.collection.children.link(col)
    root = bpy.data.objects.new(rootname, None); root.empty_display_size = 0.02; col.objects.link(root)
    for k, v in spec.items():
        if k not in SKIP: root["kit_" + k] = json.dumps(v) if isinstance(v, (list, dict)) else v
    root["kit_version"] = core.VERSION; root["kit_part"] = mod.KEY; root["kit_lod"] = lod
    objs = []
    for node, me in meshes.items():
        used = sorted({poly.material_index for poly in me.polygons}); remap = {old: new for new, old in enumerate(used)}
        for poly in me.polygons: poly.material_index = remap[poly.material_index]
        for old in used: me.materials.append(mats.blender(p.mats[old], images))
        o = bpy.data.objects.new(node, me); o.parent = root; o.location = p.pivots.get(node, Vector((0, 0, 0))) * core.MM; col.objects.link(o)
        o["kit_materials"] = json.dumps([p.mats[old] for old in used]); objs.append((node, o))
    for name, a in p.anchors.items():
        e = bpy.data.objects.new("snap_" + name, None); e.empty_display_type = "ARROWS"; e.empty_display_size = 0.01; e.parent = root; e.location = Vector(a["at"]) * core.MM; col.objects.link(e)
        for k, v in a["props"].items(): e[k] = v
        if a["out"]: e["kit_out"] = a["out"]
    problems = list(p.problems) + ["%s: two faces flicker in %s near %s mm (%.2f mm2 shared)" % ((mod.KEY,) + f) for f in flick[:12]]
    if len(flick) > 12: problems.append("%s: and %d more flickering pairs" % (mod.KEY, len(flick) - 12))
    p.extent = (tuple(round(v, 3) for v in lo), tuple(round(v, 3) for v in hi), tuple(round(v, 3) for v in ext)); p.flickers = len(flick)
    return p, root, objs, problems


def export(path, mod, p, root, objs, pictures, uvs):
    extras = {k: root[k] for k in root.keys() if k.startswith("kit_")}
    nodes = [(node, o.data, tuple(o.location), json.loads(o["kit_materials"])) for node, o in objs]
    anchors = [(name, tuple(Vector(a["at"]) * core.MM), turn(a["out"], a["props"].get("kit_up", "+z")), {k: v for k, v in a["props"].items() if k != "kit_up"}) for name, a in p.anchors.items()]
    stats = glb.write(path, mod.SPEC["root"], extras, nodes, anchors, pictures, uvs=uvs, generator="td_kit2 %s, Blender %s" % (core.VERSION, bpy.app.version_string))
    data = Path(path).read_bytes(); stats["sha256"] = hashlib.sha256(data).hexdigest()
    return stats


def build(keys=None, out=None, repo=None, levels=(0, 1, 2), spread=True):
    """Build parts into the open Blender file and write their .glb files. Returns {key: {...}} for the built report."""
    repo = Path(repo) if repo else Path(__file__).resolve().parents[2]; out = Path(out) if out else repo / "cms" / "cast"; out.mkdir(parents=True, exist_ok=True)
    built = {}; x = 0.0
    for key, mod in sorted(modules(keys).items()):
        sheets = mod.pictures() if hasattr(mod, "pictures") else {}; pngs = {n: s.png() for n, s in sheets.items()}; images = {n: s.image() for n, s in sheets.items()}
        entry = {"root": mod.SPEC["root"], "kind": mod.SPEC.get("kind"), "levels": [], "problems": [], "pictures": {n: {"pixels": [s.w, s.h], "bytes": len(pngs[n]), "sha256": hashlib.sha256(pngs[n]).hexdigest()} for n, s in sheets.items()}}
        for lod in levels:
            p, root, objs, problems = make(mod, lod, sheets, images); path = out / (mod.SPEC["file"] + LEVELS[lod] + ".glb")
            stats = export(path, mod, p, root, objs, pngs, uvs=(lod == 0)); stats.update({"file": path.name, "lod": lod, "size_mm": list(p.extent[2]), "low_mm": list(p.extent[0]), "high_mm": list(p.extent[1]), "anchors": len(p.anchors), "pieces": p.shells, "flicker": p.flickers})
            budget = mod.SPEC.get("budget")
            if budget and stats["triangles"] > budget[lod]: problems.append("%s level %d: %d triangles, over its budget of %d" % (key, lod, stats["triangles"], budget[lod]))
            entry["levels"].append(stats); entry["problems"] += problems
            if lod == 0: entry["anchors"] = {n: [round(c, 4) for c in a["at"]] for n, a in p.anchors.items()}
            if spread:
                root.location.x = x; root.location.y = lod * 0.6
            for node, o in objs: o.name = mod.SPEC["root"] + ("" if lod == 0 else ".lod%d" % lod) + ":" + node; o.data.name = o.name
            print("KIT2 %-34s %7d triangles %7d vertices %8d bytes  %s" % (path.name, stats["triangles"], stats["vertices"], stats["bytes"], "; ".join(problems) or "ok"))
        if spread: x += max(0.25, entry["levels"][0]["size_mm"][0] * core.MM + 0.15)
        built[key] = entry
    return built
