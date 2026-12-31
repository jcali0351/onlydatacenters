"""GLOSSARY-001: enable an illustrated glossary without touching the shared shell.

Pass the current exported glossary HTML through enhance_glossary().
The transform is lossless outside the glossary block/head assets; fails closed
if the expected source terms are absent. No CMS credentials, API calls or deploy.
CLI: python -B -m intelligence.conduit.glossary_page current.html new.html
"""
from __future__ import annotations

import argparse
import html
import re
from pathlib import Path

VERSION = "g001"
TOPICS = {
    "Infrastructure": ("AI campus", "Campus", "Colocation", "Data hall",
                       "Edge data center", "Hyperscaler", "Rack", "Server"),
    "Power & resilience": ("Backup generator", "Gigawatt (GW)", "Interconnection queue",
                           "IT load", "Megawatt (MW)", "Megawatt-hour (MWh)",
                           "Power purchase agreement (PPA)", "Redundancy", "Substation",
                           "Tier (Uptime)", "UPS"),
    "Cooling & water": ("Cold plate", "Cooling tower", "Dry cooler",
                        "Immersion cooling", "Liquid cooling", "PUE", "WUE"),
    "Chips & compute": ("Accelerator", "Bandwidth (memory)", "Compute", "CPU", "FLOP",
                        "FLOP/s", "GPU", "H100-equivalent (H100e)", "HBM", "Latency",
                        "Precision", "TPU"),
    "AI & models": ("Fine-tuning", "Frontier model", "Inference",
                    "Large language model (LLM)", "Neural network", "Parameters",
                    "Reasoning model", "Token", "Training", "Training run"),
}
TOPIC_BY_TERM = {term: topic for topic, terms in TOPICS.items() for term in terms}
TOPIC_ID = {topic: str(i + 1) for i, topic in enumerate(TOPICS)}
_OLD_CSS = f'<link rel="stylesheet" href="/static/css/odc-glossary.css?v={VERSION}">'
ASSETS = (
    f'<link rel="stylesheet" href="/static/css/odc-glossary.css?v={VERSION}-learn1">',
    *(f'<script defer src="/static/js/odc-glossary-art-{part}.js?v={VERSION}"></script>'
      for part in "abc"),
    f'<script defer src="/static/js/odc-glossary.js?v={VERSION}"></script>',
)
PAIR = re.compile(r'(<dt\b[^>]*>)(.*?)</dt>\s*(<dd\b[^>]*>)(.*?)</dd>', re.S | re.I)
BLOCK = re.compile(r'(<p class="dc-kicker">[^<]*</p>\s*<h1\b[^>]*>Glossary</h1>\s*'
                   r'<p class="dc-lead">.*?</p>)\s*'
                   r'(<p class="ai-gloss-nav">.*?</p>)\s*'
                   r'<dl class="ai-gloss">(.*?)</dl>', re.S | re.I)
MARKER = '<div class="odc-glossary" data-glossary-version="g001">'
_GRID = '<dl class="ai-gloss odc-glossary-grid">'
_LEARN_ID = re.compile(r"""\bid\s*=\s*["']odc-glossary-learning(?:-title)?["']""", re.I)

# Keep the guides outside the definition list so they remain available during filtering.
GUIDES = (
    ("/inside.html", "Infrastructure", "Inside a data center",
     "Explore server racks, data halls and the systems that keep them operating."),
    ("/learn-power.html", "Power & resilience", "Power and the grid",
     "Understand capacity, PUE and how data centers obtain their electricity."),
    ("/learn-cooling.html", "Cooling & water", "Cooling and water",
     "Follow the heat from the servers through air and liquid cooling systems."),
    ("/learn-chips.html", "Chips & compute", "AI chips, explained",
     "Explore GPUs, TPUs, memory bandwidth and number precision."),
    ("/learn-training.html", "AI & models", "How AI is trained",
     "See how neural networks learn and why model training requires large computing systems."),
)
LEARNING = (
    '<section class="odc-glossary-learning" id="odc-glossary-learning" aria-labelledby="odc-glossary-learning-title">'
    '<div class="odc-glossary-learning-heading"><span aria-hidden="true">FIELD GUIDE / 05</span>'
    '<h2 id="odc-glossary-learning-title">Put the glossary into context</h2>'
    '<p>Continue with five practical guides to the infrastructure and technology behind these terms.</p></div>'
    '<ul class="odc-glossary-learning-grid">'
    + "".join(
        f'<li><a href="{url}"><span class="odc-glossary-learning-topic">{html.escape(topic)}</span>'
        f'<span class="odc-glossary-learning-name">{html.escape(title)}</span>'
        f'<span class="odc-glossary-learning-description">{html.escape(detail)}</span>'
        '<span class="odc-glossary-learning-arrow" aria-hidden="true">→</span></a></li>'
        for url, topic, title, detail in GUIDES
    ) + '</ul></section>'
)

def _label(raw: str) -> str:
    return html.unescape(re.sub(r'<[^>]*>', '', raw)).strip()

def _controls(count: int) -> str:
    filters = ['<button type="button" class="odc-glossary-filter" data-topic="all" '
               'aria-pressed="true">All terms <span>' + str(count) + '</span></button>']
    for topic, terms in TOPICS.items():
        filters.append('<button type="button" class="odc-glossary-filter" data-topic="' +
                       TOPIC_ID[topic] + '" aria-pressed="false">' + html.escape(topic) +
                       ' <span>' + str(len(terms)) + '</span></button>')
    return (
        '<div class="odc-glossary-controls" hidden>'
        '<div class="odc-glossary-search"><label for="odc-glossary-query">Find a term</label>'
        '<div class="odc-glossary-searchbox"><input id="odc-glossary-query" type="search" '
        'placeholder="Search words or definitions…" autocomplete="off">'
        '<button id="odc-glossary-clear" type="button">Clear</button></div></div>'
        '<button class="odc-glossary-motion" type="button" id="odc-glossary-motion" '
        'aria-pressed="false">Pause diagrams</button>'
        '<div class="odc-glossary-filters" role="group" aria-label="Filter by topic">'
        + ''.join(filters) +
        '</div><p id="odc-glossary-status" role="status" aria-live="polite">'
        f'{count} terms</p></div>'
    )

def _with_learning(page: str) -> str:
    """Upgrade a previously enhanced glossary, preserving the grid and source metadata."""
    if any(page.count(item) != 1 for item in (MARKER, _GRID, "</head>", *ASSETS[1:])):
        raise ValueError("Partial or duplicated glossary enhancement")
    if page.count(_OLD_CSS) + page.count(ASSETS[0]) != 1:
        raise ValueError("Unexpected glossary stylesheet")
    start = page.index(_GRID)
    end = page.index("</dl>", start) + len("</dl>")
    grid = page[start:end]
    for name in ("odc-glossary-card", "odc-glossary-definition"):
        if grid.count(f'class="{name}"') != len(TOPIC_BY_TERM):
            raise ValueError(f"Unexpected {name} count")
    ids = _LEARN_ID.findall(page)
    if page.startswith(LEARNING + "</div>", end):
        if len(ids) != 2 or page.count(LEARNING) != 1:
            raise ValueError("Duplicated glossary guides")
    elif page.startswith("</div>", end) and not ids:
        page = page[:end] + LEARNING + page[end:]
    else:
        raise ValueError("Unexpected content after glossary definitions")
    return page.replace(_OLD_CSS, ASSETS[0], 1)


def enhance_glossary(page: str) -> str:
    """Transform a validated, current static glossary once. Preserve original terms and definitions."""
    if MARKER in page:
        return _with_learning(page)
    matches = list(BLOCK.finditer(page))
    if len(matches) != 1 or page.count("</head>") != 1:
        raise ValueError("Expected exactly one glossary block and document head")
    match = matches[0]
    intro, alphabet, original = match.groups()
    pairs = list(PAIR.finditer(original))
    if PAIR.sub("", original).strip():
        raise ValueError("Unrecognized markup between term pairs")
    terms = [_label(pair[2]) for pair in pairs]
    if len(terms) != len(set(terms)) or set(terms) != set(TOPIC_BY_TERM):
        raise ValueError(f"Expected exact 48 source terms, got {len(terms)}")
    cards = []
    for index, pair in enumerate(pairs, 1):
        dt, raw_term, dd, definition = pair.groups()
        term = _label(raw_term)
        topic = TOPIC_BY_TERM[term]
        cards.append(
            f'<div class="odc-glossary-card" data-term="{html.escape(term, quote=True)}" '
            f'data-topic="{TOPIC_ID[topic]}">'
            f'{dt}{raw_term}</dt>{dd}'
            '<div class="odc-glossary-meta"><span>' + html.escape(topic) + '</span>'
            f'<span aria-hidden="true">{index:02d} / {len(terms):02d}</span></div>'
            '<figure class="odc-glossary-figure" aria-hidden="true"></figure>'
            '<p class="odc-glossary-definition">' + definition + '</p></dd></div>'
        )
    feature = (
        MARKER + '<div class="odc-glossary-hero"><div class="odc-glossary-hero-copy">'
        + intro + '</div><div class="odc-glossary-scope">'
        '<span>ODC MATRIX / FIELD GUIDE</span>'
        f'<strong>{len(terms):02d}</strong><span>ILLUSTRATED CONCEPTS</span>'
        '<p>Power · facilities · thermal systems · silicon · AI</p></div></div>'
        + _controls(len(terms)) + '<div class="odc-glossary-index">'
        '<span>ALPHABETICAL INDEX</span>' + alphabet + '</div>'
        '<p class="odc-glossary-empty" hidden>No matching terms. Try a different search or topic.</p>'
        + _GRID + ''.join(cards) + '</dl></div>'
    )
    result = page[:match.start()] + feature + page[match.end():]
    result = result.replace("</head>", "\n" + "\n".join(ASSETS) + "\n</head>", 1)
    return _with_learning(result)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    if args.source.resolve() == args.target.resolve():
        parser.error("write to a different file; preserve the original")
    amended = enhance_glossary(args.source.read_bytes().decode("utf-8"))
    args.target.write_bytes(amended.encode("utf-8"))

if __name__ == "__main__":
    main()
