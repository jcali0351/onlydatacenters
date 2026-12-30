import json,math,subprocess,shutil
from pathlib import Path
import pytest
from services import labs as s

@pytest.mark.parametrize('key',s.FIELDS)
def test_bounds(key):
    base=s.defaults(key)
    for k,(_,_,low,high,step) in s.FIELDS[key].items():
        for bad in (None,'20',float('nan'),True,high+step,low-step,low+step/2):
            with pytest.raises(ValueError):s.validate(key,{**base,k:bad})
    for index in [1,2,3]:
        clean={k:a[index] for k,a in s.FIELDS[key].items()}
        assert json.dumps(s.solve(key,clean),allow_nan=False)
    with pytest.raises(ValueError):s.solve(key,dict(base,email='extra'))

def test_event_variants():
    base=s.defaults('grid-cascade')
    x=s.cascade(base)
    assert x['first']+x['second']==pytest.approx(4069)
    assert [round(x['first']),round(x['second'])]==s.GRID_REFERENCE['reported_steps_mw']
    assert len(s.GRID_REFERENCE['sources'])==6
    assert x['first']>x['second']>0
    assert len(x['samples'])==6000 and x['samples'][-1][-1]==0
    assert s.cascade(dict(base,support=80))['second']==0
    assert s.cascade(dict(base,storage=400))['first']==0

@pytest.mark.skipif(not shutil.which('node'),reason='Worker parity runs on the browser test host')
def test_worker_parity():
    base=s.defaults('grid-cascade')
    cases=[base,dict(base,initial=65),dict(base,mw=3800),dict(base,mw=3900),
        dict(base,support=80),dict(base,storage=400),dict(base,minV=1),dict(base,dip=99),
        dict(base,power=1000,storage=50,dip=130),dict(base,mw=8000,initial=95,inertia=2)]
    results=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('grid_mirror.cjs'))],
        input=json.dumps(cases).encode()))
    for v,js in zip(cases,results,strict=True):
        py=s.cascade(v)
        for k in py:
            if k!='samples':assert js[k]==pytest.approx(py[k])
        for left,right in zip(js['samples'],py['samples'],strict=True):
            assert all(abs(a-b)<1e-8 for a,b in zip(left,right,strict=True))

def test_energy_mass_and_trace():
    case=s.defaults('800v-sst')
    r=s.rack(case)
    assert r['dc']['input_kw']==pytest.approx(108/.874)
    assert r['heat']['profiles'][-1][1]==r['heat']['junction_c']
    assert r['heat']['threshold_seconds']>0
    assert r['heat']['profiles'][0]==[0,82.5,45]
    assert s.rack(dict(case,flow=5))['heat']['threshold_seconds'] is None
    assert not r['load']['design_approval']

def test_bandwidth_delay():
    base=s.defaults('scale-across')
    result=s.fiber(base)
    assert result['capacity_tbps']==pytest.approx(134.4)
    assert result['bdp_bytes']==pytest.approx(result['rtt_ms']*1e8)
    assert result['utilization_factor']>s.fiber(dict(base,km=300))['utilization_factor']

def test_crossover():
    v=s.defaults('frontier-arbitrage')
    result=s.economics(v)
    assert result['curve'][4]==pytest.approx(result['crossover_per_kg'])
    assert result['paths']['grid']['npv']==pytest.approx(result['paths']['orbit']['npv']+
          (v['launch']-result['crossover_per_kg'])*result['kg'])
    assert result['curve']==sorted(result['curve'])
