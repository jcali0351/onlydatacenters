"""Add the two silent films to four pages, preserving the existing page text and links."""
from functools import lru_cache
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
# Each interior page starts at the chapter that introduces the page's subject.
FILM_PAGES = {
    'index.html': ('home', 'campus', 0, '/studio/engineer.html', 'Build in 3D'),
    'pipeline.html': ('pipeline', 'journey', 0, '#mf-content', 'See the pipeline'),
    'tools.html': ('tools', 'plant', 12, '#library', 'Browse all tools'),
    'ai-hub.html': ('guides', 'hall', 24, '#mf-content', 'Explore the guides'),
}
HOME = ('Rooftop', 'Substation', 'Switchgear', 'Cooling plant', 'Manifold', 'Server rack')
JOURNEY = ('Construction', 'Power and cooling', 'Servers and fiber')
INTRO = ('<p class="mf-kicker" translate="no">Inside a data center</p>\n'
         '      <h2 id="mf-title" translate="no"><span>From grid</span> <span>to rack.</span></h2>\n'
         '      <p class="mf-deck" translate="no">Design a server hall, place the racks and test how the power and cooling hold up.</p>')
SECTION = '<section class="band html-block"><div class="wrap">'


def introduction(name, page):
    """Return original slice, hero text, and untouched content that follows the film."""
    if name == 'index.html':
        if page.count('</main>') != 1 or 'class="dc-newsbox"' not in page:
            raise ValueError('Check the closing film location')
        return '</main>', INTRO, '</main>'
    if name == 'tools.html':
        match = re.search(r'<div class="tl-intro">\s*<div class="tl-wide">\s*'
                          r'<h1>([^<]+)</h1>\s*<p>([^<]+)</p>\s*'
                          r'<a href="#library">Browse all tools [^\n]+</a>\s*</div>\s*</div>', page)
        if not match or page.count('id="library"') != 1:
            raise ValueError('Check the tools introduction')
        heading, lead = match.groups()
        kicker = '<p class="mf-kicker" translate="no">Planning lab</p>'
        tail = ''
    else:
        match = re.search(re.escape(SECTION) + r'<p class="dc-kicker">([^<]+)</p>'
                          r'<h1>([^<]+)</h1><p class="dc-lead">(.+?)</p>', page)
        if not match or 'id="mf-content"' in page:
            raise ValueError('Check the introduction for ' + name)
        label, heading, lead = match.groups()
        kicker = '<p class="mf-kicker">' + label + '</p>'
        tail = SECTION.replace('<section ', '<section id="mf-content" ')
    intro = f'{kicker}\n      <h1 id="mf-title">{heading}</h1>'
    if name == 'ai-hub.html':
        # The photo gallery attaches to this paragraph on load. Keep them together below the film.
        tail += f'<p class="dc-lead">{lead}</p>'
    else:
        intro += f'\n      <p class="mf-deck">{lead}</p>'
    return match[0], intro, tail


@lru_cache(maxsize=32)
def _read(filename):
    return (HERE / filename).read_bytes()


def add_feature(name, page, art, key):
    if page.count('</head>') != 1 or 'id="from-grid-to-rack"' in page or 'brand/feature/' in page:
        raise ValueError('Check film placement for ' + name)
    kind, poster, start, link, cta = FILM_PAGES[name]
    home = kind == 'home'
    label = 'From grid to rack.' if home else 'Inside the campus'
    movie = 'campus' if home else 'journey'
    original, intro, tail = introduction(name, page)
    if page.count(original) != 1:
        raise ValueError('Duplicate film location on ' + name)

    def asset(filename):
        path = 'brand/feature/' + filename
        data = _read(filename)
        if not data or art.setdefault(path, data) != data:
            raise ValueError('Check the film asset ' + path)
        return path + '?v=' + key(data)

    scenes = []
    for n, title in enumerate(HOME if home else JOURNEY):
        current = ' aria-current="step"' if n == start // 12 else ''
        scenes.append(f'<button type="button"{current}><b>{n+1:02d}</b> <span>{title}</span></button>')
    values = {
        'page': kind, 'start': str(start), 'title': label, 'intro': intro, 'link': link, 'cta': cta,
        'duration': '0:24' if home else '0:36', 'scenes': '\n        '.join(scenes),
        'wide-poster': asset(poster + '-wide.webp'), 'tall-poster': asset(poster + '-tall.webp'),
        'wide-video': asset(movie + '-wide.mp4'), 'tall-video': asset(movie + '-tall.mp4'),
    }
    section = _read('closing.html').decode('utf8').strip()
    section = re.sub(r'@@([-a-z]+)@@', lambda m: values[m[1]], section)
    head = ('  <link rel="stylesheet" href="' + asset('film.css') + '">\n'
            '  <script defer src="' + asset('film.js') + '"></script>\n')
    return page.replace('</head>', head + '</head>').replace(original, '\n' + section + '\n' + tail)
