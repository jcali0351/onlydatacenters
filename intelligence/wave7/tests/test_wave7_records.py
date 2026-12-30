from pathlib import Path
import sys,sqlite3
import pytest
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from wave7.routers import wave7_legal
from wave7.routers import public_records as r
from wave7.scripts import seed_wave7

@pytest.fixture(autouse=True)
def study(tmp_path,monkeypatch):
    p=tmp_path/'private.db'
    with sqlite3.connect(p) as db:seed_wave7.prepare(db,study=True)
    monkeypatch.setenv('ODC_PREVIEW','1')
    monkeypatch.setenv('ODC_LEGAL_STUDY_DB',str(p))

def test_terms():
    assert len(r.documents(r.TERMS)['rows'])==30
    v=r.simulate(r.TERMS,{'choices':{str(i):'protective' for i in range(1,11)}})
    assert len(v['clauses'])==10 and v['term_sheet'].count('https://')==10

def test_offices():
    docs=r.documents(r.LETTERS)
    assert len(docs['orders'])==53
    for entry in docs['orders']:
        code=entry['code']
        agency='EU/UK EIR' if code in ('EU','UK') else 'Federal EPA/USACE/FERC' if code=='FED' else 'County Planning'
        draft=r.simulate(r.LETTERS,dict(code=code,agency=agency))
        assert all('[['+x+']]' in draft['letter'] for x in ('dates','office','project'))
        assert draft['source_url']==entry['source']
    with pytest.raises(ValueError):r.simulate(r.LETTERS,dict(code='FED',agency='County Planning'))
    with pytest.raises(ValueError):r.simulate(r.LETTERS,dict(code='OH',agency='County Planning',project='private'))

def test_dockets():
    rows=r.documents(r.FILES)['rows']
    assert all(not row['parent_operator'] for row in rows)
    assert all(r['source_url'].startswith('https://') for r in rows)
    assert all('news.google.com' not in row['source_url'] for row in rows)

def test_permit():
    a=r.simulate(r.PERMIT,r.AIR)
    assert a['max_legal_hours_before_title_v'] is None
    assert a['co_tpy'] is None and a['pm25_tpy'] is None
    assert a['lot_line']['dba']<a['curve'][0]['dba']
    for data in [{'gen_mw':0},{'load_frac':True},{'test_hours':None},{'distance_ft':99},{'source_url':'custom'}]:
        with pytest.raises(ValueError):r.simulate(r.PERMIT,data)
