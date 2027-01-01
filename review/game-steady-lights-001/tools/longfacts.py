# python longfacts.py run.json ... : the facts of a long watch
import json, sys
for f in sys.argv[1:]:
    d = json.load(open(f, encoding="utf-8")); b = d["shaderBuildsAfterClick"] if "shaderBuildsAfterClick" in d else d["at"]["builds"]
    print(f.split("/")[-1], "| watched", d.get("watchedMs"), "ms | worst gap", d["worstGapMs"], "| gaps over 250 ms", [g for g in d["gaps"] if g[1] > 250], "| gaps over 100 ms:", len([g for g in d["gaps"] if g[1] > 100]), "total", sum(g[1] for g in d["gaps"] if g[1] > 100), "ms",
          "| shader builds", d["builds"], f"({d['buildMs']} ms)", "| lights", d.get("lightLog"), "| second shaders for materials that had one", d["variants"]["newOnMaterialsThatHadOne"], "new materials", d["variants"]["newOnNewMaterials"])
    by = {}
    for g in d["gaps"]:
        if g[1] > 250:
            near = [x for x in b if g[0] - 50 <= x[0] <= g[0] + g[1] + 50]; by[g[0]] = (g[1], len(near), sum(x[1] for x in near))
    print("   big gaps [at ms: (length ms, shader builds inside, their ms)]", by)
    print("   how the second shaders differ", d["variants"]["diffs"])
