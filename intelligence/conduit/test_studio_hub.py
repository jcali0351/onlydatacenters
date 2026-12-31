"""Offline checks for the web-only Studio selector and its export hook."""
from collections import Counter
from io import BytesIO
from pathlib import Path
import re
import runpy
from zipfile import ZipFile

import pytest

from . import bar, head, sitemap_page, studio_hub
from .footer_page import A, FOOTER

ROOT = Path(__file__).resolve().parents[2]
INDEX = 'studio/index.html'


@pytest.fixture(scope='module')
def studio_pages():
    # Supply just the outer CMS inputs in memory. The actual publisher reads
    # launcher.html, rewrites its offline links and appends the download strip.
    art = {name: b'' for name in ('brand/logo.svg', 'brand/logo-still.png', 'brand/mark.svg',
                                  'brand/grid.svg', 'brand/directory.svg', 'brand/build.svg', 'favicon.svg')}
    art['style.css'] = b'/* C3D-START *//* C3D-END */'
    with ZipFile(BytesIO(), 'w') as archive:
        for name in ('vendor/three.module.min.js', 'vendor/three-LICENSE.txt',
                     'engineer-portrait.css', 'fonts/inter.woff2'):
            archive.writestr(name, b'')
        archive.writestr('dc/ai.json', b'[]')
        runpy.run_path(str(ROOT / 'cms/midnight/studio.py'), init_globals={'z': archive, 'theme': art})
    return {k: v for k, v in art.items() if k.endswith('.html')}


@pytest.fixture(scope='module')
def launcher(studio_pages):
    page = studio_pages[INDEX].decode()
    page = re.sub(r'<header class="odc-mast">.*?</header>', '', page, count=1, flags=re.S)
    page = page.replace('https://odcmatrix.com/studio/index.html', 'https://odcmatrix.com/studio/')
    page = page.replace('</head>', head('/studio/') + '</head>', 1)
    return sitemap_page.footer_link(page.replace('<body>', '<body>' + bar('/studio/'), 1))


def hrefs(markup):
    return Counter(a['href'] for a in A.finditer(markup))


def test_export_only_enhances_selector(studio_pages, launcher):
    from cms.midnight import conduit_export

    art = studio_pages.copy()
    conduit_export.studio(art)
    page = art[INDEX].decode()
    assert page == studio_hub.enhance(launcher) == studio_hub.enhance(page)
    assert page.count('/static/js/odc-studio-hub.js?v=1') == 1
    assert page.count('/static/css/odc-studio-hub.css?v=1') == 1
    assert page.count('<script') == launcher.count('<script') + 1
    assert page.count('<h1>') == page.count('id="odc-busbar"') == 1
    assert 'href="studio.css?' not in page
    assert art['static/rack/rack.png'] == (ROOT / 'static/rack/rack.png').read_bytes()
    for key in ('studio/arcade.html', 'studio/engineer.html', 'studio/rampage.html'):
        assert b'studio-hub' not in art[key]
    assert art['studio/rampage.html'] == studio_pages['studio/rampage.html']


def test_original_cards_practice_downloads_and_footer(launcher):
    page = studio_hub.enhance(launcher)
    old = launcher.split('<main>', 1)[1].split('</main>', 1)[0]
    main = page.split('<main ', 1)[1].split('</main>', 1)[0]
    modes = main.split('<nav aria-label="Choose your mode"', 1)[1].split('</nav>', 1)[0]
    assert hrefs(modes) == Counter(['arcade.html', 'engineer.html', 'rampage.html',
                                    '/studio/rack.html', '/studio/circuit.html'])
    for card in A.finditer(old.split('</nav>', 1)[0]):
        assert card[0] in modes
    assert not hrefs(old) - hrefs(main)
    assert sum(n for url, n in hrefs(main).items() if url.startswith('arcade.html#')) == 6
    downloads = old.split('</section>', 1)[1].strip()
    assert len(hrefs(downloads)) == 4 and downloads in main
    footer = FOOTER.search(page)[0]
    assert hrefs(footer) == hrefs(FOOTER.search(launcher)[0]) + Counter(['/', '/contact.html', '#top'])
    assert 'Progress saves in this browser.' in footer


@pytest.mark.parametrize('old,new', [
    ('href="https://odcmatrix.com/studio/"', 'href="https://odcmatrix.com/studio/arcade.html"'),
    ('href="rampage.html"', 'href="unknown.html"'),
    ('<a href="engineer.html">', ''),
    ('<div class="study-links"', '<div class="removed"'),
    ('href="credits.txt"', 'href="broken.txt"'),
])
def test_rejects_unexpected_launcher(launcher, old, new):
    assert old in launcher
    with pytest.raises(ValueError):
        studio_hub.enhance(launcher.replace(old, new, 1))
