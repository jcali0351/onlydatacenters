"""Add one contextual close-up to each supported guide without rebuilding its shell."""
from html import escape

CSS = '<link rel="stylesheet" href="/static/css/odc-guide-media.css?v=1">'
MEDIA = '/static/media/studio/'
GUIDES = {
    'inside.html': (
        '<div class="dc-anatomy"></div>', 'after', 'rack-door',
        'A technician opens the perforated door of a server rack.',
        'Behind the rack door',
        'Watch the door swing open to reveal the equipment stacked inside. '
        'The holes in the door let air pass through even when it’s closed.',
    ),
    'learn-cloud.html': (
        '<div class="dc-cloudwalk"></div>', 'after', 'fiber',
        'A gloved hand plugs an aqua fiber patch cord into a network port.',
        'One link in the network',
        'Follow the aqua patch cord to the port. Inside the fiber, pulses of light '
        'carry data from one network device to another.',
    ),
    'learn-cooling.html': (
        '<h2>Designs that use less</h2>', 'before', 'server-tray',
        'An open server tray with black hoses connected to four copper cold plates.',
        'How heat leaves the chips',
        'Trace the black hoses to the copper cold plates. Heat passes from the chips '
        'into the plates, where circulating coolant carries it away.',
    ),
}


def _figure(key, label, title, caption):
    path = MEDIA + key
    if key == 'server-tray':
        media = (f'<img src="{path}.webp" width="1600" height="900" loading="lazy" '
                 f'decoding="async" alt="{escape(label)}">')
    else:
        media = (f'<video controls muted playsinline preload="none" poster="{path}.webp" '
                 f'src="{path}.mp4" aria-label="{escape(label)}"></video>')
    return (
        f'<figure class="odc-guide-media" data-guide="{key}">'
        f'<div>{media}</div><figcaption><strong>{escape(title)}</strong>'
        f'<p>{escape(caption)}</p>'
        '<a href="/studio/#films">Explore the film library <span aria-hidden="true">→</span></a>'
        '</figcaption></figure>'
    )


def enhance(page, name):
    """Patch a known web guide or leave unrelated pages untouched."""
    if name not in GUIDES:
        return page
    anchor, placement, *content = GUIDES[name]
    canonical = f'<link rel="canonical" href="https://odcmatrix.com/{name}">'
    main = '<main id="main">'
    if (any(page.count(marker) != 1 for marker in (canonical, '</head>', main, anchor, '</main>'))
            or not page.index(canonical) < page.index('</head>') < page.index(main)
            < page.index(anchor) < page.index('</main>')):
        raise ValueError(f'Unexpected guide or insertion point on {name}')
    figure = _figure(*content)
    replacement = anchor + figure if placement == 'after' else figure + anchor
    if 'odc-guide-media' in page:
        if page.count('odc-guide-media') == 2 and CSS + '</head>' in page and replacement in page:
            return page
        raise ValueError(f'Unexpected or incomplete guide media on {name}')
    return page.replace('</head>', CSS + '</head>', 1).replace(anchor, replacement, 1)
