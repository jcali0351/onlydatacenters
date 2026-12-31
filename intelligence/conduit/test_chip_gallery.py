"""Offline source checks. Run from repo root with python -m unittest."""
import json
from pathlib import Path
import re
import unittest
from xml.etree import ElementTree as ET

from . import chip_gallery as cg
from .chip_art import draw, key


class ChipGalleryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = Path('data/site/ai/chips.json').read_bytes().replace(b'\r\n', b'\n')
        cls.script = Path('cms/ai.js').read_text(encoding='utf8')
        cls.chips = cg.catalog(cls.raw, cls.script)
        cls.page = (b'<head><link rel="canonical" href="https://odcmatrix.com/chips.html"></head>'
                    b'<main>' + cg.TITLE + b'<p class="dc-lead">Intro</p>' + cg.FILM
                    + b'</figure><figure>keep</figure>' + cg.MOUNT + b'<section>guide</section></main>')
        cls.art = {}
        cls.candidate = cg.enhance(cls.page, cls.raw, cls.script, b'css', b'js', cls.art.__setitem__)
        cls.text = cls.candidate.decode()

    def test_exact_names(self):
        original = {r[0] for r in json.loads(self.raw)['rows']}
        self.assertEqual(len(original), 183)
        self.assertEqual(original, {c['name'] for c in self.chips})
        self.assertEqual(183, len(set(re.findall(r'<tr id="chip-([^"]+)"', self.text))))
        for c in self.chips:
            self.assertIn(cg.esc(c['name']), self.text)

    def test_partial_feed(self):
        with self.assertRaises(ValueError):
            cg.catalog(self.raw[:-12], self.script)

    def test_undated(self):
        self.assertEqual(18, sum(not c['date'] for c in self.chips))
        self.assertEqual(137, self.text.count('<circle cx=') - 8 - 3)
        self.assertEqual(18, self.text.count('data-field="date" data-value=""'))

    def test_public_references(self):
        self.assertIn(cg.JALAPENO, self.text)
        self.assertNotIn('slack', self.text.lower())
        self.assertEqual(160, sum(bool(c['link']) for c in self.chips))
        for c in self.chips:
            if c['link']:
                self.assertIn(cg.external(c['link'], cg.esc(c['name'])), self.text)
        self.assertNotIn('/chip-manufacturer-', self.text)

    def test_makers(self):
        self.assertEqual(22, len({c['maker'] for c in self.chips}))
        self.assertEqual(['GroqChip LPU v1'], [c['name'] for c in self.chips if c['maker']=='Groq'])
        self.assertIn(cg.GROQ, self.text)

    def test_units(self):
        self.assertIn('230 MB', self.text)
        self.assertEqual(2, self.text.count(' GB LPDDR5</b>'))
        for c in self.chips:
            for field in ['bf16','fp8','price','tdp','memory','bandwidth','nm']:
                shown = cg.metric(c, field)
                if c[field] is None:
                    self.assertEqual('—', shown)
                elif c[field]:
                    self.assertNotRegex(shown, r'^0(?:\s|$)')

    def test_systems(self):
        self.assertEqual(14, self.text.count('href="/tech/hardware/'))
        self.assertIn('/tech/hardware/h100"', self.text)
        self.assertIn('/tech/hardware/helios"', self.text)

    def test_static_and_lazy(self):
        self.assertEqual(183, self.text.count('loading="lazy"'))
        self.assertEqual(183, self.text.count('alt="Conceptual illustration of '))
        self.assertEqual(183, self.text.count('aria-label="Inspect '))
        self.assertEqual(183, len(self.art))
        for path, svg in self.art.items():
            self.assertEqual(2, self.text.count(path))
            self.assertTrue(path.endswith(cg.digest(svg)[:10]+'.svg'))

    def test_art_geometry(self):
        signature = set()
        for c in reversed(self.chips):
            svg = draw(c)
            tree = ET.fromstring(svg)
            self.assertEqual('0 0 480 288', tree.attrib['viewBox'])
            self.assertIn(c['name'], tree[0].text)
            ids = [e.attrib['id'] for e in tree.iter() if 'id' in e.attrib]
            self.assertEqual(len(set(ids)), len(ids))
            self.assertTrue({'substrate','carrier','silicon'} <= set(ids))
            self.assertNotRegex(svg, rb'<script|href=|onload=|foreignObject|<image')
            signature.add(re.sub(rb'<title>.*?</title>|#[A-Fa-f0-9]{6}', b'', svg))
            self.assertLess(len(svg), 18000)
        self.assertEqual(183, len(signature))

    def test_identity(self):
        self.assertNotEqual(key('Part X'), key('Part-X'))
        self.assertTrue(all(key(c['name'])==c['id'] for c in self.chips))

    def test_exact_inverse(self):
        self.assertEqual(self.page, cg.restore(self.candidate))
        self.assertIn(b'<figure>keep</figure>', self.candidate)

    def test_initial_layout(self):
        self.assertEqual(1, self.candidate.count(cg.SLOT))
        self.assertEqual(1, self.candidate.count(cg.RESERVE + cg.FILM))
        self.assertEqual(1, self.candidate.count(b'<h1>AI chips</h1>'))
        self.assertNotIn(b'class="odc-cinema"', self.candidate)
        self.assertNotIn(b'class="dc-photos', self.candidate)
        self.assertIn(b'<p class="dc-lead">Intro</p>' + cg.RESERVE, self.candidate)
        for token in (cg.SLOT, cg.RESERVE, cg.FILM):
            with self.assertRaises(ValueError):
                cg.restore(self.candidate.replace(token, b''))

    def test_fallback_drawings(self):
        css = Path('static/css/odc-chip-gallery.css').read_text(encoding='utf8')
        paths = re.findall(r'url\("(/static/chips/[^"]+\.svg)"\)', css)
        self.assertEqual(len(paths), 2)
        for path, name in zip(paths, ('NVIDIA H100 PCIe', 'Google TPU v4')):
            self.assertIn(name.encode(), cg.RESERVE)
            self.assertIn(name, ET.fromstring(self.art[path])[0].text)

    def test_reject_drifted_layout(self):
        with self.assertRaises(ValueError):
            cg.enhance(self.page + cg.TITLE, self.raw, self.script,
                       b'css', b'js', lambda *args: None)
        for token in (cg.TITLE, b'class="dc-lead"', cg.FILM):
            with self.assertRaises(ValueError):
                cg.enhance(self.page.replace(token, b''), self.raw, self.script,
                           b'css', b'js', lambda *args: None)

    def test_reject_wrong_page_duplicate_and_second_insert(self):
        for bad in [self.page.replace(b'chips.html', b'other.html'), self.page+cg.MOUNT, self.candidate]:
            with self.assertRaises(ValueError):
                cg.enhance(bad, self.raw, self.script, b'css', b'js', lambda *args:None)
