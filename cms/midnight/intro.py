from pathlib import Path
from hashlib import sha256
from html import escape


def intro(page, art):
    root = Path(__file__).parent
    marker = 'data-hall-copy'
    if page.count(marker) != 1 or 'id="tour"' in page:
        raise ValueError("Review home hero boundary")
    pos = page.index('</section>', page.index(marker)) + len('</section>')
    card = (root / 'intro.html').read_text('utf-8')
    captions = (root / 'intro.vtt').read_text('utf-8').strip().split('\n\n')[1:]
    transcript = ' '.join(c.split('\n', 1)[1] for c in captions)
    card = card.replace('@text@', escape(transcript))
    tags = '<link rel="stylesheet" href="@css@"><script defer src="@js@"></script>'
    for ext in ('jpg', 'vtt', 'mp4', 'css', 'js'):
        data = (root / ('intro.' + ext)).read_bytes()
        name = 'brand/odc-intro-' + sha256(data).hexdigest()[:10] + '.' + ext
        if art.setdefault(name, data) != data:
            raise ValueError(name)
        card = card.replace('@' + ext + '@', '/' + name)
        tags = tags.replace('@' + ext + '@', '/' + name)
    return (page[:pos] + card + page[pos:]).replace('</head>', tags + '</head>', 1)
