"""Offline profile examples. No route registration or change to existing vendor records."""
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
import json
import re

from .chip_gallery import COLUMNS, GROQ, JALAPENO, digest, external, metric

PROFILES = {
    'Groq': {
        'chip': 'GroqChip LPU v1',
        'title': 'Groq and the first GroqChip LPU',
        'deck': 'How Groq schedules inference in software and why on-chip memory changes the way to read bandwidth.',
        'heading': 'The compiler comes first',
        'body': 'Groq builds processors for running AI models. In its account of the first GroqChip, the team describes designing the compiler before laying out the processor. The compiler assigns operations to a schedule that can span several LPUs.',
        'detail': 'That choice moves decisions about timing into the software that prepares the model. A useful question for an inference operator is how often a change of model or input shape calls for a new schedule.',
        'question': 'What does 80 TB/s measure?',
        'answer': 'Groq describes SRAM on the processor itself. The bandwidth figure concerns how quickly that memory can move data. The catalog’s 230 MB measures how much it can hold. To compare this entry with a GPU, check which memory each figure covers and how much of the model fits there.',
        'source': GROQ,
        'cite': 'Groq on the LPU design · March 7, 2025',
        'note': 'The original catalog leaves this maker blank. Groq identifies its first-generation processor in the design account linked below.'
    },
    'OpenAI': {
        'chip': 'OpenAI Jalapeno',
        'title': 'OpenAI and the Jalapeño inference chip',
        'deck': 'What OpenAI and Broadcom reported about Jalapeño, from language model workloads to the first lab samples.',
        'heading': 'Sharing the design work',
        'body': 'OpenAI designed Jalapeño for serving language models. In the June 2026 announcement, OpenAI described shaping the architecture around the operations its models run frequently. Broadcom contributed silicon implementation and networking technology.',
        'detail': 'The distinction matters when reading a maker label. The catalog groups this processor under OpenAI. It identifies a design organization here. The record does not name a wafer foundry.',
        'question': 'What had the partners demonstrated?',
        'answer': 'At announcement, OpenAI reported engineering samples running model workloads in a lab. Final performance testing was still in progress. To evaluate a serving system, look for measured throughput, response time and energy per token on a specified model and workload.',
        'source': JALAPENO,
        'cite': 'OpenAI and Broadcom on Jalapeño · June 24, 2026',
        'note': 'The catalog has no release date for this entry. Its specifications are estimates from the dataset. The announcement documents the partnership and lab milestone.'
    }
}

def _reviewed():
    """Load only the dated, public-source editorial records for this offline build."""
    edition = json.loads(Path(__file__).with_name('chip_makers.json').read_bytes())
    additions = edition['profiles']
    if edition['reviewed'] != '2026-12-31' or len(additions) != 20 or set(additions) & set(PROFILES):
        raise ValueError('Review the profile set before replacing the two pilot pages')
    slugs = {'groq', 'openai'}
    for maker, item in additions.items():
        slug = item['slug']
        if not re.fullmatch(r'[a-z]+(?:-[a-z]+)*', slug) or slug in slugs or item['count'] < 1:
            raise ValueError(f'Check path and group size for {maker}')
        slugs.add(slug)
        if len({url for url, label in item['evidence'] if label}) != 2:
            raise ValueError(f'Two sources required for {maker}')
        for url, _ in item['evidence']:
            u = urlsplit(url)
            if (u.scheme != 'https' or not u.hostname or u.username is not None
                    or u.port is not None or u.hostname.endswith(('.local', 'slack.com'))
                    or re.search(r'[\s\\]|[?&](?:trk|utm_\w+|share|msockid|sc_channel)=', url, re.I)):
                raise ValueError(f'Review source for {maker}')
    return additions


ADDITIONS = _reviewed()
PROFILES.update(ADDITIONS)


def route(maker):
    info = PROFILES[maker]
    return '/chip-manufacturer-' + info.get('slug', maker.lower()) + '.html'


def link_examples(gallery, pages, reverse=False):
    """Insert only confirmed, self-canonical pages into existing maker cells."""
    for maker, info in PROFILES.items():
        path = route(maker)
        canonical = f'<link rel="canonical" href="https://odcmatrix.com{path}">'.encode()
        if pages.get(path, b'').count(canonical) != 1:
            raise ValueError(f'Missing or ambiguous profile for {maker}')
        label = escape(maker)
        old = f'<td class="cg-maker">{label}</td>'.encode()
        new = f'<td class="cg-maker"><a href="{path}">{label}</a></td>'.encode()
        before, after = (new, old) if reverse else (old, new)
        if gallery.count(before) != info.get('count', 1) or after in gallery:
            raise ValueError(f'Review the inventory for {maker}')
        gallery = gallery.replace(before, after)
    return gallery


def _family(info, maker, matches, image, name):
    """Keep editorial evidence separate from the unchanged catalog values."""
    label = escape(maker)
    n = len(matches)
    title = escape(info['title'])
    count = f'{n} catalog ' + ('entry' if n == 1 else 'entries')
    sources = '<br>'.join(external(url, escape(cite)) for url, cite in info['evidence'])
    index = []
    for chip in matches:
        anchor = escape(chip['id'])
        index.append(f'<a href="/chips.html#chip-{anchor}">{escape(chip["name"])} →</a>')
    inventory = ' &nbsp; '.join(index)
    return f'''<article class="band html-block" id="chip-profile"><div class="wrap">
<nav aria-label="Breadcrumb"><a href="/">ODC Matrix</a> / <a href="/chips.html">AI chips</a> / {label}</nav>
<div class="cp-feature"><div><p class="dc-kicker">{escape(info['role'])}</p><h1>{title}</h1>
<p>{escape(info['deck'])}</p><a href="#cp-list">Browse {count} ↓</a></div>
<figure><img width="480" height="288" src="{image}" alt="Conceptual drawing of {name}">
<figcaption>{name} · Conceptual illustration</figcaption></figure></div>
<div class="cp-columns"><div>
<h2>{escape(info['heading'])}</h2><p>{escape(info['body'])}</p>
<h2>{escape(info['question'])}</h2><p>{escape(info['answer'])}</p></div>
<aside><h2>Coverage and sources</h2><p>{escape(info['note'])}</p>
<p>{sources}</p><p>Reviewed <time datetime="2026-12-31">31 December 2026</time></p>
</aside></div>
<section id="cp-list" aria-labelledby="cp-group">
<p class="dc-kicker">Gallery label · {label}</p><h2 id="cp-group">{count}</h2>
<p>Open a record in the AI chips gallery to see its illustration and the values supplied by the dataset.</p>
<div class="cp-inventory">{inventory}</div>
<p>{external('https://epoch.ai/data','Epoch AI chip data')} · CC BY 4.0 · reformatted</p>
</section></div></article>'''


def profile(shell, maker, chips, css, gallery):
    """Read the reviewed native shell as a template. Do not publish this pilot."""
    if digest(shell) != 'fa7f445d4c37aade2d5ecc43edcfda4d547e9a85b0e9108ed3a1bc0041ccefda':
        raise ValueError('Recheck the current shell')
    info = PROFILES[maker]
    matches = [c for c in chips if c['maker'] == maker]
    featured = [c for c in matches if c['name'] == info['chip']]
    if len(matches) != info.get('count', 1) or len(featured) != 1:
        raise ValueError('Recheck the current inventory')
    c = featured[0]
    name = escape(c['name'])
    image = re.search(r'<img src="(/static/chips/'+re.escape(c['id'])+r'-[0-9a-f]{10}\.svg)"', gallery.decode())[1]
    title, deck = info['title'], info['deck']
    path = 'https://odcmatrix.com' + route(maker)
    raw = shell.decode()
    head, rest = raw.split('</head>')
    body, tail = rest.split('<main id="main">')
    footer = tail.split('</main>')[1]
    body = body.replace('href="/chips.html" aria-current="page"', 'href="/chips.html"')
    schema = re.search(r'<script type="application/ld\+json">(.*?)</script>', head, re.S)[1]
    graph = json.loads(schema)
    page, trail = graph['@graph']
    old = page['url']
    head = head.replace(page['description'], escape(deck)).replace(re.search(r'<title>(.*?)</title>', head)[1],escape(title)+' | ODC Matrix')
    page.update({'name': title, 'description':deck, 'url':path, '@id':path+'#page'})
    trail['itemListElement'].append({'@type':'ListItem', 'position':3, 'name':maker, 'item':path})
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', '', head, flags=re.S).replace(old, path)
    head += '<script type="application/ld+json">'+json.dumps(graph)+'</script>'
    head += f'<link rel="stylesheet" href="/static/css/odc-chip-profiles.css?v={digest(css)[:10]}">'
    if maker in ADDITIONS:
        if any(gallery.count(f'<tr id="chip-{r["id"]}">'.encode()) != 1 for r in matches):
            raise ValueError('Check all return anchors')
        article = _family(info, maker, matches, image, name)
        return f'{head}</head>{body}<main id="main">\n{article}</main>{footer}'.encode()
    cells = ''.join(f'<div><dt>{label}</dt><dd>{metric(c,k)}</dd></div>' for k,label in COLUMNS[2:])
    return f'''{head}</head>{body}<main id="main">
<article class="band html-block" id="chip-profile"><div class="wrap">
<nav aria-label="Breadcrumb"><a href="/">ODC Matrix</a> / <a href="/chips.html">AI chips</a> / {maker}</nav>
<div class="cp-feature"><div><p class="dc-kicker">Chip designer</p><h1>{title}</h1><p>{deck}</p></div>
<figure><img width="480" height="288" src="{image}" alt="Conceptual drawing of {name}"><figcaption>Illustration of {name} · schematic only</figcaption></figure></div>
<div class="cp-columns"><div>
<h2>{info['heading']}</h2><p>{info['body']}</p><p>{info['detail']}</p>
<h2>{info['question']}</h2><p>{info['answer']}</p>
<h2>Sources and coverage</h2><p>{info['note']}</p>
<p>{external(info['source'],info['cite'])}<br>{external('https://epoch.ai/data','Epoch AI chip data')} · CC BY 4.0 · reformatted</p></div>
<aside><p class="dc-kicker">Catalog entry · 1 of 1</p><h2>{name}</h2><dl>{cells}</dl>
<p>— indicates an unreported value.</p>
<a href="/chips.html#chip-{c['id']}">Compare this chip →</a></aside></div></div></article></main>{footer}'''.encode()
