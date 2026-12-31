"""Offline contract tests for the private Student Hub renderer."""
from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
import json
import unittest

from . import students as hub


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


class StudentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = hub.render(SHELL)
        cls.body = cls.files[hub.PAGE].decode()
        cls.tags = Markup(cls.body).tags
        cls.links = [a for tag, a in cls.tags if tag == 'a']
        cls.programs = [a for tag, a in cls.tags if a.get('class') == 'program-card']
        cls.data = json.loads((hub.DATA / 'programs.json').read_bytes())
        cls.fund = json.loads((hub.DATA / 'funding.json').read_bytes())

    def test_artifact_scope(self):
        self.assertEqual(set(self.files), {hub.PAGE, hub.CSS, hub.JS})
        for path in [hub.CSS, hub.JS]:
            self.assertIn(path + '?v=' + sha256(self.files[path]).hexdigest()[:10], self.body)

    def test_public_identity(self):
        self.assertIn('href="https://odcmatrix.com/students.html"', self.body)
        self.assertEqual(self.body.count('rel="canonical"'), 1)
        self.assertIn('content="index,follow,max-image-preview:large"', self.body)
        self.assertEqual(self.body.count('<h1>'), 1)

    def test_isolate_shell(self):
        self.assertNotIn('irrelevant page content', self.body)
        self.assertIn('<a href="/careers.html"><svg class="oc-icon"', self.body)
        self.assertIn('Existing links</footer>', self.body)

    def test_shell_drift(self):
        for field in [b'odc-busbar', b'odc-community-panel', b'aria-current', b'canonical', b'odc-footer.css']:
            with self.assertRaises(ValueError):
                hub.render(SHELL.replace(field, b'changed'))

    def test_raw_resources(self):
        self.assertEqual(Counter(a['data-group'] for a in self.programs),
                         {'Academic offering': 27, 'Training & credential': 19})
        self.assertEqual(len(set(a['data-id'] for a in self.programs)), 46)
        self.assertEqual(len(set(a['providerId'] for a in self.data['records'])), 33)
        self.assertEqual(self.body.count('class="path-card"'), 9)
        self.assertEqual(self.body.count('class="funding-card"'), 10)

    def test_identity_and_provider(self):
        for given, shown in zip(self.data['records'], self.programs, strict=True):
            for name, key in [('programId', 'id'), ('providerName', 'school'), ('programName', 'title'),
                              ('credentialType', 'type'), ('credentialName', 'credential'),
                              ('providerType', 'provider'), ('providerUrl', 'link')]:
                self.assertEqual(given[name], shown['data-' + key])
            self.assertEqual(given['region'] or 'Not recorded', shown['data-region'])
            self.assertEqual(given['countryName'] or 'Location not stated', shown['data-country'])

    def test_all_sources(self):
        links = {a['href'] for a in self.links}
        for r in self.data['records']:
            self.assertIn(r['providerUrl'], links)
            self.assertTrue(all(c['url'] in links for c in r['evidence']))
        for r in self.fund['records']:
            self.assertTrue(set(r['sourceUrls']) <= links)
        self.assertTrue({r['url'] for r in self.data['relations']} <= links)

    def test_academic_coverage(self):
        academic = [a for a in self.programs if a['data-group'] == 'Academic offering']
        self.assertEqual(len({a['data-country'] for a in academic}), 6)
        self.assertEqual(len({a['data-region'] for a in academic if a['data-country'] == 'United States'}), 9)
        self.assertEqual(sum(a['data-type'] == 'Opportunity directory' for a in self.programs), 2)

    def test_unknowns(self):
        for key, count in [('cost', 44), ('duration', 40), ('mode', 42), ('region', 27)]:
            self.assertEqual(sum(a['data-' + key] == 'Not recorded' for a in self.programs), count)
        self.assertEqual(sum(a['data-country'] == 'Location not stated' for a in self.programs), 15)

    def test_display_corrections(self):
        self.assertNotIn('September 2026', self.body)
        for phrase in ['September 2027', 'February 2027', 'scheduled award', 'up to $250',
                       'Course applications closed', 'Closed / capacity', 'Scholarship deadline unknown',
                       'offline at review', 'could not recheck']:
            self.assertIn(phrase, self.body)

    def test_pathways_have_results(self):
        subjects = {tag for a in self.programs for tag in a['data-subject'].split('|')}
        for pathway in self.data['pathways']:
            self.assertIn(pathway['tag'], subjects)

    def test_fragments(self):
        ids = [a['id'] for _, a in self.tags if 'id' in a]
        self.assertEqual(len(set(ids)), len(ids))
        for a in self.links:
            if a['href'].startswith('#'):
                self.assertIn(a['href'][1:], ids)

    def test_no_external_bootstrap(self):
        for name, attrs in self.tags:
            if name in ['script', 'img', 'iframe', 'video', 'source']:
                self.assertFalse(attrs.get('src', '').startswith(('http', '//')))
        for link in self.links:
            if link.get('target') == '_blank':
                self.assertEqual(link['rel'], 'noopener noreferrer')

    def test_source_policy(self):
        for bad in ['javascript:alert(1)', 'http://example.org', 'https://u:p@host', '//example.org', 'https://a b']:
            with self.assertRaises(ValueError):
                hub.safe_url(bad)
        self.assertNotIn('<', hub.e('<a>'))

    def test_offline(self):
        js = self.files[hub.JS].decode()
        for api in ['innerHTML', 'fetch(', 'localStorage', 'sendBeacon', 'XMLHttpRequest', 'document.cookie']:
            self.assertNotIn(api, js)

    def test_motion(self):
        style = self.files[hub.CSS].decode()
        for token in ['prefers-reduced-motion:reduce', 'data-motion=off', 'focus-within', 'edu-flow-path']:
            self.assertIn(token, style)

    def test_determinism(self):
        self.assertEqual(hub.render(SHELL), self.files)
