"""End-to-end benchmark. Generated fixtures live in a fresh temporary database."""
from pathlib import Path
from tempfile import TemporaryDirectory
import sqlite3
import random
import json
from statistics import median
from pack_twin_binary import publish,validate,brotli

def bench():
    with TemporaryDirectory() as folder:
        root=Path(folder)
        r=random.Random(810)
        db=sqlite3.connect(root/'benchmark.db')
        try:
            db.execute('CREATE TABLE facilities(id TEXT PRIMARY KEY, lat REAL, lon REAL)')
            db.executemany('INSERT INTO facilities VALUES(?,?,?)',
                    ((f'place-{i:06}',r.uniform(-75,75),r.uniform(-180,180)) for i in range(100000)))
            db.executescript((Path(__file__).resolve().parents[1]/'migrations/008_wave8_planetary_twin.sql').read_text(encoding='utf8'))
            samples=[]
            for i in range(5):
                meta=publish(db,root,1798600000+i)
                assert validate((root/meta['file']).read_bytes())==100000
                assert brotli.decompress((root/meta['brotli']).read_bytes())==(root/meta['file']).read_bytes()
                samples.append(meta['total_ms'])
            print(json.dumps(dict(ms=samples,median=median(samples),raw=meta['bytes'],compressed=meta['br_bytes'])))
            if max(samples)>=350:
                raise SystemExit('Over 350 ms on this host')
        finally:
            db.close()

if __name__=='__main__':
    bench()
