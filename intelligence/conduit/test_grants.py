"""Offline contract tests for the private Grants renderer."""
from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import unittest

from xml.etree import ElementTree
import re

from . import grants as hub


SHELL = b"""<link rel="canonical" href="https://odcmatrix.com/careers.html">
<link rel="stylesheet" href="/static/css/odc-footer.css?v=1">
<link rel="stylesheet" href="/static/css/odc-community.css?v=abc">
<script defer src="/static/js/odc-community.js?v=123"></script>
<body class="style-bold"><header id="odc-busbar"><nav id="odc-community-panel">
<a href="/careers.html" aria-current="page">Career guide</a></nav></header>
<main id="main">irrelevant page content</main>
<footer class="bottom tc-footer odc-premium-footer">Existing links</footer>"""


class Markup(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.tags = []
        self.feed(page)
        self.close()

    def handle_starttag(self, name, attrs):
        self.tags.append((name, dict(attrs)))


class GrantTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.output = hub.render(SHELL)
        cls.desk, cls.guide = [cls.output[p].decode() for p in hub.SCOPE]
        cls.pages = (cls.desk, cls.guide)
        cls.records = json.loads(Path(hub.__file__).with_suffix('.json').read_bytes())
        cls.items = {t['code']: t for t in cls.records['opportunities']}
        cls.art = re.findall(r'<svg\b.*?</svg>', ''.join(re.findall(r'<main\b.*?</main>', ''.join(cls.pages), re.S)), re.S)

    def test_scope_and_reproducibility(self):
        self.assertEqual(set(self.output), {hub.DESK, hub.GUIDE, hub.CSS, hub.JS})
        self.assertEqual(self.output, hub.render(SHELL))

    def test_native_shell(self):
        for key, page in zip(hub.SCOPE, self.pages):
            self.assertNotIn('irrelevant page content', page)
            self.assertIn('Existing links', page)
            self.assertIn('id="odc-community-panel"', page)
            self.assertNotIn('href="/careers.html" aria-current', page)
            self.assertEqual(page.count(f'href="{key}" aria-current="page"'), 3)
            self.assertEqual(page.count('aria-current="page"'), 3)

    def test_reject_drift(self):
        for key in (b'odc-busbar', b'odc-community-panel', b'aria-current', b'odc-community.js', b'canonical', b'</footer>'):
            with self.assertRaises(ValueError):
                hub.render(SHELL.replace(key, b'mismatch'))

    def test_metadata(self):
        for key, page in zip(hub.SCOPE, self.pages):
            self.assertEqual(page.count('<h1 '), 1)
            self.assertIn(f'rel="canonical" href="{hub.ORIGIN}{key}"', page)
            self.assertIn('content="index,follow,max-image-preview:large"', page)
            self.assertIn('December 31, 2026', page)
            self.assertIn('cannot confirm eligibility', page)

    def test_hashed_assets(self):
        for page in self.pages:
            for key in (hub.CSS, hub.JS):
                self.assertIn(key + '?v=' + sha256(self.output[key]).hexdigest()[:10], page)

    def test_ids_and_local_navigation(self):
        for page in self.pages:
            attrs = [a for _, a in Markup(page).tags]
            ids = [a['id'] for a in attrs if 'id' in a]
            self.assertEqual(len(ids), len(set(ids)))
            for a in attrs:
                if a.get('href', '').startswith('#'):
                    self.assertIn(a['href'][1:], ids)
                for k in ['for', 'aria-labelledby', 'aria-describedby']:
                    for target in a.get(k, '').split():
                        self.assertIn(target, ids)
            for key in hub.SCOPE:
                self.assertIn(f'href="{key}"', page)

    def test_static_records(self):
        self.assertEqual(len(self.items), 8)
        self.assertEqual(self.desk.count('class="gd-notice"'), 8)
        for item in self.items.values():
            for key in ('title', 'region', 'amount', 'window', 'scope'):
                self.assertIn(hub.e(item[key]), self.desk)
            self.assertGreaterEqual(len(item['sources']), 2)

    def test_review_statuses(self):
        self.assertEqual(Counter(t['status'] for t in self.items.values()),
                         Counter(Closed=2, Upcoming=3, Open=1, Rolling=2))
        self.assertIn('Short proposals only', self.items['EIC']['window'])
        self.assertIn('testing services', self.items['DOE']['amount'])
        self.assertIn('unknown', self.items['REAP']['window'])
        self.assertIn('unknown', self.items['EDA']['amount'])

    def test_wisconsin_closed_windows(self):
        item = self.items['WWF']
        self.assertEqual(item['status'], 'Closed')
        self.assertIn('May 4 and October 5, 2026', item['window'])
        self.assertIn('next deadline is unknown', item['window'])
        self.assertIn('ff263.pdf', item['sources'][1][1])

    def test_nsf_terms(self):
        self.assertIn('$475,000', self.items['ATE']['amount'])
        self.assertIn('$600,000 applies only', self.items['ITYC']['amount'])
        sbir = self.items['SBIR']['amount']
        for fragment in ('$305,000', 'cooperative agreements up to $1.25 million', 'totals in NSF 26-510 differ'):
            self.assertIn(fragment, sbir)

    def test_sources(self):
        citations = [p for item in self.items.values() for p in item['sources']] + self.records['guides']
        self.assertEqual(len(set(url for _, url in citations)), 21)
        for label, url in citations:
            self.assertTrue(label and url.startswith('https://'))
            self.assertIn(f'href="{hub.e(url)}" rel="noopener noreferrer"', self.desk + self.guide)
        for url in ('http://example.com', 'javascript:void(0)', 'https://x:y@example.com', 'https://a b'):
            with self.assertRaises(ValueError):
                hub.sources([('Example', url)])

    def test_instrument_bytes(self):
        self.assertEqual([sha256(s.encode()).hexdigest() for s in self.art[1:7]], [
            '789451dae1ae839b0c50f5754e68622f862fba3bea16c5daea0e4fb57dfa798a',
            '4eaa18cd710fad30ddea6bbcfdeec203d2ba85230f9b5bf399caefa7e46b9372',
            '6755ff2209ffb7675a0d478484745ebe7a5fdde7ad8ec2d5c98be174e8e2424c',
            '2437b8c17cd38e6e54fd7829eaf070eae969cb441da0c9602afc1b2ac8a15be4',
            'b53fafed37f0b6b5c95b96dffc4262f9f0075b10ce183cdc25b943fdc90a1c02',
            '69a479f52d8db2c284ac0ab14c5065c0e0424de73cff22af74754940880e95ff',
        ])

    def test_drawings_and_accessibility(self):
        self.assertEqual(len(set(self.art)), 14)
        for index, svg in enumerate(self.art):
            x = ElementTree.fromstring(svg)
            self.assertEqual(x.get('role'), 'img')
            self.assertNotRegex(svg, r'(?i)<script|<image|<foreignObject|href=|\son\w+=')
            if 1 <= index <= 6:
                self.assertTrue(x.get('aria-label'))
            else:
                for tag, key in [('title', 'aria-labelledby'), ('desc', 'aria-describedby')]:
                    element = x.find('{*}' + tag)
                    self.assertTrue(element.text.strip())
                    self.assertEqual(x.get(key), element.get('id'))
                self.assertGreaterEqual(len(x.findall('.//{*}text')), 3)
                self.assertTrue(x.findall('.//{*}path'))

    def test_seven_lessons(self):
        self.assertEqual(self.guide.count('class="gd-lesson"'), 7)
        for m in self.records['modules']:
            self.assertIn('href="#' + m['key'] + '"', self.guide)
            self.assertIn(hub.e(m['example']), self.guide)
            self.assertIn(hub.e(m['action']), self.guide)

    def test_practice_no_script(self):
        self.assertIn('Fictional class size', self.guide)
        self.assertIn('id="gd-total">$2,800</output>', self.guide)
        self.assertEqual(self.guide.count('type="checkbox"'), 5)
        self.assertIn('id="gd-worksheet-tools" hidden', self.guide)
        self.assertIn('class="gd-filters" disabled', self.desk)

    def test_no_collection_or_submission(self):
        for page in self.pages:
            self.assertEqual(re.findall(r'<form\b[^>]*>', page), ['<form method="dialog">'])
            self.assertNotRegex(page.replace('<form method="dialog">', ''), r'<form|<textarea|type="submit"|\son\w+="')
        self.assertNotRegex(self.output[hub.JS].decode(),
                            r'fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|\.submit\(|\.cookie')

    def test_motion_preferences(self):
        css = self.output[hub.CSS].decode()
        self.assertIn('prefers-reduced-motion:reduce', css)
        self.assertIn('html[data-motion=off]', css)
        self.assertNotIn('infinite', css)


if __name__ == '__main__':
    unittest.main()
