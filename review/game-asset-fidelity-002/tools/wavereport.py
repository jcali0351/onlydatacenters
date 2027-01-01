# python wavereport.py OUT_DIR REVIEW_DIR : tables for the room report from the harness runs, and the pictures as JPEG pairs
import json, sys, os
from pathlib import Path
from PIL import Image
out, review = Path(sys.argv[1]), Path(sys.argv[2])
VIEWS = ["door", "front-close", "front-oblique", "row-end", "aisle", "aisle-mid", "rear-close", "outside"]
runs = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in out.glob("*.json")}
def pics(label, folder):
    (review / folder).mkdir(parents=True, exist_ok=True); n = 0
    for k, v in enumerate(VIEWS):
        src = out / f"{label}-{v}.png"
        if src.exists():
            Image.open(src).convert("RGB").save(review / folder / f"{k+1:02d}-{v}.jpg", quality=88, optimize=True); n += 1
    return n
if "before-high" in runs: print("before pictures", pics("before-high", "before"))
if "after-high" in runs: print("after pictures", pics("after-high", "after"))
f = lambda x: f"{x:,}"
if "before-high" in runs and "after-high" in runs:
    b, a = runs["before-high"], runs["after-high"]
    print("\n| where the player stands | draws before | draws after | triangles before | triangles after | racks: near / mid / far | rack triangles | rack draws | ms a frame before | after |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for v in VIEWS:
        x, y = b["views"][v], a["views"][v]; r = y.get("racks") or {}
        print(f"| {v} | {x['calls']:.0f} | {y['calls']:.0f} | {f(x['triangles'])} | {f(y['triangles'])} | {r.get('near')} / {r.get('mid')} / {r.get('far')} | {f(r.get('triangles',0))} | {r.get('draws')} | {x['mean']:.2f} | {(y['mean']+y['again']['mean'])/2:.2f} |")
for label in sorted(runs):
    d = runs[label]
    if not d.get("hasRacks") or not d["racks"] or d["racks"]["state"] != "on": continue
    print(f"\n{label}: same page, racks drawn against racks hidden")
    print("| view | near / mid / far (unseen) | rack triangles | draws added | triangles added to the frame | ms a frame hidden | ms drawn | difference |")
    print("|---|---|---|---|---|---|---|---|")
    tot = []
    for v in VIEWS:
        y = d["views"][v]; r = y["racks"]; h = y["hidden"]; on = (y["mean"] + y["again"]["mean"]) / 2; tot.append(on - h["mean"])
        print(f"| {v} | {r['near']} / {r['mid']} / {r['far']} ({r.get('unseen',0)}) | {f(r['triangles'])} | {y['calls']-h['calls']:+.0f} | {f(y['triangles']-h['triangles'])} | {h['mean']:.2f} | {on:.2f} | {on-h['mean']:+.2f} |")
    print(f"mean difference over the eight views: {sum(tot)/len(tot):+.3f} ms")
for label in sorted(runs):
    d = runs[label]; r = d.get("racks") or {}
    print(f"\n{label}: tier {d['tier']}, ready {d['readyMs']} ms, scenery {d['sceneryMs']} ms, racks {d.get('racksMs')} ms, state {r.get('state')}, ms {json.dumps(r.get('ms'))}, built {r.get('built')}, late {r.get('late')}, kit files {[a[1] for a in d['asked']]}, programs menu {d['programsAtMenu']} end {d['programsAtEnd']}, errors {len(d['errors'])}, chunks {d['stats0']}")
    if d.get("gaps"): print("  worst frame gap in the 1.5 s after each move, ms (new programs): " + ", ".join(f"{g['name']} {g['worst']} ({g['programs']})" for g in d["gaps"]))
