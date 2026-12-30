"""Checks for the Wave 11 vendor and balance-of-plant seed files.

Run from the repository root:  python -m pytest intelligence/wave11/test_wave11_seed.py -q
Both files are loaded into an in-memory copy of the live schema, beside the live catalog.
"""
import json
import re
import sqlite3
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

import pytest

HERE = Path(__file__).resolve().parent
INTELLIGENCE = HERE.parent
if str(INTELLIGENCE) not in sys.path:
    sys.path.insert(0, str(INTELLIGENCE))

from wave8.scripts import seed_hardware  # noqa: E402
from wave8.services.hardware_compat import evaluate, search, seed_rules  # noqa: E402

VENDOR_FILE = HERE / 'seed_vendors_expanded.json'
SKU_FILE = HERE / 'seed_balance_of_plant_skus.json'
MIGRATION = INTELLIGENCE / 'wave8/migrations/008_hardware_vendor_foundry.sql'
VENDOR_DOC = json.loads(VENDOR_FILE.read_text(encoding='utf-8'))
SKU_DOC = json.loads(SKU_FILE.read_text(encoding='utf-8'))
VENDORS = VENDOR_DOC['vendors']
SKUS = SKU_DOC['skus']

MINIMUM = dict(liquid_cooling=15, power_800v_ups=15, transformer_substation=10,
               generation_backup=10, metering_acoustics=10)
PRICE_FIELDS = {'price_usd', 'price_source_url'}
LIVE_DOMAINS = {'vertiv': 'vertiv.com', 'schneider-electric': 'se.com', 'sel': 'selinc.com',
                'caterpillar': 'cat.com'}
# Makers that publish data sheets on a second domain of their own.
EXTRA_DOMAINS = {'trane-technologies': 'trane.com'}
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
UTC = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z')
BUS = re.compile(r'(?:48|54|208|400|415|480|800)V (?:AC|DC)')
ISO2 = {'US', 'CA', 'MX', 'GB', 'IE', 'FR', 'DE', 'CH', 'SE', 'DK', 'KR', 'TW', 'CN'}


def by_id(rows, key):
    return pytest.mark.parametrize('row', rows, ids=[r[key] for r in rows])


def columns(db, table):
    return {r[1] for r in db.execute(f'PRAGMA table_info({table})')}


def insert(db, table, row):
    values = {k: json.dumps(v, ensure_ascii=False, sort_keys=True) if k.endswith('_json') and v is not None else v
              for k, v in row.items() if k not in PRICE_FIELDS}
    db.execute(f"INSERT INTO {table} ({','.join(values)}) VALUES ({','.join(':' + k for k in values)})", values)


def live_catalog():
    db = sqlite3.connect(':memory:')
    db.row_factory = sqlite3.Row
    db.execute('CREATE TABLE hardware_systems(slug,vendor,name,scope,cooling,rack_kw,bus,source,model_note)')
    db.execute("INSERT INTO hardware_systems VALUES ('rack','Dell','Unit test','Rack','Liquid',200,'800V DC','https://dell.com/','Test')")
    db.executescript(MIGRATION.read_text(encoding='utf-8'))
    seed_hardware.seed(db)
    seed_rules(db)
    db.execute('PRAGMA foreign_keys = ON')
    return db


@pytest.fixture
def live():
    db = live_catalog()
    yield db
    db.close()


@pytest.fixture
def loaded():
    db = live_catalog()
    with db:
        for row in VENDORS:
            insert(db, 'hardware_vendors', row)
        for row in SKUS:
            insert(db, 'hardware_skus', row)
    yield db
    db.close()


def test_counts():
    assert VENDOR_DOC['count'] == len(VENDORS) >= 45
    assert SKU_DOC['count'] == len(SKUS) >= 60
    found = Counter(r['category_slug'] for r in SKUS)
    assert SKU_DOC['counts_by_category'] == dict(found)
    assert set(found) == set(MINIMUM)
    for category, least in MINIMUM.items():
        assert found[category] >= least, category


def test_fields_match_schema(live):
    vendor_columns = columns(live, 'hardware_vendors')
    sku_columns = columns(live, 'hardware_skus')
    assert all(set(r) == vendor_columns for r in VENDORS)
    assert all(set(r) == sku_columns | PRICE_FIELDS for r in SKUS)


def test_ids_are_new(live):
    vendor_ids = [r['vendor_id'] for r in VENDORS]
    sku_ids = [r['sku_id'] for r in SKUS]
    assert len(vendor_ids) == len(set(vendor_ids))
    assert len({r['vendor_name'].casefold() for r in VENDORS}) == len(VENDORS)
    assert len(sku_ids) == len(set(sku_ids))
    assert len({(r['vendor_id'], r['sku_name'].casefold()) for r in SKUS}) == len(SKUS)
    assert all(SLUG.fullmatch(i) and len(i) <= 96 for i in vendor_ids + sku_ids)
    live_vendors = {seed_hardware.slug(name) for name in seed_hardware.VENDORS}
    live_parts = {(r[0], r[1]) for r in live.execute('SELECT vendor_id,part_number FROM hardware_skus')}
    live_skus = {r[0] for r in live.execute('SELECT sku_id FROM hardware_skus')}
    assert len(live_vendors) == 16 and set(LIVE_DOMAINS) <= live_vendors
    assert not live_vendors & set(vendor_ids)
    assert not live_skus & set(sku_ids)
    assert not live_parts & {(r['vendor_id'], r['part_number']) for r in SKUS if r['part_number']}
    assert {r['vendor_id'] for r in SKUS} <= live_vendors | set(vendor_ids)


def test_loads_into_live_schema(live, loaded):
    before = live.execute('SELECT COUNT(*) FROM hardware_skus').fetchone()[0]
    after = loaded.execute('SELECT COUNT(*) FROM hardware_skus').fetchone()[0]
    assert after == before + len(SKUS)
    assert not loaded.execute('PRAGMA foreign_key_check').fetchall()
    assert loaded.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
    listings = 'SELECT COUNT(*) FROM hardware_vendor_listings'
    assert loaded.execute(listings).fetchone()[0] == live.execute(listings).fetchone()[0]
    assert search(loaded, 'CHx2000')['total'] >= 1


def test_every_sku_works_in_the_build_checker(loaded):
    for row in SKUS:
        result = evaluate(loaded, [dict(sku_id=row['sku_id'], quantity=1)])
        assert not result['complete_price'], row['sku_id']


@by_id(VENDORS, 'vendor_id')
def test_vendor(row):
    assert row['vendor_type'] in {'OEM', 'AUTHORIZED_DISTI', 'PUBLIC_CONTRACT', 'SECONDARY_MARKET', 'EPC_INTEGRATOR'}
    assert row['hq_country_iso2'] in ISO2
    assert row['mfg_countries_json'] == [], 'Factory countries are never guessed'
    assert row['primary_categories_json'] == sorted(set(row['primary_categories_json'])) != []
    used = {s['category_slug'] for s in SKUS if s['vendor_id'] == row['vendor_id']}
    assert used <= set(row['primary_categories_json'])
    assert urlsplit(row['official_url']).path == '/'
    assert UTC.fullmatch(row['verified_at_utc'])


@by_id(SKUS, 'sku_id')
def test_sku_values(row):
    for key in ('power_kw', 'cooling_capacity_kw', 'weight_kg', 'width_mm', 'depth_mm', 'height_mm',
                'rack_u_height', 'footprint_load_kg_m2', 'efficiency_pct'):
        value = row[key]
        assert value is None or (type(value) in (int, float) and value > 0), key
    assert row['efficiency_pct'] is None or 30 <= row['efficiency_pct'] < 100
    assert row['voltage_bus'] is None or BUS.fullmatch(row['voltage_bus'])
    assert UTC.fullmatch(row['updated_at_utc'])
    assert row['specs_json'].get('type')
    assert row['lead_time_weeks_low'] is None and row['lead_time_weeks_high'] is None
    assert 0 not in [v for v in row['specs_json'].values() if type(v) in (int, float)]


@by_id(SKUS, 'sku_id')
def test_build_checker_inputs(row):
    """The checker adds these fields up, so only the right equipment may carry them."""
    specs = row['specs_json']
    if row['cooling_capacity_kw'] is not None:
        assert row['category_slug'] == 'liquid_cooling' and 'CDU' in specs['type']
        assert 'approach_c' in specs and specs['basis']
        assert specs['approach_c'] is not None or 'not stated' in specs['basis']
    if 'output_kw_max' in specs:
        assert row['category_slug'] == 'generation_backup'
        assert specs['output_kw_max'] > 0 and specs['rating_basis'] and 'epa_class' in specs
    if 'attery storage' in specs['type']:
        assert 'output_kw_max' not in specs and specs['energy_kwh'] > 0
    elif row['category_slug'] == 'generation_backup':
        assert 'output_kw_max' in specs


@by_id(SKUS, 'sku_id')
def test_price_needs_a_source(row):
    price, source = row['price_usd'], row['price_source_url']
    if price is None:
        assert source is None
    else:
        assert type(price) in (int, float) and price > 0
        assert urlsplit(source).scheme == 'https'
    assert not any('price' in k or 'cost' in k or 'usd' in k for k in row['specs_json'])
    assert '$' not in json.dumps(row, ensure_ascii=False)


def test_urls():
    own = {r['vendor_id']: urlsplit(r['official_url']).hostname.removeprefix('www.') for r in VENDORS} | LIVE_DOMAINS
    links = [r['official_url'] for r in VENDORS] + [r['datasheet_url'] for r in SKUS]
    links += [r['url'] for r in SKU_DOC['reference_designs']]
    for link in links:
        parts = urlsplit(link)
        assert parts.scheme == 'https' and '.' in parts.hostname and not parts.username, link
        assert not re.search(r'[\s"<>()\\]', link), link
    for row in SKUS:
        host = urlsplit(row['datasheet_url']).hostname
        allowed = {own[row['vendor_id']], EXTRA_DOMAINS.get(row['vendor_id'], own[row['vendor_id']])}
        assert any(host == d or host.endswith('.' + d) for d in allowed), row['sku_id']


def test_reference_designs_are_not_products():
    names = ' '.join(r['sku_name'] for r in SKUS)
    for design in SKU_DOC['reference_designs']:
        assert design['title'] not in names
        assert 'sku_id' not in design and 'price_usd' not in design


# Banned words are assembled from pieces so this file never contains them.
BLOCKED_SOURCE = ('peering' + 'db', r'\bp' + r'db\b', r'\bnet' + r'ix?lan\b', r'\bix' + r'lan\b',
                  r'\bnet' + r'_id\b', r'\bix' + r'_id\b', r'\bpoc' + r'_set\b')
BLOCKED_COPY = ('chat' + 'gpt', 'open' + r'ai\b', 'anth' + 'ropic', r'\bclau' + r'de\b', r'\bgemi' + r'ni\b',
                'language' + r' model\b', r'\ba' + r'i[- ](?:generated|written|assisted|created)',
                r'(?:generated|written|created) (?:by|with|using) (?:an? )?a' + r'i\b')


@pytest.mark.parametrize('path', [VENDOR_FILE, SKU_FILE, Path(__file__).resolve()], ids=lambda p: p.name)
def test_locks(path):
    text = path.read_text(encoding='utf-8')
    for pattern in BLOCKED_SOURCE + BLOCKED_COPY:
        assert not re.search(pattern, text, re.I), pattern
    assert '\ufffd' not in text


@pytest.mark.parametrize('path', [VENDOR_FILE, SKU_FILE], ids=lambda p: p.name)
def test_no_personal_details(path):
    text = path.read_text(encoding='utf-8')
    assert not re.search(r'[\w.+-]+@[\w-]+\.\w+', text), 'email address'
    assert not re.search(r'\b(?:founder|founded by|owner|CEO)\b', text, re.I)
    assert not re.search(r'\bJohn\s+[A-Z]', text), 'first name followed by a surname'
