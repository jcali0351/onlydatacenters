"""Offline regression gates. These tests never fetch a primary document or open a live database."""
from collections import Counter
from datetime import datetime
from email.message import Message
import io
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit
from unittest.mock import patch

import pytest

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
from wave11.charter import audit, draft_probe as probe
from wave7.routers import public_records as records


def test_each_snapshot_entry_bound_to_current_seed():
    snapshot = json.loads((HERE/'audit.json').read_text(encoding='utf8'))
    expected = {(kind, row['slug']): row for kind, row in audit.rows()}
    assert Counter(row['kind'] for row in snapshot) == {'tariff': 18, 'docket': 11, 'records': 50}
    assert len(snapshot) == len(expected)
    for rec in snapshot:
        row = expected.pop((rec['kind'], rec['slug']))
        assert audit.fingerprint(row) == rec['seed_sha256']
        assert rec['host'] == urlsplit(audit.official(row['source_url'])).hostname
        assert datetime.fromisoformat(rec['checked_at_utc']).utcoffset().total_seconds() == 0
        assert rec['disposition'] == ('exclude' if row['slug'] in audit.EXCLUDED else 'hold')
        if rec.get('signals'):
            assert rec['http'] == 200 and 'error' not in rec
            assert re.fullmatch(r'[a-f0-9]{64}', rec['document_sha256']) and rec['size'] > 0
        else:
            assert rec['error']
        if rec['kind'] == 'records':
            assert audit.STATE_KEYS[row['slug'][8:]] in row['citation']
    assert not expected


def test_new_citations_are_separate_review_leads():
    leads = json.loads((HERE/'alternates.json').read_text(encoding='utf8'))
    assert {r['slug']: r['candidate_url'] for r in leads} == audit.ALTERNATES
    assert all(r['disposition'] == 'review-lead' for r in leads)
    assert set(audit.ALTERNATES.values()).isdisjoint(audit.seed.SOURCES.values())


@pytest.mark.parametrize('url', ['http://example.org', 'https://example.org/unknown', 'file:///tmp/private'])
def test_no_arbitrary_url_fetch(url):
    with patch.object(audit, 'build_opener') as opener:
        with pytest.raises(ValueError):
            audit.official(url)
        with pytest.raises(ValueError):
            audit.retrieve(url, {})
        opener.assert_not_called()


@pytest.mark.parametrize('response,reason', [(b'', 'blocked-or-empty'), (b'Access denied', 'blocked-or-empty'),
                                             (b'<html>Document unavailable</html>', 'expected-pdf')])
def test_false_positive_http_200_is_never_evidence(response, reason):
    stream = io.BytesIO(response)
    stream.status = 200
    stream.headers = Message()
    row = next(row for kind, row in audit.rows() if row['slug'] == 'va')
    with patch.object(audit, 'build_opener') as opener:
        opener.return_value.open.return_value = stream
        checked, = audit.check((audit.official(row['source_url']), [('tariff', row)]))
        assert checked['error'] == reason and checked['disposition'] == 'hold'
        assert 'signals' not in checked and 'document_sha256' not in checked


def test_drafts_do_not_register_http_generator():
    assert not any('foia/generate' in route.path for route in records.public_router.routes)
    with probe.study() as db:
        cases = list(probe.cases(db))
        assert len(cases) == 253
        assert len({row['code'] for row in cases}) == 53
        assert all(all(val in row['expected'] for val in probe.FIELDS.values()) for row in cases)
        pages, _ = probe.fixtures()
        assert all(probe.legal_math.NOTICE.encode() in html for html in pages.values())
        assert all(b'probe-office' not in html for html in pages.values())


def test_held_document_boundary():
    with probe.study() as db:
        rows = records.documents(records.FILES)['rows']
        slugs = {row['slug'] for row in rows}
        assert slugs == {'filing-ok', 'filing-ble', 'filing-la', 'filing-tx', 'filing-ferc', 'filing-report'}
        assert not any(row['parent_operator'] for row in rows)
        assert next(row for row in rows if row['slug']=='filing-la')['confidence_tier'] == 'unverified_applicant'
        assert {row['slug'] for row in records.documents(records.LETTERS)['projects']} == slugs
        db.execute("UPDATE entity_docket_links SET source_url='https://example.org/not-a-filing' WHERE slug='filing-ok'")
        db.execute("UPDATE entity_docket_links SET docket_id='unrelated' WHERE slug='filing-ble'")
        assert not any(row['slug'] in ('filing-ok','filing-ble') for row in records.filing_rows())
        assert not any('filing-ok' in link or 'filing-ble' in link for _, link in records.index())


def test_classroom_sources_remain_separate(monkeypatch, tmp_path):
    from wave7.scripts import public_lessons
    path = tmp_path/'test.lessons'
    public_lessons.build(path)
    monkeypatch.setenv('ODC_PUBLIC_LESSONS', str(path))
    assert {r['slug'] for r in records.filing_rows()} == {'filing-pjm', 'filing-interconnection'}
    assert not any('/legal/dockets' in link or '/legal/foia' in link for _, link in records.index())
