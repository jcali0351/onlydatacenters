"""Private engineering lab pages mounted only by the opt-in twin router."""
from functools import lru_cache
from pathlib import Path
import json,os
from fastapi import APIRouter,HTTPException,Request
from fastapi.responses import HTMLResponse,JSONResponse
from starlette.concurrency import run_in_threadpool
from ..services.labs import FIELDS,solve
from ..scripts.pack_twin_binary import validate,NODE
from .observations import HEADER

router=APIRouter()
STUDIES={
 'grid-cascade':('Grid cascade','Watch a short voltage dip ripple through a campus load. Change the energy buffer and compare both transfers.'),
 'scale-across':('Optical links','Connect two campuses. See how route length changes latency, buffer demand and time spent moving gradients.'),
 '800v-sst':('800 V power lab','Compare conversion losses, then vary the coolant flow to see how quickly a rack heats up.'),
 'frontier-arbitrage':('Where to build','Compare five hypothetical ways to bring compute online. Explore how waiting for grid access changes their relative cost.')}
PAGES=[[row[0],'/sim/'+key] for key,row in STUDIES.items()]+[['Job explorer','/jobs/radar']]

@lru_cache(maxsize=2)
def locations(root):
    d=Path(root)
    places=json.loads((d/'catalog.json').read_bytes())['places']
    current=json.loads((d/'2026/current.json').read_bytes())['file']
    buf=(d/'2026'/current).read_bytes()
    validate(buf)
    rows=[]
    for lat,lon,*_,node in NODE.iter_unpack(memoryview(buf)[32:]):
        name,town,cc=places[str(node)]
        rows.append([node,' · '.join(x for x in [name,town,cc] if x),round(lat,5),round(lon,5)])
    return sorted(rows,key=lambda r:r[1])

@router.get('/api/v1/twin/sites')
def sites():
    if not os.getenv('ODC_TWIN_RELEASE'):raise HTTPException(503)
    return JSONResponse(locations(os.environ['ODC_TWIN_RELEASE']),headers=HEADER)

@router.get('/sim/{key}',include_in_schema=False)
def lab(key:str):
    import wave4
    if key not in STUDIES:raise HTTPException(404)
    title,sub=STUDIES[key]
    data=dict(page='/sim/'+key,key=key,index=PAGES+[['Capacity atlas','/twin']],fields=FIELDS[key])
    layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
    nav=''.join(f'<a href="{href}">{name}</a>' for name,href in PAGES)
    layout=layout.replace('@@TITLE@@',title).replace('@@LINKS@@',nav)
    layout=layout.replace('id="dek"></p>','id="dek">'+sub+'</p>').replace('<body>','<body class="sim">')
    layout=layout.replace('</head>','<link rel="stylesheet" href="/wave8/labs.css"></head>')
    layout=layout.replace('<script src="/wave4/command.js','<script src="/wave8/labs.js"></script><script src="/wave4/command.js')
    return HTMLResponse(layout.replace('@@DATA@@',json.dumps(data,allow_nan=False).replace('<','\\u003c')),headers=HEADER)

@router.post('/api/v1/twin/lab/{key}',include_in_schema=False)
async def run(key:str,request:Request):
    if key not in FIELDS:raise HTTPException(404)
    if request.headers.get('content-type','').split(';')[0]!='application/json':raise HTTPException(415)
    body=bytearray()
    async for part in request.stream():
        if len(body)+len(part)>2048:raise HTTPException(413)
        body.extend(part)
    try:
        output=await run_in_threadpool(solve,key,json.loads(body))
        if key=='grid-cascade':output['samples']=output['samples'][::10]
        return JSONResponse(output,headers=HEADER)
    except (ValueError,OverflowError,RecursionError):raise HTTPException(422,'Check scenario inputs')
