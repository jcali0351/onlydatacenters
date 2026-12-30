"""Checks for the manufacturing plant seed: format, duplicates and provenance.

Run from the repository root:  python -m pytest intelligence/wave13/test_manufacturing_plants_seed.py -q
The tests stay offline. The source pages are re-read with
python intelligence/wave13/validate_manufacturing_plants.py --online
"""
import copy
import importlib.util
import json
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
INTELLIGENCE = HERE.parent
_spec = importlib.util.spec_from_file_location('validate_manufacturing_plants', HERE / 'validate_manufacturing_plants.py')
check = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(check)

DOC = json.loads(check.SEED.read_text(encoding='utf-8'))
PLANTS = DOC['plants']
TODAY = '2026-12-31'


def vendors(name):
    return {v['vendor_id'] for v in json.loads((INTELLIGENCE / 'wave11' / name).read_text(encoding='utf-8'))['vendors']}


# The first 16 vendors are the live catalog's; the rest come from the two Wave 11 vendor files.
KNOWN_VENDORS = vendors('seed_vendors_expanded.json') | vendors('seed_open_parts_vendors.json') | {
    'nvidia', 'dell', 'cerebras', 'amd', 'hpe', 'google', 'aws', 'supermicro', 'lenovo', 'arista',
    'schneider-electric', 'vertiv', 'sel', 'caterpillar', 'cisco', 'ubiquiti'}


def broken(change, row=0):
    """The problems reported after one change to a copy of the seed."""
    doc = copy.deepcopy(DOC)
    change(doc, doc['plants'][row])
    return check.problems(doc, TODAY)


def test_the_seed_has_no_problems():
    assert check.problems(DOC, TODAY) == []


def test_every_vendor_id_is_already_known():
    assert {p['vendor_id'] for p in PLANTS} - {None} <= KNOWN_VENDORS


def test_one_vendor_id_per_maker():
    pairs = {(p['manufacturer'], p['vendor_id']) for p in PLANTS}
    assert len(pairs) == len({m for m, _ in pairs})
    ids = [v for _, v in pairs if v]
    assert len(ids) == len(set(ids))


def test_every_approved_maker_is_used():
    assert {p['manufacturer'] for p in PLANTS} == set(check.OFFICIAL_DOMAINS)


def test_unconfirmed_starts_are_not_shown_as_operating():
    for p in PLANTS:
        if p['status_note'] and 'no later page confirms' in p['status_note']:
            assert p['operating_status'] is None, p['plant_id']


def test_gaps_are_listed():
    assert DOC['gaps'] and all(set(g) == {'manufacturer', 'gap'} and all(g.values()) for g in DOC['gaps'])


# Each case breaks one thing, and the validator has to name it.

def copy_row(doc, row):
    doc['plants'].append(copy.deepcopy(row))


def copy_row_with_new_id(doc, row):
    doc['plants'].append({**copy.deepcopy(row), 'plant_id': row['plant_id'] + '-again'})


def copy_row_under_another_name(doc, row):
    doc['plants'].append({**copy.deepcopy(row), 'plant_id': row['plant_id'] + '-again',
                          'facility_name': 'Another name', 'city': row['city'].upper()})


@pytest.mark.parametrize('change, message', [
    (copy_row, 'plant_id used 2 times'),
    (copy_row_with_new_id, 'facility name as'),
    (copy_row_under_another_name, 'product and status as'),
])
def test_duplicates_are_caught(change, message):
    assert any(message in p for p in broken(change))


def test_a_plant_listed_under_a_sister_brand_is_caught():
    row = next(i for i, p in enumerate(PLANTS) if p['manufacturer'] == 'Solar Turbines (Caterpillar)')

    def change(doc, plant):
        doc['plants'].append({**copy.deepcopy(plant), 'plant_id': 'caterpillar-san-diego', 'manufacturer': 'Caterpillar'})
    assert any('same maker, place' in p for p in broken(change, row))


@pytest.mark.parametrize('field, value, message', [
    ('source_url', None, 'source_url is required'),
    ('source_url', 'http://www.abb.com/plant', 'plain https'),
    ('source_url', 'https://en.wikipedia.org/wiki/Factory', 'not an approved primary source'),
    ('source_url', 'https://abb.com.example.org/plant', 'not an approved primary source'),
    ('source_type', 'government', 'not an approved primary source'),
    ('source_type', 'blog', 'unknown source type'),
    ('source_terms', [], 'source_terms must be'),
    ('source_terms', ['a page that names no place'], 'no source term names the place'),
    ('source_terms', ['x' * 200], 'must stay under'),
    ('verified_on', None, 'verified_on is required'),
    ('verified_on', '2026-02-30', 'verified_on must be'),
    ('verified_on', '2027-06-01', 'in the future'),
    ('status_as_of', '2026-12-31', 'later than verified_on'),
    ('status_as_of', 'last spring', 'status_as_of must be'),
])
def test_missing_or_weak_provenance_is_caught(field, value, message):
    assert any(message in p for p in broken(lambda doc, row: row.update({field: value})))


@pytest.mark.parametrize('field, value, message', [
    ('city', '', 'must be text or null'),
    ('product_text', 0, 'must be text or null'),
    ('country_iso2', 'XX', 'unknown country'),
    ('category_slug', 'gpu', 'unknown category'),
    ('category_slug', None, 'must both be set'),
    ('operating_status', 'open', 'unknown status'),
    ('product_text', 'Busway for $900', 'holds a price'),
])
def test_bad_values_are_caught(field, value, message):
    assert any(message in p for p in broken(lambda doc, row: row.update({field: value})))


def test_an_unconfirmed_status_needs_a_reason():
    assert any('needs a status_note' in p
               for p in broken(lambda doc, row: row.update(operating_status=None, status_note=None)))


def test_extra_fields_and_stale_counts_are_caught():
    assert any('fields differ' in p for p in broken(lambda doc, row: row.update(price_usd=1)))
    assert 'count does not match the rows' in broken(lambda doc, row: doc['plants'].pop())
    assert 'counts_by_country does not match the rows' in broken(lambda doc, row: doc['counts_by_country'].update(US=1))
