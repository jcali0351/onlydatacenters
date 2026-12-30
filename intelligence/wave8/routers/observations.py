"""Read-only satellite scene catalog and uncalibrated teaching models."""
from pathlib import Path
import json,re,os
from fastapi import APIRouter,HTTPException,Request
from fastapi.responses import HTMLResponse,JSONResponse,FileResponse
from ..scripts.forensic_bayesian_fuser import LABELS,model
from ..services.wave8_physics import SENSORS,sar

router=APIRouter()
ROOT=Path(__file__).resolve().parents[1]
LAB='/orbital/sentinel'
CASE='/forensics/correlate'
HEADER={'X-Robots-Tag':'noindex','Cache-Control':'no-store'}
PARAMS=dict(vv_db=-12,vh_db=-20,base_db=-14,ndvi=.42,d_ndvi=-.1,bare_days=0,passes=1)

def directory():
    root=os.environ.get('ODC_RADAR_RELEASE')
    if not root:raise HTTPException(503,'No archive attached')
    return Path(root).resolve(strict=True)

def catalog():
    return json.loads((directory()/'catalog.json').read_bytes())

@router.get('/wave8/scenes/{name}')
def image(name:str):
    if not re.fullmatch(r'[a-f0-9]{64}\.png',name) or not any(name==entry[t]['image']
       for entry in catalog()['regions'] for t in ('earlier','later')):raise HTTPException(404)
    return FileResponse(directory()/name,media_type='image/png',headers={'X-Content-Type-Options':'nosniff'})

def study(path):
    import wave4
    satellite=path==LAB
    title='Radar archive' if satellite else 'Evidence lab'
    sub=('Compare two passes on one track. Move the divider to inspect the regional scene.'
       if satellite else 'Explore how the age and independence of observations affect a hypothetical project estimate.')
    payload=dict(page=path,index=[['Radar archive',LAB],['Evidence lab',CASE],['Capacity atlas','/twin']])
    if satellite:payload.update(catalog=catalog(),values=PARAMS)
    else:payload.update(names=LABELS,weights=SENSORS)
    layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
    nav='<a href="/twin">Capacity atlas</a><a href="/orbital/sentinel">Radar archive</a><a href="/forensics/correlate">Evidence lab</a><a href="/live/pipeline">Timeline</a>'
    layout=layout.replace('@@TITLE@@',title).replace('@@LINKS@@',nav)
    layout=layout.replace('id="dek"></p>','id="dek">'+sub+'</p>').replace('<body>','<body class="observations">')
    layout=layout.replace('</head>','<link rel="stylesheet" href="/wave8/observations.css"></head>')
    layout=layout.replace('<script src="/wave4/command.js','<script src="/wave8/observations.js"></script><script src="/wave4/command.js')
    return HTMLResponse(layout.replace('@@DATA@@',json.dumps(payload,allow_nan=False,ensure_ascii=False).replace('<','\\u003c')),headers=HEADER)

@router.get(LAB,include_in_schema=False)
def scene():return study(LAB)
@router.get(CASE,include_in_schema=False)
def evidence():return study(CASE)

@router.post('/api/v1/twin/study/{name}')
async def scenario(name:str,request:Request):
    if request.headers.get('content-type','').split(';')[0]!='application/json':raise HTTPException(415)
    raw=bytearray()
    async for part in request.stream():
        raw.extend(part)
        if len(raw)>4096:raise HTTPException(413)
    try:
        args=json.loads(raw)
        if name=='evidence':return JSONResponse(model(args),headers=HEADER)
        if name=='radar' and isinstance(args,dict) and args.keys()==PARAMS.keys():
            for key in ('bare_days','passes'):
                if type(args[key]) is not int:raise ValueError()
            if args['passes']>2000 or args['bare_days']>3650:raise ValueError()
            return JSONResponse(sar(**args),headers=HEADER)
    except (ValueError,OverflowError,RecursionError):pass
    raise HTTPException(422,'Check case inputs')
