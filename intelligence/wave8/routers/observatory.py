"""Read-only, same-origin study stream. A file change is the only trigger for a new batch."""
import asyncio,json,os
from collections import deque
from datetime import datetime,timezone
from functools import lru_cache
from pathlib import Path
from fastapi import APIRouter,HTTPException,Request
from fastapi.responses import HTMLResponse,JSONResponse,StreamingResponse
from starlette.concurrency import run_in_threadpool
from ..scripts.swpc_hazard_sync import distances,freshness
from .labs import locations
from .observations import HEADER

router=APIRouter()
history=deque(maxlen=12)

@lru_cache(maxsize=2)
def load(path,revision,catalog):
    data=json.loads(Path(path).read_bytes())
    distances(data['streams']['seismic']['items'],locations(catalog))
    return json.dumps(data,allow_nan=False,separators=(',',':'))

def observation():
    try:
        p=Path(os.environ['ODC_REVIEW_WEATHER'])
        stat=p.stat()
        raw=load(p,(stat.st_mtime_ns,stat.st_size),os.environ['ODC_TWIN_RELEASE'])
        return freshness(json.loads(raw),datetime.now(timezone.utc))
    except (KeyError,OSError,ValueError):raise HTTPException(503,'No batch available')

def serialize(data):
    status=''.join(stream['status'][0] for _,stream in sorted(data['streams'].items()))
    event_id=data['batch']+'-'+status
    return event_id,('id: '+event_id+'\nevent: readings\ndata: '+json.dumps(data,allow_nan=False,separators=(',',':'))+'\n\n')

def changes(log,entry,previous):
    """Send only the newest complete snapshot after a gap, never a stale backlog."""
    if not log or log[-1][0]!=entry[0]:log.append(entry)
    if previous==entry[0]:return []
    return [entry]

@router.get('/api/v1/twin/observations')
def current():return JSONResponse(observation(),headers=HEADER)

@router.get('/api/v1/stream',include_in_schema=False)
async def stream(request:Request,channel:str='observations'):
    if channel!='observations':raise HTTPException(404)
    first=await run_in_threadpool(observation)
    async def events():
        last=request.headers.get('last-event-id','')
        yield 'retry: 15000\n\n'
        for i in range(20):
            if await request.is_disconnected():break
            try:
                data=first if i==0 else await run_in_threadpool(observation)
            except HTTPException:
                yield 'event: unavailable\ndata: {}\n\n'
                break
            updates=changes(history,serialize(data),last)
            if not updates:yield ': keep-alive\n\n'
            for last,body in updates:yield body
            await asyncio.sleep(15)
    return StreamingResponse(events(),media_type='text/event-stream',headers={**HEADER,'X-Accel-Buffering':'no'})

@router.get('/live/nerve',include_in_schema=False)
def nerve():
    import wave4
    layout=(wave4.ROOT/'template.html').read_text(encoding='utf8')
    pages=[['Earth monitor','/live/nerve'],['Capacity atlas','/twin'],['Radar archive','/orbital/sentinel'],
        ['Grid cascade','/sim/grid-cascade'],['Job explorer','/jobs/radar']]
    nav=''.join(f'<a href="{href}">{name}</a>' for name,href in pages)
    layout=layout.replace('@@TITLE@@','Earth monitor').replace('@@LINKS@@',nav)
    layout=layout.replace('id="dek"></p>','id="dek">Read recent observations alongside the atlas. Distance to a site cannot establish damage or a service disruption.</p>').replace('<body>','<body class="monitor">')
    layout=layout.replace('</head>','<link rel="stylesheet" href="/wave8/observatory.css"></head>')
    layout=layout.replace('<script src="/wave4/command.js','<script src="/wave8/observatory.js"></script><script src="/wave4/command.js')
    return HTMLResponse(layout.replace('@@DATA@@',json.dumps(dict(page='/live/nerve',index=pages))),headers=HEADER)
