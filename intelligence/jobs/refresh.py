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

FEEDS={r[0]:r for r in json.loads((Path(__file__).with_name('employers.json')).read_text(encoding='utf8'))}
USER_AGENT='ODCMatrix/1.0 (+https://odcmatrix.com)'
ALLOWED={'ashby':'api.ashbyhq.com','workable':'apply.workable.com','greenhouse':'boards-api.greenhouse.io'}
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
       'workable':('apply.workable.com',),'ashby':('jobs.ashbyhq.com',)}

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

def link_ok(url,provider,token):
    try:
        u=urlsplit(url)
        if u.scheme=='https' and re.fullmatch(r'\d+',u.query.split('gh_jid=')[-1]) and 'gh_jid=' in u.query:
            if provider=='greenhouse' and token in ('coreweave','coreweaveu') and u.netloc=='coreweave.com' and u.path=='/careers/job':
                return True
            if provider=='greenhouse' and token=='nebius' and u.netloc=='careers.nebius.com' and u.path=='/':
                return True
        if (not url.startswith('https://') or any(c.isspace() for c in url) or
            '\\' in url or u.netloc not in HOSTS.get(provider,(token,))):
            return False
        if provider=='workable' and re.fullmatch(r'/j/[A-Z0-9]+/?',u.path):
            return True
        return u.path.split('/')[1].lower()==token.lower()
    except (ValueError,IndexError):
        return False

def family(title):
    for label,words in [
        ('Commissioning',r'commissioning|\bcxa\b|load bank|relay tech'),
        ('Construction',r'construction|superintendent|civil |project engineer|structural|site selection|site acquisition|site development'),
        ('Power',r'power|electric|substation|switchgear|interconnect|voltage|transformer'),
        ('Cooling',r'cooling|mechanical|hvac|\bcdu\b|\bmep\b|chiller'),
        ('Networks',r'network|fiber|fibre|infiniband|optical')]:
        if re.search(words,title,re.I):
            return label
    return 'Operations'


def fetch(key):
    _,_,_,provider,_,url=FEEDS[key]
    parts=urlsplit(url)
    if parts.scheme!='https' or parts.netloc!=ALLOWED[provider]:
        raise ValueError('Invalid source')
    return json.loads(read(url,{'Accept':'application/json'}))

def normalize(key,j,now):
    _,name,_,p,token,_=FEEDS[key]
    if j.get('isListed') is False:
        return
    title=text(j.get('title'))
    if not title or re.search(r'\b(?:staffing|recruiter|broker|talent|sales|account executive|finance|accountant|marketing|legal counsel|FP&A)\b|on behalf of|speculative',title,re.I):
        return
    if not classify(title) and not re.search(r'data ?cent(?:er|re)|critical (?:systems|infrastructure)',title,re.I):
        return
    loc=j.get('location')
    if isinstance(loc,dict):
        loc=loc.get('name')
    location=text(loc or ', '.join(j[k] for k in ('city','state','country') if j.get(k)))
    if not location and (j.get('isRemote') or j.get('telecommuting')):
        location='Remote'
    url=j.get('jobUrl') or j.get('absolute_url') or j.get('url')
    if not location or not url or not link_ok(url,p,token):
        return
    if len(title)>240 or len(location)>320 or '@' in (title+location) or len(url)>1400:
        return
    date=j.get('publishedAt') or j.get('first_published') or j.get('published_on')
    if date:
        date=date[:10]
        datetime.strptime(date,'%Y-%m-%d')
    close=j.get('application_deadline')
    if (close and close[:10]<now[:10]) or (date and date>now[:10]):
        return
    result=dict(title=title,location=location,url=url,employer=name,group=family(title),date=date)
    pay=(j.get('compensation') or {}).get('summaryComponents') or []
    ranges=[(c.get('minValue'),c.get('maxValue')) for c in pay if c.get('compensationType')=='Salary' and
            c.get('currencyCode')=='USD' and c.get('interval')=='1 YEAR']
    if len(ranges)==1:
        low,high=ranges[0]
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

def refresh(destination,fetcher=fetch,delay=1,clock=None):
    now=(clock or datetime.now(timezone.utc)).replace(microsecond=0)
    previous=json.loads(destination.read_text(encoding='utf8')) if destination.exists() else {}
    success={}
    listings={}
    failed=[]
    for key,(_,name,*_) in FEEDS.items():
        try:
            payload=fetcher(key)
            if not isinstance(payload.get('jobs'),list) or not payload['jobs']:
                raise ValueError('Incomplete response')
            rows=[r for j in payload['jobs'] if (r:=normalize(key,j,now.isoformat()))]
            success[name]=now.isoformat()
        except Exception as exc:
            print('Feed unavailable',key,type(exc).__name__,flush=True)
            failed.append(name)
            saved=previous.get('checks',{}).get(name)
            if not saved or now-datetime.fromisoformat(saved)>timedelta(hours=48):
                continue
            rows=[j for j in previous['jobs'] if j['employer']==name]
            success[name]=saved
        finally:
            if delay:
                sleep(delay)
        listings.update((r['url'],r) for r in rows)
    if len(failed)>len(FEEDS)//3 or not listings:
        raise ValueError('Incomplete batch, retained last good snapshot')
    jobs=sorted(listings.values(),key=lambda x:x['date'] or '',reverse=True)
    data=dict(checked=now.isoformat(),checks=success,unavailable=failed,jobs=jobs)
    atomic(destination,data)
    print(len(jobs),'openings',len(set(x['employer'] for x in jobs)),'employers',len(failed),'unavailable')
    return data

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('destination',type=Path)
    refresh(p.parse_args().destination)
