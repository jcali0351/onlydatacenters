"""GAME-ASSET-FIDELITY-003 · review pictures of one KIT-002 part, rendered with Cycles.

    blender --background --factory-startup --python tools/td_kit2_render.py -- PART OUT_DIR [--samples N] [--size W H] [--views a,b]

Writes PART-front.jpg, PART-rear.jpg (the part as built, studio light), PART-wire.jpg (every edge, to judge the topology) and
PART-levels.jpg (its three levels side by side). Builds the part in memory; writes no model file.
Owner: Fable (visual direction).
"""
import bpy, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from td_kit2 import build, studio      # noqa: E402

FILL = 1.3
VIEWS = {"front": (38, 24), "rear": (142, 22), "side": (-62, 16), "top": (20, 62), "back": (-142, 22)}


def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)


def main():
    if not bpy.app.background or bpy.data.filepath: raise SystemExit("td_kit2_render.py renders in a Blender of its own")
    argv = sys.argv[sys.argv.index("--") + 1:]; key, out = argv[0], Path(argv[1]); rest = argv[2:]; samples = 192; size = (1920, 1200); views = ["front", "rear", "wire", "levels"]
    while rest:
        a = rest.pop(0)
        if a == "--samples": samples = int(rest.pop(0))
        elif a == "--size": size = (int(rest.pop(0)), int(rest.pop(0)))
        elif a == "--views": views = rest.pop(0).split(",")
    out.mkdir(parents=True, exist_ok=True); mod = build.modules([key])[key]; scene = bpy.context.scene

    def fresh(levels=(0,)):
        clear(); sheets = mod.pictures() if hasattr(mod, "pictures") else {}; images = {n: s.image() for n, s in sheets.items()}; meshes = []; x = 0.0
        for lod in levels:
            p, root, objs, problems = build.make(mod, lod, sheets, images); root.location.x = x; x += p.extent[2][0] * 0.001 * 1.35 + 0.02; meshes += [o for _, o in objs]
        bpy.context.view_layer.update(); return meshes
    used = studio.cycles(scene, samples, size)
    for v in views:
        if v in VIEWS:
            meshes = fresh(); studio.stage(meshes); studio.camera(meshes, *VIEWS[v], fill=FILL); studio.shoot(out / ("%s-%s.jpg" % (key, v)))
        elif v == "wire":
            meshes = fresh(); studio.stage(meshes); studio.camera(meshes, *VIEWS["front"], fill=FILL); studio.wire(meshes); studio.shoot(out / ("%s-wire.jpg" % key), 64)
        elif v == "levels":
            meshes = fresh((0, 1, 2)); studio.stage(meshes); studio.camera(meshes, 30, 26, fill=1.1); studio.shoot(out / ("%s-levels.jpg" % key))
        print("KIT2 render", key, v, used)


main()
