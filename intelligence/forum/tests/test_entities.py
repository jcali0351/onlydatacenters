"""Isolated renderer and rejection tests. No credentials or forum store are used."""
from contextlib import contextmanager
from hashlib import sha256
from html import escape
from pathlib import Path
import sqlite3
import sys
import threading

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from forum.build_entities import build
from forum.routers.wave8_forum import card, router, search
from forum.services import boundary, entities, members


@pytest.fixture(autouse=True)
def isolated(monkeypatch):
    monkeypatch.delenv('ODC_FORUM_DB', raising=False)
    monkeypatch.delenv('ODC_FORUM_TEST', raising=False)
    monkeypatch.setattr(boundary, 'BUDGET', boundary.OrderedDict())


@pytest.fixture
def client():
    app = FastAPI()
    app.include_router(router)
    with TestClient(app, headers={'origin':members.identity()[1]}) as app_client:
        yield app_client


@pytest.fixture
def challenges(monkeypatch):
    # Only the single-use challenge schema exists. There is no member or reply table.
    lock = threading.Lock()
    db = sqlite3.connect(':memory:', check_same_thread=False)
    db.row_factory = sqlite3.Row
    db.execute('CREATE TABLE challenges(token TEXT PRIMARY KEY, value BLOB, mode TEXT, binding TEXT, expires INTEGER)')

    @contextmanager
    def isolated_database(write=False):
        assert write is True
        with lock, db:
            db.execute('BEGIN IMMEDIATE')
            yield db

    monkeypatch.setattr(members, 'enabled', lambda: True)
    monkeypatch.setattr(members, 'database', isolated_database)
    yield db
    db.close()


def test_index_contains_only_released_sources():
    assert build() == {kind:entities.PUBLIC[kind] for kind in ('sku','facility')}
    assert 'coolit-chx2000' not in entities.PUBLIC['sku']
    assert set(entities.PUBLIC['sim']) == {'800v-sst','scale-across','frontier-arbitrage'}


def test_tariff_labels_require_a_released_entry(monkeypatch):
    assert not entities.PUBLIC['tariff']
    assert entities.render('[[tariff:va]]') == '[[tariff:va]]'
    monkeypatch.setitem(entities.PUBLIC, 'tariff', {'example': 'Test A & B'})
    assert entities.render('[[tariff:example]]') == (
        '<a class="forum-entity" href="/legal/tariffs#utility=example">Test A &amp; B</a>')
    assert entities.render('[[tariff:example&it_mw=1]]') == '[[tariff:example&amp;it_mw=1]]'


def test_editorial_and_public_only(client, monkeypatch):
    page = client.get('/forum')
    assert page.status_code == 200
    for href in ('/tech/hardware/vertiv-xdu-1350','/intel/globe?id=meta-hyperion','/sim/800v-sst'):
        assert f'class="forum-entity" href="{href}"' in page.text
    text = 'See [[sku:ubiquiti-usp-pdu-pro]] & [[sim:scale-across]]. [[tariff:abc]] <script>no()</script>'
    entry = dict(body=text, posted='2026-01-01', handle='Sample <b>', digest='literal')
    monkeypatch.setattr(members, 'visible', lambda slug: [entry] if slug=='shift' else [])
    rendered = client.get('/forum/careers-trades').text
    assert 'href="/tech/hardware/ubiquiti-usp-pdu-pro"' in rendered
    assert 'href="/sim/scale-across"' in rendered
    assert '&amp;' in rendered and '[[tariff:abc]]' in rendered
    assert '<script>no()' not in rendered and '&lt;script&gt;no()&lt;/script&gt;' in rendered
    assert 'Sample &lt;b&gt;' in rendered
    data = client.get('/api/v1/forum/topics').json()['topics']
    assert next(t for t in data if t['slug']=='shift')['replies'][0]['body'] == text
    monkeypatch.setattr(members, 'visible', lambda slug: [])
    assert 'ubiquiti-usp-pdu-pro' not in client.get('/forum/careers-trades').text


@pytest.mark.parametrize('raw', [
    '[[tariff:rm26-4]]', '[[sim:grid-cascade]]', '[[sku:unknown]]', '[[facility:unknown]]',
    '[[sku:../../../etc]]', '[[sim:800v-sst?x=1]]', '[[sku:foo" onclick="alert(1)]]',
    '[[[sim:800v-sst]]]', '[[sim:800v-sst]]]', '[[sku:vertiv-xdu-1350',
    '[[sim:javascript:abc]]', '<a href="https://example.org">bad</a>', '[[sku:coolit-chx2000]]'
])
def test_unsupported_text_is_literal(raw):
    assert entities.render(raw) == escape(raw)


def test_labels_are_escaped_and_prompt_digest_keeps_source(monkeypatch):
    monkeypatch.setitem(entities.PUBLIC['sku'], 'fixture', '<unsafe & "quoted">')
    row = dict(search()[0], prompt='Study [[sku:fixture]] & [[facility:meta-hyperion]]')
    original = row.copy()
    html = card(row)
    assert '&lt;unsafe &amp; &quot;quoted&quot;&gt;' in html
    assert '<unsafe' not in html and row == original


def test_known_long_ids_preserve_binding_and_personal_data_filter():
    key = next(k for k in entities.PUBLIC['facility'] if k[1:].isdigit() and len(k)>10)
    raw = f'Check this point [[facility:{key}]]'
    assert members.binding(dict(topic='sag', body=raw)) == sha256(('sag\n'+raw).encode()).hexdigest()
    for text in [raw+' 555 123 4567', raw+' me@example.org', 'Visit [[facility:unknown1234567890]]']:
        with pytest.raises(HTTPException) as exc:
            members.binding(dict(topic='sag', body=text))
        assert exc.value.status_code == 422


def test_markup_rejected_before_issuance(client, challenges):
    for text in ('<script>not allowed</script>', 'A label [[sku:abc]] <b>markup</b>'):
        result = client.post('/api/v1/forum/options', json=dict(mode='reply',topic='sag',body=text))
        assert result.status_code == 422
    assert challenges.execute('SELECT COUNT(*) FROM challenges').fetchone()[0] == 0


def test_invalid_proof_consumes_challenge_and_replay_is_rejected(client, challenges):
    draft = dict(mode='reply',topic='sag',body='Read the example in [[sim:800v-sst]].')
    result = client.post('/api/v1/forum/options', json=draft)
    assert result.status_code == 200
    token = result.json()['token']
    invalid = dict(draft, token=token, nonce=-1, credential={})
    first = client.post('/api/v1/forum/post', json=invalid)
    assert first.status_code == 403 and first.json()['detail']=='Invalid work token.'
    assert challenges.execute('SELECT COUNT(*) FROM challenges').fetchone()[0] == 0
    replay = client.post('/api/v1/forum/post', json=invalid)
    assert replay.status_code == 403 and replay.json()['detail']=='Request a new challenge.'
