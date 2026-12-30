"""NY OGS prices are evidence for eligible buyers and never a BOM checkout price."""
from contextlib import closing
from datetime import date
import json
import sqlite3

import pytest

from wave11.test_wave11_seed import live_catalog
from wave8.scripts import gsa_and_disti_price_verifier as texas, ny_ogs as ny
from wave8.services.hardware_compat import evaluate, offers


def test_arista_schedule(monkeypatch):
    monkeypatch.setattr(ny, 'download', lambda *_: pytest.fail('Projection must stay offline'))
    with closing(live_catalog()) as db:
        original = len(offers(db))
        assert ny.load(db) == 206
        quotes = offers(db)
        assert len(quotes) == original + 206
        state = [q for q in quotes if q['seller_vendor_id'] == 'arista']
        assert len({q['sku_id'] for q in state}) == 206
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
        catalog = dict(db.execute("SELECT part_number,sku_id FROM hardware_skus WHERE vendor_id='arista'"))
        assert set(catalog) - {q['seller_sku_code'] for q in state} == {'OSFP-400G-LR8', 'QDD-8X25-MR-LR'}
        for q in state:
            assert catalog[q['seller_sku_code']] == q['sku_id']
            assert q['price_unit_basis'] == 'per_unit' and q['price_low_usd'] > 0
            assert q['currency_code'] == 'USD' and q['availability_status'] == 'quote_only_oem'
            assert q['channel_type'] == 'GSA_PUBLIC_CONTRACT'
            assert q['contract_ref'].startswith('NY OGS PM21040 · Eligible buyers only · Appendix E · N')
            assert q['outbound_url'] == ny.SOURCE and q['verified_at_utc'].endswith('Z')
            assert not q['comparable'] and q['unit_low_cents'] is None and q['est_lead_time_weeks'] is None
        first = next(q for q in state if q['seller_sku_code'] == 'OSFP-800G-XDR8')
        assert first['price_low_usd'] == 10876.60 and first['contract_ref'].endswith('N126')


def test_two_state_schedules_cannot_price_a_bom():
    with closing(live_catalog()) as db:
        texas.load(db)
        ny.load(db)
        key = 'arista-qdd-400g-zr-ee'
        prices = {q['seller_vendor_id']: q['price_low_usd'] for q in offers(db, key)}
        assert prices == {'arista': 33996.60, 'ingram-technologies': 40295.97}
        result = evaluate(db, [dict(sku_id=key, quantity=2), dict(sku_id='ubiquiti-usp-pdu-pro', quantity=1)])
        assert not result['complete_price'] and result['low_cents'] == result['high_cents'] == 27900


def test_no_mutation_outside_award_term(monkeypatch):
    with closing(live_catalog()) as db:
        monkeypatch.setattr(ny, 'END', date(2020, 1, 1))
        before = offers(db)
        assert ny.load(db) == 0
        assert offers(db) == before


def test_one_stale_sku_or_changed_amount_prevents_batch(monkeypatch, tmp_path):
    with closing(live_catalog()) as db:
        before = offers(db)
        with db:
            db.execute("UPDATE hardware_skus SET part_number='other' WHERE sku_id='arista-qdd-400g-zr-ee'")
        with pytest.raises(ValueError, match='Arista SKU'):
            ny.load(db)
        changed = json.loads(ny.OUT.read_bytes())
        changed['prices']['QDD-400G-ZR-EE']['usd_cents'] += 1
        monkeypatch.setattr(ny, 'OUT', tmp_path / 'fixture.json')
        ny.OUT.write_text(json.dumps(changed), encoding='utf-8')
        with pytest.raises(ValueError, match='net amounts'):
            ny.load(db)
        assert offers(db) == before


def test_constraint_failure_rolls_back_all_rows():
    with closing(live_catalog()) as db:
        before = offers(db)
        db.execute("""CREATE TRIGGER bad_row BEFORE INSERT ON hardware_vendor_listings
                   WHEN new.seller_sku_code='QDD-400G-ZR-EE' BEGIN SELECT raise(ABORT,'conflict'); END""")
        with pytest.raises(sqlite3.IntegrityError, match='conflict'):
            ny.load(db)
        assert offers(db) == before


ROW = {'D': 'P-1', 'E': 'Lot 2 Hardware', 'F': 'No', 'H': 'Each', 'I': '1',
       'J': '115', 'N': '79.2', 'Q': '62.00'}


def test_exact_net_column_and_unique_part():
    rows = [(1, ny.HEADERS), (2, dict(ROW, D='P-10')), (3, ROW)]
    assert ny.extract(rows, {'P-1'}) == {'P-1': {'row': 3, 'usd_cents': 7920}}
    with pytest.raises(ValueError):
        ny.extract(rows + [(4, ROW)], {'P-1'})
    with pytest.raises(ValueError):
        ny.extract([(1, dict(ny.HEADERS, N='List price')), (2, ROW)], {'P-1'})
    with pytest.raises(ValueError, match='revised Appendix E'):
        list(ny.worksheet(b'unreviewed workbook'))


@pytest.mark.parametrize('change', [
    {'E': 'Lot 1 Software'}, {'F': 'Yes'}, {'H': 'Month'}, {'I': '2'}, {'N': ''},
    {'N': '0'}, {'N': '116'}, {'N': '94.011'}, {'N': 'NaN'}, {'J': '0'},
])
def test_reject_other_basis_or_invalid_price(change):
    with pytest.raises(ValueError):
        ny.extract([(1, ny.HEADERS), (2, {**ROW, **change})], {'P-1'})
