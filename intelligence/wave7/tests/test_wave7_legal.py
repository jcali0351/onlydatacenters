import hashlib
import json
from pathlib import Path
import sqlite3
import math
import sys
import pytest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from services import legal_math as m
from scripts import seed_wave7 as seed

@pytest.fixture
def study(tmp_path):
    db=sqlite3.connect(tmp_path/'study.db')
    seed.prepare(db,study=True)
    yield db
    db.close()

def row(db,key):
    return m.load_row(db,seed.TARIFF,key,study=True)

def test_additive(tmp_path):
    db=sqlite3.connect(tmp_path/'engine.db')
    db.executescript("CREATE TABLE facilities(id TEXT);INSERT INTO facilities VALUES('unchanged');")
    seed.prepare(db)
    seed.prepare(db)
    assert db.execute('PRAGMA journal_mode').fetchone()==('wal',)
    assert db.execute('SELECT * FROM facilities').fetchall()==[('unchanged',)]
    assert db.execute('SELECT COUNT(*) FROM staging_legal_candidates').fetchone()[0]==130
    for table in seed.TABLES[:4]:
        assert db.execute('SELECT count(*) FROM '+table).fetchone()[0]==0
    with pytest.raises(ValueError):
        seed.prepare(db,study=True)
    db.close()

def test_collision():
    db=sqlite3.connect(':memory:')
    db.execute('CREATE TABLE statutory_regimes(name)')
    with pytest.raises(ValueError,match='collision'):
        seed.prepare(db)
    assert db.execute("SELECT name FROM sqlite_master").fetchall()==[('statutory_regimes',)]

def test_seed(study):
    seed.prepare(study,True)
    for table,count in zip(seed.TABLES[:4],(18,30,11,66)):
        assert study.execute(f"SELECT COUNT(*) FROM {table} WHERE source_url LIKE 'https://%'").fetchone()[0]==count
        with pytest.raises(sqlite3.IntegrityError):
            study.execute(f"UPDATE {table} SET source_url='http://invalid'")
    with pytest.raises(LookupError):
        m.load_row(study,seed.TARIFF,'va')
    assert study.execute('SELECT count(distinct model_legal_text) FROM ordinance_covenant_clauses').fetchone()[0]==30

def test_offline_gate(monkeypatch):
    db=sqlite3.connect(':memory:')
    seed.prepare(db)
    with pytest.raises(ValueError):
        seed.source_check('https://unlisted.invalid/')
    cid=seed.TARIFF+':va'
    raw=db.execute("SELECT payload_json FROM staging_legal_candidates WHERE candidate_id=?",(cid,)).fetchone()[0]
    arg=(db,cid,hashlib.sha256(raw.encode()).hexdigest(),'1'*64)
    with pytest.raises(ValueError):
        seed.promote(*arg)
    def result(status,sha):
        return dict(url=seed.SOURCES['va'],status=status,sha256=sha,checked='2026-12-01')
    test=result(200,'1'*64)
    monkeypatch.setattr(seed,'check_catalog',lambda:{'va':test})
    seed.check_candidates(db)
    for status,body in [(302,None),(200,'2'*64),(403,None)]:
        monkeypatch.setattr(seed,'source_check',lambda _:result(status,body))
        with pytest.raises(ValueError):
            seed.promote(*arg)
    monkeypatch.setattr(seed,'source_check',lambda _:test)
    seed.promote(*arg)
    assert m.load_row(db,seed.TARIFF,'va')['record_status']=='reviewed'
    with pytest.raises(ValueError):
        seed.promote(*arg)

def test_tariffs(study):
    for t in seed.tariffs():
        x=m.simulate_tariff_exposure(t)
        assert x==m.simulate_tariff_exposure(row(study,t['slug']))
        assert x['notice']==m.NOTICE
        assert x['nominal_usd']>=x['npv_usd']>=0
        json.dumps(x,allow_nan=False)
    for mw,expected in [(37.99,False),(38,False),(38.01,True)]:
        x=m.simulate_tariff_exposure(row(study,'ky'),it_mw=mw,pue=1.25,power_factor=.95)
        assert x['applicable']==expected
    assert m.simulate_tariff_exposure(row(study,'va'),20,utilization=.75)['applicable']
    assert not m.simulate_tariff_exposure(row(study,'va'),20,utilization=.749)['applicable']
    assert m.simulate_tariff_exposure(row(study,'tva'),80)['upfront_usd']==144495000
    assert m.simulate_tariff_exposure(row(study,'tva'),4)['upfront_usd']==0
    assert m.simulate_tariff_exposure(row(study,'tx'),60)['collateral_usd']==3750000
    assert m.simulate_tariff_exposure(row(study,'fl'),80,credit='Non-IG')['collateral_usd']==200000000
    assert m.simulate_tariff_exposure(row(study,'pa'),35,contracted_group_mw=75)['applicable']

def test_annual_floor_and_exit(study):
    t=row(study,'co')
    result=m.simulate_tariff_exposure(t,80,utilization=.6)
    assert result['monthly_floor_usd']==1662400
    assert result['minimum_usd']==299232000
    assert result['nominal_usd']==result['minimum_usd']
    assert result['npv_usd']==pytest.approx(sum(1662400*12/(1.05**i) for i in range(1,16)),abs=.01)
    full=m.simulate_tariff_exposure(t,80,early_exit=True,stall=True)
    short=m.simulate_tariff_exposure(t,80,early_exit=True,exit_rule='capped_months',exit_cap_months=36)
    assert full['annual'][4]['exit_usd']==1662400*120
    assert short['annual'][4]['exit_usd']==1662400*36
    assert not any(r['cash_usd'] for r in full['annual'][5:])
    assert full['year3_monthly_gap_per_household_usd']==4.16
    assert m.simulate_tariff_exposure(t,80,ciac_usd=1500,early_exit=True,exit_rule='unamortized_ciac')['annual'][4]['exit_usd']==1000
    assert m.simulate_tariff_exposure(row(study,'fl'),80)['minimum_usd']==626160000

def test_ratchet(study):
    r=m.simulate_tariff_exposure(row(study,'oh'),80,utilization=1,hot_month=True,ramp_years=0,
            gen_kw_mo=10,td_kw_mo=4,and_pricing=True,incremental_kw_mo=2,
            surcharge_kwh=.01,energy_mwh_usd=20,collateral_months=2)
    months=[m for y in r['annual'] for m in y['months']]
    assert months[0]['gen_min_mw']==82.5
    assert months[6]['peak_mw']==pytest.approx(112)
    assert all(o['prior_peak_mw']==pytest.approx(112) for o in months[7:18])
    assert months[18]['prior_peak_mw']==100
    assert r['annual'][0]['energy_usd']==money_for(100*730*12.12*30)
    assert r['collateral_usd']==2*82.5*16000
    assert r['reference_usd_mwh_60']>r['reference_usd_mwh_90']

def money_for(x):
    return round(x,2)

@pytest.mark.parametrize('name,cap',[('Attainment',100),('Serious',50),('Severe',25),('Extreme',10)])
def test_permit(name,cap):
    x=m.simulate_permit_physics(100,1.25,3,attainment=name,co_g_kwh=2,pm25_g_kwh=.2)
    assert x['n_gens']==43
    assert x['nox_tpy']==pytest.approx(43*3000*6.4*50/907184.74)
    assert x['co_tpy']==pytest.approx(x['pm25_tpy']*10)
    assert x['threshold_tpy']==cap
    assert x['whole_hours_below_threshold']<x['threshold_hours']<=x['whole_hours_below_threshold']+1
    assert x['max_legal_hours_before_title_v'] is None
    assert m.simulate_permit_physics(other_nox_tpy=cap,attainment=name,test_hours=0)['at_or_above_threshold']
    assert m.simulate_permit_physics(load_frac=0)['whole_hours_below_threshold']==8760

def test_acoustics():
    base=m.simulate_permit_physics(redundancy='2N',distance_ft=1000)
    assert base['n_gens']==84
    a=base['lot_line']
    assert a['dba']==pytest.approx(110-20*math.log10(304.8)-8-2*.3048)
    b=m.simulate_permit_physics(distance_ft=1000,barrier_ft=15,tier='Tier 4')['lot_line']
    assert a['dba']-b['dba']>a['dbc']-b['dbc']>0
    assert b['generator_test_dba']>b['dba']
    assert all(x['dba']>y['dba'] for x,y in zip(base['curve'],base['curve'][1:]))
    assert m.simulate_permit_physics(tier='Tier 4')['nox_tpy']<base['nox_tpy']

def test_ledger():
    x=m.simulate_fiscal_pilot(10,20,abatement_pct=50,sales_rate_pct=6,exempt_pct=100,
            outlay_musd=1,households=10000,revenue_target_usd=200000)
    rows=x['annual']
    assert len(rows)==20
    assert [y['depreciated_it_usd'] for y in rows[:6]]==[20e6,14e6,9e6,5e6,3e6,20e6]
    assert rows[0]['net_per_household_usd']==15
    assert rows[1]['real_assessment_usd']==10200000
    assert x['npv_usd']==pytest.approx(-1e6+sum(y['net_local_usd']/1.05**y['year'] for y in rows),abs=.05)
    assert x['foregone_usd']==4800000
    assert x['minimum_it_assessment_usd']==30000000
    paused=m.simulate_fiscal_pilot(10,20,refresh_pause=True,assessment_floor_musd=5)
    assert paused['annual'][5]['it_assessment_usd']==5e6 and paused['annual'][6]['refresh']
    assert m.simulate_fiscal_pilot(10,20,abatement_pct=100,revenue_target_usd=1)['minimum_it_assessment_usd'] is None

@pytest.mark.parametrize('year,goal',[(2026,.1),(2027,.15),(2028,.2)])
def test_eu(year,goal):
    x=m.validate_eu_eed_compliance(500,120,100,35,15,120,18,250,
        commissioned=str(year)+'-07-01',as_of='2031-01-01',connection_kw=300,
        rated_thermal_input_kw=1000,renewable_electricity_fraction=.9)
    assert x['pue']==1.2 and x['ref']==1 and x['erf']==.15 and x['wue_l_kwh']==.5
    assert x['eu_reporting_size'] and not x['eu_waste_heat_review']
    assert x['de']['erf_target']==goal and x['de']['pue_target_met']
    assert x['de']['erf_target_met']==(goal<=.15) and not x['de']['electricity_target_met']
    y=m.validate_eu_eed_compliance(499,140,100,0,0,50,1,300,commissioned='2026-06-30',
        as_of='2030-07-01',rated_thermal_input_kw=1001)
    assert y['de']['pue_limit']==1.3 and y['de']['pue_target_met'] is None
    assert y['eu_waste_heat_review'] and not y['eu_reporting_size']

def test_pillars(study):
    def calc(choices):
        return m.evaluate_ordinance_covenants(choices,100,db=study,study=True)
    assert calc('balanced')['capex_delta_usd']==0
    assert calc('expedited')['gap_score']==100
    protected=calc('protective')
    assert protected['schedule_weeks_delta']>0 and protected['capex_delta_usd']==protected['capex_per_mw_usd']*100
    assert protected['term_sheet'].count('https://')==10
    mixed=calc({str(i):'expedited' if i<4 else 'protective' for i in range(1,11)})
    assert mixed['gap_score']==30 and mixed['gaps']==[1,2,3]
    with pytest.raises(ValueError):
        calc({1:'balanced'})

def test_requests(study):
    codes=[k[0] for k in seed.RECORDS]
    assert len(set(codes))==53
    for code in codes:
        agency='Federal EPA/USACE/FERC' if code=='FED' else 'EU/UK EIR' if code in ('EU','UK') else 'County Planning'
        req=m.build_foia_request(code,agency,'Parcel 987',db=study,study=True)
        assert req['citation'] in req['letter'] and 'Parcel 987' in req['letter'] and req['checklist']
        assert req['source_url'].startswith('https://')
        if code=='TX':
            assert 'ruling deadline' in req['letter']
    with pytest.raises(ValueError):
        m.build_foia_request('FED','County Planning','Tower',db=study,study=True)
    with pytest.raises(ValueError):
        m.build_foia_request('TX','County Planning','Tower\nInjected',db=study,study=True)

def test_stamp(study):
    args=('2026-12-20','Cost assessment','Schedule 401',seed.SOURCES['or'])
    x=m.record_exhibit(study,'tariff',dict(a=1,b=2),*args)
    assert x==m.record_exhibit(study,'tariff',dict(b=2,a=1),*args)
    assert x!=m.exhibit_citation_hash('tariff',dict(a=2,b=2),*args)
    assert m.verify_exhibit(study,x) and not m.verify_exhibit(study,'0'*64)
    study.execute("UPDATE legal_exhibit_ledger SET summary_text='tampered'")
    assert not m.verify_exhibit(study,x)

@pytest.mark.parametrize('invalid',[{'pue':.9},{'power_factor':0},{'it_mw':-1},
        {'credit':'bad'},{'utilization':math.nan},{'term_years':1.1},
        {'td_kw_mo':math.inf},{'early_exit':1}])
def test_bad_tariffs(invalid):
    with pytest.raises(ValueError):
        m.simulate_tariff_exposure(seed.tariffs()[0],**invalid)

def test_units_and_bounds():
    with pytest.raises(ValueError):
        m.simulate_permit_physics(test_hours=8000,outage_hours=1000)
    with pytest.raises(ValueError):
        m.simulate_fiscal_pilot(20,5,refresh_years=0)
    with pytest.raises(ValueError):
        m.validate_eu_eed_compliance(100,10,0,0,0,0,0,1,as_of='2026-10-01',commissioned='2020-01-01')
    with pytest.raises(ValueError):
        m.canonical({'number':float('nan')})
    with pytest.raises(ValueError):
        m.canonical({123:'ambiguous'})

@pytest.mark.parametrize("slug,params",[("foia",{}),("tariff",{"inputs":[{"email":"s@example.org"}]}),
    ("covenants",{"a":"s@example.org"}),("tariff",{"input":"212-555-0100"})])
def test_no_private_ledger(study,slug,params):
    with pytest.raises(ValueError):
        m.record_exhibit(study,slug,params,'2026-12-20','Screening','Schedule',seed.SOURCES['or'])
    assert study.execute("SELECT count(*) FROM legal_exhibit_ledger").fetchone()[0]==0
