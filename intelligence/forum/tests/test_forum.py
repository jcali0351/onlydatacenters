from pathlib import Path
import sys,pytest
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from forum.services import members
from fastapi.testclient import TestClient
from fastapi import FastAPI
from forum.routers.wave8_forum import router,CHANNELS,THREADS,search

app=FastAPI()
app.include_router(router)
client=TestClient(app)

def test_forum():
    assert len(search())==len(THREADS)==len({x[0] for x in THREADS})
    for slug in CHANNELS:
        res=client.get('/forum/'+slug)
        assert res.status_code==200 and res.text.count('<article ')==2
    assert client.get('/forum/unknown').status_code==404
    assert search('dip')[0]['slug']=='sag'
    assert search('dip','law-civic')==[]
    assert client.get('/api/v1/forum/topics?q=SHIFT').json()['posting'] is False
    assert client.post('/api/v1/forum/post',json={'nonce':0}).status_code in (403,404,405)

def test_untrusted_search():
    value='"><script>alert(1)</script>'
    res=client.get('/forum',params={'q':value})
    assert res.status_code==200 and value not in res.text
    assert '&lt;script&gt;' in res.text and 'no-store' in res.headers['cache-control']
    assert client.get('/forum',params={'q':'x'*97}).status_code==422

@pytest.fixture(autouse=True)
def separate(monkeypatch):
    monkeypatch.delenv('ODC_FORUM_DB',raising=False)

def test_moderation(tmp_path,monkeypatch):
    store=tmp_path/'members.sqlite3'
    members.initialize(store)
    monkeypatch.setenv('ODC_FORUM_DB',str(store))
    with members.database(True) as db:
        db.execute("INSERT INTO members VALUES ('abc',X'00',X'01',0,1)")
        db.execute("INSERT INTO replies(topic,member,body,digest,created) VALUES ('shift','abc','Testcivic <script>','abc',1)")
    assert not search('testcivic') and not members.visible('shift')
    members.decide(1,'published')
    assert search('testcivic')[0]['slug']=='shift'
    assert 'Testcivic &lt;script&gt;' in client.get('/forum').text
    members.decide(1,'withdrawn')
    assert not search('testcivic') and not members.visible('shift')
    assert not members.check_work(b'example',-1)
    assert not members.check_work(b'example',False)
    for text in ['dm me for a price','Contact abc@example.com','<script>text</script>']:
        with pytest.raises(Exception) as e:members.binding(dict(body=text,topic='shift'))
        assert e.value.status_code==422
