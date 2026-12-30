"""Create a public projection from an isolated staging DB. Uses an immutable build directory."""
import json
import sqlite3
from pathlib import Path
import sys
import time
from .pack_twin_binary import publish,validate,atomic

YEARS=range(2020,2033)

def build(db,target,epoch):
    target=Path(target)
    target.mkdir(exist_ok=False,parents=True)
    keys={}
    for k,name,town,country in db.execute("""SELECT t.node_id,f.name,f.town,f.cc
        FROM twin_located t JOIN facilities f ON f.id=t.facility_id ORDER BY t.node_id"""):
        keys[k]=[name,town,country]
    years={}
    for y,k,on,build_mw,proposed in db.execute("""SELECT p.year,t.node_id,p.operating,p.building,p.prospective
      FROM w4_pipeline p JOIN twin_located t ON p.facility_id=t.facility_id
      WHERE p.year BETWEEN 2020 AND 2032 ORDER BY p.year"""):
        if None in (on,build_mw,proposed):continue
        if min(on,build_mw,proposed)<0:raise ValueError('Negative capacity')
        years.setdefault(y,{})[k]=dict(active_mw=on,planned_mw=build_mw+proposed)
    extra={}
    for name,query in {
        'plants':'SELECT lat,lon,name,asset_type FROM power_generation_nodes',
        'network':"SELECT lat,lon,name,'Network hub' FROM network_nodes",
        'policy':'SELECT lat,lon,bill_or_order_ref,status FROM policy_moratoriums'}.items():
        extra[name]=[list(r) for r in db.execute(query) if r[0] is not None and r[1] is not None]
    if not keys:raise ValueError('Empty atlas')
    timeline={}
    for y in YEARS:
        series=years.get(y,{})
        status=('unavailable' if not series else 'projection' if y>2026 else 'baseline' if y==2026 else 'history')
        batch=target/str(y)
        info=publish(db,batch,epoch,readings=series)
        if validate((batch/info['file']).read_bytes())!=len(keys):raise ValueError('Mismatched site count')
        timeline[y]=dict(coverage=len(series),basis=status,mw=sum(i['active_mw'] for i in series.values()),
              plans=sum(i['planned_mw'] for i in series.values()),sha256=info['sha256'])
    from conduit.atlas_ids import with_ids
    meta=with_ids(db,dict(places=keys,timeline=timeline,layers=extra,epoch=epoch))
    atomic(target/'catalog.json',json.dumps(meta,allow_nan=False,ensure_ascii=False,separators=(',',':')).encode())
    return len(keys),sum(len(v) for v in years.values())

if __name__=='__main__':
    p=Path(sys.argv[1]).resolve(strict=True)
    with sqlite3.connect(p.as_uri()+'?mode=rw',uri=True) as db:
        print(build(db,Path(sys.argv[2]),int(time.time())))
