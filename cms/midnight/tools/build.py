"""Generate a separate tools workspace from the CMS shell. Leave CMS content intact."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent

def build(z, art, key):
    if "tools.html" in z.namelist():
        raise ValueError("The CMS has added tools.html. Reconcile it before publishing.")
    page = z.read("calculators.html").decode()
    title = re.search(r"<title>([^<]+)</title>",page)[1]
    description = re.search(r'<meta name="description" content="([^"]+)"',page)[1]
    page = page.replace(title,"Data center tools and interactive planning labs | ODC Matrix")
    page = page.replace(description,"Schedule AI workloads, test grid limits and compare batteries, cooling, rack space and energy rates in six interactive labs and eleven calculators.")
    page = page.replace("https://odcmatrix.com/calculators.html","https://odcmatrix.com/tools.html")
    page = page.replace('"name": "Data center calculators"','"name": "Data center tools"')
    before, rest = page.split('<main id="main">',1)
    body, after = rest.split('</main>',1)
    calculators = re.findall(r'<h2>(.*?)</h2><p>.*?</p><div class="dc-calc-([a-z]+)"></div>',body,re.S)
    if len(calculators)!=11:
        raise ValueError("Check current calculator list")
    mounts = ''.join(f'<section data-calculator="{k}" hidden><h2>{t}</h2><div id="calc-{k}" class="dc-calc-{k}"></div></section>' for t,k in calculators if k!="tiers")
    def asset(f, content):
        name="brand/tools/"+f
        art[name]=content
        return name+"?v="+key(content)
    style=asset("tools.css",(ROOT/"tools.css").read_bytes())
    states=json.loads(z.read("dc/grid.json"))["us_states"]
    rates={k:[v["price"]["industrial"],v["price"].get("this","")] for k,v in states.items() if v.get("price",{}).get("industrial")}
    script=asset("tools.js",(ROOT/"model.js").read_bytes()+b"\n;(() => {\n'use strict';\nconst rates="+json.dumps(rates).encode()+b";\n"+(ROOT/"tools.js").read_bytes()+b"\n})();")
    before=before.replace('</head>',f'<link rel="stylesheet" href="{style}">\n</head>')
    after=after.replace('</body>',f'<script defer src="{script}"></script>\n</body>')
    main=(ROOT/"page.html").read_text(encoding="utf8").replace("<!-- CALCULATORS -->",mounts)
    return before+main+after
