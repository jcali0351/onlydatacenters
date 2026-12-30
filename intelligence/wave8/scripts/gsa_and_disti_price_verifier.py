"""Offline verification of eligible-buyer prices. Never fetch sources at request time.

Run with --refresh after reviewing the state contract and supplier page. A new PDF
requires a fresh review of the column mapping and scope before updating its hash.
The migration uses GSA_PUBLIC_CONTRACT for all public schedules. This is Texas DIR.
"""
from datetime import datetime, timezone
from decimal import Decimal
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

DATA = Path(__file__).resolve().parents[1] / 'data'
OUT = DATA / 'texas-dir-6121.json'
SOURCE = 'https://www.ingramt.com/media/Arista_DIR_Pricing_March2026.pdf'
CONTRACT = 'https://dir.texas.gov/contracts/dir-cpo-6121'
SELLER = 'https://www.ingramt.com/dir-cpo-6121'
DIGEST = 'e9ec56cf756640ced84f65016e2e320f9568221a4d86fdb6f2d57ade914745c5'
REF = 'Texas DIR-CPO-6121 · Eligible buyers only · Scope of work required'
COUNT = 116
FACTS = 'a9e7ab9e478a0a6588e5a504deb2efdd1cd327091a393c0a24e52c879d4413e9'
AMOUNTS = re.compile(r'\$([\d,]+)\s*\$([\d,]+\.\d\d)\s*$')


def download(url):
    if url not in {CONTRACT, SOURCE, SELLER}:
        raise ValueError('Unreviewed source')
    with urlopen(Request(url, headers={'User-Agent': 'ODC Matrix schedule review'}), timeout=30) as r:
        if r.status != 200 or r.geturl() != url:
            raise ValueError('Review the new destination first')
        return r.read(4_000_000)


def extract(pages, parts):
    found = {}
    for page, text in enumerate(pages, 1):
        if page == 1 and not all(label in text for label in (
                'DIR-CPO-6121', 'requires scope of work', 'USD Global List Price DIR Price')):
            raise ValueError('Schedule layout changed')
        for line in text.splitlines():
            fields = line.split()
            if not fields or fields[0] not in parts:
                continue
            part = fields[0]
            amounts = AMOUNTS.search(line)
            if not amounts or part in found:
                raise ValueError('Ambiguous offer for ' + part)
            retail, price = [Decimal(x.replace(',', '')) for x in amounts.groups()]
            if not 0 < price <= retail:
                raise ValueError('Check price columns')
            found[part] = {'page': page, 'usd_cents': int(price * 100)}
    return found


def refresh():
    from pypdf import PdfReader
    agency = download(CONTRACT).lower()
    supplier = download(SELLER).lower()
    if not (b'ingram technologies' in agency and b'arista' in agency and
            b'dir-cpo-6121' in supplier and b'arista_dir_pricing_march2026.pdf' in supplier):
        raise ValueError('Review contract scope and seller')
    pdf = download(SOURCE)
    if sha256(pdf).hexdigest() != DIGEST:
        raise ValueError('Recheck revised schedule before import')
    parts = {row[0] for row in json.loads((DATA / 'arista.json').read_bytes())}
    prices = extract((p.extract_text() for p in PdfReader(BytesIO(pdf)).pages), parts)
    if len(prices) != COUNT or sha256(json.dumps(prices,sort_keys=True,separators=(',',':')).encode()).hexdigest() != FACTS:
        raise ValueError('Match count changed')
    snapshot = dict(source_url=SOURCE, sha256=DIGEST, contract=CONTRACT, seller=SELLER,
                    verified_at_utc=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                    prices=prices)
    temp = OUT.with_suffix('.tmp')
    temp.write_text(json.dumps(snapshot, indent=2, sort_keys=True)+'\n', encoding='utf-8', newline='\n')
    temp.replace(OUT)
    return len(prices)


def load(db):
    """Add exact matches on a clean projection. Schedule prices never become street offers."""
    data = json.loads(OUT.read_bytes())
    if sha256(json.dumps(data['prices'],sort_keys=True,separators=(',',':')).encode()).hexdigest() != FACTS:
        raise ValueError('Review changed contract amounts or locators')
    if (data['source_url'], data['sha256'], data['contract'], data['seller'], len(data['prices'])) != (
            SOURCE, DIGEST, CONTRACT, SELLER, COUNT):
        raise ValueError('Unreviewed schedule')
    checked = data['verified_at_utc']
    datetime.strptime(checked, '%Y-%m-%dT%H:%M:%SZ')
    entries = []
    for part, row in data['prices'].items():
        matches = db.execute("SELECT sku_id FROM hardware_skus WHERE vendor_id='arista' AND part_number=?",
                             (part,)).fetchall()
        cents, page = row['usd_cents'], row['page']
        if len(matches) != 1 or type(cents) != int or cents <= 0 or type(page) != int or not 1 <= page <= 33:
            raise ValueError('Unmatched contract row')
        sku = matches[0][0]
        entries.append(('dir-6121-' + sku, sku, part, cents / 100, REF, SOURCE + '#page=' + str(page), checked))
    db.execute('SAVEPOINT texas_dir')
    try:
        db.execute("""INSERT INTO hardware_vendors (vendor_id,vendor_name,vendor_type,hq_country_iso2,
            primary_categories_json,official_url,datasheet_hub_url,summary_public,summary_engineer,verified_at_utc)
            VALUES ('ingram-technologies','Ingram Technologies, LLC','PUBLIC_CONTRACT','US',
            '["network_optics"]',?,?,?,?,?)""", (SELLER, CONTRACT, REF, REF, checked))
        db.executemany("""INSERT INTO hardware_vendor_listings
            (listing_id,sku_id,seller_vendor_id,channel_type,seller_sku_code,price_low_usd,
             price_unit_basis,availability_status,contract_ref,outbound_url,verified_at_utc)
            VALUES (?,?,'ingram-technologies','GSA_PUBLIC_CONTRACT',?,?,'per_unit','quote_only_oem',?,?,?)""",
            entries)
    except BaseException:
        db.execute('ROLLBACK TO texas_dir')
        raise
    finally:
        db.execute('RELEASE texas_dir')
    return len(entries)


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', required=True)
    parser.parse_args()
    print('Verified contract prices', refresh())
