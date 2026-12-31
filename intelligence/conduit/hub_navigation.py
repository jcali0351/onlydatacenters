"""Shared hub discovery for full Conduit menus and the four-column site footer."""
import re
from html import escape

from . import community_nav as menu
from .registry import ROUTES

# Keep engine hosts independent of the static asset filesystem.
HOOKS = ('<link rel="stylesheet" href="/static/css/odc-community.css?v=f1245757e1">'
         '<script defer src="/static/js/odc-community.js?v=130128b065"></script>')
HUBS = (
    ('/students.html', 'cap'), ('/grants.html', 'fund'),
    ('/grant-writing-library.html', 'pen'), ('/legal/library.html', 'law'),
    ('/quantum.html', 'atom'), ('/studio/architecture.html', 'model'),
)
WORK = (menu.ROUTES[0], menu.BLOG, *menu.ROUTES[1:])


def category_icon(path):
    """Match the switchboard's decorative glyphs without changing its shared script."""
    key = dict(HUBS).get(path)
    if not key:
        return ''
    drawing = ' '.join(menu.ICONS[key])
    return ('<svg class="odc-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
            f'<path pathLength="100" d="{drawing}"/></svg>')


def community(current):
    resources = [(p, ROUTES[p].name, ROUTES[p].summary, icon) for p, icon in HUBS]
    groups = (('Explore hubs', resources), ('News & careers', WORK))
    sections = ''.join(
        f'<div class="oc-section"><h2>{escape(title)}</h2><div class="oc-links">'
        + ''.join(menu.entry(item, current) for item in links) + '</div></div>'
        for title, links in groups
    )
    return menu.controls(sections)


def footer_links(body):
    """Only extend the site's four named directory columns, never native tool controls."""
    groups = (('Explore', (5,)), ('AI &amp; Pipeline', (4,)),
              ('Learn', (0, 2)), ('About', (1, 3)))
    tags = [f'<h2 class="tc-h">{label}</h2><ul>' for label, _ in groups]
    if any(body.count(tag) != 1 for tag in tags):
        return body
    existing = {'/' + url.lstrip('/') for url in re.findall(r'href="([^"]+)"', body)}
    for tag, (_, indices) in zip(tags, groups):
        end = body.index('</ul>', body.index(tag))
        links = ''.join(f'<li><a href="{p}">{escape(ROUTES[p].name)}</a></li>'
                        for i in indices for p, _ in [HUBS[i]] if p not in existing)
        body = body[:end] + links + body[end:]
    return body
