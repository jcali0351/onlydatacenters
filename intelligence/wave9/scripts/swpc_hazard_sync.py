"""Build a time-labeled observation batch, separately from web requests."""
import json,math,sys,re,hashlib
from datetime import datetime,timezone,timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler
from .pack_twin_binary import atomic

URLS={
 'seismic':'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
 'kp':'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
 'minute':'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json',
 'scales':'https://services.swpc.noaa.gov/products/noaa-scales.json',
 'aurora':'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json',
 'tropical':'https://www.nhc.noaa.gov/CurrentStorms.json'}
UTC=timezone.utc

class Direct(HTTPRedirectHandler):
    def redirect_request(self,*a,**kw):raise ValueError('Unexpected feed redirect')

def read(key):
    url=URLS[key]
    request=Request(url,headers={'User-Agent':'ODCMatrix/1.0 (+https://odcmatrix.com)'})
    with build_opener(Direct()).open(request,timeout=10) as f:
        raw=f.read(3500001)
        if len(raw)>3500000 or f.url!=url or f.status!=200:raise ValueError('Invalid feed')
        header=f.headers.get('Last-Modified')
        return json.loads(raw),parsedate_to_datetime(header).astimezone(UTC) if header else None

def number(x,lo,hi):
    if type(x) not in (int,float) or not lo<=x<=hi:raise ValueError('Observation outside bounds')
    return x

def date_ms(x):
    return datetime.fromtimestamp(number(x,0,4e12)/1000,UTC)

def st(t):
    return t.astimezone(UTC).isoformat(timespec='seconds')

def seismic(data):
    t=date_ms(data['metadata']['generated'])
    if data['metadata']['count']!=len(data['features']) or len(data['features'])>2000:
        raise ValueError('Incomplete summary')
    rows={}
    for f in data['features']:
        a=f['properties']
        if a['type']!='earthquake':continue
        if number(a['mag'],-3,12)<2.5:continue
        ident=f['id']
        if not re.fullmatch(r'[a-z0-9_-]{3,40}',ident):raise ValueError('Invalid event code')
        lon,lat,z=f['geometry']['coordinates']
        if f['geometry']['type']!='Point':raise ValueError('Unexpected geometry')
        at=date_ms(a['time'])
        if at>t+timedelta(minutes=5) or at<t-timedelta(hours=25):raise ValueError('Event timestamp')
        rows[ident]=dict(id=ident,lat=number(lat,-90,90),lon=number(lon,-180,180),
            depth=number(z,-30,1000),mag=number(a['mag'],2.5,12),
            place=str(a.get('place') or 'Unlabeled epicenter')[:140],at=st(at))
    return t,sorted(rows.values(),key=lambda row:row['at'],reverse=True)

def geomagnetic(data):
    if not isinstance(data,list) or not data or len(data)>250:raise ValueError('Kp data')
    points={}
    for row in data:
        stamp=datetime.fromisoformat(row['time_tag'].replace('Z','+00:00'))
        if stamp.tzinfo is None:stamp=stamp.replace(tzinfo=UTC)
        if row.get('Kp') is None:continue
        points[stamp]=dict(at=st(stamp),value=number(row['Kp'],0,9),
                  stations=number(row['station_count'],0,1000))
    if not points:raise ValueError('Missing values')
    return max(points),[points[k] for k in sorted(points)][-56:]

def tropical(data,modified):
    if modified is None:raise ValueError('Unknown update time')
    entries=data['activeStorms']
    if not isinstance(entries,list) or len(entries)>100:raise ValueError('Unexpected summary')
    return modified,[dict(name=str(row['name'])[:60]) for row in entries]

def minute_kp(data):
    if not isinstance(data,list) or len(data)>1500:raise ValueError('Unexpected minute series')
    points={}
    for row in data:
        if row.get('estimated_kp') is None:continue
        at=datetime.fromisoformat(row['time_tag'])
        if at.tzinfo is None:at=at.replace(tzinfo=UTC)
        points[at]=dict(at=st(at),value=number(row['estimated_kp'],0,9))
    if not points:raise ValueError('No minute estimates')
    return max(points),[points[t] for t in sorted(points)[-120:]]

def scales(data):
    current=data['0']
    at=datetime.strptime(current['DateStamp']+' '+current['TimeStamp'],'%Y-%m-%d %H:%M:%S').replace(tzinfo=UTC)
    rows=[]
    for key in 'GRS':
        value=str(current[key]['Scale'])
        if value not in ('0','1','2','3','4','5'):raise ValueError('Unknown NOAA scale')
        rows.append(dict(code=key,value=int(value)))
    return at,rows

def aurora(data):
    """Reduce NOAA's 1-degree grid to 3-degree bins, keeping the peak in each bin."""
    at=datetime.fromisoformat(data['Observation Time'])
    valid=datetime.fromisoformat(data['Forecast Time'])
    if not at.tzinfo or not valid.tzinfo or not timedelta(0)<=valid-at<=timedelta(hours=3):
        raise ValueError('Invalid forecast window')
    cells=data['coordinates']
    if len(cells)!=360*181:raise ValueError('Incomplete OVATION grid')
    seen=bytearray(len(cells))
    peaks={}
    for lon,lat,intensity in cells:
        if type(lon)!=int or type(lat)!=int or not 0<=lon<360 or not -90<=lat<=90:
            raise ValueError('Invalid grid coordinate')
        index=lon*181+lat+90
        if seen[index]:raise ValueError('Duplicate grid coordinate')
        seen[index]=1
        level=number(intensity,0,100)
        if level<1:continue
        key=((lon+180)%360//3*3-180,min(87,lat//3*3))
        peaks[key]=max(peaks.get(key,0),level)
    return at,[[x,y,v] for (x,y),v in sorted(peaks.items())],st(valid)

def nearby_candidates(db,lat,lon,km=500):
    """Bounding rectangle on the sphere, split at the date line. Recheck exact coordinates."""
    arc=km/6371
    h=math.degrees(arc)
    width=180 if abs(lat)+h>=90 else math.degrees(math.asin(math.sin(arc)/math.cos(math.radians(lat))))
    lo,hi=lon-width,lon+width
    ranges=[(-180,180)] if width==180 else (
        [(lo+360,180),(-180,hi)] if lo<-180 else [(lo,180),(-180,hi-360)] if hi>180 else [(lo,hi)])
    for left,right in ranges:
        yield from db.execute("""SELECT r.node_id, k.facility_id, f.lat, f.lon
          FROM facility_rtree r CROSS JOIN twin_facility_keys k CROSS JOIN facilities f
          WHERE r.min_lat<=? AND r.max_lat>=? AND r.min_lon<=? AND r.max_lon>=?
            AND k.node_id=r.node_id AND f.id=k.facility_id""",(lat+h,lat-h,right,left))

def indexed_distances(db,events):
    for e in events:distances([e],nearby_candidates(db,e['lat'],e['lon']))
    return events

def fetch(now,get=read):
    streams={}
    for key,url in URLS.items():
        try:
            data,modified=get(key)
            if key=='kp':ts,rows=geomagnetic(data)
            elif key=='seismic':ts,rows=seismic(data)
            elif key=='scales':ts,rows=scales(data)
            elif key=='minute':ts,rows=minute_kp(data)
            elif key=='aurora':ts,rows,valid=aurora(data)
            else:ts,rows=tropical(data,modified)
            if ts>now+timedelta(minutes=5):raise ValueError('Future observation')
            streams[key]=dict(source=url,stamp=st(ts),items=rows)
            if key=='aurora':streams[key]['forecast']=valid
            if key=='seismic':streams[key]['excluded']=len(data['features'])-len(rows)
        except (ValueError,KeyError,IndexError,TypeError,AttributeError,OverflowError,OSError) as e:
            print(key,type(e).__name__,flush=True)
            streams[key]=dict(source=url,stamp=None,items=[])
    if not any(v['stamp'] for v in streams.values()):raise ValueError('No successful feeds')
    raw=json.dumps(dict(checked=st(now),streams=streams),allow_nan=False,sort_keys=True)
    return dict(batch=hashlib.sha256(raw.encode()).hexdigest()[:20],**json.loads(raw))

def freshness(data,now):
    """Stale observations stay dated. An old empty file never implies safe conditions."""
    age=(now-datetime.fromisoformat(data['checked'])).total_seconds()
    for k,s in data['streams'].items():
        seconds=(now-datetime.fromisoformat(s['stamp'])).total_seconds() if s['stamp'] else None
        limit={'kp':9*3600,'seismic':3600,'tropical':12*3600,'minute':1200,'scales':1200,'aurora':3600}[k]
        s['status']='missing' if seconds is None else (
           'historical' if seconds>limit or seconds< -300 or not -300<=age<=3600 else 'recent')
        if k=='aurora' and seconds is not None and now>datetime.fromisoformat(s['forecast']):
            s['status']='historical'
    return data

def near(lat1,lon1,lat2,lon2):
    x=math.radians(lat1)
    y=math.radians(lat2)
    h=math.sin((x-y)/2)**2+math.cos(x)*math.cos(y)*math.sin(math.radians(lon1-lon2)/2)**2
    return 12742*math.asin(math.sqrt(min(1,h)))

def distances(events,places):
    # Count catalogue locations only. No evidence of impact or site attribution.
    for e in events:
        e['counts']=[0,0,0]
        for _,_,lat,lon in places:
            if abs(e['lat']-lat)>5:continue
            km=near(e['lat'],e['lon'],lat,lon)
            for i,limit in enumerate([50,150,500]):
                if km<=limit:e['counts'][i]+=1
    return events

def sync(target,now,get=read):
    if target.suffix!='.observations':raise ValueError('Choose a dedicated .observations file')
    data=fetch(now,get)
    atomic(target,json.dumps(data,allow_nan=False).encode())
    return freshness(data,now)

if __name__=='__main__':
    payload=sync(Path(sys.argv[1]),datetime.now(UTC))
    print({k:[q['status'],q['stamp'],len(q['items'])] for k,q in payload['streams'].items()})
