import os,sqlite3,sys,json
from pathlib import Path
import pytest

sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from wave7.routers import wave7_legal as w
from wave7.scripts import seed_wave7 as seed

@pytest.fixture
def cases(monkeypatch,tmp_path):
    path=tmp_path/'case.db'
    with sqlite3.connect(path) as db:seed.prepare(db,study=True)
    monkeypatch.setenv('ODC_PREVIEW','1')
    monkeypatch.setenv('ODC_LEGAL_STUDY_DB',str(path))
    return w.catalog()

def test_closed(cases,monkeypatch,tmp_path):
    assert len(cases)==18
    path=os.environ['ODC_LEGAL_STUDY_DB']
    monkeypatch.setenv('ODC_DB_PATH',path)
    monkeypatch.setenv('ODC_PREVIEW','0')
    assert not w.catalog()
    with pytest.raises(w.HTTPException):w.model({}, {})
    with sqlite3.connect(path) as con:
        con.execute('CREATE TABLE facilities (id TEXT)')
    monkeypatch.setenv('ODC_PREVIEW','1')
    with pytest.raises(w.HTTPException):w.catalog()

@pytest.mark.parametrize('key,value',[('power_factor',0),('credit',[]),('stall',1),('term_years',14),
     ('utilization',1.01),('discount',float('nan')),('households',False),('utility','x'),
     ('source_url','https://invalid.example/'),('it_mw',1e300),('refresh_years',2)])
def test_invalid(cases,key,value):
    with pytest.raises(ValueError):w.model(cases,{key:value},True)

def test_bounds(cases):
    low=w.model(cases,dict(utility='ky',it_mw=38,power_factor=.95))['result']
    high=w.model(cases,dict(utility='ky',it_mw=38.1,power_factor=.95))['result']
    assert low['meter_mva']==50 and not low['applicable']
    assert high['meter_mva']>50 and high['applicable']

def test_cross_study(cases):
    for key in cases:
        for years in [15,20]:
            for stop in [True,False]:
                v=dict(utility=key,term_years=years,early_exit=stop,ciac_usd=5000000,stall=True)
                a,b=[w.model(cases,v,f)['result'] for f in (False,True)]
                assert len(a['annual'])==years and len(b['annual'])==20
                if stop:assert not any(r['tariff_usd'] for r in b['annual'][5:])
                assert abs(sum(r['tariff_usd'] for r in b['annual'])-a['nominal_usd'])<.2
                if a['applicable']:
                    assert abs(sum(r['tariff_usd']+r['corporate_tax_usd'] for r in b['annual'][:10])-b['combined_ten_year_usd'])<.2
                else:assert b['combined_ten_year_usd'] is None

def test_pause(cases):
    a,b=[w.model(cases,dict(refresh_pause=p),True)['result'] for p in (False,True)]
    assert a['annual'][5]['refresh']
    assert not b['annual'][5]['refresh'] and b['annual'][6]['refresh']
    assert a['annual'][5]['net_local_usd']>b['annual'][5]['net_local_usd']
