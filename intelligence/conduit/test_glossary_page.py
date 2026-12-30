"""GLOSSARY-001 source contracts and SVG assets; no network required."""
import html
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
import pytest
from .glossary_page import enhance_glossary, TOPIC_BY_TERM, ASSETS, PAIR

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
    assert "odc-glossary-card" not in static_page(page, "index.html")
