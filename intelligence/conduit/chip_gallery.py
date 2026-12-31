"""Render just the static Chips mount, without rebuilding the shared AI bundle."""
from datetime import date
from hashlib import sha256
from html import escape as esc
import json
import math
from pathlib import Path
import re
from urllib.parse import urlsplit

from .chip_art import draw, key

MOUNT = b'<div class="ai-chips"></div>'
START, END = b'<!--chip-index:start-->', b'<!--chip-index:end-->'
CATALOG = '131ad61b3756c768d752ace10f95e68bad91461fbee3ee965fb90c096020ad97'
GROQ = 'https://groq.com/blog/the-groq-lpu-explained'
JALAPENO = 'https://openai.com/index/openai-broadcom-jalapeno-inference-chip/'
COLUMNS = [('name', 'Chip'), ('maker', 'Maker'), ('date', 'Released'), ('bf16', '16-bit TFLOP/s'),
           ('fp8', '8-bit TFLOP/s'), ('memory', 'Memory'), ('bandwidth', 'Bandwidth'),
           ('tdp', 'Power'), ('nm', 'Process'), ('price', 'Launch price')]


def digest(b):
    return sha256(b).hexdigest()


def catalog(raw, script):
    """Require review when the underlying feed or system associations change."""
    if digest(raw) != CATALOG:
        raise ValueError('Review new chip records, units and public references before rendering')
    data = json.loads(raw)
    systems = json.loads(re.search(r'function chipsPage\(host\).*?const systems = (\{.*?\});', script, re.S)[1])
    if len(systems) != 14 or any(not re.fullmatch('[a-z0-9-]+', k) for k in systems.values()):
        raise ValueError('Review equipment links')
    chips = []
    for row in data['rows']:
        c = dict(zip(data['cols'], row, strict=True))
        if c['name'] == 'GroqChip LPU v1' and not c['maker']:
            c['maker'] = 'Groq'
        if c['name'] == 'OpenAI Jalapeno':
            c['link'] = JALAPENO
        if not c['maker']:
            raise ValueError('Unknown maker')
        if c['link']:
            p = urlsplit(c['link'])
            if p.scheme != 'https' or not p.hostname or p.username or 'slack' in p.hostname:
                raise ValueError('Expected public reference')
        c['system'] = systems.get(c['name'])
        c['id'] = key(c['name'])
        chips.append(c)
    if len({c['id'] for c in chips}) != len(chips) or set(systems) - {c['name'] for c in chips}:
        raise ValueError('Identity mismatch')
    return sorted(chips, key=lambda c: c['date'], reverse=True)


def number(n):
    return f'{n:,.6f}'.rstrip('0').rstrip('.') if n else '0'


def metric(c, k):
    v = c[k]
    if v is None or v == '':
        return '—'
    if k == 'date':
        return v
    if k == 'price':
        return '$' + number(v)
    if k in ('bf16', 'fp8'):
        return number(v / 1e12)
    if k == 'memory':
        return (number(v / 1e6)+' MB' if v < 1e9 else number(v / 1e9)+' GB') + (
            ' LPDDR5' if re.match('Meta MTIA v[12] ', c['name']) else '')
    if k == 'bandwidth':
        return number(v / 1e9)+' GB/s' if v < 1e12 else number(v / 1e12)+' TB/s'
    return number(v) + (' W' if k == 'tdp' else ' nm')


def external(url, label):
    return f'<a href="{esc(url)}" rel="nofollow noopener" target="_blank">{label}</a>'


def card(c, art):
    name, maker, kind = map(esc, (c['name'], c['maker'], c['type']))
    more = f'<a class="odc-system-link" href="/tech/hardware/{c["system"]}">View system ↗</a>' if c['system'] else ''
    title = external(c['link'], name) if c['link'] else name
    # One copy of each field in the document serves both the grid and the comparison table.
    cells = ''.join(f'<td data-field="{k}" data-value="{c[k] if c[k] is not None else ""}">'
                    f'<span aria-hidden="true">{label}</span><b>{metric(c, k)}</b></td>' for k, label in COLUMNS[2:])
    return (f'<tr id="chip-{c["id"]}"><th scope="row">'
            f'<a class="cg-art" href="{art}" aria-label="Inspect {name} illustration">'
            f'<img src="{art}" width="480" height="288" alt="Conceptual illustration of {name}" loading="lazy" decoding="async">'
            f'<span aria-hidden="true">{kind or "CHIP"}</span><i aria-hidden="true"></i></a>'
            f'<strong>{title}</strong>{more}</th><td class="cg-maker">{maker}</td>{cells}</tr>')


def trend(chips):
    pts = [c for c in chips if c['date'] and c['bf16']]
    years = [int(c['date'][:4]) for c in pts]
    lo, hi = min(years), max(years) + 1
    log = [math.log10(c['bf16']) for c in pts]
    low, high = math.floor(min(log)), math.ceil(max(log))
    colors = ['#76b900', '#ff786c', '#4eaeff', '#feb451', '#c28bff', '#3fdacb', '#fe92c8', '#9cb8ce']
    palette = dict(zip(['NVIDIA', 'AMD', 'Google', 'Amazon AWS', 'Intel', 'Meta', 'Huawei', 'Other'], colors))
    x = lambda t: round(65 + (t-lo) * 886/(hi-lo), 2)
    y = lambda v: round(25 + (high-v)*276/(high-low), 2)
    ticks = ''.join(f'<path d="M65 {y(v)}h886" stroke="#6689a2" stroke-opacity=".35"/>'
                    f'<text x="56" y="{y(v)+5}" text-anchor="end">10<tspan dy="-6" font-size="10">{v}</tspan></text>'
                    for v in range(low, high+1))
    ticks += ''.join(f'<text x="{x(t)}" y="333" text-anchor="middle">{t}</text>' for t in range(lo, hi+1, 2))
    dots = []
    for c, v in zip(pts, log):
        d = date.fromisoformat(c['date'])
        xx = x(d.year + (d.month-.5)/12 + (d.day-15)/365)
        label = ' · '.join([c['name'], c['maker'], c['date'], metric(c,'bf16')+' TFLOP/s',
                            metric(c,'memory'), metric(c,'tdp')])
        dots.append(f'<circle cx="{xx}" cy="{y(v)}" r="5.5" fill="{palette.get(c["maker"], palette["Other"])}">'
                    f'<title>{esc(label)}</title></circle>')
    legend = ''.join(f'<span><svg width="11" height="11" aria-hidden="true"><circle cx="5" cy="5" r="5" fill="{color}"/></svg> {k}</span>'
                     for k, color in palette.items())
    samples = [next(c for c in pts if c['name']=='NVIDIA H100 SXM5 80GB'),
               max((c for c in pts if c['maker']=='NVIDIA'), key=lambda c:c['bf16'])]
    examples = ' · '.join(f'{esc(c["name"])} {metric(c,"bf16")} TFLOP/s' for c in samples)
    return (f'<details class="cg-trend"><summary>16-bit performance over time <small>{len(pts)} dated results</small></summary>'
            f'<p>16-bit FLOP/s on a logarithmic scale. Each dot needs a release date and a reported value. '
            f'The chart always shows the full dataset. {examples}.</p>'
            f'<div class="cg-plot" tabindex="0" role="region" aria-label="Performance chart, scroll horizontally on narrow screens">'
            f'<svg viewBox="0 0 980 350" role="img" aria-label="16-bit performance by release year, values in the catalog below">'
            f'{ticks}{"".join(dots)}</svg></div><div class="cg-legend">{legend}</div>'
            '<p class="cg-tip">Point to a dot for its chip, date, speed, memory and power.</p></details>')


def render(chips, emit):
    makers = sorted({c['maker'] for c in chips})
    options = ''.join(f'<option>{esc(m)}</option>' for m in makers)
    sort = ''.join(f'<option value="{k}"{" selected" if k=="date" else ""}>{label}</option>' for k,label in COLUMNS)
    headings = ''.join(f'<th scope="col"><button type="button" data-sort="{k}">{label}</button></th>' for k,label in COLUMNS)
    rows = []
    for c in chips:
        svg = draw(c)
        url = '/static/chips/' + c['id'] + '-' + digest(svg)[:10] + '.svg'
        emit(url, svg)
        rows.append(card(c, url))
    return f'''<section id="chip-gallery" aria-labelledby="cg-title">
<div class="cg-head"><h2 id="cg-title">Chip explorer</h2><span>{len(chips)} chips · {len(makers)} makers</span></div>
<p>Open a chip to inspect its layers. These illustrations are conceptual. Actual layouts and component counts vary.</p>
{trend(chips)}
<div class="cg-tools" hidden>
<label>Search chips<input type="search" id="cg-find" placeholder="Name, maker or type" autocomplete="off"></label>
<label>Maker<select id="cg-filter"><option value="">All makers</option>{options}</select></label>
<label>Sort by<select id="cg-sort">{sort}</select></label>
<button type="button" id="cg-order" aria-label="Sort ascending">↓</button>
<button type="button" id="cg-switch" aria-pressed="false">Table view</button>
</div>
<div class="cg-match" hidden><output id="cg-count"></output><button type="button" id="cg-reset">Reset</button></div>
<div class="cg-scroll"><table aria-label="AI chip specifications"><thead><tr>{headings}</tr></thead>
<tbody>{"".join(rows)}</tbody></table></div>
<div class="cg-notes"><p>— means the catalog has no value. A system link opens equipment that uses that chip.
MTIA capacity and bandwidth refer to the off-chip LPDDR5 configurations in {external('https://ai.meta.com/blog/next-generation-meta-training-inference-accelerator-AI-MTIA/', 'Meta’s 2024 comparison')}.</p>
<p>Data from {external('https://epoch.ai/data', 'Epoch AI')} under CC BY 4.0. Estimates carry uncertainty. Values are reformatted here.
The maker for GroqChip LPU v1 follows {external(GROQ, 'Groq’s LPU overview')}. The {external(JALAPENO, 'OpenAI announcement')}
identifies the chip and its design partners. It does not validate every catalog estimate.</p></div>
<dialog aria-labelledby="cg-name" id="cg-dialog"><form method="dialog"><button aria-label="Close illustration">×</button></form>
<div class="cg-stage"><svg viewBox="0 -82 480 432" role="img" aria-label="Conceptual assembly, illustration layers only">
<path d="M205 17V197M68 107V266M412 99V248M260 174V331" stroke="#70cfff" stroke-dasharray="3 7" fill="none"/>
<use></use><use></use><use></use>
<g class="cg-callouts" aria-hidden="true" fill="#c9f0ff">
<path d="M102 0h27l49 36M392 89h-22l-44 34M87 255h24l29-27" stroke="#7cdeff" stroke-width="1.4" fill="none"/>
<circle cx="178" cy="36" r="3"/><circle cx="326" cy="123" r="3"/><circle cx="140" cy="228" r="3"/>
<text x="18" y="5">Silicon</text><text x="395" y="94">Carrier</text><text x="18" y="261">Board</text></g></svg>
<button type="button" id="cg-layers">Assemble layers</button></div>
<div class="cg-spec"><small>CONCEPTUAL SCHEMATIC</small><h3 id="cg-name"></h3><p></p><dl></dl>
<p>Conceptual layers show silicon above a carrier and board. Shapes and spacing are illustrative.</p></div></dialog></section>'''.encode()


# The site renderer wraps this exact pair, then puts a photo figure after
# the lead. Do not create either native mount or move the lead into it.
TITLE = '<p class="dc-kicker">The AI hub · Data</p><h1>AI chips</h1>'.encode()
SLOT = b'<div class="cg-title">' + TITLE + b'</div>'
FILM = b'<figure class="odc-film" data-film="silicon">'
RESERVE = (b'<div class="cg-pending">'
           b'<div><span>NVIDIA H100 PCIe<small>Conceptual illustration</small></span></div>'
           b'<div><span>Google TPU v4<small>Conceptual illustration</small></span></div></div>')


def enhance(original, raw, script, css, js, emit):
    if original.count(MOUNT) != 1 or START in original or END in original or (
            b'<link rel="canonical" href="https://odcmatrix.com/chips.html">' not in original
            or original.count(b'</head>') != 1 or b'id="chip-gallery"' in original):
        raise ValueError('Unrecognized or already transformed Chips page')
    if (original.count(TITLE) != 1
            or original.count(TITLE + b'<p class="dc-lead">') != 1
            or original.count(b'</p>' + FILM) != 1 or original.count(FILM) != 1
            or SLOT in original or RESERVE in original
            or not original.index(TITLE) < original.index(FILM) < original.index(MOUNT)):
        raise ValueError('Unexpected Chips title, lead or film')
    original = original.replace(TITLE, SLOT).replace(FILM, RESERVE + FILM)
    body = render(catalog(raw, script), emit)
    refs = (f'<link rel="stylesheet" href="/static/css/odc-chip-gallery.css?v={digest(css)[:10]}">'
            f'<script defer src="/static/js/odc-chip-gallery.js?v={digest(js)[:10]}"></script>').encode()
    return original.replace(MOUNT, START+body+END).replace(b'</head>', START+refs+END+b'</head>')


def restore(page):
    if page.count(START) != 2 or page.count(END) != 2:
        raise ValueError('Unexpected chip boundaries')
    if page.count(SLOT) != 1 or page.count(RESERVE + FILM) != 1:
        raise ValueError('Unexpected Chips layout boundaries')
    page = page.replace(SLOT, TITLE).replace(RESERVE + FILM, FILM)
    before, head, content = page.split(START)
    return before + head.split(END, 1)[1] + MOUNT + content.split(END, 1)[1]
