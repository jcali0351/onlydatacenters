import os
from pathlib import Path
from fastapi import FastAPI,HTTPException
from fastapi.responses import FileResponse
from .services.members import initialize
from .routers.wave8_forum import router

ROOT=Path(__file__).resolve().parent
storage=Path(os.environ['ODC_FORUM_DB'])
if not storage.exists():initialize(storage)
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
app.include_router(router)

@app.get('/forum-assets/{name}')
def asset(name:str):
    if name not in ('forum.css','forum.js','pow-worker.js'):raise HTTPException(404)
    return FileResponse(ROOT/'static'/name,headers={'Cache-Control':'public,max-age=60','X-Content-Type-Options':'nosniff'})

@app.get('/internal/health')
def health():
    from .services.members import database
    with database() as db:db.execute('SELECT 1 FROM moderator').fetchone()
    return {'ok':True}
