"""Independent source contracts for the SEO-001 glossary metadata."""
import html
import json
import re

import pytest

from .glossary_page import enhance_glossary
from .glossary_schema import CANONICAL, OPEN, SCRIPT_ID, defined_term_set, enhance_glossary_schema
from .test_glossary_page import fixture, source_terms

BASE_GRAPH = {
    "@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "name": "Glossary", "url": CANONICAL},
        {"@type": "BreadcrumbList", "itemListElement": []},
    ]
}


def exported():
    return enhance_glossary(fixture().replace(
        "</head>", '<script type="application/ld+json">' + json.dumps(BASE_GRAPH) +
        '</script></head>'))


def _extract(page):
    pattern = "\n" + re.escape(OPEN) + r"(.*?)</script>\n"
    found = list(re.finditer(pattern, page, re.S))
    assert len(found) == 1
    match = found[0]
    return json.loads(match[1]), page[:match.start()] + page[match.end():]


def test_exact_visible_terms_unique_anchors_and_lossless_insertion():
    source = exported()
    result = enhance_glossary_schema(source)
    graph, recovered = _extract(result)
    assert recovered == source
    assert graph["@type"] == "DefinedTermSet" and graph["@context"] == "https://schema.org"
    assert graph["url"] == CANONICAL and graph["name"] == "Glossary"
    assert graph["description"] == "The words you will meet on this site"
    expected = source_terms()
    actual = graph["hasDefinedTerm"]
    assert len(actual) == 48 and [x["name"] for x in actual] == [x[0] for x in expected]
    for actual_term, (term, definition) in zip(actual, expected):
        assert actual_term["@type"] == "DefinedTerm"
        assert actual_term["description"] == definition
        assert actual_term["name"] == term
        target = re.search(r'<dt id="([^"]+)">' + re.escape(html.escape(term)) + r'</dt>', source)
        if target:
            assert actual_term["url"] == CANONICAL + "#" + target[1]
        else:
            assert "url" not in actual_term
    assert len({x["url"] for x in actual if "url" in x}) == 18
    assert enhance_glossary_schema(result) == result
    assert graph == defined_term_set(source)


@pytest.mark.parametrize("damage", [
    lambda x: x.replace('<dt id="g-A">Accelerator</dt>', '<dt>Unknown</dt>'),
    lambda x: x.replace('<dt>AI campus</dt>', '<dt>Accelerator</dt>'),
    lambda x: x.replace('class="odc-glossary-definition"', 'class="lost"', 1),
    lambda x: x.replace('<p class="odc-glossary-definition">', '<p hidden class="odc-glossary-definition">', 1),
    lambda x: x.replace('<dt id="g-A">', '<dt id="g-A"><span aria-hidden="true">').replace('Accelerator</dt>', 'Accelerator</span></dt>', 1),
    lambda x: x.replace('<dt>AI campus</dt>', '<dt id="g-A">AI campus</dt>'),
    lambda x: x.replace('href="' + CANONICAL + '"', 'href="https://example.org/glossary.html"'),
    lambda x: x.replace("</head>", '<link rel="canonical" href="' + CANONICAL + '"></head>'),
    lambda x: x.replace("<dt>AI campus</dt>", "<dt>AI campus</dt><dt>AI campus</dt>"),
])
def test_invalid_or_partial_source_never_produces_partial_markup(damage):
    with pytest.raises(ValueError):
        enhance_glossary_schema(damage(exported()))


def test_refuse_other_existing_term_graph_and_conflicting_script_id():
    source = exported()
    other = '<script type="application/ld+json">' + json.dumps(
        {"@graph": [{"@type": ["CreativeWork", "https://schema.org/DefinedTermSet"]}]}) + "</script>"
    with pytest.raises(ValueError, match="Another DefinedTermSet"):
        enhance_glossary_schema(source.replace("</head>", other + "</head>"))
    with pytest.raises(ValueError, match="already in use"):
        enhance_glossary_schema(source.replace("</head>", f'<meta id="{SCRIPT_ID}"></head>'))
    with pytest.raises(ValueError):
        enhance_glossary_schema(source.replace(json.dumps(BASE_GRAPH), "{bad json"))


def test_json_content_is_escaped_as_data_not_markup():
    source = exported()
    first_definition = html.escape(source_terms()[0][1])
    source = source.replace(first_definition, "&lt;/script&gt; &amp; example", 1)
    result = enhance_glossary_schema(source)
    graph, recovered = _extract(result)
    assert recovered == source
    assert graph["hasDefinedTerm"][0]["description"] == "</script> & example"
    assert r"\u003c/script\u003e \u0026 example" in result


def test_stale_or_duplicate_owned_graph_fails_closed():
    result = enhance_glossary_schema(exported())
    damaged = result.replace('"name":"Accelerator"', '"name":"Incorrect"', 1)
    with pytest.raises(ValueError, match="stale or duplicated"):
        enhance_glossary_schema(damaged)
    with pytest.raises(ValueError):
        enhance_glossary_schema(result.replace("</head>", OPEN + "{}" + "</script></head>"))


def test_unenhanced_input_rejected():
    with pytest.raises(ValueError):
        enhance_glossary_schema(fixture())
