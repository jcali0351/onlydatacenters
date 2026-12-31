"""Exercise guide inserts against small web shells without network or local captures."""
import re

import pytest

from .guide_media import CSS, enhance


@pytest.fixture(params=[
    ('inside.html', '<div class="dc-anatomy"></div>', 'rack-door'),
    ('learn-cloud.html', '<div class="dc-cloudwalk"></div>', 'fiber'),
    ('learn-cooling.html', '<h2>Designs that use less</h2>', 'server-tray'),
])
def guide(request):
    name, anchor, key = request.param
    source = (f'<html><head><link rel="canonical" href="https://odcmatrix.com/{name}">'
              '<script defer src="/original.js"></script></head>\r\n<body>'
              '<header id="odc-busbar">Menu</header><main id="main">'
              '<figure class="odc-film"><video muted></video></figure>'
              f'<p>Résumé</p>{anchor}<p>Following text</p></main>\r\n'
              '<footer class="odc-premium-footer"><a href="/">Home</a></footer></body></html>')
    return source, name, anchor, key


def test_exactly_two_reversible_insertions(guide):
    source, name, anchor, key = guide
    result = enhance(source, name)
    assert enhance(result, name) == result
    assert result.count(CSS) == 1 and CSS + '</head>' in result
    figure, = re.findall(r'<figure class="odc-guide-media" [^>]*>.*?</figure>', result, re.S)
    assert f'data-guide="{key}"' in figure
    assert (figure + anchor if key == 'server-tray' else anchor + figure) in result
    assert result.replace(CSS, '').replace(figure, '').encode() == source.encode()
    assert '<figcaption>' in figure and figure.count('href="/studio/#films"') == 1
    assert '<script' not in figure and 'style=' not in figure
    path = f'/static/media/studio/{key}'
    if key == 'server-tray':
        assert '<video' not in figure and f'src="{path}.webp"' in figure
        assert 'width="1600" height="900"' in figure and re.search(r'alt="[^"]+"', figure)
    else:
        assert f'src="{path}.mp4"' in figure and f'poster="{path}.webp"' in figure
        assert '<video controls muted playsinline preload="none"' in figure
        assert re.search(r'aria-label="[^"]+"', figure)
        assert 'autoplay' not in figure and ' loop' not in figure


def test_unchanged_out_of_scope_and_rejects_drift(guide):
    source, name, anchor, _ = guide
    assert enhance(source, 'index.html') == source
    for changed in (source.replace(name, 'index.html'), source.replace(anchor, ''),
                    source.replace(anchor, anchor * 2), source.replace('</head>', CSS + '</head>'),
                    source.replace(anchor, '').replace('</main>', '</main>' + anchor)):
        with pytest.raises(ValueError):
            enhance(changed, name)
