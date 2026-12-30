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
