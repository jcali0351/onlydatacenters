"""Render one private static quantum learning page using the current site shell, offline."""
from collections import Counter
import hashlib
import html
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

from . import ORIGIN, ROOT, bus, head

PAGE = '/quantum.html'
CSS = '/static/css/odc-quantum.css'
JS = '/static/js/odc-quantum.js'
e = html.escape
def native_shell(careers):
    """Use only the original navigation, Community hooks and footer. Keep the learning channel active."""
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
    channel, name = bus('/learn-chips.html')
    if (channel, name) != ('05', 'Studio & Field'):
        raise ValueError('Review the learning channel')
    nav = nav.replace(active, '<a href="/careers.html">')
    return dict(NAV=nav, FOOTER=tail, HOOKS='\n'.join(hooks))


def citation(url, label, organization=None):
    dest = urlparse(url)
    if (dest.scheme != 'https' or not dest.hostname or dest.username is not None
            or dest.password is not None or any(x.isspace() for x in url)):
        raise ValueError('Expected an official HTTPS URL')
    context = f' aria-label="{e(label)} source for {e(organization)}"' if organization else ''
    return (f'<a{context} href="{e(url)}" target="_blank" rel="noopener noreferrer">'
            f'{e(label)} <span aria-hidden="true">↗</span></a>')


def record(row):
    fields = {k:e(v) for k,v in row.items()}
    tags = ' '.join(f'data-{k}="{fields[k]}"' for k in ('kind','region','stage','model','focus','name'))
    return f"""<article class="qh-record" {tags} id="{fields['id']}" aria-labelledby="co-{fields['id']}">
<div class="qh-name"><span class="qh-code">{fields['kind']}</span>
<h3 id="co-{fields['id']}">{fields['name']}</h3><small>{fields['place']} · {fields['region']}</small></div>
<div class="qh-entry"><strong>{fields['example']}</strong><p>{fields['summary']}</p>
<div class="qh-tags"><span>{fields['focus']}</span><span>{fields['model']}</span><span>{fields['stage']}</span></div></div>
<div class="qh-proof">{citation(row['url'],row['evidence'],row['name'])}</div></article>"""


def render(careers):
    issue = json.loads(Path(__file__).with_suffix('.json').read_bytes())
    art = json.loads(Path(__file__).with_name('quantum_art.json').read_bytes())
    rows = issue['records']
    if (issue['reviewed'] != '2026-12-31' or len(rows) != 47 or len(art) != 4
            or any(len({r[key] for r in rows}) != 47 for key in ('id','name','url'))
            or any(not re.fullmatch('[a-z0-9-]+', r['id']) for r in rows)
            or Counter(r['kind'] for r in rows) != {'Hardware':24,'Cloud & software':5,
                                                     'Research':9,'Enabling technology':9}):
        raise ValueError('Check this edition before changing scope')
    parts = []
    for key, label in [('kind','Role'),('focus','Technology'),('stage','Example type'),
                       ('region','Region'),('model','Approach')]:
        opts = ''.join(f'<option>{e(v)}</option>' for v in sorted({r[key] for r in rows}))
        parts.append(f'<label>{label}<select id="qh-{key}" data-filter="{key}">'
                     f'<option value="">All</option>{opts}</select></label>')
    terms = ''.join(f'<div><dt>{e(name)}</dt><dd>{e(note)}</dd></div>' for name,note in issue['terms'])
    topics = ''.join(f'<div><dt>{e(name)}</dt><dd>{e(note)}</dd></div>' for name,note in issue['approaches'])
    refs = ''.join(citation(url, title+' · '+org) for title,org,url in issue['references'])
    gaps = ''.join(f'<li>{e(note)}</li>' for note in issue['gaps'])
    labels = ['Cooling and water', 'Power and the grid', 'AI chips', 'AI chips explained',
              'Compute ownership', 'Calculators', 'Glossary', 'Data center directory']
    related = ''.join(f'<a href="{e(url)}">{e(label)}</a>' for url,label in zip(issue['related'],labels,strict=True))
    assets = {name: (ROOT / name[1:]).read_bytes() for name in (CSS, JS)}

    def version(key):
        return key + '?v=' + hashlib.sha256(assets[key]).hexdigest()[:10]

    values = dict(URL=ORIGIN + PAGE, HEAD=head(PAGE), STYLE=version(CSS), SCRIPT=version(JS),
                  THERMAL=art[0], ERROR=art[1], HYBRID=art[2], MAP=art[3], SOURCES=refs, TERMS=terms,
                  TOPICS=topics, RECORDS=''.join(record(r) for r in rows), FILTERS=''.join(parts),
                  GAPS=gaps, RELATED=related, **native_shell(careers.decode('utf8')))
    template = Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    page = re.sub(r'@@([A-Z]+)@@', lambda m: values[m[1]], template)
    if '@@' in page or page.count('<h1') != 1 or page.count('<article ') != 47:
        raise ValueError('Incomplete quantum guide')
    return {PAGE:page.encode(), **assets}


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
