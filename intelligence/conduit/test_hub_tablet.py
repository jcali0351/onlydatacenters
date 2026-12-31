"""Synthetic HTML exercises for independent composition and recovery."""
import unittest
from hashlib import sha256
from unittest.mock import patch

from . import hub_tablet as composer


def digests(data):
    return {key: sha256(value).hexdigest() for key, value in data.items()}


class CompositionTest(unittest.TestCase):
    def setUp(self):
        self.entries = {}
        self.hubs = {k: k.encode() for k in composer.discovery.HUBS}
        self.styles = {k: b".td-opening{}" + k.encode() for k in composer.STYLES}
        for key, (anchor, _) in composer.discovery.INSERTIONS.items():
            column = composer.tablet.PAGES.get(key, (None, None, b""))[2]
            self.entries[key] = (
                b'<head></head><main id="main">' + column
                + b'<p class="dc-kicker">Topic</p><h1>Title</h1>'
                + b'<p class="dc-lead">Intro</p>' + anchor
                + (b'</div>' if column else b'') + b'</main>'
            )
        pinned = digests(self.entries)
        pages = {k: (pinned[k], css, col)
                 for k, (_, css, col) in composer.tablet.PAGES.items()}
        for module, name, data in (
            (composer.discovery, 'LANDINGS', pinned),
            (composer.discovery, 'HUBS', digests(self.hubs)),
            (composer.tablet, 'PAGES', pages),
            (composer, 'STYLES', digests(self.styles)),
        ):
            mock = patch.object(module, name, data)
            mock.start()
            self.addCleanup(mock.stop)

    def test_exact_boundaries(self):
        first = composer.discovery.preview(self.entries, self.hubs)
        combined = composer.preview(self.entries, self.hubs, self.styles)
        self.assertEqual({k for k in first if first[k] != combined[k]},
                         {"/debate.html", "/what-runs-here.html"})
        for k, (_, style, _) in composer.tablet.PAGES.items():
            startup = composer.tablet.apply(k, self.entries[k], self.styles[style])
            self.assertEqual(composer.discovery._insert(k, combined[k], True), startup)
            self.assertEqual(combined[k].split(composer._LEAD)[1], first[k].split(composer._LEAD)[1])
        self.assertEqual(composer.restore(combined, self.styles), self.entries)

    def test_drift_and_missing_inputs(self):
        groups = [self.entries, self.hubs, self.styles]
        for i, group in enumerate(groups):
            for k in group:
                args = groups.copy()
                args[i] = {**group, k: group[k] + b" "}
                with self.assertRaises(ValueError):
                    composer.preview(*args)
                del args[i][k]
                with self.assertRaises(ValueError):
                    composer.preview(*args)

    def test_no_reapplication_or_unknown_recovery(self):
        composed = composer.preview(self.entries, self.hubs, self.styles)
        with self.assertRaises(ValueError):
            composer.preview(composed, self.hubs, self.styles)
        for k in composed:
            with self.assertRaises(ValueError):
                composer.restore({**composed, k: composed[k] + b" "}, self.styles)
        with self.assertRaises(ValueError):
            composer.restore(self.entries, self.styles)
        with self.assertRaises(ValueError):
            composer.restore({**composed, "/": b""}, self.styles)

    def test_ambiguous_boundary(self):
        for bad in (b"", composer._LEAD * 2):
            with self.assertRaises(ValueError):
                composer._split(bad)
