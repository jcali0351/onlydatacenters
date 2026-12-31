from html.parser import HTMLParser
from xml.etree import ElementTree as ET
from . import ROUTES, ENGINE, bar
from .sitemap_page import PAGE, render, footer_link, add_to_xml

class Anchors(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.h1 = 0
    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'a':
            self.links.append(data.get('href'))
        if tag == 'h1':
            self.h1 += 1

def test_sitemap_page_contract():
    text = render().decode('utf8')
    assert PAGE == 'sitemap.html'
    assert '/sitemap.html' in ROUTES and '/sitemap.html' not in ENGINE
    assert 'href="https://odcmatrix.com/sitemap.html"' in text
    assert '<meta name="description"' in text
    assert '@@' not in text
    assert text.count('/static/js/odc-sitemap-icons.js?v=2')==1
    assert text.count('/static/css/odc-sitemap-icons.css?v=2')==1
    assert text.index('/static/js/odc-sitemap-icons.js?v=2') < text.index('/static/js/odc-sitemap.js?v=2')
    assert 'not company logos, facility depictions or measured geography' in text
    p=Anchors(); p.feed(text)
    assert p.h1 == 1
    for path in ('/careers.html','/jobs/','/careers/radar','/twin','/tools/rack-lab','/studio/rack.html','/studio/circuit.html','/forum','/sitemap-index.xml','/sitemap-sites.xml'):
        assert path in p.links
    assert bar('/').count('href="/sitemap.html"') == 1
    assert '<a href="/sitemap.html" aria-current="page"' in bar('/sitemap.html')

def test_footer_link_idempotent_and_preserves_nav():
    original='<nav><a href="/sitemap.html">Site Map</a></nav><footer class="bottom tc-footer"><ul><li><a href="terms.html">Terms</a></li></ul></footer>'
    revised=footer_link(original)
    assert revised.count('href="/sitemap.html"') == 2
    assert '<li><a href="terms.html">Terms</a></li><li><a href="/sitemap.html">Site map</a></li>' in revised
    assert footer_link(revised) == revised
    assert footer_link('<footer><a href="/about.html">About</a></footer>').count('href="/sitemap.html"') == 1
    assert footer_link('<article><footer>Reply</footer></article><article><footer>Reply</footer></article>').count('href="/sitemap.html"') == 0

def test_xml_addition():
    from .chip_profiles import PROFILES, route

    manufacturers = tuple(sorted(route(label)[1:] for label in PROFILES))
    assert len(set(manufacturers)) == len(manufacturers) == 22
    source='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://odcmatrix.com/</loc></url></urlset>'
    updated=add_to_xml(source)
    assert updated.count('https://odcmatrix.com/sitemap.html') == 1
    assert add_to_xml(updated) == updated
    expected = ("", "sitemap.html", "studio/architecture.html", "students.html",
                "grants.html", "grant-writing-library.html", "legal/library.html", "quantum.html", *manufacturers)
    assert [loc.text for loc in ET.fromstring(updated).findall("./*/{*}loc")] == [
        "https://odcmatrix.com/" + path for path in expected
    ]
    # A partial export can already include the site map and a dated resource.
    dated = "<url><loc>https://odcmatrix.com/students.html</loc><lastmod>2026-12-31</lastmod></url>"
    partial = source.replace("</urlset>", "<url><loc>https://odcmatrix.com/sitemap.html</loc></url>" + dated + "</urlset>")
    dated_profile = dated.replace("students.html", manufacturers[0])
    partial = partial.replace("</urlset>", dated_profile + "</urlset>")
    filled = add_to_xml(partial)
    assert dated_profile in filled and filled.count(manufacturers[0] + "</loc>") == 1
    assert dated in filled and filled.count("/students.html</loc>") == 1
    assert len(ET.fromstring(filled)) == len(expected) and add_to_xml(filled) == filled

def test_rack_studio_keeps_dot_dock():
    original = '<footer class="rs-bottom"><div><a href="/studio/circuit.html">Campus</a></div></footer>'
    revised = footer_link(original)
    assert revised.endswith('</div></footer>')
    assert revised.count('href="/sitemap.html"') == 1
    assert footer_link(revised) == revised
