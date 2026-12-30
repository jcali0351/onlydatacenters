"""Run from the repository root with pytest and ffprobe."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

import pytest

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from feature.interior import FILM_PAGES, add_feature


def key(data):
    return sha256(data).hexdigest()[:10]


@pytest.mark.parametrize('cut,seconds', [('campus', 24), ('journey', 36)])
@pytest.mark.parametrize('form', ['wide', 'tall'])
def test_local_video(cut, seconds, form):
    path = HERE / f'{cut}-{form}.mp4'
    report = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)
    ]))
    stream, = report['streams']
    assert stream['codec_name'] == 'h264' and stream['pix_fmt'] == 'yuv420p'
    assert (stream['width'] > stream['height']) == (form == 'wide')
    assert int(stream['nb_frames']) == seconds * 24
    assert float(report['format']['duration']) == seconds
    movie = path.read_bytes()
    assert movie.index(b'moov') < movie.index(b'mdat')
    for poster in (['campus'] if cut == 'campus' else ['journey', 'plant', 'hall']):
        assert (HERE / f'{poster}-{form}.webp').read_bytes()[8:12] == b'WEBP'


def test_only_one_feature_per_page():
    common = '<head></head><header>Unchanged</header><main>'
    footer = '</main><footer>Unchanged</footer>'
    guide = ('<section class="band html-block"><div class="wrap"><p class="dc-kicker">Overview</p>'
             '<h1>Topic</h1><p class="dc-lead">Existing lead.</p><h2>More</h2></div></section>')
    tools = ('<div class="tl-intro"><div class="tl-wide"><h1>Topic</h1><p>Plan.</p>'
             '<a href="#library">Browse all tools <span>down</span></a></div></div>'
             '<section id="library"></section>')
    body = {
        'index.html': '<h1>Homepage</h1><div class="dc-newsbox"></div>',
        'tools.html': tools, 'pipeline.html': guide, 'ai-hub.html': guide
    }
    art = {}
    assert set(body) == set(FILM_PAGES)
    for name, content in body.items():
        html = add_feature(name, common + content + footer, art, key)
        assert html.count('<h1') == html.count('id="from-grid-to-rack"') == 1
        assert '<header>Unchanged</header>' in html and html.endswith(footer)
        assert 'muted loop playsinline preload="none"' in html
        assert '@@' not in html
        assert html.count('brand/feature/') == 6
        if name == 'index.html':
            assert html.index('dc-newsbox') < html.index('from-grid-to-rack')
        if name == 'ai-hub.html':
            assert html.index('id="mf-content"') < html.index('dc-lead')
        with pytest.raises(ValueError):
            add_feature(name, html, art, key)
    assert len(art) == 14
    with pytest.raises(ValueError):
        add_feature('index.html', common + 'changed' + footer, {}, key)
