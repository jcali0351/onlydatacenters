"""Exercise the release loader and BOM on a fresh in-memory public projection."""
from contextlib import closing
from hashlib import sha256
import json
from pathlib import Path
import sys

import pytest

ROOT = str(Path(__file__).resolve().parents[1])
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from wave11 import load_foundry as catalog
from wave11.test_wave11_seed import live_catalog
from wave8.services.hardware_compat import evaluate, offers, search, report_text


def item(key, count=1):
    return {'sku_id': key, 'quantity': count}


@pytest.fixture
def db():
    with closing(live_catalog()) as connection:
        catalog.load(connection)
        yield connection


def test_public_projection_load():
    with closing(live_catalog()) as db:
        def counts():
            return [db.execute(f'SELECT count(*) FROM hardware_{table}').fetchone()[0]
                    for table in ('vendors','skus','skus_fts','vendor_listings')]
        before = counts()
        assert catalog.load(db) == {'vendors':56,'skus':90}
        assert counts() == [n+delta for n,delta in zip(before,[56,90,90,0])]
        assert catalog.load(db) == {'vendors':0,'skus':0}
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
        assert db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
        assert search(db, 'CHx2000')['items'][0]['sku_id']=='coolit-chx2000'
        assert len(search(db,category='liquid_cooling')['items'])==26
        assert not search(db,'CHx2000',max_lead_weeks=52)['items']


@pytest.mark.parametrize('defect',['conflict','quote','index'])
def test_abort_leaves_no_partial_rows(monkeypatch, defect):
    with closing(live_catalog()) as db:
        read = catalog.read
        def broken(filename, group):
            rows = read(filename,group)
            if group == 'skus':
                if defect == 'quote':
                    rows[-1]['price_usd'] = 1
                if defect == 'conflict':
                    rows[-1]['sku_id'] = 'rack'
            return rows
        monkeypatch.setattr(catalog,'read',broken)
        if defect=='index':
            db.execute('DROP TRIGGER foundry_sku_insert')
        with pytest.raises(ValueError):
            catalog.load(db)
        assert not search(db,'CHx2000')['items']
        assert not db.execute("SELECT 1 FROM hardware_vendors WHERE vendor_id='coolit'").fetchone()


def test_partial_and_mixed_units(db):
    parts = [item('ubiquiti-usp-pdu-pro'),item('vertiv-xdu-1350')]
    x = evaluate(db,parts)
    assert x['low_cents']==x['high_cents']==27900 and not x['complete_price']
    assert x['lines'][1]['offer'] is None and x['lines'][1]['low_cents'] is None
    assert x['category_cents']['liquid_cooling']['low'] is None
    empty = evaluate(db, [item('vertiv-xdu-1350')])
    assert empty['low_cents'] is None and empty['high_cents'] is None
    assert x['known_lead_weeks'] is None and not x['complete_lead']
    assert x['sha256']==evaluate(db,parts[::-1])['sha256']


def test_exact_download_stamp(db):
    result = evaluate(db,[item('coolit-chx2000'),item('ubiquiti-usp-pdu-pro')],rate=.0835)
    raw = report_text(result)
    assert json.loads(raw) == result
    content, stamp = raw.rsplit(',"sha256":"',1)
    assert sha256((content+'}').encode()).hexdigest() == stamp[:-2] == result['sha256']


def test_equipment_pin_projection(db,monkeypatch):
    from wave8.routers import foundry
    # The handler owns and closes the connection after the query.
    monkeypatch.setattr(foundry,'connection',lambda:db)
    rows = foundry.lookup(scope='pins')
    assert rows['total'] == len(rows['items'])
    assert all(set(r)=={'sku_id','sku_name','vendor_name'} for r in rows['items'])
    assert any(r['sku_id']=='coolit-chx2000' for r in rows['items'])


@pytest.mark.parametrize('sku,basis,scale',[
    ('abb-megaflex-ul-1000kw','per_kw',1000),
    ('eaton-cooper-padmount-2500kva','per_mva',2.5),
    ('rack','per_kw',200),
    ('rack','per_rack',1),
    ('rack','per_unit',1),
    ('coolit-chx2000','per_kw',None),
    ('eaton-envirotran-hdc','per_mva',None),
    ('cummins-c3000d6e','per_mva',None),
])
def test_rate_basis_and_sort(db,sku,basis,scale):
    # All rates below are test fixtures and exist only for this in-memory transaction.
    db.execute("""UPDATE hardware_vendor_listings SET sku_id=?,price_unit_basis=?,
        price_low_usd=12,price_high_usd=14,est_lead_time_weeks=8 WHERE sku_id='ubiquiti-usp-pdu-pro'""",
        (sku,basis))
    row = next(r for r in search(db,limit=1000)['items'] if r['sku_id']==sku)
    result = evaluate(db,[item(sku,2)])
    if scale is None:
        assert not result['complete_price'] and row['price'] is None
        return
    assert row['price']==12*scale
    assert result['known_lead_weeks']==8 and result['complete_lead']
    assert (result['low_cents'],result['high_cents'])==(2400*scale,2800*scale)
    assert result['lines'][0]['offer']['price_low_usd']==12
    db.execute("""UPDATE hardware_vendor_listings SET sku_id=?,price_low_usd=20
        WHERE listing_id=(SELECT listing_id FROM hardware_vendor_listings WHERE sku_id<>? LIMIT 1)""",
        (sku,sku))
    assert offers(db,sku)[0]['unit_low_cents']==min(20,12*scale)*100
    assert evaluate(db,[item(sku)])['low_cents']==min(20,12*scale)*100


def test_supply_and_cooling(db):
    def rules(key):
        return {r['rule'] for r in evaluate(db,[item('rack'),item(key)])['issues']}
    assert 'dc' in rules('vertiv-energycore-li5-800vdc')
    assert {'dc','bus'} <= rules('vertiv-powerdirect-3000-90kw')
    assert 'dc' not in rules('vertiv-powerdirect-5000')
    assert 'floor' in rules('abb-megaflex-ul-1000kw')
    assert 'emissions' not in rules('fluence-smartstack-7-5mwh')
    assert 'gen' not in rules('cummins-c3000d6e')
    parts = [item('rack',3),item('coolit-chx200',3)]
    result = evaluate(db,parts)
    assert result['cooling_kw']==600 and result['required_cdus_n1']==4
    assert evaluate(db,parts+[item('vertiv-xdu-1350')])['required_cdus_n1'] is None
