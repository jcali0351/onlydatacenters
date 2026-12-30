"""Read-only, same-origin study stream. A file change is the only trigger for a new batch."""
import asyncio,json,os,sqlite3
from contextlib import closing
from collections import deque
from datetime import datetime,timezone
from functools import lru_cache
from pathlib import Path
from fastapi import APIRouter,HTTPException,Request
from fastapi.responses import HTMLResponse,JSONResponse,StreamingResponse
from starlette.concurrency import run_in_threadpool
from ..scripts.swpc_hazard_sync import indexed_distances,freshness
from .observations import HEADER

router=APIRouter()
history=deque(maxlen=500)

@lru_cache(maxsize=2)
def load(path,revision,snapshot):
    data=json.loads(Path(path).read_bytes())
    with closing(sqlite3.connect(snapshot.as_uri()+'?mode=ro',uri=True)) as db:
        db.execute('PRAGMA mmap_size=2147483648')
        indexed_distances(db,data['streams']['seismic']['items'])
    return json.dumps(data,allow_nan=False,separators=(',',':'))

def observation():
    try:
        p=Path(os.environ['ODC_REVIEW_WEATHER'])
        stat=p.stat()
        raw=load(p,(stat.st_mtime_ns,stat.st_size),Path(os.environ['ODC_DB_PATH']).resolve(strict=True))
        from ..scripts.bgp_sentinel_daemon import attach
        now=datetime.now(timezone.utc)
        data=freshness(json.loads(raw),now)
        attach(data,os.environ.get('ODC_ROUTING_FILE'),now)
        return data
    except (KeyError,OSError,ValueError,sqlite3.Error):raise HTTPException(503,'No batch available')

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
    if channel.startswith('forum:'):
        from ..services.evidence import stream as discussion
        return discussion(request,channel[6:])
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
        ['Optical links','/sim/scale-across'],['Bill of materials','/tools/bom-studio']]
    nav=''.join(f'<a href="{href}">{name}</a>' for name,href in pages)
    layout=layout.replace('@@TITLE@@','Earth monitor').replace('@@LINKS@@',nav)
    layout=layout.replace('id="dek"></p>','id="dek">Read recent observations alongside the atlas. Distance to a site cannot establish damage or a service disruption.</p>').replace('<body>','<body class="monitor">')
    layout=layout.replace('</head>','<link rel="stylesheet" href="/wave9/observatory.css"></head>')
    layout=layout.replace('<script src="/wave4/command.js','<script src="/wave9/observatory.js"></script><script src="/wave4/command.js')
    return HTMLResponse(layout.replace('@@DATA@@',json.dumps(dict(page='/live/nerve',index=pages))),headers=HEADER)

@router.get('/api/v1/twin/context')
def extra_layers():
    """Optional snapshots have their own dates, independent of the capacity year."""
    from .observations import catalog
    from ..scripts.cdse_sar_poller import REGIONS
    result={'aurora':[],'quakes':[],'radar':[],'cranes':[]}
    try:
        from ..scripts.faa_oeaaa_sync import SOURCE
        snapshot=json.loads(Path(os.environ['ODC_CRANE_FILE']).read_bytes())
        for r in snapshot['items']:
            label='Crane · '+r['city'].title()+', '+r['state']+' · '+str(r['height_ft'])+' ft AGL'
            note='FAA '+r['ref']+' · '+r['action']+' '+r['date']+' · file '+snapshot['modified'][:10]
            result['cranes'].append([r['lat'],r['lon'],label,note,SOURCE])
    except (OSError,KeyError,ValueError):pass
    try:
        for region in catalog()['regions']:
            key=region['key']
            name,lon,lat=REGIONS[key]
            note='Sentinel-1 · '+region['earlier']['date'][:10]+' to '+region['later']['date'][:10]
            result['radar'].append([lat,lon,name,note,'/orbital/sentinel?region='+key])
    except (HTTPException,OSError,KeyError,ValueError):pass
    try:
        sources=observation()['streams']
        for row in sources['seismic']['items']:
            note='USGS · '+row['at'][:16].replace('T',' ')+' UTC'
            result['quakes'].append([row['lat'],row['lon'],'M '+str(row['mag'])+' · '+row['place'],note,
                                    'https://earthquake.usgs.gov/earthquakes/eventpage/'+row['id']])
        grid=sources.get('aurora',{})
        if grid.get('forecast'):
            note='NOAA · '+grid['forecast'][:16].replace('T',' ')+' UTC · 3° cell'
            for x,y,z in grid['items']:
                result['aurora'].append([y+1.5,x+1.5,'Aurora forecast · '+str(z),note,'/live/nerve'])
    except HTTPException:pass
    return JSONResponse(result,headers=HEADER)
