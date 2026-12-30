"""Read-only public workspace. No submission data, credentials or private metadata."""
import json,sqlite3,os
from contextlib import closing
from html import escape
from pathlib import Path
from fastapi import APIRouter,Response
from fastapi.responses import HTMLResponse, FileResponse
root=Path(__file__).resolve().parent
router=APIRouter()
api='/api/v1/intelligence'
pages={'/intel/globe':'Globe','/tech/hardware':'Hardware','/tools/rack-lab':'Rack Lab','/tech/stack':'Tech X-Ray','/tech/catalog':'Catalog','/tools/compare':'Compare','/tools/latency':'Latency','/tools/impact':'Impact','/spotter':'Spotter'}
photos=json.loads((root/'photos.json').read_text())
capacity_data=json.loads((root/'capacity.json').read_bytes())
def detailed_capacity(record):
    src=capacity_data['sites'].get(record['id'])
    if not src or record['mw'] is None:return None
    if record['name']!=src['name'] or record['status']!=src['status']:return None
    if abs(record['mw']-src['buildout_mw'])>.500001:return None
    return dict(as_of=capacity_data['as_of'],operating_mw=src['operating_mw'],
                buildout_mw=src['buildout_mw'],it_mw=src['it_mw'],path=src['path'])
# State-level defaults are geographic hints, never confirmation of a service contract.
PJM_STATES=frozenset("DE IL IN KY MD MI NJ NC OH PA TN VA WV DC".split())
def grid_reference(f):
    grid=f['grid']
    if grid in (None,'DEFAULT','Unknown'):return None
    if grid=='PJM' and (f['cc']!='US' or f['state'] not in PJM_STATES):return None
    if grid=='NSW1' and f['state'] not in ('NSW','New South Wales','Australian Capital Territory'):return None
    if f['id']=='colossus-2':return None
    return grid

def connect():
    name=Path(os.environ.get('ODC_DB_PATH') or 'odc_staging.db').resolve()
    db=sqlite3.connect(name.as_uri()+'?mode=ro',uri=True,timeout=4)
    db.row_factory=sqlite3.Row
    return closing(db)
def rows(sql):
    with connect() as db:return [dict(x) for x in db.execute(sql)]
@router.get(api+'/hardware')
def hardware():
    results=rows("""SELECT h.*,group_concat(i.fabric,' · ') AS fabric FROM hardware_systems h
      JOIN hardware_interconnects i ON h.slug=i.system_id GROUP BY h.slug ORDER BY h.rowid""")
    for s in results:s['modes']=json.loads(s['modes'])
    return results
@router.get(api+'/catalog')
def catalog():
    return rows("SELECT * FROM tech_components UNION ALL SELECT * FROM metrics_glossary")
@router.get(api+'/pulse')
def pulse():
    counts=rows("""SELECT count(*) AS facilities,count(distinct cc) AS countries,
        sum(case when power_mw>0 then 1 else 0 end) AS rated,
        (select count(*) from hardware_systems) AS hardware,
        (select count(*) from tech_components)+(select count(*) from metrics_glossary) AS topics FROM facilities""")[0]
    if os.getenv("ODC_FOUNDRY")=="1":
        counts.update(rows("""SELECT (SELECT count(*) FROM hardware_skus) AS skus,
          (SELECT count(*) FROM hardware_vendors) AS vendors,
          (SELECT count(*) FROM hardware_vendor_listings) AS quotes,
          (SELECT count(*) FROM hardware_media_assets WHERE exif_scrubbed=1) AS photos""")[0])
    return counts
@router.get(api+'/globe/points')
def points(response:Response=None):
    if response is not None:response.headers['Cache-Control']='public, max-age=120, stale-while-revalidate=300'
    result=rows("""SELECT f.id, f.name, f.operator, f.lat, f.lon, f.town, f.cc, f.state, f.status,
        CASE WHEN f.power_mw>0 THEN f.power_mw END AS mw,
        g.balancing_authority_code AS grid, g.nearest_substation_kv AS kv
        FROM facilities f LEFT JOIN facility_grid_metrics g ON f.id=g.facility_id
        WHERE f.lat BETWEEN -90 AND 90 AND f.lon BETWEEN -180 AND 180 ORDER BY f.power_mw DESC,f.id""")
    for f in result:
        detail=detailed_capacity(f)
        locality=capacity_data['localities'].get(f['id'])
        if locality and locality[:2]==[f['cc'],f['name']] and locality[2]!=f['town']:
            f['city']=locality[2]
        f['grid']=grid_reference(f)
        if detail:f['capacity']=detail
    return result
files=['style.css','app.js','land.json','odc.svg','odc-still.png','grid.svg','inter.woff2','Inter-LICENSE.txt']+[x[0]+'.webp' for x in photos]
def static_asset(name):
    def serve():return FileResponse(root/name,headers={'Cache-Control':'public, max-age=300'})
    return serve
for name in files:router.add_api_route('/wave3/'+name,static_asset(name),include_in_schema=False)
def html(page):
    hw=hardware()
    links={}
    studio=''
    if os.environ.get('ODC_WAVE4')=='1':
        from wave4 import search_entries
        links={url:title for title,url in search_entries() if url not in pages}
        studio='<script src="/wave4/odc-factcard.js?v=4"></script>'
    if os.environ.get('ODC_FOUNDRY')=='1':
        links.update({'/twin':'Capacity atlas','/forum':'Forum','/sim/scale-across':'Optical links','/sim/800v-sst':'Power lab','/live/nerve':'Earth monitor','/tools/bom-studio':'Bill of materials','/tech/vendors':'Vendors','/tech/hardware/compare':'Compare hardware'})
    data=json.dumps(dict(page=page,nav={**pages,**links},hw=hw,cat=catalog(),photos=photos),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    nav=''.join(f'<a href="{url}"'+(' aria-current="page"' if page==url else '')+f'>{name}</a>' for url,name in pages.items())
    library='<a href="/tools.html#library">All tools ↗</a>' if os.environ.get('ODC_TOOLS_LIBRARY')=='1' else '<a href="/tech/catalog">Reference index ↗</a>'
    ssr=''
    if page=='/tech/hardware':
        ssr='<h1>Hardware index</h1>'+''.join(f"""<article><h2>{escape(s['vendor'])} {escape(s['name'])}</h2>
          <p>{escape(s['spec'])} · {s['rack_kw']:g} kW rack scenario</p>
          <a href="{escape(s['source'])}">Documentation</a></article>""" for s in hw)
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{pages[page]} | ODC Matrix</title><meta name="description" content="Explore {pages[page]} with public data, engineering assumptions and sources from ODC Matrix."><link rel="icon" href="data:,">
<script>try{{let a=document.documentElement.dataset;a.theme=localStorage.odcTheme||'dark';a.lens=localStorage.odcLens||'public'}}catch(e){{}}</script>
<link rel="stylesheet" href="/wave3/style.css?v=38"></head><body>
<header><a class="brand" href="/index.html"><picture><source media="(prefers-reduced-motion: reduce)" srcset="/wave3/odc-still.png"><img src="/wave3/odc.svg" width="1224" height="189" alt="ODC Matrix"></picture></a>
<button id="menu" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav">{nav}</nav>
<div class="actions"><button id="lens" aria-label="Engineering detail">Public</button><button id="theme" aria-label="Light theme">Dark</button><button id="find" aria-label="Search everything"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="17" height="17" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><kbd>⌘ K</kbd></button></div></header>
<div id="pulse" class="ticker" aria-label="Database pulse"></div>
<main>{ssr}</main>
<footer><a href="/index.html">ODC Matrix ↗</a><span>John / Tenshi Systems</span>{library}</footer>
<dialog id="palette" aria-label="Search ODC Matrix"><div class="row"><input type="search" id="query" aria-label="Search" placeholder="Facility, metro, hardware, topic or tool" autofocus><button onclick="this.closest('dialog').close()">Esc</button></div><div id="matches"></div></dialog>
<div id="toast" role="status"></div><script id="data" type="application/json">{data}</script>{studio}<script src="/wave3/app.js?v=40"></script></body></html>"""
def page_handler(path):
    def show():return HTMLResponse(html(path))
    return show
for route in pages:router.add_api_route(route,page_handler(route),include_in_schema=False)
