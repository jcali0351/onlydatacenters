"""Load the reviewed supplier and equipment files into a public Wave 8 projection."""
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys

ROOT = Path(__file__).resolve().parent


def read(filename, group):
    doc = json.loads((ROOT / filename).read_text(encoding='utf-8'))
    rows = doc[group]
    if not rows or doc['count'] != len(rows):
        raise ValueError(f'Unexpected {group} count')
    return rows


def insert(db, table, key, rows):
    columns = [r[1] for r in db.execute(f'PRAGMA table_info({table})')]
    names = ','.join(columns)
    bind = ','.join('?' for _ in columns)
    seen = set()
    added = 0
    for raw in rows:
        row = raw.copy()
        if table == 'hardware_skus':
            if row.pop('price_usd') is not None or row.pop('price_source_url') is not None:
                raise ValueError('Offers must go through the separate listing review')
        if row.keys() != set(columns) or row[key] in seen:
            raise ValueError(f'Unexpected fields or duplicate {key}')
        uid = row[key]
        seen.add(uid)
        values = tuple(json.dumps(row[k], ensure_ascii=False, sort_keys=True, allow_nan=False)
                       if k.endswith('_json') and row[k] is not None else row[k] for k in columns)
        old = db.execute(f'SELECT {names} FROM {table} WHERE {key}=?', (uid,)).fetchone()
        if old is not None:
            if tuple(old) != values:
                raise ValueError(f'Conflicting {key}: {uid}')
            continue
        if table == 'hardware_skus' and row['part_number'] and db.execute(
            'SELECT 1 FROM hardware_skus WHERE vendor_id=? AND part_number=?',
            (row['vendor_id'], row['part_number'])
        ).fetchone():
            raise ValueError(f'Part already exists under a different ID: {uid}')
        db.execute(f'INSERT INTO {table} ({names}) VALUES ({bind})', values)
        added += 1
    return added


def load(db, *, extensions=()):
    """One transaction. Populate the existing search projection through its triggers."""
    vendors = read('seed_vendors_expanded.json', 'vendors')
    skus = read('seed_balance_of_plant_skus.json', 'skus')
    for name in extensions:
        if name not in {'ups','cooling_grid','generation_metering'}:
            raise ValueError('Unreviewed equipment file')
        skus.extend(read('extensions/'+name+'.json', 'skus'))
    db.execute('PRAGMA foreign_keys=ON')
    if not db.execute('PRAGMA foreign_keys').fetchone()[0]:
        raise ValueError('Enable foreign keys before opening a transaction')
    db.execute('SAVEPOINT wave11_foundry')
    try:
        counts = {
            'vendors': insert(db, 'hardware_vendors', 'vendor_id', vendors),
            'skus': insert(db, 'hardware_skus', 'sku_id', skus),
        }
        indexed = {r[0]: r[1] for r in db.execute(
            'SELECT sku_id,COUNT(*) FROM hardware_skus_fts GROUP BY sku_id')}
        if any(indexed.get(r['sku_id']) != 1 for r in skus):
            raise ValueError('Missing or duplicate equipment search entry')
        if db.execute('PRAGMA foreign_key_check').fetchone():
            raise ValueError('Invalid equipment reference')
    except BaseException:
        # An interrupted run must never release a partially loaded snapshot.
        db.execute('ROLLBACK TO wave11_foundry')
        raise
    finally:
        db.execute('RELEASE wave11_foundry')
    return counts


EXTENSIONS = ('ups','cooling_grid','generation_metering')


def load_reviewed(db):
    """Assemble one fresh public projection. A mismatch invalidates the whole import."""
    from wave8.scripts import gsa_and_disti_price_verifier as texas, apc_prices, ny_ogs, cdw_prices
    db.execute('PRAGMA foreign_keys=ON')
    db.execute('SAVEPOINT wave11_review')
    try:
        counts = load(db, extensions=EXTENSIONS)
        for name, module in (('texas',texas),('apc',apc_prices),('ny',ny_ogs),('cdw',cdw_prices)):
            counts[name] = module.load(db)
        if db.execute('PRAGMA foreign_key_check').fetchone():
            raise ValueError('Unresolved price or seller')
    except BaseException:
        db.execute('ROLLBACK TO wave11_review')
        raise
    finally:
        db.execute('RELEASE wave11_review')
    return counts


if __name__ == '__main__':
    target = Path(sys.argv[1]).resolve(strict=True)
    with closing(sqlite3.connect(target.as_uri() + '?mode=rw', uri=True)) as db:
        print(load(db))
