"""Read-only release. Explicit route boundary, no forum writes or administrative app."""
import os, json, sqlite3, re
from pathlib import Path
from contextlib import closing
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
ROOT=Path(__file__).resolve().parents[1]
STATE=Path(os.environ['ODC_PUBLIC_STATE'])
if any(os.environ.get(k) for k in ('ODC_PREVIEW','ODC_FORUM_DB','ODC_FORUM_TEST','ODC_OWNER_HASH')):
    raise RuntimeError('Incompatible environment')
os.environ.update(ODC_DB_PATH=str(ROOT/'public.db'),ODC_FOUNDRY='1',ODC_TOOLS_LIBRARY='1',ODC_WAVE4='1',
    ODC_PUBLIC_LESSONS=str(ROOT/'public.lessons'),ODC_REVIEW_WEATHER=str(STATE/'weather.observations'),
    ODC_TWIN_RELEASE=str(ROOT/'atlas'),ODC_ROUTING_FILE=str(STATE/'ris.routing'),
    ODC_CRANE_FILE=str(STATE/'daily.obstacles'),ODC_RADAR_RELEASE=str(STATE/'radar'))
import wave3, wave4
from wave7.routers.wave7_legal import router as lessons
from wave8.routers.foundry import router as foundry
from wave9.routers.twin import router as twin

ROUTES=json.loads(Path(__file__).with_name('public-routes.json').read_bytes())
GET=frozenset(ROUTES['pages']+ROUTES['read']+ROUTES['aliases'])
POST=frozenset(ROUTES['calculate'])
DYNAMIC=re.compile(r'/(?:tech/(?:vendors|hardware)/[a-zA-Z0-9_.-]{1,100}|static/img/hardware/[a-z0-9-]{1,100}\.webp|wave9/scenes/[a-f0-9]{64}\.png)')
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None,redirect_slashes=False)
for router in (foundry,wave3.router,wave4.router,lessons,twin):
    app.include_router(router)

@app.get('/hyperion/{file}')
def files(file:str):
    files={'app.js':wave3.root/'app.js','style.css':wave3.root/'style.css',
           'command.js':wave4.ROOT/'static/command.js','command.css':wave4.ROOT/'static/command.css'}
    if file not in files:raise HTTPException(404)
    return FileResponse(files[file])

@app.get('/health')
def health():
    with closing(sqlite3.connect((ROOT/'public.db').as_uri()+'?mode=ro',uri=True)) as db:
        count=db.execute('select count(*) from facility_rtree').fetchone()[0]
        skus=db.execute('select count(*) from hardware_skus').fetchone()[0]
    if not count or not skus or not (ROOT/'atlas/catalog.json').is_file():raise HTTPException(503)
    return {'ok':True,'located':count,'skus':skus}

@app.middleware('http')
async def boundary(req:Request,call_next):
    path=req.url.path
    if req.method=='POST':
        if path not in POST:return JSONResponse({},404)
        if req.headers.get('content-type','').split(';')[0].strip().lower()!='application/json':
            return JSONResponse({},415)
    elif req.method!='GET' or not (path in GET or DYNAMIC.fullmatch(path)):
        return JSONResponse({},404)
    if path=='/api/v1/stream' and (req.query_params.getlist('channel') not in ([],['observations'])):
        return JSONResponse({},404)
    response=await call_next(req)
    if not response.headers.get('content-type','').startswith('text/html') or response.status_code!=200:
        return response
    html=(b''.join([part async for part in response.body_iterator])).decode()
    for src,dst in [('/wave3/app.js','/hyperion/app.js'),('/wave3/style.css','/hyperion/style.css'),
                    ('/wave4/command.js','/hyperion/command.js'),('/wave4/command.css','/hyperion/command.css')]:
        html=html.replace(src,dst)
    canonical='https://odcmatrix.com'+path
    head='<link rel="canonical" href="'+canonical+'">'
    if path=='/twin':
        head+='<meta name="description" content="Explore mapped data centers, reported power by year, substations, regional imagery and public Earth observations across the globe.">'
    html=html.replace('</head>',head+'</head>')
    return HTMLResponse(html,headers={'Cache-Control':'public, max-age=60'})
