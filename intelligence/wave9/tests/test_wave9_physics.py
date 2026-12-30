import hashlib
import json
import math
from pathlib import Path
import sqlite3
from datetime import datetime,timezone
import pytest
from scripts import pack_twin_binary as pack
from scripts import ats_jobs_ingestor as jobs
from services import wave9_physics as m

SQL=(Path(__file__).resolve().parents[1]/'migrations/009_wave9_planetary_twin.sql').read_text(encoding='utf8')
NOW='2026-12-30T00:15:00+00:00'

@pytest.fixture
def db():
    conn=sqlite3.connect(':memory:')
    conn.execute('CREATE TABLE facilities(id TEXT PRIMARY KEY,lat REAL,lon REAL)')
    conn.execute("INSERT INTO facilities VALUES('slug-a',35,-80)")
    conn.executescript(SQL)
    jobs.seed(conn)
    yield conn
    conn.close()

def test_tree(db):
    db.execute("INSERT INTO facilities VALUES('slug-b',35.005,-80.12)")
    ids=dict(db.execute('SELECT facility_id,node_id FROM twin_facility_keys'))
    assert len(set(ids.values()))==2
    assert len(jobs.nearby(db,35,-80))==2
    db.execute("UPDATE facilities SET lat=NULL WHERE id='slug-a'")
    assert [k for k,d in jobs.nearby(db,35,-80)]==['slug-b']
    db.execute("UPDATE facilities SET id='new',lat=35 WHERE id='slug-a'")
    db.executescript(SQL)
    assert db.execute("SELECT node_id FROM twin_facility_keys WHERE facility_id='new'").fetchone()[0]==ids['slug-a']
    db.execute("DELETE FROM facilities WHERE id='new'")
    assert db.execute('SELECT COUNT(*) FROM facility_rtree').fetchone()==(1,)
    assert db.execute('PRAGMA foreign_key_check').fetchall()==[]

def test_date_line(db):
    db.executemany('INSERT INTO facilities VALUES(?,?,?)',[('west',0,-179.96),('far',.29,179.75),('pole',89.99,160)])
    assert [k for k,d in jobs.nearby(db,0,179.96)]==['west']
    assert jobs.nearby(db,89.99,10)[0][0]=='pole'
    with pytest.raises(ValueError):
        jobs.nearby(db,0,0,36)

def test_layout():
    node=pack.encode(4294967295,35,-80,100,240,7.42,-8.3,.721,-1,2048,15,10,22,4,1.24,6)
    fields=pack.NODE.unpack(node)
    assert len(node)==32 and fields[4:6]==(742,-83)
    assert fields[6]&1023==721 and fields[6]>>10==33
    assert fields[7]==0xf800 and fields[8]==10+(22<<8)
    assert fields[9]==4+(124<<4)+(6<<12) and fields[10]==4294967295
    frame=pack.frame(node,1700000000,6.3,5)
    assert pack.HEADER.unpack_from(frame)==(b'ODC8',1,1,1700000000,63,5,hashlib.sha256(node).digest()[:8])
    assert pack.validate(frame)==1
    with pytest.raises(ValueError):
        pack.validate(frame[:-1]+b'\0')

@pytest.mark.parametrize('bad',[dict(stage=5),dict(active_mw=-1),dict(pue=2.56),dict(flags=16),
        dict(probability=math.nan),dict(sar_db=math.inf),dict(sensor_mask=4096),dict(birth=255)])
def test_invalid(bad):
    with pytest.raises(ValueError):
        pack.encode(1,0,0,**bad)

def test_atomic(db,tmp_path,monkeypatch):
    info=pack.publish(db,tmp_path,1731000000)
    data=(tmp_path/info['file']).read_bytes()
    assert len(data)==64 and data==pack.brotli.decompress((tmp_path/info['brotli']).read_bytes())
    assert math.isnan(pack.NODE.unpack_from(data,32)[2])
    assert hashlib.sha256(data).hexdigest()==info['sha256']
    manifest=tmp_path/'current.json'
    before=manifest.read_bytes()
    real=pack.atomic
    def fail(path,body):
        if path.suffix=='.br':
            raise OSError('interruption')
        real(path,body)
    monkeypatch.setattr(pack,'atomic',fail)
    with pytest.raises(OSError):
        pack.publish(db,tmp_path,1731000001)
    assert manifest.read_bytes()==before and (tmp_path/info['file']).read_bytes()==data

def test_catalog(db):
    jobs.seed(db)
    assert db.execute('SELECT count(*) FROM ats_company_feeds').fetchone()[0]==len(jobs.FEEDS)>=150
    assert db.execute('SELECT sum(enabled) FROM ats_company_feeds').fetchone()==(0,)
    assert {v[3] for v in jobs.FEEDS.values()}>={'ashby','greenhouse','lever_us','lever_eu','workable','usajobs','smartrecruiters','jsonld_sitemap'}
    with pytest.raises(sqlite3.IntegrityError):
        db.execute("UPDATE ats_company_feeds SET source_url='http://example.com/'")

def test_jobs(db):
    key='ashby-crusoe'
    loc={'Monroe':(35.01,-80)}
    job=dict(id='a',title='CDU Commissioning Engineer',location='Monroe',jobUrl='https://jobs.ashbyhq.com/Crusoe/a')
    assert jobs.ingest(db,key,{'jobs':[job,job]},NOW,loc)==1
    rec=db.execute('SELECT matched_facility_id,phase_signal,distance_to_facility_km FROM job_postings').fetchone()
    assert rec[:2]==('slug-a','PHASE_C_CX_TESTING') and 1<rec[2]<2
    assert jobs.hiring_signal(db,'slug-a',datetime.fromisoformat(NOW))['PHASE_C_CX_TESTING']['recent']==1
    find=lambda:db.execute("SELECT title FROM job_postings_fts WHERE job_postings_fts MATCH 'commissioning'").fetchall()
    assert len(find())==1
    assert jobs.ingest(db,key,{'jobs':[dict(job,id='b',title='Site acquisition lead',isRemote=True)]},'2026-12-30T02:00:00+00:00',loc)==1
    assert not find()
    assert not db.execute('SELECT matched_facility_id FROM job_postings WHERE is_active').fetchone()[0]
    assert jobs.normalize(key,dict(job,jobUrl='https://unapproved.org/Crusoe/a'),NOW) is None
    assert jobs.normalize(key,dict(job,title='Data center recruiter'),NOW) is None
    with pytest.raises(ValueError):
        jobs.ingest(db,key,{'jobs':[]},NOW)
    assert db.execute('SELECT count(*) FROM job_postings_fts').fetchone()==(1,)

@pytest.mark.parametrize('title,prefix',[('Substation technician','B'),('Relay Technician','C'),
    ('Critical facilities engineer','D'),('Site acquisition lead','A'),('FERC rate analyst','R')])
def test_phases(title,prefix):
    assert jobs.classify(title)[1].startswith('PHASE_'+prefix+'_')

def test_forum_search_visibility(db):
    db.execute("INSERT INTO forum_users (user_id,handle,created_at_utc) VALUES ('u','pilot',?)",(NOW,))
    db.execute("""INSERT INTO forum_threads (thread_id,channel_slug,author_user_id,title,created_at_utc,last_activity_utc)
        VALUES ('t','grid-silicon','u','Transformer',?,?)""",(NOW,NOW))
    db.execute("""INSERT INTO forum_posts (post_id,thread_id,author_user_id,body_markdown,body_rendered_html,pow_difficulty,
      pow_nonce,content_sha256,status,created_at_utc) VALUES ('p','t','u','testing','testing',16,'fixture',?,'held_review',?)""",('e'*64,NOW))
    n=lambda:db.execute('SELECT count(*) FROM forum_fts').fetchone()[0]
    assert n()==0
    db.execute("UPDATE forum_posts SET status='published'")
    assert n()==1
    db.execute("UPDATE forum_threads SET title='Relay'")
    assert db.execute("SELECT title FROM forum_fts WHERE forum_fts MATCH 'relay'").fetchone()==('Relay',)
    db.execute("UPDATE forum_posts SET status='removed_policy'")
    assert n()==0
    db.executescript(SQL)
    assert n()==0

def test_convergence():
    assert m.convergence({})['probability']==pytest.approx(.15)
    hit=m.convergence({12:0,5:180},claim=.5)
    assert hit['mask']==2064 and hit['weights'][4]==pytest.approx(math.log(18.5)/2)
    assert hit['stamp']==m.convergence({5:180,12:0},claim=.5)['stamp']
    assert m.convergence({},{4:.25})['probability']<.15
    with pytest.raises(ValueError):
        m.convergence({5:2},{5:.25})

def test_sar():
    assert m.sar(-10,-14,-10,.7,0)['stage']==0
    assert m.sar(-13,-15,-10,.15,-.25,bare_days=60)['stage']==1
    assert m.sar(-5,-16,-10,.15,0,passes=2)['stage'] is None
    assert m.sar(-5,-16,-10,.15,0,passes=3)['stage']==2
    assert m.sar(-5,-16,-10,.15,0,albedo=.5,yard_delta=3)['stage']==3
    assert m.sar(-5,-16,-10,.15,0,temp_delta=3,local_hour=12)['stage'] is None
    assert m.sar(-5,-16,-10,.15,0,temp_delta=3,local_hour=22)['stage']==4
    assert m.cusum([-10,-5,-5],-10)==[(2,1)]

def test_models():
    o=m.optical(83)
    assert o['capacity_tbps']==pytest.approx(134.4)
    assert o['rtt_ms']==pytest.approx(.813,abs=.001)
    assert o['headroom_bytes']==pytest.approx(2.5*o['bdp_bytes'])
    assert m.optical(100)['utilization_factor']<o['utilization_factor']
    a,b=(m.power_chain(130,v,.5,[.95,.96]) for v in (400,800))
    assert b['loss_w']==a['loss_w']/4 and a['hold_ms']==pytest.approx(28800/130)
    f=m.footprint(1815,.6,1.2,4,2,60,150,30)
    assert f['kg_m2']==pytest.approx(2520.83333) and not f['design_approval']
    assert m.cooling()['junction_c']>m.cooling(flow_kg_s=4)['junction_c']
    assert m.swing([],duration_ms=10)['samples'][-1]==(10,60,1,0)
    case=m.swing([(0,80,.4,0,0),(80,500,0,1000,500)],duration_ms=500)
    assert case['min_pu']==.6 and case['max_pu']>1 and case['peak_hz']>60
    assert m.geomagnetic(6,1,1,4,10,2,1)['current_proxy']==pytest.approx(4*10**.35)

def test_frontier():
    assert m.orbital(1,318)['radiator_m2']>m.orbital(1,358)['radiator_m2']>0
    with pytest.raises(ValueError):
        m.orbital(1,250)
    p=dict(mw=1,wait_years=1.5,capex_per_mw=500,mwh_cost=0,revenue_per_mw_year=100,discount=0,utilization=1)
    assert m.discounted_path(**p)['npv']==350
    result=m.frontier({k:p for k in ('grid','orbit','federation','gas','nuclear')},1000,2)
    assert result['paths']['orbit']['npv']==-1650
    assert result['crossover_per_kg']==0
