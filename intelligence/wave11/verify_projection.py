"""Rehearse the Foundry projection using only the public rack API and memory."""
from contextlib import closing
import json
from pathlib import Path
import sqlite3
from urllib.request import urlopen

from wave8.scripts import seed_hardware, hardware_media_sync
from wave8.services.hardware_compat import seed_rules, evaluate, search
from wave11.load_foundry import load_reviewed

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://odcmatrix.com/api/v1/intelligence/hardware'
COLUMNS = 'slug vendor name scope cooling rack_kw bus source model_note'.split()


def project(db, systems):
    db.row_factory=sqlite3.Row
    db.execute('CREATE TABLE hardware_systems('+','.join(COLUMNS)+')')
    db.executemany('INSERT INTO hardware_systems VALUES (?,?,?,?,?,?,?,?,?)',
                   ([r[k] for k in COLUMNS] for r in systems))
    db.executescript((ROOT/'wave8/migrations/008_hardware_vendor_foundry.sql').read_text(encoding='utf8'))
    seed_hardware.seed(db)
    base=dict(db.execute('SELECT category_slug,count(*) FROM hardware_skus GROUP BY 1'))
    load_reviewed(db)
    hardware_media_sync.register(db)
    seed_rules(db)
    db.commit()
    if db.execute('PRAGMA foreign_key_check').fetchone() or db.execute('PRAGMA integrity_check').fetchone()[0]!='ok':
        raise ValueError('Invalid projection')
    count=lambda table:db.execute('SELECT count(*) FROM hardware_'+table).fetchone()[0]
    if count('skus')!=count('skus_fts') or count('skus')!=search(db)['total']:
        raise ValueError('Incomplete index')
    prices=dict(db.execute('SELECT channel_type,count(*) FROM hardware_vendor_listings GROUP BY 1'))
    categories=dict(db.execute('SELECT category_slug,count(*) FROM hardware_skus GROUP BY 1'))
    added={key:n-base.get(key,0) for key,n in categories.items()}
    unique=db.execute('SELECT count(distinct sku_id) FROM hardware_vendor_listings').fetchone()[0]
    priced=db.execute("SELECT count(*) FROM hardware_vendor_listings WHERE availability_status!='quote_only_oem'").fetchone()[0]
    for (key,) in db.execute('SELECT sku_id FROM hardware_skus'):
        evaluate(db,[dict(sku_id=key,quantity=1)])
    return dict(rack_sources=len(systems),skus=count('skus'),vendors=count('vendors'),
                price_rows=count('vendor_listings'),general_offers=priced,unique_parts_with_prices=unique,
                photo_subjects=count('media_assets'),categories=categories,added=added,
                channels=prices,compatibility_rules=count('compatibility_rules'))


if __name__=='__main__':
    with urlopen(SOURCE,timeout=30) as data, closing(sqlite3.connect(':memory:')) as db:
        if data.status!=200 or data.geturl()!=SOURCE:
            raise ValueError('Check rack source')
        print(json.dumps(project(db,json.loads(data.read(2_000_000))),indent=2))
