"""Take the three entries removed from the catalogue on 2026-12-29 (not data centers) out of the generated pages.

  python drop_sites.py <template folder> [--write]

Deletes their pages (and Macomb County's, which had no other site), drops every list entry that links to them, and lowers
the totals on the place pages, the downloads and the sitemaps. Safe to run twice.
"""
import csv, io, json, re, sys
from pathlib import Path

root, write = Path(sys.argv[1]), "--write" in sys.argv
IDS = {"n7578821329", "n8641856300", "n8886930999"}
GONE = ["data-center-all-about-serving-process-server-chandler.html", "data-center-chick-fil-a-hiring-center-macomb-county.html",
        "data-center-computer-cafe-jharkhand.html", "data-centers-in-macomb-county-michigan.html"]
PLACES = {"arizona": (50, 49, "Arizona"), "maricopa-county-arizona": (48, 47, "Maricopa County, Arizona"), "michigan": (13, 12, "Michigan"),
          "india": (70, 69, "India"), "united-states": (1185, 1183, "United States")}
g = "|".join(re.escape(x) for x in GONE)
ITEM = re.compile(r'<li><a href="(?:' + g + r')">(?:(?!</li>).)*</li>', re.S)
CHIP = re.compile(r'<a href="(?:' + g + r')">[^<]*<b>[\d,]+</b></a>')
changed, items, chips, counts = {}, 0, 0, 0
for p in sorted(root.glob("*.html")):
    if p.name in GONE: continue
    raw = p.read_bytes().decode("utf-8"); t = raw
    t, n = ITEM.subn("", t); items += n
    t, n = CHIP.subn("", t); chips += n
    for slug, (a, b, name) in PLACES.items():
        A, B = f"{a:,}", f"{b:,}"
        t, n = re.subn(r'(<a href="data-centers-in-' + slug + r'\.html">[^<]*<b>)' + A + r"(</b>)", r"\g<1>" + B + r"\2", t); counts += n
        if p.name == f"data-centers-in-{slug}.html":
            t, n = re.subn(r"(?<![\d,])" + A + r"( data center sites in )", B + r"\1", t); counts += n
            t, n = re.subn(r"(Every site \()" + A + r"\)", r"\g<1>" + B + ")", t); counts += n
    if p.name == "data-centers-in-michigan.html": t = re.sub(r"<span>Dennis Sampier <b>1</b></span>", "", t)
    if t != raw: changed[p] = t.encode("utf-8")
for f in ("sitemap-sites.txt", "sitemap-places.txt"):
    p = root / f; raw = p.read_bytes().decode("utf-8"); t = "".join(l for l in raw.splitlines(True) if not any(l.strip().endswith("/" + x) for x in GONE))
    if t != raw: changed[p] = t.encode("utf-8")
p = root / "dc/pages.json"; d = json.loads(p.read_text("utf-8")); k = 0
for m in d.values():
    if isinstance(m, dict):
        for x in [x for x, v in m.items() if v in GONE]: del m[x]; k += 1
if k: changed[p] = json.dumps(d, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
p = root / "downloads/data-centers.csv"; raw = p.read_bytes().decode("utf-8"); rows = list(csv.reader(io.StringIO(raw, newline="")))
keep = [r for r in rows if r[0] not in IDS]
if len(keep) != len(rows):
    o = io.StringIO(newline=""); csv.writer(o).writerows(keep); changed[p] = o.getvalue().encode("utf-8")
p = root / "downloads/data-centers.geojson"; d = json.loads(p.read_text("utf-8")); n = len(d["features"])
d["features"] = [f for f in d["features"] if f["properties"]["id"] not in IDS]
if len(d["features"]) != n: changed[p] = json.dumps(d, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
p = root / "downloads/README.txt"; raw = p.read_bytes().decode("utf-8"); t = raw.replace("(3,637 sites)", "(3,634 sites)")
if t != raw: changed[p] = t.encode("utf-8")
left = [p.name for p in root.glob("*.html") if p.name not in GONE and any(x in changed.get(p, b"").decode("utf-8") or (p not in changed and x in p.read_text("utf-8")) for x in GONE)]
gone = [x for x in GONE if (root / x).exists()]
print(f"files {len(changed)}, list entries {items}, county chips {chips}, totals {counts}, csv {len(keep)-1}, geojson {len(d['features'])}, pages to delete {len(gone)}, links left {left[:5]}")
if write:
    for p, b in changed.items():
        with open(p, "r+b") as f: f.write(b); f.truncate()
    for x in gone: (root / x).unlink()
    print("written")
