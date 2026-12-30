"""Reviewed CDW US advertised prices for individual APC NetShelter SX Gen 2 racks.

Use --refresh to recheck public product pages and Schneider's US reseller list.
Only exact matches with explicit in-stock evidence enter general build totals.
"""
import argparse
from datetime import datetime, timezone
from decimal import Decimal
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
from urllib.request import urlopen

OUT = Path(__file__).resolve().parents[1] / 'data/cdw-prices.json'
DIRECTORY = 'https://www.se.com/us/en/work/support/locator/apc-online-resellers/'
BASE = 'https://www.cdw.com/product/apc-netshelter-sx-server-rack-gen-2-'
UTC = '%Y-%m-%dT%H:%M:%SZ'
# Seller item, rack units, height, width, depth (mm). All include sides.
RACKS = {
    'AR3100B2': ('7958669', 42, 1991, 600, 1070),
    'AR3107B2': ('8026389', 48, 2258, 600, 1070),
    'AR3150B2': ('8291473', 42, 1991, 750, 1070),
    'AR3300B2': ('7968226', 42, 1991, 600, 1200),
    'AR3307B2': ('8058764', 48, 2258, 600, 1200),
    'AR3350B2': ('7939887', 42, 1991, 750, 1200),
}
URLS = {part: BASE + f'{u}u-{h}h-x-{w}w-x-{d}d-mm-with-sid/{code}'
        for part, (code, u, h, w, d) in RACKS.items()}
META = dict(authorization_url=DIRECTORY, seller_vendor_id='cdw', seller_label='Verified APC reseller',
            channel_type='AUTHORIZED_DISTI', price_unit_basis='per_unit', currency_code='USD')
FACTS = '75510a4f58a75489d4439d5870c0234a1a5e7589e7ff4b2a67e815bef61505f4'


def download(url):
    if url != DIRECTORY and url not in URLS.values():
        raise ValueError('Unreviewed reseller URL')
    with urlopen(url, timeout=20) as response:
        if (response.status != 200 or response.geturl() != url
                or response.headers.get_content_type() != 'text/html'):
            raise ValueError('Review reseller destination')
        body = response.read(2_000_001)
        if len(body) > 2_000_000:
            raise ValueError('Unexpected reseller page size')
        return body.decode('utf-8')


def extract(part, page):
    code, units, height, width, depth = RACKS[part]
    clean = re.sub(r'<(script|style)\b.*?</\1>', ' ', page, flags=re.S | re.I)
    text = ' '.join(unescape(re.sub(r'<[^>]*>', ' ', clean)).split())
    model = f'APC NetShelter SX Server Rack Gen 2, {units}U, {height}H x {width}W x {depth}D mm, with Sides, Black'
    if (model not in text or re.findall(r'Mfg # (\S+) CDW # (\d+)\b', text) != [(part, code)]
            or 'Advertised Price' not in text or f"'product_id':'{code}'" not in page
            or "'login_status':'False'" not in page
            or not re.search(fr'<input data-edc="{code}"[^>]+min="1" value="1"', clean)):
        raise ValueError('Check product identity and unit for ' + part)
    # Check the displayed price against the public product data, ignoring crossed-out MSRP.
    amounts = re.findall(r"'product_price':'(\d+\.\d\d)'", page)
    selected = re.findall(r'<span class="price-type-selected"[^>]*>([^<]+)</span>', clean)
    if len(amounts) != 1 or Decimal(amounts[0]) <= 0 or set(selected) != {f'${Decimal(amounts[0]):,.2f}'}:
        raise ValueError('Check advertised price for ' + part)
    status = re.findall(r"'product_stock_status':'([^']+)'", page)
    inventory = re.findall(r'id="StickyHeaderStockStatus"[^>]+value="([^"]+)"', clean)
    if len(status) != 1 or status != inventory:
        raise ValueError('Conflicting inventory evidence for ' + part)
    return dict(outbound_url=URLS[part], seller_sku_code=code, usd_cents=int(Decimal(amounts[0]) * 100),
                stock_status=status[0])


def check_prices(prices):
    payload = json.dumps(prices, sort_keys=True, separators=(',', ':')).encode()
    if sha256(payload).hexdigest() != FACTS:
        raise ValueError('Review changes to CDW prices, inventory or products before reuse')


def refresh():
    page = download(DIRECTORY)
    if ('verified partners and retailers' not in page
            or not re.search(r'<a href="https://www\.cdw\.com/content/cdw/en/brand/apc\.html\?[^>]+title="CDW"', page)):
        raise ValueError('Recheck CDW on the US APC reseller list')
    prices = {part: extract(part, download(url)) for part, url in URLS.items()}
    check_prices(prices)
    snapshot = dict(META, verified_at_utc=datetime.now(timezone.utc).strftime(UTC), prices=prices)
    OUT.write_text(json.dumps(snapshot, indent=2) + '\n', encoding='utf-8', newline='\n')
    return len(prices)


def load(db):
    """Use only the reviewed public snapshot in a fresh offline staging projection."""
    snapshot = json.loads(OUT.read_bytes())
    prices, checked = snapshot.pop('prices'), snapshot.pop('verified_at_utc')
    stamp = datetime.strptime(checked, UTC).replace(tzinfo=timezone.utc)
    if snapshot != META or stamp > datetime.now(timezone.utc):
        raise ValueError('Unreviewed reseller snapshot')
    check_prices(prices)
    seller = db.execute("""SELECT primary_categories_json FROM hardware_vendors
        WHERE vendor_id='cdw' AND vendor_name='CDW' AND vendor_type='AUTHORIZED_DISTI'
        AND official_url='https://www.cdw.com/' AND hq_country_iso2='US'""").fetchone()
    if seller is None:
        raise ValueError('Load and verify the CDW vendor before reseller prices')
    categories = sorted(set(json.loads(seller[0])) | {'enclosure_floor'})
    entries = []
    for part, row in prices.items():
        matches = db.execute("""SELECT sku_id,rack_u_height,height_mm,width_mm,depth_mm
            FROM hardware_skus WHERE vendor_id='schneider-electric' AND category_slug='enclosure_floor'
            AND part_number=?""", (part,)).fetchall()
        if len(matches) != 1 or tuple(matches[0][1:]) != RACKS[part][1:]:
            raise ValueError('Missing, ambiguous or mismatched rack for ' + part)
        available = row['stock_status'] == 'In Stock'
        status = 'in_stock' if available else 'quote_only_oem'
        note = None if available else 'Advertised price · ' + row['stock_status']
        entries.append(('cdw-' + row['seller_sku_code'], matches[0][0], row['seller_sku_code'],
                        row['usd_cents'] / 100, status, note, row['outbound_url'], checked))
    db.execute('SAVEPOINT cdw_prices')
    try:
        db.execute("UPDATE hardware_vendors SET primary_categories_json=? WHERE vendor_id='cdw'",
                   (json.dumps(categories),))
        db.executemany("""INSERT INTO hardware_vendor_listings
            (listing_id,sku_id,seller_vendor_id,channel_type,seller_sku_code,price_low_usd,
             price_unit_basis,availability_status,contract_ref,outbound_url,verified_at_utc)
            VALUES (?,?,'cdw','AUTHORIZED_DISTI',?,?,'per_unit',?,?,?,?)""", entries)
    except BaseException:
        db.execute('ROLLBACK TO cdw_prices')
        raise
    finally:
        db.execute('RELEASE cdw_prices')
    return len(entries)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', required=True)
    parser.parse_args()
    print('Verified CDW advertised prices', refresh())
