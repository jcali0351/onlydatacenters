"""Add the film to the verified static Directory shell without rebuilding its data."""
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
URL = 'https://odcmatrix.com/directory.html'
ASSETS = ('css/odc-directory-hero.css', 'js/odc-directory-hero.js',
          'media/directory/fieldwork.mp4', 'media/directory/fieldwork.webp')
HOST = '<div class="dc-dir"></div>'
MARK = '<div class="dh-grid" data-directory-film>'
TITLE = '<h1>The data center directory</h1>'
SCENES = (
    ('0', 'Planning', 'M5 12 1 14l14 7 14-7-4-2M1 19l14 7 14-7M15 17C12 13 9 11 9 7a6 6 0 1 1 12 0c0 4-3 6-6 10ZM13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
     'Use the <strong>world map</strong> to see where the sites in your search cluster.'),
    ('3.958333', 'Construction', 'M2 25h26M5 25V8h4v17M2 8l5-6 20 6H2ZM15 8l-5-4M23 8v6l2 1v2l-2 1-2-1M14 25v-5h12v5M5 11l4 4-4 4 4 4',
     'Filter by <strong>company and status</strong> to compare planned and operating sites.'),
    ('8.083333', 'Operations', 'M2 3h26v17H2ZM11 25h8m-4-5v5M5 12h5l3-6 4 11 3-7 2 2h3',
     'Open a <strong>facility record</strong> to check for nearby substations and local water stress.'),
)


def _versions():
    return tuple('/static/' + name + '?v=' + sha256(
        (ROOT / 'static' / name).read_bytes()).hexdigest()[:10] for name in ASSETS)


def _parts():
    css, js, film, poster = _versions()
    includes = f'<link rel="stylesheet" href="{css}">\n<script defer src="{js}"></script>\n'
    chapters = ''.join(
        f'<div class="dh-step" data-time="{start}">'
        f'<button type="button" aria-label="Seek to {label.lower()} scene" aria-controls="dh-video" aria-hidden="true" disabled>'
        f'<svg aria-hidden="true" viewBox="0 0 30 28"><path pathLength="1" d="{path}"/></svg></button>'
        f'<p>{copy}</p></div>' for start, label, path, copy in SCENES)
    opening = MARK + f"""
<div class="dh-film" aria-hidden="true">
  <video id="dh-video" muted loop playsinline preload="none" disablepictureinpicture tabindex="-1"
    width="1280" height="720" poster="{poster}" data-film="{film}"></video>
  <div class="dh-mesh"></div>
</div>
<div class="odc-cinema dh-cover" data-no-motion>
  <div class="dh-heading">
    <div class="dh-caption">Global atlas<svg viewBox="0 0 100 12" aria-hidden="true"><path d="M1 7h30l5-5h16l8 8h22l4-4h13"/><path pathLength="1" d="M1 7h30l5-5h16l8 8h22l4-4h13"/><circle cx="53" cy="3" r="2"/></svg></div>
    """
    closing = f"""
  </div>
  <div class="dh-transport" role="group" aria-label="Illustrative campus film" hidden>
    <button type="button" class="dh-toggle" aria-controls="dh-video" aria-label="Play film">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path class="dh-play" d="M5 3 17 10 5 17Z"/><path class="dh-pause" d="M4 3h4v14H4zm8 0h4v14h-4z"/></svg>
    </button>
    <input type="range" min="0" max="12" step="0.1" value="0" aria-controls="dh-video" aria-label="Film position in seconds">
    <span aria-hidden="true">00 / 12</span>
  </div>
  <div class="dh-steps">{chapters}</div>
</div>
"""
    return includes, opening, closing


def _check(page):
    if page.count(f'rel="canonical" href="{URL}"') != 1 or page.count('<h1') != 1:
        raise ValueError('Expected the single canonical Directory heading')
    if any(page.count(anchor) != 1 for anchor in (TITLE, HOST, '</head>', '<main id="main">')):
        raise ValueError('Unexpected Directory structure')


def restore(page):
    _check(page)
    includes, opening, closing = _parts()
    for part in (includes + '</head>', opening + TITLE, closing + HOST + '</div>'):
        if page.count(part) != 1:
            raise ValueError('Directory fragment or asset version differs')
    return (page.replace(includes + '</head>', '</head>', 1)
            .replace(opening + TITLE, TITLE, 1)
            .replace(closing + HOST + '</div>', HOST, 1))


def enhance(page):
    _check(page)
    if MARK in page:
        restore(page)
        return page
    if any(tag in page for tag in ('id="dh-video"', 'odc-directory-hero.', 'class="odc-cinema', '<video')):
        raise ValueError('Existing film or partial installation')
    if not re.search(re.escape(TITLE) + r'<p>[^<]+</p>' + re.escape(HOST), page):
        raise ValueError('Review Directory lead before inserting the film')
    includes, opening, closing = _parts()
    out = (page.replace('</head>', includes + '</head>', 1)
           .replace(TITLE, opening + TITLE, 1)
           .replace(HOST, closing + HOST + '</div>', 1))
    if restore(out) != page:
        raise ValueError('Directory inverse failed')
    return out


if __name__ == '__main__':
    import sys
    src, dest = map(Path, sys.argv[1:])
    result = enhance(src.read_bytes().decode('utf-8'))
    with dest.open('xb') as file:
        file.write(result.encode('utf-8'))
