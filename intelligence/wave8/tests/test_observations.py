from pathlib import Path
import json,sys
import pytest
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from wave8.scripts import cdse_sar_poller as c
from wave8.scripts.forensic_bayesian_fuser import model

def sample(day=1,orbit=4,direction="ascending",mission='D'):
    return {'id':'S1'+mission+'_IW_GRDH_1SDV_'+'0'*45,'collection':'sentinel-1-grd',
        'properties':{'datetime':f'2026-10-{day:02d}T01:00:01+02:00','sat:relative_orbit':orbit,
                      'sat:orbit_state':direction,'sar:polarizations':['VH','VV']},
        'geometry':{'type':'Polygon','coordinates':[[[0,0],[0,4],[4,4],[4,0],[0,0]]]},
        'assets':{'thumbnail':{'href':'https://catalogue.dataspace.copernicus.eu/odata/v1/Assets(87654321-aaaa-bbbb-cccc-000000000000)/$value'}}}

def test_track_dates_and_footprint():
    rows=[sample(14),sample(2),sample(2),sample(13,orbit=6),sample(16,mission='C'),sample(13,direction='descending')]
    groups=c.group(rows,1,1)
    assert len(groups)==1 and [r['date'] for r in groups[0]]==['2026-10-01T23:00:01+00:00','2026-10-13T23:00:01+00:00']
    assert not c.group(rows,10,1)
    r=rows[0]
    r['geometry']['coordinates'].append([[0,0],[0,2],[2,2],[2,0],[0,0]])
    assert c.parse(r,1,1) is None
    assert c.parse(r,3,3)['orbit']==4

@pytest.mark.parametrize('host',['example.org','stac.dataspace.copernicus.eu.example.org','evil@stac.dataspace.copernicus.eu'])
def test_no_external_redirects(host):
    with pytest.raises(ValueError):c.safe('https://'+host+'/OData')

def test_bad_rows_ignored():
    bad=[None,{},sample(2,orbit=True),sample(2,mission='X'),sample(2,direction='reverse')]
    x=sample(4)
    x['properties']['datetime']=None
    assert not c.group([x,*bad,sample(1)],1,1)
    with pytest.raises(ValueError):c.png_size(b'not an image')

def test_preserves_previous_catalog_on_partial_refresh(tmp_path,monkeypatch):
    (tmp_path/'catalog.json').write_text('{}')
    def offline(*a):raise OSError()
    monkeypatch.setattr(c,'acquire',offline)
    with pytest.raises(ValueError):c.refresh(tmp_path)
    assert json.loads((tmp_path/'catalog.json').read_bytes())=={}

def case(age=None):
    return {'signals':[age]+[None]*11,'prior':.15,'claim':.5}

def test_fading_and_leave_one_out():
    base=model(case())
    assert base['probability']==pytest.approx(.15)
    assert not base['effects'] and not base['calibrated']
    fresh=model(case(0))
    adverse=model(case(-1))
    assert fresh['probability']>model(case(730))['probability']>.15>adverse['probability']
    assert fresh['effects'][0]['change']==pytest.approx(fresh['probability']-.15)
    assert fresh['mask']==1 and adverse['mask']==0

@pytest.mark.parametrize('arg',[case(True),case(1.5),case(-2),case(4000),dict(case(),signals=[]),
    dict(case(),claim=.6),dict(case(),prior=float('nan')),dict(case(),site='no identifiers')])
def test_rejects_unexpected_case(arg):
    with pytest.raises(ValueError):model(arg)
