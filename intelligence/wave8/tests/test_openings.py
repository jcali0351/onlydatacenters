from datetime import datetime,timezone,timedelta
import pytest
from scripts.index_openings import rebuild,search

NOW=datetime(2026,12,30,tzinfo=timezone.utc)
def listing(i):
    return dict(title='Electrical technician '+str(i),employer='Crusoe',location='São Paulo',group='Power',
        url='https://jobs.ashbyhq.com/crusoe/'+str(i),date='2026-12-25',**({'usd':[120000,180000]} if i%2 else {}))

@pytest.fixture
def catalog(tmp_path):
    target=tmp_path/'jobs.search'
    rebuild(dict(checked=NOW.isoformat(),jobs=[listing(i) for i in range(18)]),target,NOW)
    return target

def test_counts_and_prefix(catalog):
    out=search(catalog,NOW,'elec SAO')
    assert out['total']==18 and out['paid']==9 and out['bands']==[0,0,9,0,0]
    assert len(out['rows'])==12 and len(search(catalog,NOW,page=1)['rows'])==6
    assert search(catalog,NOW,family='Cooling')['total']==0
    assert search(catalog,NOW,employer='Crusoe',paid=True)['total']==9
    assert search(catalog,NOW,band=2)['total']==9
    assert search(catalog,NOW,band=0)['total']==0
    assert search(catalog,NOW,q='" OR nevermatch*')['total']==0
    assert search(catalog,NOW,employer="x' OR 1=1")['total']==0
    with pytest.raises(ValueError):search(catalog,NOW+timedelta(hours=73))
    with pytest.raises(ValueError):search(catalog,NOW,'*')

@pytest.mark.parametrize('patch',[dict(url='javascript:alert(1)'),dict(employer='Unverified'),
    dict(title='A <tag>'),dict(usd=[True,5]),dict(usd=[150000,110000])])
def test_preserve_good_file(catalog,patch):
    with pytest.raises(ValueError):
        rebuild(dict(checked=NOW.isoformat(),jobs=[dict(listing(1),**patch)]),catalog,NOW)
    assert search(catalog,NOW)['total']==18
