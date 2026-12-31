"""Render the two private Grants pages from a current Careers export, without network access.

Usage: python -B -m intelligence.conduit.grants CAREERS_HTML NEW_DIRECTORY
"""
import hashlib
import html
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

from . import CARD, ORIGIN, ROOT, bar, head

DESK = '/grants.html'
GUIDE = '/grant-writing-library.html'
CSS = '/static/css/odc-grants.css'
JS = '/static/js/odc-grants.js'
SCOPE = {
    DESK: ('Funding opportunities', 'Explore eight funding notices, compare funding instruments and check sponsor criteria and dates.'),
    GUIDE: ('Grant writing library', 'Practice proposal planning with seven illustrated lessons and a fictional project worksheet.'),
}
e = html.escape

def native_shell(careers):
    """Validate the host shell and retain only its footer and footer stylesheet."""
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
    from .hub_navigation import footer_links
    footer, = [h for h in hooks if '/odc-footer.css?' in h]
    return dict(FOOTER=footer_links(tail), HOOKS=footer)


def sources(pairs):
    links = []
    for label, url in pairs:
        target = urlparse(url)
        if (target.scheme != 'https' or not target.hostname or target.username is not None
                or target.password is not None or any(c.isspace() for c in url)):
            raise ValueError('Expected an official HTTPS citation')
        links.append(f'<a href="{e(url)}" rel="noopener noreferrer" target="_blank">'
                     f'{e(label)} <span aria-hidden="true">↗</span></a>')
    return '<div class="gd-links">' + ''.join(links) + '</div>'


def notice(item):
    code, region, status, kind = (e(item[k]) for k in ('code', 'region', 'status', 'type'))
    visible = 'Rolling · short stage' if code == 'EIC' else status
    rows = ''.join(f'<div><dt>{label}</dt><dd>{e(item[key])}</dd></div>' for label, key in
                   [('Application window', 'window'), ('Funding terms', 'amount'), ('Scope and eligibility', 'scope')])
    return f"""<article class="gd-notice" data-status="{status}" data-geo="{region}" data-kind="{kind}" data-code="{code}">
<header><span class="gd-code">{code} / {region}</span><span class="gd-badge">{visible}</span></header>
<h3>{e(item['title'])}</h3>
<p class="gd-kind">{kind}</p>
<dl>{rows}</dl>
{sources(item['sources'])}
</article>"""


def filter_field(name, label, options):
    items = ''.join(f'<option>{e(v)}</option>' for v in options)
    return f'<label>{label}<select id="gd-{name}"><option value="">All</option>{items}</select></label>'


def desk(data, art):
    items = data['opportunities']
    instruments = ''.join(
        f'<article class="gd-instrument" tabindex="0" aria-labelledby="gd-i{i}">'
        f'{art[i]}<h3 id="gd-i{i}">{e(title)}</h3><p>{e(body)}</p></article>'
        for i, (title, body) in enumerate(data['instruments'], 1))
    return f"""<section class="gd-hero" aria-labelledby="gd-title">
<div><div class="gd-code">FUNDING DESK / 01</div>
<h1 id="gd-title">Funding <em>opportunities</em></h1>
<p>Check who can apply, what a program covers and when to act. Compare eight opportunities for training, research and infrastructure.</p>
<div class="gd-actions"><a class="gd-primary" href="#opportunities">Explore funding ↓</a><a href="{GUIDE}">Writing library →</a></div></div>
<figure class="gd-map" tabindex="0">{art[0]}</figure></section>
<section id="opportunities" aria-labelledby="gd-directory">
<div class="gd-code">01 / DIRECTORY</div><h2 id="gd-directory">Opportunity desk</h2>
<p class="gd-intro">Status reflects December 31, 2026. “Open at review” includes rolling intake and the EIC short proposal stage only. Confirm current dates, matching funds and eligibility in the sponsor’s notice.</p>
<fieldset class="gd-filters" disabled><legend>Filter the directory</legend>
<label>Keywords<input type="search" id="gd-search" placeholder="Try training or grid" maxlength="80" autocomplete="off" spellcheck="false"></label>
{filter_field('status', 'Status', ['Open at review', 'Open', 'Rolling', 'Upcoming', 'Closed', 'Unknown'])}
{filter_field('kind', 'Instrument', sorted(set(r['type'] for r in items)))}
{filter_field('geo', 'Geography', sorted(set(r['region'] for r in items)))}
<button type="button" id="gd-reset">Reset</button></fieldset>
<p class="gd-count" id="gd-count" role="status">8 of 8 opportunities</p>
<div class="gd-grid">{''.join(notice(r) for r in items)}</div>
</section>
<section id="instruments" aria-labelledby="gd-types"><div class="gd-code">02 / FUNDING TERMS</div>
<h2 id="gd-types">How the funding works</h2>
<p class="gd-intro">These six examples explain different ways funding can reach a project or learner. An individual notice can combine instruments.</p>
<div class="gd-types">{instruments}</div></section>
<aside class="gd-next"><h2>Planning a proposal?</h2><p>Practice with a fictional training project before drafting a proposal.</p>
<div class="gd-actions"><a class="gd-primary" href="{GUIDE}">Open writing library →</a><a href="/engineering.html">Engineering Brief</a><a href="/directory.html">Facility directory</a></div></aside>"""


def lesson(item, pos, art):
    return f"""<article id="{e(item['key'])}" class="gd-lesson" tabindex="0" aria-labelledby="gd-l{pos}">
<figure>{art}</figure>
<div><div class="gd-code">LESSON {pos:02} / 07</div><h2 id="gd-l{pos}">{e(item['title'])}</h2>
<p>{e(item['body'])}</p><p class="gd-example">{e(item['example'])}</p><p>{e(item['action'])}</p></div>
</article>"""


def guide(data, art):
    modules = data['modules']
    jumps = ''.join(f'<a href="#{e(m["key"])}"><b>{i:02}</b> {e(m["title"])}</a>'
                    for i, m in enumerate(modules, 1))
    lessons = ''.join(lesson(m, i, art[i + 6]) for i, m in enumerate(modules, 1))
    checks = ['Is each eligibility rule supported or marked unknown?',
              'Are baseline, target and evidence clearly separated?',
              'Do unit prices, totals and cost assumptions agree?',
              'Does each milestone have an owner and time for review?',
              'Have you checked the sponsor’s dates, attachments and terms?']
    rubric = ''.join(f'<label><input type="checkbox"><span>{e(s)}</span></label>' for s in checks)
    return f"""<section class="gd-hero gd-guide" aria-labelledby="gd-title">
<div><div class="gd-code">FUNDING DESK / 02</div><h1 id="gd-title">Grant writing <em>library</em></h1>
<p>Follow a fictional training project from the first eligibility check to the final report. Each lesson pairs a diagram with a question to work through.</p>
<div class="gd-actions"><a class="gd-primary" href="#fit">Start lesson one ↓</a><a href="#practice">Practice worksheet</a></div></div>
<nav class="gd-index" aria-label="Seven lessons">{jumps}</nav></section>
<section class="gd-lessons" aria-label="Grant writing lessons">{lessons}</section>
<section id="practice" aria-labelledby="gd-lab"><div class="gd-code">08 / FICTIONAL EXERCISE</div>
<h2 id="gd-lab">Practice worksheet</h2>
<p class="gd-intro">This exercise uses fictional quantities and prices. Change the sample class size to see how supply costs move. No personal details or application materials are needed.</p>
<div class="gd-work"><div><h3>Training budget</h3><p>Four training units at $500 each. One $40 kit per learner.</p>
<label for="gd-size">Fictional class size</label>
<select id="gd-size" disabled autocomplete="off"><option>10</option><option selected>20</option><option>30</option></select>
<dl class="gd-cost"><div><dt>Training</dt><dd>$2,000</dd></div><div><dt>Supply kits</dt><dd id="gd-kits">$800</dd></div>
<div><dt>Example total</dt><dd><output for="gd-size" id="gd-total">$2,800</output></dd></div></dl>
<p>On paper, identify one unresolved eligibility rule, a need, a measurable outcome and the evidence for each cost.</p></div>
<fieldset class="gd-rubric" autocomplete="off"><legend>Practice review</legend>
<p>This fictional checklist has no sponsor score. Selections stay on this page.</p>{rubric}</fieldset></div>
<div class="gd-actions" id="gd-worksheet-tools" hidden><button type="button" class="gd-primary" id="gd-print">Print guide and worksheet</button>
<button type="button" id="gd-clear">Reset exercise</button></div>
<noscript><p>The printed example uses 20 learners. Use the browser’s Print command to take the worksheet offline.</p></noscript></section>
<aside class="gd-next"><h2>Check the official process</h2>
{sources(data['guides'])}
<div class="gd-actions"><a href="{DESK}">Funding opportunities →</a><a href="/tools.html">Engineering tools</a><a href="/glossary.html">Technical glossary</a></div></aside>"""


def render(careers):
    data = json.loads(Path(__file__).with_suffix('.json').read_bytes())
    art = json.loads(Path(__file__).with_name('grants_art.json').read_bytes())
    if ([len(data[k]) for k in ('opportunities', 'instruments', 'modules')] != [8, 6, 7]
            or len(art) != 14 or len(set(art)) != 14 or data['reviewed'] != '2026-12-31'):
        raise ValueError('Review scope and source dates before updating the snapshot')
    template = Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    shell = native_shell(careers.decode('utf8'))
    files = {key: (ROOT / key[1:]).read_bytes() for key in (CSS, JS)}

    def version(key):
        return key + '?v=' + hashlib.sha256(files[key]).hexdigest()[:10]

    for path, (label, desc) in SCOPE.items():
        entries = ''.join(f'<a href="{href}"' + (' aria-current="page"' if path == href else '')
                          + '>' + name + '</a>' for href, name in [(DESK, 'Opportunities'), (GUIDE, 'Writing library')])
        values = dict(TITLE=e(label + ' | ODC Matrix'), DESCRIPTION=e(desc), URL=ORIGIN + path,
                      HEAD=head(path), NAV=bar(path, localized=True), STYLE=version(CSS), SCRIPT=version(JS), MENU=entries,
                      CONTENT=(desk if path == DESK else guide)(data, art), **shell)
        page = re.sub(r'@@([_A-Z]+)@@', lambda match: values[match[1]], template)
        if '@@' in page or page.count('<h1 ') != 1:
            raise ValueError('Incomplete Grants output')
        files[path] = page.encode('utf8')
    return files


def main(source, output):
    files = render(source.read_bytes())
    output.mkdir(exist_ok=False)
    for name, content in files.items():
        path = output / name[1:]
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('xb') as stream:
            stream.write(content)


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
