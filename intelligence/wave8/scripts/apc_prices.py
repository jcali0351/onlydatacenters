"""Offline APC US public-sector list references. No checkout or inventory claim."""
from datetime import datetime, timezone
from decimal import Decimal
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'wave8/data'
OUT = DATA / 'apc-public-sector.json'
SOURCE = 'https://download.se.com/files?p_Doc_Ref=998-21937800_GMA-US&p_enDocType=Brochure'
LANDING = 'https://www.se.com/us/en/download/document/998-21937800_GMA-US/'
DIGEST = '1af9ec72ffb71ab3a19a770b1732ba69dbbbb2b138831f1303baa8c5b9e49fa1'
REF = 'APC US public-sector list · June 8, 2026 · Confirm eligibility and pricing'
COUNT = 120
FACTS = '243e58660098614da8c364f5377cee4ee51c32ae60eb65f932b3f7cef78379ce'


def parts():
    keys = {row[0] for row in json.loads((DATA/'netshelter.json').read_bytes())}
    for path in ('seed_balance_of_plant_skus.json','extensions/ups.json'):
        rows = json.loads((ROOT/'wave11'/path).read_bytes())['skus']
        keys.update(r['part_number'] for r in rows if r['vendor_id']=='schneider-electric')
    return keys


def extract(pages, keys):
    prices = {}
    for page, text in enumerate(pages, 1):
        if page == 1 and not all(x in text for x in ('Effective June 8,2026','Part Number Model LIST PRICE USD')):
            raise ValueError('Review effective date, units and source layout')
        lines = text.splitlines()
        for index,line in enumerate(lines):
            if not line.split() or line.split()[0] not in keys:
                continue
            part = line.split()[0]
            if part in prices:
                raise ValueError('Duplicate schedule row')
            for i in range(index,min(index+5,len(lines))):
                if i > index and re.match(r'^[A-Z]{2,}[0-9][A-Z0-9-]*\s',lines[i]):
                    raise ValueError('Ambiguous line wrap')
                amount = re.search(r' ([0-9]+\.\d\d)\s*$',lines[i])
                if amount and Decimal(amount[1])>0:
                    prices[part] = dict(page=page,usd_cents=int(Decimal(amount[1])*100))
                    break
            else:
                raise ValueError('Missing price for '+part)
    return prices


def refresh():
    from pypdf import PdfReader
    with urlopen(SOURCE,timeout=40) as response:
        data = response.read(7_000_000)
        if response.status != 200 or sha256(data).hexdigest() != DIGEST:
            raise ValueError('APC price list changed. Review it before refresh.')
    prices=extract((p.extract_text() for p in PdfReader(BytesIO(data)).pages),parts())
    if len(prices)!=COUNT or sha256(json.dumps(prices,sort_keys=True,separators=(',',':')).encode()).hexdigest()!=FACTS:
        raise ValueError('Expected exact match set')
    snapshot=dict(source_url=SOURCE,landing_url=LANDING,sha256=DIGEST,
                  verified_at_utc=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),prices=prices)
    tmp=OUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(snapshot,indent=2,sort_keys=True)+'\n',encoding='utf8',newline='\n')
    tmp.replace(OUT)
    return len(prices)


def load(db):
    data=json.loads(OUT.read_bytes())
    if sha256(json.dumps(data['prices'],sort_keys=True,separators=(',',':')).encode()).hexdigest()!=FACTS:
        raise ValueError('Review changed list amounts or locators')
    if (data['source_url'],data['landing_url'],data['sha256'],len(data['prices']))!=(SOURCE,LANDING,DIGEST,COUNT):
        raise ValueError('Unreviewed price list')
    checked=data['verified_at_utc']
    datetime.strptime(checked,'%Y-%m-%dT%H:%M:%SZ')
    entries=[]
    for part, point in data['prices'].items():
        rows=db.execute("SELECT sku_id FROM hardware_skus WHERE vendor_id='schneider-electric' AND part_number=?",
                        (part,)).fetchall()
        cents,page=point['usd_cents'],point['page']
        if len(rows)!=1 or type(cents)!=int or cents<=0 or type(page)!=int or not 1<=page<=294:
            raise ValueError('Missing or ambiguous APC part')
        sku=rows[0][0]
        entries.append(('apc-list-'+sku,sku,part,cents/100,REF,SOURCE+'#page='+str(page),checked))
    db.execute('SAVEPOINT apc_list')
    try:
        db.executemany("""INSERT INTO hardware_vendor_listings
            (listing_id,sku_id,seller_vendor_id,channel_type,seller_sku_code,price_low_usd,
             price_unit_basis,availability_status,contract_ref,outbound_url,verified_at_utc)
            VALUES (?,?,'schneider-electric','OEM_DIRECT',?,?,'per_unit','quote_only_oem',?,?,?)""",entries)
    except BaseException:
        db.execute('ROLLBACK TO apc_list')
        raise
    finally:
        db.execute('RELEASE apc_list')
    return len(entries)


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh',action='store_true',required=True)
    parser.parse_args()
    print('Verified APC list references',refresh())
