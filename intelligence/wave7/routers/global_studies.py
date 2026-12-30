"""Indicators, discovery and read-only exhibit checks. No storage of visitor inputs."""
from pathlib import Path
from xml.etree import ElementTree as ET
import re, json, sqlite3
from fastapi import APIRouter,Request,HTTPException
from fastapi.responses import JSONResponse,Response
from ..services import legal_math as m

router=APIRouter()
PAGE='/legal/global-compliance'
BASE='https://odcmatrix.com'
SCOPE={'all':None,'pjm':{'OH','VA','PA'},'ercot':{'TX'},'miso':{'LA','WI'},
       'wecc':{'AZ','OR','CO'},'serc':{'GA','NC'},'spp':{'OK','KS'},'eu':{'EU','IE','DE'}}
METRICS=dict(it_kw=10000,facility_mwh=96000,it_mwh=80000,potable_m3=6000,
    reclaimed_m3=12000,renewable_mwh=72000,reuse_mwh=14400,floor_m2=8000,
    commissioned='2026-07-01',as_of='2026-12-30',connection_kw=12500,
    rated_thermal_input_kw=None,renewable_electricity_fraction=None)
HEADERS={'Cache-Control':'no-store','X-Robots-Tag':'noindex'}

def matrix():
    from .public_records import read
    return [dict(code=r['jurisdiction'],reference=r['citation'],scope=r['summary'],url=r['source_url'])
            for r in read('statutory_regimes') if r['slug'].startswith('policy-')]

def evaluate(data):
    if not isinstance(data,dict) or data.keys()!=METRICS.keys():raise ValueError()
    for key,value in data.items():
        if isinstance(METRICS[key],str):
            if type(value) is not str or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',value):raise ValueError()
        elif value is not None or METRICS[key] is not None:
            m.number(value,key)
    v=m.validate_eu_eed_compliance(**data)
    v['scope']='Screening study using supplied totals. Only a competent authority can confirm the applicable reporting method and any exceptions.'
    return v

@router.post('/api/v1/legal/global-compliance')
async def calculate(request:Request):
    if request.headers.get('content-type','').split(';')[0].lower()!='application/json':
        raise HTTPException(415,'Expected JSON')
    body=bytearray()
    async for part in request.stream():
        if len(body)+len(part)>8192:raise HTTPException(413)
        body.extend(part)
    try:return JSONResponse(evaluate(json.loads(body)),headers=HEADERS)
    except (ValueError,OverflowError,RecursionError):raise HTTPException(422,'Check dates, units and energy balances')

@router.get('/api/v1/legal/spotlight')
def search():
    from .public_records import index
    return JSONResponse(dict(entries=index(),notice=m.NOTICE),headers=HEADERS)

@router.get('/api/v1/legal/verify/{digest}')
def verify(digest:str):
    from .wave7_legal import database,preview
    if not re.fullmatch('[a-f0-9]{64}',digest):raise HTTPException(422,'Enter a 64-character digest')
    with database() as db:
        if not m.verify_exhibit(db,digest):
            return JSONResponse(dict(valid=False,notice=m.NOTICE),headers=HEADERS)
        row=db.execute("""SELECT module_slug,summary_text,citation_line,data_timestamp,source_url
             FROM legal_exhibit_ledger WHERE exhibit_hash=?""",(digest,)).fetchone()
    return JSONResponse(dict(valid=True,study=preview(),notice=m.NOTICE,**dict(row)),headers=HEADERS)

@router.get('/legal/rss/{scope}.xml')
def rss(scope:str):
    from .public_records import read
    from .wave7_legal import preview,lessons
    if scope not in SCOPE:raise HTTPException(404)
    root=ET.Element('rss',version='2.0')
    channel=ET.SubElement(root,'channel')
    def tags(group,**fields):
        for k,v in fields.items():ET.SubElement(group,k).text=v
    tags(channel,title='ODC Matrix · '+scope.upper()+' · '+('Preview' if preview() and not lessons() else 'Project filings'),
         link=BASE+'/legal/dockets',description='Geographic watchlist. Coverage does not confirm grid membership. '+m.NOTICE)
    for row in read('entity_docket_links'):
        if SCOPE[scope] is not None and row['jurisdiction'] not in SCOPE[scope]:continue
        item=ET.SubElement(channel,'item')
        tags(item,title=row['project']+' · '+row['docket_id'],link=row['source_url'],
           description=row['evidence_note']+' '+m.NOTICE,category=row['docket_type'])
        ET.SubElement(item,'guid',isPermaLink='false').text='odc-filing-'+row['slug']
    return Response(ET.tostring(root,encoding='utf-8',xml_declaration=True),
                    media_type='application/rss+xml',headers=HEADERS)
