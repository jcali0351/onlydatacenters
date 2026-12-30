"""End-to-end tool dispatch on disposable public-shape snapshots. No live write paths.

Test-only dependency: jsonschema>=4.18. No protocol logging database is opened.
"""
import json
import sqlite3
import sys
import time
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
ARGS = {
    'search_facilities': {'metro':'Test City'},
    'get_metro_intelligence': {'slug':'test-city'},
    'compare_hardware_racks': {'system_slugs':['rack','other']},
    'get_moratorium_status': {'state_code':'VA'},
    'simulate_rack_physics': dict(system_slug='rack',racks=2,cooling='dry',power_bus='415V AC'),
    'get_live_grid_pulse': {'region_code':'PJM'},
    'get_utility_large_load_tariff': dict(utility_or_iso='oh',it_mw=30),
    'audit_ordinance_covenants': {'posture_or_pillar_map':'balanced'},
    'simulate_fiscal_pilot_roi': dict(state='VA',shell_musd=100,silicon_musd=12,refresh_years=4,abatement_pct=35),
    'lookup_entity_dockets': {'query':'Piedmont'},
    'get_forensic_convergence_dossier': {'channel':2,'days':50},
    'get_sentinel_sar_timeline': {'region':'test'},
    'simulate_grid_cascade_ridethrough': {},
    'design_scale_across_fabric': {},
    'evaluate_800v_sst_and_slab': {},
    'get_live_nerve_hazards': {},
    'search_infrastructure_jobs': {'query':'technician'},
    'query_public_forum_evidence': {'channel':'field-intel'},
    'search_hardware_skus_and_prices': {'query':'QDD-400G-ZR-EE'},
    'validate_and_price_bom': {'line_items_json':json.dumps([dict(sku_id=key,quantity=1) for key in
                                                           ('ubiquiti-usp-pdu-pro','vertiv-xdu-1350')])},
}


@pytest.fixture(scope='module')
def study(tmp_path_factory):
    from wave11.test_wave11_seed import live_catalog
    from wave11.load_foundry import load as seed
    from wave8.scripts.gsa_and_disti_price_verifier import load
    from wave7.scripts import seed_wave7
    target = tmp_path_factory.mktemp('mcp-preview')
    stamp = datetime.now(timezone.utc).isoformat()
    with closing(sqlite3.connect(target/'legal.db')) as db, db:
        seed_wave7.prepare(db, study=True)
    with closing(live_catalog()) as db, closing(sqlite3.connect(target/'atlas.db')) as out:
        seed(db)
        load(db)
        db.executescript("""
        ALTER TABLE hardware_systems ADD COLUMN rack_lb REAL;
        INSERT INTO hardware_systems SELECT 'other',vendor,name,scope,cooling,rack_kw,bus,source,model_note,rack_lb
            FROM hardware_systems;
        CREATE TABLE facilities(id,name,town,cc,state,power_mw,status);
        INSERT INTO facilities VALUES(1,'Example','Test City','US','VA',80,'study');
        CREATE TABLE facility_grid_metrics(facility_id,balancing_authority_code);
        INSERT INTO facility_grid_metrics VALUES (1,'PJM');
        CREATE TABLE grid_telemetry_snapshots(id,region_code,as_of_utc,fuel_mix_json,demand_mw,source_name);
        INSERT INTO grid_telemetry_snapshots VALUES(1,'PJM','2025-01-01T00:00:00Z','{}',40,'fixture');
        CREATE TABLE policy_moratoriums(id,state_code,state_name,county_or_city,lat,lon,status,
            mw_threshold_trigger,effective_date,expiration_date,bill_or_order_ref,source_url,
            public_summary,engineer_summary,updated_utc);
        INSERT INTO policy_moratoriums(id,state_code,status) VALUES (1,'VA','REVIEW');
        CREATE TABLE metro_site_scores(slug,name,state,country,iso_rto,site_count,avg_industrial_kwh,grid_wait_months,
            speed_to_power,lmp_cost,policy_safety,fiber_ixp,climate_water,latency_pop,basis_json);
        INSERT INTO metro_site_scores(slug,name,basis_json) VALUES ('test-city','Test City','{}');
        """)
        db.backup(out)
    (target/'catalog.json').write_text(json.dumps(dict(updated=stamp,regions=[dict(name='Test region',scenes=[])])))
    (target/'weather').write_text(json.dumps(dict(checked=stamp,streams=dict(seismic=dict(
        stamp=stamp,source='https://earthquake.usgs.gov/',items=[])))))
    (target/'jobs').write_text(json.dumps(dict(checked=stamp,checks={'EOLA Power':stamp},jobs=[
        dict(title='Example technician',employer='EOLA Power',location='Test City',group='Power',
             url='https://job-boards.greenhouse.io/eolapower/jobs/1234')])))
    with pytest.MonkeyPatch.context() as mp:
        for name in ('wave3','wave4','wave5'):
            mp.syspath_prepend(str(ROOT/name))
            for old in list(sys.modules):
                if old==name or old.startswith(name+'.'):
                    mp.delitem(sys.modules,old)
        for name in ('ODC_PUBLIC_LESSONS','ODC_ROUTING_FILE'):
            mp.delenv(name,raising=False)
        for name,val in dict(ODC_MCP_STUDY='1',ODC_PREVIEW='1',ODC_DB_PATH=target/'atlas.db',
                             ODC_LEGAL_STUDY_DB=target/'legal.db',ODC_RADAR_RELEASE=target,
                             ODC_REVIEW_WEATHER=target/'weather',ODC_PUBLIC_OPENINGS=target/'jobs').items():
            mp.setenv(name,str(val))
        import wave5
        mp.setattr(wave5.protocol,'record',lambda *_:None)
        yield wave5
        for name in list(sys.modules):
            if name.split('.')[0] in ('wave3','wave4','wave5'):
                sys.modules.pop(name)


def test_directory(study):
    tools=study.content('/developers/mcp')['tools']
    docs=study.directory().body.decode()
    assert len(tools)==20
    assert {t['name'] for t in tools}==ARGS.keys()
    for tool in tools:
        assert tool['annotations']['readOnlyHint'] and tool['name'] in docs
        for schema in ('inputSchema','outputSchema'):
            Draft202012Validator.check_schema(tool[schema])


@pytest.mark.parametrize('name',ARGS)
def test_call(study,name):
    p=study.protocol
    tool=p.CATALOG[name]
    args=ARGS[name]
    Draft202012Validator(tool['inputSchema']).validate(args)
    def run(value):
        payload=dict(jsonrpc='2.0',method='tools/call',id=1,params=dict(name=name,arguments=value))
        return json.loads(p.rpc(payload,time.perf_counter()).body)
    response=run(args)
    assert response==run(args)
    assert 'result' in response and not response['result']['isError']
    obj=response['result']['structuredContent']
    Draft202012Validator(tool['outputSchema']).validate(obj)
    assert obj==json.loads(response['result']['content'][0]['text'])
    assert not study.study_schema.FORBIDDEN.search(json.dumps(obj))
    assert run(dict(args,other=1))['error']['code']==-32602
    if name=='validate_and_price_bom':
        assert obj['low_cents']==27900 and not obj['complete_price']
    if name=='search_hardware_skus_and_prices':
        assert obj['items'][0]['price'] is None and obj['items'][0]['offers']
    if name=='query_public_forum_evidence':
        assert obj['topics'] and all('replies' not in t for t in obj['topics'])
    if name=='lookup_entity_dockets':
        assert obj['records'] and all(r['parent_operator'] is None for r in obj['records'])


@pytest.mark.parametrize('field',['pdb','nets','ix','PeeringDB'])
def test_nested_quarantine(study,field):
    with pytest.raises(LookupError):
        study.study_schema.project('search_facilities',{'facilities':[{field:1}]})
