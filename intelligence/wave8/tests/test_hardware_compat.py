import json,sqlite3
from pathlib import Path
import pytest
from wave8.scripts import seed_hardware as cat
from wave8.services.hardware_compat import evaluate,search,seed_rules,RULES
ROOT=Path(__file__).resolve().parents[1]
@pytest.fixture
def db():
    c=sqlite3.connect(':memory:')
    c.row_factory=sqlite3.Row
    c.execute('CREATE TABLE hardware_systems(slug,vendor,name,scope,cooling,rack_kw,bus,source,model_note)')
    c.execute("INSERT INTO hardware_systems VALUES ('rack','Dell','Unit test','Rack','Liquid',200,'800V DC','https://dell.com/','Test')")
    c.executescript((ROOT/'migrations/008_hardware_vendor_foundry.sql').read_text())
    for _ in range(2):cat.seed(c);seed_rules(c)
    yield c
    c.close()

def item(key,n=1):return dict(sku_id=key,quantity=n)
def test_search(db):
    assert len(RULES)>=25
    assert db.execute('SELECT COUNT(*) FROM hardware_compatibility_rules').fetchone()[0]==len(RULES)
    assert search(db,'OSFP-800G')['total']>=5
    assert search(db,'AR3100B2')['total']>=1
    assert search(db,voltage_bus='800V DC')['total']==1
    assert search(db,'NEAR * OR "test')['total']==0
    assert search(db)['total']==db.execute('SELECT COUNT(*) FROM hardware_skus_fts').fetchone()[0]
    assert db.execute('SELECT COUNT(DISTINCT category_slug) FROM hardware_skus').fetchone()[0]==8
def test_bom(db):
    sku=item('ubiquiti-usp-pdu-pro',2)
    x=evaluate(db,[sku])
    assert x['low_cents']==x['high_cents']==55800 and x['complete_price']
    y=evaluate(db,[sku,item('rack')])
    assert y['low_cents']==55800 and not y['complete_price'] and not y['complete_lead']
    assert y['sha256']==evaluate(db,[item('rack'),sku])['sha256']
    assert y['sha256']!=x['sha256']
def test_conflict(db):
    lines=[item('rack',15),item('vertiv-xdu-1350'),item('schneider-electric-gvxl0k1250hs'),
           item('cisco-n9k-c93180yc-ex'),item('arista-osfp-800g-2xdr4')]
    x=evaluate(db,lines,link_m=2200)
    assert x['required_cdus_n1']==3
    assert {'bus','dc','empty-frame','cooling','reach','cage','port-speed'}<={i['rule'] for i in x['issues']}
    lines[1]=item('vertiv-xdu-1350',2)
    assert 'nplus1' in {i['rule'] for i in evaluate(db,lines)['issues']}
    lines[1]=item('vertiv-xdu-1350',3)
    assert 'nplus1' not in {i['rule'] for i in evaluate(db,lines)['issues']}
@pytest.mark.parametrize('bad',[None,[],[item('unknown')],[item('rack',1.5)],[item('rack',False)],
    [item('rack',0)],[item('rack',10001)],[item('rack'),item('rack')],[dict(item('rack'),price=2)]])
def test_inputs(db,bad):
    with pytest.raises(ValueError):evaluate(db,bad)

@pytest.mark.parametrize('basis',['per_rack','per_kw','per_mva','per_meter'])
def test_incomparable_offer_never_becomes_component_price(db,basis):
    key='ubiquiti-usp-pdu-pro'
    db.execute("UPDATE hardware_vendor_listings SET price_unit_basis=? WHERE sku_id=?",(basis,key))
    data=search(db,'usp pdu pro')['items']
    result=next(r for r in data if r['sku_id']==key)
    assert result['price'] is None and result['offers'][0]['comparable']==0
    assert not evaluate(db,[item(key)])['complete_price']
    if basis=='per_rack':
        db.execute("UPDATE hardware_vendor_listings SET sku_id='rack' WHERE sku_id=?",(key,))
        assert evaluate(db,[item('rack',2)])['low_cents']==55800
        db.execute("UPDATE hardware_skus SET specs_json=? WHERE sku_id='rack'",(json.dumps(dict(scope='Node')),))
        assert not evaluate(db,[item('rack')])['complete_price']

@pytest.mark.parametrize('field,value',[('price_high_usd',1),('currency_code','EUR'),('availability_status','quote_only_oem')])
def test_noncomparable_or_reversed_band(db,field,value):
    key='ubiquiti-usp-pdu-pro'
    db.execute("UPDATE hardware_vendor_listings SET "+field+"=? WHERE sku_id=?",(value,key))
    result=evaluate(db,[item(key)])
    assert not result['complete_price'] and result['lines'][0]['low_cents'] is None
