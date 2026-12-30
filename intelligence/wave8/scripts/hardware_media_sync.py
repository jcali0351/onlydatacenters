"""Ingest reviewed equipment imagery without granting rights based on a filename.

The local manifest is the approval list. Its SKU, source, reuse terms, attribution
and original SHA-256 must be reviewed before importing any image. For Commons,
--commons-api checks the live file and license against those approved fields.
OEM press assets, OCP extracts and cleared field photos are local inputs only.
"""
import argparse
import hashlib
import io
import json
import re
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SIZES = {480:'local_webp_thumb', 1200:'local_webp_stage', 2400:'local_webp_loupe'}
DEST = ROOT / 'static/img/hardware'
MANIFEST = ROOT / 'data/media.json'
COMMONS = {'CC0':'/publicdomain/zero/', 'CC_BY':'/licenses/by/', 'CC_BY_SA':'/licenses/by-sa/'}
LOCAL = {'OCP_SPEC', 'OEM_PRESS_KIT', 'SPOTTER_VERIFIED'}
FIELDS = ('media_id', 'sku_id', 'view_angle', 'license_code', 'source_url', 'attribution_text')
ANGLES = {'hero_front', 'rear_io', 'internal_tray', 'field_installed', 'cad_ortho', 'exploded_svg'}


def link(value):
    url = urlsplit(value)
    if url.scheme != 'https' or not url.hostname or url.username is not None or url.password is not None:
        raise ValueError('Expected an HTTPS source without credentials')
    return url


def records():
    rows = json.loads(MANIFEST.read_bytes())
    if not isinstance(rows, list):
        raise ValueError('Expected a list of reviewed records')
    seen = set()
    for row in rows:
        if not isinstance(row, dict) or not all(
            isinstance(row.get(key), str) and row[key].strip()
            for key in (*FIELDS, 'file', 'license_url', 'sha256')
        ):
            raise ValueError('Incomplete rights record')
        key = row['media_id']
        if not re.fullmatch(r'[a-z0-9-]{1,94}', key) or key in seen:
            raise ValueError('Invalid or duplicate media identifier')
        seen.add(key)
        if (not re.fullmatch(r'[A-Za-z0-9_.-]{1,100}', row['sku_id']) or
                not re.fullmatch(r'[a-f0-9]{64}', row['sha256']) or
                row['view_angle'] not in ANGLES or Path(row['file']).name != row['file']):
            raise ValueError('Invalid SKU, image view, file or checksum')
        source = link(row['source_url'])
        license_url = link(row['license_url'])
        code = row['license_code']
        if code in COMMONS:
            original = link(row.get('original_url', ''))
            if (source.hostname != 'commons.wikimedia.org' or not source.path.startswith('/wiki/File:') or
                    original.hostname != 'upload.wikimedia.org' or not original.path.startswith('/wikipedia/commons/') or
                    license_url.hostname != 'creativecommons.org' or not license_url.path.startswith(COMMONS[code])):
                raise ValueError('Commons file or license mismatch')
        elif code not in LOCAL:
            raise ValueError('Unsupported media license')
    return rows


def credit_links(photos):
    """Return only registered records that still match the reviewed manifest."""
    if not photos:
        return
    try:
        assets = {item['media_id']:item for item in records()}
    except (OSError, ValueError):
        photos.clear()
        return
    approved = []
    for photo in photos:
        source = assets.get(photo['media_id'])
        if (not source or not gallery_allowed(source) or any(source[k] != photo.get(k) for k in FIELDS)
                or photo.get('exif_scrubbed') != 1):
            continue
        if any(photo.get(col) != f"/static/img/hardware/{source['media_id']}-{w}.webp"
               for w, col in SIZES.items()):
            continue
        photo['license_url'] = source['license_url']
        approved.append(photo)
    photos[:] = approved


def gallery_allowed(asset):
    """Separate formats eligible for ingestion from the narrower SKU photo gallery."""
    return (asset['license_code'] in LOCAL | {'CC0', 'CC_BY_SA'} and
            asset['view_angle'] not in {'cad_ortho', 'exploded_svg'})


def commons_source(asset):
    """Retrieve just the original approved file, never search results or thumbnails."""
    title = unquote(link(asset['source_url']).path.removeprefix('/wiki/'))
    args = dict(action='query', format='json', formatversion=2, titles=title,
                prop='imageinfo', iiprop='url|extmetadata|size')
    def get(url, limit):
        req = Request(url, headers={'User-Agent':'ODCMatrix-MediaReview/1.0 (https://odcmatrix.com/contact.html)'})
        with urlopen(req, timeout=30) as res:
            if res.geturl() != url:
                raise ValueError('Review redirect before importing')
            data = res.read(limit + 1)
        if len(data) > limit:
            raise ValueError('Source exceeds download limit')
        return data

    payload = json.loads(get('https://commons.wikimedia.org/w/api.php?' + urlencode(args), 2_000_000))
    page, = payload['query']['pages']
    info, = page.get('imageinfo', [])
    terms = info['extmetadata'].get('LicenseUrl', {}).get('value', '')
    # Commons imageinfo adds campaign parameters to its canonical upload URL.
    # Never fetch a different host, file, or rendition supplied by the response.
    actual = link(info['url'])
    if (actual._replace(query='').geturl() != asset['original_url'] or
            any(not k.startswith('utm_') for k, _ in parse_qsl(actual.query, keep_blank_values=True)) or
            terms.rstrip('/') != asset['license_url'].rstrip('/') or
            info['width'] < max(SIZES) or info['width'] * info['height'] > 40_000_000):
        raise ValueError('Review changed Commons attribution, file or license')
    return get(asset['original_url'], 64_000_000)


def dhash(img):
    from PIL import Image
    gray = img.convert('L').resize((9, 8), Image.Resampling.LANCZOS)
    return sum((gray.getpixel((x,y)) > gray.getpixel((x+1,y))) << (x+8*y)
               for y in range(8) for x in range(8))


def convert(raw, folder=DEST, *, commons_api=False):
    from PIL import Image, ImageOps
    raw, folder = Path(raw), Path(folder)
    fingerprints = []
    folder.mkdir(exist_ok=True, parents=True)
    # Stage every size first so that invalid rights or duplicates fail before publication.
    with TemporaryDirectory(dir=folder.parent) as tmp:
        for asset in records():
            if commons_api and asset['license_code'] in COMMONS:
                data = commons_source(asset)
            else:
                path = raw / asset['file']
                if path.resolve().parent != raw.resolve():
                    raise ValueError('Source outside input folder')
                data = path.read_bytes()
            if hashlib.sha256(data).hexdigest() != asset['sha256']:
                raise ValueError('Source integrity mismatch')
            with Image.open(io.BytesIO(data)) as source:
                if source.width * source.height > 40_000_000 or getattr(source, 'is_animated', False):
                    raise ValueError('Expected one image under 40 megapixels')
                rgb = ImageOps.exif_transpose(source).convert('RGB')
                code = dhash(rgb)
                if any((code ^ other).bit_count() <= 3 for other in fingerprints):
                    raise ValueError('Near duplicate. Review before adding.')
                fingerprints.append(code)
                if rgb.width < max(SIZES):
                    raise ValueError('A higher resolution original is required')
                for width in SIZES:
                    target = Path(tmp) / f"{asset['media_id']}-{width}.webp"
                    frame = rgb.resize((width, round(width*rgb.height/rgb.width)), Image.Resampling.LANCZOS)
                    frame.info.clear()
                    frame.save(target, 'WEBP', quality=90, method=6, exif=b'', icc_profile=b'', xmp=b'')
                    check(target, width)
        for target in Path(tmp).glob('*.webp'):
            print(target.name, target.stat().st_size)
            target.replace(folder / target.name)


def check(path, width):
    from PIL import Image
    with Image.open(path) as img:
        img.load()
        if (img.format != 'WEBP' or img.width != width or getattr(img, 'is_animated', False) or
                img.getexif() or any(img.info.get(k) for k in ('xmp', 'icc_profile', 'exif'))):
            raise ValueError('Invalid image or metadata')
        return img.height


def register(db):
    from .seed_hardware import upsert, AS_OF
    from PIL import Image
    fingerprints = []
    with db:
        for item in records():
            if not gallery_allowed(item):
                raise ValueError('Outside the approved SKU photo gallery')
            rec = {k:item[k] for k in FIELDS}
            for width, col in SIZES.items():
                name = f"{item['media_id']}-{width}.webp"
                height = check(DEST / name, width)
                rec[col] = '/static/img/hardware/' + name
            with Image.open(DEST / name) as master:
                code = dhash(master)
            if any((code ^ other).bit_count() <= 3 for other in fingerprints):
                raise ValueError('Near duplicate in registered images')
            fingerprints.append(code)
            rec.update(width_px=width, height_px=height, added_at_utc=AS_OF, exif_scrubbed=1)
            upsert(db, 'hardware_media_assets', rec)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw', type=Path)
    parser.add_argument('--output', type=Path, default=DEST)
    parser.add_argument('--commons-api', action='store_true')
    args = parser.parse_args()
    convert(args.raw, args.output, commons_api=args.commons_api)
