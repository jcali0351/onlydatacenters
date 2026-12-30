"""Validate the public SKU photos and the offline conversion gates."""
from contextlib import closing
import hashlib
import io
import json
from pathlib import Path
import sys

from PIL import Image
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from wave8.scripts import hardware_media_sync as media
from wave11.test_wave11_seed import live_catalog


def test_registered_images_match_approved_manifest():
    with closing(live_catalog()) as db:
        media.register(db)
        media.register(db)
        photos = [dict(r) for r in db.execute('SELECT * FROM hardware_media_assets')]
        media.credit_links(photos)
        assert len(photos) == len(media.records()) > 0
        for item in photos:
            assert item['license_url'].startswith('https://')
            assert item['exif_scrubbed'] == 1
            for width, key in media.SIZES.items():
                path = media.DEST / Path(item[key]).name
                assert abs(media.check(path, width) - width * item['height_px'] / item['width_px']) < 1


@pytest.fixture
def candidate(tmp_path, monkeypatch):
    # A disposable, metadata-bearing test pattern exercises the converter only.
    data = io.BytesIO()
    exif = Image.Exif()
    exif[270] = 'do not publish'
    Image.new('RGB', (2400, 100), 'white').save(data, 'JPEG', exif=exif)
    path = tmp_path / 'fixture.jpg'
    path.write_bytes(data.getvalue())
    row = dict(media.records()[0], media_id='test-image', file=path.name,
               sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    monkeypatch.setattr(media, 'MANIFEST', tmp_path / 'test-manifest.json')
    return row


@pytest.mark.parametrize('key,value', [
    ('license_code', 'UNKNOWN'), ('license_url', 'https://example.com/'),
    ('file', '../outside.jpg'), ('media_id', '../invalid'),
    ('source_url', 'https://other.example/'), ('attribution_text', ' '),
    ('original_url', 'http://upload.wikimedia.org/x'), ('sha256','0'*64)
])
def test_decline_mismatches(tmp_path, candidate, key, value):
    candidate[key] = value
    media.MANIFEST.write_text(json.dumps([candidate]))
    with pytest.raises(ValueError):
        media.convert(tmp_path, tmp_path / 'out')
    assert not list((tmp_path / 'out').glob('*'))


def test_duplicate_does_not_leave_partial_set(tmp_path, candidate):
    media.MANIFEST.write_text(json.dumps([candidate, dict(candidate, media_id='second')]))
    with pytest.raises(ValueError, match='Near duplicate'):
        media.convert(tmp_path, tmp_path / 'out')
    assert not list((tmp_path / 'out').glob('*'))


@pytest.mark.parametrize('code', ['OCP_SPEC', 'OEM_PRESS_KIT', 'SPOTTER_VERIFIED'])
def test_reviewed_local_sources_and_exif(tmp_path, candidate, code):
    candidate.update(license_code=code, source_url='https://example.com/test',
                     license_url='https://example.com/terms')
    media.MANIFEST.write_text(json.dumps([candidate]))
    media.convert(tmp_path, tmp_path / 'out')
    for width in media.SIZES:
        path = tmp_path / 'out' / f'test-image-{width}.webp'
        assert media.check(path, width) == round(width / 24)
        assert b'do not publish' not in path.read_bytes()


def test_commons_requires_approved_url_and_license(tmp_path, candidate, monkeypatch):
    media.MANIFEST.write_text(json.dumps([candidate]))
    metadata = {'url':candidate['original_url']+'?utm_source=commons.wikimedia.org&utm_content=original',
                'width':2400, 'height':100,
                'extmetadata':{'LicenseUrl':{'value':candidate['license_url']}}}
    seen = []

    def request(req, **kwargs):
        seen.append(req.full_url)
        if req.full_url.startswith('https://commons.wikimedia.org/w/api.php?'):
            response = json.dumps({'query':{'pages':[{'imageinfo':[metadata]}]}}).encode()
        else:
            assert req.full_url == candidate['original_url']
            response = (tmp_path / candidate['file']).read_bytes()
        stream = io.BytesIO(response)
        stream.geturl = lambda: req.full_url
        return stream

    monkeypatch.setattr(media, 'urlopen', request)
    media.convert(tmp_path, tmp_path / 'out', commons_api=True)
    assert len(seen) == 2
    for unapproved in ('?rendition=other', '/different-file.jpg'):
        metadata['url'] = candidate['original_url'] + unapproved
        with pytest.raises(ValueError, match='Review changed'):
            media.convert(tmp_path, tmp_path / 'out', commons_api=True)
    metadata['url'] = candidate['original_url']
    metadata['extmetadata']['LicenseUrl']['value'] = 'https://example.com/new-terms'
    with pytest.raises(ValueError, match='Review changed'):
        media.convert(tmp_path, tmp_path / 'out', commons_api=True)
    assert len(seen) == 5


def test_credit_links_hide_unverified_images(tmp_path, monkeypatch):
    with closing(live_catalog()) as db:
        media.register(db)
        photo = dict(db.execute('SELECT * FROM hardware_media_assets LIMIT 1').fetchone())
    rows = [dict(photo, exif_scrubbed=0), dict(photo, sku_id='other'),
            dict(photo, local_webp_loupe='https://example.com/changed')]
    media.credit_links(rows)
    assert rows == []
    monkeypatch.setattr(media, 'MANIFEST', tmp_path / 'missing.json')
    rows = [photo]
    media.credit_links(rows)
    assert rows == []


def test_import_does_not_imply_gallery_permission(tmp_path, candidate):
    candidate.update(license_code='CC_BY', license_url='https://creativecommons.org/licenses/by/2.0/')
    media.MANIFEST.write_text(json.dumps([candidate]))
    media.convert(tmp_path, tmp_path / 'review')
    with closing(live_catalog()) as db:
        with pytest.raises(ValueError, match='Outside the approved'):
            media.register(db)
        assert db.execute('SELECT count(*) FROM hardware_media_assets').fetchone()[0] == 0
    assert not media.gallery_allowed(dict(candidate, license_code='OCP_SPEC', view_angle='cad_ortho'))
