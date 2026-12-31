"""Scoped V2 fixtures. No database, site fetch or bulk export."""
from html import escape
import json
import re
from pathlib import Path

import pytest

if __package__:
    from . import breadcrumb_page as bc
else:
    import breadcrumb_page as bc

NAMES = {
    "/": "Home", "/companies.html": "Companies", bc.COMPANY: "Google",
    bc.PLACE: "Singapore", bc.FACILITY: "1-Net North Data Center", bc.GUIDE: "What is a data center?",
}
VERIFIED = {k: {"status": 200, "canonical": bc.ORIGIN + k} for k in NAMES}
STYLE = "0123456789"
CLIENT = "9876543210"


def original(target, leaf=None):
    trail = bc.TRAILS[target]
    items = [{"@type": "ListItem", "position": i, "item": bc.ORIGIN + path,
              "name": leaf if leaf and path == target else NAMES[path]}
             for i, path in enumerate(trail, 1)]
    schema = {"@type": "BreadcrumbList", "itemListElement": items}
    body = '<section class="band html-block"><div class="wrap"><div class="ai-read">'
    if target == bc.GUIDE:
        schema = {"@graph": [schema]}
        body += '<h1>What is a data center?</h1></div></div></section>'
    else:
        old = ['<a href="index.html">Home</a>']
        old.extend(f'<a href="{v[1:]}">{NAMES[v]}</a>' for v in trail[1:-1])
        old.append(escape(items[-1]["name"]))
        nav = '<nav class="dc-crumbs">' + ' / '.join(old) + '</nav>'
        kind = {bc.FACILITY: "record", bc.COMPANY: "company", bc.PLACE: "place"}[target]
        host = f'<div class="dc-{kind}" data-id="test">'
        body = (nav + host if target == bc.COMPANY else host + nav) + '</div>'
    return (f'<head><link rel="canonical" href="{bc.ORIGIN}{target}">'
            '<script type="application/ld+json">' + json.dumps(schema) + '</script></head>'
            '<a class="odc-brand" aria-label="ODC Matrix home" href="/">ODC MATRIX</a>'
            '<div id="odc-bay-05"><a href="/contact.html" data-sample="1">'
            '<span>Contact Us</span><i>↗</i></a></div><main>' + body + '</main>'
            '<footer><a href="/contact.html">Contact Us</a></footer>'
            '<script src="site.js?v=06b9620ce0" defer></script>')


def apply(src, path, receipts=VERIFIED):
    return bc.enhance(src, path, receipts, css_version=STYLE, script_version=CLIENT)


@pytest.mark.parametrize("path", bc.TRAILS)
def test_visible_matches_existing_schema(path):
    src = original(path)
    result = apply(src, path)
    assert result == apply(result, path)
    assert result.count("BreadcrumbList") == result.count('aria-label="Breadcrumb"') == 1
    assert result.count('aria-current="page"') == 1
    assert result.split("</script>", 1)[0] == src.split("</script>", 1)[0]
    assert result.count('href="/contact.html"') == src.count('href="/contact.html"') == 2
    assert result.count('href="/"') == 2
    assert '<footer><a href="/contact.html">Contact Us</a></footer>' in result
    assert bc.CONTACT + 'Contact Us</span><i>↗</i>' in result
    assert result.count(bc.HOME) == 2
    strip = result.split('aria-label="Breadcrumb">')[1].split('</nav>')[0]
    assert re.findall(r'href="([^"]+)"', strip) == list(bc.TRAILS[path][:-1])
    assert NAMES[path] in strip
    assert result.count("odc-record-canary") == int(path in (bc.FACILITY, bc.PLACE))
    if path in (bc.FACILITY, bc.PLACE):
        assert re.search(r'</ol></nav></div><div class="dc-(place|record)"', result)


@pytest.mark.parametrize("path", ["/", "/contact.html", "/forum", "/site.html?id=123",
                                   "/tools/rack-lab", bc.PLACE + "?cc=US", "/unknown.html"])
def test_unsupported_unchanged(path):
    assert apply("untouched", path) == "untouched"


@pytest.mark.parametrize("receipt", [None, {"status": 301, "canonical": bc.ORIGIN + bc.PLACE},
                                      {"status": 200, "canonical": "https://example.org/"}])
def test_reject_unverified_ancestor(receipt):
    receipts = VERIFIED.copy()
    if receipt:
        receipts[bc.PLACE] = receipt
    else:
        del receipts[bc.PLACE]
    with pytest.raises(ValueError):
        apply(original(bc.FACILITY), bc.FACILITY, receipts)


@pytest.mark.parametrize("before,after", [
    ("</head>", '<meta name="robots" content="noindex"></head>'),
    ("</head>", '<link rel="canonical" href="/"></head>'),
    ('"position": 2', '"position": 9'),
    ("BreadcrumbList", "WebSite"),
    ("Contact Us</span>", "Other</span>"),
    ("dc-crumbs", "changed"),
    ("site.js?v=06b9620ce0", "site.js?v=new"),
])
def test_reject_unexpected_template(before, after):
    with pytest.raises(ValueError):
        apply(original(bc.FACILITY).replace(before, after), bc.FACILITY)


def test_escaping_and_guard():
    name = 'Racks & <supplies>'
    page = apply(original(bc.FACILITY, name), bc.FACILITY)
    assert escape(name) in page.split('aria-label="Breadcrumb">')[1]
    with pytest.raises(ValueError):
        bc.enhance(original(bc.FACILITY), bc.FACILITY, VERIFIED, css_version=STYLE)
    with pytest.raises(ValueError):
        bc.enhance(original(bc.PLACE), bc.PLACE, VERIFIED, css_version=STYLE, script_version='?')


def test_finite_paths_and_motion_policy():
    assert len(set(bc.SIGNALS.values())) == len(bc.SIGNALS)
    assert len({tuple(v) for v in bc.ICONS.values()}) == len(bc.ICONS)
    css = (Path(__file__).resolve().parents[2] / 'static/css/odc-breadcrumb.css').read_text()
    assert "data-motion=off" in css and "prefers-reduced-motion:no-preference" in css
    assert "infinite" not in css
