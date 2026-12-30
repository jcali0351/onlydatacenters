from datetime import datetime,timedelta,timezone
from zipfile import ZipFile
import io,json,pytest
from scripts import faa_oeaaa_sync as faa,bgp_sentinel_daemon as ris

NOW=datetime(2026,12,30,7,0,tzinfo=timezone.utc)

def obstacle(**kw):
    raw=dict.fromkeys(faa.FIELDS,'')
    raw.update({'TYPE':'CRANE','OAS':'11-000123','COUNTRY':'US','VERIFIED STATUS':'O','ACTION':'A',
        'STATE':'MA','CITY':'Example','LATDEC':'42.5','LONDEC':'-71','JDATE':'2026280','AGL':'00200'})
    raw.update(kw)
    return raw

def test_obstacle_status_date_and_measurements():
    r=faa.crane(obstacle(),NOW.date())
    assert r['height_ft']==200 and r['date']=='2026-10-07'
    for kw in ({'ACTION':'D'},{'ACTION':'R'},{'VERIFIED STATUS':'U'},{'TYPE':'TOWER'},{'JDATE':'2004001'}):
        assert faa.crane(obstacle(**kw),NOW.date()) is None
    for kw in ({'LATDEC':'nan'},{'JDATE':'2026366'},{'AGL':'0'}):
        with pytest.raises(ValueError):faa.crane(obstacle(**kw),NOW.date())

def test_obstacle_archive():
    def archive(rows):
        file=io.BytesIO()
        with ZipFile(file,'w') as z:z.writestr('DOF.CSV',','.join(faa.FIELDS)+'\n'+rows)
        return faa.parse(file,NOW)
    line=','.join(obstacle().values())+'\n'
    assert len(archive(line))==1
    with pytest.raises(ValueError):archive(line+line)
    with pytest.raises(ValueError):archive('partial')

def test_ris_aggregate_only(tmp_path):
    entry=dict(type='UPDATE',timestamp=NOW.timestamp(),host=ris.HOST+'.ripe.net',peer='private',
               announcements=[dict(prefixes=['example','another'])],withdrawals=['third'])
    raw=(json.dumps(dict(type='ris_message',data=entry))+'\n').encode()
    assert ris.count(raw,NOW.timestamp()+180) is None
    result=ris.capture(io.BytesIO(raw*6),5,iter([0,0,1,2,3,4,5]).__next__,lambda:NOW)
    assert result['items'][3]==dict(announced=2,withdrawn=1,updates=1)
    assert 'private' not in json.dumps(result) and 'example' not in json.dumps(result)
    path=tmp_path/'test.routing'
    path.write_text(json.dumps(result))
    for t,expected in [(100,'recent'),(400,'historical')]:
        data=dict(batch='id',streams={})
        ris.attach(data,path,NOW+timedelta(seconds=t))
        assert data['streams']['routing']['status']==expected and data['batch']!='id'
    with pytest.raises(ValueError):ris.capture(io.BytesIO(b''),10)
    data=dict(batch='id',streams={})
    result['items'][0]['peer']='private'
    path.write_text(json.dumps(result))
    ris.attach(data,path,NOW)
    assert data['batch']=='id' and not data['streams']
