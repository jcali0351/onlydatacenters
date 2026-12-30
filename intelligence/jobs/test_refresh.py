from datetime import datetime,timezone,timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
import json
import os
import sys
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import refresh as r
from wave9.scripts import index_openings as index

NOW=datetime(2026,12,30,tzinfo=timezone.utc)
KEY='lever-cfsenergy'
POST='00000000-0000-0000-0000-000000000001'

def job(key):
    _,_,_,provider,token,_=r.FEEDS[key]
    title='Electrical Commissioning Engineer'
    loc='Phoenix, AZ'
    if provider=='lever_us':
        url=f'https://jobs.lever.co/{token}/{POST}'
        return dict(id=POST,text=title,categories={'location':loc},hostedUrl=url,applyUrl=url+'/apply')
    if provider=='workable':
        url='https://apply.workable.com/j/ABC123XYZ'
        return dict(shortcode='ABC123XYZ',title=title,city=loc,url=url,application_url=url+'/apply',
                    published_on='2026-12-28')
    return dict(id=123,title=title,location={'name':loc},
                absolute_url=f'https://job-boards.greenhouse.io/{token}/jobs/123',first_published='2026-12-28')

def sample(key):
    return [job(key)] if r.FEEDS[key][3]=='lever_us' else {'jobs':[job(key)]}

class RefreshTests(TestCase):
    def test_reject(self):
        link=job(KEY)['applyUrl']
        for change in (dict(applyUrl=link.replace('https:','http:')),dict(applyUrl=link.replace('.co/','.co.bad.example/')),
                       dict(applyUrl=link.replace('/cfsenergy/','/other/')),dict(isListed=False),dict(application_deadline='2026-12-10'),
                       dict(text='Recruiter for Data Center'),dict(categories={'location':'name@example.org'}),
                       dict(first_published='2027-01-01'),dict(id='wrong'),dict(applyUrl=link+'?next=evil'),
                       dict(hostedUrl='https://example.com'),dict(applyUrl=link+'#fake')):
            self.assertIsNone(r.normalize(KEY,dict(job(KEY),**change),NOW.isoformat()))

    def test_minimal_fields(self):
        item=dict(job(KEY),descriptionHtml='unpublished body',candidate='private',
                  salaryRange=dict(interval='per-hour-wage',currency='USD',min=37,max=40))
        row=r.normalize(KEY,item,NOW.isoformat())
        self.assertEqual(set(row),{'employer','date','url','title','group','location'})
        self.assertEqual(row['group'],'Commissioning')
        self.assertIsNone(row['date'])
        item['salaryRange'].update(interval='per-year-salary',min=90000,max=120000)
        self.assertEqual(r.normalize(KEY,item,NOW.isoformat())['usd'],[90000,120000])
        for c in ({'currency':'EUR'},{'min':True},{'max':0},{'max':float('inf')}):
            bad=dict(item,salaryRange={**item['salaryRange'],**c})
            self.assertNotIn('usd',r.normalize(KEY,bad,NOW.isoformat()))

    def test_source_permissions(self):
        self.assertEqual(list(r.FEEDS.values()),index.FEEDS)
        self.assertEqual({row[3] for row in r.FEEDS.values()},{'greenhouse','lever_us','workable'})
        with patch.object(r,'read',return_value='User-agent: *\nDisallow: /') as read:
            with self.assertRaises(ValueError):r.fetch(KEY)
            self.assertEqual(read.call_count,1)
        unsafe=r.FEEDS[KEY].copy()
        unsafe[-1]+='&other=1'
        with patch.dict(r.FEEDS,{KEY:unsafe}),patch.object(r,'read') as read:
            with self.assertRaises(ValueError):r.fetch(KEY)
            read.assert_not_called()

    def test_posting_identity(self):
        for key in r.FEEDS:
            j=job(key)
            valid=r.normalize(key,j,NOW.isoformat())
            self.assertTrue(valid,key)
            self.assertTrue(index.public_link(valid['employer'],valid['url']))
            self.assertFalse(index.public_link(valid['employer'],valid['url']+'#elsewhere'))
            j.update(id='999',shortcode='999999')
            self.assertIsNone(r.normalize(key,j,NOW.isoformat()))
        url='https://coreweave.com/careers/job?123&board=coreweave&gh_jid=123'
        self.assertTrue(r.link_ok(url,'greenhouse','coreweave',123))
        self.assertFalse(r.link_ok(url,'greenhouse','coreweaveu',123))
        self.assertFalse(r.link_ok(url,'greenhouse','coreweave',456))
        self.assertTrue(r.link_ok('https://careers.nebius.com/?gh_jid=123','greenhouse','nebius',123))

    def test_locations_and_deadlines(self):
        job1=r.normalize(KEY,job(KEY),NOW.isoformat())
        job2=dict(job1,location='Cambridge, MA')
        rows=r.unique([job1,job2,job1])
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['location'],'Cambridge, MA · Phoenix, AZ')
        with self.assertRaises(ValueError):r.unique([job1,dict(job2,employer='Unrelated')])
        key='greenhouse-eolapower'
        original=r.normalize(key,job(key),NOW.isoformat())
        duplicate=dict(original,url=original['url']+'?gh_jid=123')
        self.assertEqual(r.unique([original,duplicate]),[original])
        j=dict(job(KEY),application_deadline='2026-12-30T00:00:00+00:00')
        self.assertIsNone(r.normalize(KEY,j,NOW.isoformat()))
        j['application_deadline']='2026-12-30T01:00:00+00:00'
        self.assertIsNotNone(r.normalize(KEY,j,NOW.isoformat()))

    def test_snapshot(self):
        with TemporaryDirectory() as folder:
            dest=Path(folder)/'jobs.json'
            data=r.refresh(dest,sample,0,NOW)
            self.assertEqual(len(data['jobs']),len(r.FEEDS))
            one_out=lambda key: {} if key==KEY else sample(key)
            partial=r.refresh(dest,one_out,0,NOW+timedelta(hours=6))
            employer=r.FEEDS[KEY][1]
            self.assertEqual(partial['unavailable'],[employer])
            self.assertEqual(len(partial['jobs']),len(data['jobs']))
            self.assertEqual(partial['checks'][employer],data['checks'][employer])
            pruned=r.refresh(dest,one_out,0,NOW+timedelta(hours=49))
            self.assertFalse(any(j['employer']==employer for j in pruned['jobs']))
            with self.assertRaises(ValueError):
                r.refresh(dest,lambda k:{},0,NOW+timedelta(hours=55))
            self.assertEqual(json.loads(dest.read_text()),pruned)

    def test_confirmed_delisting_and_freshness(self):
        with TemporaryDirectory() as folder:
            dest=Path(folder)/'jobs.json'
            initial=r.refresh(dest,sample,0,NOW)
            current=r.refresh(dest,lambda key: [] if key==KEY else sample(key),0,NOW+timedelta(hours=6))
            self.assertEqual(len(current['jobs']),len(initial['jobs'])-1)
            for delta in (timedelta(days=14),timedelta(hours=49),timedelta(hours=-1)):
                self.assertEqual(r.retained(initial,KEY,NOW+delta),([],None))
            with self.assertRaises(ValueError):r.records('greenhouse',{'jobs':[],'meta':{'total':3}})

    def test_public_readers(self):
        from wave9.services.public_tools import execute
        with TemporaryDirectory() as folder:
            dest=Path(folder)/'jobs.json'
            now=datetime.now(timezone.utc).replace(microsecond=0)
            snapshot=r.refresh(dest,sample,0,NOW)
            snapshot['checked']=now.isoformat()
            snapshot['checks']={key:now.isoformat() for key in snapshot['checks']}
            for row in snapshot['jobs']:row['date']=None
            snapshot['jobs'][0]['private']='not a public field'
            r.atomic(dest,snapshot)
            raw=dest.read_bytes()
            with patch.dict(os.environ,{'ODC_PUBLIC_OPENINGS':str(dest)}):
                found=execute('search_infrastructure_jobs',{'query':'commissioning'})
                self.assertEqual(found['total'],len(r.FEEDS))
                self.assertEqual(len(found['rows']),12)
                self.assertNotIn('private',json.dumps(found))
                self.assertEqual(found,execute('search_infrastructure_jobs',{'query':'commissioning'}))
                self.assertEqual(dest.read_bytes(),raw)
            target=Path(folder)/'jobs.search'
            index.rebuild(snapshot,target,now)
            self.assertEqual(index.search(target,now)['total'],len(r.FEEDS))
            with self.assertRaises(ValueError):index.search_snapshot(dest,now+timedelta(hours=73))
            with self.assertRaises(ValueError):index.search_snapshot(dest,now+timedelta(hours=49))
            with self.assertRaises(ValueError):index.search_snapshot(dest,now-timedelta(hours=1))
