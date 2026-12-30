from collections import Counter
import re
from .footer_page import A, CSS, FOOTER, enhance
from . import engine, sitemap_page

HEAD = '<html><head><title>Fixture</title></head><body><header id="odc-busbar">Preserve</header><main>Content</main>'
TAIL = '<script src="/original.js"></script></body></html>'

def hrefs(markup):
    return Counter(a["href"] for a in A.finditer(markup))

def footer(markup):
    return list(FOOTER.finditer(markup))[0]

def test_static_footer_preserves_links_and_content():
    body = ('<footer class="bottom tc-footer"><div class="wrap bottom-in tc-cols">'
            '<div class="tc-col"><strong class="bottom-name"><img src="brand/logo.svg" alt="ODC Matrix"></strong><p>Keep this description.</p></div>'
            '<div class="tc-col"><h2 class="tc-h">About</h2><ul><li><a href="terms.html">Terms</a></li>'
            '<li><a href="/sitemap.html" aria-current="page">Site map</a></li><li><a href="contact.html">Contact</a></li></ul></div>'
            '</div><p class="wrap made">Design by Tenshi Systems</p></footer>')
    source = HEAD + body + TAIL
    out = enhance(source)
    f = footer(out)
    assert hrefs(body) + Counter({'#top': 1}) == hrefs(f[0])
    assert 'Keep this description.' in f[0]
    assert 'Design by Tenshi Systems' in f[0]
    assert 'src="brand/logo.svg"' in f[0]
    assert f[0].count('class="odc-f-actions"') == 1
    assert '<a href="/sitemap.html" aria-current="page">Site map</a>' in f[0]
    assert 'class="bottom tc-footer odc-premium-footer"' in f[0]
    assert out.replace(CSS, '').replace(f[0], body) == source
    assert enhance(out) == out

def test_native_route_footer_and_missing_actions():
    orig = '<footer><a href="/index.html">ODC Matrix</a><span>Tenshi Systems</span><a href="/tools.html#library">Tools</a></footer>'
    source = HEAD + orig + TAIL
    out = enhance(source)
    f = footer(out)
    expected = hrefs(orig) + Counter({'/':1, '/contact.html':1, '/sitemap.html':1, '#top':1})
    assert hrefs(f[0]) == expected
    assert 'Tenshi Systems' in f[0]
    assert out.replace(CSS, '').replace(f[0], orig) == source
    assert enhance(out) == out

def test_sitemap_footer_preserves_route_and_current():
    source = sitemap_page.render().decode("utf8")
    old = footer(source)[0]
    out = enhance(source)
    new = footer(out)[0]
    assert new.count('href="/sitemap.html"') == 1
    assert 'aria-current="page"' in new
    assert 'sm-footer odc-premium-footer' in new
    assert out.replace(CSS, '').replace(new, old) == source

def test_skip_article_and_control_footers_and_missing_head():
    forum = HEAD + '<article><footer><a href="/terms.html">Source</a></footer></article>' * 8 + TAIL
    studio = HEAD + '<footer class="rs-bottom"><button>Model</button><a href="/sitemap.html">Site map</a></footer>' + TAIL
    assert enhance(forum) == forum
    assert enhance(studio) == studio
    assert enhance('<footer class="tc-footer">Footer only</footer>') == '<footer class="tc-footer">Footer only</footer>'

def test_native_engine_hook():
    native = '<html><head><title>Rack Lab</title></head><body>@@BUSBAR@@<main><h1>Rack</h1></main><footer><a href="/index.html">ODC Matrix</a><span>Tenshi Systems</span><a href="/tools.html#library">Tools</a></footer></body></html>'
    out = engine(native, '/tools/rack-lab')
    assert 'odc-premium-footer' in out
    assert out.count(CSS) == 1
    assert engine(out, '/tools/rack-lab') == out

