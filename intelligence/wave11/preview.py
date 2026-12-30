"""Local Foundry preview on loopback. All writes go to a temporary public projection."""
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import argparse
import json
import os
import sqlite3
import sys

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
import uvicorn

ROOT=Path(__file__).resolve().parents[2]
sys.path[:0]=[str(ROOT/'intelligence'),str(ROOT/'intelligence/wave3')]
from conduit import engine, ROUTES
from wave11.verify_projection import project
from wave8.routers import foundry
import wave3


def public(name):
    url='https://odcmatrix.com/api/v1/intelligence/'+name
    with urlopen(url,timeout=25) as response:
        if response.status!=200 or response.geturl()!=url:
            raise RuntimeError('Check public source')
        return json.loads(response.read(3_000_000))


def create(directory):
    path=Path(directory)/'preview.db'
    os.environ.update(ODC_DB_PATH=str(path),ODC_FOUNDRY='1',ODC_WAVE4='0')
    systems=public('hardware')
    topics=public('catalog')
    pulse=public('pulse')
    with closing(sqlite3.connect(path)) as db:
        summary=project(db,systems)
    pulse.update(skus=summary['skus'],vendors=summary['vendors'],
                 photos=summary['photo_subjects'],quotes=summary['price_rows'])
    wave3.hardware=lambda: systems
    wave3.catalog=lambda: topics
    app=FastAPI(openapi_url=None,docs_url=None,redoc_url=None)
    app.add_middleware(TrustedHostMiddleware,allowed_hosts=['127.0.0.1','localhost'])
    app.include_router(foundry.router)
    media=ROOT/'static/media'
    manifest=dict(models=sorted(f.stem for f in (ROOT/'static/models/glb').glob('*.glb')),
                  categories=sorted(f.stem for f in (media/'categories').glob('*.mp4')),
                  tours={f.stem:json.loads(f.read_bytes())['chapters'] for f in (media/'tours').glob('*.json')})

    @app.get('/api/v1/intelligence/pulse')
    def counts():
        return pulse

    @app.get('/static/odc-assets.json')
    def assets():
        return manifest

    @app.get('/studio/vendor/three.module.min.js')
    def three():
        return FileResponse(ROOT/'vendor/three.module.min.js')

    @app.get('/wave3/{name}')
    def source(name:str):
        if name not in wave3.files:
            raise HTTPException(404)
        return FileResponse(wave3.root/name)

    @app.get('/spotter')
    def spotter():
        return HTMLResponse(wave3.html('/spotter'))

    @app.get('/verify')
    def verify():
        return HTMLResponse("""<!doctype html><html lang="en"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Verify | ODC Matrix</title><link rel="stylesheet" href="/wave3/style.css">
        </head><body>@@BUSBAR@@<main><h1>Bill verification</h1></main></body></html>""")

    @app.middleware('http')
    async def preview(request,call_next):
        response=await call_next(request)
        if response.status_code==200 and response.headers.get('content-type','').startswith('text/html'):
            text=(b''.join([part async for part in response.body_iterator])).decode()
            text=engine(text,request.url.path).replace('</title>',' · Local preview</title>',1)
            response=HTMLResponse(text,headers={'X-Robots-Tag':'noindex','Cache-Control':'no-store'})
        response.headers['Referrer-Policy']='no-referrer'
        return response

    app.mount('/static',StaticFiles(directory=ROOT/'static'))

    @app.get('/{dest:path}')
    def other(dest:str):
        if not dest:
            return RedirectResponse('/tech/hardware')
        if '/'+dest in ROUTES or dest=='index.html':
            return RedirectResponse('https://odcmatrix.com/'+dest,302)
        raise HTTPException(404)

    return app


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=18521)
    args=parser.parse_args()
    with TemporaryDirectory(prefix='odc-foundry-') as directory:
        uvicorn.run(create(directory),host='127.0.0.1',port=args.port,access_log=False)
