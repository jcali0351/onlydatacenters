"""Architecture Studio contracts. Run without a server, network or database."""
import hashlib
import re
import unittest

from . import architecture as arch


STUDIO = b"""<link rel="canonical" href="https://odcmatrix.com/studio/">
<body><div id="odc-busbar" data-bus="05"><a href="/studio/" aria-current="page">Studio</a></div>
<main id="main" class="studio-hub" data-studio>Hub only</main></body>"""
ART = [
    "dad2021414310d5e93ea89dce735043f3e123c8215effe7e5764726cfaaff9fe",
    "3276e4fe9d7548ca58e8d907e782f3d1e4cbd4725623ee338799c92304ce25c1",
    "99dca283afed8c1709c0337b702fffeb3b0619e3e6e98bae81a9385d7f8c8357",
    "4bc95835dc93fcf95db9380ad35cc905cdb9681e109941dd82c747d867002753",
]


class ArchitectureTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = arch.render(STUDIO)
        cls.html = cls.files[arch.PAGE].decode()
        cls.main = cls.html.split("<main", 1)[1].split("</main>", 1)[0]

    def test_scope(self):
        self.assertEqual(set(self.files), {"/studio/architecture.html",
                         "/static/css/odc-architecture.css", "/static/js/odc-architecture.js"})
        self.assertEqual(self.files, arch.render(STUDIO))

    def test_versions(self):
        for path in (arch.CSS, arch.JS):
            digest = hashlib.sha256(self.files[path]).hexdigest()[:10]
            self.assertEqual(self.html.count(f'"{path}?v={digest}"'), 1)

    def test_shell(self):
        self.assertIn('data-bus="05"', self.html)
        self.assertIn('href="/studio/" data-preview-mode', self.html)
        self.assertNotIn('href="/studio/" aria-current', self.html)
        self.assertEqual(self.html.count(f'href="{arch.PAGE}" aria-current="page"'), 2)
        self.assertNotIn("Hub only", self.html)
        for mark in ('id="odc-busbar"', "odc-premium-footer", "<h1>", 'id="odc-community-panel"'):
            self.assertEqual(self.html.count(mark), 1)

    def test_reject_unexpected_shell(self):
        for token in (b'aria-current', b'canonical', b'id="odc-busbar"', b'data-studio'):
            with self.assertRaises(ValueError):
                arch.render(STUDIO.replace(token, b'changed'))
        with self.assertRaises(ValueError):
            arch.render(STUDIO + STUDIO)

    def test_public_metadata(self):
        self.assertIn('content="index,follow,max-image-preview:large"', self.html)
        self.assertIn('rel="canonical" href="https://odcmatrix.com/studio/architecture.html"', self.html)
        self.assertNotIn("GameApplication", self.html)

    def test_approved_art(self):
        drawings = re.findall(r'<svg role="img" .*?</svg>', self.main, re.S)
        self.assertEqual([hashlib.sha256(s.encode()).hexdigest() for s in drawings], ART)
        for drawing in drawings:
            self.assertIn('aria-label="', drawing)
            self.assertNotRegex(drawing, r'(?i)href=|<script|<image|on\w+=|<foreignObject')

    def test_ids_and_layers(self):
        ids = re.findall(r'\bid="([^"]+)"', self.html)
        self.assertEqual(len(ids), len(set(ids)))
        panels = re.findall(r'aria-controls="(ar-[^"]+)"', self.main)
        self.assertEqual(len(set(panels)), 12)
        self.assertTrue(set(panels) <= set(ids))
        for name in ("program", "walls", "materials"):
            self.assertEqual(self.main.count(f'data-panel="{name}"'), 4)

    def test_static_content(self):
        self.assertEqual(self.main.count('<li>'), 36)
        self.assertEqual(self.main.count('class="ar-study"'), 4)
        self.assertNotRegex(self.main, r'<(?:article|section|figure)\b[^>]*hidden')
        self.assertEqual(self.main.count('data-filter="'), 5)
        self.assertIn("conceptual", self.main)
        self.assertIn("unsuitable for construction", self.main)

    def test_destinations(self):
        self.assertEqual(set(re.findall('href="([^"]+)"', self.main)), {
            "/studio/", "/campus-3d.html", "/tools/campus-builder", "/studio/circuit.html",
            "/studio/rack.html", "/engineering.html", "/calculators.html"})

    def test_no_services(self):
        self.assertNotRegex(self.files[arch.JS], rb'fetch\(|XMLHttpRequest|sendBeacon|localStorage|innerHTML|eval\(')
        self.assertEqual(re.findall(r'<script[^>]*>.*?</script>', self.main, re.S),
                         [f'<script src="{arch.JS}?v={hashlib.sha256(self.files[arch.JS]).hexdigest()[:10]}"></script>'])
        self.assertNotRegex(self.main, r'<(?:form|iframe|object|embed)\b|\.glb|style=')
        self.assertEqual(self.main.count('class="ar-replay" hidden'), 4)

    def test_motion(self):
        for key in (arch.CSS, arch.JS):
            self.assertIn(b"prefers-reduced-motion", self.files[key])
            self.assertIn(b"data-motion", self.files[key])
        self.assertNotIn(b"infinite", self.files[arch.CSS])
