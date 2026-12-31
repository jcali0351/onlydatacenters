"""Offline contracts for the Careers-only role explorer."""
import hashlib
from pathlib import Path
import re
from xml.etree import ElementTree

import pytest

from . import career_roles as cr


ROOT = Path(__file__).resolve().parents[2]
ASSETS = {
    'static/careers/roles.css': 'd5939c5d46a33a16f451320ac8fb6ad312aeda09926e9d325569bc2f4716fb46',
    'static/careers/roles.js': 'f6183c929deea2e330329e2c53b534d52ce0fe067f4f6c0256aa5f16278617b7',
    'static/svg/odc-career-role-diagrams.svg': '1d3b98801a250ab3a02eb5efa5fbe34014b31e31e0a00beaebbedfc750574697',
}


def sample(hero=True):
    label = ' id="career-roles"' if hero else ''
    entries = [
        f'<article><h3>{name}</h3><p>Source {i} &amp; text</p><p class="path">'
        f'<a href="https://www.bls.gov/ooh/{i}">Original link</a></p></article>'
        for i, name in enumerate(reversed(cr.ROLES))]
    return (f'<head>{cr.CANONICAL}{cr.HERO if hero else ""}<link href="/footer.css"></head>'
            '<nav>Other releases</nav><main id="main"><video id="hero"></video>'
            '<a href="/jobs/">Jobs</a><figure><video id="aisle"></video></figure>'
            f'<h2{label}>The jobs</h2><div class="dc-jobs">' + ''.join(entries)
            + '</div><h2>What it is like</h2></main><footer>Credits</footer>')


@pytest.mark.parametrize('hero', [True, False])
def test_lossless_update_preserves_order_site_and_articles(hero):
    before = sample(hero)
    after = cr.enhance(before)
    assert cr.enhance(after) == after
    assert after.count(cr.ASSETS) == after.count(cr.START) == 1
    assert after.count('<article class="role-card"') == 8
    assert '<div class="role-controls" hidden>' in after
    assert after.count('class="role-filter"') == 4
    assert 'data-role-filter="all" aria-pressed="true"' in after
    assert after.count('aria-pressed="true"') == 1 and after.count('aria-pressed="false"') == 3
    assert re.findall(r'<article>(.*?)</article>', before) == re.findall(r'      (<h3>.*?)\n', after)
    for title, (_, slug) in cr.ROLES.items():
        assert f'#role-{slug}"/></svg></div>\n      <h3>{title}</h3>' in after
    original = cr.SECTION.search(before)[0]
    block = after[after.index(cr.START):after.index('<h2>What it is like</h2>')]
    assert after.replace(cr.ASSETS, '').replace(block, original) == before


@pytest.mark.parametrize('old,new', [
    ('careers.html', 'jobs/'), ('Security officer', 'Unreviewed title'),
    ('Security officer', 'Construction trades'), ('</article>', '</article><p>Preserve this</p>'),
    ('<div class="dc-jobs">', '<div class="another">'),
    ('</head>', cr.ASSETS + '</head>'), ('</main>', '<div class="dc-jobs"></div></main>'),
])
def test_declines_drift(old, new):
    assert old in sample()
    with pytest.raises(ValueError):
        cr.enhance(sample().replace(old, new, 1))


def test_exact_reviewed_assets_and_symbols():
    doc = cr.enhance(sample())
    for name, digest in ASSETS.items():
        raw = (ROOT / name).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == digest
        assert f'/{name}?v={digest[:10]}' in doc
    svg = ElementTree.fromstring((ROOT / 'static/svg/odc-career-role-diagrams.svg').read_bytes())
    symbols = [elem.attrib['id'] for elem in svg.findall('.//{*}symbol')]
    assert len(symbols) == 8
    assert set(symbols) == {'role-' + slug for _, slug in cr.ROLES.values()}
    assert set(re.findall(r'<use href="[^"]+#([^"]+)"', doc)) == set(symbols)
