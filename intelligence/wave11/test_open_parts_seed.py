"""Checks for the open parts seed: racks, UPS systems, servers and Grainger links.

Run from the repository root:  python -m pytest intelligence/wave11/test_open_parts_seed.py -q
The files are loaded into an in-memory copy of the live schema, after the live catalog and the
first Wave 11 seed files.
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

VENDOR_FILE = HERE / 'seed_open_parts_vendors.json'
SKU_FILE = HERE / 'seed_open_parts.json'
LINK_FILE = HERE / 'seed_grainger_links.json'
MIGRATION = INTELLIGENCE / 'wave8/migrations/008_hardware_vendor_foundry.sql'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


VENDOR_DOC, SKU_DOC, LINK_DOC = read(VENDOR_FILE), read(SKU_FILE), read(LINK_FILE)
VENDORS, SKUS, LINKS = VENDOR_DOC['vendors'], SKU_DOC['skus'], LINK_DOC['links']
FIRST_VENDORS = read(HERE / 'seed_vendors_expanded.json')['vendors']
FIRST_SKUS = read(HERE / 'seed_balance_of_plant_skus.json')['skus']
SYSTEMS = read(INTELLIGENCE / 'wave3/wave3/seed.json')['systems']

PRICE_FIELDS = {'price_usd', 'price_source_url'}
HEAD_OFFICE = {'conteg': 'CZ', 'cyberpower': 'TW', 'grainger': 'US', 'panduit': 'US', 'rittal': 'DE'}
RACK_HOSTS = {'rittal': 'www.rittal.com', 'conteg': 'www.conteg.com', 'panduit': 'www.panduit.com',
              'eaton': 'assets.tripplite.com', 'cyberpower': 'www.cyberpower.com'}
EPA = 'https://www.energystar.gov/productfinder/product/certified-'
RECORD = re.compile(r'https://github\.com/netbox-community/devicetype-library/blob/[0-9a-f]{40}/'
                    r'(?:rack|device)-types/[\w%./+-]+\.ya?ml')
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
UTC = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z')
UNIT_MM = 44.45


def by_id(rows):
    return pytest.mark.parametrize('row', rows, ids=[r['sku_id'] for r in rows])


def of(category):
    return [r for r in SKUS if r['category_slug'] == category]


RACKS, UPS, SERVERS = of('enclosure_floor'), of('power_800v_ups'), of('compute_rack')


def columns(db, table):
    return {r[1] for r in db.execute(f'PRAGMA table_info({table})')}


def insert(db, table, row):
    values = {k: json.dumps(v, ensure_ascii=False, sort_keys=True) if k.endswith('_json') and v is not None else v
              for k, v in row.items() if k not in PRICE_FIELDS}
    db.execute(f"INSERT INTO {table} ({','.join(values)}) VALUES ({','.join(':' + k for k in values)})", values)


@pytest.fixture(scope='module')
def before():
    """The live catalog with the first Wave 11 files on top."""
    db = sqlite3.connect(':memory:')
    db.row_factory = sqlite3.Row
    db.execute('CREATE TABLE hardware_systems(slug,vendor,name,status,scope,cooling,rack_kw,bus,rack_lb,modes,spec,source,model_note)')
    db.executemany(f"INSERT INTO hardware_systems VALUES ({','.join('?' * 13)})",
                   [[json.dumps(v) if isinstance(v, (dict, list)) else v for v in row[:13]] for row in SYSTEMS])
    db.executescript(MIGRATION.read_text(encoding='utf-8'))
    seed_hardware.seed(db)
    seed_rules(db)
    db.execute('PRAGMA foreign_keys = ON')
    with db:
        for row in FIRST_VENDORS:
            insert(db, 'hardware_vendors', row)
        for row in FIRST_SKUS:
            insert(db, 'hardware_skus', row)
    yield db
    db.close()


@pytest.fixture(scope='module')
def loaded(before):
    db = sqlite3.connect(':memory:')
    before.backup(db)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys = ON')
    with db:
        for row in VENDORS:
            insert(db, 'hardware_vendors', row)
        for row in SKUS:
            insert(db, 'hardware_skus', row)
    yield db
    db.close()


def test_counts():
    assert VENDOR_DOC['count'] == len(VENDORS)
    assert LINK_DOC['count'] == len(LINKS)
    assert SKU_DOC['count'] == len(SKUS) == len(RACKS) + len(UPS) + len(SERVERS)
    assert SKU_DOC['counts_by_category'] == dict(Counter(r['category_slug'] for r in SKUS))
    assert min(len(RACKS), len(UPS), len(SERVERS)) >= 50


def test_fields_match_schema(before):
    assert all(set(r) == columns(before, 'hardware_vendors') for r in VENDORS)
    assert all(set(r) == columns(before, 'hardware_skus') | PRICE_FIELDS for r in SKUS)


def test_ids_are_new(before):
    vendor_ids, sku_ids = [r['vendor_id'] for r in VENDORS], [r['sku_id'] for r in SKUS]
    parts = [(r['vendor_id'], r['part_number'].casefold()) for r in SKUS]
    others = [(r['vendor_id'], p.casefold()) for r in SKUS for p in r['specs_json'].get('related_part_numbers', [])]
    assert len(vendor_ids) == len(set(vendor_ids)) and len(sku_ids) == len(set(sku_ids))
    assert len(parts + others) == len(set(parts + others)), 'a part number may appear only once'
    assert all(SLUG.fullmatch(i) and len(i) <= 96 for i in vendor_ids + sku_ids)
    old_vendors = {r[0] for r in before.execute('SELECT vendor_id FROM hardware_vendors')}
    old_skus = {r[0] for r in before.execute('SELECT sku_id FROM hardware_skus')}
    old_parts = {(r[0], r[1].casefold()) for r in before.execute(
        'SELECT vendor_id,part_number FROM hardware_skus WHERE part_number IS NOT NULL')}
    assert not old_vendors & set(vendor_ids) and not old_skus & set(sku_ids)
    assert not old_parts & set(parts + others)
    assert {r['vendor_id'] for r in SKUS} <= old_vendors | set(vendor_ids)


def test_servers_are_not_live_already(before):
    def model(name):
        return re.sub(r'[^a-z0-9]', '', name.split('·')[0].casefold().replace('compute', ''))
    live = {(r[0], model(r[1])) for r in before.execute(
        "SELECT vendor_id,sku_name FROM hardware_skus WHERE category_slug='compute_rack'")}
    assert ('dell', 'poweredger760') in live and ('hpe', 'proliantdl380gen12') in live
    for row in SERVERS:
        assert (row['vendor_id'], model(row['sku_name'])) not in live, row['sku_id']


def test_loads_into_live_schema(before, loaded):
    count = 'SELECT COUNT(*) FROM '
    assert loaded.execute(count + 'hardware_skus').fetchone()[0] == \
        before.execute(count + 'hardware_skus').fetchone()[0] + len(SKUS)
    assert not loaded.execute('PRAGMA foreign_key_check').fetchall()
    assert loaded.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
    listings = count + 'hardware_vendor_listings'
    assert loaded.execute(listings).fetchone()[0] == before.execute(listings).fetchone()[0]
    assert search(loaded, 'SMT1500RM2UC')['total'] == 1


def test_every_sku_works_in_the_build_checker(loaded):
    for row in SKUS:
        assert not evaluate(loaded, [dict(sku_id=row['sku_id'], quantity=1)])['complete_price'], row['sku_id']


def test_vendors():
    assert {r['vendor_id']: r['hq_country_iso2'] for r in VENDORS} == HEAD_OFFICE
    for row in VENDORS:
        assert row['vendor_type'] == ('AUTHORIZED_DISTI' if row['vendor_id'] == 'grainger' else 'OEM')
        assert row['mfg_countries_json'] == [], 'Factory countries are never guessed'
        assert urlsplit(row['official_url']).scheme == 'https' and urlsplit(row['official_url']).path == '/'
        assert {s['category_slug'] for s in SKUS if s['vendor_id'] == row['vendor_id']} <= set(row['primary_categories_json'])
        assert UTC.fullmatch(row['verified_at_utc'])


@by_id(SKUS)
def test_values(row):
    specs = row['specs_json']
    for key in ('weight_kg', 'width_mm', 'depth_mm', 'height_mm', 'rack_u_height', 'efficiency_pct'):
        assert row[key] is None or (type(row[key]) in (int, float) and row[key] > 0), key
    for key in ('width_mm', 'depth_mm', 'height_mm'):
        assert row[key] is None or 80 <= row[key] <= 3000, key
    assert row['rack_u_height'] is None or type(row['rack_u_height']) is int
    for key in ('release_year', 'power_kw', 'cooling_capacity_kw', 'footprint_load_kg_m2',
                'lead_time_weeks_low', 'lead_time_weeks_high', 'price_usd', 'price_source_url'):
        assert row[key] is None, key
    assert row['lifecycle_status'] == 'planning_scenario' and UTC.fullmatch(row['updated_at_utc'])
    assert specs['type'] and specs['basis'] and specs['source']
    assert None not in specs.values() and 0 not in [v for v in specs.values() if type(v) in (int, float)]
    assert 'source_record_url' not in specs or RECORD.fullmatch(specs['source_record_url'])
    assert not any('price' in k or 'cost' in k or 'usd' in k for k in specs)
    assert '$' not in json.dumps(row, ensure_ascii=False) and 'None' not in row['summary_public'] + row['summary_engineer']


@by_id(RACKS)
def test_rack(row):
    link = urlsplit(row['datasheet_url'])
    assert link.scheme == 'https' and link.hostname == RACK_HOSTS[row['vendor_id']]
    assert row['rack_u_height'] >= 20
    assert f"{row['rack_u_height']}U" in row['sku_name'] and f"{row['rack_u_height']}U" in row['summary_public']
    if row['height_mm']:
        spare = row['height_mm'] - row['rack_u_height'] * UNIT_MM
        assert 0 < spare < 260, 'outside height must be a little more than the rack units'
    depth = row['depth_mm'] or row['specs_json'].get('depth_max_mm') or 9999
    assert row['specs_json'].get('max_equipment_mm', 0) <= depth
    assert 'static_load_kg' in row['specs_json'] or 'static_load_n' in row['specs_json']


@by_id(UPS)
def test_ups(row):
    specs = row['specs_json']
    assert row['datasheet_url'] == f"{EPA}uninterruptible-power-supplies/details/{specs['energy_star_ids'][0]}"
    assert .5 <= specs['nameplate_kw'] <= 2000 and f"{specs['nameplate_kw']} kW" in row['sku_name']
    assert 0 < specs.get('nameplate_kw_min', specs['nameplate_kw']) <= specs['nameplate_kw']
    assert specs.get('frame_kw_max', 9999) > specs['nameplate_kw']
    assert row['efficiency_pct'] is None or 85 <= row['efficiency_pct'] < 100
    volts = {(480, 480): '480V AC', (380, 415): '400V AC', (415, 415): '415V AC', (208, 220): '208V AC'}
    assert row['voltage_bus'] == volts.get(tuple(specs['output_voltage_v']))
    if row['rack_u_height']:
        assert -9 <= row['height_mm'] - row['rack_u_height'] * UNIT_MM <= 5
    assert not re.search(r'[*\[\](),/]', row['part_number']), 'part number must be exact'


@by_id(SERVERS)
def test_server(row):
    specs = row['specs_json']
    ids = [i for t in specs['tested_setups'] for i in t['energy_star_ids']]
    assert row['datasheet_url'].startswith(EPA + 'enterprise-servers/details/')
    assert row['datasheet_url'].rsplit('/', 1)[1] in ids and len(ids) == len(set(ids))
    assert specs['scope'] == 'Node', 'a single server must not count as a full rack'
    assert 1 <= row['rack_u_height'] <= 8 and specs['sockets'] in (1, 2)
    for setup in specs['tested_setups']:
        assert 1 <= setup['processors'] <= specs['sockets']
        assert 20 <= setup.get('idle_w', 20) <= 1000 and 100 <= setup.get('power_supply_w', 100) <= 4000
    idle = {}
    for setup in specs['tested_setups']:
        if 'idle_w' in setup and 'processor' in setup:
            idle.setdefault(setup['processor'], []).append(setup['idle_w'])
    assert all(v == sorted(v) for v in idle.values()), 'more processors must not idle lower'


def test_sources_are_open():
    assert {s['licence'] for s in SKU_DOC['sources']} == {'Public domain', 'CC0 1.0'}
    assert all(urlsplit(s[k]).scheme == 'https' for s in SKU_DOC['sources'] for k in ('url', 'licence_url'))


def test_grainger_links(loaded):
    known = {r[0]: r[1] for r in loaded.execute('SELECT sku_id,part_number FROM hardware_skus')}
    assert len({r['sku_id'] for r in LINKS}) == len(LINKS) == len({r['seller_sku_code'] for r in LINKS})
    for row in LINKS:
        assert set(row) == {'sku_id', 'seller_vendor_id', 'maker_part_number', 'seller_sku_code', 'outbound_url',
                            'match', 'page_opened', 'seen_on'}, 'links carry no price, stock or copied text'
        assert known[row['sku_id']] == row['maker_part_number'], 'exact part number only'
        assert row['seller_vendor_id'] == 'grainger' and type(row['page_opened']) is bool
        assert re.fullmatch(r'[0-9A-Z]{5,6}', row['seller_sku_code'])
        assert re.fullmatch(r'https://www\.grainger\.com/product/(?:[\w-]+-)?' + row['seller_sku_code'], row['outbound_url'])
        assert re.fullmatch(r'\d{4}-\d{2}-\d{2}', row['seen_on'])
    assert all(v.startswith('https://www.grainger.com/category/') for v in LINK_DOC['browse'].values())
    assert 'grainger.com' not in SKU_FILE.read_text(encoding='utf-8'), 'no product data comes from the seller'


# Banned words are assembled from pieces so this file never contains them.
BLOCKED_SOURCE = ('peering' + 'db', r'\bp' + r'db\b', r'\bnet' + r'ix?lan\b', r'\bix' + r'lan\b',
                  r'\bnet' + r'_id\b', r'\bix' + r'_id\b', r'\bpoc' + r'_set\b')
BLOCKED_COPY = ('chat' + 'gpt', 'open' + r'ai\b', 'anth' + 'ropic', r'\bclau' + r'de\b', r'\bgemi' + r'ni\b',
                'language' + r' model\b', r'\ba' + r'i[- ](?:generated|written|assisted|created)',
                r'(?:generated|written|created) (?:by|with|using) (?:an? )?a' + r'i\b')


@pytest.mark.parametrize('path', [VENDOR_FILE, SKU_FILE, LINK_FILE, Path(__file__).resolve()], ids=lambda p: p.name)
def test_locks(path):
    text = path.read_text(encoding='utf-8')
    for pattern in BLOCKED_SOURCE + BLOCKED_COPY:
        assert not re.search(pattern, text, re.I), pattern
    assert '\ufffd' not in text
    if path.suffix == '.json':
        assert not re.search(r'[\w.+-]+@[\w-]+\.\w+', text), 'email address'
        assert not re.search(r'\b(?:founder|founded by|owner|CEO)\b', text, re.I)
        assert not re.search(r'\bJohn\s+[A-Z]', text), 'first name followed by a surname'
