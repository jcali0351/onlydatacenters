"""Shared HTML renderer for Midnight, the read-only engines and the forum.

Assets are served once at the website edge. The Python package needs only its
registry, Community helpers and the shared header template when installed on a separate host.
"""
from functools import lru_cache
from html import escape, unescape
from pathlib import Path
import re

from .registry import CHANNELS, ENGINE, ROUTES
from .hub_navigation import HOOKS, category_icon, community

PACKAGE = Path(__file__).resolve().parent
ROOT = PACKAGE.parents[1]
HEADER = PACKAGE / "header.html"
if not HEADER.exists():
    HEADER = ROOT / "cms/midnight/header.html"

ORIGIN = "https://odcmatrix.com"
CARD = ORIGIN + "/media/odc-matrix-card-f76409.png"
REV = "kinetic-1"

# This small script runs before paint, including under the forum's self-only CSP.
HEAD = f"""<script src="/static/js/odc-preferences.js?v={REV}"></script>
<link rel="stylesheet" href="/static/css/odc-busbar.css?v={REV}">
<link rel="stylesheet" href="/static/css/odc-heroes.css?v={REV}">
<link rel="stylesheet" href="/static/css/odc-kinetic.css?v={REV}">
<script defer src="/static/js/odc-kinetic.js?v={REV}"></script>
<script defer src="/static/js/odc-busbar.js?v={REV}"></script>
<script defer src="/static/js/odc-workbench.js?v={REV}"></script>"""

ICONS = (
    'M3 12h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18ZM12 3a9 9 0 1 0 .1 0Z',
    'M5 3h14v18H5ZM5 9h14M5 15h14M8 6h3M8 12h3M8 18h3',
    'M2 12h4l3-9 5 18 3-9h5',
    'M3 9l9-6 9 6H3ZM6 12v6m6-6v6m6-6v6M3 21h18',
    'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
)

def normalized(path):
    if path == "/studio/rack.html":
        return "/studio/"
    if path.endswith("/index.html"):
        return path[:-10]
    if path.startswith("/tech/hardware/") and path != "/tech/hardware/compare":
        return "/tech/hardware"
    if path.startswith("/tech/vendors/"):
        return "/tech/vendors"
    if path.startswith("/forum/"):
        return "/forum"
    if path.startswith("/learn-"):
        return path if path in ROUTES else "/glossary.html"
    if path in ("/projects.html", "/history.html", "/pipeline.html"):
        return "/live/pipeline"
    if path in ("/careers.html", "/models.html", "/compute.html", "/about.html",
                "/contact.html", "/sources.html", "/privacy.html", "/terms.html"):
        return "/studio/"
    return path if path in ROUTES else "/"


def bus(path):
    for number, (label, _, groups) in enumerate(CHANNELS, 1):
        if any(d.path == path for _, links in groups for d in links):
            return f"{number:02}", label
    return "01", CHANNELS[0][0]


def channel(number, name, active, mobile=False):
    current = ' data-active="true"' if number == active else ''
    if mobile:
        icon = ICONS[int(number) - 1]
        glyph = (f'<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" '
                 f'fill="none" stroke="currentColor" stroke-linejoin="round" '
                 f'stroke-linecap="round" stroke-width="1.6"><path d="{icon}"/></svg>')
        if number == "03":
            name = "Sims"
        if number == "05":
            name = "Studio"
    else:
        glyph = f'<i aria-hidden="true">{number}</i>'
    return (f'<button class="odc-channel" data-channel="{number}"{current} '
            f'popovertarget="odc-bay-{number}" aria-controls="odc-bay-{number}">'
            f'{glyph}<span>{escape(name)}</span></button>')


def destination(d, path):
    current = ' aria-current="page"' if d.path == path else ''
    return (f'<a href="{d.path}"{current} data-preview-mode="{d.mode}" data-population="{d.population}" '
            f'data-public="{escape(d.summary)}" data-engineer="{escape(d.detail)}">'
            f'{category_icon(d.path)}<span>{escape(d.name)}</span><i aria-hidden="true">↗</i></a>')


def board(number, name, question, groups, path):
    columns = ''.join(
        f'<div class="odc-bank"><strong>{escape(group)}</strong>' +
        ''.join(destination(d, path) for d in links) + '</div>'
        for group, links in groups
    )
    return f"""<div class="odc-switchboard odc-ui" id="odc-bay-{number}" popover="auto" data-channel="{number}">
  <div class="odc-board-head">
    <i aria-hidden="true">{number}</i><strong>{escape(name)}</strong><span>{escape(question)}</span>
    <button popovertarget="odc-bay-{number}" popovertargetaction="hide" aria-label="Close switchboard">×</button>
  </div>
  <div class="odc-patch">
    <div class="odc-preview" aria-hidden="true">
      <div class="odc-scope"></div><strong></strong><p></p><div class="odc-count"></div>
    </div>
    <nav class="odc-banks" aria-label="{escape(name)}" data-columns="{len(groups)}">{columns}</nav>
  </div>
  <div class="odc-pulse" data-pulse="full" aria-label="Data coverage"></div>
</div>"""


@lru_cache(maxsize=160)
def _bar(path, sector, chrome, localized):
    active, name = bus(sector)
    buttons, thumb, boards = [], [], []
    for idx, (label, question, groups) in enumerate(CHANNELS, 1):
        number = f"{idx:02}"
        buttons.append(channel(number, label, active))
        thumb.append(channel(number, label, active, True))
        boards.append(board(number, label, question, groups, path))
    trigger, panel = community(path)
    buttons.append(trigger)
    thumb.append(trigger)
    boards.insert(0, panel)
    values = dict(ACTIVE=active, NAME=escape(name), CHROME=chrome,
                  HOME=' aria-current="page"' if path == "/" else "",
                  LANGUAGE='<div class="odc-language"></div>' if localized else "",
                  BUTTONS=''.join(buttons), THUMB=''.join(thumb), PANELS=''.join(boards))
    return re.sub(r'@@(\w+)@@', lambda m: values[m[1]], HEADER.read_text(encoding="utf8"))


def bar(path, localized=False):
    if path.endswith('/index.html'):
        path = path[:-10]
    chrome = "compact" if path in {"/studio/engineer.html", "/studio/arcade.html"} else "full"
    html = _bar(path if path in ROUTES or path in ('/', '/careers.html', '/blog.html') else '', normalized(path), chrome, localized)
    # Forum CSP permits same-origin stylesheets only. Its SVG uses the identical
    # stroke order from the stylesheet, without emitting inline declarations.
    if path.startswith('/forum'):
        html = re.sub(r' style="--[in]:[0-9]"', '', html)
    return html


def head(path):
    extra = ""
    inspector = path.startswith("/tech/hardware/") and path != "/tech/hardware/compare"
    illustrated = inspector or path in (
        "/tech/catalog", "/tech/stack", "/inside.html", "/tech/hardware",
        "/learn-chips.html", "/field-guide.html", "/tools/rack-lab",
    )
    if illustrated:
        for group in ("systems", "plant", "links"):
            extra += f'<script defer src="/static/js/odc-cutaway-{group}.js?v=1"></script>'
    if illustrated or path == "/learn-cooling.html":
        extra += ('<link rel="stylesheet" href="/static/css/odc-cutaway.css?v=1">'
                  '<script defer src="/static/js/odc-cutaway.js?v=1"></script>')
    if path == "/directory.html":
        extra += ('<link rel="stylesheet" href="/static/css/odc-directory.css?v=1">'
                  '<script defer src="/static/js/odc-directory.js?v=1"></script>')
    if path in ("/tech/teardown", "/sim/800v-sst"):
        extra += f'<script defer src="/static/js/odc-thermal.js?v={REV}"></script>'
    if inspector:
        extra += f'<script defer src="/static/js/odc-model.js?v={REV}"></script>'
    if path in ("/", "/tech/hardware", "/tech/vendors", "/tools/bom-studio", "/live/grid", "/tools.html",
                "/ai-hub.html", "/tech/catalog", "/sim/scale-across", "/studio/", "/jobs/",
                "/learn-cooling.html", "/chips.html", "/ai.html", "/learn-chips.html",
                "/inside.html", "/tech/stack", "/field-guide.html", "/sim/800v-sst") or path.startswith(("/legal/", "/forum")):
        extra += f'<script defer src="/static/js/odc-tour-player.js?v={REV}"></script>'
    return HEAD + extra + HOOKS


def engine(html, path):
    """Finish an HTML document after its route-specific renderer has supplied its content."""
    from .footer_page import enhance
    if 'id="odc-busbar"' in html:
        return enhance(html)
    route = ROUTES[normalized(path)]
    original = unescape(re.search(r'<title>(.*?)</title>', html, re.S)[1]).split(" | ")[0]
    title = route.name
    summary = route.summary
    if path.startswith('/tech/') and path not in ROUTES:
        title = original
        summary = f"Review {title} in the ODC Matrix {route.name.lower()} and follow the supporting product records."
    if path.startswith('/forum/'):
        title += " · " + path.rsplit("/", 1)[-1].replace("-", " ").title()
    if path == "/tech/hardware" or path == "/tech/teardown":
        title = {"Hardware Index": "Hardware index", "Rack Anatomy X-Ray": "Rack anatomy X-Ray"}[title]
    canonical = escape(ORIGIN + path)
    full = escape(title) + " | ODC Matrix"
    desc = escape(summary)
    before, body = html.split('</head>', 1)
    before = re.sub(r'<title>.*?</title>|<meta (?:name="(?:description|twitter:card)"|property="og:[^"]+")[^>]*>|<link rel="canonical"[^>]*>', '', before, flags=re.S)
    before += f"""<title>{full}</title><meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}"><meta property="og:url" content="{canonical}">
<meta property="og:title" content="{full}"><meta property="og:description" content="{desc}">
<meta property="og:type" content="website"><meta property="og:image" content="{CARD}">
<meta name="twitter:card" content="summary_large_image">{head(path)}</head>"""
    if '<h1' not in body:
        body = body.replace('<main>', f'<main><h1>{escape(title)}</h1><p>{desc}</p>', 1)
    elif 'id="dek"></p>' in body:
        body = body.replace('id="dek"></p>', f'id="dek">{desc}</p>', 1)
    elif path == '/twin':
        body = body.replace('</h1>', f'</h1><p class="odc-sr">{desc}</p>', 1)
    elif not path.startswith('/forum') and 'id="dek"' not in body:
        body = body.replace('</h1>', f'</h1><p>{desc}</p>', 1)
    if '@@BUSBAR@@' not in body:
        raise ValueError(f"Missing shared header on {path}")
    return enhance(before + body.replace('@@BUSBAR@@', bar(path), 1))


def sitemap():
    records = "".join(f'<url><loc>{ORIGIN}{p}</loc></url>\n' for p in sorted(ENGINE))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + records + '</urlset>\n').encode()
