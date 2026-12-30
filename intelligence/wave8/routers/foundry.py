"""Read-only hardware workspace. Project contents remain in the URL or in the browser."""
from contextlib import closing
from pathlib import Path
from html import escape
import json,re
from fastapi import APIRouter,HTTPException,Request,Query
from fastapi.responses import HTMLResponse,FileResponse,RedirectResponse,Response
from ..services.hardware_compat import connection,offers,search,TITLES,evaluate,report_text

ROOT=Path(__file__).resolve().parents[1]/'static'
router=APIRouter()
ALIASES={'vendor':'/tech/vendors','vendors':'/tech/vendors','hardware':'/tech/hardware',
         'gear':'/tech/hardware','rack':'/tools/bom-studio'}
def redirect(target):
    def go():return RedirectResponse(target,status_code=301)
    return go
for slug,target in ALIASES.items():router.add_api_route('/'+slug,redirect(target))

@router.get('/static/img/hardware/{name}')
def photo(name:str):
    if not re.fullmatch(r'[a-z0-9-]+-(480|1200|2400)\.webp',name):raise HTTPException(404)
    f=ROOT/'img/hardware'/name
    if not f.is_file():raise HTTPException(404)
    return FileResponse(f,headers={'Cache-Control':'public, max-age=86400'})

@router.get('/foundry-assets/{name}')
def asset(name:str):
    if name not in ('workshop.js','workshop.css'):raise HTTPException(404)
    return FileResponse(ROOT/name)

@router.get('/api/v1/foundry/search')
def lookup(q:str=Query('',max_length=100),category:str='',offset:int=Query(0,ge=0,le=10000),scope:str='sku'):
    with closing(connection()) as db:
        if scope == 'vendors':
            items=[dict(v) for v in db.execute(
                'SELECT vendor_id, vendor_name FROM hardware_vendors ORDER BY vendor_name')]
            return {'total':len(items),'items':items}
        if scope == 'pins':
            items=[dict(row) for row in db.execute(
                'SELECT s.sku_id,s.sku_name,v.vendor_name FROM hardware_skus s '
                'JOIN hardware_vendors v USING(vendor_id) ORDER BY v.vendor_name,s.sku_name,s.sku_id')]
            return {'total':len(items),'items':items}
        if scope != 'sku':raise HTTPException(400)
        return search(db,q,category,limit=24,offset=offset)

@router.post('/api/v1/foundry/check')
async def check(request:Request):
    if request.headers.get('content-type','').split(';')[0]!='application/json':raise HTTPException(415)
    buf=bytearray()
    async for b in request.stream():
        if len(buf)+len(b)>12000:raise HTTPException(413)
        buf.extend(b)
    try:
        obj=json.loads(buf)
        if not isinstance(obj,dict) or 'items' not in obj or not obj.keys()<={'items','link_m','floor','rate','schedule'}:raise ValueError()
        from starlette.concurrency import run_in_threadpool
        def run():
            with closing(connection()) as db:return evaluate(db,**obj)
        result=await run_in_threadpool(run)
        return Response(report_text(result),media_type='application/json',headers={'Cache-Control':'no-store'})
    except (ValueError,TypeError,OverflowError,RecursionError):raise HTTPException(422,'Check quantities and units')

def dataset(db):
    from ..scripts import hardware_media_sync
    vendors=[dict(v) for v in db.execute('SELECT * FROM hardware_vendors ORDER BY vendor_name')]
    photos=[dict(r) for r in db.execute('SELECT * FROM hardware_media_assets ORDER BY sort_order,media_id')]
    hardware_media_sync.credit_links(photos)
    rates=offers(db)
    skus=[dict(r) for r in db.execute("""SELECT s.*,v.vendor_name FROM hardware_skus s
        JOIN hardware_vendors v USING(vendor_id) ORDER BY s.power_kw DESC, s.sku_id""")]
    reference=json.loads((ROOT.parent/'data/transformer_bids.json').read_bytes())
    return dict(vendors=vendors,photos=photos,rates=rates,skus=skus,categories=TITLES,
                transformerBids=reference)

@router.get('/tech/hardware')
@router.get('/tech/hardware/compare')
@router.get('/tech/hardware/{sku}')
@router.get('/tech/vendors')
@router.get('/tech/vendors/{vendor}')
@router.get('/tools/bom-studio')
def page(request:Request,sku:str='',vendor:str=''):
    import wave3
    path=request.url.path
    with closing(connection()) as db:
        data=dataset(db)
    title={'/tech/hardware':'Hardware index','/tech/hardware/compare':'Compare hardware',
           '/tech/vendors':'Vendor directory','/tools/bom-studio':'Bill of materials'}.get(path)
    if not title:
        if path.startswith('/tech/vendors/'):
            title=next((v['vendor_name'] for v in data['vendors'] if v['vendor_id']==vendor),None)
        else:title=next((r['sku_name'] for r in data['skus'] if r['sku_id']==sku),None)
    if not title:raise HTTPException(404)
    html=wave3.html('/tech/hardware').replace('<title>Hardware |','<title>'+escape(title)+' |')
    html=html.replace('</head>','<link rel="stylesheet" href="/foundry-assets/workshop.css"></head>')
    if path!='/tech/hardware':
        heading='<h1>'+escape(title)+'</h1>'
        card=next((r for r in data['skus'] if r['sku_id']==sku),None)
        if card:
            heading+='<p>'+escape(card['vendor_name'])+' · '+escape(TITLES[card['category_slug']])+'</p>'
            heading+='<a href="'+escape(card['datasheet_url'])+'">Manufacturer reference</a>'
        html=html.split('<main>')[0]+'<main><div id="foundry-view">'+heading+'</div></main>'+html.split('</main>')[1]
    js=json.dumps(data,separators=(',',':'),ensure_ascii=False,allow_nan=False).replace('<','\\u003c')
    html=html.replace('</body>',f'<script id="inventory" type="application/json">{js}</script><script src="/foundry-assets/workshop.js"></script></body>')
    return HTMLResponse(html,headers={'X-Robots-Tag':'noindex','Cache-Control':'no-store'})
