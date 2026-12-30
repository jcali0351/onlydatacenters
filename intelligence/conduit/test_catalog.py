"""Protect the Batch 3 mapping and the two public networking references."""
import json
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / 'intelligence/wave3/wave3'
TOPICS = json.loads((ENGINE / 'seed.json').read_bytes())['topics']
ITEMS = json.loads((ROOT / 'static/svg/manifest.json').read_bytes())['items']


def test_catalog_artwork():
    slugs = {row[0] for row in TOPICS}
    assigned = [item['catalog_id'] for item in ITEMS if item.get('catalog_id')]
    assert len(assigned) == len(slugs) == 47
    assert set(assigned) == slugs
    assert len([item for item in ITEMS if item['category'] == 'switchboard']) == 12
    assert len([item for item in ITEMS if item['category'] == 'zoom']) == 2
    supplied = {item['file'] for item in ITEMS}
    assert len(supplied) == len(ITEMS) == 65
    paths = {(path.relative_to(ROOT)).as_posix() for path in (ROOT / 'static/svg').rglob('*.svg')}
    assert paths == supplied, 'Review extra diagrams against the catalog IDs before building'
    for item in ITEMS:
        path = ROOT / item['file']
        assert path.parent.name == item['category']
        assert path.stat().st_size == item['bytes']
        assert ElementTree.parse(path).getroot().tag.endswith('svg')


def test_manufacturing_link_in_shared_header(monkeypatch):
    monkeypatch.syspath_prepend(str(ROOT / 'intelligence'))
    import conduit
    path = '/manufacturing.html'
    atlas = conduit.ROUTES[path]
    assert path not in conduit.ENGINE and conduit.bus(path)[1] == 'Foundry'
    assert (ROOT / 'static/svg/switchboard' / (atlas.mode + '.svg')).is_file()
    for page in ('/', '/tech/vendors', '/forum', path):
        markup = conduit.bar(page)
        assert markup.count(f'href="{path}"') == 1
        assert conduit.destination(conduit.ROUTES['/tech/vendors'], page) + conduit.destination(atlas, page) in markup
        assert (f'href="{path}" aria-current="page"' in markup) == (page == path)


def test_public_network_references(monkeypatch):
    monkeypatch.syspath_prepend(str(ROOT / 'intelligence'))
    monkeypatch.syspath_prepend(str(ENGINE.parent))
    import wave3
    rows = {row[0]: row for row in TOPICS}
    expected = {'exchange': '7947', 'peering': '1930'}
    # Simulate a pre-update projection in memory. This never writes to the catalog.
    monkeypatch.setattr(wave3, 'rows', lambda sql: [
        {'slug': key, 'source': 'https://example.invalid/', 'engineer': 'superseded'} for key in expected
    ])
    result = {item['slug']: item for item in wave3.catalog()}
    for slug, number in expected.items():
        url = 'https://www.rfc-editor.org/rfc/rfc' + number + '.html'
        assert result[slug]['source'] == rows[slug][-1] == url
    assert result['peering']['engineer'] == rows['peering'][4]
