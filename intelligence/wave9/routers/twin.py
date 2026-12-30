"""Serve reviewed files only. The route never queries a facility record."""
from fastapi import APIRouter,HTTPException,Request
from fastapi.responses import FileResponse,HTMLResponse,Response
from pathlib import Path
import json,os

router=APIRouter()
ROOT=Path(__file__).resolve().parents[1]
FILES={'pow-worker.js':'js/workers','forum.css':'css','forum.js':'js','observatory.css':'css','observatory.js':'js','jobs-radar.css':'css','jobs-radar.js':'js','labs.css':'css','labs.js':'js','grid-rk4-worker.js':'js/workers','observations.css':'css','observations.js':'js','twin.css':'css','wave9-twin-gl.js':'js','wave9-twin.js':'js'}

def directory():
    path=os.environ.get('ODC_TWIN_RELEASE')
    if not path:raise HTTPException(503,'Atlas unavailable')
    root=Path(path).resolve(strict=True)
    if not (root/'catalog.json').is_file():raise HTTPException(503,'Atlas incomplete')
    return root

@router.get('/api/v1/twin/pack.bin')
def binary(request:Request,year:int=2026):
    if not 2020<=year<=2032:raise HTTPException(422,'Choose a year from 2020 to 2032')
    root=directory()/str(year)
    manifest=json.loads((root/'current.json').read_bytes())
    encodings=[e.strip().lower() for e in request.headers.get('accept-encoding','').split(',')]
    use_br='br' in encodings
    sig=manifest['br_sha256' if use_br else 'sha256']
    headers={'Vary':'Accept-Encoding','Cache-Control':'public, max-age=60, no-transform','ETag':'"'+sig+'"'}
    if request.headers.get('if-none-match')==headers['ETag']:return Response(status_code=304,headers=headers)
    if use_br:headers['Content-Encoding']='br'
    return FileResponse(root/manifest['brotli' if use_br else 'file'],media_type='application/octet-stream',headers=headers)

@router.get('/api/v1/twin/catalog')
def catalog():
    return FileResponse(directory()/'catalog.json',media_type='application/json',headers={'Cache-Control':'no-cache'})

@router.get('/wave9/{name}')
def asset(name:str):
    if name not in FILES:raise HTTPException(404)
    return FileResponse(ROOT/'static'/FILES[name]/name)

@router.get('/twin')
def twin():
    directory()
    return HTMLResponse((ROOT/'templates/twin.html').read_text(encoding='utf8'),headers={'X-Robots-Tag':'noindex'})

from .observations import router as study_router
router.include_router(study_router)

from .labs import router as lab_router
router.include_router(lab_router)

from .wave9_jobs import router as hiring_router
router.include_router(hiring_router)

from .observatory import router as monitor_router
router.include_router(monitor_router)

from .wave9_forum import router as forum_router
router.include_router(forum_router)
