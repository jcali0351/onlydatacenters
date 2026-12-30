"""Bounded public tools. All business reads use the engine's read-only connection."""
import asyncio
from collections import OrderedDict
from datetime import datetime, timezone
import hashlib
from ipaddress import ip_address
import json
import logging
import math
import os
import re
import secrets
import sqlite3
import threading
import time
from urllib.parse import urlsplit

from fastapi import APIRouter,Request,HTTPException
from fastapi.responses import JSONResponse,Response
from wave4 import connect,rows,grid_data
from .models import rack_physics,review_status

router=APIRouter()
VERSION='2025-11-25'
ORIGINS={'https://odcmatrix.com'}
PRIVATE={'Cache-Control':'no-store'}
SALT=secrets.token_bytes(32)
COUNTS=OrderedDict()
LOCK=threading.Lock()

def string(n=96):
    return dict(type='string',minLength=1,maxLength=n)
def enum(*choices):
    return dict(type='string',enum=list(choices))
def spec(name,desc,properties,required=()):
    return dict(name=name,description=desc,inputSchema=dict(type='object',properties=properties,
            required=list(required),additionalProperties=False),annotations=dict(readOnlyHint=True,openWorldHint=False))

TOOLS=[
 spec('search_facilities','Search public atlas sites. Names, approximate location and published capacity only.',
       dict(query=string(),metro=string(),iso_rto=string(20),min_mw=dict(type='number',minimum=0,maximum=1000000),
            limit=dict(type='integer',minimum=1,maximum=50))),
 spec('get_metro_intelligence','Read screening assumptions for a metro slug. Missing fields are unknown.',dict(slug=string()),['slug']),
 spec('compare_hardware_racks','Read two to four public hardware profiles by slug.',
      dict(system_slugs=dict(type='array',items=string(64),minItems=2,maxItems=4,uniqueItems=True)),['system_slugs']),
 spec('get_moratorium_status','Find measures by US state. Local actions and proposed bills are scoped separately.',
      dict(state_code=dict(type='string',pattern='^[A-Za-z]{2}$')),['state_code']),
 spec('simulate_rack_physics','Estimate full-load power, current and cooling water using illustrative assumptions.',
      dict(system_slug=string(64),racks=dict(type='integer',minimum=1,maximum=10000),
           cooling=enum('dry','wet','air'),power_bus=enum('415V AC','480V AC','800V DC')),
      ['system_slug','racks','cooling','power_bus']),
 spec('get_live_grid_pulse','Read one US grid region and its freshness flag. Cached readings can be stale.',
      dict(region_code=enum('PJM','ERCO','MISO','CISO','SWPP','AZPS','SOCO')),['region_code'])]
# Extra studies require an isolated preview. Ordinary Foundry or jobs flags must
# never make held legal records or simulation endpoints discoverable.
EXTENDED=os.getenv('ODC_MCP_STUDY')=='1' and os.getenv('ODC_PREVIEW')=='1'
EXTENSIONS={}
if EXTENDED:
    from wave7.services import public_tools as legal
    from wave8.services import hardware_compat as foundry
    from wave9.services import public_tools as observatory
    from .study_schema import prepare, project
    for module in (legal,foundry,observatory):
        TOOLS.extend(module.tools(spec,string,enum))
        EXTENSIONS.update(dict.fromkeys(module.NAMES,module.execute))
    prepare(TOOLS)
CATALOG={r['name']:r for r in TOOLS}

def valid(value,schema):
    if 'anyOf' in schema:return any(valid(value,s) for s in schema['anyOf'])
    kind=schema['type']
    if kind=='boolean':return type(value) is bool
    if kind=='object':
        return (type(value) is dict and set(schema['required'])<=value.keys()<=schema['properties'].keys()
                and all(valid(v,schema['properties'][k]) for k,v in value.items()))
    if kind=='array':
        return (type(value) is list and schema['minItems']<=len(value)<=schema['maxItems'] and
                all(valid(x,schema['items']) for x in value) and len(set(value))==len(value))
    if kind=='string':
        return (type(value) is str and value.isprintable() and value.strip()==value and 1<=len(value)<=schema.get('maxLength',128)
                and ('enum' not in schema or value in schema['enum']) and ('pattern' not in schema or bool(re.fullmatch(schema['pattern'],value))))
    return (type(value) in ((int,) if kind=='integer' else (int,float)) and
            schema['minimum']<=value<=schema['maximum'] and math.isfinite(value))

def measures(state=None):
    items=rows("""SELECT id,state_code,state_name,county_or_city,lat,lon,status,mw_threshold_trigger,effective_date,
               expiration_date,bill_or_order_ref,source_url,public_summary,engineer_summary,updated_utc
               FROM policy_moratoriums WHERE (? IS NULL OR state_code=?) ORDER BY state_name,county_or_city,id""",(state,state))
    for r in items:r['status']=review_status(r)
    return items

def execute(name,args):
    if name not in CATALOG or not valid(args,CATALOG[name]['inputSchema']):raise ValueError('Invalid arguments')
    result=EXTENSIONS.get(name,base_tool)(name,args)
    return project(name,result) if EXTENDED else result

def base_tool(name,args):
    if name=='search_facilities':
        sql="""SELECT f.id,f.name,f.town,f.cc,f.state,f.power_mw,f.status,g.balancing_authority_code AS iso_rto
                FROM facilities f LEFT JOIN facility_grid_metrics g ON f.id=g.facility_id WHERE 1=1"""
        vals=[]
        for key,col in [('query','f.name'),('metro','f.town'),('iso_rto','g.balancing_authority_code')]:
            if key in args:
                sql+=(' AND instr(lower('+col+'),lower(?))>0' if key=='query' else ' AND '+col+'=? COLLATE NOCASE')
                vals.append(args[key])
        if 'min_mw' in args:sql+=' AND f.power_mw>=?';vals.append(args['min_mw'])
        return dict(facilities=rows(sql+' ORDER BY f.power_mw DESC,f.id LIMIT ?',(*vals,args.get('limit',12))))
    if name=='get_moratorium_status':
        records=measures(args['state_code'].upper())
        return dict(records=records,coverage='Check local and state sources before acting. A missing record is unknown.')
    if name=='get_metro_intelligence':
        places=rows("""SELECT slug,name,state,country,iso_rto,site_count,avg_industrial_kwh,grid_wait_months,
          speed_to_power,lmp_cost,policy_safety,fiber_ixp,climate_water,latency_pop,basis_json
          FROM metro_site_scores WHERE slug=?""",(args['slug'],))
        if not places:raise LookupError()
        p=places[0];p['assumptions']=json.loads(p.pop('basis_json'))
        return p
    if name=='compare_hardware_racks':
        products=[]
        for slug in args['system_slugs']:
            match=rows('SELECT slug,name,vendor,scope,cooling,rack_kw,bus,rack_lb,source,model_note FROM hardware_systems WHERE slug=?',(slug,))
            if not match:raise LookupError()
            products.append(match[0])
        return dict(systems=products)
    if name=='simulate_rack_physics':
        match=rows('SELECT rack_kw FROM hardware_systems WHERE slug=?',(args['system_slug'],))
        if not match or not match[0]['rack_kw']:raise LookupError()
        return rack_physics(match[0]['rack_kw'],args['racks'],args['cooling'],args['power_bus'])
    if name=='get_live_grid_pulse':
        for item in grid_data()['regions']:
            if item['region_code']==args['region_code']:return item
    raise LookupError()

def accept(request,limit):
    origin=request.headers.get('origin')
    local=os.environ.get('ODC_PREVIEW')=='1'
    if origin and origin not in ORIGINS and not (local and origin in {'http://127.0.0.1:18809','http://127.0.0.1:8099'}):
        raise HTTPException(403,'Unexpected origin',headers=PRIVATE)
    # Only a reverse proxy replacing this header at the trusted edge may enable this option.
    host=request.client.host if request.client else 'unknown'
    peers=os.environ.get('ODC_EDGE_PEERS','').split(',')
    if host and host in peers and request.headers.get('x-odc-edge'):
        try:host=str(ip_address(request.headers['x-odc-edge']))
        except ValueError:raise HTTPException(400,'Invalid client address',headers=PRIVATE)
    now=int(time.monotonic()/60)
    key=(now,request.url.path,hashlib.blake2s(host.encode(),key=SALT,digest_size=12).digest())
    with LOCK:
        while COUNTS and next(iter(COUNTS))[0]<now:COUNTS.popitem(last=False)
        if COUNTS.get(key,0)>=limit or (key not in COUNTS and len(COUNTS)>=10000):
            raise HTTPException(429,'Try again later',headers={**PRIVATE,'Retry-After':'60'})
        COUNTS[key]=COUNTS.get(key,0)+1

async def message(request):
    if request.headers.get('content-type','').partition(';')[0].strip().lower()!='application/json':
        raise HTTPException(415,'Use application/json',headers=PRIVATE)
    data=bytearray()
    async for piece in request.stream():
        if len(data)+len(piece)>16384:raise HTTPException(413,'Request too large',headers=PRIVATE)
        data.extend(piece)
    def invalid(v):raise ValueError()
    result=json.loads(data,parse_constant=invalid)
    json.dumps(result,ensure_ascii=False,allow_nan=False).encode('utf-8')
    return result

def record(label,code,start):
    # Caller supplies only a known method, tool name, or constant error category.
    if label not in CATALOG and label not in ('initialize','tools/list','ping','notifications/initialized'):label='other'
    with connect(True) as db,db:
        db.execute('INSERT INTO mcp_request_log(tool_name,status_code,latency_ms,called_utc) VALUES(?,?,?,?)',
           (label,code,round((time.perf_counter()-start)*1000,2),datetime.now(timezone.utc).isoformat(timespec='seconds')))
        db.execute('DELETE FROM mcp_request_log WHERE id<(SELECT max(id)-49999 FROM mcp_request_log)')

def rpc(payload,start):
    label='other'
    ident=None
    def respond(value=None,error=None,status=200):
        record(label,status,start)
        if status==202:return Response(status_code=202,headers=PRIVATE)
        body={'jsonrpc':'2.0','id':ident}
        if error:body['error']={'code':error[0],'message':error[1]}
        else:body['result']=value
        return JSONResponse(body,status_code=status,headers=PRIVATE)
    if not isinstance(payload,dict) or payload.get('jsonrpc')!='2.0':
        return respond(error=(-32600,'Invalid Request'),status=400)
    method=payload.get('method')
    if method is None and ('result' in payload or 'error' in payload):return respond(status=202)
    if type(method) is not str or not method.isprintable():return respond(error=(-32600,'Invalid Request'),status=400)
    label=method if method in ('initialize','ping','tools/list','notifications/initialized') else 'other'
    if 'id' not in payload:return respond(status=202)
    if type(payload['id']) not in (str,int):return respond(error=(-32600,'Invalid Request'),status=400)
    ident=payload['id']
    params=payload.get('params',{})
    if not isinstance(params,dict):return respond(error=(-32602,'Invalid params'))
    if method=='initialize':
        return respond(dict(protocolVersion=VERSION,capabilities=dict(tools=dict(listChanged=False)),
            serverInfo=dict(name='odc-matrix',version='1.0.0'),instructions='Source-linked public studies. Always inspect scope, units and freshness.'))
    if method=='ping':return respond({})
    if method=='tools/list':return respond(dict(tools=TOOLS))
    if method!='tools/call':return respond(error=(-32601,'Method not found'))
    name=params.get('name')
    if type(name) is not str or name not in CATALOG:return respond(error=(-32602,'Unknown tool'))
    label=name
    try:answer=execute(name,params.get('arguments',{}))
    except ValueError:return respond(error=(-32602,'Invalid tool arguments'))
    except (LookupError,HTTPException,OSError,sqlite3.Error):
        return respond(dict(isError=True,content=[dict(type='text',text='No matching public record')]))
    return respond(dict(isError=False,structuredContent=answer,content=[dict(type='text',text=json.dumps(answer,allow_nan=False))]))

@router.get('/mcp')
def info(request:Request):
    accept(request,60)
    if 'text/event-stream' in request.headers.get('accept',''):
        return Response(status_code=405,headers={**PRIVATE,'Allow':'POST'})
    return JSONResponse(dict(name='ODC Matrix',protocolVersion=VERSION,endpoint='https://odcmatrix.com/mcp',tools=list(CATALOG),guide='/developers/mcp'),headers=PRIVATE)

@router.post('/mcp')
async def protocol(request:Request):
    start=time.perf_counter()
    accept(request,60)
    if request.headers.get('mcp-protocol-version',VERSION)!=VERSION:
        raise HTTPException(400,'Unsupported protocol version',headers=PRIVATE)
    try:payload=await message(request)
    except (ValueError,UnicodeError,RecursionError):
        return JSONResponse({'jsonrpc':'2.0','id':None,'error':{'code':-32700,'message':'Parse error'}},status_code=400,headers=PRIVATE)
    return await asyncio.to_thread(rpc,payload,start)

EVIDENCE=dict(facility=('facilities','id'),policy=('policy_moratoriums','id'))
def submit(data):
    schema=dict(type='object',properties=dict(entity_type=enum(*EVIDENCE),entity_slug=string(180),
        proposed_field=enum('name','status','power_mw','source','permit','date'),proposed_value=string(500),
        primary_source_url=string(1024),submitter_role=enum('resident','engineer','researcher','other')),
        required=['entity_type','entity_slug','proposed_field','proposed_value','primary_source_url','submitter_role'])
    if not valid(data,schema):raise ValueError()
    source=urlsplit(data['primary_source_url'])
    if source.scheme not in ('https','http') or not source.hostname or source.username is not None or source.password is not None:
        raise ValueError()
    if source.port not in (None,80,443) or '\\' in source.netloc or any(c.isspace() for c in data['primary_source_url']):raise ValueError()
    if not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,40}',source.hostname):raise ValueError()
    if source.hostname.endswith(('.internal','.local','.localhost','.invalid','.test','.example')):raise ValueError()
    if re.search(r'(?i)(?:[?&](?:access_token|auth|signature|token|key|password)=|@)',data['primary_source_url']):raise ValueError()
    if re.search(r'\b\S+@\S+\.\S+|(?:\d[ .()-]*){10}',data['proposed_value']):raise ValueError()
    table,column=EVIDENCE[data['entity_type']]
    with connect(True) as db,db:
        if not db.execute(f'SELECT 1 FROM {table} WHERE {column}=?',(data['entity_slug'],)).fetchone():raise ValueError()
        # Submissions are never fetched or published automatically.
        db.execute("""INSERT INTO community_evidence_submissions(entity_type,entity_slug,proposed_field,proposed_value,
             primary_source_url,submitter_role,submitted_utc) VALUES(:entity_type,:entity_slug,:proposed_field,:proposed_value,
             :primary_source_url,:submitter_role,strftime('%Y-%m-%dT%H:%M:%SZ','now')) ON CONFLICT DO NOTHING""",data)

@router.post('/verify')
async def evidence(request:Request):
    if os.environ.get('ODC_EVIDENCE_POST')!='1':
        raise HTTPException(405,'Read-only mode',headers={**PRIVATE,'Allow':'GET'})
    accept(request,5)
    try:
        payload=await message(request)
        await asyncio.to_thread(submit,payload)
    except (ValueError,UnicodeError,RecursionError):
        raise HTTPException(422,'Check the public record, correction and primary source URL.',headers=PRIVATE)
    return JSONResponse({'status':'pending'},status_code=202,headers=PRIVATE)
