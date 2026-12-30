"""Check APC reseller identity, exact rack matching and build-price eligibility."""
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys

import pytest

ROOT = str(Path(__file__).resolve().parents[1])
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from wave11 import load_foundry
from wave11.test_wave11_seed import live_catalog
from wave8.scripts import cdw_prices as cdw
from wave8.services.hardware_compat import evaluate, offers, search


@pytest.fixture
def db():
    with closing(live_catalog()) as connection:
        load_foundry.load(connection)
        yield connection


def categories(db):
    return json.loads(db.execute(
        "SELECT primary_categories_json FROM hardware_vendors WHERE vendor_id='cdw'").fetchone()[0])


def test_cdw_public_prices(db, monkeypatch):
    monkeypatch.setattr(cdw, 'download', lambda _: pytest.fail('Projection must stay offline'))
    original = set(categories(db))
    assert cdw.load(db) == 6
    assert categories(db) == sorted(original | {'enclosure_floor'})
    rows = [q for q in offers(db) if q['seller_vendor_id'] == 'cdw']
    assert len(rows) == 6 and not db.execute('PRAGMA foreign_key_check').fetchall()
    snapshot = json.loads(cdw.OUT.read_bytes())
    comparable = {'AR3107B2': 283199, 'AR3150B2': 293499, 'AR3307B2': 359699, 'AR3350B2': 385299}
    excluded = {'AR3100B2': 231999, 'AR3300B2': 302799}
    for part, cents in (comparable | excluded).items():
        key = 'schneider-electric-' + part.lower()
        q, = [r for r in rows if r['sku_id'] == key]
        assert q['seller_sku_code'] == cdw.RACKS[part][0] and q['outbound_url'] == cdw.URLS[part]
        assert q['verified_at_utc'] == snapshot['verified_at_utc']
        assert q['channel_type'] == 'AUTHORIZED_DISTI' and q['price_unit_basis'] == 'per_unit'
        assert q['currency_code'] == 'USD' and q['price_low_usd'] == cents / 100
        assert q['price_high_usd'] is None and q['est_lead_time_weeks'] is None
        available = part in comparable
        assert q['availability_status'] == ('in_stock' if available else 'quote_only_oem')
        assert bool(q['contract_ref']) != available
        assert bool(q['comparable']) == available
        assert q['unit_low_cents'] == comparable.get(part)
        found = next(r for r in search(db, part)['items'] if r['sku_id'] == key)
        assert found['price'] == (cents / 100 if available else None)
        result = evaluate(db, [dict(sku_id=key, quantity=2)])
        assert result['complete_price'] == available
        assert result['low_cents'] == result['high_cents'] == (2 * cents if available else None)


def test_cdw_source_rejection(db, monkeypatch, tmp_path):
    doc = json.loads(cdw.OUT.read_bytes())
    doc['prices']['AR3100B2']['stock_status'] = 'In Stock'
    temporary = tmp_path / 'altered.json'
    temporary.write_text(json.dumps(doc), encoding='utf-8')
    monkeypatch.setattr(cdw, 'OUT', temporary)
    with pytest.raises(ValueError, match='Review changes'):
        cdw.load(db)
    with pytest.raises(ValueError, match='Unreviewed'):
        cdw.download('https://example.org/')
    monkeypatch.setattr(cdw, 'download', lambda _: 'verified partners and retailers')
    with pytest.raises(ValueError, match='US APC reseller'):
        cdw.refresh()


def test_cdw_preserves_projection_on_error(db):
    before = categories(db)
    db.execute("""CREATE TRIGGER block_last BEFORE INSERT ON hardware_vendor_listings
        WHEN NEW.seller_sku_code='7939887' BEGIN SELECT RAISE(ABORT,'blocked'); END""")
    with pytest.raises(sqlite3.IntegrityError, match='blocked'):
        cdw.load(db)
    assert categories(db) == before
    assert not db.execute("SELECT 1 FROM hardware_vendor_listings WHERE seller_vendor_id='cdw'").fetchone()
    db.execute("UPDATE hardware_skus SET depth_mm=999 WHERE part_number='AR3350B2'")
    with pytest.raises(ValueError, match='AR3350B2'):
        cdw.load(db)


SAMPLE = """
<script>var data={'product_id':'8291473','product_price':'2934.99','login_status':'False',
'product_stock_status':'In Stock'}</script>
APC NetShelter SX Server Rack Gen 2, 42U, 1991H x 750W x 1070D mm, with Sides, Black
<s>$4,415.00</s><span class="price-type-selected">$2,934.99</span> Advertised Price
Mfg # AR3150B2 CDW # 8291473 |
<input data-edc="8291473" min="1" value="1">
<input id="StickyHeaderStockStatus" type="hidden" value="In Stock">
"""


@pytest.mark.parametrize('old,new', [
    ('AR3150B2', 'AR3150W2'), ('750W', '600W'), ('CDW # 8291473', 'CDW # 8291474'),
    ('$2,934.99', '$4,415.00'), ('False', 'True'), ('Advertised Price', 'Contract Price'),
    ('min="1"', 'min="2"'), ('value="In Stock"', 'value="Item Backordered"'),
])
def test_cdw_requires_exact_public_evidence(old, new):
    assert cdw.extract('AR3150B2', SAMPLE)['usd_cents'] == 293499
    with pytest.raises(ValueError):
        cdw.extract('AR3150B2', SAMPLE.replace(old, new))
