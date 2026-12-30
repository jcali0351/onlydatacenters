"""Build consistent, content-addressed ODC8 snapshots from the public projection."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from math import isfinite, nan
import os
from pathlib import Path
import sqlite3
from struct import Struct
from tempfile import NamedTemporaryFile
from time import perf_counter

HEADER = Struct('<4sIIQHH8s')
NODE = Struct('<ffffhhHHHHI')
assert NODE.size == HEADER.size == 32
UNKNOWN_I16 = -32768
UNKNOWN_U16 = 65535
UNKNOWN_CONVERGENCE = 1023 | (32 << 10)
SQL = """
SELECT k.node_id, f.lat, f.lon, c.posterior_truth_prob, c.steel_vs_hype_index, c.sensor_bitmask
FROM twin_facility_keys k
JOIN facilities f ON k.facility_id=f.id
LEFT JOIN forensic_convergence_scores c ON c.facility_id=k.facility_id
WHERE typeof(f.lat) IN ('integer','real') AND typeof(f.lon) IN ('integer','real')
  AND f.lat BETWEEN -90 AND 90 AND f.lon BETWEEN -180 AND 180
ORDER BY k.node_id
"""

def bounded(x, lo, hi, scale=1, missing=None):
    if x is None and missing is not None:
        return missing
    if type(x) not in (int,float) or not isfinite(x) or not lo <= x <= hi:
        raise ValueError('Reading out of range')
    return round(x*scale)

def uint(x, hi, missing=None):
    if x is None and missing is not None:
        return missing
    if type(x) is not int or not 0 <= x <= hi:
        raise ValueError('Unsigned index out of range')
    return x

def megawatts(x,limit):
    if x is None:
        return nan
    bounded(x,0,limit)
    return x

def encode(node_id,lat,lon,active_mw=None,planned_mw=None,sar_db=None,lmp=None,
           probability=None,divergence=None,sensor_mask=0,flags=0,birth=None,
           energize=None,stage=None,pue=None,region=0):
    uint(node_id,0xffffffff)
    if node_id==0:
        raise ValueError('ID 0 is reserved for the background')
    bounded(lat,-90,90)
    bounded(lon,-180,180)
    score=bounded(probability,0,1,1000,1023) | ((bounded(divergence,-1,1,31,-32)&63)<<10)
    mask=uint(sensor_mask,4095) | (uint(flags,15)<<12)
    timing=uint(birth,254,255) | (uint(energize,254,255)<<8)
    tier=uint(stage,4,15) | (bounded(pue,1,2.55,100,0)<<4) | (uint(region,15)<<12)
    return NODE.pack(lat,lon,megawatts(active_mw,5000),megawatts(planned_mw,1e6),
                     bounded(sar_db,-327.67,327.67,100,UNKNOWN_I16),
                     bounded(lmp,-3276.7,3276.7,10,UNKNOWN_I16),score,mask,timing,tier,node_id)

# A sparse site inventory has no reviewed sensor observations yet. Avoid extra
# lookups and six-column Python tuples on that common first build.
COORDINATES = """
SELECT k.node_id, f.lat, f.lon
FROM twin_facility_keys k JOIN facilities f INDEXED BY twin_coords ON k.facility_id=f.id
WHERE typeof(f.lat) IN ('integer','real') AND typeof(f.lon) IN ('integer','real')
  AND f.lat BETWEEN -90 AND 90 AND f.lon BETWEEN -180 AND 180
ORDER BY k.node_id
"""

def body_from_db(db, readings=None):
    """Only pass reviewed, unit-normalized auxiliary observations, keyed by node ID."""
    readings=readings or {}
    body=bytearray()
    append=body.extend
    pack=NODE.pack
    if not readings and db.execute('SELECT 1 FROM forensic_convergence_scores LIMIT 1').fetchone() is None:
        for key,lat,lon in db.execute(COORDINATES):
            append(pack(lat,lon,nan,nan,-32768,-32768,UNKNOWN_CONVERGENCE,0,65535,15,key))
        return body
    for key,lat,lon,prob,index,mask in db.execute(SQL):
        if key in readings:
            append(encode(key,lat,lon,probability=prob,divergence=index,
                          sensor_mask=mask or 0,**readings[key]))
        elif prob is not None:
            append(pack(lat,lon,nan,nan,-32768,-32768,round(prob*1000)|((round(index*31)&63)<<10),
                        mask,65535,15,key))
        else:
            append(pack(lat,lon,nan,nan,-32768,-32768,UNKNOWN_CONVERGENCE,0,65535,15,key))
    return body

def frame(body,epoch,kp=None,alerts=None):
    count,rem=divmod(len(body),32)
    if rem or count==0:
        raise ValueError('Refuse incomplete or empty snapshot')
    return HEADER.pack(b'ODC8',1,count,uint(epoch,2**64-1),
                       bounded(kp,0,9,10,UNKNOWN_U16),uint(alerts,65534,UNKNOWN_U16),
                       sha256(body).digest()[:8])+body

def validate(raw):
    magic,version,n,epoch,kp,alerts,checksum=HEADER.unpack_from(raw)
    if (magic!=b'ODC8' or version!=1 or n<1 or len(raw)!=32*(1+n) or
            checksum!=sha256(memoryview(raw)[32:]).digest()[:8]):
        raise ValueError('Invalid ODC8 snapshot')
    return n

def atomic(path,data):
    with NamedTemporaryFile(dir=path.parent,delete=False) as f:
        tmp=Path(f.name)
        try:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        except BaseException:
            f.close()
            tmp.unlink(missing_ok=True)
            raise
    try:
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

try:
    import brotli
except ModuleNotFoundError:
    brotli=None  # A read-only deployment serves prebuilt assets.

def publish(db,directory,epoch,*,readings=None,kp=None,alerts=None):
    """One writer. Readers resolve current.json once to get both encodings."""
    start=perf_counter()
    directory=Path(directory)
    directory.mkdir(parents=True,exist_ok=True)
    raw=frame(body_from_db(db,readings),epoch,kp,alerts)
    n=validate(raw)
    etag=sha256(raw).hexdigest()
    if brotli is None:raise RuntimeError("Brotli is required to build the atlas")
    br=brotli.compress(raw,quality=1)
    raw_name=etag+'.bin'
    br_name=raw_name+'.br'
    atomic(directory/raw_name,raw)
    atomic(directory/br_name,br)
    info=dict(file=raw_name,brotli=br_name,count=n,bytes=len(raw),br_bytes=len(br),
              sha256=etag,br_sha256=sha256(br).hexdigest(),epoch=epoch)
    with db:
        db.execute("""INSERT INTO twin_binary_snapshots
          (file_path,node_count,raw_bytes,brotli_bytes,etag_sha256,built_ms,created_at_utc)
          VALUES(?,?,?,?,?,?,?) ON CONFLICT(etag_sha256) DO NOTHING""",
          (raw_name,n,len(raw),len(br),etag,round((perf_counter()-start)*1000),
           datetime.fromtimestamp(epoch,timezone.utc).isoformat()))
    atomic(directory/'current.json',json.dumps(info,sort_keys=True).encode())
    return dict(info,total_ms=round((perf_counter()-start)*1000,2))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('database',type=Path)
    parser.add_argument('directory',type=Path)
    args=parser.parse_args()
    with sqlite3.connect(args.database.resolve().as_uri()+'?mode=rw',uri=True) as db:
        print(json.dumps(publish(db,args.directory,int(datetime.now(timezone.utc).timestamp()))))
