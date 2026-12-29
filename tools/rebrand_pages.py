"""The generated pages in the CMS template folder (facilities, places, companies): the ODC Matrix name and logo.

  python3 rebrand_pages.py FOLDER            shows what would change
  python3 rebrand_pages.py FOLDER --write    changes the files (back the folder up first)
Replaces the old name, points the header logo at brand/logo.svg and puts Command Center in the menu where it is missing.
Safe to run twice. Only .html, .txt, .json and .geojson files are touched; page code comes from tools/cms-refresh.js.
"""
import os, re, sys
OLD, NEW = "Only Data" + " Centers", "ODC Matrix"
IMG = re.compile(r'(<a class="brand[^"]*"[^>]*>\s*)<img\b[^>]*>')
LOGO = r'\1<img src="brand/logo.svg" alt="ODC Matrix" height="44" width="197" decoding="async">'
MAP = '<a href="map.html">Map</a>'
def fix(name, s):
    s = s.replace(OLD, NEW)
    if name.endswith(".html") and "tc-header" in s:
        s = re.sub(r'<p class="wrap made">.*?</p>', '<p class="wrap made">© 2027 · Design by <a href="https://tenshisystems.com/">Tenshi Systems</a></p>', s, flags=re.S)
        s = IMG.sub(LOGO, s, count=1)
        s = s.replace('<a href="sources.html">Sources</a>', '<a href="sources.html">Credits</a>')
        head = s.split("</header>")[0]
        if MAP in head and 'href="command.html"' not in head:
            s = s.replace(MAP, MAP + '<a href="command.html">Command Center</a>', 1)
    return s
def main():
    root, write, n, left = sys.argv[1], "--write" in sys.argv, 0, 0
    for d, dirs, names in os.walk(root):
        dirs[:] = [x for x in dirs if x not in ("versions", "vendor", "fonts", "blocks")]
        for f in names:
            if not f.endswith((".html", ".txt", ".json", ".geojson")): continue
            p = os.path.join(d, f)
            raw = open(p, encoding="utf-8", newline="").read(); s = fix(f, raw)
            left += OLD in s
            if s != raw:
                n += 1
                if write:
                    st = os.stat(p); t = p + ".new"
                    with open(t, "w", encoding="utf-8", newline="") as h: h.write(s)
                    os.chmod(t, st.st_mode & 0o777)
                    if hasattr(os, "chown"): os.chown(t, st.st_uid, st.st_gid)
                    os.replace(t, p)
    print(("changed" if write else "would change"), n, "files; old name left in", left)
main()
