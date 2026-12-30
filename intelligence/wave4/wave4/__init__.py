"""Wave 4 public tools. All data projections are explicit."""
import asyncio
import csv
import hashlib
import io
import json
import os
from contextlib import asynccontextmanager,closing,suppress
from datetime import datetime,timezone
from email.utils import format_datetime
from html import escape
from pathlib import Path
import sqlite3
from xml.etree import ElementTree as XML
from fastapi import APIRouter,Request,HTTPException
from fastapi.responses import FileResponse,HTMLResponse,Response,StreamingResponse
from .connectors.eia930_grid import latest,poll,REGIONS
from .access import charge

ROOT=Path(__file__).resolve().parent
BASE='https://odcmatrix.com'
PAGES={'/tools/campus-builder':'Campus builder','/tools/network-xray':'Network routes','/tech/teardown':'Rack anatomy',
       '/live/grid':'Grid pulse','/live/pipeline':'Buildout timeline','/tools/compute-econ':'Compute cost',
       '/radar':'Change radar','/tools/embeds':'Embed studio'}
STATIC=('command.js','models.js','command.css','odc-factcard.js')
GRID='/api/v1/intelligence/grid/live'
def path():
    return Path(os.getenv('ODC_DB_PATH') or 'odc_staging.db').resolve()

def connect(write=False):
    db=sqlite3.connect(path().as_uri()+('?mode=rw' if write else '?mode=ro'),uri=True,timeout=6)
    db.row_factory=sqlite3.Row
    return closing(db)

@asynccontextmanager
async def lifespan(app):
    task=asyncio.create_task(poll(path())) if os.getenv('EIA_API_KEY') else None
    try:
        yield
    finally:
        if task:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task

router=APIRouter(lifespan=lifespan)

def rows(sql,args=()):
    with connect() as db:
        return [dict(r) for r in db.execute(sql,args)]

def grid_data():
    with connect() as db:
        info=latest(db,datetime.now(timezone.utc))
        capacity=dict(db.execute("""SELECT CASE g.balancing_authority_code WHEN 'ERCOT' THEN 'ERCO'
             WHEN 'CAISO' THEN 'CISO' ELSE g.balancing_authority_code END AS ba,sum(f.power_mw)
             FROM facilities f JOIN facility_grid_metrics g ON g.facility_id=f.id AND f.power_mw>0
             GROUP BY ba"""))
        for r in info['regions']:
            r['tracked_mw']=capacity.get(r['region_code'])
        return info

@router.get(GRID)
def grid(request:Request):
    payload=json.dumps(grid_data(),sort_keys=True,separators=(',',':')).encode()
    tag='"'+hashlib.sha256(payload).hexdigest()+'"'
    headers={'ETag':tag,'Cache-Control':'public, max-age=300, stale-while-revalidate=1800'}
    if request.headers.get('if-none-match')==tag:
        return Response(status_code=304,headers=headers)
    return Response(payload,media_type='application/json',headers=headers)

def changes():
    return rows("""SELECT id,event_type,entity_slug,iso_rto,headline,source_url,detected_utc
           FROM change_events ORDER BY detected_utc DESC,id DESC LIMIT 120""")

@router.get('/radar/rss.xml')
def rss():
    root=XML.Element('rss',version='2.0')
    channel=XML.SubElement(root,'channel')
    for field,v in [('title','ODC Matrix · Change radar'),('link',BASE+'/radar'),('description','Dated public infrastructure records')]:
        XML.SubElement(channel,field).text=v
    for e in changes():
        item=XML.SubElement(channel,'item')
        XML.SubElement(item,'title').text=e['headline']
        XML.SubElement(item,'link').text=e['source_url']
        XML.SubElement(item,'guid',isPermaLink='false').text='odc-change-'+str(e['id'])
        XML.SubElement(item,'pubDate').text=format_datetime(datetime.fromisoformat(e['detected_utc'].replace('Z','+00:00')),usegmt=True)
    return Response(XML.tostring(root,encoding='utf-8',xml_declaration=True),media_type='application/rss+xml')

@router.get('/embed/pulse.svg')
def pulse():
    count=rows('SELECT count(*) n FROM facilities')[0]['n']
    svg=f"""<svg xmlns="http://www.w3.org/2000/svg" width="310" height="54" viewBox="0 0 310 54" role="img">
    <title>ODC Matrix · {count:,} facilities</title><rect width="310" height="54" fill="#081b30" rx="7"/>
    <path d="M14 28h8l5-11 7 20 5-9h10" fill="none" stroke="#55cbff" stroke-width="2"/>
    <g font-family="sans-serif" font-size="15"><text x="60" y="33" fill="white">ODC Matrix</text>
    <text x="166" y="33" fill="#79ceff">{count:,} facilities</text></g></svg>"""
    return Response(svg,media_type='image/svg+xml',headers={'Cache-Control':'public, max-age=300'})

@router.get('/embed/metro/{slug}')
def metro(slug:str):
    values=rows('SELECT name,industrial_kwh_usd,note FROM metro_power_rates WHERE slug=?',(slug,))
    if not values:raise HTTPException(404)
    r=values[0]
    return card(r['name'],f"{r['industrial_kwh_usd']*100:.2f} ¢/kWh",r['note'],'/tools/compute-econ?metro='+slug)

@router.get('/embed/hardware/{slug}')
def hardware(slug:str):
    values=rows('SELECT name,rack_kw AS kw,cooling FROM hardware_systems WHERE slug=?',(slug,))
    if not values:raise HTTPException(404)
    r=values[0]
    return card(r['name'],f"{r['kw']:g} kW",r['cooling']+' · design scenario','/tools/rack-lab?hw='+slug)

def card(title,value,note,url):
    return HTMLResponse(f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>{escape(title)} | ODC Matrix</title><style>body{{font:15px/1.4 system-ui;margin:0;padding:18px;background:#081b30;color:white}}
a{{color:#8edfff}}strong{{display:block;font-size:27px}}p{{color:#c8d9ea;margin:4px 0 10px}}</style>
{escape(title)}<strong>{escape(value)}</strong><p>{escape(note)}</p>
<a target="_blank" rel="noopener" href="{escape(BASE+url)}">ODC Matrix ↗</a></html>""")

@router.get('/api/v1/intelligence/changes')
def export_changes(request:Request,format:str='json'):
    if format not in ('json','csv','geojson'):raise HTTPException(400)
    with connect(True) as db:
        if not charge(db,request.headers.get('x-odc-key'),'intel_api' if format=='json' else 'pro_export'):
            raise HTTPException(403,'Invalid, revoked or exhausted credential',headers={'Cache-Control':'no-store'})
    if format=='json':
        return Response(json.dumps(changes()),media_type='application/json',headers={'Cache-Control':'no-store'})
    def stream():
        with connect() as db:
            places=db.execute('SELECT id,name,cc,lat,lon FROM facilities WHERE lat IS NOT NULL AND lon IS NOT NULL ORDER BY id')
            if format=='csv':
                yield 'id,name,cc,lat,lon\r\n'
                for r in places:
                    buf=io.StringIO()
                    csv.writer(buf).writerow([("'"+v if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')) else v) for v in r])
                    yield buf.getvalue()
            else:
                yield '{"type":"FeatureCollection","features":['
                for i,r in enumerate(places):
                    yield (',' if i else '')+json.dumps(dict(type='Feature',id=r['id'],properties={'name':r['name'],'cc':r['cc']},
                        geometry=dict(type='Point',coordinates=[r['lon'],r['lat']])))
                yield ']}'
    return StreamingResponse(stream(),media_type='text/csv' if format=='csv' else 'application/geo+json',
                             headers={'Cache-Control':'no-store','Content-Disposition':'attachment; filename="sites.'+format+'"'})

def content(page):
    if page=='/tools/campus-builder' and os.environ.get('ODC_WAVE5')=='1':
        from wave5 import markets
        return dict(metros=rows('SELECT * FROM metro_power_rates ORDER BY rowid')+markets())
    if page=='/tools/network-xray':
        return dict(nodes=rows('SELECT * FROM network_nodes'),edges=rows('SELECT * FROM network_corridors'))
    if page=='/tech/teardown':
        return dict(layers=rows("""SELECT l.*,h.name hardware,h.rack_kw AS kw FROM hardware_teardown_layers l
             JOIN hardware_systems h ON l.linked_hardware_slug=h.slug ORDER BY l.linked_hardware_slug DESC,l.layer_index"""))
    if page=='/live/pipeline':
        return dict(sites=rows("""SELECT p.year,p.facility_id,f.name,f.lat,f.lon,p.operating,p.building,p.prospective,
             p.source_url,coalesce(nullif(g.balancing_authority_code,'DEFAULT'),f.cc) region FROM w4_pipeline p
             JOIN facilities f ON f.id=p.facility_id LEFT JOIN facility_grid_metrics g ON g.facility_id=f.id ORDER BY p.year,p.operating DESC"""))
    if page=='/radar':return dict(events=changes())
    if page=='/live/grid':return grid_data()
    return dict(metros=rows('SELECT * FROM metro_power_rates ORDER BY rowid'))

@router.get('/favicon.ico',include_in_schema=False)
def icon():
    return FileResponse(ROOT.parent/'wave3/odc-still.png',media_type='image/png')

def search_entries():
    index=[[label,url] for url,label in PAGES.items()]
    if os.environ.get('ODC_WAVE5')=='1':
        from wave5 import discovery
        index.extend(discovery())
    index+=[[r['name'],'/tools/network-xray?edge='+r['corridor_id']] for r in rows('SELECT name,corridor_id FROM network_corridors')]
    index+=[[v+' grid','/live/grid#'+k] for k,v in REGIONS.items()]
    index+=[[r['name']+' energy price','/tools/compute-econ?metro='+r['slug']] for r in rows('SELECT name,slug FROM metro_power_rates')]
    index+=[[r['name']+' embed','/tools/embeds?widget=metro/'+r['slug']] for r in rows('SELECT name,slug FROM metro_power_rates')]
    index+=[['Red Sea outage','/tools/network-xray?edge=jed-dji'],['Luzon Strait','/tools/network-xray?edge=mnl-tpe'],
            ['Vera Rubin embed','/tools/embeds?widget=hardware/vr200-nvl72'],['MI355X embed','/tools/embeds?widget=hardware/mi355x-128-dlc'],
            ['Pulse badge','/tools/embeds?widget=pulse.svg']]
    index+=[['Careers','/jobs/'],['Globe','/intel/globe'],['All tools','/tools.html#library']]
    return index

def page_for(page):
    def render():
        props=content(page)
        index=search_entries()
        data=json.dumps(dict(page=page,label=PAGES[page],index=index,**props),ensure_ascii=False).replace('<','\\u003c')
        links=''.join(f'<a href="{p}">{escape(name)}</a>' for p,name in PAGES.items())
        template=(ROOT/'template.html').read_text(encoding='utf8')
        return HTMLResponse(template.replace('@@TITLE@@',PAGES[page]).replace('@@LINKS@@',links).replace('@@DATA@@',data))
    return render

def serve(filename):
    def read():
        return FileResponse(ROOT/'static'/filename)
    return read

for page in PAGES:
    router.add_api_route(page,page_for(page),include_in_schema=False)
for f in STATIC:
    router.add_api_route('/wave4/'+f,serve(f),include_in_schema=False)
