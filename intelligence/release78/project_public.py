"""Create a disposable, strictly public projection from a consistent SQLite backup."""
from pathlib import Path
import sqlite3, sys, time
from contextlib import closing
from wave8.scripts import seed_hardware, hardware_media_sync
from wave8.services.hardware_compat import seed_rules
from wave11.load_foundry import load as load_foundry
from wave8.scripts.gsa_and_disti_price_verifier import load as load_contract
from wave9.scripts.build_twin import build

root=Path(__file__).resolve().parents[1]

def project(source,output):
    if output.exists() or source==output:raise ValueError('Use a fresh release directory')
    with closing(sqlite3.connect(source.resolve(strict=True).as_uri()+'?mode=ro',uri=True)) as old, closing(sqlite3.connect(output)) as db:
        db.execute('CREATE TABLE facilities(id TEXT PRIMARY KEY, name TEXT, lat REAL, lon REAL, cc TEXT, town TEXT, power_mw REAL)')
        db.executemany('INSERT INTO facilities VALUES(?,?,?,?,?,?,?)',old.execute(
            'SELECT id,name,lat,lon,cc,town,CASE WHEN power_mw>0 THEN power_mw END FROM facilities ORDER BY id'))
        # These are the tables already served by the public equipment, map and policy routes.
        for table,cols in {
            'w4_pipeline':'facility_id,year,operating,building,prospective',
            'network_corridors':'name,corridor_id','metro_power_rates':'name,slug',
            'power_generation_nodes':'lat,lon,name,asset_type','network_nodes':'lat,lon,name',
            'policy_moratoriums':'lat,lon,bill_or_order_ref,status',
            'hardware_systems':'*','hardware_interconnects':'system_id,fabric',
            'hardware_teardown_layers':'*','tech_components':'*','metrics_glossary':'*'
        }.items():
            cur=old.execute('SELECT '+cols+' FROM '+table+' ORDER BY rowid')
            fields=[x[0] for x in cur.description]
            if any(not col.replace('_','').isalnum() for col in fields):raise ValueError(table)
            db.execute('CREATE TABLE '+table+'('+','.join('"'+x+'"' for x in fields)+')')
            db.executemany('INSERT INTO '+table+' VALUES('+','.join('?' for _ in fields)+')',cur)
        db.commit()
        for name in ('wave8/migrations/008_hardware_vendor_foundry.sql','wave9/migrations/009_wave9_planetary_twin.sql'):
            db.executescript((root/name).read_text())
        seed_hardware.seed(db)
        load_foundry(db)
        load_contract(db)
        hardware_media_sync.register(db)
        seed_rules(db)
        db.commit()
        sites,readings=build(db,output.parent/'atlas',int(time.time()))
        db.commit()
        if db.execute('PRAGMA integrity_check').fetchone()!=('ok',) or db.execute('PRAGMA foreign_key_check').fetchone():
            raise RuntimeError('Database check failed')
        if db.execute('SELECT COUNT(*) FROM hardware_skus').fetchone()[0]<250 or not sites or not readings:
            raise RuntimeError('Incomplete snapshot')
        db.execute('PRAGMA wal_checkpoint(TRUNCATE)')
        print('Public sites and readings',sites,readings)

if __name__=='__main__':project(Path(sys.argv[1]),root/'public.db')
