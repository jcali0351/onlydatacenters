"""Shared CMS export and standalone page renderer for the public job board."""
from pathlib import Path
import re
import runpy

ROOT=Path(__file__).resolve().parent
CTA='<a class="btn dc-hero-secondary mx-careers" href="/jobs/">Careers</a>'
MENU='<a href="/jobs/">Careers</a>'

def navigation(page,name):
    if name=='index.html':
        page,n=re.subn(r'(<div class="actions">(?:(?!</div>).)*?<a [^>]*href="studio/index.html"[^>]*>.*?</a>)',
                       lambda m:m[1]+' '+CTA,page,count=1,flags=re.S)
        if n!=1:
            raise ValueError('Review homepage buttons')
    return page

def build(page,art,key):
    guide = runpy.run_path(str(ROOT/'guide.py'))
    style, roles = guide['roles']()
    result = _board(page, art, key)
    assets = {}
    for name in ('guide.css', 'guide.js'):
        path = 'brand/jobs/' + name
        art[path] = (ROOT/name).read_bytes()
        assets[name] = '/' + path + '?v=' + key(art[path])
    replacements = {
        '@@CAREER_GUIDE@@': roles,
        '@@EMPLOYER_LINKS@@': guide['employer_links'](art, key),
        '</head>': style + f'<link rel="stylesheet" href="{assets["guide.css"]}">\n</head>',
        '</body>': f'<script defer src="{assets["guide.js"]}"></script>\n</body>',
    }
    for marker, content in replacements.items():
        if result.count(marker) != 1:
            raise ValueError('Review Jobs template marker ' + marker)
        result = result.replace(marker, content)
    return result


def _board(page,art,key):
    title=re.search(r'<title>([^<]+)</title>',page)[1]
    desc=re.search(r'<meta name="description" content="([^"]+)"',page)[1]
    page=page.replace(title,'Data center jobs and careers | ODC Matrix')
    page=page.replace(desc,'Search data center operations, power, construction, commissioning, cooling and network jobs. Apply directly with each employer.')
    page=page.replace('https://odcmatrix.com/calculators.html','https://odcmatrix.com/jobs/')
    page=page.replace('"name": "Data center calculators"','"name": "Data center jobs"')
    before,rest=page.split('<main id="main">',1)
    after=rest.split('</main>',1)[1]
    before=before.replace('<head>','<head><base href="/">').replace('href="#main"','href="/jobs/#main"')
    def asset(name):
        path='brand/jobs/'+name
        art[path]=(ROOT/name).read_bytes()
        return '/'+path+'?v='+key(art[path])
    css=asset('jobs.css')
    js=asset('jobs.js')
    hero_js=asset('jobs-video-hero.js')
    film=asset('odc-ai-factory-hero.mp4')
    poster=asset('odc-ai-factory-hero.webp')
    art['brand/jobs/openings.json']=(ROOT/'openings.json').read_bytes()
    before=before.replace('</head>',f'<link rel="stylesheet" href="{css}">\n</head>')
    after=after.replace('</body>',f'<script defer src="{js}"></script>\n<script defer src="{hero_js}"></script>\n</body>')
    markup=(ROOT/'page.html').read_text(encoding='utf8')
    if markup.count('@@CB_FILM_POSTER@@')!=1 or markup.count('@@CB_FILM_SOURCE@@')!=1:
        raise ValueError('Review jobs background film placeholders')
    markup=markup.replace('@@CB_FILM_POSTER@@',poster).replace('@@CB_FILM_SOURCE@@',film)
    return before+markup+after
