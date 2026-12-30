"""Refresh a read-only public job snapshot. Only employer facts leave this process."""
from datetime import datetime,timezone,timedelta
import argparse
import html
import json
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from time import sleep
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.robotparser import RobotFileParser

FEEDS={r[0]:r for r in json.loads((Path(__file__).with_name('employers.json')).read_text(encoding='utf8'))}
USER_AGENT='ODCMatrix/1.0 (+https://odcmatrix.com)'
SOURCES={
    'greenhouse':'https://boards-api.greenhouse.io/v1/boards/{}/jobs',
    'lever_us':'https://api.lever.co/v0/postings/{}?mode=json',
    'workable':'https://apply.workable.com/api/v1/widget/accounts/{}',
}
MAX_MISSED=timedelta(days=14)
MAX_OUTAGE=timedelta(hours=48)
MAX_SNAPSHOT=timedelta(hours=72)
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

HOSTS={'greenhouse':('job-boards.greenhouse.io','job-boards.eu.greenhouse.io','boards.greenhouse.io'),
       'workable':('apply.workable.com',),'lever_us':('jobs.lever.co',)}

def classify(title):
    for pattern,role,phase in ROLES:
        if re.search(pattern,title,re.I):
            return role,'PHASE_'+phase
    return None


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


def text(s):
    return ' '.join(re.sub(r'<[^>]*>',' ',html.unescape(str(s or ''))).split())

def link_ok(url,provider,token,identifier):
    """Match the supplied canonical link to the same public posting and board."""
    try:
        if not isinstance(url,str) or re.search(r'[\s\\<>@\x00-\x1f#]',url):
            return False
        u=urlsplit(url)
        if not url.startswith('https://') or not isinstance(token,str):
            return False
        ref=str(identifier)
        if provider=='lever_us':
            return bool(re.fullmatch('[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}',ref)
                        and url==f'https://jobs.lever.co/{token}/{ref}/apply')
        if provider=='workable':
            return bool(re.fullmatch('[A-Z0-9]{6,24}',ref)
                        and url==f'https://apply.workable.com/j/{ref}/apply')
        if provider!='greenhouse' or not re.fullmatch('[1-9][0-9]*',ref):
            return False
        if token in ('coreweave','coreweaveu') and u.netloc=='coreweave.com':
            return url==f'https://coreweave.com/careers/job?{ref}&board={token}&gh_jid={ref}'
        if token=='nebius' and u.netloc=='careers.nebius.com':
            return url=='https://careers.nebius.com/?gh_jid='+ref
        return (u.netloc in HOSTS[provider] and u.path==f'/{token}/jobs/{ref}'
                and u.query in ('','gh_jid='+ref))
    except ValueError:
        return False

def family(title):
    for label,words in [
        ('Commissioning',r'commissioning|\bcxa\b|load[- ]?bank|relay tech|cx engineer'),
        ('Construction',r'construction|superintendent|civil |project engineer|structural|site selection|site acquisition|site development'),
        ('Power',r'power|electric|substation|switchgear|interconnect|voltage|transformer'),
        ('Cooling',r'cooling|mechanical|hvac|\bcdu\b|\bmep\b|chiller'),
        ('Networks',r'network|fiber|fibre|infiniband|optical')]:
        if re.search(words,title,re.I):
            return label
    return 'Operations'


def fetch(key,policies=None):
    _,_,_,provider,token,url=FEEDS[key]
    if not re.fullmatch('[A-Za-z0-9_.-]+',token) or url!=SOURCES[provider].format(token):
        raise ValueError('Invalid source')
    host=urlsplit(url).netloc
    if policies is None:
        policies={}
    if host not in policies:
        policies[host]=None
        rules=RobotFileParser()
        rules.parse(read('https://'+host+'/robots.txt',{'Accept':'text/plain'}).splitlines())
        policies[host]=rules
        if rules.crawl_delay(USER_AGENT):
            sleep(rules.crawl_delay(USER_AGENT))
    rules=policies[host]
    if rules is None or not rules.can_fetch(USER_AGENT,url):
        raise ValueError('Feed unavailable by source policy')
    return json.loads(read(url,{'Accept':'application/json'}))

def records(provider,payload):
    if provider=='lever_us':
        jobs=payload
    else:
        jobs=payload.get('jobs')
    if not isinstance(jobs,list) or not all(isinstance(j,dict) for j in jobs):
        raise ValueError('Invalid board response')
    if provider=='greenhouse' and payload.get('meta',{}).get('total',len(jobs))!=len(jobs):
        raise ValueError('Incomplete board')
    return jobs

def normalize(key,j,now):
    _,name,_,p,token,_=FEEDS[key]
    if j.get('isListed') is False:
        return
    title=text(j.get('text') if p=='lever_us' else j.get('title'))
    if not title or re.search(r'\b(?:staffing|recruiter|broker|talent|sales|account executive|finance|accountant|marketing|legal counsel|FP&A)\b|on behalf of|speculative',title,re.I):
        return
    if not classify(title) and not re.search(r'data ?cent(?:er|re)|critical (?:systems|infrastructure)',title,re.I):
        return
    loc=(j.get('categories') or {}).get('location') if p=='lever_us' else j.get('location')
    if isinstance(loc,dict):
        loc=loc.get('name')
    location=text(loc or ', '.join(j[k] for k in ('city','state','country') if j.get(k)))
    if not location and (j.get('isRemote') or j.get('telecommuting') or j.get('workplaceType')=='remote'):
        location='Remote'
    url=j.get({'greenhouse':'absolute_url','workable':'application_url','lever_us':'applyUrl'}[p])
    ref=j.get('shortcode' if p=='workable' else 'id')
    if not location or not link_ok(url,p,token,ref):
        return
    if p=='lever_us' and j.get('hostedUrl')!=url.removesuffix('/apply'):
        return
    if p=='workable' and j.get('url')!=url.removesuffix('/apply'):
        return
    if len(title)>240 or len(location)>320 or re.search(r'[<>@\\\x00-\x1f]',title+location) or len(url)>1400:
        return
    # Lever createdAt describes record creation, which may predate publication.
    date=j.get('first_published') or j.get('published_on')
    if date:
        date=date[:10]
        datetime.strptime(date,'%Y-%m-%d')
    close=j.get('application_deadline')
    if date and date>now[:10]:
        return
    if close:
        deadline=datetime.fromisoformat(close)
        if len(close)==10:
            deadline=(deadline+timedelta(days=1)).replace(tzinfo=timezone.utc)
        if not deadline.tzinfo or deadline<=datetime.fromisoformat(now):
            return
    result=dict(title=title,location=location,url=url,employer=name,group=family(title),date=date)
    if close:
        result['closes']=deadline.isoformat()
    pay=j.get('salaryRange') or {}
    if p=='lever_us' and pay.get('currency')=='USD' and pay.get('interval')=='per-year-salary':
        low,high=pay.get('min'),pay.get('max')
        if type(low) in (float,int) and type(high) in (float,int) and 0<low<=high<=10000000:
            result['usd']=[low,high]
    return result

def atomic(path,data):
    with NamedTemporaryFile(dir=path.parent,delete=False) as f:
        tmp=Path(f.name)
        f.write(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode())
        f.flush()
        os.fsync(f.fileno())
    try:
        tmp.chmod(0o644)
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def recent(stamp,now,limit):
    try:
        age=now-datetime.fromisoformat(stamp)
        return timedelta(0)<=age<=min(limit,MAX_MISSED)
    except (ValueError,TypeError):
        return False

def retained(previous,key,now):
    _,name,_,provider,token,_=FEEDS[key]
    saved=previous.get('checks',{}).get(name)
    if (not recent(previous.get('checked'),now,MAX_SNAPSHOT) or
        not recent(saved,now,MAX_OUTAGE)):
        return [],None
    rows=[]
    for job in previous.get('jobs',[]):
        if job.get('employer')!=name:
            continue
        url=job.get('url','')
        try:
            target=urlsplit(url)
            ref=(target.query.split('gh_jid=')[-1] if 'gh_jid=' in target.query
                 else target.path.removesuffix('/apply').split('/')[-1])
            if not link_ok(url,provider,token,ref):
                continue
            if job.get('closes') and datetime.fromisoformat(job['closes'])<=now:
                continue
            rows.append({k:job[k] for k in ('title','location','url','employer','group','date','usd','closes') if k in job})
        except (ValueError,TypeError):
            continue
    return rows,saved

def unique(rows):
    # A posting can cover several cities. Distinct requisitions may share a title and city.
    listings={}
    places={}
    for job in rows:
        url=job['url']
        parsed=urlsplit(url)
        if parsed.netloc in HOSTS['greenhouse']:
            url=url.split('?')[0]
        listing=listings.setdefault(url,job.copy())
        if (job['employer'],job['title'])!=(listing['employer'],listing['title']):
            raise ValueError('Conflicting posting identity')
        places.setdefault(url,set()).add(job['location'])
    for url,items in places.items():
        locations=' · '.join(sorted(items))
        if len(locations)<=320:
            listings[url]['location']=locations
    return sorted(listings.values(),key=lambda x:(x['date'] or '',x['url']),reverse=True)

def refresh(destination,fetcher=fetch,delay=1,clock=None):
    now=(clock or datetime.now(timezone.utc)).replace(microsecond=0)
    previous=json.loads(destination.read_text(encoding='utf8')) if destination.exists() else {}
    success={}
    policies={}
    listings=[]
    failed=[]
    for key,(_,name,_,provider,_,url) in FEEDS.items():
        try:
            payload=fetch(key,policies) if fetcher is fetch else fetcher(key)
            rows=[r for j in records(provider,payload) if (r:=normalize(key,j,now.isoformat()))]
            success[name]=now.isoformat()
        except Exception as exc:
            print('Feed unavailable',key,type(exc).__name__,flush=True)
            failed.append(name)
            rows,saved=retained(previous,key,now)
            if saved:
                success[name]=saved
        finally:
            policy=policies.get(urlsplit(url).netloc)
            wait=max(delay,(policy and policy.crawl_delay(USER_AGENT)) or 0)
            if wait:
                sleep(wait)
        listings.extend(rows)
    if len(failed)>len(FEEDS)//3 or not listings:
        raise ValueError('Incomplete batch, retained last good snapshot')
    jobs=unique(listings)
    data=dict(checked=now.isoformat(),checks=success,unavailable=failed,jobs=jobs)
    atomic(destination,data)
    print(len(jobs),'openings',len(set(x['employer'] for x in jobs)),'employers',len(failed),'unavailable')
    return data

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('destination',type=Path)
    refresh(p.parse_args().destination)
