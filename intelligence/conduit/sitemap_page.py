"""Render the public, searchable visual index; no API or account required."""
from html import escape
from pathlib import Path
import json
import re
import sys
from . import ORIGIN, CARD, CHANNELS, bar, head

PAGE = "sitemap.html"
PATH = "/" + PAGE
MAPS = (
    ("pages", "Pages & guides", "/sitemap-pages.xml", "General pages, guides and core tools"),
    ("intelligence", "Intelligence & tools", "/sitemap-intelligence.xml", "Research engines and interactive workbenches"),
    ("companies", "Companies", "/sitemap-companies.xml", "Operators and company profiles"),
    ("places", "Places", "/sitemap-places.xml", "Countries, states and counties"),
    ("sites", "Facilities", "/sitemap-sites.xml", "Individual data center records"),
)
TITLE = "Interactive site map | ODC Matrix"
DESCRIPTION = "Explore the ODC Matrix website: browse its tools, maps, guides, companies, places and data center records through a searchable visual index."

def footer_link(markup):
    """Insert one ordinary anchor into a genuine existing site footer."""
    match = re.search(r'<footer\b[^>]*\btc-footer\b[^>]*>.*?</footer>', markup, re.S | re.I)
    if match:
        if re.search(r'<a\b[^>]*href=["\'](?:/|https://odcmatrix\.com/)sitemap\.html["\']', match[0], re.I):
            return markup
        replacement, n = re.subn(r'(<li>\s*<a\b[^>]*href=["\']/?terms\.html["\'][^>]*>.*?</a>\s*</li>)',
                               r'\1<li><a href="/sitemap.html">Site map</a></li>', match[0], count=1, flags=re.I | re.S)
        if n:
            return markup[:match.start()] + replacement + markup[match.end():]
        return markup[:match.end()-9] + '<p><a href="/sitemap.html">Site map</a></p>' + markup[match.end()-9:]
    # A non-channel footer on a generated tool or studio page.
    if len(re.findall(r'<footer\b', markup, re.I)) == 1:
        footer = re.search(r'<footer\b[^>]*>.*?</footer>', markup, re.I | re.S)
        if not footer or re.search(r'<a\b[^>]*href=["\'](?:/|https://odcmatrix\.com/)sitemap\.html["\']', footer[0], re.I):
            return markup
        # Rack Studio mounts Ask Dot in its last footer div. Keep that node last.
        if '<footer class="rs-bottom">' in footer[0]:
            target = '<a href="/studio/circuit.html">'
            if target not in footer[0]:
                raise ValueError("Missing Rack Studio footer destination")
            revised = footer[0].replace(target, '<a href="/sitemap.html">Site map</a>' + target, 1)
            return markup[:footer.start()] + revised + markup[footer.end():]
        return re.sub(r'</footer>', '<a href="/sitemap.html">Site map</a></footer>', markup, count=1, flags=re.I)
    return markup

RESOURCE_PATHS = (
    "/studio/architecture.html",
    "/students.html",
    "/grants.html",
    "/grant-writing-library.html",
    "/legal/library.html",
    "/quantum.html",
)

CHIP_PROFILE_PATHS = tuple(
    f"/chip-manufacturer-{slug}.html" for slug in (
        "alibaba", "amd", "aws", "biren", "cambricon",
        "google", "groq", "huawei", "hygon", "iluvatar-corex",
        "intel", "kunlunxin", "meta", "metax", "microsoft",
        "moore-threads", "nudt", "nvidia", "openai", "pezy",
        "sunway", "tesla",
    )
)


def add_to_xml(xml):
    """Append only missing canonical locations, preserving supplied dates and ordering."""
    if xml.count("</urlset>") != 1:
        raise ValueError("Expected one sitemap pages urlset")
    existing = {match.strip() for match in re.findall(r"<loc>([^<]+)</loc>", xml)}
    additions = "".join(
        f"<url><loc>{ORIGIN}{route}</loc></url>\n"
        for route in (PATH, *RESOURCE_PATHS, *CHIP_PROFILE_PATHS)
        if ORIGIN + route not in existing
    )
    return xml.replace("</urlset>", additions + "</urlset>", 1)

def core():
    sections = []
    for label, question, groups in CHANNELS:
        banks = []
        for group, links in groups:
            entries = "".join(f'<li><a href="{escape(d.path)}">{escape(d.name)}</a></li>' for d in links if d.path != PATH)
            banks.append(f'<div class="sm-core-bank"><h3>{escape(group)}</h3><ul>{entries}</ul></div>')
        sections.append(f'<details class="sm-core-card" open><summary><strong>{escape(label)}</strong><span>{escape(question)}</span></summary><div class="sm-core-banks">{"".join(banks)}</div></details>')
    extras = (("/", "Home"), ("/about.html", "About"), ("/companies.html", "Companies"), ("/careers.html", "Careers"),
              ("/contact.html", "Contact"), ("/privacy.html", "Privacy"), ("/terms.html", "Terms"))
    links = "".join(f'<li><a href="{path}">{label}</a></li>' for path, label in extras)
    sections.append(f'<details class="sm-core-card" open><summary><strong>Site information</strong><span>Company and visitor resources</span></summary><div class="sm-core-banks"><div class="sm-core-bank"><ul>{links}</ul></div></div></details>')
    return "".join(sections)

def render():
    nodes = "".join(f'<button class="sm-node" data-map="{key}" type="button" aria-pressed="false"><span class="sm-node-id">0{i}</span><strong>{escape(name)}</strong><span class="sm-node-description">{escape(note)}</span><b data-count="{key}">—</b><span class="sm-node-unit">indexed URLs</span></button>'
                    for i, (key, name, _, note) in enumerate(MAPS, 1))
    xml = "".join(f'<li><a href="{url}">{escape(name)} XML</a></li>' for _, name, url, _ in MAPS)
    structured = json.dumps({"@context": "https://schema.org", "@type": "CollectionPage",
                             "name": "Interactive site map", "url": ORIGIN + PATH, "description": DESCRIPTION,
                             "isPartOf": {"@type": "WebSite", "name": "ODC Matrix", "url": ORIGIN + "/"}}, ensure_ascii=False)
    values = dict(HEAD=head(PATH), BAR=bar(PATH), CANONICAL=ORIGIN + PATH, CARD=CARD,
                  TITLE=escape(TITLE), DESCRIPTION=escape(DESCRIPTION), STRUCTURED=structured,
                  NODES=nodes, CORE=core(), XML=xml)
    template = Path(__file__).with_suffix(".html").read_text(encoding="utf8")
    return re.sub(r"@@([A-Z]+)@@", lambda m: values[m[1]], template).encode("utf8")

if __name__ == "__main__":
    sys.stdout.buffer.write(render())
