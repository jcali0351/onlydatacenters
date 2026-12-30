"""Deterministic component screening. No network calls or writes during evaluation."""
from contextlib import closing
from decimal import Decimal
from hashlib import sha256
import json, math, os, re, sqlite3
from pathlib import Path

R='compute_rack'
C='liquid_cooling'
P='power_800v_ups'
G='generation_backup'
E='enclosure_floor'
O='network_optics'
M='metering_acoustics'
S='transformer_substation'
TITLES={R:'Compute',O:'Networking',C:'Cooling',P:'Power & UPS',S:'Substations',G:'Generation',E:'Enclosures',M:'Metering'}
RULES={}
def rule(key,source,target,kind,message):
    def wrap(test):
        RULES[key]=(source,target,kind,message,test)
        return test
    return wrap

def checks(d,emit):
    for key,(_,_,_,_,predicate) in RULES.items():
        if predicate(d):emit(key)

def define():
    for k,s,t,l,msg,fn in [
        ('bus',R,P,2,'No matching supply voltage for at least one rack bus. Check the conversion stage.',lambda d:d.buses and d.supplies and not d.buses<=d.supplies),
        ('bus-unknown',R,P,1,'Specify the rack input voltage before matching a supply.',lambda d:d.missing_bus),
        ('dc',R,P,1,'An 800 V DC load needs a documented DC distribution path.',lambda d:'800V DC' in d.buses and '800V DC' not in d.supplies),
        ('isolation',P,P,0,'Map the AC and DC feeds separately before sizing conversion equipment.',lambda d:any('DC' in b for b in d.buses) and any('AC' in b for b in d.buses)),
        ('module-limit',P,P,2,'The power modules exceed the available Galaxy frame positions.',lambda d:d.frames and d.modules>10*d.frames),
        ('module-only',P,P,1,'Galaxy power modules require a matching chassis.',lambda d:d.modules and not d.frames),
        ('empty-frame',P,P,1,'At least one Galaxy frame lacks a power module.',lambda d:d.frames>d.modules),
        ('ups',P,R,2,'The installed Galaxy module capacity falls below the selected rack load.',lambda d:d.modules and d.frames and d.ups_kw<d.kw),
        ('ups-reserve',P,R,1,'Losing one Galaxy module would leave a power deficit.',lambda d:d.frames and d.kw and d.ups_kw>=d.kw>d.ups_kw-125),
        ('gen',G,R,1,'Total generator maximum output is below rack load, before auxiliary loads.',lambda d:d.gen and d.gen<d.kw),
        ('gen-reserve',G,G,1,'The loss of the largest generator leaves less than the rack load.',lambda d:d.kw and d.gen>=d.kw>d.gen-d.gen_max),
        ('emissions',G,S,0,'Model site-specific emissions, operating hours and permit conditions before relying on standby output.',lambda d:d.gen>0),
        ('cool-missing',R,C,1,'Add the coolant distribution capacity for the liquid-cooled racks.',lambda d:d.liquid and not d.cdu),
        ('cooling',R,C,2,'The modeled liquid load exceeds the total rated CDU capacity.',lambda d:0<d.cdu<d.liquid),
        ('nplus1',C,R,1,'One CDU out of service leaves a cooling deficit.',lambda d:d.liquid and d.cdu>=d.liquid>d.cdu-d.cdu_max),
        ('loop',C,R,1,'All selected compute uses air cooling. Check whether the CDU serves another loop.',lambda d:d.cdu and d.kw and not d.liquid),
        ('approach',C,C,0,'The XDU maximum assumes an 8 °C approach. Check the operating curve for your loop.',lambda d:d.xdu),
        ('cage',O,O,2,'The optic form factor has no matching cage in the selected switch model.',lambda d:d.cages and d.optics-d.cages),
        ('port-count',O,O,2,'More optics than mapped ports. Include the remote endpoints or additional switches.',lambda d:d.ports and d.transceivers>d.ports),
        ('port-speed',O,O,1,'A selected optic rate exceeds the fastest documented switch port.',lambda d:d.speed and d.rate>d.speed),
        ('reach',O,O,2,'The link exceeds a selected optic’s catalog reach. Review fiber type and the loss budget.',lambda d:d.length and d.reaches and d.length>min(d.reaches)),
        ('cable',O,O,1,'A fixed-length cable is shorter than the route.',lambda d:d.length and d.cables and d.length>min(d.cables)),
        ('floor',R,E,1,'The published footprint load exceeds the planning threshold. Obtain a structural review.',lambda d:d.loads and max(d.loads)>d.floor),
        ('power-scope',P,R,0,'Bus voltages alone do not establish conversion or backup capacity. Only Galaxy frames and modules are sized here.',lambda d:d.other_power),
        ('floor-gap',R,E,0,'Rack mass or footprint is missing. The floor screen cannot establish suitability.',lambda d:d.missing_load),
        ('depth',R,E,2,'At least one chassis exceeds every selected cabinet’s usable depth.',lambda d:d.depths and d.limits and max(d.depths)>max(d.limits)),
        ('u',O,E,2,'Switch rack units exceed the total enclosure space.',lambda d:d.units and d.used>d.units),
        ('scope',R,R,0,'Compute demand is a rack planning case. Confirm configured power with the supplier.',lambda d:d.kw),
        ('price',R,S,1,'Some quantities have no comparable unit price. Totals cover priced lines only.',lambda d:d.unpriced),
        ('lead',S,E,0,'Lead times are incomplete. The longest known lead cannot establish an installation date.',lambda d:d.unknown_lead)
    ]:rule(k,s,t,('INFO_OPTIMIZE','WARN_RETROFIT','ERROR_INCOMPATIBLE')[l],msg)(fn)
define()

def seed_rules(db):
    with db:
        db.executemany("""INSERT INTO hardware_compatibility_rules
          (rule_id,source_category,target_category,severity,condition_expr_json,message_public,message_engineer)
          VALUES(?,?,?,?,?,?,?) ON CONFLICT(rule_id) DO UPDATE SET severity=excluded.severity,
          message_public=excluded.message_public,message_engineer=excluded.message_engineer,
          source_category=excluded.source_category,target_category=excluded.target_category,
          condition_expr_json=excluded.condition_expr_json""",
          [(k,s,t,kind,json.dumps({'predicate':k}),msg,msg) for k,(s,t,kind,msg,_) in RULES.items()])

def connection():
    db=sqlite3.connect(Path(os.environ['ODC_DB_PATH']).resolve(strict=True).as_uri()+'?mode=ro',uri=True)
    db.row_factory=sqlite3.Row
    db.execute('PRAGMA query_only=ON')
    return db
# Only scale rates by a documented, fixed rating. A family maximum, input
# draw of a pump, or MVA inferred from a power factor is not a billable basis.
MULTIPLIER="""CASE
    WHEN l.price_unit_basis='per_unit' THEN 1
    WHEN l.price_unit_basis='per_rack' AND
        ((s.category_slug='enclosure_floor' AND s.rack_u_height>0)
         OR (s.category_slug='compute_rack' AND json_extract(s.specs_json,'$.scope') IN ('Rack','Cabinet'))) THEN 1
    WHEN json_extract(s.specs_json,'$.scope') IN ('product range','made to order') THEN NULL
    WHEN l.price_unit_basis='per_kw' AND s.category_slug='compute_rack'
         AND json_extract(s.specs_json,'$.scope') IN ('Rack','Cabinet') THEN s.power_kw
    WHEN l.price_unit_basis='per_kw' AND s.category_slug='power_800v_ups'
         AND json_type(s.specs_json,'$.nameplate_kw') IN ('real','integer') THEN json_extract(s.specs_json,'$.nameplate_kw')
    WHEN l.price_unit_basis='per_mva' AND s.category_slug='transformer_substation'
         AND json_type(s.specs_json,'$.rating_mva') IN ('real','integer') THEN json_extract(s.specs_json,'$.rating_mva')
    WHEN l.price_unit_basis='per_mva' AND s.category_slug='transformer_substation'
         AND json_type(s.specs_json,'$.rating_kva') IN ('real','integer') THEN json_extract(s.specs_json,'$.rating_kva')/1000.0
    END"""
ELIGIBLE="""l.currency_code='USD' AND l.price_low_usd>0
    AND l.availability_status!='quote_only_oem' AND (l.price_high_usd IS NULL OR l.price_high_usd>=l.price_low_usd)"""
def offers(db,key=None):
    query="""SELECT l.*,v.vendor_name,CASE WHEN """+ELIGIBLE+""" THEN """+MULTIPLIER+""" END AS basis_quantity
        FROM hardware_vendor_listings l JOIN hardware_vendors v ON l.seller_vendor_id=v.vendor_id
        JOIN hardware_skus s ON s.sku_id=l.sku_id"""
    if key is not None:query+=' WHERE l.sku_id=?'
    results=[]
    for row in db.execute(query,() if key is None else (key,)):
        factor=row['basis_quantity']
        low=high=None
        if factor and factor>0:
            scale=Decimal(str(factor))*100
            low=round(Decimal(str(row['price_low_usd']))*scale)
            high=round(Decimal(str(row['price_high_usd'] or row['price_low_usd']))*scale)
        results.append(dict(row,comparable=int(bool(low)),unit_low_cents=low,unit_high_cents=high))
    return sorted(results,key=lambda r:(not r['comparable'],r['unit_low_cents'] or 0,r['listing_id']))
def search(db,query='',category='',max_lead_weeks=None,voltage_bus='',limit=48,offset=0):
    where=[];args=[]
    terms=re.findall(r'[A-Za-z0-9]+',query[:100])[:10]
    if terms:
        where.append('s.sku_id IN (SELECT sku_id FROM hardware_skus_fts WHERE hardware_skus_fts MATCH ?)')
        args.append(' AND '.join('"'+term+'"*' for term in terms))
    if category:
        where.append('s.category_slug=?');args.append(category)
    if max_lead_weeks is not None:
        where.append('EXISTS(SELECT 1 FROM hardware_vendor_listings l WHERE l.sku_id=s.sku_id AND l.est_lead_time_weeks<=?)')
        args.append(max_lead_weeks)
    if voltage_bus:
        where.append('s.voltage_bus=?');args.append(voltage_bus)
    q=""" FROM hardware_skus s JOIN hardware_vendors v USING(vendor_id) """+('WHERE '+' AND '.join(where) if where else '')
    total=db.execute('SELECT count(*)'+q,args).fetchone()[0]
    rows=db.execute("""SELECT s.*,v.vendor_name,
        (SELECT round(min(l.price_low_usd*("""+MULTIPLIER+""")),2) FROM hardware_vendor_listings l WHERE l.sku_id=s.sku_id
         AND """+ELIGIBLE+""" AND ("""+MULTIPLIER+""")>0) AS price"""+q+
         ' ORDER BY price IS NULL,price,s.power_kw DESC,s.sku_id LIMIT ? OFFSET ?',args+[limit,offset])
    items=[]
    for row in rows:
        listings=offers(db,row['sku_id'])
        first=next((x for x in listings if x['comparable']),None)
        items.append(dict(row,offers=listings,price=first['unit_low_cents']/100 if first else None))
    return dict(total=total,items=items)
class Totals:
    def __init__(self):
        self.buses=set();self.supplies=set();self.cages=set();self.optics=set()
        self.reaches=[];self.cables=[];self.depths=[];self.limits=[];self.loads=[]
        self.kw=self.liquid=self.cdu=self.cdu_max=self.gen=self.gen_max=self.transceivers=0
        self.ports=self.rate=self.speed=self.units=self.used=self.frames=self.modules=0
        self.missing_load=self.missing_bus=self.unknown_lead=self.unpriced=self.xdu=self.other_power=False
        self.cdu_models=set()
    def add(self,row,n):
        category=row['category_slug'];part=row['part_number'];s=json.loads(row['specs_json'])
        bus=row['voltage_bus'];kw=row['power_kw']
        if category==R:
            if bus:self.buses.add(bus)
            else:self.missing_bus=True
            self.kw+=n*(kw or 0)
            if s.get('cooling')=='Liquid':self.liquid+=n*(kw or 0)
            if not row['footprint_load_kg_m2']:self.missing_load=True
        if row['footprint_load_kg_m2']:self.loads.append(row['footprint_load_kg_m2'])
        if category==P:
            if part not in ('GVXL0K1250HS','GVPM125KH'):self.other_power=True
            if s.get('type') not in ('Battery cabinet','Track busway'):
                output=s.get('output_voltage') or bus
                if output:self.supplies.add(output)
        if category==C:
            rating=row['cooling_capacity_kw'] or 0
            if rating:self.cdu_models.add(row['sku_id'])
            self.cdu+=n*rating;self.cdu_max=max(self.cdu_max,rating)
            if part=='XDU 1350':self.xdu=True
        if category==G:
            gen=s.get('output_kw_max',0)
            self.gen+=n*gen;self.gen_max=max(self.gen_max,gen)
        if category==E:
            self.units+=n*(row['rack_u_height'] or 0)
            if s.get('max_equipment_mm'):self.limits.append(s['max_equipment_mm'])
        if category==O:
            if row['depth_mm']:self.depths.append(row['depth_mm'])
            self.used+=n*(row['rack_u_height'] or 0)
            if part=='N9K-C93180YC-EX':
                self.ports+=54*n;self.speed=100;self.cages.update(('SFP','QSFP'))
            if s.get('form'):
                self.optics.add(s['form']);self.transceivers+=n;self.rate=max(self.rate,s.get('rate_gbps',0))
            if s.get('reach_m'):self.reaches.append(s['reach_m'])
            if s.get('length_m'):self.cables.append(s['length_m'])
        if part=='GVXL0K1250HS':self.frames+=n
        if part=='GVPM125KH':self.modules+=n
def number(x,lo,hi):
    if type(x) not in (float,int) or not lo<=x<=hi or not math.isfinite(x):raise ValueError('Invalid numeric input')
    return x
def scenario_offer(rows, schedule):
    """Opt-in planning references. Never combine two states' contracts."""
    for offer in rows:
        if offer['comparable']:
            return offer
    if not schedule:
        return None
    for q in rows:
        if (q['contract_ref'] and q['currency_code']=='USD' and q['price_unit_basis']=='per_unit'
                and q['price_low_usd']>0 and q['price_high_usd'] is None
                and q['listing_id'].startswith(schedule+'-')):
            cents=round(Decimal(str(q['price_low_usd']))*100)
            return dict(q,unit_low_cents=cents,unit_high_cents=cents,scenario_only=True)
    return None

def evaluate(db,items,*,link_m=0,floor=1000,rate=None,schedule=''):
    if schedule not in ('','apc-list','dir-6121','ny-ogs-21040'):raise ValueError('Unknown price scenario')
    if not isinstance(items,list) or not 1<=len(items)<=64:raise ValueError('Choose 1–64 different items')
    d=Totals();d.floor=number(floor,1,100000);d.length=number(link_m,0,10000000)
    if rate is not None:number(rate,0,10)
    bag={};groups={};longest=None
    for item in items:
        if not isinstance(item,dict) or set(item)!={'sku_id','quantity'}:raise ValueError('Invalid item')
        key=item['sku_id'];n=item['quantity']
        if not isinstance(key,str) or len(key)>96 or key in bag or type(n)!=int or not 1<=n<=10000:
            raise ValueError('Invalid part or quantity')
        bag[key]=n
    lines=[]
    for key,n in sorted(bag.items()):
        r=db.execute('SELECT * FROM hardware_skus WHERE sku_id=?',(key,)).fetchone()
        if not r:raise ValueError('Unknown part')
        d.add(r,n)
        group=groups.setdefault(r['category_slug'],dict(low=None,high=None,unpriced=0))
        offer=scenario_offer(offers(db,key),schedule)
        weeks=offer['est_lead_time_weeks'] if offer else None
        if weeks is None:d.unknown_lead=True
        else:longest=max(longest or 0,weeks)
        low=high=None
        if offer:
            low=offer['unit_low_cents']*n
            high=offer['unit_high_cents']*n
            if high<low:raise ValueError('Reversed price band')
            group['low']=(group['low'] or 0)+low
            group['high']=(group['high'] or 0)+high
        else:d.unpriced=True;group['unpriced']+=1
        lines.append(dict(sku_id=key,quantity=n,name=r['sku_name'],category=r['category_slug'],source=r['datasheet_url'],
                          offer=offer,low_cents=low,high_cents=high,weeks=weeks))
    d.ups_kw=min(d.modules,d.frames*10)*125
    flags=[]
    checks(d,lambda k:flags.append(dict(rule=k,severity=RULES[k][2],message=RULES[k][3])))
    priced=[g for g in groups.values() if g['low'] is not None]
    result=dict(lines=lines,category_cents=groups,low_cents=sum(g['low'] for g in priced) if priced else None,
                high_cents=sum(g['high'] for g in priced) if priced else None,complete_price=not d.unpriced,
                known_lead_weeks=longest,complete_lead=not d.unknown_lead,issues=flags,link_m=link_m,
                floor_kg_m2=floor,rack_kw=round(d.kw,3),liquid_kw=round(d.liquid,3),cooling_kw=d.cdu,
                required_cdus_n1=(math.ceil(d.liquid/d.cdu_max)+1 if d.liquid and len(d.cdu_models)==1 else None),
                rate_usd_kwh=rate,annual_rack_energy_usd=round(d.kw*8760*rate,2) if rate!=None else None)
    if schedule:
        result.update(price_scenario=schedule,notice='Planning references only. Confirm eligibility and request a current quote.')
    return dict(result,sha256=sha256(canonical(result).encode()).hexdigest())

def canonical(payload):
    return json.dumps(payload,allow_nan=False,sort_keys=True,separators=(',',':'))

def report_text(report):
    # Preserve exact number spellings in the download and allow offline verification.
    payload=dict(report)
    digest=payload.pop('sha256')
    return canonical(payload)[:-1]+',"sha256":"'+digest+'"}'

NAMES=('search_hardware_skus_and_prices','validate_and_price_bom')
def tools(spec,string,enum):
    return [spec(NAMES[0],'Look up part numbers, recorded offers and manufacturer data.',
        dict(query=string(100),category=enum(*TITLES),voltage_bus=string(30),max_lead_weeks=dict(type='integer',minimum=0,maximum=520))),
        spec(NAMES[1],'Check a JSON array of sku_id and quantity pairs. Optional numeric USD per kWh.',
        dict(line_items_json=string(6500),state_or_kwh_rate=dict(type='number',minimum=0,maximum=10)),['line_items_json'])]
def execute(name,args):
    with closing(connection()) as db:
        if name==NAMES[0]:return search(db,**args,limit=12)
        try:return evaluate(db,json.loads(args['line_items_json']),rate=args.get('state_or_kwh_rate'))
        except RecursionError:raise ValueError('Excessive nesting')
