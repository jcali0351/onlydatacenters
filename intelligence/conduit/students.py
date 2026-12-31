"""Private Student Hub. Render from a current native Careers export, with no network.

Usage: python -B -m intelligence.conduit.students CAREERS_HTML NEW_DIRECTORY
EDU-UI-001 supplies the original diagrams, pathways and two immutable data sets.
"""
import hashlib
import html
import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

from . import CARD, ORIGIN, ROOT, bar, head

PAGE = '/students.html'
CSS = '/static/css/odc-students.css'
JS = '/static/js/odc-students.js'
DATA = Path(__file__).with_suffix('')
TITLE = 'Student Hub | Data center education and training | ODC Matrix'
DESCRIPTION = 'Compare academic programs and professional training for data center careers. Explore nine learning paths and check funding options with each provider.'


def e(value):
    return html.escape(str(value), quote=True)


def safe_url(value):
    address = urlparse(value)
    if (address.scheme != 'https' or not address.hostname or address.username is not None
            or address.password is not None or any(c.isspace() for c in value)):
        raise ValueError('Expected a public HTTPS source')
    return e(value)


def directory():
    """Keep supplied research intact. Apply checked corrections at display time only."""
    data = json.loads((DATA / 'programs.json').read_bytes())
    fund = json.loads((DATA / 'funding.json').read_bytes())
    records = data['records']
    support = {r['id']: r for r in fund['records']}
    if (len(records) != 46 or len({r['programId'] for r in records}) != 46
            or len(data['pathways']) != 9
            or len(support) != 10 or len(fund['records']) != 10):
        raise ValueError('Review the new directory snapshot')
    tu = support['tudublin-amazon-scholarship']
    course, = [r for r in records if r['providerUrl'] in tu['sourceUrls']]
    course.update(cost='€3,000 EU course fee for September 2027. Scholarship support is conditional.',
                  intake='Applications closed at review. TU Dublin expects to reopen them in February 2027.')
    tu.update(status='Course applications closed',
              amount='20 conditional scholarships covering course fees. Individual awards remain unconfirmed.',
              eligibility='TU5263 candidates may qualify for fee support. Confirm the selection criteria with TU Dublin.',
              cycle='September 2027 course. Applications closed at review, with reopening expected in February 2027. Scholarship deadline unknown.',
              note='The €3,000 EU course fee is separate from the scholarship. Confirm individual coverage before budgeting.')
    support['nova-et-scholars']['amount'] = (
        'Up to US$10,500 in total. Tuition of $6,750, $500 for completing the summer bridge, '
        'up to $3,000 in living expenses and up to $250 for supplies.')
    pell = support['pell-grant']
    pell['amount'] = 'Maximum scheduled award of US$7,395 for 2026–27. Individual awards vary. The 2027–28 amount is unknown here.'
    pell['sourceUrls'].append('https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-01-30/2026-27-federal-pell-grant-maximum-and-minimum-award-amounts')
    sctp = support['sg-skillsfuture-sctp']
    sctp['amount'] = 'Up to 70% baseline fee support, or up to 90% under the mid-career subsidy for eligible Singapore citizens aged 40 or older.'
    sctp['sourceUrls'].append('https://www.myskillsfuture.gov.sg/content/portal/en/career-resources/career-resources/education-career-personal-development/skillsfuture-career-transition-programme.html')
    return data, fund['records']


def unknown(v):return e(v) if v else '<span class="unknown">Not recorded</span>'
def value_list(v):
    return ', '.join(v) if v else None
def label_value(label,value):return f'<div><dt>{e(label)}</dt><dd>{unknown(value)}</dd></div>'
# Original technical glyphs: distinct conceptual motifs and motion groups.
glyphs={
 'rack':('<rect x="10" y="5" width="28" height="39" rx="3"/><path d="M14 15h20M14 25h20M14 35h20"/>','<path class="g-scan" d="M14 11h20M17 20h8M17 30h14"/>','scan'),
 'facility':('<path d="M7 36V16L24 7l17 9v20zM13 36V23h10v13M27 24h8v8"/>','<circle class="g-node" cx="28" cy="18" r="2"/><circle class="g-node" cx="34" cy="18" r="2"/>','nodes'),
 'power':('<path d="M9 39h30M10 9h28M13 9v30M35 9v30"/>','<path class="g-trace" d="M26 8L17 25h10l-5 15 14-19H25z"/>','trace'),
 'cooling':('<circle cx="24" cy="24" r="17"/><path d="M8 24h32M24 7v34"/>','<path class="g-spin" d="M24 14c9-7 15 3 4 8 11 3 10 12-1 10-2 10-10 8-10-1-12 2-13-8-4-11-2-8 5-12 11-6z"/>','spin'),
 'fiber':('<path d="M5 38L18 25l11 3 14-15M5 31l12-13 12 3 14-15"/>','<path class="g-trace" d="M5 35L17 22l12 3 14-15"/><circle class="g-node" cx="17" cy="22" r="3"/>','fiber'),
 'network':('<path d="M10 12l14 12 14-12M10 36l14-12 14 12"/>','<g class="g-nodes"><circle cx="10" cy="12" r="4"/><circle cx="38" cy="12" r="4"/><circle cx="24" cy="24" r="5"/><circle cx="10" cy="36" r="4"/><circle cx="38" cy="36" r="4"/></g>','nodes'),
 'chip':('<rect x="10" y="10" width="28" height="28" rx="3"/><path d="M16 5v5M24 5v5M32 5v5M16 38v5M24 38v5M32 38v5M5 16h5M5 24h5M5 32h5M38 16h5M38 24h5M38 32h5"/>','<g class="g-cells"><rect x="16" y="16" width="6" height="6"/><rect x="26" y="16" width="6" height="6"/><rect x="16" y="26" width="6" height="6"/><rect x="26" y="26" width="6" height="6"/></g>','cells'),
 'design':('<path d="M7 7h34v34H7zM12 15h24M12 32h24M15 12v24M32 12v24" opacity=".6"/>','<path class="g-trace" d="M10 35V20l12-8 15 16v7zM8 41h33"/>','draft'),
 'leaf':('<path d="M24 41V24M12 11q22 0 23 25-23 2-23-25z"/>','<path class="g-wave" d="M7 31q7-5 14 0t14 0 6 0"/>','wave'),
 'degree':('<path d="M4 19L24 8l20 11-20 11zM12 24v10q12 9 24 0V24"/>','<path class="g-trace" d="M24 19l17 2v13"/><circle class="g-node" cx="41" cy="35" r="2"/>','degree'),
 'certificate':('<rect x="8" y="6" width="32" height="36" rx="3"/><path d="M14 14h20M14 20h16M14 26h10"/>','<path class="g-stamp" d="M28 28l4-3 5 3-2 8-3-2-3 2z"/>','stamp'),
 'diploma':('<path d="M10 13q0-6 7-6h19v31H17q-7 0-7-6zM17 7v31"/>','<path class="g-trace" d="M22 16h9M22 23h9M22 30h6"/>','draft'),
 'apprenticeship':('<path d="M10 11h10l4 5 4-5h10v10l-4 3 4 3v10H27l-3-4-3 4H10V27l4-3-4-3z"/>','<circle class="g-spin" cx="24" cy="24" r="7" stroke-dasharray="4 3"/>','spin'),
 'course':('<path d="M6 11q10-5 18 2 8-7 18-2v26q-10-5-18 2-8-7-18-2zM24 13v26"/>','<path class="g-trace" d="M11 18h8M29 18h8M11 25h8M29 25h8"/>','trace'),
 'certification':('<circle cx="24" cy="21" r="12"/><path d="M17 32l-3 10 10-5 10 5-3-10"/>','<path class="g-stamp" d="M18 21l4 4 8-9"/>','stamp'),
 'directory':('<path d="M8 12h32v27H8zM8 21h32M22 21v18"/>','<circle class="g-node" cx="15" cy="16" r="2"/><path class="g-scan" d="M26 28h9M26 33h9"/>','scan'),
 'regulated':('<path d="M24 5l15 7v15q-4 10-15 16Q13 37 9 27V12z"/>','<path class="g-stamp" d="M17 24l5 5 10-12"/>','stamp'),
 'grant':('<rect x="7" y="14" width="34" height="27" rx="3"/><path d="M7 14l17 12 17-12"/>','<path class="g-trace" d="M24 7v10M19 12h10"/>','trace'),
 'scholarship':('<path d="M24 4l5 11 13 2-9 9 3 13-12-7-12 7 3-13-9-9 13-2z"/>','<circle class="g-stamp" cx="24" cy="23" r="5"/>','stamp'),
 'benefit':('<path d="M9 42V6h29l-7 8 7 8H9"/>','<path class="g-wave" d="M15 13h14M15 18h9"/>','wave'),
 'coverage':('<path d="M8 15l16-8 16 8-16 8zM8 15v12l16 8 16-8V15M24 23v12M8 33l16 8 16-8"/>','<path class="g-scan" d="M14 28l10 5 10-5"/>','scan')
}
def icon(key):
    a,b,style=glyphs.get(key,glyphs['course'])
    return f'<span class="glyph glyph-{style}" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><g class="glyph-base">{a}</g><g class="glyph-motion">{b}</g></svg></span>'
def program_icon(t):
 return {'Degree':'degree','Certificate':'certificate','Diploma':'diploma','Apprenticeship':'apprenticeship','Pre-apprenticeship':'apprenticeship','Certification':'certification','Accreditation':'certification','Opportunity directory':'directory','Regulated credential':'regulated','Workforce training':'facility','Training program':'course'}.get(t,'course')
def funding_icon(t):
 return {'Scholarship':'scholarship','Grant-funded training / stipend':'grant','Need-based grant':'grant','Workforce tuition coverage':'coverage','Education benefit':'benefit','Paid apprenticeship directory':'apprenticeship','Course-fee subsidy':'coverage'}.get(t,'grant')
def options(values,first):
    return f'<option value="">{e(first)}</option>'+''.join(f'<option value="{e(v)}">{e(v)}</option>' for v in values)
def field(id,title,values,first):
    return f'<label for="{id}">{e(title)}<select id="{id}">{options(values,first)}</select></label>'
def program_card(r):
    country=r['countryName'] or 'Location not stated'
    region=(', '+r['region']) if r['region'] else ''
    searchable=' '.join([r['providerName'],r['programName'],country,region,r['credentialType'],r['providerType'],r['credentialName'],r['relevance'],*r['subjects'],*r['deliveryModes']]).lower()
    attrs={'data-id':r['programId'],'data-country':country,'data-type':r['credentialType'],'data-provider':r['providerType'],'data-mode':'|'.join(r['deliveryModes'] or ['Not recorded']),'data-subject':'|'.join(r['subjects']),'data-group':r['group'],'data-relevance':r['relevance'],'data-search':searchable,'data-title':r['programName'],'data-school':r['providerName'],'data-credential':r['credentialName'],'data-duration':r['duration'] or 'Not recorded','data-cost':r['cost'] or 'Not recorded','data-link':r['providerUrl'],'data-region':r['region'] or 'Not recorded','data-intake':r.get('intake','Unknown. Check with provider.')}
    a=' '.join(f'{k}="{e(v)}"' for k,v in attrs.items())
    loc=e(country+region)
    tag='direct' if r['relevance']=='Direct data center' else 'adjacent'
    tags=''.join(f'<span class="subject-tag">{e(s)}</span>' for s in r['subjects'])
    facts=''.join(label_value(k,v) for k,v in [('Credential / format',r['credentialName']),('Study mode',value_list(r['deliveryModes'])),('Published duration',r['duration']),('Published cost context',r['cost']),('Admissions / prerequisites',r['admissions']),('Enrollment / next intake',r.get('intake','Unknown. Check with provider.'))])
    note = ''
    if r['providerUrl'].startswith('https://store.training.tafensw.edu.au/'):
        note = '<p class="link-note">The provider page was offline at review. Check availability with TAFE NSW.</p>'
    elif r['providerUrl'].startswith('https://humber.ca/'):
        note = '<p class="link-note">We could not recheck this link. Confirm details with Humber.</p>'
    elif r['providerUrl'].startswith('https://stms.polite.edu.sg/'):
        note = '<p class="link-note"><a href="https://www.nyp.edu.sg/adult-learner/course-detail/NYP-EGSP25/specialist-diploma-in-sustainable-cloud-data-centre-management" target="_blank" rel="noopener noreferrer">Nanyang Polytechnic course overview ↗</a></p>'
    evidence=f'<p class="evidence-line">Directory source · reviewed {e(r["lastReviewedAt"])} UTC. ODC Matrix assigned the topic tags.</p>'
    return f'''<article class="program-card" {a}><div class="card-top">{icon(program_icon(r["credentialType"]))}<div class="card-labels"><span class="relevance {tag}">{e(r["relevance"])}</span><span class="provider-type">{e(r["providerType"])}</span></div></div><p class="school">{e(r["providerName"])}</p><h3>{e(r["programName"])}</h3><p class="location">{loc}</p><p class="credential">{e(r["credentialName"])}</p><div class="subjects" aria-label="Editorial subject tags">{tags}</div>{note}<details><summary>Program details &amp; evidence</summary><dl>{facts}</dl>{evidence}</details><div class="card-actions"><a class="source-link" aria-label="Official source for {e(r['programName'])} at {e(r['providerName'])}" href="{safe_url(r["providerUrl"])}" target="_blank" rel="noopener noreferrer">Official source <span aria-hidden="true">↗</span></a><button type="button" class="compare-toggle" aria-label="Compare {e(r["programName"])} at {e(r["providerName"])}" aria-pressed="false" hidden>＋ Compare</button></div></article>'''
def pathway_card(r):
    topics=''.join(f'<li>{e(x)}</li>' for x in r['steps'])
    return f'''<article class="path-card">{icon(r["icon"])}<span class="path-tag">{e(r["tag"])}</span><h3>{e(r["title"])}</h3><p>{e(r["summary"])}</p><details><summary>Suggested learning map</summary><ol>{topics}</ol><p class="exercise"><strong>Portfolio concept</strong><br>{e(r["exercise"])}</p></details><button type="button" class="path-filter subtle" data-subject="{e(r["tag"])}" hidden>Find related programs <span aria-hidden="true">↗</span></button></article>'''
def funding_card(r):
    cls={'Not yet open':'upcoming','Closed / capacity':'closed','Course applications closed':'closed','Verify with provider':'verify','Verify listing':'verify'}.get(r['status'],'verify')
    a=' '.join(f'data-{k}="{e(r[key])}"' for k,key in [('category','category'),('country','country'),('status','status')])
    links=''.join(f'<a class="source-link" target="_blank" rel="noopener noreferrer" href="{safe_url(u)}">Official source {i+1 if len(r["sourceUrls"])>1 else ""} <span aria-hidden="true">↗</span></a>' for i,u in enumerate(r['sourceUrls']))
    facts=''.join(label_value(k,v) for k,v in [('Amount / coverage',r['amount']),('Published eligibility',r['eligibility']),('Cycle / deadline',r['cycle']),('Individual eligibility','Unknown. Check with the provider.')])
    return f'''<article class="funding-card" {a}><div class="card-top">{icon(funding_icon(r["category"]))}<div class="card-labels"><span class="fund-status {cls}">{e(r["status"])}</span><span class="provider-type">{e(r["category"])}</span></div></div><p class="school">{e(r["provider"])}</p><h3>{e(r["title"])}</h3><p class="location">{e(r["country"]+((", "+r["region"]) if r["region"] else ""))}</p><dl>{facts}</dl><p class="funding-note">{e(r["note"])}</p><p class="evidence-line">Official source reviewed {e(r["checkedAt"])} UTC.</p><div class="source-list">{links}</div></article>'''

def sections(data, funding):
    records = data['records']
    countries = Counter(r['countryName'] for r in records if r['countryName'] and r['group'] == 'Academic offering')
    academic=sum(r['group']=='Academic offering' for r in records)
    stats=''.join(f'<div><strong>{v}</strong><span>{e(label)}</span></div>' for v,label in [(len(records),'Directory listings'),(academic,'Academic entries'),(len(records)-academic,'Training & credentials'),(len(countries),'Countries with academic listings'),(len(funding),'Funding resources')])
    country_text=''.join(f'<span>{e(c)} <b>{n}</b></span>' for c,n in countries.items())
    program_filters=''.join([
     field('country-filter','Country',sorted({r['countryName'] or 'Location not stated' for r in records}),'All countries'),
     field('region-filter','State or region',sorted({r['region'] or 'Not recorded' for r in records}),'All regions'),
     field('credential-filter','Credential type',sorted({r['credentialType'] for r in records}),'All credentials'),
     field('provider-filter','Provider type',sorted({r['providerType'] for r in records}),'All providers'),
     field('mode-filter','Study mode',sorted({m for r in records for m in (r['deliveryModes'] or ['Not recorded'])}),'All modes'),
     field('subject-filter','Subject',sorted({s for r in records for s in r['subjects']}),'All subjects')])
    presets=''.join(f'<button type="button" class="preset" data-preset="{e(value)}" aria-pressed="{str(not value).lower()}">{e(label)}</button>' for value,label in [('',f'All {len(records)}'),('Academic offering',f'Academic {academic}'),('Training & credential',f'Training & credentials {len(records)-academic}'),('Direct data center','Direct data center'),('Adjacent','Adjacent fields')])
    funding_filters=''.join([field('fund-category','Funding category',sorted({r['category'] for r in funding}),'All categories'),field('fund-country','Country',sorted({r['country'] for r in funding}),'All countries'),field('fund-status','Availability status',sorted({r['status'] for r in funding}),'All statuses')])
    resources=''.join(f'<a class="resource" href="{safe_url(r["url"])}" target="_blank" rel="noopener noreferrer"><span><strong>{e(r["label"])}</strong><small>{e(r["note"])}</small></span><span aria-hidden="true">↗</span></a>' for r in data['relations'])
    markers={'STATS':stats,'COUNTRIES':country_text,'PROGRAM_FILTERS':program_filters,'PROGRAM_PRESETS':presets,'PROGRAM_COUNT':str(len(records)),'PROGRAM_CARDS':'\n'.join(map(program_card,records)),'PATHWAYS':'\n'.join(map(pathway_card,data['pathways'])),'FUNDING_COUNT':str(len(funding)),'FUNDING_FILTERS':funding_filters,'FUNDING_CARDS':'\n'.join(map(funding_card,funding)),'RESOURCES':resources,'COVERAGE_GAPS':''.join(f'<li>{e(x)}</li>' for x in data['coverageGaps'])}
    return markers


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


def render(careers):
    files = {key: (ROOT / key[1:]).read_bytes() for key in (CSS, JS)}

    def version(key):
        return key + '?v=' + hashlib.sha256(files[key]).hexdigest()[:10]

    template = Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    values = dict(TITLE=e(TITLE), DESCRIPTION=e(DESCRIPTION), CARD=e(CARD),
                  URL=ORIGIN + PAGE, HEAD=head(PAGE), NAV=bar(PAGE, localized=True), STYLE=version(CSS), SCRIPT=version(JS),
                  **native_shell(careers.decode('utf8')), **sections(*directory()))
    page = re.sub(r'@@([_A-Z]+)@@', lambda m: values[m[1]], template)
    if '@@' in page or page.count('<h1>') != 1:
        raise ValueError('Incomplete Student Hub')
    files[PAGE] = page.encode('utf8')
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
