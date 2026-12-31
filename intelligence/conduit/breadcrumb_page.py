"""Verified static breadcrumb canaries for ODC Matrix. No network or client state."""
from html import escape
import json
import re

ORIGIN = "https://odcmatrix.com"
COMPANY = "/google-data-centers.html"
PLACE = "/data-centers-in-singapore.html"
FACILITY = "/data-center-1-net-north-data-center-singapore.html"
GUIDE = "/learn-data-centers.html"
TRAILS = {
    COMPANY: ("/", "/companies.html", COMPANY),
    PLACE: ("/", PLACE),
    FACILITY: ("/", PLACE, FACILITY),
    GUIDE: ("/", GUIDE),
}
FAMILIES = {"/companies.html": "organization", COMPANY: "company", PLACE: "geography",
            FACILITY: "facility", GUIDE: "learning"}
HOME = '<svg class="odc-way-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path pathLength="100" d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-7h4v7"/><path pathLength="100" d="M7.5 14h1m7 0h1M7.5 16h1m7 0h1"/><path pathLength="100" d="M2.5 21h19" stroke-width="1"/></svg>'
CONTACT = '<svg class="odc-way-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path pathLength="100" d="m4.5 7 7.5 6 7.5-6M5 17l4.5-4M19 17l-4.5-4"/><path pathLength="100" d="M7 21h10M12 2.5v1.3" stroke-width="1.2"/></svg>'
ICONS = {
    "organization": ['M3 8h5v9H3zM9.5 4h5v13h-5zM16 8h5v9h-5z', 'M5.5 19h13M12 17v4M5 11h1m5.5-4h1m5.5 4h1'],
    "company": ['M3 5h18v15H3zM3 10h18M9 5v15m6-15v15', 'M5.5 8h1m5 0h1m5 0h1M6 13h.5m5.5 0h.5m5.5 0h.5M6 16h.5m5.5 0h.5m5.5 0h.5'],
    "geography": ['M3 5.5h18v13H3zM3 10h18M3 14h18M9 5.5v13m6-13v13', 'M12 3.5c-2.5 0-4.5 1.9-4.5 4.4 0 3.3 4.5 7 4.5 7s4.5-3.7 4.5-7c0-2.5-2-4.4-4.5-4.4z', 'M12 7v2'],
    "facility": ['M2.5 9 12 4l9.5 5v11h-19zM2.5 9h19M8 12h3v8H8zM14 12h3v8h-3z', 'M4.5 13h1m0 3h-1M19 13h1m-1 3h1M9.3 15h.4m5.6 0h.4'],
    "learning": ['M12 6c-3-2-6-2.5-9-2v14c3-.5 6 0 9 2 3-2 6-2.5 9-2V4c-3-.5-6 0-9 2zM12 6v14', 'M6 8h3m-3 4h3m6-4h3m-3 4h3'],
    "tool": ['M5 3.5h14v17H5zM8 6.5h8v4H8zM8 14h2m4 0h2M8 17h2m4 0h2', 'M3 8h2m14 8h2'],
}
SIGNALS = {
    "organization": 'M1 8h7l4-4h10l4 4h5',
    "company": 'M1 8h9v-3h12v3h9',
    "geography": 'M1 8h8l4 4h9l4-4h5',
    "facility": 'M1 8h9v-4h12v4h9',
    "learning": 'M1 8h10l4-3 4 3h12',
    "tool": 'M1 8h7l4-3h9l4 3h6',
}


def _glyph(family):
    strokes = "".join(f'<path pathLength="100" d="{d}"/>' for d in ICONS[family])
    return ('<svg class="odc-family-icon" width="24" height="24" viewBox="0 0 24 24" '
            'fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" '
            f'stroke-linecap="round" aria-hidden="true" focusable="false">{strokes}</svg>')


def _trace(family):
    d = SIGNALS[family]
    return ('<svg class="odc-family-trace" width="32" height="16" viewBox="0 0 32 16" '
            'fill="none" stroke-linecap="round" aria-hidden="true" focusable="false">'
            f'<path class="odc-family-rail" d="{d}"/>'
            f'<path class="odc-family-signal" pathLength="100" d="{d}"/>'
            '<circle cx="1.5" cy="8" r="1.2" class="odc-family-port"/>'
            '<circle cx="30.5" cy="8" r="1.2" class="odc-family-port"/></svg>')


def _trail(page, path, receipts):
    """Project the page's existing structured data. Reject ambiguous or unverified paths."""
    canonical = re.findall(r'<link\b[^>]*rel="canonical"[^>]*>', page)
    if len(canonical) != 1 or f'href="{ORIGIN}{path}"' not in canonical[0]:
        raise ValueError("Unexpected canonical")
    if re.search(r'<meta\b[^>]*noindex', page, re.I):
        raise ValueError("Non-indexable page")
    lists = []
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S):
        doc = json.loads(raw)
        for entry in doc.get("@graph", [doc]):
            if entry.get("@type") == "BreadcrumbList":
                lists.append(entry["itemListElement"])
    if len(lists) != 1 or len(lists[0]) != len(TRAILS[path]):
        raise ValueError("Ambiguous breadcrumb schema")
    trail = []
    for i, (item, url) in enumerate(zip(lists[0], TRAILS[path]), 1):
        receipt = receipts.get(url, {})
        name = item["name"]
        if (item.get("@type") != "ListItem" or item.get("position") != i
                or item.get("item") != ORIGIN + url or receipt.get("status") != 200
                or receipt.get("canonical") != ORIGIN + url or not isinstance(name, str)
                or not name.strip() or name != name.strip()):
            raise ValueError("Unverified ancestor or leaf")
        trail.append(("Home" if i == 1 else name, url, FAMILIES.get(url, "home")))
    return trail


def wayline(trail):
    items = []
    for i, (name, url, family) in enumerate(trail):
        icon = HOME if family == "home" else _glyph(family)
        label = f"{icon}<span>{escape(name)}</span>"
        if i == len(trail) - 1:
            control = f'<span class="odc-way-current" aria-current="page">{label}</span>'
        else:
            control = f'<a class="odc-waylink" href="{escape(url, quote=True)}">{label}</a>'
        items.append(f'<li data-family="{family}">{_trace(family) if i else ""}{control}</li>')
    return ('<div class="odc-wayline" data-odc-server-crumb="1">'
            '<nav class="dc-crumbs odc-waypoint" aria-label="Breadcrumb"><ol>'
            + "".join(items) + '</ol></nav></div>')


def _once(text, before, after):
    if text.count(before) != 1:
        raise ValueError("Expected a unique rendering boundary")
    return text.replace(before, after, 1)


def decorate_brand(page):
    anchor = re.findall(r'<a class="odc-brand" aria-label="ODC Matrix home" href="/"[^>]*>.*?</a>', page, re.S)
    if len(anchor) != 1:
        raise ValueError("Unexpected Home control")
    label = '<span class="odc-way-home" aria-hidden="true">' + HOME + 'Home</span>'
    return _once(page, anchor[0], anchor[0].replace("</a>", label + "</a>"))


def enhance(page, path, receipts, *, css_version, script_version=None):
    """Enhance a verified static page immediately after the existing native render."""
    if path not in TRAILS:
        return page
    if not re.fullmatch("[0-9a-f]{10}", css_version):
        raise ValueError("Expected a versioned stylesheet")
    trail = _trail(page, path, receipts)
    strip = wayline(trail)
    if strip in page:
        return page
    if 'data-odc-server-crumb' in page or 'aria-label="Breadcrumb"' in page:
        raise ValueError("Existing route landmark")
    if path == GUIDE:
        start = '<section class="band html-block"><div class="wrap"><div class="ai-read">'
        page = _once(page, start, start + strip)
    else:
        items = [f'<a href="{"index.html" if url == "/" else url[1:]}">{escape(name)}</a>'
                 for name, url, _ in trail[:-1]]
        old = '<nav class="dc-crumbs">' + " / ".join(items + [escape(trail[-1][0])]) + '</nav>'
        if path == COMPANY:
            page = _once(page, old, strip)
        else:
            kind = "record" if path == FACILITY else "place"
            host = re.search(rf'<div class="dc-{kind}"[^>]*>', page)
            if not host or not re.fullmatch("[0-9a-f]{10}", script_version or ""):
                raise ValueError("Record and place pages require the matching client")
            page = _once(page, host[0] + old, strip + host[0])
            page = _once(page, 'src="site.js?v=06b9620ce0"', f'src="/static/js/odc-record-canary-{script_version}.js"')
    page = decorate_brand(page)
    menu = page.index('id="odc-bay-05"')
    start = page.index('<a href="/contact.html"', menu)
    if start >= page.index('<main'):
        raise ValueError("Contact control is outside the switchboard")
    end = page.index("</a>", start)
    anchor = _once(page[start:end], '<span>Contact Us</span>', '<span>' + CONTACT + 'Contact Us</span>')
    page = page[:start] + anchor + page[end:]
    link = f'<link rel="stylesheet" href="/static/css/odc-breadcrumb.css?v={css_version}">'
    return _once(page, '</head>', link + '\n</head>')
