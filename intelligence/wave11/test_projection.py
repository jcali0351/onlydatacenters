"""Cross-check all three schedules with the full extension package."""
from collections import Counter
from contextlib import closing
import json

import pytest

from wave8.scripts import apc_prices
from wave8.services.hardware_compat import evaluate, offers
from wave11.load_foundry import EXTENSIONS, load_reviewed, read
from wave11.test_wave11_seed import live_catalog, test_build_checker_inputs as check_fields
from wave11.test_wave11_seed import test_sku_values as check_units, test_price_needs_a_source as check_prices


@pytest.fixture
def full():
    with closing(live_catalog()) as db:
        load_reviewed(db)
        yield db


def test_plant_coverage(full):
    rows=read('seed_balance_of_plant_skus.json','skus')
    for name in EXTENSIONS:
        additions=read('extensions/'+name+'.json','skus')
        for row in additions:
            check_fields(row)
            check_units(row)
            check_prices(row)
            assert row['datasheet_url'].startswith('https://')
            assert row['lifecycle_status']=='planning_scenario'
            assert not evaluate(full,[dict(sku_id=row['sku_id'],quantity=1)])['complete_price']
        rows.extend(additions)
    assert Counter(r['category_slug'] for r in rows)==dict(
        liquid_cooling=35,power_800v_ups=37,transformer_substation=20,
        generation_backup=20,metering_acoustics=20)
    assert len({r['sku_id'] for r in rows})==132
    numbered=[(r['vendor_id'],r['part_number']) for r in rows if r['part_number']]
    assert len(set(numbered))==len(numbered)
    assert not full.execute('PRAGMA foreign_key_check').fetchall()


def test_contract_partition(full):
    rows=offers(full)
    counts=Counter(q['listing_id'].split('-')[0] for q in rows)
    assert counts['apc']==120 and counts['dir']==116 and counts['ny']==206
    assert all(q['price_low_usd']>0 and q['outbound_url'].startswith('https://') and
               q['verified_at_utc'].endswith('Z') for q in rows)
    assert not any(q['comparable'] for q in rows if q['contract_ref'])
    items=[dict(sku_id=sku,quantity=2) for sku in (
        'arista-qdd-400g-zr-ee','schneider-electric-gvsups50kgs','vertiv-xdu-1350')]
    hashes=set()
    for key,cents in (('',None),('dir-6121',8059194),('ny-ogs-21040',6799320),('apc-list',8755000)):
        result=evaluate(full,items,schedule=key)
        assert result['low_cents']==result['high_cents']==cents
        assert not result['complete_price'] and not result['complete_lead']
        assert result['sha256']==evaluate(full,items[::-1],schedule=key)['sha256']
        hashes.add(result['sha256'])
    assert len(hashes)==4
    with pytest.raises(ValueError):
        evaluate(full,items,schedule='all')


def test_no_partial_import(monkeypatch, tmp_path):
    broken=json.loads(apc_prices.OUT.read_bytes())
    broken['prices']['AR2400']['usd_cents']+=1
    dest=tmp_path/'edited.json'
    dest.write_text(json.dumps(broken))
    monkeypatch.setattr(apc_prices,'OUT',dest)
    with closing(live_catalog()) as db:
        before=db.total_changes
        with pytest.raises(ValueError,match='Review changed list'):
            load_reviewed(db)
        assert db.total_changes>before
        assert len(offers(db))==5
        assert not db.execute("SELECT 1 FROM hardware_skus WHERE sku_id='coolit-chx2000'").fetchone()


def test_wraps():
    first='Effective June 8,2026\nPart Number Model LIST PRICE USD\n'
    code='AR2400'
    assert apc_prices.extract([first+'AR2400 Enclosure\nBlack 1995.00'],{code})[code]['usd_cents']==199500
    for invalid in ('AR2400 model\nAR2401 black 10.00','AR2400 model','AR2400 white 0.00'):
        with pytest.raises(ValueError):
            apc_prices.extract([first+invalid],{code})


def test_class_study_separate(full):
    from wave8.routers.foundry import dataset
    reference=dataset(full)['transformerBids']
    values=reference['unit_bids_usd']
    assert len(values)==12
    assert min(values)/reference['mva_per_unit']==reference['price_low_usd']
    assert max(values)/reference['mva_per_unit']==reference['price_high_usd']
    assert not any(row['outbound_url']==reference['outbound_url'] for row in offers(full))
    assert not evaluate(full,[dict(sku_id='eaton-cooper-padmount-2500kva',quantity=1)])['complete_price']
