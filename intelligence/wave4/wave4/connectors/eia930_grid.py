"""Hourly mean power. Never call EIA in response to a page request."""
import asyncio
import json
import logging
import math
import os
import sqlite3
from datetime import datetime,timezone,timedelta
from urllib.parse import urlencode
from urllib.request import Request,urlopen

REGIONS=dict(PJM='PJM',ERCO='ERCOT',MISO='MISO',CISO='California ISO',SWPP='Southwest Power Pool',AZPS='Arizona Public Service',SOCO='Southern Company')
FUELS=dict(NUC='nuclear',NG='natural_gas',WND='wind',SUN='solar',WAT='hydro',COL='coal',BAT='battery',OTH='other')
SOURCE='https://www.eia.gov/electricity/930-content/about.html'
UTC=timezone.utc
LOG=logging.getLogger(__name__)

def stamp(dt):
    return dt.astimezone(UTC).replace(microsecond=0).isoformat().replace('+00:00','Z')

def readings(regions,fuels,now):
    data={}
    mixes={}
    seen=set()
    for items,dim in ((regions,'type'),(fuels,'fueltype')):
        for row in items:
            code=row['respondent']
            if code not in REGIONS or row.get('value') in (None,''):
                continue
            if row['value-units'].lower() not in ('megawatthours','megawatthour','mwh'):
                raise ValueError('Unknown interval energy unit')
            dt=datetime.strptime(row['period'],'%Y-%m-%dT%H').replace(tzinfo=UTC)
            k=(code,dt)
            if dt>now or (dim,k,row[dim]) in seen:
                continue
            seen.add((dim,k,row[dim]))
            value=float(row['value'])
            if not math.isfinite(value):
                raise ValueError('Non-finite telemetry')
            if dim=='type':
                data.setdefault(k,{})[row[dim]]=value
            else:
                bucket=mixes.setdefault(k,dict.fromkeys(FUELS.values(),0.))
                fuel=FUELS.get(row[dim],'other')
                bucket[fuel]+=value
    out=[]
    for (region,dt),values in sorted(data.items()):
        mix=mixes.get((region,dt))
        demand=values.get('D')
        forecast=values.get('DF')
        generation=values.get('NG')
        if not mix or not demand or demand<=0 or not generation or generation<=0:
            continue
        if abs(sum(mix.values())-generation)>max(20,generation*.03):
            continue
        total=sum(max(0,v) for v in mix.values())
        # Only positive generation contributes to the shares. Charging remains signed in MW.
        fractions={k:{'mw':v,'pct':round(max(0,v)/total*100,3)} for k,v in mix.items()}
        # This is an illustrative forecast deviation, never system reserve capacity.
        delta=demand/forecast-1 if forecast and forecast>0 else None
        level='NORMAL' if delta is None or delta<.025 else 'ELEVATED' if delta<.05 else 'TIGHT' if delta<.1 else 'PEAK_STRESS'
        out.append(dict(region_code=region,region_label=REGIONS[region],demand_mw=demand,
            forecast_mw=forecast,net_generation_mw=generation,reserve_margin_pct=None,strain_level=level,
            fuel_mix_json=json.dumps(fractions,sort_keys=True,separators=(',',':')),source_name='EIA-930',
            as_of_utc=stamp(dt),ingested_utc=stamp(now)))
    return out

def save(db,rows,*,refresh=False):
    if not rows:
        raise ValueError('No complete readings')
    columns=list(rows[0])
    query='INSERT INTO grid_telemetry_snapshots('+','.join(columns)+') VALUES('+','.join(':'+k for k in columns)+') ON CONFLICT(region_code,as_of_utc) DO '
    query+=('UPDATE SET '+','.join(k+'=excluded.'+k for k in columns if k not in ('region_code','as_of_utc'))) if refresh else 'NOTHING'
    with db:
        db.executemany(query,rows)
        if refresh:
            for region in REGIONS:
                recent=db.execute("""SELECT demand_mw,as_of_utc FROM grid_telemetry_snapshots WHERE region_code=?
                        ORDER BY as_of_utc DESC LIMIT 2""",(region,)).fetchall()
                if len(recent)!=2 or not recent[1][0] or abs(recent[0][0]/recent[1][0]-1)<.05:
                    continue
                (mw,time),(old,_)=recent
                db.execute("""INSERT INTO change_events(event_type,entity_type,entity_slug,iso_rto,headline,before_json,after_json,source_url,detected_utc)
                       VALUES('grid','region',?,?,?,?,?,?,?) ON CONFLICT DO NOTHING""",
                       (region,region,f'{region} demand moved from {old:,.0f} to {mw:,.0f} MW',json.dumps(dict(mw=old)),json.dumps(dict(mw=mw)),SOURCE,time))
            db.execute("""DELETE FROM grid_telemetry_snapshots WHERE datetime(ingested_utc)<datetime('now','-7 days')
                AND id NOT IN (SELECT id FROM (SELECT id,row_number() OVER (PARTITION BY region_code ORDER BY as_of_utc DESC) n FROM grid_telemetry_snapshots) WHERE n<=24)""")

def latest(db,now):
    db.row_factory=sqlite3.Row
    items=[]
    for code in REGIONS:
        raw=[dict(r) for r in db.execute("""SELECT * FROM grid_telemetry_snapshots WHERE region_code=?
           ORDER BY as_of_utc DESC LIMIT 24""",(code,))]
        if not raw:
            continue
        current=raw[0]
        dt=datetime.fromisoformat(current['as_of_utc'].replace('Z','+00:00'))
        age=int((now-dt).total_seconds()//60)
        current.update(fuel_mix=json.loads(current.pop('fuel_mix_json')),age_minutes=age,
            is_stale=age>120 or current['source_name']!='EIA-930' or not bool(os.getenv('EIA_API_KEY')),
            history=[[r['as_of_utc'],r['demand_mw']] for r in reversed(raw)])
        current.pop('id')
        items.append(current)
    return dict(regions=items,source=SOURCE,polling=bool(os.getenv('EIA_API_KEY')))

def pull(path):
    key=os.getenv('EIA_API_KEY')
    if not key:
        return False
    query=urlencode({'frequency':'hourly','data[0]':'value','facets[respondent][]':list(REGIONS),
        'length':5000,'sort[0][column]':'period','sort[0][direction]':'desc'},doseq=True)
    def fetch(area):
        req=Request('https://api.eia.gov/v2/electricity/rto/'+area+'/data/?'+query,headers={'X-Api-Key':key})
        with urlopen(req,timeout=20) as res:
            return json.load(res)['response']['data']
    try:
        observed=readings(fetch('region-data'),fetch('fuel-type-data'),datetime.now(UTC))
        with sqlite3.connect(path,timeout=6) as db:
            save(db,observed,refresh=True)
        return True
    except Exception as exc:
        LOG.warning('Retained previous EIA data (%s)',type(exc).__name__)
        return False

async def poll(path):
    while True:
        await asyncio.to_thread(pull,path)
        await asyncio.sleep(900)
