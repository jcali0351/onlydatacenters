"""GAME-ASSET-FIDELITY-003 · builds the KIT-002 server parts.

    blender --background --factory-startup --python tools/td_kit2_build.py -- [--out DIR] [--blend FILE] [part ...]

With no part named it builds every part in tools/td_kit2/parts and writes
    cms/cast/kit2-*.glb                        three levels of each part (metres, +Y up, front faces +Z)
    cms/cast/kit2.json                         the list of parts, files, sizes and anchors, for whoever loads them
    cms/cast/source/kit2-server-parts.blend    the source, every part and level in a collection of its own
    tools/td-kit2.built.json                   triangles, size and SHA-256 of each file
With parts named, or --out, it builds only those, into that folder, and leaves the lists and the source file alone.

It runs only in a background Blender with no file open, so it can never touch somebody's open work.
Owner: Fable (visual direction).
"""
import bpy, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from td_kit2 import build, core      # noqa: E402


def main():
    if not bpy.app.background or bpy.data.filepath:
        raise SystemExit("td_kit2_build.py builds in a Blender of its own: blender --background --factory-startup --python tools/td_kit2_build.py")
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; out = blend = None; keys = []
    while argv:
        a = argv.pop(0)
        if a == "--out": out = argv.pop(0)
        elif a == "--blend": blend = argv.pop(0)
        else: keys.append(a)
    repo = Path(__file__).resolve().parents[1]; whole = not keys and not out
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    built = build.build(keys or None, out, repo)
    problems = [q for e in built.values() for q in e["problems"]]
    if whole:
        report = {"version": core.VERSION, "blender": bpy.app.version_string, "parts": built}
        (repo / "tools" / "td-kit2.built.json").write_text(json.dumps(report, indent=1) + "\n", encoding="utf-8", newline="\n")
        mods = build.modules(); listing = {"version": core.VERSION, "units": "millimetres here; the models are in metres, +Y up, front facing +Z", "parts": {}}
        for key, e in built.items():
            spec = {k: v for k, v in mods[key].SPEC.items() if k not in ("file", "root", "budget", "sources")}
            listing["parts"][key] = {"root": e["root"], "files": [l["file"] for l in e["levels"]], "triangles": [l["triangles"] for l in e["levels"]], "bytes": [l["bytes"] for l in e["levels"]],
                                     "size": e["levels"][0]["size_mm"], "low": e["levels"][0]["low_mm"], "high": e["levels"][0]["high_mm"], "anchors": e.get("anchors", {}), "spec": spec}
        (repo / "cms" / "cast" / "kit2.json").write_text(json.dumps(listing, indent=1) + "\n", encoding="utf-8", newline="\n")
        # the same list, without the specifications, as a module: Studio publishes .js from cast, not .json
        short = {k: {"root": p["root"], "files": p["files"], "triangles": p["triangles"], "bytes": p["bytes"], "size": p["size"], "anchors": p["anchors"]} for k, p in listing["parts"].items()}
        (repo / "cms" / "cast" / "kit2.js").write_text("// The KIT-002 server parts, written by tools/td_kit2_build.py: do not edit by hand. Owner: Fable. Sizes and anchors in mm.\n// files: close, middle and far level. Full figures and sources: cast/kit2.json.\nexport const KIT2=" + json.dumps({"version": core.VERSION, "parts": short}, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
        blend = blend or str(repo / "cms" / "cast" / "source" / "kit2-server-parts.blend")
    if blend:
        Path(blend).parent.mkdir(parents=True, exist_ok=True)
        note = bpy.data.texts.new("KIT2-README"); note.write("Total Demolition server parts kit, " + core.VERSION + ".\nBuilt by tools/td_kit2_build.py from tools/td_kit2/parts; change the numbers there and build again.\nEach part was written to its .glb with its root at the origin; the roots are moved apart here only so they can be seen side by side.\n")
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True, copy=True, check_existing=False)
    print("KIT2 built %d parts, %d problems" % (len(built), len(problems)))
    for q in problems: print("KIT2 PROBLEM", q)
    if problems: raise SystemExit(1)


main()
