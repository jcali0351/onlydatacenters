"""Review the public FAA daily obstacle file. It is not a feed of OE/AAA applications."""
from datetime import datetime,timedelta,timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from pathlib import Path
from urllib.request import Request,build_opener
from zipfile import ZipFile
from tempfile import TemporaryFile
from io import TextIOWrapper
import csv,json,sys,re
from .swpc_hazard_sync import Direct,st
from .pack_twin_binary import atomic

URL='https://aeronav.faa.gov/Obst_Data/DAILY_DOF_CSV.ZIP'
SOURCE='https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dailydof/'
FIELDS='OAS,VERIFIED STATUS,COUNTRY,STATE,CITY,LATDEC,LONDEC,DMSLAT,DMSLON,TYPE,QUANTITY,AGL,AMSL,LIGHTING,ACCURACY,MARKING,FAA STUDY,ACTION,JDATE'.split(',')
UTC=timezone.utc

def crane(row,asof):
    if row['TYPE']!='CRANE' or row['VERIFIED STATUS']!='O' or row['COUNTRY']!='US':
        return
    if row['ACTION'] not in ('A','C'):return
    date=datetime.strptime(row['JDATE'],'%Y%j').date()
    if date.strftime('%Y%j')!=row['JDATE'] or date>asof:raise ValueError('Invalid FAA action date')
    if (asof-date).days>=365:return
    lat,lon,height=float(row['LATDEC']),float(row['LONDEC']),int(row['AGL'])
    if not (-90<=lat<=90 and -180<=lon<=180 and 0<height<10000):raise ValueError('Invalid FAA record')
    if not re.fullmatch(r'[A-Z0-9]{2}-[A-Z0-9]{6}',row['OAS']):raise ValueError('Invalid FAA identifier')
    return dict(ref=row['OAS'],city=row['CITY'][:60],state=row['STATE'][:2],lat=lat,lon=lon,
        height_ft=height,action='added' if row['ACTION']=='A' else 'changed',date=date.isoformat())

def parse(file,modified):
    rows={}
    with ZipFile(file) as z:
        item=z.getinfo('DOF.CSV')
        if item.file_size>160_000_000:raise ValueError('Unexpected FAA file length')
        with z.open(item) as raw, TextIOWrapper(raw,encoding='latin1',newline='') as text:
            lines=csv.reader(text)
            if next(lines,None)!=FIELDS:raise ValueError('FAA format changed')
            for values in lines:
                if len(values)!=len(FIELDS):raise ValueError('Incomplete FAA row')
                if values[9].strip()!='CRANE':continue
                r=crane(dict(zip(FIELDS,(c.strip() for c in values))),modified.date())
                if r:
                    if r['ref'] in rows:raise ValueError('Duplicate FAA obstacle ID')
                    rows[r['ref']]=r
    return sorted(rows.values(),key=lambda r:(r['date'],r['ref']),reverse=True)

def sync(target,now):
    if target.suffix!='.obstacles':raise ValueError('Choose a separate .obstacles output')
    req=Request(URL,headers={'User-Agent':'ODCMatrix/1.0 (+https://odcmatrix.com)'})
    with TemporaryFile() as tmp:
        h=sha256()
        with build_opener(Direct()).open(req,timeout=35) as f:
            if f.status!=200 or f.url!=URL or not f.headers.get('Last-Modified'):
                raise ValueError('No dated FAA file')
            modified=parsedate_to_datetime(f.headers['Last-Modified']).astimezone(UTC)
            if modified>now+timedelta(minutes=5):raise ValueError('Future FAA archive')
            while part:=f.read(256*1024):
                if tmp.tell()+len(part)>40_000_000:raise ValueError('FAA archive too large')
                h.update(part)
                tmp.write(part)
        rows=parse(tmp,modified)
    result=dict(archive=URL,source=SOURCE,checked=st(now),modified=st(modified),sha256=h.hexdigest(),items=rows)
    atomic(target,json.dumps(result,allow_nan=False).encode())
    return result

if __name__=='__main__':
    r=sync(Path(sys.argv[1]),datetime.now(UTC))
    print(r['modified'],len(r['items']),'FAA crane records added or changed within one year of file date')
