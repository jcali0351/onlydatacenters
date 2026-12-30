"""Shared CMS export and standalone page renderer for the public job board."""
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parent
CTA='<a class="btn dc-hero-secondary mx-careers" href="/jobs/">Careers</a>'
MENU='<a href="/jobs/">Careers</a>'

def navigation(page,name):
    if 'class="mx-links"' not in page:
        return page
    menu=MENU if name!='jobs/index.html' else MENU.replace('href=', 'aria-current="page" href=')
    page,n=re.subn(r'(<nav id="menu"[^>]*>\s*<a [^>]*href="index.html"[^>]*>.*?</a>)',
                   lambda m:m[1]+menu,page,count=1,flags=re.S)
    if n!=1:
        raise ValueError('Review menu in '+name)
    if name=='index.html':
        page,n=re.subn(r'(<div class="actions">(?:(?!</div>).)*?<a [^>]*href="studio/index.html"[^>]*>.*?</a>)',
                       lambda m:m[1]+' '+CTA,page,count=1,flags=re.S)
        if n!=1:
            raise ValueError('Review homepage buttons')
    return page

def build(page,art,key):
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
    art['brand/jobs/openings.json']=(ROOT/'openings.json').read_bytes()
    before=before.replace('</head>',f'<link rel="stylesheet" href="{css}">\n</head>')
    after=after.replace('</body>',f'<script defer src="{js}"></script>\n</body>')
    return before+(ROOT/'page.html').read_text(encoding='utf8')+after
