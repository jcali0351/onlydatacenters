"""Add data to a Wave 4 installation. Existing editorial records win on conflict."""
import hashlib,json,math,re,sqlite3,sys,unicodedata
from pathlib import Path
from collections import Counter,defaultdict
from .models import distance,AXES

ROOT=Path(__file__).resolve().parents[1]
MIGRATION=ROOT/'migrations/005_wave5_domination.sql'
TABLES=('policy_moratoriums','power_generation_nodes','grid_lmp_snapshots','metro_site_scores',
        'career_roles_and_pivots','community_evidence_submissions','mcp_request_log')

def load(key):
    return json.loads((ROOT/'data'/(key+'.json')).read_bytes())

def put(db,table,obj):
    assert table in TABLES
    allowed={r[1] for r in db.execute('pragma table_info('+table+')')}
    if not set(obj)<=allowed:raise ValueError('Unexpected seed column')
    db.execute('INSERT INTO '+table+'('+','.join(obj)+') VALUES('+','.join(':'+k for k in obj)+') ON CONFLICT DO NOTHING',obj)

def slugify(text):
    return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',text).encode('ascii','ignore').decode().lower()).strip('-')

def cities(db):
    groups=defaultdict(list)
    for row in db.execute("""SELECT f.cc,coalesce(f.state,''),f.town,f.lat,f.lon,g.balancing_authority_code,g.water_stress_score
       FROM facilities f LEFT JOIN facility_grid_metrics g ON g.facility_id=f.id WHERE f.lat BETWEEN -90 AND 90
       AND f.lon BETWEEN -180 AND 180 AND f.town IS NOT NULL AND length(trim(f.town))>0 AND f.cc IS NOT NULL ORDER BY f.id"""):
        groups[row[0],row[1] if row[0]=='US' else '',row[2]].append(row[3:])
    order=sorted(groups,key=lambda k:(-len(groups[k]),k))
    us=[k for k in order if k[0]=='US'][:60]
    other=[k for k in order if k[0]!='US'][:60]
    power={r[0]:tuple(r[1:]) for r in db.execute('SELECT slug,industrial_kwh_usd,avg_grid_wait_months,note FROM metro_power_rates')}
    nodes=list(db.execute('SELECT lat,lon FROM network_nodes'))
    rates=load('rates')
    pauses={r[0] for r in db.execute("""SELECT state_code FROM policy_moratoriums WHERE status='ACTIVE_HALT'
                   AND county_or_city IS NULL AND (expiration_date IS NULL OR expiration_date>date('now'))""")}
    local={tuple(r) for r in db.execute("""SELECT state_code,county_or_city FROM policy_moratoriums WHERE
                  county_or_city IS NOT NULL AND status IN ('ACTIVE_HALT','LOCAL_BALLOT')
                  AND (expiration_date IS NULL OR expiration_date>date('now'))""")}
    for cc,state,name in us+other:
        entries=groups[cc,state,name]
        lat,lon=[sum(x[i] for x in entries)/len(entries) for i in (0,1)]
        baas=Counter(x[2] for x in entries if x[2] and x[2]!='DEFAULT')
        area=baas.most_common(1)[0][0] if baas else None
        water=[x[3] for x in entries if x[3] is not None]
        stress=sum(water)/len(water) if water else None
        count=len(entries)
        nearest=min(distance(lat,lon,*point) for point in nodes)
        raw=slugify(name)
        slug='-'.join(filter(None,[raw or hashlib.sha256(name.encode()).hexdigest()[:8],state.lower(),cc.lower()]))
        ref={'dallas':'dfw','santa-clara':'silicon-valley','fort-worth':'dfw','sterling':'ashburn'}.get(raw,raw)
        price,price_time=rates.get(state,(None,None)) if cc=='US' else (None,None)
        wait=None
        if ref in power:
            p,wait,basis=power[ref]
            if price is None:price=p;price_time=basis
        pause=state in pauses or (state,name) in local
        # No ranking treats an uncovered jurisdiction as legally clear.
        axes=(max(0,100-wait) if wait else None,
              max(0,100-400*price) if price is not None else None,
              20 if pause else None,
              min(100,20*math.log2(1+count)),100-20*min(5,max(0,stress)) if stress is not None else None,
              100/(1+nearest/250))
        detail=dict(price_basis=price_time,water_score=stress,closest_sample_hub_km=round(nearest,1),pause_flag=pause,
                    note='Modeled screening. No carrier counts, queue promises or legal clearance.')
        yield dict(slug=slug,name=name,country=cc,state=state,lat=round(lat,5),lon=round(lon,5),
                   iso_rto=area,avg_industrial_kwh=price,grid_wait_months=wait,site_count=count,
                   basis_json=json.dumps(detail,allow_nan=False),
                   **dict(zip(AXES,[round(x,2) if x is not None else None for x in axes])))

def prepare(db):
    versions={r[0] for r in db.execute('SELECT version FROM schema_migrations')}
    if not {'002','003','004'}<=versions:raise ValueError('Wave 4 is required')
    if '005' not in versions and set(TABLES)&{r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}:
        raise ValueError('Review existing tables')
    db.executescript(MIGRATION.read_text(encoding='utf8'))
    with db:
        for table,key in [('policy_moratoriums','policy'),('power_generation_nodes','power'),('career_roles_and_pivots','roles')]:
            for obj in load(key):put(db,table,obj)
        for row in cities(db):
            put(db,'metro_site_scores',row)
        for code,v in [('PJM',45),('MISO',40),('ERCOT',40),('CISO',55),('NYISO',50),('ISNE',50),('TVA',45)]:
            put(db,'grid_lmp_snapshots',dict(iso_rto=code,pricing_hub='Scenario',lmp_usd_mwh=v,source_name='BASELINE_MODEL',
              source_url='https://odcmatrix.com/power/nuclear-btm#method',as_of_utc='2026-12-30T00:00:00Z',ingested_utc='2026-12-30T00:00:00Z'))
    if db.execute('pragma integrity_check').fetchone()[0]!='ok' or db.execute('pragma foreign_key_check').fetchall():raise ValueError('Integrity')
    return {k:db.execute('SELECT count(*) FROM '+k).fetchone()[0] for k in TABLES}

if __name__=='__main__':
    p=Path(sys.argv[1]).resolve(strict=True)
    with sqlite3.connect(p.as_uri()+'?mode=rw',uri=True,timeout=12) as db:print(prepare(db))
