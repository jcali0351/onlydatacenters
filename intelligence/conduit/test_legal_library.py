"""Offline contract tests for the private Legal Library renderer."""
from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import unittest

from xml.etree import ElementTree
import re

from . import legal_library as hub


SHELL = b"""<link rel="canonical" href="https://odcmatrix.com/careers.html">
<link rel="stylesheet" href="/static/css/odc-footer.css?v=1">
<link rel="stylesheet" href="/static/css/odc-community.css?v=abc">
<script defer src="/static/js/odc-community.js?v=123"></script>
<body class="style-bold"><header id="odc-busbar" data-bus="05">
<button popovertarget="odc-bay-05" aria-controls="odc-bay-05" data-sector>
<i>// 05</i> <span>Studio &amp; Field</span></button>
<button data-channel="04" popovertarget="odc-bay-04"></button>
<button data-channel="05" data-active="true"></button>
<button data-channel="04" popovertarget="odc-bay-04"></button>
<button data-channel="05" data-active="true"></button><nav id="odc-community-panel">
<a href="/careers.html" aria-current="page">Career guide</a></nav></header>
<main id="main">irrelevant page content</main>
<footer class="bottom tc-footer odc-premium-footer"><a href="tools.html">Tools</a><img src="brand/logo.svg"></footer>"""


class Markup(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.tags = []
        self.feed(page)
        self.close()

    def handle_starttag(self, name, attrs):
        self.tags.append((name, dict(attrs)))


class LibraryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = hub.render(SHELL)
        cls.page = cls.files[hub.PAGE].decode()
        cls.rows = {r['id']: r for r in json.loads(Path(hub.__file__).with_suffix('.json').read_bytes())}
        cls.tags = Markup(cls.page).tags

    def test_only_hub_static_files(self):
        self.assertEqual(set(self.files), {'/legal/library.html', hub.CSS, hub.JS})
        self.assertEqual(self.files, hub.render(SHELL))
        self.assertIn('name="robots" content="index,follow,max-image-preview:large"', self.page)
        self.assertEqual(self.page.count('rel="canonical" href="https://odcmatrix.com/legal/library.html"'), 1)
        self.assertEqual(self.page.count('<h1>'), 1)

    def test_static_shell(self):
        self.assertIn('id="odc-community-panel"', self.page)
        self.assertEqual(self.page.count('data-channel="04" data-active="true"'), 2)
        self.assertIn('data-bus="04"', self.page)
        self.assertEqual(self.page.count(f'href="{hub.PAGE}" aria-current="page"'), 2)
        self.assertNotIn('href="/careers.html" aria-current', self.page)
        self.assertNotIn('irrelevant page content', self.page)
        self.assertIn('href="/tools.html"', self.page)
        self.assertIn('src="/brand/logo.svg"', self.page)

    def test_shell_drift(self):
        for token in (b'odc-busbar', b'odc-community-panel', b'aria-current', b'data-sector',
                      b'odc-community.js', b'canonical', b'</footer>', b'data-bus'):
            with self.assertRaises(ValueError):
                hub.render(SHELL.replace(token, b'changed'))

    def test_assets(self):
        for name in (hub.CSS, hub.JS):
            self.assertIn(name + '?v=' + sha256(self.files[name]).hexdigest()[:10], self.page)
        self.assertNotIn('<video', self.page)
        self.assertIn('data-film="none"', self.page)

    def test_local_anchors_and_aria(self):
        ids = [a['id'] for _, a in self.tags if 'id' in a]
        self.assertEqual(len(ids), len(set(ids)))
        for tag, a in self.tags:
            for name in ('aria-labelledby', 'aria-describedby'):
                for k in a.get(name, '').split():
                    self.assertIn(k, ids)
            if a.get('href', '').startswith('#'):
                self.assertIn(a['href'][1:], ids)

    def test_links(self):
        for href in ('/legal/global-compliance', '/legal/covenants', '/policy/moratoriums'):
            self.assertIn(f'href="{href}"', self.page)
        self.assertNotIn('href="/legal/library"', self.page)
        sources = [a for tag, a in self.tags if tag == 'a' and a.get('href', '').startswith('https://')]
        self.assertEqual(len(set(a['href'] for a in sources)), 65)
        for attr in sources:
            self.assertEqual(attr['rel'], 'noopener noreferrer')
            self.assertEqual(attr['target'], '_blank')

    def test_reject_unsafe_source(self):
        for url in ('http://example.com', 'javascript:void(0)', 'https://x:y@example.com', 'https://a b'):
            with self.assertRaises(ValueError):
                hub.citation(url, 'Link')

    def test_records_without_script(self):
        self.assertEqual(len(self.rows), 32)
        self.assertEqual(self.page.count('<article '), 32)
        for row in self.rows.values():
            for k in ('title', 'summary', 'authority', 'status', 'version', 'scope', 'url', 'confidence'):
                self.assertIn(hub.e(row[k]), self.page)
            self.assertEqual(row['checked'], '2026-12-31')
            self.assertEqual(len(row['checks']), 2)
            self.assertIn('href="#' + row['id'] + '"', self.page)
        self.assertEqual(self.page.count('<details>'), 32)

    def test_facets(self):
        self.assertEqual(set(r['topic'] for r in self.rows.values()), set(hub.TOPICS))
        self.assertEqual(sorted(Counter(r['region'] for r in self.rows.values()).values()), [2, 2, 4, 12, 12])
        self.assertEqual(self.page.count('<select '), 5)
        self.assertEqual(len(hub.TOPICS), 7)
        self.assertEqual(self.page.count('class="ll-pick"'), 32)

    def test_version_gaps(self):
        self.assertEqual({k for k, r in self.rows.items() if r['confidence'] == 'Limited'},
                         {'ca-on-code', 'ca-pipeda', 'de-enefg', 'jp-appi'})
        self.assertIn('December 22, 2026', self.rows['de-enefg']['version'])
        self.assertIn('unfinished editorial', self.rows['de-enefg']['summary'])
        self.assertIn('July 17, 2026', self.rows['jp-appi']['version'])
        self.assertIn('unverified', self.rows['jp-appi']['scope'])

    def test_instruments(self):
        for key, kind in [('uk-draft-nps', 'Draft policy'), ('us-ferc-large', 'Regulatory proceeding'),
                          ('us-ada', 'Adopted standard'), ('us-va-code', 'Adopted code'),
                          ('intl-icc', 'Model code'), ('us-nist-csf', 'Voluntary framework')]:
            self.assertEqual(self.rows[key]['type'], kind)
        self.assertIn('no uniform national tariff', self.rows['us-ferc-large']['summary'])
        self.assertIn('May 20, 2026', self.rows['ie-cru']['version'])
        self.assertIn('January 8, 2027', self.rows['uk-draft-nps']['version'])

    def test_compare_and_privacy(self):
        self.assertIn('<dialog id="ll-dialog"', self.page)
        self.assertIn('id="ll-controls" hidden', self.page)
        self.assertEqual(re.findall(r'<form\b[^>]*>', self.page), ['<form method="dialog">'])
        self.assertNotRegex(self.page.replace('<form method="dialog">', ''), r'<form|<textarea|type="submit"|\son\w+="')
        self.assertNotRegex(self.files[hub.JS].decode(),
                            r'fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|\.submit\(|\.cookie|innerHTML')
        self.assertIn('cannot determine eligibility', self.page)

    def test_schematics(self):
        art = re.findall(r'<svg\b.*?</svg>', re.search(r'<main\b.*?</main>', self.page, re.S)[0], re.S)
        self.assertEqual(len(art), 47)
        self.assertEqual(len(set(art)), 8)
        for i, svg in enumerate(art):
            x = ElementTree.fromstring(svg)
            self.assertNotRegex(svg, r'(?i)<script|<image|<foreignObject|href=|\son\w+=')
            if not i:
                self.assertEqual(x.get('role'), 'img')
                self.assertTrue(x.get('aria-label'))
            else:
                self.assertEqual(x.get('aria-hidden'), 'true')

    def test_motion_preferences(self):
        css = self.files[hub.CSS].decode()
        self.assertIn('prefers-reduced-motion:reduce', css)
        self.assertIn('html[data-motion=off]', css)
        self.assertNotIn('infinite', css)


if __name__ == '__main__':
    unittest.main()
