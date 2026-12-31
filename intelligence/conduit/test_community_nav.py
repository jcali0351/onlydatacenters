"""Offline tests of the Community insert. No engine or network required."""
from pathlib import Path
import re
import unittest
import importlib.util

spec = importlib.util.spec_from_file_location("community_nav", Path(__file__).with_name("community_nav.py"))
nav = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nav)


def shell(path="/"):
    buttons = ''.join(f'<button class="odc-channel" data-channel="0{i}">0{i}</button>'
                      for i in range(1, 6))
    return (f'<html><head><link rel="canonical" href="https://odcmatrix.com{path}"></head>\r\n'
            '<body><header id="odc-busbar">' + nav.NAV[0] + buttons + '</nav></header>'
            + nav.NAV[1] + buttons + '</nav><div id="odc-bay-05">Studio &amp; Field</div>'
            '<main><h1>Test — page</h1></main><footer>Original</footer></body></html>').encode()


class CommunityTests(unittest.TestCase):
    def test_exact_recovery(self):
        for url in ['/', '/tools/rack-lab'] + [r[0] for r in nav.ROUTES]:
            with self.subTest(url=url):
                before = shell(url)
                self.assertEqual(nav.restore(nav.enhance(before)), before)

    def test_repeated_insert(self):
        candidate = nav.enhance(shell())
        self.assertEqual(nav.enhance(candidate), candidate)

    def test_two_triggers_one_native_landmark(self):
        result = nav.enhance(shell()).decode()
        self.assertEqual(result.count('class="oc-trigger"'), 2)
        self.assertEqual(result.count('aria-controls="odc-community-panel"'), 2)
        self.assertEqual(result.count('id="odc-community-panel"'), 1)
        self.assertIn('popover="auto" aria-labelledby="oc-heading"', result)
        self.assertIn('aria-label="Close Community"', result)
        self.assertEqual(result.count('class="odc-channel"'), 10)

    def test_only_reviewed_destinations(self):
        output = nav.enhance(shell()).decode()
        self.assertEqual(re.findall('<a href="([^"]+)"', output),
                         ['/news.html','/blog.html','/forum','/jobs/','/careers.html','/careers/radar'])
        self.assertEqual(len({nav.icon(r[3]) for r in (*nav.ROUTES, nav.BLOG)}), 6)

    def test_upgrade_only_one_link_on_pilot(self):
        for url in ['/', '/news.html', '/jobs/', '/careers.html', '/directory.html']:
            with self.subTest(url=url):
                before = shell(url).replace(b'Original', b'<a href="/blog.html">Blog</a>')
                pilot = nav._insert(before.decode(), include_blog=False).encode()
                self.assertEqual(nav.restore(pilot), before)
                after = nav.enhance(pilot)
                self.assertEqual(nav.enhance(before), after)
                self.assertEqual(nav.enhance(after), after)
                self.assertEqual(nav.remove_blog(after), pilot)
                self.assertEqual(nav.restore(after), before)
                news = nav.entry(nav.ROUTES[0], url).encode()
                blog = nav.entry(nav.BLOG, url).encode()
                self.assertEqual(after, pilot.replace(news, news + blog))
                self.assertEqual(after.count(b'href="/blog.html"'), 2)
                self.assertEqual(after.count(b'aria-current="page"'), pilot.count(b'aria-current="page"'))

    def test_other_pages_keep_original_panel(self):
        for url in ['/forum', '/careers/radar', '/blog.html', '/blog-article.html',
                    '/jobs/index.html', '/index.html', '/tools/rack-lab', '/news.html/']:
            with self.subTest(url=url):
                before = nav._insert(shell(url).decode(), include_blog=False).encode()
                self.assertEqual(nav.enhance(before), before)
                self.assertEqual(nav.enhance(shell(url)), before)
                self.assertNotIn(b'href="/blog.html"', before)
                with self.assertRaises(ValueError):
                    nav.remove_blog(before)

    def test_partial_reordered_and_duplicate_links_rejected(self):
        current = nav.enhance(shell())
        blog = nav.entry(nav.BLOG, '/').encode()
        news = nav.entry(nav.ROUTES[0], '/').encode()
        for altered in [current.replace(blog, blog + blog),
                        current.replace(news + blog, blog + news),
                        current.replace(b'/blog.html', b'/other.html'),
                        current.replace(b'odc-community.css?v=', b'odc-community.css?v=x')]:
            with self.assertRaises(ValueError):
                nav.enhance(altered)
            with self.assertRaises(ValueError):
                nav.remove_blog(altered)
        with self.assertRaises(ValueError):
            nav.remove_blog(nav.remove_blog(current))

    def test_aria_current_exact(self):
        for path, *_ in nav.ROUTES:
            out = nav.enhance(shell(path)).decode()
            self.assertEqual(out.count('aria-current="page"'), 1)
            self.assertIn(f'href="{path}" aria-current="page"', out)
        self.assertNotIn(b'aria-current', nav.enhance(shell('/jobs/not-a-match')))

    def test_local_versioned_assets(self):
        out = nav.enhance(shell()).decode()
        self.assertRegex(out, r'href="/static/css/odc-community\.css\?v=[a-f0-9]{10}"')
        self.assertRegex(out, r'defer src="/static/js/odc-community\.js\?v=[a-f0-9]{10}"')
        self.assertNotIn('style=', out)
        self.assertNotIn('onclick=', out)

    def test_changed_landmarks(self):
        for token in [*nav.NAV, '</head>', 'id="odc-busbar"', 'id="odc-bay-05"', 'data-channel="03"', 'rel="canonical"']:
            with self.subTest(token=token), self.assertRaises(ValueError):
                nav.enhance(shell().replace(token.encode(), b'other', 1))

    def test_duplicate_rails(self):
        with self.assertRaises(ValueError):
            nav.enhance(shell()+nav.NAV[1].encode())

    def test_existing_partial_rejected(self):
        with self.assertRaises(ValueError):
            nav.enhance(shell()+b'<button class="oc-trigger"></button>')

    def test_unexpected_edit_stops_inverse(self):
        with self.assertRaises(ValueError):
            nav.restore(nav.enhance(shell()).replace(b'Career guide', b'Change'))


if __name__ == '__main__':
    unittest.main()
