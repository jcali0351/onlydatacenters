"""Render the independent Architecture Studio preview using the current Studio shell.

Run python -B -m intelligence.conduit.architecture STUDIO_INDEX OUTPUT_DIRECTORY
on the current export. The output directory must be new. No publishing step.
"""
import hashlib
import re
import sys
from html import escape
from pathlib import Path

from . import CARD, ORIGIN, ROOT, head
from .footer_page import enhance

PAGE = "/studio/architecture.html"
CSS = "/static/css/odc-architecture.css"
JS = "/static/js/odc-architecture.js"
TITLE = "Data center architecture studio | ODC Matrix"
DESCRIPTION = ("Compare four illustrated data center building forms, from a single edge module "
               "to a multi-hall campus. Explore space planning, walls and materials.")


def studio_navigation(studio):
    """Keep the exported Studio channel and current menu, without marking its hub as this page."""
    start = '<main id="main" class="studio-hub" data-studio>'
    hub = f'<link rel="canonical" href="{ORIGIN}/studio/">'
    active = '<a href="/studio/" aria-current="page"'
    if studio.count(hub) != 1 or studio.count(start) != 1 or studio.count("<body>") != 1:
        raise ValueError("Expected a current native Studio hub export")
    nav = studio.split(start, 1)[0].split("<body>", 1)[1]
    if (nav.count('id="odc-busbar"') != 1 or nav.count('data-bus="05"') != 1
            or nav.count(active) != 1 or '<main' in nav or '<script' in nav):
        raise ValueError("Review the Studio channel before rendering")
    return nav.replace(active, '<a href="/studio/"')


def render(studio):
    """Return three private static files. The supplied hub is read only."""
    files = {key: (ROOT / key[1:]).read_bytes() for key in (CSS, JS)}

    def version(key):
        return key + "?v=" + hashlib.sha256(files[key]).hexdigest()[:10]

    template = Path(__file__).with_suffix(".html").read_text(encoding="utf8")
    values = dict(TITLE=escape(TITLE), DESCRIPTION=escape(DESCRIPTION), CARD=escape(CARD),
                  URL=ORIGIN + PAGE, HEAD=head(PAGE), NAV=studio_navigation(studio.decode("utf8")),
                  STYLE=version(CSS), SCRIPT=version(JS))
    html = enhance(re.sub(r"@@([A-Z]+)@@", lambda m: values[m[1]], template))
    if html.count("odc-premium-footer") != 1 or "@@" in html:
        raise ValueError("Incomplete Architecture Studio shell")
    files[PAGE] = html.encode("utf8")
    return files


def main(studio, output):
    files = render(studio.read_bytes())
    output.mkdir(exist_ok=False)
    for name, content in files.items():
        path = output / name[1:]
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as stream:
            stream.write(content)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
