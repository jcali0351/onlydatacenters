"""Link only exact public keys. Drafts, stored messages and API bodies stay plain text."""
from html import escape
import json
from pathlib import Path
import re

from conduit.registry import ROUTES

PUBLIC = json.loads(Path(__file__).with_name('public_entities.json').read_bytes())
PUBLIC['sim'] = {route[5:]: entry.name for route, entry in ROUTES.items()
                 if route.startswith('/sim/')}
# Only the released index may supply utility names. Held study rows stay out.
PUBLIC['tariff'] = PUBLIC.get('tariff', {}) if '/legal/tariffs' in ROUTES else {}
PREFIX = {'sku': '/tech/hardware/', 'facility': '/intel/globe?id=', 'sim': '/sim/',
          'tariff': '/legal/tariffs#utility='}
TOKEN = re.compile(r'(?<!\[)\[\[(sku|facility|sim|tariff):([a-z0-9][a-z0-9-]{0,99})\]\](?!\])')


def contact_text(text):
    """Numeric facility identifiers are allowed only inside a known token."""
    return TOKEN.sub(lambda m: ' ' if m[2] in PUBLIC[m[1]] else m[0], text)


def render(text):
    """Escape the entire message, substituting anchors only for known entities."""
    parts = []
    cursor = 0
    for match in TOKEN.finditer(text):
        kind, key = match.groups()
        label = PUBLIC[kind].get(key)
        if label is None:
            continue
        parts.append(escape(text[cursor:match.start()]))
        path = PREFIX[kind] + key
        parts.append(f'<a class="forum-entity" href="{escape(path)}">{escape(label)}</a>')
        cursor = match.end()
    parts.append(escape(text[cursor:]))
    return ''.join(parts)
