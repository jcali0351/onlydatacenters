"""SEO-001: truthful JSON-LD for the existing illustrated glossary.

Operate on the fully enhanced HTML (after enhance_glossary). This module only
inserts its own script in the head; it never rewrites existing markup/JSON-LD.
Every term comes from the visible definition list; only genuine unique target
IDs on individual dt elements become term URLs. Invalid/incomplete input is
rejected before the CLI writes anything.

Sources: https://schema.org/DefinedTermSet and https://schema.org/DefinedTerm.
Google structured data guidance:
https://developers.google.com/search/docs/appearance/structured-data/sd-policies
This vocabulary describes the page; it promises no search feature or ranking.
"""
from __future__ import annotations

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re

from .glossary_page import TOPIC_BY_TERM

CANONICAL = "https://odcmatrix.com/glossary.html"
SCRIPT_ID = "odc-glossary-defined-terms"
OPEN = '<script id="' + SCRIPT_ID + '" type="application/ld+json">'
TAG = re.compile(r"<(?P<tag>[a-z0-9-]+)\b(?P<attrs>[^>]*)>", re.I)
HEAD_END = re.compile(r"</head\s*>", re.I)
DL = re.compile(r"<dl\b([^>]*)>(.*?)</dl\s*>", re.I | re.S)
PAIR = re.compile(r"(<dt\b[^>]*>)(.*?)</dt\s*>\s*(<dd\b[^>]*>)(.*?)</dd\s*>", re.I | re.S)
PARAGRAPH = re.compile(r"<p\b([^>]*)>(.*?)</p\s*>", re.I | re.S)
H1 = re.compile(r"<h1\b([^>]*)>(.*?)</h1\s*>", re.I | re.S)
SCRIPT = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.I | re.S)
INLINE_TAGS = {"a", "abbr", "b", "br", "code", "em", "i", "small", "span", "strong", "sub", "sup"}


class _Metadata(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = Counter()
        self.canonicals = []
        self.first_attrs = None
        self.first_tag = None

    def handle_starttag(self, tag, attrs):
        if len({key for key, _ in attrs}) != len(attrs):
            # Duplicate IDs or canonical attributes are ambiguous.
            if any(key in ("id", "href", "rel", "class") for key, _ in attrs):
                raise ValueError("Duplicate identifying HTML attribute")
        props = dict(attrs)
        if self.first_attrs is None:
            self.first_attrs = props
            self.first_tag = tag
        if props.get("id"):
            self.ids[props["id"]] += 1
        if tag == "link" and "canonical" in (props.get("rel") or "").lower().split():
            self.canonicals.append(props.get("href"))

    handle_startendtag = handle_starttag


def _attrs(opening):
    parser = _Metadata()
    parser.feed(opening)
    parser.close()
    if parser.first_attrs is None:
        raise ValueError("Could not read HTML attributes")
    return parser.first_attrs


def _class_match(tag, attrs, name):
    return name in (_attrs("<" + tag + attrs + ">").get("class") or "").split()


def _is_hidden(attrs):
    return ("hidden" in attrs or (attrs.get("aria-hidden") or "").lower() == "true"
            or "style" in attrs)  # fail closed instead of interpreting arbitrary CSS


class _VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.stack = []

    def handle_starttag(self, tag, attrs):
        if tag not in INLINE_TAGS or _is_hidden(dict(attrs)):
            raise ValueError("Unrecognized or hidden inline text")
        if tag == "br":
            self.parts.append(" ")
        else:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag not in INLINE_TAGS or not self.stack or self.stack.pop() != tag:
            raise ValueError("Invalid inline text markup")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag != "br":
            self.handle_endtag(tag)

    def handle_data(self, data):
        self.parts.append(data)


def _text(fragment):
    parser = _VisibleText()
    parser.feed(fragment)
    parser.close()
    if parser.stack:
        raise ValueError("Unclosed inline text markup")
    value = re.sub(r"\s+", " ", "".join(parser.parts)).strip()
    if not value:
        raise ValueError("Empty glossary text")
    return value


def _unique_named_paragraph(fragment, class_name):
    matching = [(attrs, body) for attrs, body in PARAGRAPH.findall(fragment)
                if _class_match("p", attrs, class_name)]
    if len(matching) != 1:
        raise ValueError("Expected exactly one " + class_name)
    attrs, text = matching[0]
    if _is_hidden(_attrs("<p" + attrs + ">")):
        raise ValueError("Glossary text is hidden")
    return _text(text)


def defined_term_set(page):
    """Return the exact glossary's Schema.org object, or raise before writing."""
    metadata = _Metadata()
    metadata.feed(page)
    metadata.close()
    if metadata.canonicals != [CANONICAL]:
        raise ValueError("Expected exactly one real ODC glossary canonical")
    headings = H1.findall(page)
    if len(headings) != 1 or _is_hidden(_attrs("<h1" + headings[0][0] + ">")):
        raise ValueError("Expected one visible glossary heading")
    heading = _text(headings[0][1])
    if heading != "Glossary":
        raise ValueError("Unexpected glossary heading")
    intro = _unique_named_paragraph(page, "dc-lead")
    lists = [(attrs, body) for attrs, body in DL.findall(page)
             if _class_match("dl", attrs, "ai-gloss") and
             _class_match("dl", attrs, "odc-glossary-grid")]
    if len(lists) != 1:
        raise ValueError("Expected exactly one enhanced glossary grid")
    attrs, body = lists[0]
    if _is_hidden(_attrs("<dl" + attrs + ">")):
        raise ValueError("Glossary grid is hidden")
    entries = []
    names = set()
    for dt_tag, raw_term, dd_tag, definition in PAIR.findall(body):
        dt_attrs, dd_attrs = _attrs(dt_tag), _attrs(dd_tag)
        if _is_hidden(dt_attrs) or _is_hidden(dd_attrs):
            raise ValueError("Glossary entry is hidden")
        name = _text(raw_term)
        if name not in TOPIC_BY_TERM or name in names:
            raise ValueError("Unexpected or duplicate term")
        names.add(name)
        text = _unique_named_paragraph(definition, "odc-glossary-definition")
        term = {"@type": "DefinedTerm", "name": name, "description": text}
        anchor = dt_attrs.get("id")
        if anchor:
            if metadata.ids[anchor] != 1 or not re.fullmatch(r"[A-Za-z][A-Za-z0-9_.:-]*", anchor):
                raise ValueError("Ambiguous or unsafe term anchor")
            term["url"] = CANONICAL + "#" + anchor
        entries.append(term)
    if names != set(TOPIC_BY_TERM) or len(entries) != 48:
        raise ValueError("Expected all 48 existing visible glossary terms")
    if (len(re.findall(r"<dt\b", body, re.I)) != 48 or
            len(re.findall(r"<dd\b", body, re.I)) != 48 or
            sum(_class_match("p", p_attrs, "odc-glossary-definition")
                for p_attrs, _ in PARAGRAPH.findall(body)) != 48):
        raise ValueError("Unexpected duplicate or incomplete glossary markup")
    return {"@context": "https://schema.org", "@type": "DefinedTermSet",
            "name": heading, "description": intro, "url": CANONICAL,
            "hasDefinedTerm": entries}


def _contains_term_set(value):
    if isinstance(value, dict):
        kind = value.get("@type")
        if isinstance(kind, str):
            kind = [kind]
        if isinstance(kind, list) and any(isinstance(x, str) and
                x.rsplit("/", 1)[-1].rsplit(":", 1)[-1] == "DefinedTermSet" for x in kind):
            return True
        return any(_contains_term_set(child) for child in value.values())
    if isinstance(value, list):
        return any(_contains_term_set(child) for child in value)
    return False


def enhance_glossary_schema(page):
    """Losslessly insert the metadata; idempotent, no output on invalid input."""
    graph = defined_term_set(page)
    head_end = list(HEAD_END.finditer(page))
    if len(head_end) != 1:
        raise ValueError("Expected one document head")
    current = []
    for match in SCRIPT.finditer(page):
        attrs, raw = match.groups()
        info = _attrs("<script" + attrs + ">")
        if (info.get("type") or "").lower() != "application/ld+json":
            continue
        decoded = json.loads(raw)
        if info.get("id") == SCRIPT_ID:
            current.append((match, decoded))
        elif _contains_term_set(decoded):
            raise ValueError("Another DefinedTermSet already exists; preserve it")
    if current:
        if len(current) == 1 and current[0][1] == graph:
            return page
        raise ValueError("Existing SEO-001 script is stale or duplicated; preserve page and review")
    metadata = _Metadata()
    metadata.feed(page)
    metadata.close()
    if metadata.ids[SCRIPT_ID]:
        raise ValueError("Structured data script ID already in use")
    # Escape HTML-significant characters inside JSON, including closing script.
    payload = (json.dumps(graph, ensure_ascii=True, separators=(",", ":"))
               .replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026"))
    insertion = "\n" + OPEN + payload + "</script>\n"
    index = head_end[0].start()
    return page[:index] + insertion + page[index:]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    if args.source.resolve() == args.target.resolve():
        parser.error("write to a different file; preserve source")
    # Complete all validation before the target is touched.
    updated = enhance_glossary_schema(args.source.read_bytes().decode("utf-8"))
    args.target.write_bytes(updated.encode("utf-8"))


if __name__ == "__main__":
    main()
