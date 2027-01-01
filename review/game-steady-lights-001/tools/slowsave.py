# python slowsave.py DST_DIR "build label:name=path.json" ... : compact copies of slow.cjs runs, without this machine's paths, and a table of them
import json, sys
from pathlib import Path
dst = Path(sys.argv[1]); dst.mkdir(parents=True, exist_ok=True)
KEEP = ["scenario", "query", "phone", "mbps", "latencyMs", "hold", "held", "mode", "delayMs", "watchedMs", "walkMs", "viewport", "readyMs", "choice", "openMs", "clickedMs", "releasedAt", "toRunMs", "toMoveMs", "worstGapMs",
        "gaps", "gapTotalMs", "frames", "medianMs", "builds", "buildMs", "layerBuilds", "layerUploads", "decodes", "readbacks", "lightLog", "run", "stored", "box", "programs", "scenery", "moved", "card", "errors"]
rows = []
for arg in sys.argv[2:]:
    label, src = arg.split("=", 1); build, name = label.split(":", 1); d = json.loads(Path(src).read_text(encoding="utf-8"))
    out = {"build": build, **{k: d[k] for k in KEEP if k in d}}
    out["shaderBuildsAfterClick"] = (d.get("at") or {}).get("builds")
    if (d.get("at") or {}).get("what"): out["builtFor"] = d["at"]["what"]  # when, how long, and the materials that use the shader
    if (d.get("net") or {}).get("late"): out["arrivedLate"] = d["net"]["late"]  # files that arrived more than a minute into the game: when, bytes, name
    probe = {k: d[k] for k in ("work", "long", "waits", "slowCalls") if k in d}  # slowprobe.cjs: frames whose own work is over 30 ms, tasks over 50 ms, waits for the card, calls to the card over 4 ms
    if probe: out["probe"] = probe
    s = d.get("surf") or {}; out["layers"] = {k: s.get(k) for k in ("version", "enabled", "on", "later", "loading", "ready", "failed")}
    n = d.get("net") or {}; out["net"] = {k: n.get(k) for k in ("beforeClickMB", "beforeClickLayersMB", "afterClickMB", "afterClickLayersMB", "layerFilesAfter")}
    out["tier"] = (d.get("menu") or {}).get("tier")
    if "variants" in d: out["variants"] = d["variants"]
    text = json.dumps(out, indent=1); assert "Users" not in text and "\\\\" not in text, name
    (dst / (name + ".json")).write_text(text, encoding="utf-8", newline="\n")
    v = d.get("variants") or {}; la, lb = v.get("lightsAtMenu") or {}, v.get("lightsInGame") or {}
    rows.append(f"| {build} | {'phone' if d.get('phone') else 'desktop'} | {d['scenario']}{' ' + d['query'] if d.get('query') else ''} | {d.get('delayMs', 0) // 1000} s | {la.get('PointLight', '') if v else ''} > {lb.get('PointLight', '') if v else ''} | {d.get('toRunMs')} | {d.get('toMoveMs')} | "
                f"{d.get('worstGapMs')} | {d.get('builds')} ({d.get('buildMs')} ms) | {v.get('newOnMaterialsThatHadOne', 'not recorded')} | {json.dumps(v.get('diffs')) if v else ''} | {len(d.get('errors') or [])} | `{name}` |")
print("| build | screen | scenario | click after the menu opened | point lights, menu > game | click to running, ms | to first movement, ms | worst gap, ms | shaders built after the click | second shaders for materials the menu had drawn | how they differ (key position: from>to) | errors | file |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
print("\n".join(rows))
