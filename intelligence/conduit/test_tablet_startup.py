"""Offline checks using the two pinned public pages supplied by the caller."""
import os
import re
import unittest
from hashlib import sha256
from pathlib import Path
from unittest.mock import patch

from . import tablet_startup as article


class TestStartup(unittest.TestCase):
    def setUp(self):
        self.root = Path(__file__).resolve().parents[2]

    def test_routes(self):
        self.assertEqual(set(article.PAGES), {"/debate.html", "/what-runs-here.html"})

    def test_other_route_refused(self):
        with self.assertRaises(KeyError):
            article.apply("/index.html", b"", b"")

    def test_ambiguous_slots_refused(self):
        for slot in (article.KICKER, article.END, b"</head>"):
            for page in (b"", slot * 2):
                with self.assertRaises(ValueError):
                    article._once(page, slot, b"")

    def test_styles(self):
        for _, path, _ in article.PAGES.values():
            css = (self.root / path[1:]).read_bytes()
            self.assertIn(b"(scripting:enabled)", css)
            self.assertIn(b"(scripting:none)", css)
            self.assertIn(b":has(> h1)", css)
            self.assertNotRegex(css, rb"(?i)display:\s*none|opacity:|visibility:|@import|url\(|animation:|pointer-events:")

    def test_both_roundtrips(self):
        for route, (digest, path, column) in article.PAGES.items():
            css = (self.root / path[1:]).read_bytes()
            before = os.environ.get("ODC_STARTUP_ORIGINALS")
            if before:
                page = (Path(before) / digest).read_bytes()
                self.assertEqual(sha256(page).hexdigest(), digest)
            else:
                page = (b"<head></head><main>" + column + article.KICKER
                        + b"Section</p><h1>Title</h1><p>Lead</p>"
                        + (b"</div>" if column else b"") + b"</main>")
                digest = sha256(page).hexdigest()
            with self.subTest(route=route), patch.dict(article.PAGES, {route: (digest, path, column)}):
                out = article.apply(route, page, css)
                self.assertEqual(article.undo(route, out, css), page)
                self.assertEqual(out.count(article.OPENING), 1)
                self.assertEqual(out.count(path.encode()), 1)
                self.assertIn(sha256(css).hexdigest()[:10].encode(), out)
                for pattern in (rb"<a\b[^>]*>", rb"<script\b.*?</script>", rb"<(?:h1|table)\b.*?</(?:h1|table)>"):
                    self.assertEqual(re.findall(pattern, page, re.S), re.findall(pattern, out, re.S))
                for bad in (out, page + b" "):
                    with self.assertRaises(ValueError):
                        article.apply(route, bad, css)
                for bad in (out + b" ", out.replace(article.OPENING, b"")):
                    with self.assertRaises(ValueError):
                        article.undo(route, bad, css)
                with self.assertRaises(ValueError):
                    article.apply(route, page, b"")
                with self.assertRaises(ValueError):
                    article.undo(route, out, css + b" ")
