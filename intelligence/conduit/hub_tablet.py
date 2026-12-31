"""Private post-render composition of two independently pinned previews."""
from . import hub_discovery as discovery
from . import tablet_startup as tablet


STYLES = {
    "/static/css/odc-debate-startup.css":
        "36178d685972b27190e56562b2e1fa6acf1c12e1caeb21c7217ef76390ef20cc",
    "/static/css/odc-workloads-startup.css":
        "d9022b8e206fd98dc98e421d5fe2869f045dfb952cf870b772c7ac2e0f1f8339",
}
_LEAD = b'<p class="dc-lead">'


def _split(page):
    if page.count(_LEAD) != 1:
        raise ValueError("Ambiguous native article lead")
    return page.split(_LEAD, 1)


def preview(landings, hubs, styles):
    """Preserve both input contracts. Only return the four entry pages."""
    discovery._check(STYLES, styles)
    pages = discovery.preview(landings, hubs)
    for route, (_, css, _) in tablet.PAGES.items():
        original = landings[route]
        startup = tablet.apply(route, original, styles[css])
        top, body = _split(original)
        reserved, unchanged = _split(startup)
        same_top, linked = _split(pages[route])
        if top != same_top or body != unchanged:
            raise ValueError("Overlapping edits in " + route)
        # Two independent constructions must yield exactly the same bytes.
        merged = discovery._insert(route, startup, False)
        if merged != reserved + _LEAD + linked:
            raise ValueError("Unexpected discovery placement in " + route)
        pages[route] = merged
    return pages


def restore(pages, styles):
    """Require a complete, unmodified composition for the inverse."""
    discovery._check(STYLES, styles)
    if pages.keys() != discovery.LANDINGS.keys():
        raise ValueError("Unexpected landing set")
    originals = {}
    for route, page in pages.items():
        clean = discovery._insert(route, page, True)
        if route in tablet.PAGES:
            css = tablet.PAGES[route][1]
            clean = tablet.undo(route, clean, styles[css])
        originals[route] = clean
    discovery._check(discovery.LANDINGS, originals)
    return originals
