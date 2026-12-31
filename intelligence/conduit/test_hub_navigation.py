"""Structural contract for Community, its duplicate-free category links and footer."""
from hashlib import sha256
from pathlib import Path
import re
import unittest

from . import ENGINE, ROUTES, bar, head, engine
from .hub_navigation import HOOKS, HUBS, WORK, community, footer_links

PATHS = [path for path, _ in HUBS]
DESTINATIONS = PATHS + [item[0] for item in WORK]


class NavigationTests(unittest.TestCase):
    def test_assets(self):
        root = Path(__file__).resolve().parents[2]
        for ext in ('css', 'js'):
            path = 'static/{}/odc-community.{}'.format(ext, ext)
            digest = sha256((root / path).read_bytes()).hexdigest()
            self.assertIn('/' + path + '?v=' + digest[:10], HOOKS)

    def test_shared_shell(self):
        self.assertEqual(len(set(DESTINATIONS)), 12)
        self.assertFalse(set(PATHS) & ENGINE)
        for route in sorted(set(ROUTES) | set(DESTINATIONS) | {'/', '/sitemap.html'}):
            for localized in (False, True):
                with self.subTest(path=route, localized=localized):
                    html = bar(route, localized=localized)
                    button, panel = community(route)
                    self.assertEqual(html.count(button), 2)
                    self.assertEqual(html.count(panel), 1)
                    self.assertEqual(head(route).count(HOOKS), 1)
                    self.assertEqual(re.findall(r'<a href="([^"]+)"', panel), DESTINATIONS)
                    self.assertEqual(re.findall(r'<a href="([^"]+)" aria-current="page"', panel),
                                     [route] if route in DESTINATIONS else [])
                    ids = re.findall(r' id="([^"]+)"', html)
                    self.assertEqual(len(ids), len(set(ids)))
                    self.assertEqual(html.count('class="odc-glyph"'), 6)
                    for path in PATHS:
                        self.assertEqual(html.count('href="' + path + '"'), 2)

    def test_engine_fixtures(self):
        stub = '<html><head><title>Example</title></head><body>@@BUSBAR@@<main><h1>Example</h1></main></body></html>'
        for route in ['/forum', '/tech/hardware']:
            page = engine(stub, route)
            self.assertEqual(page.count(community(route)[1]), 1)
            self.assertEqual(page.count(HOOKS), 1)
            self.assertIn('<main><h1>Example</h1>', page)
            if route == '/forum':
                self.assertNotIn(' style=', page)

    def test_footer_requires_complete_columns(self):
        native = '<p>Tool links</p>'
        self.assertEqual(footer_links(native), native)
        cols = ''.join('<h2 class="tc-h">' + label + '</h2><ul></ul>'
                       for label in ['Explore', 'AI &amp; Pipeline', 'Learn', 'About'])
        once = footer_links(cols)
        self.assertEqual(footer_links(once), once)
        self.assertCountEqual(re.findall('href="([^"]+)"', once), PATHS)
