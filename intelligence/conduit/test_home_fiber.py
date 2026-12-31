"""Verify the real intro template with a synthetic surrounding homepage."""
from pathlib import Path

import pytest

from . import home_fiber


INTRO = (Path(__file__).resolve().parents[2] / 'cms/midnight/overview.html').read_text(encoding='utf8')
PAGE = ('<html><head><link rel="canonical" href="https://odcmatrix.com/"></head>'
        '<body><main><section class="hero"><video autoplay></video></section>'
        + INTRO + '</main></body></html>')


def test_home_fiber_is_additive_and_user_initiated():
    updated = home_fiber.enhance(PAGE)
    assert home_fiber.enhance(updated) == updated
    assert updated.replace(home_fiber.CSS, '').replace(home_fiber.FIGURE, '') == PAGE
    intro = updated.split(home_fiber.COLUMN, 1)[1].split('</div>', 1)[0]
    assert intro.rstrip().endswith(home_fiber.FIGURE)
    assert 'controls muted playsinline preload="none"' in intro
    assert 'src="/static/media/studio/fiber.mp4"' in intro
    assert 'poster="/static/media/studio/fiber.webp"' in intro
    assert 'href="/learn-cloud.html"' in intro
    assert not any(key in intro for key in ['autoplay', 'data-src', 'robot'])


@pytest.mark.parametrize('changed', [
    PAGE.replace('https://odcmatrix.com/', 'https://odcmatrix.com/studio/'),
    PAGE.replace('dc-hero-who', 'other-column'),
    PAGE.replace(INTRO, INTRO + INTRO),
    PAGE.replace('</head>', home_fiber.CSS + '</head>'),
])
def test_home_fiber_rejects_unexpected_page(changed):
    with pytest.raises(ValueError):
        home_fiber.enhance(changed)
