"""Offline contracts for the four landing captures and six new hub paths."""
from hashlib import sha256
import re
import unittest
from unittest.mock import patch

from . import hub_discovery as guide


def digests(files):
    return {k: sha256(v).hexdigest() for k, v in files.items()}


class DiscoveryTest(unittest.TestCase):
    def setUp(self):
        self.inputs = {k: b'<main id="main">' + anchor + b'</main>'
                       for k, (anchor, _) in guide.INSERTIONS.items()}
        self.pages = {k: ('test-' + k).encode() for k in guide.HUBS}

    def trial(self, entries=None, files=None):
        with patch.object(guide, 'LANDINGS', digests(self.inputs)), \
                patch.object(guide, 'HUBS', digests(self.pages)):
            return guide.preview(self.inputs if entries is None else entries,
                                 self.pages if files is None else files)

    def test_scoped(self):
        self.assertEqual(set(guide.LANDINGS), set(guide.INSERTIONS))
        self.assertEqual(4, len(guide.LANDINGS))
        self.assertEqual(16, len(guide.HUBS))
        self.assertEqual(6, sum(k.endswith('.html') for k in guide.HUBS))
        self.assertEqual(5, sum(k.endswith('.js') for k in guide.HUBS))
        self.assertEqual(5, sum(k.endswith('.css') for k in guide.HUBS))

    def test_every_destination_exactly_once(self):
        paths = []
        for content in self.trial().values():
            paths.extend(re.findall(r'<a href="([^"]+)"', content.decode()))
        self.assertCountEqual(paths, [k for k in guide.HUBS if k.endswith('.html')])

    def test_local_anchors_only(self):
        for _, addition in guide.INSERTIONS.values():
            self.assertNotRegex(addition, rb'(?i)<(?:nav|script|style|form|header|footer|link|meta)|\s(?:id|style|on\w+)=')
            self.assertNotIn(b'://', addition)
            self.assertNotIn(b'//', addition)
            self.assertEqual(addition.count(b'<a '), addition.count(b'</a>'))

    def test_round_trip(self):
        before = dict(self.inputs)
        candidate = self.trial()
        with patch.object(guide, 'LANDINGS', digests(self.inputs)):
            self.assertEqual(before, guide.restore(candidate))
            with self.assertRaises(ValueError):
                guide.restore({**candidate, '/studio/': candidate['/studio/'] + b' '})
        self.assertEqual(before, self.inputs)

    def test_reapplication(self):
        with self.assertRaises(ValueError):
            self.trial(self.trial())

    def test_changed_sources(self):
        for k, b in self.inputs.items():
            with self.assertRaises(ValueError):
                self.trial({**self.inputs, k: b + b' '})
        for k in self.pages:
            with self.assertRaises(ValueError):
                self.trial(files={**self.pages, k: b''})

    def test_incomplete_bundle(self):
        for k in self.pages:
            with self.assertRaises(ValueError):
                self.trial(files={p: b for p, b in self.pages.items() if p != k})

    def test_unrelated_page(self):
        with self.assertRaises(ValueError):
            self.trial({**self.inputs, '/': b''})

    def test_ambiguous_landing(self):
        for k, b in self.inputs.items():
            with self.assertRaises(ValueError):
                guide._insert(k, b + b, False)

    def test_footer_out_of_scope(self):
        for k, (anchor, _) in guide.INSERTIONS.items():
            with self.assertRaises(ValueError):
                guide._insert(k, b'<main id="main"></main><footer>' + anchor + b'</footer>', False)
