"""Offline, bounded Copernicus STAC query. Unmodified regional previews only."""
from collections import defaultdict
from datetime import datetime,timedelta,timezone
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.parse import urlsplit,urlencode
from hashlib import sha256
from struct import unpack
from uuid import UUID
import json,re,sys
from .pack_twin_binary import atomic

STAC='https://stac.dataspace.copernicus.eu/v1'
ALLOWED={'stac.dataspace.copernicus.eu','catalogue.dataspace.copernicus.eu','download.dataspace.copernicus.eu',
         'datahub.creodias.eu','zipper.creodias.eu'}
REGIONS={'virginia':('Northern Virginia',-77.50,39.02),
         'ohio':('Central Ohio',-82.81,40.07),
         'texas':('West Texas',-99.74,32.45)}

def safe(url):
    q=urlsplit(url)
    if q.scheme!='https' or q.netloc not in ALLOWED or q.fragment:
        raise ValueError('Untrusted source')
    return url

class Redirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        return super().redirect_request(req,fp,code,msg,headers,safe(newurl))

def get(url,limit):
    request=Request(safe(url),headers={'User-Agent':'ODCMatrix/1.0 (public STAC catalog)'})
    with build_opener(Redirect()).open(request,timeout=14) as r:
        safe(r.url)
        raw=r.read(limit+1)
        if r.status!=200 or not raw or len(raw)>limit:raise ValueError('Unexpected object size')
        return raw

def inside(poly,x,y):
    def ring(points):
        hit=False
        for a,b in zip(points,points[1:]):
            if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:
                hit=not hit
        return hit
    return bool(poly) and ring(poly[0]) and not any(ring(p) for p in poly[1:])

def parse(f,x,y):
    p=f['properties']
    ident=f['id']
    if not re.fullmatch('S1[CD]_IW_GRDH_1SDV_[A-Z0-9_]{40,100}',ident):return
    if f['collection']!='sentinel-1-grd' or set(p['sar:polarizations'])!={'VV','VH'}:return
    geom=f['geometry']
    polys=[geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates'] if geom['type']=='MultiPolygon' else []
    if not any(inside(poly,x,y) for poly in polys):return
    orbit=p['sat:relative_orbit']
    direction=p['sat:orbit_state']
    if type(orbit)!=int or not 1<=orbit<=175 or direction not in ('ascending','descending'):return
    date=datetime.fromisoformat(p['datetime'].replace('Z','+00:00'))
    if not date.tzinfo:raise ValueError('Missing zone')
    asset=safe(f['assets']['thumbnail']['href'])
    uid=UUID(re.search(r'/Assets\(([a-fA-F0-9-]{36})\)/\$value$',asset)[1])
    return dict(id=ident,mission=ident[:3],date=date.astimezone(timezone.utc).isoformat(timespec='seconds'),
         orbit=orbit,direction=direction,source_url=STAC+'/collections/sentinel-1-grd/items/'+ident,
         preview=f'https://catalogue.dataspace.copernicus.eu/odata/v1/Assets({uid})/$value')

def group(features,x,y):
    groups=defaultdict(dict)
    for f in features:
        try:r=parse(f,x,y)
        except (ValueError,KeyError,IndexError,TypeError,OverflowError,AttributeError):continue
        if not r:continue
        groups[(r['orbit'],r['direction'],r['mission'])][r['date'][:10]]=r
    return [sorted(q.values(),key=lambda a:a['date']) for q in groups.values() if len(q)>=2]

def png_size(raw):
    if len(raw)<64 or not raw.startswith(b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR') or raw[-8:-4]!=b'IEND':
        raise ValueError('Expected PNG thumbnail')
    w,h=unpack('>II',raw[16:24])
    if not 32<=w<=2048 or not 32<=h<=2048:raise ValueError('Preview dimensions')
    return w,h

def acquire(key,out,now):
    name,x,y=REGIONS[key]
    stamp=lambda t:t.strftime('%Y-%m-%dT%H:%M:%SZ')
    params={'collections':'sentinel-1-grd','limit':60,'bbox':f'{x-.01},{y-.01},{x+.01},{y+.01}',
            'datetime':stamp(now-timedelta(days=100))+'/'+stamp(now)}
    data=json.loads(get(STAC+'/search?'+urlencode(params),6000000))
    groups=group(data['features'],x,y)
    for pair in sorted(groups,key=lambda p:(p[-1]['date'],len(p)),reverse=True)[:3]:
        a,b=pair[0],pair[-1]
        sizes=set()
        for r in [a,b]:
            img=get(r['preview'],1800000)
            sizes.add(png_size(img))
            r['image']=sha256(img).hexdigest()+'.png'
            if not (out/r['image']).exists():atomic(out/r['image'],img)
        if len(sizes)>1:continue
        return dict(key=key,name=name,earlier=a,later=b,passes=pair)
    raise ValueError('No matching track')

def refresh(directory):
    directory.mkdir(parents=True,exist_ok=True)
    items=[]
    now=datetime.now(timezone.utc)
    for name in REGIONS:
        try:
            r=acquire(name,directory,now)
            print(name,len(r['passes']),r['later']['mission'],r['later']['orbit'],flush=True)
            items.append(r)
        except Exception as e:
            print(name,type(e).__name__,str(e)[:85] if isinstance(e,ValueError) else 'source unavailable',flush=True)
    if len(items)!=len(REGIONS):raise ValueError('Incomplete catalog. Kept the existing manifest.')
    atomic(directory/'catalog.json',json.dumps(dict(updated=now.isoformat(),regions=items),allow_nan=False).encode())

if __name__=='__main__':refresh(Path(sys.argv[1]))
