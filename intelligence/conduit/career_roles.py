"""Render the Careers role explorer in an existing Careers document, in memory."""
import re

CANONICAL = '<link rel="canonical" href="https://odcmatrix.com/careers.html">'
HERO = '<script defer src="/static/careers/hero.js"></script>\n'
ASSETS = """<link rel="stylesheet" href="/static/careers/roles.css?v=d5939c5d46">
<script defer src="/static/careers/roles.js?v=f6183c929d"></script>
"""
START = '<section id="odc-career-explorer" aria-labelledby="career-roles">'
SPRITE = '/static/svg/odc-career-role-diagrams.svg?v=1d3b98801a'
SECTION = re.compile(
    r'<h2(?: id="career-roles")?>The jobs</h2><div class="dc-jobs">(.*?)</div>'
    r'(?=<h2>What it is like</h2>)', re.S)
ARTICLE = re.compile(r'<article>(<h3>([^<]+)</h3>.*?)</article>', re.S)
GROUPS = {'facilities': 'Facilities &amp; power', 'systems': 'IT &amp; network', 'site': 'Build &amp; access'}
ROLES = {
    'Critical facilities technician': ('facilities', 'critical-facilities'),
    'High-voltage electrician': ('facilities', 'high-voltage-electrician'),
    'HVAC and chiller specialist': ('facilities', 'hvac-chiller'),
    'Fiber splicer and cabling technician': ('systems', 'fiber-cabling'),
    'Network operations engineer': ('systems', 'network-operations'),
    'Data center technician': ('systems', 'data-center-technician'),
    'Construction trades': ('site', 'construction-trades'),
    'Security officer': ('site', 'security-officer'),
}


def _render(contents):
    # Keep the original body of every article, including the publisher's exact BLS links.
    entries = list(ARTICLE.finditer(contents))
    if (len(entries) != len(ROLES) or {m[2] for m in entries} != ROLES.keys()
            or ''.join(m[0] for m in entries) != contents):
        raise ValueError('Review changed Careers roles or additional content before assigning diagrams')
    buttons = []
    for key, title in {'all': 'All roles', **GROUPS}.items():
        pressed = 'true' if key == 'all' else 'false'
        buttons.append(f'      <button type="button" class="role-filter" data-role-filter="{key}" '
                       f'aria-pressed="{pressed}" aria-controls="odc-career-grid">{title}</button>')
    cards = []
    for n, entry in enumerate(entries, 1):
        group, diagram = ROLES[entry[2]]
        cards.append(f"""    <article class="role-card" data-role-group="{group}">
      <div class="role-card-header"><span class="role-number" aria-hidden="true">{n:02}</span><span class="role-category">{GROUPS[group]}</span></div>
      <div class="role-illustration" aria-hidden="true"><svg viewBox="0 0 320 180" focusable="false" aria-hidden="true"><use href="{SPRITE}#role-{diagram}"/></svg></div>
      {entry[1]}
    </article>""")
    return '\n'.join([START, """  <div class="role-intro">
    <div><span class="role-kicker">Field guide / Career pathways</span>
      <h2 id="career-roles">The jobs</h2>
      <p class="role-description">Explore the work behind data centers and the pathways into each role.</p>
    </div>
    <a class="role-jobs-link" href="/jobs/">View open jobs <span aria-hidden="true">↗</span></a>
  </div>
  <div class="role-controls" hidden>
    <div class="role-filters" role="group" aria-label="Filter careers by area">""",
                      *buttons, """    </div>
    <p class="role-status" role="status" aria-live="polite">8 of 8 roles</p>
  </div>
  <div id="odc-career-grid" class="role-grid">""",
                      *cards, '  </div>', '</section>', ''])


def enhance(page):
    """Return the web-only enhancement without rebuilding the surrounding page."""
    if any(page.count(key) != 1 for key in (CANONICAL, '</head>', '<main id="main">', '</main>')):
        raise ValueError('Expected the Careers page')
    if 'odc-career-explorer' in page or '/static/careers/roles.' in page:
        if (page.count(START) == page.count(ASSETS) == 1 and page.count('/static/careers/roles.') == 2
                and page.count('class="role-card"') == len(ROLES) and not SECTION.search(page)
                and all(page.count(f'{SPRITE}#role-{s}"') == 1 for _, s in ROLES.values())):
            return page
        raise ValueError('Partial or duplicated Careers explorer')
    matches = list(SECTION.finditer(page, page.index('<main id="main">'), page.index('</main>')))
    if len(matches) != 1 or page.count(HERO) > 1 or page.count('class="dc-jobs"') != 1:
        raise ValueError('Unexpected Careers section')
    match = matches[0]
    # Live has the technician hero. The basic CMS template uses a plain heading.
    at = page.index(HERO) + len(HERO) if HERO in page else page.index('</head>')
    if not page.index(CANONICAL) < at <= page.index('</head>') < match.start():
        raise ValueError('Unexpected Careers asset placement')
    return page[:at] + ASSETS + page[at:match.start()] + _render(match[1]) + page[match.end():]
