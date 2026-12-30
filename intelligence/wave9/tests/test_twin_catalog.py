from pathlib import Path
import json,sqlite3,math
import pytest
from scripts import build_twin as s
from scripts.pack_twin_binary import HEADER,NODE

@pytest.fixture
def db():
    db=sqlite3.connect(':memory:')
    db.executescript("""CREATE TABLE facilities(id TEXT PRIMARY KEY,lat REAL,lon REAL,name TEXT,town TEXT,cc TEXT,private_note TEXT);
        INSERT INTO facilities VALUES('a',15.1,77.9,'Example building','Town','IN','internal text');
        INSERT INTO facilities VALUES('b',NULL,NULL,'No coordinates',NULL,NULL,'unmapped');
        CREATE TABLE power_generation_nodes(lat REAL,lon REAL,name TEXT,asset_type TEXT);
        CREATE TABLE network_nodes(lat REAL,lon REAL,name TEXT);
        CREATE TABLE policy_moratoriums(lat REAL,lon REAL,bill_or_order_ref TEXT,status TEXT);
        CREATE TABLE w4_pipeline(facility_id TEXT,year INTEGER,operating REAL,building REAL,prospective REAL);
        INSERT INTO w4_pipeline VALUES('a',2026,0,120,230);
        INSERT INTO w4_pipeline VALUES('a',2028,120,0,230);
        INSERT INTO w4_pipeline VALUES('b',2028,1,2,3);""")
    db.executescript((Path(__file__).resolve().parents[1]/'migrations/009_wave9_planetary_twin.sql').read_text())
    yield db
    db.close()

def test_binary_projection(tmp_path,db):
    release=tmp_path/'atlas'
    assert s.build(db,release,1798502400)==(1,2)
    raw=(release/'catalog.json').read_text()
    assert 'internal text' not in raw and 'unmapped' not in raw
    meta=json.loads(raw)
    assert len(meta['places'])==1 and len(meta['timeline'])==13
    assert meta['timeline']['2028']['basis']=='projection'
    assert meta['timeline']['2020']['basis']=='unavailable'
    assert meta['timeline']['2026']['plans']==350
    def pair(year):
        folder=release/str(year)
        info=json.loads((folder/'current.json').read_bytes())
        assert info['sha256']==meta['timeline'][str(year)]['sha256']
        return NODE.unpack_from((folder/info['file']).read_bytes(),HEADER.size)[2:4]
    assert pair(2026)==(0,350)
    assert pair(2028)==(120,230)
    assert all(math.isnan(n) for n in pair(2029))
    with pytest.raises(FileExistsError):s.build(db,release,1798502400)

def test_negative_capacity_fails_before_publication(tmp_path,db):
    db.execute("UPDATE w4_pipeline SET building=-1 WHERE year=2026")
    with pytest.raises(ValueError):s.build(db,tmp_path/'bad',1798502400)
    assert not (tmp_path/'bad/catalog.json').exists()
