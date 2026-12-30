"""Wave 5 regional planning pages with a small, explicit public data projection."""
import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager,suppress
from datetime import datetime,timezone
from html import escape
from pathlib import Path
from urllib.parse import quote
from fastapi import APIRouter
from fastapi.responses import HTMLResponse,FileResponse,PlainTextResponse
import wave4
from wave4 import rows,BASE
from .models import PRESETS,AXES
from .protocol import router as public,measures,TOOLS
from .connectors.iso_lmp import poll

ROOT=Path(__file__).resolve().parent
PAGES={'/policy/moratoriums':'Policy tracker','/power/nuclear-btm':'Power atlas',
       '/tools/site-finder':'Site finder','/tools/civic-brief':'Civic brief',
       '/live/inference':'Inference atlas','/careers/radar':'Career paths',
       '/developers/mcp':'Data tools','/verify':'Corrections'}

class AccessFilter(logging.Filter):
    def filter(self,record):
        return not (isinstance(record.args,tuple) and len(record.args)>2 and str(record.args[2]).partition('?')[0] in ('/mcp','/verify'))

# Apply on import as well when the preview disables background jobs.
logging.getLogger('uvicorn.access').addFilter(AccessFilter())

@asynccontextmanager
async def lifespan(app):
    job=asyncio.create_task(poll(wave4.path())) if os.getenv('ODC_NYISO')=='1' else None
    try:
        yield
    finally:
        if job:
            job.cancel()
            with suppress(asyncio.CancelledError):
                await job

router=APIRouter(lifespan=lifespan)
router.include_router(public)

def markets():
    results=rows("""SELECT name,slug,country,state,grid_wait_months AS avg_grid_wait_months,
                 avg_industrial_kwh AS industrial_kwh_usd,json_extract(basis_json,'$.price_basis') AS basis
                 FROM metro_site_scores ORDER BY name""")
    for p in results:
        p['name']+=' · '+(p['state'] or p['country'])
        p['study']=True
    return results

def discovery():
    items=[[v,k] for k,v in PAGES.items()]
    if os.getenv('ODC_WAVE7')=='1':
        from wave7.routers.public_records import index
        items.extend(index())
    items+=[[r['state_name']+' · '+r['bill_or_order_ref'],'/policy/moratoriums?state='+r['state_code']]
            for r in rows('SELECT state_name,state_code,bill_or_order_ref FROM policy_moratoriums ORDER BY state_name')]
    for table,key,title,path in [('power_generation_nodes','id','name','/power/nuclear-btm'),
                                 ('career_roles_and_pivots','slug','role','/careers/radar'),
                                 ('metro_site_scores','slug','name','/live/inference')]:
        items+=[[a[title],path+'?id='+quote(a[key],safe='')] for a in rows('SELECT '+key+','+title+' FROM '+table)]
    items+=[[t['name'],'/developers/mcp?tool='+t['name']] for t in TOOLS]
    return items

def locations():
    return rows("""SELECT id,name,town,cc,state,lat,lon,power_mw FROM facilities
            WHERE lat IS NOT NULL AND lon IS NOT NULL ORDER BY name""")

def cities():
    return rows("""SELECT slug,name,country,state,lat,lon,site_count,grid_wait_months,
             avg_industrial_kwh,iso_rto,speed_to_power,lmp_cost,policy_safety,fiber_ixp,
             climate_water,latency_pop,basis_json FROM metro_site_scores ORDER BY site_count DESC,slug""")

def prices():
    data=rows("""SELECT iso_rto,pricing_hub,lmp_usd_mwh,source_name,source_url,as_of_utc
        FROM (SELECT *,row_number() OVER(PARTITION BY iso_rto,pricing_hub ORDER BY as_of_utc DESC) n
              FROM grid_lmp_snapshots) WHERE n=1 ORDER BY iso_rto,pricing_hub""")
    for item in data:
        t=datetime.fromisoformat(item['as_of_utc'].replace('Z','+00:00'))
        item['stale']=item['source_name']=='BASELINE_MODEL' or (datetime.now(timezone.utc)-t).total_seconds()>3600
    return data

def content(page):
    if page=='/policy/moratoriums':return dict(rules=measures())
    if page=='/power/nuclear-btm':
        return dict(assets=rows("""SELECT id,name,asset_type,capacity_mw,lat,lon,state_code,iso_rto,
          status,source_url,location_basis FROM power_generation_nodes ORDER BY name"""),
          prices=prices(),rules=measures(),sites=locations(),nodes=rows('SELECT name,lat,lon FROM network_nodes'))
    if page=='/tools/site-finder':return dict(cities=cities(),presets=PRESETS,axes=AXES)
    if page=='/tools/civic-brief':return dict(sites=locations(),cities=cities(),rules=measures())
    if page=='/live/inference':return dict(sites=locations(),cities=cities(),nodes=rows('SELECT name,lat,lon FROM network_nodes'))
    if page=='/careers/radar':
        return dict(roles=rows("""SELECT slug,role,occupation,annual_low,annual_high,period,trade_paths,
            training,study_path,source_url,scope FROM career_roles_and_pivots ORDER BY role"""))
    if page=='/developers/mcp':return dict(tools=TOOLS)
    if page=='/verify':
        return dict(exhibits=os.getenv('ODC_WAVE7')=='1',accepting=os.environ.get('ODC_EVIDENCE_POST')=='1',entities=rows("""SELECT id,name,'facility' kind FROM facilities UNION ALL
             SELECT id,bill_or_order_ref,'policy' FROM policy_moratoriums ORDER BY 2"""),
             ledger=rows("""SELECT entity_type AS kind,proposed_field AS field,status,date(submitted_utc) AS day,count(*) n
                 FROM community_evidence_submissions WHERE status IN ('pending','verified')
                 GROUP BY 1,2,3,4 ORDER BY day DESC LIMIT 60"""))
    raise KeyError(page)

def build(page):
    def render():
        index=wave4.search_entries()
        if os.getenv('ODC_WAVE5')!='1':index+=discovery()
        data=json.dumps(dict(page=page,index=index,**content(page)),ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<','\\u003c')
        layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
        nav=''.join(f'<a href="{p}">{escape(title)}</a>' for p,title in PAGES.items())
        html=layout.replace('@@TITLE@@',PAGES[page]).replace('@@LINKS@@',nav)
        html=html.replace('</head>','<link rel="stylesheet" href="/wave5/studies.css?v=1"></head>')
        html=html.replace('<script src="/wave4/command.js','<script src="/wave5/studies.js?v=1"></script><script src="/wave4/command.js')
        if page in ('/policy/moratoriums','/power/nuclear-btm'):
            html=html.replace('</head>','<script src="/wave5/borders.js?v=1"></script></head>')
        return HTMLResponse(html.replace('@@DATA@@',data))
    return render

for p in PAGES:
    router.add_api_route(p,build(p),include_in_schema=False)

@router.get('/wave5/borders.js')
def borders():
    return FileResponse(ROOT/'static/borders.js')
@router.get('/wave5/studies.js')
def script():
    return FileResponse(ROOT/'static/studies.js')
@router.get('/wave5/studies.css')
def styles():
    return FileResponse(ROOT/'static/studies.css')
@router.get('/llms.txt')
def directory():
    import wave3
    pages={**wave3.pages,**wave4.PAGES,**PAGES,'/':'Home','/tools.html':'Tool library','/jobs/':'Open roles',
         '/api/v1/jobs':'Job listings','/radar/rss.xml':'Change feed',wave4.GRID:'Regional grid conditions',
         '/api/v1/intelligence/globe/points':'Globe sites','/api/v1/intelligence/catalog':'Technology catalog',
         '/api/v1/intelligence/hardware':'Equipment','/api/v1/intelligence/pulse':'Catalog counts','/mcp':'Public tools'}
    output=['# ODC Matrix','','> Data centers, electricity and engineering studies.','',
       '## Public data covenant','','Check the source date and attribution for each record. Respect upstream rights. '
       'Estimates and proposals must stay labeled. No personal or private operator records are offered here.','','## Public resources','']
    output += [f'- [{name}]({BASE+url})' for url,name in pages.items()]
    output+=['','## Read-only MCP tools','','POST JSON-RPC 2.0 to https://odcmatrix.com/mcp using protocol 2025-11-25.','']
    output += [f"- {t['name']} · {t['description']}" for t in TOOLS]
    return PlainTextResponse('\n'.join(output)+'\n')
