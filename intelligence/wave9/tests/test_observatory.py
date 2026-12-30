from datetime import datetime,timezone,timedelta
import json
import math
import pytest
from scripts import swpc_hazard_sync as s

NOW=datetime(2026,12,30,8,45,tzinfo=timezone.utc)
MS=int(NOW.timestamp()*1000)
def evt(mag,id):
    return dict(id=id,geometry=dict(type='Point',coordinates=[179.9,1,13]),
                properties=dict(mag=mag,time=MS,type='earthquake',place='Reference'))
def source(k):
    return {
        'kp':[dict(time_tag='2026-12-30T06:00:00',Kp=3.33,station_count=8)],
        'seismic':dict(metadata=dict(count=2,generated=MS),features=[evt(2.45,'abcd'),evt(2.5,'abce')]),
        'tropical':dict(activeStorms=[])
    }[k],NOW-timedelta(days=2)

def test_cutoff_and_age():
    r=s.freshness(s.fetch(NOW,source),NOW)
    q=r['streams']['seismic']
    assert q['excluded']==1 and len(q['items'])==1 and q['items'][0]['mag']==2.5
    assert r['streams']['tropical']['status']=='historical'
    assert r['streams']['kp']['status']=='recent'
    assert s.freshness(r,NOW+timedelta(hours=2))['streams']['kp']['status']=='historical'

def test_proximity_across_antimeridian():
    q=s.fetch(NOW,source)['streams']['seismic']['items']
    assert s.near(1,179.9,1,-179.9)==pytest.approx(22.24,abs=.1)
    assert s.distances(q,[[1,'a',1,-179.9],[2,'b',1,179],[3,'c',5,179],[4,'d',80,30]])[0]['counts']==[1,2,3]

def test_bad_input_isolated(tmp_path):
    def missing(k):
        if k=='kp':return [dict(time_tag='2026-12-30T06:00:00',Kp=math.inf,station_count=1)],NOW
        return source(k)
    file=tmp_path/'local.observations'
    r=s.sync(file,NOW,missing)
    assert r['streams']['kp']['status']=='missing' and r['streams']['seismic']['status']=='recent'
    content=file.read_bytes()
    def broken(k):raise OSError()
    with pytest.raises(ValueError):s.sync(file,NOW,broken)
    assert file.read_bytes()==content
    with pytest.raises(ValueError):s.sync(tmp_path/'test.db',NOW,source)

def test_empty_history():
    with pytest.raises(ValueError):s.geomagnetic([])
    with pytest.raises(ValueError):s.tropical({'activeStorms':[]},None)
    with pytest.raises(ValueError):s.seismic(dict(metadata=dict(count=5,generated=MS),features=[]))

def test_ovation_boundaries_and_expiry():
    grid={'Observation Time':s.st(NOW),'Forecast Time':s.st(NOW+timedelta(minutes=30)),
          'coordinates':[[i,j,0] for i in range(360) for j in range(-90,91)]}
    grid['coordinates'][0][-1]=3
    grid['coordinates'][1][-1]=12
    grid['coordinates'][-1][-1]=62
    at,cells,valid=s.aurora(grid)
    assert sorted(cells)==[[-3,87,62],[0,-90,12]]
    streams={'aurora':dict(stamp=s.st(at),forecast=valid)}
    sample=dict(checked=s.st(at),streams=streams)
    assert s.freshness(sample,at)['streams']['aurora']['status']=='recent'
    assert s.freshness(sample,at+timedelta(minutes=31))['streams']['aurora']['status']=='historical'
    grid['coordinates'][-1]=grid['coordinates'][0]
    with pytest.raises(ValueError):s.aurora(grid)

def test_current_scale_and_estimates():
    record=dict(DateStamp='2026-12-30',TimeStamp='08:45:00',R={'Scale':'1'},G={'Scale':'0'},S={'Scale':'0'})
    _,values=s.scales({'0':record})
    assert values[1]=={'code':'R','value':1}
    record['G']['Scale']='6'
    with pytest.raises(ValueError):s.scales({'0':record})
    when,minutes=s.minute_kp([dict(time_tag=s.st(NOW),estimated_kp=1.67)]*2)
    assert when==NOW and len(minutes)==1
    with pytest.raises(ValueError):s.minute_kp([dict(time_tag=s.st(NOW),estimated_kp=-1)])

def test_index_near_poles_and_date_line():
    import sqlite3,random
    from pathlib import Path
    db=sqlite3.connect(':memory:')
    db.execute('CREATE TABLE facilities (id TEXT PRIMARY KEY,lat REAL,lon REAL)')
    db.executescript((Path(__file__).resolve().parents[1]/'migrations/009_wave9_planetary_twin.sql').read_text())
    rand=random.Random(321)
    points=[(1,-179.99),(1,179.99),(-89,62),(89.99,-170),(89.9,0),(0,0),(0,4.5)]
    points.extend((rand.uniform(-90,90),rand.uniform(-180,180)) for _ in range(1300))
    db.executemany('INSERT INTO facilities VALUES(?,?,?)',[(str(i),x,y) for i,(x,y) in enumerate(points)])
    events=[dict(lat=x,lon=y) for x,y in points[:90]]
    direct=s.distances([dict(e) for e in events],[(i,str(i),x,y) for i,(x,y) in enumerate(points)])
    assert s.indexed_distances(db,events)==direct
    assert events[0]['counts'][0]>=2
    db.close()
