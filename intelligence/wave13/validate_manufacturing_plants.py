"""Checks the manufacturing plant seed for duplicates and provenance.

Run from the repository root:
    python intelligence/wave13/validate_manufacturing_plants.py            # the file on its own
    python intelligence/wave13/validate_manufacturing_plants.py --online   # also re-reads every source page

Exit code 0 means no problems. The online check fetches each source once and looks for the row's
source_terms on it. A page that refuses the request, or needs a browser, is listed but is not a failure.
"""
import argparse
import datetime as dt
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

SEED = Path(__file__).resolve().parent / 'seed_manufacturing_plants.json'
SCHEMA = 'odc.manufacturing_plants.v1'

DOC_FIELDS = {'schema', 'as_of_utc', 'count', 'counts_by_category', 'counts_by_status', 'counts_by_country',
              'notes', 'gaps', 'plants'}
FIELDS = {'plant_id', 'vendor_id', 'manufacturer', 'facility_name', 'city', 'place_as_stated', 'region',
          'country_iso2', 'category_slug', 'category_basis', 'product_text', 'operating_status', 'status_as_of',
          'status_note', 'source_url', 'source_type', 'source_terms', 'verified_on'}
REQUIRED = {'plant_id', 'manufacturer', 'country_iso2', 'source_url', 'source_type', 'source_terms', 'verified_on'}
CATEGORIES = {'compute_rack', 'network_optics', 'liquid_cooling', 'power_800v_ups', 'transformer_substation',
              'generation_backup', 'enclosure_floor', 'metering_acoustics'}
STATUSES = {'operating', 'under_construction', 'planned'}
SOURCE_TYPES = {'manufacturer', 'regulatory_filing', 'certificate', 'government'}
COUNTRIES = set('AE AT AU BE BG BR CA CH CL CN CO CR CZ DE DK EE ES FI FR GB GR HK HR HU ID IE IL IN IS IT JP KR LT LU '
                'LV MA MX MY NL NO NZ PE PH PL PT RO RS SA SE SG SI SK TH TN TR TW US VN ZA'.split())

# The maker's own sites. A row may only cite its maker's sites, or an approved government office.
OFFICIAL_DOMAINS = {
    'ABB': {'abb.com'}, 'Alfa Laval': {'alfalaval.com'}, 'Baltimore Aircoil Company': {'baltimoreaircoil.com'},
    'Bloom Energy': {'bloomenergy.com'}, 'Carrier': {'carrier.com'}, 'Caterpillar': {'caterpillar.com', 'cat.com'},
    'Corning': {'corning.com'}, 'Cummins': {'cummins.com'}, 'Daikin Applied': {'daikinapplied.com'},
    'Danfoss': {'danfoss.com'}, 'Eaton': {'eaton.com'}, 'EVAPCO': {'evapco.com'},
    'Fluence': {'fluenceenergy.com'}, 'GE Vernova': {'gevernova.com'}, 'Generac': {'generac.com'},
    'HD Hyundai Electric': {'hd-hyundaielectric.com', 'hd.com'}, 'Hewlett Packard Enterprise': {'hpe.com'},
    'Hitachi Energy': {'hitachienergy.com'}, 'Hyosung Heavy Industries': {'hyosung.com'},
    'Janitza': {'janitza.com'}, 'Lenovo': {'lenovo.com'}, 'Modine (Airedale)': {'modine.com', 'airedale.com'},
    'Motivair (Schneider Electric)': {'se.com', 'motivaircorp.com'}, 'Munters': {'munters.com'},
    'nVent': {'nvent.com'}, 'Omterra (formerly Siemens Energy)': {'siemens-energy.com', 'omterra.com'},
    'Panduit': {'panduit.com'}, 'Prolec GE': {'prolec.energy', 'gevernova.com'}, 'Rehlko': {'rehlko.com'},
    'Rittal': {'rittal.com'}, 'Rolls-Royce (mtu)': {'rolls-royce.com', 'mtu-solutions.com'},
    'Schneider Electric': {'se.com'}, 'SEL': {'selinc.com'}, 'Siemens': {'siemens.com'},
    'Solar Turbines (Caterpillar)': {'caterpillar.com', 'solarturbines.com'}, 'STULZ': {'stulz.com'},
    'Supermicro': {'supermicro.com'}, 'Tesla': {'tesla.com'}, 'Trane Technologies': {'trane.com', 'tranetechnologies.com'},
    'Vertiv': {'vertiv.com'}, 'Virginia Transformer': {'vatransformer.com'}, 'Wistron': {'wistron.com'},
}
GOVERNMENT_DOMAINS = {'oevforbusiness.org'}  # Tallahassee-Leon County Office of Economic Vitality
# Brands that share an owner, so one plant could be listed under either name.
SAME_GROUP = {'Motivair (Schneider Electric)': 'Schneider Electric', 'Solar Turbines (Caterpillar)': 'Caterpillar',
              'Prolec GE': 'GE Vernova'}
NEEDS_BROWSER = {'selinc.com'}  # these pages show their text only after scripts run

SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
UTC = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z')
DATE = re.compile(r'\d{4}(?:-\d{2}(?:-\d{2})?)?')
PRICE = re.compile(r'[$€£¥]|\b(?:USD|EUR|price[sd]?|cost)\b', re.I)
MAX_TERM = 110  # terms are short match strings, not quotations


def plain(text):
    """Lower case letters and digits only, without accents: 'Kutná Hora' and 'KUTNA HORA' compare equal."""
    text = text.replace('ł', 'l').replace('Ł', 'L').replace('ø', 'o').replace('Ø', 'O')
    text = unicodedata.normalize('NFKD', text)
    return re.sub(r'[^a-z0-9]', '', text.encode('ascii', 'ignore').decode().lower())


def on_domain(host, domains):
    return any(host == d or host.endswith('.' + d) for d in domains)


def real_date(text):
    """True for a real YYYY, YYYY-MM or YYYY-MM-DD."""
    if not isinstance(text, str) or not DATE.fullmatch(text):
        return False
    try:
        dt.date.fromisoformat((text + '-01-01')[:10])
        return True
    except ValueError:
        return False


def row_problems(row, today):
    if set(row) != FIELDS:
        yield f'fields differ: {sorted(set(row) ^ FIELDS)}'
        return
    for name, value in row.items():
        if value is None:
            if name in REQUIRED:
                yield f'{name} is required'
        elif name == 'source_terms':
            if not (isinstance(value, list) and value and all(isinstance(t, str) and t.strip() for t in value)):
                yield 'source_terms must be a list of text found on the source page'
                return
        elif not isinstance(value, str) or not value.strip() or value != value.strip():
            yield f'{name} must be text or null, not {value!r}'
    if any(row[name] is None for name in REQUIRED):
        return

    if not SLUG.fullmatch(row['plant_id']):
        yield 'plant_id is not a slug'
    if row['country_iso2'] not in COUNTRIES:
        yield f"unknown country {row['country_iso2']}"
    if row['category_slug'] not in CATEGORIES | {None}:
        yield f"unknown category {row['category_slug']}"
    if row['operating_status'] not in STATUSES | {None}:
        yield f"unknown status {row['operating_status']}"
    if row['source_type'] not in SOURCE_TYPES:
        yield f"unknown source type {row['source_type']}"

    # A category is either read from the plant's own text or taken from the maker's line, and says which.
    if (row['category_slug'] is None) != (row['category_basis'] is None):
        yield 'category_slug and category_basis must both be set or both be null'
    if row['category_basis'] not in {None, 'plant', 'company'}:
        yield f"unknown category basis {row['category_basis']}"
    if row['category_basis'] == 'plant' and row['product_text'] is None:
        yield 'a category read from the plant needs product_text'

    # Unknown or future states must be explained.
    if row['operating_status'] != 'operating' and row['operating_status'] != 'under_construction' \
            and row['status_note'] is None:
        yield 'a planned or unconfirmed plant needs a status_note'
    if row['city'] is None and row['place_as_stated'] is None:
        yield 'a row without a city needs place_as_stated'

    # Provenance: an https page on the maker's own site, read on a real date, that names the place.
    url = urlsplit(row['source_url'])
    host = (url.hostname or '').lower()
    if url.scheme != 'https' or not host or url.username or url.port:
        yield 'source_url must be a plain https address'
    allowed = GOVERNMENT_DOMAINS if row['source_type'] == 'government' else OFFICIAL_DOMAINS.get(row['manufacturer'], set())
    if not on_domain(host, allowed):
        yield f"{host} is not an approved primary source for {row['manufacturer']}"
    if not (real_date(row['verified_on']) and len(row['verified_on']) == 10):
        yield 'verified_on must be YYYY-MM-DD'
    elif row['verified_on'] > today:
        yield 'verified_on is in the future'
    if row['status_as_of'] is not None:
        if not real_date(row['status_as_of']):
            yield 'status_as_of must be YYYY, YYYY-MM or YYYY-MM-DD'
        elif row['status_as_of'] > row['verified_on']:
            yield 'status_as_of is later than verified_on'
    if any(len(t) > MAX_TERM for t in row['source_terms']):
        yield f'source_terms must stay under {MAX_TERM} characters'
    place = plain(row['city'] or row['place_as_stated'] or '')
    if not place or not any(place in plain(t) for t in row['source_terms']):
        yield 'no source term names the place'

    for name in ('manufacturer', 'facility_name', 'product_text', 'status_note', 'city', 'region', 'place_as_stated'):
        if row[name] and PRICE.search(row[name]):
            yield f'{name} holds a price'


def duplicate_problems(rows):
    for plant_id, n in Counter(r['plant_id'] for r in rows).items():
        if n > 1:
            yield f'{plant_id}: plant_id used {n} times'
    seen_name, seen_role = {}, {}
    for r in rows:
        maker = SAME_GROUP.get(r['manufacturer'], r['manufacturer'])
        spot = (plain(maker), r['country_iso2'], plain(r['city'] or r['place_as_stated'] or ''))
        name = spot + (plain(r['facility_name'] or ''),)
        role = spot + (plain(r['product_text'] or ''), r['operating_status'])
        for seen, key, what in ((seen_name, name, 'facility name'), (seen_role, role, 'product and status')):
            if key in seen:
                yield f"{r['plant_id']}: same maker, place and {what} as {seen[key]}"
            seen.setdefault(key, r['plant_id'])


def tally(rows, field, empty):
    return dict(sorted(Counter(r[field] or empty for r in rows).items()))


def problems(doc, today=None):
    """Every problem in the seed document, as plain sentences. An empty list means it passes."""
    today = today or dt.datetime.now(dt.timezone.utc).date().isoformat()
    if set(doc) != DOC_FIELDS:
        return [f'document fields differ: {sorted(set(doc) ^ DOC_FIELDS)}']
    found = []
    if doc['schema'] != SCHEMA:
        found.append('unknown schema')
    if not UTC.fullmatch(doc['as_of_utc']):
        found.append('as_of_utc must be UTC')
    rows = doc['plants']
    bad = [f"{r.get('plant_id')}: {p}" for r in rows for p in row_problems(r, today)]
    found += bad
    if any('fields differ' in p or 'must be' in p or 'is required' in p for p in bad):
        return found  # the comparisons below need well-formed rows
    found += duplicate_problems(rows)
    if doc['count'] != len(rows):
        found.append('count does not match the rows')
    for name, field, empty in (('counts_by_category', 'category_slug', 'not_stated'),
                               ('counts_by_status', 'operating_status', 'not_confirmed'),
                               ('counts_by_country', 'country_iso2', 'not_stated')):
        if doc[name] != tally(rows, field, empty):
            found.append(f'{name} does not match the rows')
    if [r['plant_id'] for r in rows] != sorted(r['plant_id'] for r in rows):
        found.append('rows are not in plant_id order')
    return found


def page_text(url):
    """The readable text of a page or PDF, or a reason it could not be read."""
    if on_domain(urlsplit(url).hostname, NEEDS_BROWSER):
        return None, 'needs a browser'
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; mapcheck/1.0)',
                                                   'Accept-Language': 'en'})
    try:
        with urllib.request.urlopen(request, timeout=40) as reply:
            body = reply.read(60_000_000)
    except Exception as error:  # any refusal or timeout means "not read", never "wrong"
        return None, getattr(error, 'code', None) or type(error).__name__
    if body[:5] == b'%PDF-':
        if not shutil.which('pdftotext'):
            return None, 'PDF, and pdftotext is not installed'
        with tempfile.TemporaryDirectory() as folder:
            pdf = Path(folder) / 'source.pdf'
            pdf.write_bytes(body)
            subprocess.run(['pdftotext', '-raw', str(pdf), str(pdf.with_suffix('.txt'))], check=False, capture_output=True)
            text = pdf.with_suffix('.txt')
            return (text.read_text(encoding='utf-8', errors='replace'), None) if text.exists() else (None, 'unreadable PDF')
    text = re.sub(r'(?is)<(script|style|noscript)\b.*?</\1>', ' ', body.decode('utf-8', errors='replace'))
    return html.unescape(re.sub(r'<[^>]+>', ' ', text)), None


def online_problems(rows):
    urls = sorted({r['source_url'] for r in rows})
    with ThreadPoolExecutor(12) as pool:
        pages = dict(zip(urls, pool.map(page_text, urls)))
    missing, unread = [], {}
    for r in rows:
        text, reason = pages[r['source_url']]
        if text is None:
            unread[r['source_url']] = reason
            continue
        page = plain(text)
        missing += [f"{r['plant_id']}: not on the page: {t}" for t in r['source_terms'] if plain(t) not in page]
    return missing, unread, len(urls)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--online', action='store_true', help='re-read every source page')
    parser.add_argument('--file', type=Path, default=SEED)
    args = parser.parse_args()
    doc = json.loads(args.file.read_text(encoding='utf-8'))
    found = problems(doc)
    print(f"{doc['count']} plants, {len(found)} problems in the file")
    if args.online:
        missing, unread, total = online_problems(doc['plants'])
        print(f'{total - len(unread)} of {total} source pages re-read, {len(missing)} terms missing')
        for url, reason in unread.items():
            print(f'  not read ({reason}): {url}')
        found += missing
    for line in found:
        print('  ' + line)
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main())
