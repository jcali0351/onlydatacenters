"""Directory-only HTML postprocessor. Pass verified public inputs, never a full export."""
from datetime import date
from hashlib import sha256
from html import escape
import json
import re
from xml.etree import ElementTree

ORIGIN = "https://odcmatrix.com"
LIMIT = 100
HOST = b'<div class="dc-dir"></div></div>'
FOLLOW = b'<section class="dc-page-guide" aria-label="What is in the directory">'
STYLE = "/static/css/odc-directory-firstpage.css"
ADAPTER = "/static/js/odc-directory-firstpage.js"
PAGE = "b1cbd3bf2f69d65a573e20a934bfe876fb2fc7488af060cc22575821e4d3fdeb"
# This rehearsal pins the exact catalog and the deployed canonical path list.
# Revalidate order, totals, dates and links on any future catalog update.
PINS = (
    "ab37f8b149a31b54525660c7d0bbaec0ce941e0f049987fed6101d7aba202dd3",
    "32cee848526f6502d8131618ee548547f23e7f252bff25b32b7d033290d3548c",
    "b6413f3ee3bc731f01562bcee52580d2550a4d6b6bb79e99ed39c49ce578e6cf",
    "1acc2b62e30f768c137d2ded43c6d351d90021b2de05aa7fc79b69377c762ddc",
)
ORDER = "4c13991ad89c64c822bc84934d910582accfed1613615e75a4145961ef85ea07"


def digest(data):
    return sha256(data).hexdigest()


def first_page(points, pages, summary, sites):
    if tuple(map(digest, (points, pages, summary, sites))) != PINS:
        raise ValueError("Review the catalog and route set before regenerating")
    data, lookup, info = map(json.loads, (points, pages, summary))
    rows = [dict(zip(data["cols"], row, strict=True)) for row in data["rows"]]
    if len(rows) != info["total"] or len({r["id"] for r in rows}) != len(rows):
        raise ValueError("Inconsistent catalog size or identity")
    # cms/dc.js dir(), size descending. Keep the original position for a tie.
    rows.sort(key=lambda r: (r["power_mw"] or 0) * 10_000_000 + (r["area_m2"] or 0),
              reverse=True)
    group = rows[:LIMIT]
    if digest("\n".join(r["id"] for r in group).encode()) != ORDER:
        raise ValueError("Default directory order changed")
    urls = [e.findtext("{*}loc") for e in ElementTree.fromstring(sites)]
    day = date.fromisoformat(info["updated"])
    items = []
    seen = set()
    for row in group:
        key = row["id"]
        href = lookup["site"][key]
        if (not re.fullmatch(r"data-center-[a-z0-9-]+\.html", href)
                or urls.count(ORIGIN + "/" + href) != 1 or href in seen):
            raise ValueError("Missing, ambiguous or unlisted record")
        seen.add(href)
        place = ", ".join(dict.fromkeys(x for x in (
            row["town"], info["country_names"][row["cc"]]) if x))
        company = row["operator"] or "Company not listed"
        items.append(
            f'<li data-record="{escape(key)}"><a href="{href}">{escape(row["name"])}</a>'
            f'<span>{escape(company)} · {escape(place)}</span>'
            f'<span>{escape(row["status"])}</span></li>'
        )
    return (
        '<section class="df-first" aria-labelledby="df-title">'
        f'<h2 id="df-title">First {len(group)} of {info["total"]:,} sites</h2>'
        f'<p>Directory catalog · <time datetime="{day.isoformat()}">{day:%B %d, %Y}</time></p>'
        '<p>This list shows the default size order without filters. Open a site for its record. '
        'Search, sorting and more results require JavaScript.</p>'
        '<ol>' + "".join(items) + '</ol></section>'
    ).encode()


def insertions(catalog, css, script):
    if not css or not script:
        raise ValueError("Both scoped assets are required")
    assets = (f'<link rel="stylesheet" href="{STYLE}?v={digest(css)[:10]}">'
              f'<script defer src="{ADAPTER}?v={digest(script)[:10]}"></script>').encode()
    return ((b"</head>", assets + b"</head>"),
            (HOST + FOLLOW, HOST + first_page(*catalog) + FOLLOW))


def render(original, catalog, css, script):
    if digest(original) != PAGE:
        raise ValueError("Directory shell changed")
    for old, new in insertions(catalog, css, script):
        if original.count(old) != 1:
            raise ValueError("Unexpected Directory structure")
        original = original.replace(old, new, 1)
    return original


def restore(preview, catalog, css, script):
    for old, new in reversed(insertions(catalog, css, script)):
        if preview.count(new) != 1:
            raise ValueError("Preview changed")
        preview = preview.replace(new, old, 1)
    if digest(preview) != PAGE:
        raise ValueError("Refuse to replace changes outside this preview")
    return preview
