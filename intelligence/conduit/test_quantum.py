"""Offline contract tests for the private quantum guide renderer."""
from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import unittest

from xml.etree import ElementTree
import re

from . import quantum as hub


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


class QuantumTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = hub.render(SHELL)
        cls.page = cls.files[hub.PAGE].decode()
        cls.issue = json.loads(Path(hub.__file__).with_suffix('.json').read_bytes())
        cls.rows = cls.issue['records']
        cls.markup = Markup(cls.page)
        cls.main = cls.page.split('<main')[1].split('</main>')[0]
        cls.links = [a['href'] for t,a in Markup(cls.main).tags if t == 'a']

    def test_isolation(self):
        self.assertEqual(set(self.files), {'/quantum.html','/static/css/odc-quantum.css','/static/js/odc-quantum.js'})
        self.assertEqual(self.files, hub.render(SHELL))

    def test_native_shell(self):
        self.assertNotIn('irrelevant page content', self.page)
        self.assertEqual(self.page.count(f'href="{hub.PAGE}" aria-current="page"'), 2)
        self.assertNotIn('href="/careers.html" aria-current', self.page)
        self.assertIn('<a href="/careers.html"><svg class="oc-icon"', self.page)
        self.assertIn('<a href="tools.html">Tools</a>', self.page)
        self.assertEqual(1, self.page.count('id="odc-busbar"'))
        self.assertEqual(1, self.page.count('id="odc-community-panel"'))

    def test_reject_wrong_shell(self):
        for token in (b'odc-community-panel',b'odc-busbar',b'odc-footer.css',b'aria-current',b'canonical'):
            with self.assertRaises(ValueError):
                hub.render(SHELL.replace(token,b'missing'))

    def test_metadata(self):
        self.assertEqual(self.page.count('<h1>'),1)
        self.assertEqual(self.page.count('rel="canonical"'),1)
        self.assertIn('rel="canonical" href="https://odcmatrix.com/quantum.html"',self.page)
        self.assertIn('name="robots" content="index,follow,max-image-preview:large"',self.page)

    def test_versioned_assets(self):
        for k in (hub.JS,hub.CSS):
            self.assertIn(k+'?v='+sha256(self.files[k]).hexdigest()[:10],self.page)

    def test_dated_inventory(self):
        self.assertEqual(self.issue['original']['sha'],'2738f602eff40a116143d99c36f684ec6910cba7c68021f8322c94711872b56a')
        self.assertEqual(self.issue['reviewed'],'2026-12-31')
        self.assertEqual(len(self.rows),47)
        for k in ('name','id','url'):
            self.assertEqual(len({r[k].casefold() for r in self.rows}),47)
        self.assertEqual(Counter(r['kind'] for r in self.rows),{'Hardware':24,'Research':9,'Enabling technology':9,'Cloud & software':5})

    def test_no_script(self):
        self.assertEqual(self.main.count('<article '),47)
        self.assertEqual(self.main.count('<dt>'),27)
        for r in self.rows:
            self.assertIn(hub.record(r), self.main)
            self.assertNotIn(' hidden',hub.record(r))
        self.assertEqual(self.main.count(' hidden'),1)
        self.assertIn('aria-label="Find organizations" hidden',self.main)

    def test_learning_components(self):
        self.assertEqual(len(self.issue['terms']),16)
        self.assertEqual(len(self.issue['approaches']),7)
        self.assertEqual(len(self.issue['gaps']),7)
        self.assertEqual(len({r['focus'] for r in self.rows if r['kind']=='Hardware'}),7)
        self.assertEqual(self.main.split('<div class="qh-paths">')[1].split('</section>')[0].count('<h3>'),3)

    def test_navigation(self):
        ids = [a['id'] for t,a in self.markup.tags if 'id' in a]
        self.assertEqual(len(ids),len(set(ids)))
        for link in self.links:
            if link.startswith('#'):
                self.assertIn(link[1:],ids)
        self.assertEqual([s for s in self.links if s.startswith('/')],self.issue['related'])
        self.assertEqual(len(set(self.issue['related'])),8)

    def test_direct_sources(self):
        refs = [s for s in self.links if s.startswith('https:')]
        self.assertEqual(len(refs),56)
        self.assertEqual(len(set(refs)),56)
        for url in ('http://example.org','javascript:alert(0)','https://me@example.org','/local'):
            with self.assertRaises(ValueError):
                hub.citation(url,'Unexpected')

    def test_role_boundaries(self):
        by_id = {r['id']:r for r in self.rows}
        self.assertEqual(by_id['hw-dwave']['model'],'Annealing')
        self.assertEqual(by_id['hw-quera']['model'],'Analog simulation')
        self.assertIn('does not establish',by_id['hw-microsoft-quantum']['summary'])
        self.assertEqual(by_id['hw-microsoft-quantum']['evidence'],'Peer-reviewed study')
        self.assertIn('simulators',by_id['cloud-amazon-braket']['summary'])
        self.assertEqual(by_id['en-oxford-instruments']['name'],'Quantum Design Oxford')
        self.assertNotRegex(self.main,r'(?i)\d\s*(?:kw|µw|mk|ghz|ns|µs)\b|VC-E|\d\s*:\s*1\b')

    def test_diagrams(self):
        diagrams = re.findall(r'<svg .*?</svg>',self.main,re.S)
        self.assertEqual(len(set(diagrams)),4)
        for item in diagrams:
            root = ElementTree.fromstring(item)
            self.assertEqual(root.get('role'),'img')
            self.assertEqual(root.get('data-schematic'),'conceptual')
            terms = [root.find('{*}'+n) for n in ('title','desc')]
            self.assertEqual([a.get('id') for a in terms],root.get('aria-labelledby').split())
            self.assertGreater(len(terms[1].text),55)
            self.assertNotRegex(item,r'(?i)href=|foreignObject|<script|<style|\son\w+=|url\((?!#)')

    def test_local_controls(self):
        self.assertEqual(self.main.count('data-filter='),5)
        self.assertNotRegex(self.main,r'<(?:form|iframe|script)\b| style=')
        self.assertNotRegex(self.files[hub.JS].decode(),r'fetch\(|localStorage|sessionStorage|innerHTML|sendBeacon|XMLHttpRequest')

    def test_motion_opt_in(self):
        style = self.files[hub.CSS].decode()
        self.assertIn('prefers-reduced-motion:no-preference',style)
        self.assertIn('html[data-motion=on]',style)
        self.assertNotIn('infinite',style)
