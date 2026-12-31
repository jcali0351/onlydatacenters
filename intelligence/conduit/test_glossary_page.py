"""GLOSSARY-001 source contracts and SVG assets; no network required."""
import html
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
import pytest
from .glossary_page import enhance_glossary, TOPIC_BY_TERM, ASSETS, PAIR
from .glossary_schema import enhance_glossary_schema

ROOT = Path(__file__).resolve().parents[2]

def source_terms():
    source = (ROOT / "tools/cms-ai.js").read_text(encoding="utf8")
    m = re.search(r"const G = (\[.*?\n  \]);", source, re.S)
    return json.loads(re.sub(r",(\s*])", r"\1", m[1]))

def fixture():
    terms = source_terms()
    seen = set(); pairs = []
    for term, definition in terms:
        first = term[0].upper() not in seen; seen.add(term[0].upper())
        attr = f' id="g-{term[0].upper()}"' if first else ""
        pairs.append(f"<dt{attr}>{html.escape(term)}</dt><dd>{html.escape(definition)}</dd>")
    links = "".join(f'<a href="#g-{char}">{char}</a>' for char in sorted(seen))
    return ('<!doctype html><html><head><meta name="viewport" content="width=device-width">'
            '<link rel="canonical" href="https://odcmatrix.com/glossary.html"></head>'
            '<body><header>Native nav</header><main><section><div class="wrap">'
            '<p class="dc-kicker">The AI hub / Reference</p><h1>Glossary</h1>'
            '<p class="dc-lead">The words you will meet on this site</p>'
            '<p class="ai-gloss-nav">' + links + '</p><dl class="ai-gloss">' +
            "".join(pairs) + '</dl><p><a href="ai-hub.html">AI hub</a></p>'
            '</div></section></main><footer>Native footer</footer></body></html>')

def test_transform_preserves_terms_attributes_definitions_and_shell():
    page = fixture(); amended = enhance_glossary(page)
    assert '<header>Native nav</header>' in amended and '<footer>Native footer</footer>' in amended
    assert 'href="https://odcmatrix.com/glossary.html"' in amended
    assert amended.count('class="odc-glossary-card"') == 48
    assert amended.count('class="odc-glossary-figure"') == 48
    for dt, raw, _, definition in PAIR.findall(page):
        assert dt + raw + "</dt>" in amended
        assert '<p class="odc-glossary-definition">' + definition + "</p>" in amended
    for asset in ASSETS: assert amended.count(asset) == 1
    assert amended == enhance_glossary(amended)
    assert set(TOPIC_BY_TERM) == {term for term, _ in source_terms()}

def test_fails_closed_on_unknown_or_missing_term():
    with pytest.raises(ValueError): enhance_glossary(fixture().replace('<dt id="g-A">Accelerator</dt>', '<dt id="g-A">Different</dt>'))
    with pytest.raises(ValueError): enhance_glossary("<html><head></head></html>")


def test_static_guides_follow_terms_without_changing_schema():
    page = enhance_glossary(fixture())
    section = re.search(r'</dl>(<section class="odc-glossary-learning".*?</section>)</div>', page, re.S)[1]
    assert re.findall(r'<a href="([^"]+)">', section) == [
        "/inside.html", "/learn-power.html", "/learn-cooling.html",
        "/learn-chips.html", "/learn-training.html",
    ]
    assert not re.search(r'<(?:script|style|iframe|img)\b|\bon\w+=|\bstyle=| hidden\b', section)
    assert section.count('<li>') == 5
    assert section.count('<h2 id="odc-glossary-learning-title">') == 1
    assert 'aria-labelledby="odc-glossary-learning-title"' in section
    ids = re.findall(r'\bid="([^"]+)"', page)
    assert len(ids) == len(set(ids))
    previous = page.replace(section, "").replace("odc-glossary.css?v=g001-learn1", "odc-glossary.css?v=g001")
    assert enhance_glossary(previous) == page
    with_graph = enhance_glossary_schema(page)
    assert enhance_glossary(enhance_glossary_schema(previous)) == with_graph
    assert enhance_glossary(with_graph) == with_graph
    assert len(re.findall(r'<dt id="g-[A-Z]">', page)) == 18


@pytest.mark.parametrize("old,new", [
    (ASSETS[0], ""),
    (ASSETS[1], ASSETS[1] * 2),
    ('class="odc-glossary-card"', 'class="other"'),
    ('</dl>', '</dl><section>Unexpected content</section>'),
    ('</main>', '<p id="odc-glossary-learning"></p></main>'),
    ('href="/learn-power.html"', 'href="/other.html"'),
])
def test_existing_guide_conflicts_are_rejected(old, new):
    page = enhance_glossary(fixture())
    assert old in page
    with pytest.raises(ValueError):
        enhance_glossary(page.replace(old, new, 1))

def artworks():
    files = [str(ROOT / f"static/js/odc-glossary-art-{i}.js") for i in "abc"]
    command = "global.window={};for(const file of process.argv.slice(1))require(file);process.stdout.write(JSON.stringify(window.ODCGlossaryArt))"
    return json.loads(subprocess.check_output(["node", "-e",command,*files],encoding="utf8"))

def test_all_artwork_distinct_parseable_and_animation_safe():
    arts = artworks()
    assert set(arts) == set(TOPIC_BY_TERM)
    assert len(set(arts.values())) == 48
    all_ids = set()
    for term, svg in arts.items():
        root = ET.fromstring(svg)
        assert root.tag.endswith("svg"), term
        assert root.attrib["viewBox"] == "0 0 300 180", term
        assert not re.search(r"<script\b|\bon[a-z]+\s*=|(?:href|src)\s*=\s*['\"]https?:", svg, re.I), term
        assert re.search(r"@keyframes|<animate", svg), term
        ids = {element.attrib["id"] for element in root.iter() if "id" in element.attrib}
        assert not all_ids.intersection(ids), term
        all_ids |= ids

def test_export_hook_only_affects_glossary_route():
    from cms.midnight.conduit_export import static_page
    page = fixture().replace("<header>Native nav</header>",
                             '<header class="top tc-header">Native nav</header>')
    enhanced = static_page(page, "glossary.html")
    assert enhanced.count('class="odc-glossary-card"') == 48
    assert "odc-busbar" in enhanced
    assert enhanced.count('id="odc-glossary-learning"') == 1
    # Exercise route isolation with the overview required by the homepage renderer.
    overview = (ROOT / "cms/midnight/overview.html").read_text(encoding="utf8")
    home = page.replace("https://odcmatrix.com/glossary.html", "https://odcmatrix.com/")
    output = static_page(home.replace("<main>", "<main>" + overview), "index.html")
    assert "odc-glossary-card" not in output
    assert "odc-glossary-learning" not in output
    assert '<dl class="ai-gloss">' in output
