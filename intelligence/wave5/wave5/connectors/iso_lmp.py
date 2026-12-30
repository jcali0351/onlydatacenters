"""NYISO real-time zonal prices. Keep reference energy, congestion and losses distinct."""
import asyncio
import csv
import io
import logging
import math
import sqlite3
from datetime import datetime,timezone,timedelta
from urllib.request import urlopen
from zoneinfo import ZoneInfo

SOURCE='https://mis.nyiso.com/public/realtime/realtime_zone_lbmp.csv'
INDEX='https://mis.nyiso.com/public/P-24Alist.htm'
ZONES={'WEST','GENESE','CENTRL','NORTH','MHK VL','CAPITL','HUD VL','MILLWD','DUNWOD','N.Y.C.','LONGIL'}
LOG=logging.getLogger(__name__)
UTC=timezone.utc

def stamp(t):
    return t.astimezone(UTC).isoformat(timespec='seconds').replace('+00:00','Z')

def parse(data,now):
    ny=ZoneInfo('America/New_York')
    points=[]
    seen=set()
    for row in csv.DictReader(io.StringIO(data.decode('utf-8-sig'))):
        name=row['Name'].strip()
        if name not in ZONES:continue
        wall=datetime.strptime(row['Time Stamp'],'%m/%d/%Y %H:%M:%S')
        choices={wall.replace(tzinfo=ny,fold=fold).astimezone(UTC) for fold in (0,1)}
        valid=[x for x in choices if x<=now+timedelta(minutes=6)
               and now-x<timedelta(hours=2) and x.astimezone(ny).replace(tzinfo=None)==wall]
        if not valid:raise ValueError('Stale or invalid interval')
        dt=max(valid)
        price,loss,congestion=[float(row[k]) for k in ('LBMP ($/MWHr)','Marginal Cost Losses ($/MWHr)','Marginal Cost Congestion ($/MWHr)')]
        if not all(math.isfinite(v) for v in (price,loss,congestion)) or name in seen:
            raise ValueError('Invalid zonal price')
        seen.add(name)
        energy=round(price-loss+congestion,2)
        points.append(('NYISO',name,price,energy,congestion,loss,'NYISO LBMP',INDEX,stamp(dt),stamp(now)))
    if seen!=ZONES or len({p[-2] for p in points})!=1:
        raise ValueError('Incomplete interval')
    return points

def refresh(path):
    now=datetime.now(UTC)
    try:
        with urlopen(SOURCE,timeout=12) as response:
            if response.url!=SOURCE:raise ValueError('Unexpected feed redirect')
            points=parse(response.read(80000),now)
        with sqlite3.connect(path,timeout=6) as db:
            db.executemany("""INSERT INTO grid_lmp_snapshots(iso_rto,pricing_hub,lmp_usd_mwh,
                    energy_usd_mwh,congestion_usd_mwh,loss_usd_mwh,source_name,source_url,as_of_utc,ingested_utc)
                    VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(iso_rto,pricing_hub,source_name,as_of_utc)
                    DO UPDATE SET lmp_usd_mwh=excluded.lmp_usd_mwh,energy_usd_mwh=excluded.energy_usd_mwh,
                    congestion_usd_mwh=excluded.congestion_usd_mwh,loss_usd_mwh=excluded.loss_usd_mwh,
                    ingested_utc=excluded.ingested_utc""",points)
            db.execute("""DELETE FROM grid_lmp_snapshots WHERE source_name='NYISO LBMP'
                        AND ingested_utc<? AND as_of_utc<(SELECT max(as_of_utc) FROM grid_lmp_snapshots
                        WHERE source_name='NYISO LBMP')""",(stamp(now-timedelta(days=7)),))
        return True
    except Exception as exc:
        LOG.warning('Kept last complete zonal prices (%s)',type(exc).__name__)
        return False

async def poll(path):
    while True:
        await asyncio.to_thread(refresh,path)
        await asyncio.sleep(1800)
