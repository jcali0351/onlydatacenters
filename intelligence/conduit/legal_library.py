"""Render one private static Legal Library page using the current site shell, offline."""
from collections import Counter
import hashlib
import html
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

from . import ORIGIN, ROOT, bus, head

PAGE = '/legal/library.html'
CSS = '/static/css/odc-legal-library.css'
JS = '/static/js/odc-legal-library.js'
TOPICS = {
    'planning': ('Land use & approvals', 'Zoning, consent and environmental review'),
    'building': ('Construction & codes', 'Building permits and adopted editions'),
    'energy': ('Power & connections', 'Tariffs, grid service and reporting'),
    'water': ('Water & environment', 'Discharges and air permits'),
    'privacy': ('Information & security', 'Privacy and service provider duties'),
    'safety': ('Safety & accessibility', 'Workers and accessible design'),
    'commercial': ('Procurement & incentives', 'Contracts, awards and tax rules'),
}
e = html.escape


def native_shell(careers):
    """Use only the original navigation, Community hooks and footer. Select Charter in this page only."""
    start = '<body class="style-bold">'
    end = '<main id="main">'
    footer = '<footer class="bottom tc-footer odc-premium-footer">'
    active = '<a href="/careers.html" aria-current="page">'
    for token in (f'<link rel="canonical" href="{ORIGIN}/careers.html">', start, end, footer, '</footer>'):
        if careers.count(token) != 1:
            raise ValueError('Current native Careers export required')
    nav = careers.split(start)[1].split(end)[0]
    tail = footer + careers.split(footer)[1].split('</footer>')[0] + '</footer>'
    if (nav.count(active) != 1 or nav.count('id="odc-busbar"') != 1
            or nav.count('id="odc-community-panel"') != 1 or '<script' in nav + tail
            or '<main' in nav or '<main' in tail):
        raise ValueError('Unexpected navigation or footer')
    hooks = re.findall(r'<link rel="stylesheet" href="/static/css/odc-(?:footer|community)\.css\?v=[a-z0-9]+">|'
                       r'<script defer src="/static/js/odc-community\.js\?v=[a-z0-9]+"></script>',
                       careers.split(start)[0])
    if len(hooks) != 3 or len(set(hooks)) != 3:
        raise ValueError('Review Community navigation assets')
    channel, name = bus('/legal/covenants')
    if (channel, name) != ('04', 'Charter'):
        raise ValueError('Review the Charter channel')
    nav = nav.replace(active, '<a href="/careers.html">')
    for before, after, count in [
        ('data-bus="05"', 'data-bus="04"', 1),
        ('data-channel="05" data-active="true"', 'data-channel="05"', 2),
        ('data-channel="04" popovertarget=', 'data-channel="04" data-active="true" popovertarget=', 2),
        ('// 05</i> <span>Studio &amp; Field</span>', '// 04</i> <span>Charter</span>', 1),
        ('popovertarget="odc-bay-05" aria-controls="odc-bay-05" data-sector',
         'popovertarget="odc-bay-04" aria-controls="odc-bay-04" data-sector', 1),
    ]:
        if nav.count(before) != count:
            raise ValueError('Review current switchboard structure')
        nav = nav.replace(before, after)
    # The original footer is relative to a root-level page. Keep same-page fragments local.
    tail = re.sub(r'((?:src|href)=")(?=[a-z0-9_.-]+(?:/|\.html))', r'\1/', tail)
    return dict(NAV=nav, FOOTER=tail, HOOKS='\n'.join(hooks))


def citation(url, label):
    dest = urlparse(url)
    if (dest.scheme != 'https' or not dest.hostname or dest.username is not None
            or dest.password is not None or any(x.isspace() for x in url)):
        raise ValueError('Expected an official HTTPS URL')
    return (f'<a href="{e(url)}" target="_blank" rel="noopener noreferrer">'
            f'{e(label)} <span aria-hidden="true">↗</span></a>')


def record(row, icon):
    uid = row['id']
    current = {key: e(v) for key, v in row.items() if isinstance(v, str)}
    sources = citation(row['url'], 'Official source') + ''.join(citation(u, label) for label, u in row['other'])
    checks = ''.join(f'<li>{e(q)}</li>' for q in row['checks'])
    facts = ''.join(f'<div><dt>{label}</dt><dd>{current[key]}</dd></div>' for key, label in
                    [('authority', 'Authority'), ('version', 'Edition and dates'), ('scope', 'Limits')])
    return f"""<article class="ll-record" id="{uid}" aria-labelledby="name-{uid}"
 data-region="{current['region']}" data-topic="{current['topic']}" data-kind="{current['type']}"
 data-place="{current['jurisdiction']}" data-review="{current['confidence']}">
<header>{icon}<span class="ll-place">{current['jurisdiction']}</span><span class="ll-tag">{current['type']}</span></header>
<h3 id="name-{uid}">{current['title']}</h3>
<div class="ll-state">{current['status']}</div>
<p class="ll-summary">{current['summary']}</p>
<dl>{facts}</dl>
<details><summary>Research checks</summary><ul>{checks}</ul></details>
<div class="ll-meta">Checked <time datetime="{current['checked']}">31 Dec 2026</time> · Evidence <b>{current['confidence']}</b></div>
<div class="ll-links">{sources}</div>
<div class="ll-tools"><a href="#{uid}" aria-label="Permalink to {current['title']}">Permalink</a>
<button type="button" class="ll-pick" aria-pressed="false" aria-label="Compare {current['title']}" hidden>Compare</button></div>
</article>"""


def select(label, key, options):
    items = ''.join(f'<option value="{e(k)}">{e(v)}</option>' for k, v in options)
    return f'<label>{label}<select id="ll-{key}"><option value="">All</option>{items}</select></label>'


def render(careers):
    records = json.loads(Path(__file__).with_suffix('.json').read_bytes())
    art = json.loads(Path(__file__).with_name('legal_library_art.json').read_bytes())
    groups = Counter(item['region'] for item in records)
    if (len(records) != 32 or len(set(x['id'] for x in records)) != 32 or len(groups) != 5
            or set(x['topic'] for x in records) != set(TOPICS) or len(art) != 8 or len(set(art)) != 8
            or any(not re.fullmatch('[a-z0-9-]+', x['id']) or x['checked'] != '2026-12-31'
                   or x['confidence'] not in ('Direct', 'Qualified', 'Limited') for x in records)):
        raise ValueError('Review the dated edition before changing its scope')
    tiles, sections = [], []
    for i, (key, (name, note)) in enumerate(TOPICS.items(), 1):
        rows = [x for x in records if x['topic'] == key]
        tiles.append(f'<a href="#topic-{key}"><span>{art[i]}<b>{len(rows):02}</b></span>'
                     f'<strong>{e(name)}</strong><small>{e(note)}</small></a>')
        cards = ''.join(record(row, art[i]) for row in rows)
        sections.append(f'<section class="ll-group" id="topic-{key}" aria-labelledby="head-{key}">'
                        f'<h2 id="head-{key}">{art[i]}{e(name)}</h2><div class="ll-grid">{cards}</div></section>')
    selectors = select('Subject', 'topic', [(k, topic[0]) for k, topic in TOPICS.items()])
    for key, label, name in [('region', 'Coverage group', 'region'), ('jurisdiction', 'Jurisdiction', 'place'),
                             ('type', 'Instrument', 'kind'), ('confidence', 'Evidence', 'review')]:
        selectors += select(label, name, [(k, k) for k in sorted(set(r[key] for r in records))])
    coverage = ''.join(f'<div><dt>{e(k)}</dt><dd>{v:02}</dd></div>' for k, v in sorted(groups.items()))
    assets = {name: (ROOT / name[1:]).read_bytes() for name in (CSS, JS)}

    def version(key):
        return key + '?v=' + hashlib.sha256(assets[key]).hexdigest()[:10]

    values = dict(URL=ORIGIN + PAGE, HEAD=head(PAGE), STYLE=version(CSS), SCRIPT=version(JS), MAP=art[0],
                  TILES=''.join(tiles), SECTIONS=''.join(sections), FILTERS=selectors, COVERAGE=coverage,
                  **native_shell(careers.decode('utf8')))
    template = Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    page = re.sub(r'@@([A-Z]+)@@', lambda m: values[m[1]], template)
    if '@@' in page or page.count('<h1') != 1 or page.count('<article ') != 32:
        raise ValueError('Incomplete library')
    return {PAGE: page.encode(), **assets}


def main(source, output):
    result = render(source.read_bytes())
    output.mkdir(exist_ok=False)
    for name, data in result.items():
        path = output / name[1:]
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('xb') as f:
            f.write(data)


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
