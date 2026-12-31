"""Offline regression tests for the gallery's two pilot pages and 20 additions."""
from collections import Counter
from html import escape
from pathlib import Path
import re
import unittest
from urllib.parse import urlsplit

from . import chip_gallery as gallery
from . import chip_profiles as profiles


class ChipMakersTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw = Path('data/site/ai/chips.json').read_bytes().replace(b'\r\n', b'\n')
        cls.rows = gallery.catalog(raw, Path('cms/ai.js').read_text(encoding='utf8'))
        cls.cells = ''.join(f'<td class="cg-maker">{escape(c["maker"])}</td>' for c in cls.rows).encode()
        cls.pages = {}
        for maker in profiles.PROFILES:
            path = profiles.route(maker)
            cls.pages[path] = f'<link rel="canonical" href="https://odcmatrix.com{path}">'.encode()

    def test_every_label_and_count(self):
        actual = Counter(chip['maker'] for chip in self.rows)
        self.assertEqual(len(actual), 22)
        self.assertEqual(actual, {m: p.get('count', 1) for m, p in profiles.PROFILES.items()})
        self.assertEqual(set(actual) - profiles.ADDITIONS.keys(), {'Groq', 'OpenAI'})
        self.assertEqual(actual['NVIDIA'], 91)
        self.assertEqual(sum(actual.values()), 183)

    def test_routes_and_aliases(self):
        self.assertEqual(len(self.pages), 22)
        for path in self.pages:
            self.assertRegex(path, r'^/chip-manufacturer-[a-z]+(?:-[a-z]+)*\.html$')
        for label, slug in [('National University of Defense Technology', 'nudt'),
                            ('Amazon AWS', 'aws'), ('Moore Threads (Tencent)', 'moore-threads'),
                            ('Kunlunxin Baidu', 'kunlunxin'), ('Groq', 'groq'), ('OpenAI', 'openai')]:
            self.assertEqual(profiles.route(label), '/chip-manufacturer-' + slug + '.html')

    def test_distinct_editorial(self):
        for key in ('title', 'heading', 'question', 'deck', 'answer', 'body', 'note'):
            values = {p[key].strip() for p in profiles.PROFILES.values()}
            self.assertNotIn('', values)
            self.assertEqual(len(values), 22, key)

    def test_sources(self):
        unique = set()
        for item in profiles.ADDITIONS.values():
            self.assertEqual(len(item['evidence']), 2)
            for href, label in item['evidence']:
                url = urlsplit(href)
                self.assertEqual(url.scheme, 'https')
                self.assertTrue(url.hostname and label.strip())
                self.assertIsNone(url.username)
                self.assertNotRegex(href.lower(), r'slack\.com|[?&](?:trk|utm_\w+|share|msockid|sc_channel)=')
                unique.add(href)
        self.assertEqual(len(unique), 40)

    def test_attribution_and_limits(self):
        added = profiles.ADDITIONS
        self.assertEqual(added['National University of Defense Technology']['role'], 'University research')
        self.assertEqual(added['Sunway']['role'], 'Processor family')
        self.assertIn('ownership', added['Sunway']['note'])
        self.assertIn('ownership', added['Moore Threads (Tencent)']['note'])
        for label in ('Hygon', 'Tesla'):
            self.assertIn('availability', added[label]['note'])

    def test_unique_featured_example(self):
        for maker, record in profiles.PROFILES.items():
            rows = [r for r in self.rows if r['maker'] == maker and r['name'] == record['chip']]
            self.assertEqual(len(rows), 1, maker)

    def test_complete_return_index(self):
        for maker, record in profiles.ADDITIONS.items():
            rows = [r for r in self.rows if r['maker'] == maker]
            content = profiles._family(record, maker, rows, '/example.svg', escape(record['chip']))
            self.assertEqual(re.findall(r'href="/chips\.html#chip-([^"]+)"', content),
                             [r['id'] for r in rows])
            self.assertIn('id="cp-list"', content)
            self.assertEqual(content.count('<h1>'), 1)
            for url, _ in record['evidence']:
                self.assertIn(escape(url), content)

    def test_byte_recovery(self):
        changed = profiles.link_examples(self.cells, self.pages)
        self.assertEqual(changed.count(b'<a href='), 183)
        self.assertEqual(profiles.link_examples(changed, self.pages, reverse=True), self.cells)
        with self.assertRaises(ValueError):
            profiles.link_examples(changed, self.pages)

    def test_missing_or_duplicate_canonical(self):
        key = profiles.route('AMD')
        for contents in (b'', self.pages[key] * 2, self.pages[profiles.route('Google')]):
            with self.assertRaises(ValueError):
                profiles.link_examples(self.cells, {**self.pages, key: contents})

    def test_inventory_drift(self):
        with self.assertRaises(ValueError):
            profiles.link_examples(self.cells.replace(b'>NVIDIA<', b'>Different<', 1), self.pages)

    def test_unknown_shell(self):
        with self.assertRaises(ValueError):
            profiles.profile(b'<html></html>', 'AMD', self.rows, b'', b'')
