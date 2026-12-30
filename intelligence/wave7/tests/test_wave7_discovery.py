import json,os,sqlite3,sys
from xml.etree import ElementTree
from pathlib import Path
import pytest

sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from wave7.routers import wave7_legal as law
from wave7.routers import global_studies as g
from wave7.scripts import seed_wave7 as seed
from wave7.services import public_tools as tools

@pytest.fixture(autouse=True)
def study(tmp_path,monkeypatch):
    p=tmp_path/'dedicated.db'
    with sqlite3.connect(p) as db:seed.prepare(db,study=True)
    monkeypatch.setenv('ODC_PREVIEW','1')
    monkeypatch.setenv('ODC_LEGAL_STUDY_DB',str(p))
    return p

def test_energy_boundaries():
    with pytest.raises(ValueError):g.evaluate(dict(g.METRICS,it_mwh=96001))
    with pytest.raises(ValueError):g.evaluate(dict(g.METRICS,it_kw=True))
    with pytest.raises(ValueError):g.evaluate(dict(g.METRICS,as_of=99))
    v=g.evaluate(g.METRICS)
    assert (v['pue'],v['ref'],v['erf'],v['wue_l_kwh'])==(1.2,.75,.15,.225)
    assert v['de']['electricity_target_met'] is None
    assert v['eu_waste_heat_review'] is None
    assert len(g.matrix())==13
    assert len(json.loads(g.search().body)['entries'])>=80

def test_scoped():
    for k in g.SCOPE:
        rss=ElementTree.fromstring(g.rss(k).body)
        assert rss.tag=='rss'
        assert all(n.text.startswith('https://') and 'news.google.com' not in n.text for n in rss.findall('.//item/link'))
    with pytest.raises(g.HTTPException):g.rss('unknown')

def test_tools():
    values=[dict(utility_or_iso='oh',it_mw=100),dict(posture_or_pillar_map='balanced'),
            dict(state='VA',shell_musd=1000,silicon_musd=3000,refresh_years=3,abatement_pct=50),
            dict(query='Piedmont',confirmed_only=True)]
    for tool,args in zip(tools.NAMES,values):
        v=tools.execute(tool,args)
        assert v['notice']==g.m.NOTICE and v['source_url'].startswith('https://') and v['study']
    with pytest.raises(LookupError):tools.execute(tools.NAMES[0],{'it_mw':100,'utility_or_iso':'unknown'})
    with pytest.raises(LookupError):tools.execute(tools.NAMES[3],dict(query='Absence of results'))

def test_integrity(study):
    with sqlite3.connect(study) as db:
        digest=g.m.record_exhibit(db,'global-compliance',g.METRICS,'2026-12-30','Example','Table',g.m.EU_SOURCE)
    assert json.loads(g.verify(digest).body)['valid']
    with sqlite3.connect(study) as db:
        db.execute("UPDATE legal_exhibit_ledger SET summary_text='Changed' WHERE exhibit_hash=?",(digest,))
    assert not json.loads(g.verify(digest).body)['valid']
    with pytest.raises(g.HTTPException):g.verify('bad')
