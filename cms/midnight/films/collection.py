"""Short films for selected ODC Matrix articles, built into the static export."""
from html import escape
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent
# Each entry links the expanded viewer back to its primary article.
FILMS = {
    "grid": ("Grid", "Power across the landscape", "High-voltage lines carry power across long distances. A substation steps the voltage down before it reaches the data hall.", "learn-power"),
    "atlas": ("Sites", "Where campuses cluster", "Each light marks a site in the atlas. Taller lines show where more sites share a one-degree grid cell.", "learn-siting"),
    "aisle": ("Hall", "Down the cold aisle", "Facing rows of rack fronts draw in cool air. Fans push the heated air out the back, into a separate aisle.", "inside"),
    "fiber": ("Fiber", "A path through the cloud", "Each patch cord connects to a port. Inside the fiber, pulses of light carry data between network devices.", "learn-cloud"),
    "compute": ("Servers", "Behind the rack door", "A rack holds many servers. Each can report its own power, activity and fault status through lights on the front panel.", "learn-answering"),
    "silicon": ("Chips", "Inside an accelerator", "Six memory stacks flank the processor in this example. Keeping them close lets the chip move more data at once.", "learn-chips"),
    "cooling": ("Cooling", "A cold plate in motion", "Coolant enters on the left, absorbs heat as it crosses the copper channels and leaves on the right. Color shows the change in temperature.", "learn-cooling"),
    "training": ("Training", "How a network learns", "Blue shows a prediction moving forward. Amber traces the gradients back through the network so training can adjust the weights.", "learn-training"),
}
# Place films below the lead or within a relevant section. Leave interactive tools first on data pages.
PAGES = {
    "learn-chips": ("silicon", None),
    "learn-power": ("grid", None),
    "learn-cloud": ("fiber", None),
    "learn-cooling": ("cooling", "When water is used"),
    "learn-training": ("training", None),
    "learn-siting": ("atlas", "What a data center brings"),
    "learn-answering": ("compute", None),
    "learn-energy-per-answer": ("silicon", "Why the total still matters"),
    "inside": ("aisle", None),
    "field-guide": ("grid", None),
    "careers": ("aisle", None),
    "chips": ("silicon", "Three specs that drive hall design"),
    "what-runs-here": ("fiber", "Training sites and inference sites"),
    "compute": ("atlas", "How global AI compute is tracked"),
}

def catalog(assets, key):
    def asset(name):
        data = (ROOT/name).read_bytes()
        url = "brand/films/" + name
        assets[url] = data
        return url + "?v=" + key(data)

    data = [dict(id=k, label=v[0], title=v[1], caption=v[2], href=v[3]+".html",
                 still=asset(k+".webp"), movie=asset(k+".mp4")) for k,v in FILMS.items()]
    css = asset("player.css")
    script = "brand/films/player.js"
    assets[script] = ("(() => {\n'use strict';\nconst films = "+json.dumps(data)+";\n").encode() + (ROOT/"player.js").read_bytes() + b"\n})();\n"
    head = f'<link rel="stylesheet" href="{css}">\n  <script defer src="{script}?v={key(assets[script])}"></script>\n'
    template = (ROOT/"player.html").read_text(encoding="utf8")
    def insert(name, page):
        if not name.endswith(".html") or name[:-5] not in PAGES:
            return page
        film, section = PAGES[name[:-5]]
        item = data[list(FILMS).index(film)]
        markup = template.replace("__FILM__", film).replace("__POSTER__",item["still"])
        markup = markup.replace("__TITLE__",escape(item["title"])).replace("__CAPTION__",escape(item["caption"]))
        # Keep the heading and its text together if a CMS editor renames a section.
        marker = "<h2>"+section+"</h2>" if section else None
        if marker and page.count(marker)==1:
            pos = page.index(marker)
        else:
            lead = re.search(r'<p class="dc-lead">.*?</p>',page,re.S)
            if not lead:
                raise ValueError("Check the introduction in "+name)
            pos = lead.end()
        return (page[:pos]+markup+page[pos:]).replace("</head>",head+"</head>",1)
    return insert
