"""Enhance only the homepage after its CMS actions and navigation are present."""
from hashlib import sha256
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
TITLE = '<h1 data-edit="heading">ODC Matrix</h1>'
PLAYER = r'<script defer src="/static/js/odc-tour-player\.js\?v=[\w.-]+"></script>'


def chapters(page, art, logo):
    players = re.findall(PLAYER, page)
    if (len(players) != 1 or page.count(TITLE) != 1 or
            page.count('class="mx-film"') != 1 or page.count('class="mx-track"') != 1 or
            page.count('data-note="') < 3 or 'data-hall-copy' in page or
            not re.fullmatch(r'brand/logo\.svg\?v=[a-f0-9]+', logo)):
        raise ValueError("Review the changed Home tour before integrating its chapters")
    block = (HERE / "hero_chapters.html").read_text("utf-8").strip()
    if block.count('@@WORDMARK@@') != 1:
        raise ValueError("Missing Home wordmark")
    urls = {}
    for ext in ("js", "css"):
        name = "brand/hero-chapters." + ext
        data = (HERE / ("hero_chapters." + ext)).read_bytes()
        if name in art and art[name] != data:
            raise ValueError("Home asset conflict " + name)
        art[name] = data
        urls[ext] = "/" + name + "?v=" + sha256(data).hexdigest()[:10]
    tags = (f'<link rel="stylesheet" href="{urls["css"]}">'
            f'<script defer src="{urls["js"]}"></script>')
    return page.replace(TITLE, block.replace('@@WORDMARK@@', logo), 1).replace(players[0], tags, 1)
