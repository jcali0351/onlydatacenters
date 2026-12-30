import json,os,math,sqlite3
from datetime import date,datetime,timezone
from pathlib import Path
import pytest
from wave5.models import distance,score,rack_physics,rtt_ms,sync_seconds,review_status,AXES,PRESETS
from wave5.seed import load,prepare
from wave5.connectors.iso_lmp import parse,ZONES

def test_footprint():
    assert abs(distance(0,0,0,1)-111.195)<.01
    assert abs(distance(0,179,0,-179)-222.39)<.01
    assert distance(90,0,90,0)==0
    for limit in (10,25,50):
        assert rtt_ms(100*limit/1.35)==pytest.approx(limit)
    assert sync_seconds(1000,400)==pytest.approx(sync_seconds(1000,1600)*4)

@pytest.mark.parametrize('count',[0,-1,False,10001,3.1])
def test_rack_quantity(count):
    with pytest.raises(ValueError):rack_physics(227,count,'dry','415V AC')

def test_heat():
    r=rack_physics(227,4,'dry','800V DC')
    assert r['facility_kw']==1016.96 and r['water_l_day']==871.68
    assert r['ideal_rack_amps']==283.75

def test_sources():
    places=load('power')
    assert len({x['id'] for x in places})==len(places)>=20
    for r in places:
        assert r['source_url'].startswith('https://') and r['location_basis']
        assert -130<r['lon']<-65 and 20<r['lat']<55
    rules=load('policy')
    assert len(rules)>=18 and all(r['source_url'].startswith('https://') for r in rules)
    assert {r['id'] for r in rules if r['status']=='PROPOSED'}>={'tx-sb293','tx-hb529'}
    deq=next(r for r in rules if r['id']=='or-deq')
    assert review_status(deq,date(2027,6,30))=='ACTIVE_HALT'
    assert review_status(deq,date(2027,7,1))=='REVIEW'

def test_pivots():
    roles=load('roles')
    assert len(roles)==12
    for r in roles:
        assert 0<r['annual_low']<r['annual_high'] and r['source_url'].startswith('https://www.bls.gov/')
        assert r['period']=='May 2025' and json.loads(r['trade_paths'])
    assert any('Commercial electrician' in json.loads(r['trade_paths']) for r in roles)

def test_prices():
    # Exercise the public CSV schema including negative prices and a repeated DST hour.
    def sample(stamp,values=ZONES):
        return ('Time Stamp,Name,LBMP ($/MWHr),Marginal Cost Losses ($/MWHr),Marginal Cost Congestion ($/MWHr)\n'+
                ''.join(f'{stamp},{name},-2.75,0.25,6.50\n' for name in values)).encode()
    t=datetime(2026,11,1,6,18,tzinfo=timezone.utc)
    s='11/01/2026 01:15:00'
    rows=parse(sample(s),t)
    assert len(rows)==11 and all(x[3]==3.5 and x[-2]=='2026-11-01T06:15:00Z' for x in rows)
    for bad in (sample(s,{'WEST'}),sample('11/01/2026 13:00:00'),sample(s).replace(b'-2.75',b'NaN')):
        with pytest.raises(ValueError):parse(bad,t)

def test_migrated_copy(tmp_path):
    path=os.getenv('ODC_DB_PATH')
    if not path:pytest.skip('Requires the private staging copy')
    with sqlite3.connect(Path(path).as_uri()+'?mode=ro',uri=True) as db,sqlite3.connect(tmp_path/'copy.db') as test:
        db.backup(test)
        assert prepare(test)==prepare(test)
        test.row_factory=sqlite3.Row
        cities=list(test.execute('SELECT * FROM metro_site_scores'))
        assert len(cities)>=50
        assert all(0<=score(city,w)<=100 for w in PRESETS.values() for city in cities)
        assert len({max(cities,key=lambda r:score(r,w))['slug'] for w in PRESETS.values()})>1
        with pytest.raises(ValueError):score(cities[0],[0]*6)
        assert score(dict.fromkeys(AXES,None),list(PRESETS.values())[0])==50
        assert not test.execute('pragma foreign_key_check').fetchall()
