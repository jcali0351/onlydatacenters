"""HTTP integration runs only against an isolated engine snapshot."""
import json, os, sqlite3, uuid
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
import pytest

BASE='http://127.0.0.1:8099'
def body(obj,path='/mcp',code=200,origin=BASE):
    raw=json.dumps(obj).encode()
    req=Request(BASE+path,raw,headers={'Content-Type':'application/json','Accept':'application/json, text/event-stream','Origin':origin})
    try:
        with urlopen(req,timeout=10) as r:
            assert r.status==code
            assert r.headers.get('Cache-Control')=='no-store'
            return json.load(r) if code!=202 or path=='/verify' else None
    except HTTPError as e:
        assert e.code==code,(e.code,code)
        return json.load(e)

def call(method,params=None):
    return body(dict(jsonrpc='2.0',id=5,method=method,params=params or {}))

@pytest.fixture
def db():
    assert os.getenv('ODC_PREVIEW')=='1'
    path=Path(os.environ['ODC_DB_PATH']).resolve(strict=True)
    assert path.name=='odc_staging_staging.db'
    con=sqlite3.connect(path)
    try:yield con
    finally:con.close()

def test_initialize(db):
    r=call('initialize',dict(clientInfo={'name':'odc-check','version':'1'},protocolVersion='2025-11-25',capabilities={}))
    assert r['id']==5 and r['result']['protocolVersion']=='2025-11-25'
    assert body(dict(jsonrpc='2.0',method='notifications/initialized'),code=202) is None
    assert len(call('tools/list')['result']['tools'])==6
    assert call('not-a-tool')['error']['code']==-32601
    assert body({},code=403,origin='https://unrelated.example')['detail']=='Unexpected origin'
    assert body([],code=400)['error']['code']==-32600

def test_six_tools(db):
    start=db.execute('SELECT count(*) FROM mcp_request_log').fetchone()[0]
    def use(name,**args):
        result=call('tools/call',dict(name=name,arguments=args))['result']
        assert not result['isError']
        data=result['structuredContent']
        assert json.loads(result['content'][0]['text'])==data
        assert not any('"'+k+'"' in json.dumps(data) for k in ['pdb','nets','ix','verified_specs','peeringdb_id'])
        return data
    assert use('search_facilities',metro='Ashburn',limit=2)['facilities'][0]['town']=='Ashburn'
    assert use('get_metro_intelligence',slug='ashburn-va-us')['site_count']>10
    assert len(use('compare_hardware_racks',system_slugs=['vr200-nvl72','gb300'])['systems'])==2
    assert len(use('get_moratorium_status',state_code='OR')['records'])>=3
    assert use('simulate_rack_physics',system_slug='vr200-nvl72',cooling='dry',racks=2,power_bus='415V AC')['it_kw']==454
    assert use('get_live_grid_pulse',region_code='PJM')['demand_mw']>0
    assert db.execute('select count(*) from mcp_request_log').fetchone()[0]==start+6
    assert [r[1] for r in db.execute('pragma table_info(mcp_request_log)')]==['id','tool_name','status_code','latency_ms','called_utc']
    assert not any(x in str(list(db.execute('select * from mcp_request_log'))) for x in ['Ashburn','127.0.0.1','odc-check'])
    for args in [{'limit':5000},{'fields':['verified_specs']},{'limit':True},{'min_mw':-1}]:
        assert call('tools/call',dict(name='search_facilities',arguments=args))['error']['code']==-32602

def test_review(db):
    key='preview-'+uuid.uuid4().hex.translate(str.maketrans("0123456789","abcdefghij"))
    obj=dict(entity_type='policy',entity_slug='or-deq',submitter_role='other',proposed_field='source',proposed_value=key)
    assert body(obj,'/verify',422)
    obj['primary_source_url']='https://www.oregon.gov/'
    try:
        assert body(obj,'/verify',202)=={'status':'pending'}
        assert db.execute('SELECT status FROM community_evidence_submissions WHERE proposed_value=?',(key,)).fetchall()==[('pending',)]
        with urlopen(BASE+'/verify') as r:
            assert key.encode() not in r.read()
    finally:
        with db:db.execute("DELETE FROM community_evidence_submissions WHERE status='pending' AND proposed_value=?",(key,))
    assert db.execute('SELECT count(*) FROM community_evidence_submissions WHERE proposed_value=?',(key,)).fetchone()[0]==0
