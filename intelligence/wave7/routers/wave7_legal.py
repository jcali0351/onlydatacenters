"""Deterministic case studies. Preview examples require their own isolated database."""
from html import escape
from pathlib import Path
from contextlib import closing,contextmanager
import json
import os
import sqlite3
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from ..services import legal_math as calc

ROOT=Path(__file__).resolve().parents[1]
router=APIRouter()
TARIFF='/legal/tariffs'
FISCAL='/tools/fiscal-ledger'
API='/api/v1/legal/tariffs'
LEDGER='/api/v1/legal/fiscal-ledger'
PAGES={TARIFF:'Tariff lab',FISCAL:'Fiscal ledger'}
ASSETS={'odc-legal.css':'css','odc-legal-print.css':'css','wave7-tariff-canvas.js':'js',
        'wave7-fiscal-canvas.js':'js','cases.js':'js','records.js':'js','efficiency.js':'js','wave7-setback-canvas.js':'js','records.css':'css'}
# Native units at the HTTP boundary match the math library. No freeform input is forwarded.
LOAD={'it_mw':100, 'pue':1.25, 'power_factor':.95,'utilization':.9,
      'ramp_years':3,'term_years':20,'credit':'IG','stall':False,
      'early_exit':False,'hot_month':False,'and_pricing':False,'td_kw_mo':6,
      'gen_kw_mo':7,'energy_mwh_usd':45,'incremental_kw_mo':1,'surcharge_kwh':0,
      'discount':.05,'households':100000,'ciac_usd':0,'stranded_plant_usd':100000000}
TAX={'shell_musd':1200,'silicon_musd':3000,'refresh_years':5,'abatement_pct':30,
     'refresh_pause':False,'real_rate_pct':1,'equipment_rate_pct':1,'sales_rate_pct':5,
     'exempt_pct':0,'assessment_floor_musd':0,'outlay_musd':40,'acres':150,
     'comparison_annual_usd':2000000,'revenue_target_usd':18000000}
PRIVATE={'Cache-Control':'no-store','X-Robots-Tag':'noindex'}

def lessons():
    return bool(os.environ.get('ODC_PUBLIC_LESSONS'))

def preview():
    return lessons() or os.environ.get('ODC_PREVIEW')=='1' and bool(os.environ.get('ODC_LEGAL_STUDY_DB'))

@contextmanager
def database():
    study=preview()
    selected='ODC_PUBLIC_LESSONS' if lessons() else 'ODC_LEGAL_STUDY_DB' if study else 'ODC_DB_PATH'
    if not os.environ.get(selected):
        raise HTTPException(503,'No reviewed study is available')
    p=Path(os.environ[selected]).resolve(strict=True)
    with closing(sqlite3.connect(p.as_uri()+'?mode=ro',uri=True)) as db:
        if study and db.execute("SELECT 1 FROM sqlite_master WHERE name IN ('facilities','schema_migrations')").fetchone():
            raise HTTPException(503,'Preview data must be isolated')
        if lessons() and (not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='public_lessons'").fetchone()
            or db.execute('SELECT version FROM public_lessons').fetchone()!=(1,)
            or db.execute('SELECT count(*) FROM staging_legal_candidates').fetchone()[0]):
            raise HTTPException(503,'Classroom file required')
        db.row_factory=sqlite3.Row
        yield db

def catalog():
    study=preview()
    with database() as db:
        return {row['slug']:dict(row) for row in db.execute(
          """SELECT * FROM utility_large_load_tariffs WHERE record_status=?
           ORDER BY jurisdiction,utility""",('study' if study else 'reviewed',))}

def defaults(items,fiscal):
    keys=list(items)
    if not keys:raise HTTPException(503,'No tariff examples have cleared review')
    first='oh' if 'oh' in items else keys[0]
    second='va' if 'va' in items and first!='va' else next((k for k in items if k!=first),first)
    return dict(utility=first,compare=second,**LOAD,**(TAX if fiscal else {}))

def model(items,values,fiscal=False):
    base=defaults(items,fiscal)
    if not isinstance(values,dict) or set(values)-set(base):raise ValueError('Unknown field')
    vals={**base,**values}
    for k,v in vals.items():
        if type(base[k]) is bool:
            calc.switches(v)
        elif type(base[k]) is str:
            if not isinstance(v,str) or len(v)>80:raise ValueError(k)
        else:
            calc.number(v,k,0,1e10)
    if vals['utility'] not in items or vals['compare'] not in items:raise ValueError('Utility')
    calc.number(vals['it_mw'],'load',.01,100000)
    calc.number(vals['term_years'],'term',15,20,integer=True)
    calc.number(vals['ramp_years'],'ramp',0,15,integer=True)
    a={k:vals[k] for k in LOAD}
    def simulate(key):
        t=calc.simulate_tariff_exposure(items[key],**a)
        for row in t['annual']:
            row.pop('months')
        if fiscal:
            tax={k:vals[k] for k in TAX}
            series=[r['cash_usd'] for r in t['annual']]
            series[0]+=t['upfront_usd']
            annual=a['it_mw']*a['pue']*a['utilization']*8760
            # A paused build after year five yields no tariff series after exit. Tax base
            # persists as a separate held-property assumption for the full horizon.
            f=calc.simulate_fiscal_pilot(**tax,discount=a['discount'],households=a['households'],
                 annual_mwh=annual,tariff_annual_usd=series+[0]*(20-len(series)))
            f['with_tariff']=t['applicable']
            f['source_url']=t['source_url']
            f['meter_mw']=t['meter_mw']
            if not t['applicable']:f['combined_ten_year_usd']=None
            return f
        return t
    primary=simulate(vals['utility'])
    alt=simulate(vals['compare'])
    return dict(values=vals,result=primary,comparison=alt,notice=calc.NOTICE,study=preview())

@router.get(API)
def tariffs():
    return JSONResponse(dict(items=list(catalog().values()),study=preview(),notice=calc.NOTICE),headers=PRIVATE)

async def calculate(request,fiscal):
    if request.headers.get('content-type','').split(';')[0].lower()!='application/json':
        raise HTTPException(415,'Expected JSON')
    buf=bytearray()
    async for chunk in request.stream():
        if len(buf)+len(chunk)>8192:raise HTTPException(413,'Case too large')
        buf.extend(chunk)
    try:
        return JSONResponse(model(catalog(),json.loads(buf),fiscal),headers=PRIVATE)
    except (ValueError,OverflowError,RecursionError):
        raise HTTPException(422,'Check assumptions and contract bounds')

@router.post(API+'/simulate')
async def charge(request:Request):
    return await calculate(request,False)

@router.post(LEDGER)
async def ledger(request:Request):
    return await calculate(request,True)

@router.get('/wave7/{file}')
def asset(file:str):
    if file not in ASSETS:raise HTTPException(404)
    return FileResponse(ROOT/'static'/ASSETS[file]/file)

def initial_table(answer,fiscal):
    cols=['gross_local_usd','pilot_discount_usd','net_local_usd','sales_tax_forgone_usd'] if fiscal else ['energy_usd','demand_usd','exit_usd','cash_usd']
    labels=['Gross local','Discount','Net local','State waived'] if fiscal else ['Energy','Demand','Exit paid','Total']
    headings=''.join(f'<th scope="col">{k}</th>' for k in ['Year']+labels)
    body=''
    for row in answer['result']['annual']:
        cells=''.join(f'<td>{row[c]/1e6:,.2f}</td>' for c in cols)
        body+=f'<tr><th scope="row">{row["year"]}</th>{cells}</tr>'
    return f'<thead><tr>{headings}</tr></thead><tbody>{body}</tbody>'

def render(fiscal):
    import wave4
    items=catalog()
    path=FISCAL if fiscal else TARIFF
    initial=model(items,{},fiscal)
    from .public_records import index
    entries=index()
    if not preview() or lessons():entries+=wave4.search_entries()
    else:entries.extend([['Atlas','/intel/globe'],['Tools','/tools.html#library'],['Policy tracker','/policy/moratoriums']])
    payload=dict(index=entries,page=path,items=items,case=initial,
        endpoint=LEDGER if fiscal else API+'/simulate',fiscal=fiscal)
    meta=json.dumps(payload,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<','\\u003c')
    title=PAGES[path]
    next_url='/tools/bom-studio' if fiscal and lessons() else TARIFF if fiscal else FISCAL
    nav=[('Atlas','/intel/globe'),('Hardware & tools','/tools.html#library'),('Live grid','/live/grid'),
         ('Policy & law','/policy/moratoriums'),('MCP','/developers/mcp'),('Verify','/verify')]
    menu=''.join(f'<a href="{u}">{t}</a>' for t,u in nav)
    caption='Local revenue and the equipment cycle' if fiscal else 'Annual payments and exit exposure'
    summary=('Follow equipment replacement, tax discounts and infrastructure costs over 20 years.'
            if fiscal else 'Compare two power contracts at the same load. See what a slower build or an early exit could cost.')
    badge='Calculator · Enter your own costs and rates' if lessons() else 'Private study · Illustrative terms' if preview() else 'Planning study · Check current terms'
    source=items[initial['values']['utility']]
    legend=['Local receipts','Local discount','State tax waived'] if fiscal else ['Energy','Demand','Exit paid','Exit exposure','Security']
    key=''.join(f'<span>{v}</span>' for v in legend)
    table=initial_table(initial,fiscal)
    amount=initial['result']['npv_usd']
    net='County NPV' if fiscal else 'Cost NPV'
    route='fiscal' if fiscal else 'tariff'
    cases=f"""
    <div class="case-tag">{badge}</div>
    <div class="jump">
      <a href="#scenario" data-jump="scenario">Model</a><a href="#outcomes" data-jump="outcomes">Impact</a>
      <a href="#annual" data-jump="annual">Ledger</a>
      <a class="law-more" href="/tools/permit-physics" id="send-load">Setbacks ↗</a><span></span><button type="button" id="share">Copy case</button><button type="button" id="print">Print</button>
      <a class="next-case" id="pipe" href="{next_url}">{PAGES.get(next_url,'Bill of materials')} ↗</a>
    </div>
    <div class="scenario" id="scenario">
      <form id="case-form" autocomplete="off"><h2>Assumptions</h2><div id="inputs"></div>
        <div class="row"><button type="button" id="reset">Reset</button><button type="submit" class="key">Recalculate</button></div>
        <p id="feedback" role="status"></p>
      </form>
      <article id="analysis">
        <div class="plot-head"><div><p class="mono" id="identity">{escape(source['utility'])}</p>
          <h2>{caption}</h2></div><span class="mono">USD millions</span></div>
        <div id="numbers"><strong>{net} &nbsp; ${amount/1e6:,.1f}M</strong></div>
        <div id="keys">{key}</div>
        <div id="plot-box"><canvas id="case-plot" role="img" aria-label="{caption}. Full values in annual ledger."></canvas></div>
        <div class="scrub"><label for="year">Inspect year <output id="yearVal" for="year">3</output></label>
          <input type="range" id="year" data-unit="" min="1" max="20" value="3"></div><div id="detail"></div>
        <div id="contrast"></div>
      </article>
    </div>
    <div id="outcomes"><h2>Who carries the cost?</h2><div id="roles"></div></div>
    <div id="notes"></div>
    <section id="print-sources"></section>
    <p class="notice">{calc.NOTICE}</p>
    <details id="annual"><summary>Annual ledger · USD millions</summary>
      <div class="scroll-table" tabindex="0"><table id="years">{table}</table></div>
    </details>
    <div id="evidence"><h2>Assumptions and sources</h2><div id="source-links"></div>
      <p>Both cases use the same inputs. Amounts are nominal unless discounted. A missing term stays unknown. Check the original document and the executed agreement before relying on any figure.</p>
    </div>
    <section id="hardcopy"></section>
    """
    layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
    additions=''.join(f'<link rel="stylesheet" href="/wave7/{p}">' for p in ASSETS if p.endswith('.css'))
    code=''.join(f'<script src="/wave7/{s}"></script>' for s in ['wave7-'+route+'-canvas.js','cases.js'])
    layout=layout.replace('@@TITLE@@',title).replace('@@LINKS@@',menu).replace('</head>',additions+'</head>')
    layout=layout.replace('Engineering tools','Planning studies').replace('id="dek"></p>',f'id="dek">{summary}</p>')
    layout=layout.replace('id="view"></div>',f'id="view">{cases}</div>').replace('<body>',f'<body class="law {route}">')
    layout=layout.replace('<script src="/wave4/command.js',code+'<script src="/wave4/command.js')
    return HTMLResponse(layout.replace('@@DATA@@',meta),headers={'Cache-Control':'no-store'} if lessons() else PRIVATE)

@router.get(TARIFF,include_in_schema=False)
def tariff_page():
    return render(False)

@router.get(FISCAL,include_in_schema=False)
def fiscal_page():
    return render(True)

from .public_records import public_router
router.include_router(public_router)
from .global_studies import router as indicators
router.include_router(indicators)
