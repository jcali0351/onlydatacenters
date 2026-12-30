from datetime import datetime,timezone,timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
import json
import refresh as r

NOW=datetime(2026,12,30,tzinfo=timezone.utc)
KEY='ashby-crusoe'

def job(key):
    token=r.FEEDS[key][4]
    host=r.HOSTS[r.FEEDS[key][3]][0]
    return dict(title='Electrical Commissioning Engineer',location='Phoenix, AZ',
                url=f'https://{host}/{token}/posting',publishedAt='2026-12-28')

def sample(key):
    return {'jobs':[job(key)]}

class RefreshTests(TestCase):
    def test_reject(self):
        for change in (dict(url='http://jobs.ashbyhq.com/Crusoe/a'),dict(url='https://jobs.ashbyhq.com.bad.example/Crusoe/a'),
                       dict(url='https://jobs.ashbyhq.com/other/a'),dict(isListed=False),dict(application_deadline='2026-12-10'),
                       dict(title='Recruiter for Data Center'),dict(location='name@example.org'),dict(publishedAt='2027-01-01')):
            self.assertIsNone(r.normalize(KEY,dict(job(KEY),**change),NOW.isoformat()))

    def test_minimal_fields(self):
        item=dict(job(KEY),descriptionHtml='unpublished body',candidate='private',compensation={
            'summaryComponents':[dict(compensationType='Salary',interval='1 HOUR',currencyCode='USD',minValue=37,maxValue=40)]})
        row=r.normalize(KEY,item,NOW.isoformat())
        self.assertEqual(set(row),{'employer','date','url','title','group','location'})
        self.assertEqual(row['group'],'Commissioning')
        item['compensation']['summaryComponents'][0]['interval']='1 YEAR'
        self.assertEqual(r.normalize(KEY,item,NOW.isoformat())['usd'],[37,40])

    def test_snapshot(self):
        with TemporaryDirectory() as folder:
            dest=Path(folder)/'jobs.json'
            data=r.refresh(dest,sample,0,NOW)
            self.assertEqual(len(data['jobs']),len(r.FEEDS))
            one_out=lambda key: {} if key==KEY else sample(key)
            partial=r.refresh(dest,one_out,0,NOW+timedelta(hours=6))
            self.assertEqual(partial['unavailable'],['Crusoe'])
            self.assertEqual(len(partial['jobs']),len(data['jobs']))
            self.assertEqual(partial['checks']['Crusoe'],data['checks']['Crusoe'])
            pruned=r.refresh(dest,one_out,0,NOW+timedelta(hours=49))
            self.assertFalse(any(j['employer']=='Crusoe' for j in pruned['jobs']))
            with self.assertRaises(ValueError):
                r.refresh(dest,lambda k:{},0,NOW+timedelta(hours=55))
            self.assertEqual(json.loads(dest.read_text()),pruned)
