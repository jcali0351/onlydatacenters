"""Add Wave 4 study inputs to an existing Wave 3 engine backup."""
import json,math,sqlite3
from pathlib import Path
from .connectors.eia930_grid import save

ROOT=Path(__file__).resolve().parents[1]
def source(name):
    return json.loads((ROOT/'data'/(name+'.json')).read_bytes())

NODES=[
 ('iad','Ashburn',39,-77.5),('nyc','New York',40.7,-74),('bos','Boston',42.36,-71.06),
 ('chi','Chicago',41.88,-87.63),('atl','Atlanta',33.75,-84.39),('dal','Dallas',32.78,-96.8),
 ('lax','Los Angeles',34,-118.24),('sfo','San Francisco',37.78,-122.4),('sea','Seattle',47.61,-122.33),
 ('yvr','Vancouver',49.3,-123.1),('dub','Dublin',53.35,-6.26),('lon','London',51.5,-.12),
 ('ams','Amsterdam',52.37,4.9),('fra','Frankfurt',50.1,8.68),('par','Paris',48.86,2.35),
 ('mrs','Marseille',43.3,5.37),('lis','Lisbon',38.7,-9.1),('mad','Madrid',40.4,-3.7),
 ('ale','Alexandria',31.2,29.9),('jed','Jeddah',21.5,39.2),('dji','Djibouti',11.6,43.1),
 ('bom','Mumbai',19.08,72.88),('maa','Chennai',13.08,80.27),('sin','Singapore',1.29,103.85),
 ('hkg','Hong Kong',22.3,114),('tpe','Taipei',25,121.5),('tyo','Tokyo',35.68,139.68),
 ('mnl','Manila',14.6,121),('syd','Sydney',-33.86,151.2),('per','Perth',-31.95,115.86),
 ('cpt','Cape Town',-33.9,18.4),('los','Lagos',6.5,3.4),('icn','Seoul',37.56,127),
 ('hnl','Honolulu',21.3,-157.8),('jkt','Jakarta',-6.2,106.8)]
LAND='https://www.gin.ntt.net/about-the-global-ip-network/global-ip-network-worldwide/'
SOURCES=dict(backbone=LAND,atlantic='https://cloud.google.com/blog/products/infrastructure/google-network-infrastructure-investments',
 red='https://seamewe5.com/about/about-smw5/',pacific='https://cloud.google.com/blog/products/infrastructure/pacific-connect-initiative-to-expand',
 topaz='https://cloud.google.com/blog/products/infrastructure/topaz-subsea-cable-connects-canada-and-asia/',
 apricot='https://cloud.google.com/blog/products/infrastructure/new-apricot-subsea-cable-brings-more-connectivity-to-asia',
 africa='https://cloud.google.com/blog/products/infrastructure/introducing-equiano-a-subsea-cable-from-portugal-to-south-africa',
 safe='https://submarinenetworks.com/en/systems/asia-europe-africa/safe')
# Metro-scale routing exercises. These segments are not an inventory of cable landings.
ROUTES=[
 ('land','backbone','iad-nyc iad-chi iad-atl nyc-bos nyc-chi chi-dal chi-sea chi-sfo dal-atl dal-lax lax-sfo sea-sfo yvr-sea'),
 ('land','backbone','lon-ams lon-par ams-fra fra-par fra-mrs par-mrs par-mad mad-lis bom-maa syd-per'),
 ('sea','atlantic','nyc-lon bos-dub dub-lon nyc-lis'),
 ('sea','red','mrs-ale ale-jed jed-dji dji-bom maa-sin'),
 ('sea','africa','lis-los los-cpt'),('sea','safe','cpt-maa cpt-sin'),
 ('sea','topaz','yvr-tyo'),('sea','pacific','sfo-tyo lax-hnl hnl-tyo hnl-syd sin-per'),
 ('sea','apricot','sin-jkt sin-mnl mnl-tpe tpe-tyo mnl-hkg hkg-tpe hkg-sin jkt-syd'),
 ('sea','backbone','tyo-icn hkg-icn')]
def corridors():
    nodes={slug:(name,math.radians(y),math.radians(x)) for slug,name,y,x in NODES}
    for kind,key,pairs in ROUTES:
        for token in pairs.split():
            a,b=token.split('-')
            n1,lat,lon=nodes[a]
            n2,y,x=nodes[b]
            distance=round(6371*math.acos(math.sin(lat)*math.sin(y)+math.cos(lat)*math.cos(y)*math.cos(x-lon))*(1.25 if kind=='land' else 1.17))
            tag=('red' if token in ('ale-jed','jed-dji') else 'luzon' if token in ('mnl-tpe','hkg-tpe')
                 else 'atlantic' if token in ('nyc-lon','bos-dub') else 'ashburn' if 'iad' in token else '')
            yield token,n1+' / '+n2,a,b,distance,None,round(distance*.009795+.3,3),kind,tag,SOURCES[key]

METROS=[
 ('ashburn','Northern Virginia','VA',54,'PJM'),('dfw','Dallas–Fort Worth','TX',45,'ERCO'),
 ('west-texas','West Texas','TX',42,'ERCO'),('phoenix','Phoenix','AZ',42,'AZPS'),
 ('atlanta','Atlanta','GA',42,'SOCO'),('columbus','Columbus','OH',48,'PJM'),
 ('silicon-valley','Silicon Valley','CA',60,'CISO'),('quincy','Quincy','WA',42,'BPAT'),
 ('frankfurt','Frankfurt',.18,48,'DE-LU'),('london','London',.21,60,'GB'),
 ('tokyo','Tokyo',.16,36,'JP'),('singapore','Singapore',.19,42,'SG'),('dublin','Dublin',.17,60,'IE')]

LAYERS=[
 ('Switch trays','Move traffic between processors.','Compare fabric bandwidth and port count independently of network uplinks.','nvlink'),
 ('Compute trays','Hold the processors and memory.','Chip thermal design power excludes fans, fabric and conversion losses.','plate'),
 ('Passive backplane','Connects the trays without active switching.','Connector insertion loss and lane mapping constrain link speed.','pcie'),
 ('Liquid manifold','Divides the coolant stream across cold plates.','The highest pressure-drop branch can limit flow through a tray.','plate'),
 ('800V DC Busbar','Illustrates a possible direct current supply.','Conceptual upstream supply. Do not infer an 800 V input requirement for this rack.','bus'),
 ('BBU shelf','Bridges a short interruption with stored energy.','Runtime depends on usable watt-hours, load and discharge limits.','bess'),
 ('CDU','Moves heat from the electronics loop to a separate water loop.','A row-level unit can serve multiple racks. Check approach temperature and fluid compatibility.','cdu')]

def prepare(db):
    versions={r[0] for r in db.execute('SELECT version FROM schema_migrations')}
    if not {'002','003'}<=versions:
        raise ValueError('Needs an existing 003 installation')
    tables={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    if '004' not in versions and tables.intersection({'grid_telemetry_snapshots','network_nodes','network_corridors',
         'hardware_teardown_layers','metro_power_rates','change_events','api_keys','w4_api_usage','w4_pipeline'}):
        raise ValueError('Review schema collision')
    db.executescript((ROOT/'migrations/004_wave4_live_command.sql').read_text(encoding='utf8'))
    save(db,source('eia'))
    rates=source('rates')
    with db:
        db.executemany('INSERT INTO network_nodes VALUES(?,?,?,?) ON CONFLICT(slug) DO NOTHING',NODES)
        db.executemany('INSERT INTO network_corridors VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(corridor_id) DO NOTHING',corridors())
        for slug,name,state,wait,iso in METROS:
            us=isinstance(state,str)
            rate,period=rates[state] if us else (state,'Scenario rate')
            url='https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a' if us else 'https://odcmatrix.com/calculators.html'
            note=(state+' industrial average, '+period if us else 'Illustrative energy price')+'. Queue duration is a scenario.'
            db.execute('INSERT INTO metro_power_rates VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING',
                      (slug,name,rate,None,wait,iso,None,url,note))
        for slug,ref,power,heat in [
                ('vr200-nvl72','https://docs.nvidia.com/reference-architectures/vera-rubin-nvl72-ai-factory/system-hardware',
                 [9,82,0,0,2,2,5],[8,86,0,0,2,1,3]),
                ('mi355x-128-dlc','https://www.amd.com/en/products/accelerators/instinct/mi350/mi355x.html',
                 [6,85,0,0,2,2,5],[6,88,0,0,2,1,3])]:
            for i,(name,pub,eng,link) in enumerate(LAYERS):
                db.execute('INSERT INTO hardware_teardown_layers VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
                           (slug,i,name,None,power[i],heat[i],pub,eng,'ualink' if i==0 and slug.startswith('mi') else link,ref))
        db.executemany('INSERT INTO w4_pipeline VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING',source('annual'))
        for fid,mw,url in db.execute("""SELECT facility_id,operating,source_url FROM w4_pipeline WHERE year=2026 ORDER BY operating DESC LIMIT 10"""):
            name=db.execute('SELECT name FROM facilities WHERE id=?',(fid,)).fetchone()[0]
            db.execute("""INSERT INTO change_events(event_type,entity_type,entity_slug,headline,after_json,source_url,detected_utc)
                 VALUES('capacity','facility',?,?,?,?,?) ON CONFLICT DO NOTHING""",
                 (fid,f'{name} · {mw:,.0f} MW operating in the December atlas',json.dumps(dict(mw=mw)),url,'2026-12-13T00:00:00Z'))
        for region,stamp,value in db.execute("""SELECT region_code,max(as_of_utc),demand_mw FROM grid_telemetry_snapshots GROUP BY region_code"""):
            db.execute("""INSERT INTO change_events(event_type,entity_type,entity_slug,iso_rto,headline,after_json,source_url,detected_utc)
                VALUES('grid','region',?,?,?,?,?,?) ON CONFLICT DO NOTHING""",
                (region,region,f'{region} reported {value:,.0f} MW of demand',json.dumps(dict(mw=value)),
                 'https://www.eia.gov/electricity/gridmonitor/',stamp))
    if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok':
        raise ValueError('Integrity failure')
