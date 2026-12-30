"""Tools for inspecting evidence and modeling the consequences of alternative terms."""
from fastapi import APIRouter,HTTPException,Request
from fastapi.responses import HTMLResponse,JSONResponse
from html import escape
import json
from ..services import legal_math as m

from .global_studies import PAGE as EFFICIENCY, matrix, METRICS, evaluate
public_router=APIRouter()
PERMIT='/tools/permit-physics'
TERMS='/legal/covenants'
FILES='/legal/dockets'
LETTERS='/legal/foia'
ROUTES={EFFICIENCY:('Efficiency review','Check an annual energy and water balance against reporting indicators.'),PERMIT:('Air and sound','Model testing hours and move the receiver to compare sound levels.'),
        TERMS:('Development terms','Set ten draft conditions and compare their costs with a balanced case.'),
        FILES:('Project filings','Trace each application to a public record. A filing by itself does not establish ownership.'),
        LETTERS:('Records request','Draft a letter in this browser. Nothing is submitted to an agency.')}
AIR=dict(it_mw=100,pue=1.25,gen_mw=3,redundancy='N+1',load_frac=1,test_hours=50,outage_hours=0,tier='Tier 2',
    attainment='Attainment',distance_ft=500,barrier_ft=0,fan_lwa=110,plant_lwc=120,generator_lwa=118,
    nox_g_kwh=None,co_g_kwh=None,pm25_g_kwh=None,retrofit_usd_per_kw=None,other_nox_tpy=0)
TITLE=['Ownership','Acoustics','Water','Standby generation','Setbacks and lighting','Grid readiness',
       'Assessment floor','Roads and training','Heat recovery','Restoration']
HEADERS={'Cache-Control':'no-store','X-Robots-Tag':'noindex'}

def read(table):
    from .wave7_legal import database,preview
    m.option(table,('entity_docket_links','ordinance_covenant_clauses','statutory_regimes'),'Table')
    with database() as db:
        return [dict(r) for r in db.execute('SELECT * FROM '+table+' WHERE record_status=? ORDER BY slug',
           ('study' if preview() else 'reviewed',))]

def filing_rows():
    """Limit the held preview to mapped source documents. No automatic ownership inference."""
    from .wave7_legal import lessons
    if lessons():
        known={'filing-pjm':('EL26-67-000','https://www.ferc.gov/sites/default/files/2026-06/EL26-67-000.pdf'),
               'filing-interconnection':('RM26-4','https://ferc.gov/rm26-4')}
    else:
        from ..scripts.seed_wave7 import dockets
        permitted={'filing-ok','filing-ble','filing-la','filing-tx','filing-ferc','filing-report'}
        known={r['slug']:(r['docket_id'],r['source_url']) for r in dockets() if r['slug'] in permitted}
    rows=[]
    for row in read('entity_docket_links'):
        if known.get(row['slug'])!=(row['docket_id'],row['source_url']):
            continue
        if row['confidence_tier'] not in ('confirmed_filing','likely_linkage','unverified_applicant'):
            continue
        # The Louisiana brief addresses a proceeding, not proof of a named project applicant.
        if row['slug']=='filing-la':
            row=dict(row,confidence_tier='unverified_applicant',applicant=None)
        rows.append(dict(row,parent_operator=None))
    return rows

def index():
    from .wave7_legal import PAGES,lessons
    out=[[v,k] for k,v in PAGES.items()]+[[v[0],k] for k,v in ROUTES.items()]
    if not lessons():
        out.extend([[x['project']+' · '+x['docket_id'],FILES+'#id='+x['slug']] for x in filing_rows()])
    out.extend([[label+' · condition '+str(i),TERMS+'#pillar='+str(i)] for i,label in enumerate(TITLE,1)])
    from .wave7_legal import catalog
    out.extend([[r['utility']+' · '+r['schedule'],'/legal/tariffs#utility='+k] for k,r in catalog().items()])
    out.extend([[r['code']+' · '+r['reference'],EFFICIENCY] for r in matrix()])
    out.extend([[r['plain_english_brief']+' · '+r['posture'],TERMS+'#pillar='+str(r['pillar'])] for r in read('ordinance_covenant_clauses')])
    if lessons():out=[row for row in out if row[1].split('#')[0] not in ('/legal/dockets','/legal/tariffs','/legal/foia')]
    return out

def documents(page):
    from .wave7_legal import preview
    if page==EFFICIENCY:return dict(metrics=METRICS,indicators=evaluate(METRICS),matrix=matrix())
    if page==FILES:return dict(rows=filing_rows())
    if page==TERMS:return dict(rows=read('ordinance_covenant_clauses'),titles=TITLE)
    if page==LETTERS:
        return dict(orders=[dict(code=r['slug'][8:],name=r['citation'],source=m.citation(r['source_url']),
                    terms=' '.join(r[k] for k in ('response_rule','fee_rule','disclosure_rule') if r[k]))
            for r in read('statutory_regimes') if r['slug'].startswith('records-') and r['regime_kind']=='records'],
            offices=list(m.REQUESTS),checklists=m.REQUESTS,
            projects=[dict(slug=x['slug'],project=x['project'],docket_id=x['docket_id']) for x in filing_rows()])
    return dict(assumptions=AIR,baseline=m.simulate_permit_physics(**AIR))

@public_router.get('/api/v1/legal/covenants')
def clauses():
    return JSONResponse(dict(**documents(TERMS),notice=m.NOTICE),headers=HEADERS)

@public_router.get('/api/v1/legal/dockets')
def filings():
    return JSONResponse(dict(**documents(FILES),notice=m.NOTICE),headers=HEADERS)

def simulate(page,data):
    from .wave7_legal import database,preview
    if not isinstance(data,dict):raise ValueError()
    if page==PERMIT:
        if set(data)-set(AIR):raise ValueError()
        for k,v in data.items():
            if isinstance(AIR[k],str):m.clean(v)
            elif v is not None or AIR[k] is not None:m.number(v,k)
        return m.simulate_permit_physics(**data)
    with database() as db:
        if page==TERMS:
            if set(data)-{'choices','it_mw'}:raise ValueError()
            return m.evaluate_ordinance_covenants(data.get('choices','balanced'),data.get('it_mw',100),db=db,study=preview())
        if page==LETTERS:
            # Offline reference helper for text parity checks. No HTTP route is registered.
            if set(data)!={'code','agency'}:raise ValueError()
            return m.build_foia_request(m.clean(data['code']),m.clean(data['agency']),'[[project]]',db=db,
                   study=preview(),recipient='[[office]]',period='[[dates]]')
    raise ValueError()

def post(page):
    async def render(request:Request):
        if request.headers.get('content-type','').split(';')[0].lower()!='application/json':
            raise HTTPException(415,'Expected JSON')
        body=bytearray()
        async for block in request.stream():
            if len(body)+len(block)>8192:raise HTTPException(413)
            body.extend(block)
        try:
            return JSONResponse(simulate(page,json.loads(body)),headers=HEADERS)
        except (ValueError,LookupError,OverflowError,RecursionError):
            raise HTTPException(422,'Check the case parameters and source coverage')
    return render

for route,p in [('permit-physics',PERMIT),('covenants/assemble',TERMS)]:
    public_router.add_api_route('/api/v1/legal/'+route,post(p),methods=['POST'],name='study_'+route.replace('/','_'))

def render(page):
    import wave4
    from .wave7_legal import PAGES,preview,lessons
    menu={**PAGES,**{k:v[0] for k,v in ROUTES.items()}}
    if lessons():
        menu={k:v for k,v in menu.items() if k not in (FILES,LETTERS,'/legal/tariffs')}
        menu['/tools/bom-studio']='Bill of materials'
    data=dict(page=page,index=index(),study=preview(),notice=m.NOTICE,**documents(page))
    if not preview() or lessons():data['index'].extend(wave4.search_entries())
    layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
    title,dek=ROUTES[page]
    links=''.join(f'<a href="{p}">{escape(label)}</a>' for p,label in menu.items())
    layout=layout.replace('@@TITLE@@',title).replace('@@LINKS@@',links).replace('Engineering tools','Planning studies')
    layout=layout.replace('id="dek"></p>','id="dek">'+dek+'</p>').replace('<body>','<body class="law records">')
    label='Calculator · Adjust the example inputs' if lessons() else 'Private study · Review pending' if data['study'] else 'Planning study · Confirm with the authority'
    body=f"""<div class="case-tag">{label}</div>
        <div class="jump"><a id="related" href="/tools/bom-studio">Bill of materials ↗</a><a href="/tools/fiscal-ledger">Fiscal ledger ↗</a>
          <span></span><button id="save">Copy</button><button id="paper">Print</button></div>
        <div class="record-layout"><div id="inputs"></div><section id="case-output"><h2>{title}</h2></section></div>
        <p role="status" id="status"></p><p class="notice">{m.NOTICE}</p>"""
    if page==TERMS and lessons():
        body+='<section id="method"><h2>How to use these clauses</h2><p>ODC Matrix wrote these alternatives for classroom discussion. The costs and weeks are hypothetical changes from the balanced example, added across the ten topics. No government adopted these examples. Check your actual agreement with local counsel.</p></section>'
    layout=layout.replace('id="view"></div>',f'id="view">{body}</div>')
    assets=''.join(f'<link rel="stylesheet" href="/wave7/{n}.css">' for n in ('odc-legal','odc-legal-print','records'))
    scripts=''.join(f'<script src="/wave7/{n}.js"></script>' for n in ('wave7-setback-canvas','efficiency','records'))
    layout=layout.replace('</head>',assets+'</head>').replace('<script src="/wave4/command.js',scripts+'<script src="/wave4/command.js')
    encoded=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<','\\u003c')
    return HTMLResponse(layout.replace('@@DATA@@',encoded),headers={'Cache-Control':'no-store'} if lessons() else HEADERS)

def view(path):
    def build():
        return render(path)
    return build

for path in ROUTES:public_router.add_api_route(path,view(path),include_in_schema=False)
