"""Place a user-initiated clip in the homepage overview, outside the hero players."""
import re

CSS = '<link rel="stylesheet" href="/static/css/odc-home-fiber.css?v=1">'
FIGURE = """<figure class="odc-home-fiber">
  <video controls muted playsinline preload="none" width="240" height="135"
         aria-label="A gloved hand connects a fiber patch cord to a network port"
         poster="/static/media/studio/fiber.webp" src="/static/media/studio/fiber.mp4">
    <a href="/static/media/studio/fiber.mp4">Watch the fiber connection</a>
  </video>
  <figcaption><span>Inside the rack · 5 sec</span>
    A fiber patch cord clicks into a port. Inside the cable, pulses of light carry data.
    <a href="/learn-cloud.html">Follow the signal <span aria-hidden="true">→</span></a>
  </figcaption>
</figure>"""
COLUMN = '<div class="dc-hero-what">'
END = re.compile(r'</p>(?=\s*</div>\s*<aside class="dc-hero-who" aria-labelledby="mx-built-for">)')


def enhance(page):
    if page.count(FIGURE) == page.count(CSS) == 1:
        return page
    if ('odc-home-fiber' in page or page.count('</head>') != 1
            or page.count('<link rel="canonical" href="https://odcmatrix.com/">') != 1
            or page.count(COLUMN) != 1 or page.count('<div class="lead mx-overview">') != 1):
        raise ValueError('Review homepage overview before adding fiber clip')
    matches = list(END.finditer(page, page.index(COLUMN)))
    if len(matches) != 1:
        raise ValueError('Expected the homepage overview beside Built for')
    at = matches[0].end()
    return (page[:at] + FIGURE + page[at:]).replace('</head>', CSS + '</head>', 1)
