"""Supplier reference data. Prices require a separate dated offer. No inferred weights or costs."""
import json,re,sqlite3,sys
from pathlib import Path
from itertools import groupby

ROOT=Path(__file__).resolve().parents[1]
AS_OF='2026-12-30T10:06:00Z'
ARISTA='https://www.arista.com/assets/data/pdf/Datasheets/Transceiver-Data-Sheet.pdf#page='
SCHNEIDER='https://download.se.com/files?p_Doc_Ref=SP_RacksPocketGuide_230V&p_File_name=1014w-APC_RackSystems_eGuide2026_v050126.pdf#page='
VENDORS={
 'NVIDIA':('US','nvidia.com'),'Dell':('US','dell.com'),'Cerebras':('US','cerebras.ai'),
 'AMD':('US','amd.com'),'HPE':('US','hpe.com'),'Google':('US','cloud.google.com'),
 'AWS':('US','aws.amazon.com'),'Supermicro':('US','supermicro.com'),'Lenovo':('CN','lenovo.com'),
 'Arista':('US','arista.com'),'Schneider Electric':('FR','se.com'),'Vertiv':('US','vertiv.com'),
 'SEL':('US','selinc.com'),'Caterpillar':('US','cat.com'),'Cisco':('US','cisco.com'),
 'Ubiquiti':('US','ui.com')}
def data(name):
    return json.loads((ROOT/'data'/name).read_bytes())
def slug(name):
    return re.sub('[^a-z0-9]+','-',name.lower()).strip('-')
def product(vendor,category,part,title,source,*,uid=None,notes=None,status='planning_scenario',**values):
    assert source.startswith('https://')
    return dict(vendor_id=slug(vendor),category_slug=category,part_number=part,
        sku_id=uid or slug(vendor+'-'+part),sku_name=title,datasheet_url=source,
        lifecycle_status=status,specs_json=json.dumps(notes or {},ensure_ascii=False,sort_keys=True),
        summary_public=title,summary_engineer=title,updated_at_utc=AS_OF,**values)

def catalog(systems):
    for key,v,name,scope,method,kw,bus,url,note in systems:
        if v=='OCP':continue  # Keep standards-body reference designs in the original rack lab.
        yield product(v,'compute_rack',None,name,url,uid=key,power_kw=kw,voltage_bus=bus,
              cooling_method='air' if method=='Air' else None,
              notes=dict(scope=scope,cooling=method,scenario=True,assumptions=note))
    for part,p,u,h,w,d,maxdepth in data('netshelter.json'):
        family={18:'SX Advanced',21:'SX',22:'SX',27:'SV',29:'Easy Rack',31:'Soundproof'}[p]
        assert 10<=u<=60 and h>u*44 and 0<maxdepth<d
        yield product('Schneider Electric','enclosure_floor',part,
            ('APC ' if p==29 else 'NetShelter ')+family+' '+str(u)+'U · '+part,SCHNEIDER+str(p),
            rack_u_height=u,height_mm=h,width_mm=w,depth_mm=d,notes=dict(max_equipment_mm=maxdepth))
    for part,p,*reach in data('arista.json'):
        form=part.split('-')[0]
        fields={}
        rate=re.search(r'-(\d+)G-',part)
        if rate:fields['rate_gbps']=int(rate.group(1))
        if form in ('CAB','AOC'):
            fields['length_m']=float(part.split('-')[-1][:-1])
            fields['type']='Twinax' if form=='CAB' else 'Active optical cable'
        else:
            fields['form']={'QDD':'QSFP-DD'}.get(form,form)
            if reach:fields['reach_m']=reach[0]
        yield product('Arista','network_optics',part,part,ARISTA+str(p),notes=fields)
    yield product('Cisco','network_optics','N9K-C93180YC-EX','Nexus 93180YC-EX',
        'https://www.cisco.com/c/en/us/products/collateral/switches/nexus-9000-series-switches/datasheet-c78-742283.html',
        rack_u_height=1,notes=dict(ports=54,bandwidth_tbps=3.6,groups=['1–48 · 1 / 10 / 25 GbE','49–54 · 40 / 100 GbE']),
        ports_hotspots_json=json.dumps([dict(start=1,end=48,x=.42,y=.55),dict(start=49,end=54,x=.86,y=.56)]))
    yield product('Vertiv','liquid_cooling','XDU 1350','Liebert XDU 1350',
        'https://www.vertiv.com/4adf2d/globalassets/products/thermal-management/high-density-solutions/liebert-xdu-coolant-distribution-units/liebert-xdu1350-coolant-distribution-unitcdu-ds-en-na-sl-70799-web.pdf#page=4',power_kw=20.5,cooling_capacity_kw=2912,weight_kg=650,
        height_mm=2069,width_mm=900,depth_mm=1243,notes=dict(approach_c=8,max_flow_lpm=1800,
        external_dp_kpa=198,basis='Maximum at 8 °C approach. Three pumps at maximum flow. Mass is approximate.'))
    yield product('SEL','transformer_substation','SEL-487E','SEL-487E transformer protection relay',
        'https://selinc.com/products/487e/',notes=dict(type='Protection relay'))
    yield product('SEL','metering_acoustics','SEL-735','SEL-735 power quality and revenue meter',
        'https://selinc.com/products/735/',notes=dict(type='Revenue meter'))
    yield product('Caterpillar','generation_backup','C175-20','C175-20 · 60 Hz',
        'https://emc.cat.com/n/api/pubdirect?media_string_id=SS-9586693-1000028913-068.pdf#page=1',notes=dict(output_kw_max=4000,frequency_hz=60,rpm=1800))
    for part,title,rating in [('GVXL0K1250HS','Galaxy VXL chassis',1250),('GVPM125KH','Galaxy VXL power module',125)]:
        yield product('Schneider Electric','power_800v_ups',part,title,'https://productinfo.se.com/galaxyvxl_iec/990-990-55333-galaxy-vxl-380-400-415-v-technical-specifications/English/Model%20List_GVXL%20for%20IEC_DD00550137.xml',
            voltage_bus='400V AC',notes=dict(nameplate_kw=rating,basis='Power modules sold separately from the chassis.'))
    for part,title,url,price in data('us-store.json')['offers']:
        cat='metering_acoustics' if part=='USP-PDU-Pro' else 'network_optics'
        yield product('Ubiquiti',cat,part,title,url,status='shipping')

def upsert(db,table,row):
    key=next(iter(row))
    values=','.join(':'+k for k in row)
    update=','.join(k+'=excluded.'+k for k in row if k!=key)
    db.execute(f"INSERT INTO {table} ({','.join(row)}) VALUES({values}) ON CONFLICT({key}) DO UPDATE SET {update}",row)

def seed(db):
    systems=db.execute("""SELECT slug,vendor,name,scope,cooling,rack_kw,bus,source,model_note
                       FROM hardware_systems ORDER BY slug""").fetchall()
    products=list(catalog(systems))
    keys=[r['sku_id'] for r in products]
    if len(keys)!=len(set(keys)):raise ValueError('Duplicate identifier')
    with db:
        for name,(country,domain) in VENDORS.items():
            rows=[r for r in products if r['vendor_id']==slug(name)]
            if not rows:continue
            categories=sorted({r['category_slug'] for r in rows})
            upsert(db,'hardware_vendors',dict(vendor_id=slug(name),vendor_name=name,vendor_type='OEM',
                hq_country_iso2=country,primary_categories_json=json.dumps(categories),official_url='https://'+domain+'/',
                summary_public=name,summary_engineer=name,verified_at_utc=AS_OF))
        for r in products:upsert(db,'hardware_skus',dict(sku_id=r['sku_id'],**{k:v for k,v in r.items() if k!='sku_id'}))
        prices=data('us-store.json')
        for part,title,url,price in prices['offers']:
            uid=slug('Ubiquiti-'+part)
            upsert(db,'hardware_vendor_listings',dict(listing_id=uid+'-us',sku_id=uid,seller_vendor_id='ubiquiti',
                channel_type='OEM_DIRECT',price_low_usd=price,price_unit_basis='per_unit',availability_status='in_stock',
                outbound_url=url,verified_at_utc=prices['observed']))
    return db.execute('SELECT category_slug,count(*) FROM hardware_skus GROUP BY 1').fetchall()

if __name__=='__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve(strict=True).as_uri()+'?mode=rw',uri=True) as db:
        db.execute('PRAGMA foreign_keys=ON')
        print(seed(db))
