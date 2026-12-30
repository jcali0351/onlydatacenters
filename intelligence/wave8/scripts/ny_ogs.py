"""New York OGS PM21040, Lot 2. Run --refresh after reviewing the state schedule.

The database groups state schedules under GSA_PUBLIC_CONTRACT. These are
restricted NYS net prices, never GSA Advantage or general checkout prices.
"""
from datetime import date, datetime, timezone
from decimal import Decimal
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen
from xml.etree import ElementTree
from zipfile import ZipFile

DATA = Path(__file__).resolve().parents[1] / 'data'
OUT = DATA / 'ny-ogs-21040.json'
AWARD = 'https://online.ogs.ny.gov/purchase/snt/awardnotes/7360022802ra.pdf'
DIRECTORY = 'https://ogs.ny.gov/node/65091'
SOURCE = ('https://comet.ogs.ny.gov/_entity/sharepointdocumentlocation/'
          'a7244e1a-297d-ec11-b820-0003ff033e97/d78574f9-20c3-4dcc-8d8d-85cf5b7ac141'
          '?file=Arista%20Networks,%20Inc._Appendix%20E.xlsx')
DIGEST = 'd4e8493e5629bf63cfd8c5fc35e8ceb893efe69342e58e4cdefde1959feaa15d'
PRICES_DIGEST = '60fdc9e4ee17e19dc0cc3f9330e77796595fb5104415e8d3d21da1b50ca99c40'
REF = 'NY OGS PM21040 · Eligible buyers only · Appendix E'
START, END = date(2015, 11, 30), date(2030, 11, 29)
COUNT = 206
UTC = '%Y-%m-%dT%H:%M:%SZ'
META = dict(source_url=SOURCE, sha256=DIGEST, directory=DIRECTORY, award=AWARD,
            contract='PM21040', valid_through=END.isoformat(), worksheet='Appendix E',
            price_column='N', price_unit_basis='per_unit', currency='USD')
HEADERS = {'D': 'Manufacturer Part Number (SKU)', 'E': 'Lot Information',
           'F': 'Bundled Part Number?Yes/No', 'H': 'Unit of Measure',
           'I': 'Units Per Unit of Measure', 'J': 'List Price ($)', 'N': 'Net NYS Contract Price ($)'}


def download(url):
    if url not in (AWARD, DIRECTORY, SOURCE):
        raise ValueError('Unreviewed OGS endpoint')
    with urlopen(Request(url, headers={'User-Agent': 'ODC Matrix schedule review'}), timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError('Review OGS destination')
        return response.read(4_000_000)


def worksheet(blob):
    # Only parse the reviewed XLSX bytes. Sparse cells must retain their column letters.
    if sha256(blob).hexdigest() != DIGEST:
        raise ValueError('Review the revised Appendix E before importing')
    with ZipFile(BytesIO(blob)) as book:
        sheets = ElementTree.fromstring(book.read('xl/workbook.xml')).findall('.//{*}sheet')
        if [s.get('name') for s in sheets] != ['Appendix E']:
            raise ValueError('Unexpected worksheet')
        strings = [''.join(s.itertext()) for s in ElementTree.fromstring(book.read('xl/sharedStrings.xml'))]
        for row in ElementTree.fromstring(book.read('xl/worksheets/sheet1.xml')).findall('.//{*}row'):
            cells = {}
            for cell in row.findall('{*}c'):
                column = cell.attrib['r'].rstrip('0123456789')
                value = cell.findtext('{*}v') or ''
                cells[column] = strings[int(value)] if cell.get('t') == 's' else value
            yield int(row.attrib['r']), cells


def extract(rows, parts):
    rows = iter(rows)
    number, first = next(rows, (0, {}))
    if number != 1 or any(first.get(key) != label for key, label in HEADERS.items()):
        raise ValueError('OGS price columns changed')
    prices = {}
    for number, row in rows:
        part = row.get('D')
        if part not in parts:
            continue
        if part in prices or tuple(row.get(k) for k in 'EFHI') != ('Lot 2 Hardware', 'No', 'Each', '1'):
            raise ValueError('Ambiguous part or unit for ' + part)
        if not all(re.fullmatch(r'[0-9]+(?:\.[0-9]{1,2})?', row.get(k, '')) for k in 'JN'):
            raise ValueError('Missing or invalid amount for ' + part)
        net = Decimal(row['N'])
        if not 0 < net <= Decimal(row['J']):
            raise ValueError('Check net contract price for ' + part)
        prices[part] = dict(row=number, usd_cents=int(net * 100))
    return prices


def check_prices(prices):
    payload = json.dumps(prices, sort_keys=True, separators=(',', ':')).encode()
    if len(prices) != COUNT or sha256(payload).hexdigest() != PRICES_DIGEST:
        raise ValueError('Recheck Appendix E matches and net amounts')


def refresh():
    from pypdf import PdfReader
    directory = download(DIRECTORY).decode()
    contractor = next((line for line in directory.split('</tr>') if '<td>PM21040</td>' in line), '')
    if 'Arista Networks, Inc.' not in contractor or f'href="{SOURCE}"' not in contractor:
        raise ValueError('Recheck Arista contractor page')
    notice = PdfReader(BytesIO(download(AWARD)))
    text = ' '.join(' '.join(p.extract_text().split()) for p in notice.pages[:5])
    if ('Award Number: 22802' not in text or 'November 30, 2015 to November 29, 2030' not in text
            or not re.search(r'PM21040 1 Software 2 Hardware .{0,70}Arista Networks?, Inc', text)):
        raise ValueError('Recheck the hardware award and term')
    parts = {r[0] for r in json.loads((DATA / 'arista.json').read_bytes())}
    prices = extract(worksheet(download(SOURCE)), parts)
    check_prices(prices)
    now = datetime.now(timezone.utc)
    if not START <= now.date() <= END:
        raise ValueError('Outside the award term')
    snapshot = dict(META, verified_at_utc=now.strftime(UTC), prices=prices)
    OUT.write_text(json.dumps(snapshot, sort_keys=True, indent=2) + '\n', encoding='utf-8', newline='\n')
    return len(prices)


def load(db):
    """Load the reviewed snapshot offline. Never make restricted prices comparable."""
    now = datetime.now(timezone.utc)
    if not START <= now.date() <= END:
        return 0
    snapshot = json.loads(OUT.read_bytes())
    prices = snapshot.pop('prices')
    checked = snapshot.pop('verified_at_utc')
    stamp = datetime.strptime(checked, UTC).replace(tzinfo=timezone.utc)
    if snapshot != META or stamp > now or stamp.date() < START:
        raise ValueError('Unreviewed OGS snapshot')
    check_prices(prices)
    entries = []
    for part, row in prices.items():
        matches = db.execute("""SELECT s.sku_id FROM hardware_skus s
            JOIN hardware_vendors v USING(vendor_id) WHERE v.vendor_id='arista'
            AND v.vendor_name='Arista' AND s.part_number=?""", (part,)).fetchall()
        if len(matches) != 1:
            raise ValueError('Missing or ambiguous Arista SKU for ' + part)
        sku = matches[0][0]
        entries.append(('ny-ogs-21040-' + sku, sku, part, row['usd_cents'] / 100,
                        f"{REF} · N{row['row']}", SOURCE, checked))
    db.execute('SAVEPOINT ny_ogs')
    try:
        db.executemany("""INSERT INTO hardware_vendor_listings
            (listing_id,sku_id,seller_vendor_id,channel_type,seller_sku_code,price_low_usd,
             price_unit_basis,availability_status,contract_ref,outbound_url,verified_at_utc)
            VALUES (?,?,'arista','GSA_PUBLIC_CONTRACT',?,?,'per_unit','quote_only_oem',?,?,?)""",
            entries)
    except BaseException:
        db.execute('ROLLBACK TO ny_ogs')
        raise
    finally:
        db.execute('RELEASE ny_ogs')
    return len(entries)


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', required=True)
    parser.parse_args()
    print('Verified NYS contract prices', refresh())
