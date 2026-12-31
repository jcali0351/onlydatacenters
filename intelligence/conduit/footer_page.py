"""Premium site footer, with surgical preservation of existing link-bearing content.

Only recognizable site-wide footers are affected. Article/source footers and studio
control bars are untouched. Enhancing an already enhanced page is a no-op.
"""
import re
import sys
from html import unescape
from urllib.parse import urlsplit

CSS = '<link rel="stylesheet" href="/static/css/odc-footer.css?v=1">'
FOOTER = re.compile(r'<footer\b(?P<attrs>[^>]*)>(?P<body>.*?)</footer\s*>', re.I | re.S)
A = re.compile(r'<a\b[^>]*\bhref\s*=\s*(?P<q>["\'])(?P<href>.*?)\1[^>]*>.*?</a\s*>', re.I | re.S)
BRAND = re.compile(r'<div\s+class=["\']tc-col["\']>\s*<strong\b[^>]*\bbottom-name\b.*?</strong>.*?</div\s*>', re.I | re.S)
CREDIT = re.compile(r'<p\b[^>]*\bmade\b[^>]*>.*?</p\s*>', re.I | re.S)
LOGO = '<img src="/brand/logo.svg?v=cc1906a255" alt="ODC Matrix" width="1224" height="189" loading="lazy" decoding="async">'
DIAGRAM = """<svg class="odc-f-circuit" viewBox="0 0 300 116" fill="none" aria-hidden="true" focusable="false">
<g class="odc-f-wires" stroke="currentColor" stroke-width="1">
<path d="M0 18h60l26 26h65l24-24h125M0 58h40l21 21h91l25-21h123M0 98h68l19-19m66-35v58h147"/>
<path d="M95 18h47M207 37h93M207 82h93M31 40h26M16 79h21" opacity=".55"/>
<rect x="126" y="39" width="48" height="45" rx="6"/><rect x="133" y="46" width="34" height="31" rx="4"/>
<path d="M143 54h14v15h-14zM150 42V32m-10 10V31m20 11V31M150 83v10m-10-10v12m20-12v12"/>
<circle cx="60" cy="18" r="3"/><circle cx="86" cy="79" r="3"/><circle cx="175" cy="20" r="3"/><circle cx="207" cy="58" r="3"/>
</g><path class="odc-f-signal" d="M0 58h40l21 21h91l25-21h123" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="16 280"/>
<path class="odc-f-signal odc-f-signal-alt" d="M0 18h60l26 26h65l24-24h125" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="9 300"/></svg>"""

def _path(href):
    u = urlsplit(unescape(href))
    if u.netloc and u.netloc.lower() != "odcmatrix.com":
        return ""
    return u.path.rstrip("/").rsplit("/", 1)[-1].lower()

def _action(body, name, label):
    """Move the existing complete anchor, retaining destination/attributes."""
    for anchor in A.finditer(body):
        if _path(anchor["href"]) != name:
            continue
        start, end = anchor.span()
        left = re.search(r'<li\b[^>]*>\s*$', body[:start], re.I)
        right = re.match(r'\s*</li\s*>', body[end:], re.I)
        if left and right:
            start, end = left.start(), end + right.end()
        return body[:start] + body[end:], anchor[0]
    return body, f'<a href="/{name}">{label}</a>'

def _attrs(attrs):
    current = re.search(r'\bclass\s*=\s*(["\'])(.*?)\1', attrs, re.I | re.S)
    if current:
        at = current.end(2)
        return attrs[:at] + " odc-premium-footer" + attrs[at:]
    return attrs + ' class="odc-premium-footer"'

def _is_site_footer(match, unique):
    attrs, body = match["attrs"], match["body"]
    if re.search(r'\b(?:tc-footer|sm-footer)\b', attrs):
        return True
    # Known simple native engine/atlas attribution footer, not tool controls.
    return (unique and "Tenshi Systems" in body and
            not re.search(r'<(?:button|form|input|select)\b', body, re.I) and
            any(_path(a["href"]) in {"index.html", "tools.html", "hardware", "vendors"}
                for a in A.finditer(body)))

def enhance(markup):
    """Return complete HTML with only site footer + one scoped style link changed."""
    if 'odc-premium-footer' in markup or '</head>' not in markup:
        return markup
    matches = list(FOOTER.finditer(markup))
    candidates = [m for m in matches if _is_site_footer(m, len(matches) == 1)]
    if len(candidates) != 1:
        return markup
    m = candidates[0]
    body = m["body"]
    if __package__ and 'class="tc-h"' in body:
        from .hub_navigation import footer_links
        body = footer_links(body)
    body, sitemap = _action(body, "sitemap.html", "Site map")
    body, contact = _action(body, "contact.html", "Contact us")
    brand_match = BRAND.search(body)
    if brand_match:
        brand = brand_match[0]
        body = body[:brand_match.start()] + body[brand_match.end():]
    else:
        brand = f'<div class="odc-f-native-brand"><a href="/">{LOGO}</a></div>'
    credits_match = CREDIT.search(body)
    credits = ""
    if credits_match:
        credits = credits_match[0]
        body = body[:credits_match.start()] + body[credits_match.end():]
    site = "tc-footer" in m["attrs"]
    content = (f'<nav aria-label="Footer navigation" class="odc-f-directory">{body}</nav>' if site
               else f'<div class="odc-f-native-links">{body}</div>')
    back = ('<a class="odc-f-back" href="#top" aria-label="Back to top">Back to top <span aria-hidden="true">↑</span></a>'
            if 'id="odc-busbar"' in markup else '')
    changed = (
        f'<footer{_attrs(m["attrs"])}><div class="odc-f-shell">'
        f'<div class="odc-f-top"><div class="odc-f-lockup">{brand}</div>'
        f'<div class="odc-f-art">{DIAGRAM}</div>'
        f'<nav class="odc-f-actions" aria-label="Site essentials">{sitemap}{contact}</nav></div>'
        f'{content}<div class="odc-f-base">{credits}{back}</div></div></footer>'
    )
    page = markup[:m.start()] + changed + markup[m.end():]
    return page.replace("</head>", CSS + "</head>", 1) if CSS not in page else page

if __name__ == "__main__":
    # Explicit input only; never rewrites/removes any file.
    sys.stdout.buffer.write(enhance(sys.stdin.buffer.read().decode("utf8")).encode("utf8"))

