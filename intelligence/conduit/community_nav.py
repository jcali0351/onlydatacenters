"""Reversible Community dropdown for captured Conduit pages. No renderer hooks."""
from hashlib import sha256
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
NAV = (
    '<nav class="odc-channels" aria-label="Switchboard">',
    '<nav class="odc-thumb odc-ui" aria-label="Channels">',
)
ROUTES = (
    ('/news.html', 'News', 'Follow power, water and planning news.', 'paper'),
    ('/forum', 'Forums', 'Discuss projects and compare sources.', 'talk'),
    ('/jobs/', 'Jobs', 'Find openings by employer or location.', 'case'),
    ('/careers.html', 'Career guide', 'Explore eight roles in a data center.', 'book'),
    ('/careers/radar', 'Career paths', 'Match your skills to data center roles.', 'path'),
)
BLOG = ('/blog.html', 'Blog', 'Read the ODC Matrix Journal.', 'journal')
BLOG_PAGES = frozenset(('/', '/news.html', '/jobs/', '/careers.html', '/directory.html'))
ICONS = {
    'cap': ('M2 9l10-5 10 5-10 5L2 9Zm4 3v5l6 3 6-3v-5', 'M22 9v7m-1 3 1-3 1 3'),
    'fund': ('M3 8l9-5 9 5H3Zm0 12h18M6 11v6m4-6v6m4-6v6m4-6v6', 'M4 17h16M11 6h2'),
    'pen': ('M13 4H4v16h16v-8M7 8h4M7 16h3', 'M11 13l1-4 7-7 3 3-7 7-4 1Zm6-9 3 3'),
    'law': ('M12 3v17M6 21h12M3 7l9-2 9 2', 'M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7ZM2 14q3 5 6 0m8 0q3 5 6 0'),
    'atom': ('M12 2c6 0 6 20 0 20S6 2 12 2Zm-9 5c3-5 21 5 18 10S0 12 3 7Z',
             'M3 17C0 12 18 2 21 7S6 22 3 17Zm8-5a1 1 0 1 1 2 0 1 1 0 1 1-2 0'),
    'model': ('M2 8l10-5 10 5v9l-10 5-10-5V8Zm0 0 10 5 10-5m-10 5v9', 'M7 6l10 5v8M5 12v3l4 2v-3z'),
    'journal': ('M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M7 8h3M7 17h4',
                'M10 14l1-4 8-8 3 3-8 8-4 1ZM17 4l3 3'),
    'people': ('M15 20v-2a6 6 0 0 0-12 0v2M9 4a3.5 3.5 0 1 1-.01 0',
               'M16 5a3 3 0 0 1 0 6m1 2a5 5 0 0 1 4 5v2'),
    'paper': ('M5 20h14a2 2 0 0 0 2-2V8h-4M5 20a2 2 0 0 1-2-2V4h14v14a2 2 0 0 0 2 2',
              'M6 8h8M6 12h3v4H6zM12 12h2m-2 4h2'),
    'talk': ('M3 4h14v10H9l-5 4v-4H3zM7 8h6m-6 3h3',
             'M20 9h1v10h-2v3l-5-3h-4v-2'),
    'case': ('M3 7h18v13H3zM8 7V4h8v3', 'M3 11l7 2m4 0 7-2M10 12h4v3h-4z'),
    'book': ('M12 7Q7 4 2 5v13q5-1 10 2 5-3 10-2V5q-5-1-10 2v13',
             'M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1'),
    'path': ('M4 20v-5h5v-5h5V5h6M17 2l3 3-3 3',
             'M9 20h11v-9m-6 9v-5h6'),
}
PANEL = 'odc-community-panel'


def icon(key):
    body, accent = ICONS[key]
    return (f'<svg class="oc-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" '
            f'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true"><path d="{body}"/>'
            f'<path pathLength="1" d="{accent}"/></svg>')


def entry(route, current):
    url, title, description, key = route
    active = ' aria-current="page"' if current == url else ''
    return (f'<a href="{escape(url)}"{active}>{icon(key)}'
            f'<span><strong>{escape(title)}</strong><small>{escape(description)}</small></span>'
            '<svg aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" '
            'stroke-width="1.6" viewBox="0 0 20 20"><path d="M2 10h15m-6-6 6 6-6 6"/></svg></a>')


def fragments(current, *, include_blog=True):
    routes = ROUTES
    if include_blog and current in BLOG_PAGES:
        routes = (ROUTES[0], BLOG, *ROUTES[1:])
    return controls(''.join(entry(x, current) for x in routes))


def controls(content):
    trigger = (f'<button type="button" class="oc-trigger" popovertarget="{PANEL}" '
               f'aria-controls="{PANEL}">{icon("people")}<span>Community</span>'
               '<svg class="oc-chevron" aria-hidden="true" width="11" height="7" viewBox="0 0 11 7">'
               '<path d="M1 1l4.5 4.5L10 1" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>')
    panel = (f'<nav id="{PANEL}" popover="auto" aria-labelledby="oc-heading">'
             '<div class="oc-head"><strong id="oc-heading">Community</strong>'
             '<svg class="oc-sky" width="126" height="38" viewBox="0 0 126 38" fill="none" '
             'stroke="currentColor" stroke-linejoin="round" aria-hidden="true">'
             '<path d="M1 34h124M5 34V22l16-6 17 6v12m-17-18v18m13 0V11l18-8 17 8v23M34 11l18 8 17-8M52 19v15m13 0V22l14-6 14 6v12M79 16v18m10 0V15l14-6 17 6v19m-17-25v25"/>'
             '<path pathLength="1" d="M1 29h20l13-6h18l13 6h14l10-5h14l17-7h5"/></svg>'
             f'<button type="button" popovertarget="{PANEL}" popovertargetaction="hide" '
             'aria-label="Close Community"><svg width="16" height="16" viewBox="0 0 16 16" '
             'stroke="currentColor" stroke-width="1.7" aria-hidden="true">'
             '<path d="m3 3 10 10M3 13 13 3"/></svg></button></div>'
             + content + '</nav>')
    return trigger, panel


def _assets():
    def url(ext):
        path = f'static/{ext}/odc-community.{ext}'
        return '/' + path + '?v=' + sha256((ROOT / path).read_bytes()).hexdigest()[:10]
    return f'<link rel="stylesheet" href="{url("css")}"><script defer src="{url("js")}"></script>'


def _one(s, value):
    if s.count(value) != 1:
        raise ValueError('Expected one ' + value[:40])
    return s.index(value)


def _route(s):
    found = re.findall(r'<link rel="canonical" href="https://odcmatrix\.com(/[^"?#]*)"', s)
    if len(found) != 1:
        raise ValueError('Expected one ODC Matrix canonical')
    return found[0]


def restore(page):
    """Validate and reverse either intact version of the Community pilot."""
    s = page.decode('utf-8')
    current = _route(s)
    trigger, panel = fragments(current)
    include_blog = panel in s
    if not include_blog:
        trigger, panel = fragments(current, include_blog=False)
    assets = _assets()
    _one(s, assets + '</head>')
    _one(s, panel)
    if s.count(trigger) != 2:
        raise ValueError('Community controls changed')
    s = s.replace(assets, '').replace(panel, '').replace(trigger, '')
    if _insert(s, include_blog=include_blog) != page.decode('utf-8'):
        raise ValueError('Unexpected placement')
    return s.encode('utf-8')


def _insert(s, *, include_blog=True):
    if PANEL in s or 'oc-trigger' in s or '/odc-community.' in s:
        raise ValueError('Partial or older Community insert')
    _one(s, 'id="odc-busbar"')
    _one(s, '</head>')
    _one(s, 'id="odc-bay-05"')
    trigger, panel = fragments(_route(s), include_blog=include_blog)
    for i, opening in enumerate(NAV):
        start = _one(s, opening)
        end = s.index('</nav>', start)
        rail = s[start:end]
        if re.findall(r'class="odc-channel" data-channel="(\d+)"', rail) != ['01','02','03','04','05']:
            raise ValueError('Unrecognized channel order')
        s = s[:end] + trigger + '</nav>' + (panel if i == 1 else '') + s[end+6:]
    return s.replace('</head>', _assets() + '</head>')


def remove_blog(page):
    """Undo only the Journal link, leaving the original five-item menu installed."""
    raw = restore(page)
    current = _route(raw.decode('utf-8'))
    if current not in BLOG_PAGES:
        raise ValueError('Outside the Journal pilot')
    full = fragments(current)[1].encode('utf-8')
    original = fragments(current, include_blog=False)[1].encode('utf-8')
    if page.count(full) != 1:
        raise ValueError('Expected the six-item Community menu')
    return page.replace(full, original, 1)


def enhance(page):
    """Accept and return original UTF-8 bytes, with a checked inverse."""
    s = page.decode('utf-8')
    if PANEL in s:
        restore(page)
        current = _route(s)
        if current not in BLOG_PAGES:
            return page
        original = fragments(current, include_blog=False)[1]
        if original not in s:
            return page
        out = s.replace(original, fragments(current)[1], 1).encode('utf-8')
        if remove_blog(out) != page:
            raise ValueError('Blog link did not round-trip')
        return out
    out = _insert(s).encode('utf-8')
    if restore(out) != page:
        raise ValueError('Community insert did not round-trip')
    return out
