"""A negotiated public contract is never a public checkout offer."""
from contextlib import closing
import pytest
from wave11.test_wave11_seed import live_catalog
from wave11.load_foundry import load as seed
from wave8.scripts.gsa_and_disti_price_verifier import extract, load, SOURCE, REF
from wave8.services.hardware_compat import offers, evaluate, search

HEADER = 'DIR-CPO-6121 requires scope of work\nUSD Global List Price DIR Price\n'


def test_schedule():
    with closing(live_catalog()) as db:
        seed(db)
        initial = db.execute('SELECT count(*) FROM hardware_vendors').fetchone()[0]
        assert load(db) == 116
        quotes = offers(db)
        assert len(quotes) == 121
        assert db.execute("SELECT count(*) FROM hardware_vendors").fetchone()[0] == initial + 1
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
        restricted = [q for q in quotes if q['channel_type'] == 'GSA_PUBLIC_CONTRACT']
        assert len({q['sku_id'] for q in restricted}) == 116
        for q in restricted:
            assert q['price_low_usd'] > 0 and q['price_unit_basis'] == 'per_unit'
            assert q['outbound_url'].startswith(SOURCE + '#page=') and q['contract_ref'] == REF
            assert not q['comparable'] and q['unit_low_cents'] is None and q['est_lead_time_weeks'] is None
        item = next(q for q in restricted if q['seller_sku_code'] == 'QDD-400G-ZR-EE')
        assert item['price_low_usd'] == 40295.97 and item['outbound_url'].endswith('#page=13')
        assert search(db, 'QDD-400G-ZR-EE')['total'] == 1
        for ids in [('ubiquiti-usp-pdu-pro','vertiv-xdu-1350'), ('ubiquiti-usp-pdu-pro',item['sku_id'])]:
            result = evaluate(db, [dict(sku_id=k, quantity=1) for k in ids])
            assert result['low_cents'] == result['high_cents'] == 27900
            assert not result['complete_price']


def test_exact_parts_only():
    assert extract([HEADER+'P-10 Switch $123 $95.30\nP-1 Cable $12 $9.00'], {'P-1'}) == {
        'P-1': {'page': 1, 'usd_cents': 900}}


@pytest.mark.parametrize('line', ['P $0 $0.00', 'P $12', 'P $12 $14.20', 'P $1 $0.95\nP $1 $0.95'])
def test_reject(line):
    with pytest.raises(ValueError):
        extract([HEADER+line], {'P'})
