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
ASSETS = (
    f'<link rel="stylesheet" href="/static/css/odc-glossary.css?v={VERSION}">',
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

def enhance_glossary(page: str) -> str:
    """Transform a validated, current static glossary once. Preserve original terms and definitions."""
    if MARKER in page:
        if all(asset in page for asset in ASSETS):
            return page
        raise ValueError("Partial glossary enhancement detected")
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
        '<dl class="ai-gloss odc-glossary-grid">' + ''.join(cards) + '</dl></div>'
    )
    result = page[:match.start()] + feature + page[match.end():]
    return result.replace("</head>", "\n" + "\n".join(ASSETS) + "\n</head>", 1)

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
