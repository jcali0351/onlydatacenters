"""Offline Charter intake. Never opens a database, approves a record, or follows redirects."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
from io import BytesIO
import json
import logging
import re
from pathlib import Path
import sys
from urllib.parse import urldefrag, urlsplit
from urllib.request import build_opener, Request

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
from wave7.scripts import seed_wave7 as seed

# Independent leads for broken seed citations. Never substituted for a seed source.
ALTERNATES = {
    'records-AK': 'https://law.alaska.gov/doclibrary/APRA.html',
    'records-CO': 'https://olls.info/crs/crs2026-title-24.htm',
    'records-IA': 'https://www.legis.iowa.gov/docs/code/2026/22.html',
    'records-KS': 'https://www.kslegislature.gov/b2025_26/laws/045_000_0000_chapter/045_002_0000_article/045_002_0018_section/045_002_0018_k',
    'records-TN': 'https://comptroller.tn.gov/office-functions/open-records-counsel/open-meetings/frequently-asked-questions/tennessee-public-records-act-faqs.html',
}
EXCLUDED = {'filing-mason', 'filing-wrong'}

STATE_KEYS = dict(zip(
    "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ "
    "NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(),
    ("36-12-40 40.25.110 39-121.01 25-19-105 7922.535 24-72-203 1-210 10003 119.07 50-18-71 "
     "2-71-13 74-103 140/3 5-14-3-9 22 45-218 61.880 44:32 408-A 4-203 "
     "10 15.235 13.03 25-61-5 610.023 2-6-1006 84-712 239.0107 91-A:4 47:1A-5 14-2-8 89 "
     "132-6 44-04-18 149.43 24A.5 192.324 67.901 38-2-3 30-4-30 1-27-37 10-7-503 552.221 "
     "63G-2-204 318 2.2-3704 42.56.520 29B-1-3 19.35 16-4-202").split(), strict=True))


def rows():
    for row in seed.tariffs():
        yield 'tariff', row
    for row in seed.dockets():
        yield 'docket', row
    for row in seed.regimes():
        if row['regime_kind'] == 'records' and row['slug'].removeprefix('records-') in STATE_KEYS:
            yield 'records', row


def fingerprint(row):
    return sha256(seed.canonical(row).encode()).hexdigest()


def official(url):
    parts = urlsplit(url)
    if (url not in seed.SOURCES.values() or parts.scheme != 'https' or not parts.hostname or
            parts.username is not None or parts.port is not None or any(c.isspace() for c in url)):
        raise ValueError('URL outside the approved source list')
    return urldefrag(url).url


class Body(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ignore = False
        self.tokens = []

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'template'):
            self.ignore = True

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'template'):
            self.ignore = False

    def handle_data(self, data):
        if not self.ignore:
            self.tokens.append(data)


def readable(data, page):
    """Cited PDF page ±3 and the cover, or visible HTML text. No body is retained."""
    if b'%PDF-' in data[:1024]:
        from pypdf import PdfReader
        doc = PdfReader(BytesIO(data), strict=False)
        if page > len(doc.pages):
            return '', 'missing-page'
        pages = sorted({1, *range(max(1, page-3), min(page+3, len(doc.pages))+1)})
        return '\n'.join(doc.pages[i-1].extract_text() or '' for i in pages), pages
    body = Body()
    body.feed(data.decode('utf-8', 'replace'))
    return ' '.join(body.tokens), 'html'


def signals(kind, row, text):
    """Return literal search leads, not findings of law or signals to auto-approve."""
    text = re.sub(r'\s+', ' ', re.sub('[‐‑‒–—−]', '-', text)).lower()

    def has(key):
        expr = r'\s*'.join(map(re.escape, key.lower().split()))
        return bool(re.search(r'(?<!\w)' + expr + r'(?!\w)', text))

    if kind == 'records':
        key = STATE_KEYS[row['slug'][8:]]
        return {'section_key': key, 'key_seen': has(key),
                'records_words': bool(re.search(r'\b(public|open|government|official) records?\b', text))}
    if kind == 'docket':
        return {'docket_key_seen': has(row['docket_id']), 'seed_tier': row['confidence_tier']}
    threshold = row['min_trigger']
    unit = 'MVA' if row['trigger_basis'] == 'meter_mva' else 'MW'
    long_unit = 'megawatts' if unit == 'MW' else 'megavolt-amperes'
    numbers = [f'{threshold} {unit}', f'{threshold*1000} k{unit[1:]}',
               f'{threshold*1000:,} k{unit[1:]}', f'{threshold} {long_unit}']
    when = row['effective_on']
    dates = [] if not when else [date.fromisoformat(when).strftime(fmt).replace(' 0', ' ')
                                 for fmt in ('%B %d, %Y', '%b %d, %Y', '%Y-%m-%d', '%m/%d/%Y')]
    return {'threshold_seen': any(map(has, numbers)), 'seed_basis': row['trigger_basis'],
            'effective_on': when, 'date_seen': any(map(has, dates)) if dates else None,
            'contract_words': bool(re.search(r'contract(?:ual)? (?:capacity|demand|load)', text)),
            'meter_words': bool(re.search(r'meter(?:ed)? (?:demand|power|load)', text))}


def retrieve(url, result):
    if url not in ALTERNATES.values() and url not in {urldefrag(x).url for x in seed.SOURCES.values()}:
        raise ValueError('Unlisted document')
    result['checked_at_utc'] = datetime.now(timezone.utc).isoformat(timespec='seconds')
    req = Request(url, headers={'User-Agent': 'ODC-Matrix/7A Public record citation check'})
    with build_opener(seed.NoRedirect).open(req, timeout=14) as r:
        result['http'] = r.status
        if r.status != 200:
            raise ValueError('unexpected-status')
        data = r.read(48*1024*1024 + 1)
        if len(data) > 48*1024*1024:
            raise ValueError('over-limit')
        if not data or any(s in data[:16384].lower() for s in (
                b'just a moment...', b'access denied', b'verify you are human',
                b'captcha challenge', b'page not found', b'enable javascript and cookies')):
            raise ValueError('blocked-or-empty')
        if (urlsplit(url).path.lower().endswith('.pdf') or r.headers.get_content_type() == 'application/pdf'):
            if b'%PDF-' not in data[:1024]:
                raise ValueError('expected-pdf')
        elif b'%PDF-' not in data[:1024] and r.headers.get_content_type() not in (
                'text/html', 'application/xhtml+xml', 'text/plain'):
            raise ValueError('unexpected-format')
        result.update(document_sha256=sha256(data).hexdigest(), size=len(data))
        return data


def check(batch):
    url, items = batch
    result = dict(host=urlsplit(url).hostname, http=None)
    data = None
    try:
        data = retrieve(url, result)
    except Exception as exc:
        result.update(http=getattr(exc, 'code', result['http']),
                      error=str(exc) if type(exc) is ValueError else type(exc).__name__)
    records = []
    for kind, row in items:
        rec = dict(result, kind=kind, slug=row['slug'], seed_sha256=fingerprint(row),
                   disposition='exclude' if row['slug'] in EXCLUDED else 'hold')
        if data:
            try:
                page = re.fullmatch(r'page=(\d+)', urlsplit(row['source_url']).fragment)
                text, rec['scope'] = readable(data, int(page[1]) if page else 1)
                if row['slug'] == 'or' and isinstance(rec['scope'], list):
                    # The applicability definition is on p. 10, away from the cited rate sheet.
                    extra, pages = readable(data, 10)
                    if isinstance(pages, list):
                        rec['scope'] = sorted(set(rec['scope'] + pages))
                        text += '\n' + extra
                if len(text.strip()) < 80:
                    rec['error'] = 'no-readable-text'
                else:
                    rec['signals'] = signals(kind, row, text)
            except Exception as exc:
                rec['error'] = type(exc).__name__
        records.append(rec)
    return records


def run():
    sources = defaultdict(list)
    for kind, row in rows():
        sources[official(row['source_url'])].append((kind, row))
    with ThreadPoolExecutor(max_workers=5) as pool:
        return [item for group in pool.map(check, sources.items()) for item in group]


def leads():
    candidates = []
    for kind, row in rows():
        url = ALTERNATES.get(row['slug'])
        if url:
            rec, = check((url, [(kind, row)]))
            rec.update(candidate_url=url, disposition='review-lead')
            candidates.append(rec)
    return candidates


def write_report(path, report):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    temp.replace(path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', required=True, help='Fetch public sources and replace snapshot')
    parser.parse_args()
    logging.getLogger('pypdf').setLevel(logging.ERROR)
    report = run()
    write_report(HERE / 'audit.json', report)
    write_report(HERE / 'alternates.json', leads())
    print(Counter((r['kind'], r.get('error', 'readable')) for r in report))
