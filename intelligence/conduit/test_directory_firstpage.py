"""Offline tests. Set ODC_DIRECTORY_EVIDENCE to the frozen Directory review folder."""
from html.parser import HTMLParser
from pathlib import Path
import json
import os
import unittest

from . import directory_firstpage as page


class Index(HTMLParser):
    def __init__(self, content):
        super().__init__()
        self.anchors = []
        self.ids = []
        self.feed(content.decode())
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and attrs.get("href", "").startswith("data-center-"):
            self.anchors.append(attrs["href"])
        if attrs.get("id"):
            self.ids.append(attrs["id"])


@unittest.skipUnless(os.environ.get("ODC_DIRECTORY_EVIDENCE"), "requires public snapshot")
class FirstPage(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = Path(os.environ["ODC_DIRECTORY_EVIDENCE"])
        cls.original = (folder / "receipts" / page.PAGE).read_bytes()
        cls.catalog = tuple((folder / "receipts" / h).read_bytes() for h in page.PINS)
        source = Path(__file__).resolve().parents[2]
        cls.assets = tuple((source / k[1:]).read_bytes() for k in (page.STYLE, page.ADAPTER))
        cls.preview = page.render(cls.original, cls.catalog, *cls.assets)
        cls.result = Index(cls.preview)
        cls.listing = page.first_page(*cls.catalog)
        cls.expected = json.loads((folder / "verified-order.json").read_bytes())

    def test_default_order(self):
        self.assertEqual(["/" + x for x in self.result.anchors], self.expected["paths"])

    def test_one_hundred_direct_links(self):
        self.assertEqual(Index(self.original).anchors, [])
        self.assertEqual(len(self.result.anchors), 100)
        self.assertEqual(len(set(self.result.anchors)), 100)

    def test_snapshot(self):
        self.assertIn(b"First 100 of 3,634 sites", self.listing)
        self.assertIn(b'datetime="2026-12-13"', self.listing)
        self.assertIn(b"without filters", self.listing)
        self.assertIn(b"require JavaScript", self.listing)

    def test_escaped_and_missing_data(self):
        self.assertIn(b"CoreWeave Dalton 1 &amp; 2", self.listing)
        self.assertEqual(self.listing.count(b"Company not listed"), 7)

    def test_no_new_duplicate_ids(self):
        self.assertEqual(self.result.ids.count("df-title"), 1)
        self.assertEqual([v for v in self.result.ids if v != "df-title"], Index(self.original).ids)

    def test_unchanged_mount_and_raw_body(self):
        self.assertEqual(self.preview.count(page.HOST), 1)
        self.assertEqual(self.preview.split(b"</head>")[1].replace(self.listing, b"", 1),
                         self.original.split(b"</head>")[1])

    def test_asset_versions(self):
        for name, data in zip((page.STYLE, page.ADAPTER), self.assets):
            self.assertEqual(self.preview.count((name + "?v=" + page.digest(data)[:10]).encode()), 1)

    def test_inverse(self):
        self.assertEqual(page.restore(self.preview, self.catalog, *self.assets), self.original)

    def test_catalog_drift(self):
        for i in range(4):
            inputs = list(self.catalog)
            inputs[i] += b" "
            with self.subTest(i=i), self.assertRaises(ValueError):
                page.first_page(*inputs)

    def test_shell_drift_and_double_insertion(self):
        for body in (self.original + b" ", self.preview):
            with self.assertRaises(ValueError):
                page.render(body, self.catalog, *self.assets)

    def test_refuse_partial_rollback(self):
        for body in (self.preview.replace(b"df-title", b"new", 1), self.preview + b" "):
            with self.assertRaises(ValueError):
                page.restore(body, self.catalog, *self.assets)

    def test_assets_required(self):
        with self.assertRaises(ValueError):
            page.render(self.original, self.catalog, b"", self.assets[1])
