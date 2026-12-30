"""Private hiring dashboard, sourced exclusively from the approved public snapshot."""
from datetime import datetime,timezone
import json,os,sqlite3
from fastapi import APIRouter,HTTPException
from fastapi.responses import HTMLResponse,JSONResponse
from ..scripts.index_openings import search,FAMILIES
from .observations import HEADER
from .labs import PAGES

router=APIRouter()

@router.get('/api/v1/twin/openings')
def openings(q:str='',family:str='',employer:str='',paid:bool=False,band:int=-1,page:int=0):
    path=os.getenv('ODC_REVIEW_OPENINGS')
    if not path:raise HTTPException(503,'No recent job data')
    try:
        data=search(path,datetime.now(timezone.utc),q.strip(),family,employer,paid,band,page)
        return JSONResponse(data,headers=HEADER)
    except ValueError as e:
        if str(e)=='Refresh required':raise HTTPException(503,'Refresh required')
        raise HTTPException(422,'Check filters')
    except (OSError,sqlite3.DatabaseError):raise HTTPException(503,'No recent job data')

@router.get('/jobs/radar',include_in_schema=False)
def hiring():
    import wave4
    payload=dict(page='/jobs/radar',families=FAMILIES,
        index=[['Job explorer','/jobs/radar'],['Careers','/jobs/'],['Career paths','/careers/radar'],['Capacity atlas','/twin'],*PAGES[:4]])
    layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
    nav='<a href="/jobs/radar">Job explorer</a><a href="/careers/radar">Career paths</a><a href="/sim/grid-cascade">Simulators</a><a href="/twin">Capacity atlas</a>'
    layout=layout.replace('@@TITLE@@','Job explorer').replace('@@LINKS@@',nav)
    layout=layout.replace('id="dek"></p>','id="dek">Find openings on employer boards. Compare disclosed pay and try an engineering exercise for the role.</p>').replace('<body>','<body class="hiring">')
    layout=layout.replace('</head>','<link rel="stylesheet" href="/wave9/jobs-radar.css"></head>')
    layout=layout.replace('<script src="/wave4/command.js','<script src="/wave9/jobs-radar.js"></script><script src="/wave4/command.js')
    return HTMLResponse(layout.replace('@@DATA@@',json.dumps(payload,allow_nan=False).replace('<','\\u003c')),headers=HEADER)
