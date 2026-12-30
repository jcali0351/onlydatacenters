"""Explicit pull from a curated public job catalog. No URL input from visitors."""
import argparse
from datetime import datetime, timezone, timedelta
import hashlib
import html
from html.parser import HTMLParser
import json
import math
import os
from pathlib import Path
import re
import sqlite3
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser

ROOT=Path(__file__).resolve().parents[1]
FEEDS={r[0]:r for r in json.loads((ROOT/'data/boards.json').read_text(encoding='utf8'))}
USER_AGENT='ODCMatrix/1.0 (+https://odcmatrix.com)'
ROLES=[
    (r'commissioning|\bcxa\b|relay tech|load[- ]?bank|cx engineer','COMMISSIONING_CXA','C_CX_TESTING'),
    (r'land acquisition|site acquisition|site selection|energy origination|environmental permitting|land development','SITE_ACQ_DEV','A_SITE_ACQ'),
    (r'\bferc\b|public utility|utilities commission|rate analyst|interconnection|land[- ]use planner|tariff','LEGAL_TARIFF_REG','R_REGULATORY'),
    (r'dceo|critical facilit|critical environment|data cent(?:er|re) (?:operations|tech|engineer)|facility operations','DCEO_CRITICAL_OPS','D_LIVE_OPS'),
    (r'\bcdu\b|liquid cooling|chiller|hvac|mechanical engineer','LIQUID_COOLING_MEP','B_CIVIL_MEP'),
    (r'\b(?:ibew|jatc)\b|journey(?:man|worker)|electrician|pipefitter|apprentice','UNION_TRADE','B_CIVIL_MEP'),
    (r'800\s*v\s*dc|power tech','MV_HV_ELECTRICAL','D_LIVE_OPS'),
    (r'electric(?:al)? engineer|substation|voltage|\bme[pP]\b|switchgear|structural steel|power systems|transformer|data cent(?:er|re) construction','MV_HV_ELECTRICAL','B_CIVIL_MEP'),
    (r'fiber|fibre|network (?:tech|engineer)|infiniband|optical','OPTICAL_NETWORK','D_LIVE_OPS'),
    (r'gpu cluster|cluster technician|hpc (?:ops|technician)|gpu operations','SILICON_CLUSTER','D_LIVE_OPS')]
SKILLS={'800V DC':'/sim/800v-sst','CDU':'/sim/800v-sst','DLC':'/sim/800v-sst',
        'NVLink':'/tech/hardware','800G ZR+':'/sim/scale-across','NERC CLO-003':'/sim/grid-cascade',
        'NOGRR 282':'/sim/grid-cascade','Title V':'/tools/permit-physics',
        'ISO 9613-2':'/tools/permit-physics','ACI 318':'/sim/800v-sst','EnEfG':'/legal/global-compliance'}
HOSTS={'greenhouse':('job-boards.greenhouse.io','job-boards.eu.greenhouse.io','boards.greenhouse.io'),
       'ashby':('jobs.ashbyhq.com',),'lever_us':('jobs.lever.co',),'lever_eu':('jobs.eu.lever.co',),
       'smartrecruiters':('jobs.smartrecruiters.com','careers.smartrecruiters.com'),
       'workable':('apply.workable.com',),'usajobs':('www.usajobs.gov','usajobs.gov')}

def seed(db):
    with db:
        db.executemany("""INSERT INTO ats_company_feeds
          (feed_id,employer_name,employer_sector,ats_provider,board_token_or_url,source_url,enabled)
          VALUES(?,?,?,?,?,?,0) ON CONFLICT(feed_id) DO NOTHING""",FEEDS.values())
        for key,row in FEEDS.items():
            current=db.execute("""SELECT feed_id,employer_name,employer_sector,ats_provider,board_token_or_url,
                              source_url FROM ats_company_feeds WHERE feed_id=?""",(key,)).fetchone()
            if list(current)!=row:
                raise ValueError('Source changed, review '+key)

def classify(title):
    for pattern,role,phase in ROLES:
        if re.search(pattern,title,re.I):
            return role,'PHASE_'+phase
    return None

def nearby(db,lat,lon,radius=35):
    """R-tree candidates, followed by great-circle distance. Ties are ambiguous."""
    if any(type(v) not in (float,int) or not math.isfinite(v) for v in (lat,lon,radius)) or not (
       -90<=lat<=90 and -180<=lon<=180 and 0<radius<=35):
        raise ValueError('Bad position')
    degrees=math.degrees(radius/6371.0088)
    limit=min(90,abs(lat)+degrees)
    dx=180 if limit==90 else min(180,degrees/math.cos(math.radians(limit)))
    result={}
    for x in [lon]+([lon-360] if lon+dx>180 else [])+([lon+360] if lon-dx< -180 else []):
        for key,y,z in db.execute("""SELECT k.facility_id,f.lat,f.lon FROM facility_rtree r
            JOIN twin_facility_keys k ON k.node_id=r.node_id JOIN facilities f ON f.id=k.facility_id
            WHERE r.min_lat<=? AND r.max_lat>=? AND r.min_lon<=? AND r.max_lon>=?""",
            (lat+degrees,lat-degrees,x+dx,x-dx)):
            rad=math.radians
            a=math.sin(rad(y-lat)/2)**2+math.cos(rad(lat))*math.cos(rad(y))*math.sin(rad(z-lon)/2)**2
            km=12742.0176*math.asin(math.sqrt(min(1,max(a,0))))
            if km<=radius:
                result[key]=km
    return sorted(result.items(),key=lambda x:(x[1],x[0]))

class Schema(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active=False
        self.jobs=[]
        self.buf=[]
    def handle_starttag(self,tag,attrs):
        if tag=='script':
            self.active=dict(attrs).get('type')=='application/ld+json'
            self.buf=[]
    def handle_data(self,data):
        if self.active:
            self.buf.append(data)
    def handle_endtag(self,tag):
        if self.active and tag=='script':
            self.active=False
            self.collect(json.loads(''.join(self.buf)))
    def collect(self,node):
        if isinstance(node,list):
            for item in node:
                self.collect(item)
        if isinstance(node,dict):
            if node.get('@type')=='JobPosting':
                self.jobs.append(node)
            if '@graph' in node:
                self.collect(node['@graph'])

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None

def read(url,headers):
    request=Request(url,headers={'User-Agent':USER_AGENT,**headers})
    with build_opener(NoRedirect).open(request,timeout=15) as res:
        if res.status!=200 or res.url!=url:
            raise ValueError('Unexpected response')
        buf=res.read(16000001)
        if len(buf)>16000000:
            raise ValueError('Board too large')
        return buf.decode('utf-8-sig')

def fetch(key):
    _,_,_,provider,token,url=FEEDS[key]
    headers={'Accept':'application/json'}
    if provider=='usajobs':
        if not os.getenv('USAJOBS_KEY') or not os.getenv('USAJOBS_USER'):
            raise ValueError('Federal feed is disabled until credentials are configured')
        headers.update({'Authorization-Key':os.environ['USAJOBS_KEY'],'User-Agent':os.environ['USAJOBS_USER']})
    if provider=='jsonld_sitemap':
        robots=RobotFileParser()
        robots.parse(read('https://'+token+'/robots.txt',{}).splitlines())
        if not robots.can_fetch(USER_AGENT,url):
            raise ValueError('Robots disallows this record')
        parser=Schema()
        parser.feed(read(url,{}))
        parser.close()
        return parser.jobs
    return json.loads(read(url,headers))

def records(provider,data):
    if provider=='recruitee':
        return [dict(row,jobUrl=row.get('careers_url'),publishedAt=row.get('published_at'),
                     validThrough=row.get('close_at'),country=row.get('country_code'),
                     isRemote=row.get('remote') and not row.get('on_site'),
                     workplaceType='hybrid' if row.get('hybrid') else 'onsite')
                for row in data['offers']]
    if provider=='usajobs':
        return [rec['MatchedObjectDescriptor'] for rec in data['SearchResult']['SearchResultItems']]
    if provider=='smartrecruiters':
        return data['content']
    if provider in ('lever_us','lever_eu','jsonld_sitemap'):
        return data
    return data['jobs']

def text(s):
    return ' '.join(re.sub(r'<[^>]*>',' ',html.unescape(str(s or ''))).split())

def link_ok(url,provider,token):
    try:
        u=urlsplit(url)
        if provider=='recruitee':
            return (token=='jobsdeerns' and u.netloc in ('jobs.deerns.com','jobsdeerns.recruitee.com')
                    and u.scheme=='https' and not u.fragment and not u.query
                    and bool(re.fullmatch(r'/o/[A-Za-z0-9_-]+/?',u.path)))
        if u.scheme=='https' and re.fullmatch(r'\d+',u.query.split('gh_jid=')[-1]) and 'gh_jid=' in u.query:
            if provider=='greenhouse' and token in ('coreweave','coreweaveu') and u.netloc=='coreweave.com' and u.path=='/careers/job':
                return True
            if provider=='greenhouse' and token=='nebius' and u.netloc=='careers.nebius.com' and u.path=='/':
                return True
        if (not url.startswith('https://') or any(c.isspace() for c in url) or
            '\\' in url or u.netloc not in HOSTS.get(provider,(token,))):
            return False
        if provider in ('usajobs','jsonld_sitemap'):
            return True
        if provider=='workable' and re.fullmatch(r'/j/[A-Z0-9]+/?',u.path):
            return True
        return u.path.split('/')[1].lower()==token.lower()
    except (ValueError,IndexError):
        return False

def normalize(key,j,now):
    _,name,_,p,token,_=FEEDS[key]
    if j.get('isListed') is False:
        return
    title=text(j.get('title') or j.get('text') or j.get('name') or j.get('PositionTitle'))
    if not title or re.search(r'recruiter|staffing agency|on behalf of|talent pool|speculative|broker',title,re.I):
        return
    category=classify(title)
    if not category and re.search(r'data cent(?:er|re)|datacent(?:er|re)|critical (?:systems|infrastructure)',title,re.I):
        category='DCEO_CRITICAL_OPS','GENERAL'
    if not category:
        return
    role,phase=category
    loc=j.get('location') or (j.get('categories') or {}).get('location') or j.get('PositionLocationDisplay') or ''
    address=(j.get('address') or {}).get('postalAddress') or {}
    if p=='jsonld_sitemap':
        address=(j.get('jobLocation') or {}).get('address',{})
    city=address.get('addressLocality') or j.get('city')
    country=address.get('addressCountry') or j.get('country') or j.get('countryCode')
    if isinstance(loc,dict):
        country=loc.get('country') or country
        city=loc.get('city') or city
        loc=loc.get('name')
    location=text(loc or ', '.join(str(part) for part in (city,j.get('state'),country) if part))
    place=str(j.get('workplaceType') or '').lower()
    if j.get('isRemote') or j.get('telecommuting') or re.search(r'\bremote\b',location,re.I):
        place='remote'
    if place not in ('remote','hybrid','travel_field'):
        place='onsite'
    if not location and place!='remote':
        return
    iso=str(country or '').upper()
    iso={'USA':'US','UNITED STATES':'US','UNITED KINGDOM':'GB','CANADA':'CA','IRELAND':'IE'}.get(iso,iso)
    if not re.fullmatch('[A-Z]{2}',iso):
        iso='ZZ'
    url=j.get('jobUrl') or j.get('absolute_url') or j.get('hostedUrl') or j.get('url') or j.get('PositionURI')
    if p=='smartrecruiters':
        url='https://jobs.smartrecruiters.com/'+token+'/'+str(j['id'])
    if not url or not link_ok(url,p,token):
        return
    published=j.get('publishedAt') or j.get('first_published') or j.get('published_on') or j.get('PublicationStartDate') or j.get('datePosted') or j.get('releasedDate')
    closes=j.get('ApplicationCloseDate') or j.get('application_deadline') or j.get('validThrough')
    if (closes and closes[:10]<now[:10]) or (published and published[:10]>now[:10]):
        return
    identifier=j.get('id') or j.get('shortcode') or j.get('PositionID') or url
    identity=hashlib.sha256((key+'\0'+str(identifier)).encode()).hexdigest()
    tags=[k for k in SKILLS if k.lower() in title.lower()]
    pay=(j.get('compensation') or {}).get('summaryComponents',[])
    annual=[(c.get('minValue'),c.get('maxValue')) for c in pay if c.get('currencyCode')=='USD'
            and c.get('interval')=='1 YEAR' and c.get('compensationType')=='Salary']
    lo,hi=annual[0] if len(annual)==1 else (None,None)
    if not (type(lo) in (int,float) and type(hi) in (int,float) and 0<lo<=hi<=10000000):
        lo=hi=None
    return dict(job_id=identity,feed_id=key,employer_name=name,title=title,role_category=role,
        phase_signal=phase,workplace_type=place,location_raw=location or 'Remote',country_iso2=iso,
        salary_min_usd=lo,salary_max_usd=hi,extracted_skills_json=json.dumps(tags),
        linked_sim_routes_json=json.dumps(sorted({SKILLS[tag] for tag in tags})),description_snippet='',
        direct_apply_url=url,first_seen_utc=now,last_seen_utc=now,is_active=1,
        verification_badge='gov_usajobs' if p=='usajobs' else 'ats_direct',
        published_date=published[:10] if published else None)

def ingest(db,key,data,now,locations=None):
    _,_,_,provider,_,_=FEEDS[key]
    jobs=records(provider,data)
    if not jobs or not isinstance(jobs,list):
        raise ValueError('No records returned')
    active={}
    for j in jobs:
        entry=normalize(key,j,now)
        if not entry:
            continue
        lat=lon=site=km=None
        coordinates=(locations or {}).get(entry['location_raw'])
        if coordinates and entry['workplace_type']=='onsite':
            lat,lon=coordinates
            candidates=nearby(db,lat,lon)
            if len(candidates)==1:
                site,km=candidates[0]
        entry.update(lat=lat,lon=lon,matched_facility_id=site,distance_to_facility_km=km)
        active[entry['job_id']]=entry
    if not active:
        return 0
    partial=(provider=='jsonld_sitemap' or (provider=='smartrecruiters' and data.get('totalFound',0)>len(jobs))
             or (provider=='usajobs' and int(data['SearchResult']['SearchResultCountAll'])>len(jobs)))
    columns=list(next(iter(active.values())))
    with db:
        vals=','.join(':'+c for c in columns)
        update=','.join(c+'=excluded.'+c for c in columns if c not in ('job_id','first_seen_utc'))
        db.executemany('INSERT INTO job_postings('+','.join(columns)+') VALUES('+vals+
                       ') ON CONFLICT(job_id) DO UPDATE SET '+update,active.values())
        if not partial:
            db.execute('UPDATE job_postings SET is_active=0 WHERE feed_id=? AND last_seen_utc<? AND is_active=1',(key,now))
        db.execute("""UPDATE ats_company_feeds SET last_polled_utc=?,active_job_count=(
            SELECT count(*) FROM job_postings WHERE feed_id=? AND is_active=1) WHERE feed_id=?""",(now,key,key))
    return len(active)

def hiring_signal(db,facility,as_of,days=30):
    """Raw candidate counts, not confirmation. Compare equal-length windows."""
    if type(days)!=int or not 0<days<=180:
        raise ValueError('Window')
    cut=(as_of-timedelta(days=days)).isoformat()
    start=(as_of-timedelta(days=2*days)).isoformat()
    rows=db.execute("""SELECT phase_signal,count(DISTINCT CASE WHEN first_seen_utc>=? THEN direct_apply_url END),
        count(DISTINCT CASE WHEN first_seen_utc<? THEN direct_apply_url END) FROM job_postings
        WHERE matched_facility_id=? AND first_seen_utc BETWEEN ? AND ? AND phase_signal!='GENERAL'
        GROUP BY phase_signal""",(cut,cut,facility,start,as_of.isoformat())).fetchall()
    return {p:dict(recent=a,previous=b) for p,a,b in rows}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('database',type=Path)
    parser.add_argument('--pull',choices=sorted(FEEDS))
    args=parser.parse_args()
    with sqlite3.connect(args.database) as db:
        db.executescript((ROOT/'migrations/009_wave9_planetary_twin.sql').read_text(encoding='utf8'))
        seed(db)
        if args.pull:
            print(ingest(db,args.pull,fetch(args.pull),datetime.now(timezone.utc).isoformat()))
        else:
            print('Boards registered',len(FEEDS))
