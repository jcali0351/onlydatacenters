"""Adapt the offline mode selector to the website, without touching game pages."""
from pathlib import Path
import re
from string import Template

from . import footer_page


TEMPLATE = Path(__file__).with_suffix('.html')
ASSETS = """<link rel="stylesheet" href="/static/css/odc-studio-hub.css?v=1">
<script defer src="/static/js/odc-studio-hub.js?v=1"></script>"""


def enhance(page):
    if '<main id="main" class="studio-hub" data-studio>' in page:
        return page
    if (page.count('<link rel="canonical" href="https://odcmatrix.com/studio/">') != 1
            or page.count('id="odc-busbar"') != 1 or page.count('<main>') != 1):
        raise ValueError('Expected the website Studio launcher')
    head, body = page.split('<main>')
    head, count = re.subn(r'<link rel="stylesheet" href="studio\.css\?v=[0-9a-f]+">', ASSETS, head)
    nav, sep, rest = body.partition('</nav>')
    if count != 1 or not sep or '<nav aria-label="Choose your mode">' not in nav:
        raise ValueError('Studio stylesheet or mode navigation changed')

    # Reuse the offline cards, practice scenes and downloads. Render both extra
    # web destinations up front so the legacy navigation bridge stays idle.
    links = re.findall(r'<a href="([^"]+)">.*?</a>', nav, re.S)
    if sorted(links) != ['arcade.html', 'engineer.html', 'rampage.html']:
        raise ValueError('Review new or missing Studio destinations')
    cards = {m[1]: m[0] for m in re.finditer(r'<a href="(\w+)\.html">.*?</a>', nav, re.S)}
    study, sep, tail = rest.partition('</main>')
    practice, sep2, downloads = study.partition('</section>')
    if (not sep or not sep2 or not practice.strip().startswith('<section>')
            or not downloads.lstrip().startswith('<div class="study-links"')
            or tail.count('<footer>') != 1 or '<a href="credits.txt">' not in tail):
        raise ValueError('Review Studio practice, downloads or footer')
    practice = practice.strip().replace('<section>', '<section class="sh-practice">', 1)
    practice = practice.replace('<img ', '<img loading="lazy" ')
    main = Template(TEMPLATE.read_text(encoding='utf8')).substitute(
        **cards, practice=practice + '</section>', downloads=downloads.strip())
    tail = tail.replace('<footer>', '<footer class="sm-footer">', 1)
    return footer_page.enhance(head + main.rstrip() + tail)
