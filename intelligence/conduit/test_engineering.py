"""Engineering Brief source, model parity and validation contracts."""
import ast,hashlib,json,re,unicodedata
from collections import Counter
import subprocess
from pathlib import Path
from .engineering_page import render, PATH
ROOT=Path(__file__).resolve().parents[2]

def test_real_renderer_links_and_assets():
    page=render().decode('utf8')
    assert PATH=='/engineering.html'
    assert '@@' not in page
    assert 'rel="canonical" href="https://odcmatrix.com/engineering.html"' in page
    for url in ['/studio/rack.html','/tools/rack-lab','/tools/campus-builder','/campus-3d.html','/tech/hardware/compare','/tools/bom-studio','/tools/fiscal-ledger','/tools/permit-physics','/legal/global-compliance','/static/js/odc-engineering.js?v=3','/static/css/odc-engineering.css?v=3']:
        assert url in page
    assert 'id="en-form"' in page and 'odc-premium-footer' in page
    assert 'is not a Rack Studio, Campus Studio, or BOM import file.' in page

def test_node_calculation_and_validation():
    source=r"""
const assert=require('node:assert/strict');
const c=require('./static/js/odc-engineering.js');
const x=c.defaults(),r=c.calculate(x.inputs);
assert.equal(r.installed,5.76);
assert.equal(r.operating,4.608);
assert.ok(Math.abs(r.facility-5.5296)<1e-10);
assert.ok(Math.abs(r.energy-48439.296)<1e-8);
assert.ok(Math.abs(r.flow-6604.873387)<.001);
assert.equal(c.calculate({...x.inputs,utilization:0}).facility,0);
for(const patch of [{racks:0},{racks:1.5},{rack_kw:0},{pue:.99},{utilization:101},{delta_k:0},{rack_kw:Infinity},{rack_kw:'120'}]){
 assert.throws(()=>c.calculate({...x.inputs,...patch}));
}
for(const patch of [{version:2},{format:'studio'},{name:''},{name:'a'.repeat(81)},{notes:'x'.repeat(2001)},{reviewed:['sneaky']},{reviewed:['rack','rack']},{dock:{secrets:'ignore'}}]){
 assert.throws(()=>c.validate({...x,...patch}));
}
assert.deepEqual(c.validate({...x,private_token:'redact',inputs:{...x.inputs,secret:'redact'}}),x);
const s=c.snapshot({site:{facility_id:'site-1',name:'Site',mw:19,private:'no'},scenario:{target_mw:5,pue:1.2,cooling_mode:'dlc',racks:32,rack_kw:100,utilization:80,secret:'no'},gear:{bom_slug:'bill',total_kw:500,subtotal_usd:null,partial:true},secret:'no'});
assert.equal(s.site.mw,19);assert.equal(s.scenario.racks,32);assert.equal(s.gear.partial,true);
assert.ok(!JSON.stringify(s).includes('secret'));assert.ok(!JSON.stringify(s).includes('private'));
assert.equal(c.snapshot({site:{facility_id:'<script>',name:'x'}}),null);
assert.equal(c.snapshot({scenario:{target_mw:0,pue:2,cooling_mode:'dlc'}}),null);
assert.deepEqual(c.validate({...x,dock:s}).dock,s);
(async()=>{await assert.rejects(c.parseFile({size:65537,text:async()=>JSON.stringify(x)}));await assert.rejects(c.parseFile({size:10,text:async()=>'{'}));assert.deepEqual(await c.parseFile({size:1000,text:async()=>JSON.stringify(x)}),x);})().catch(e=>{console.error(e);process.exitCode=1});
"""
    result=subprocess.run(['node','-e',source],cwd=ROOT,capture_output=True,text=True)
    assert result.returncode==0,result.stderr

def test_rack_studio_v1_share_contract():
    # Knowns from live model.js?v=2 (42/48U, nine equipment classes, auxiliary draw fixed).
    # The fixture follows the actual encode(project) array-pair format and reopens through decode/clean.
    source=r"""
const assert=require('node:assert/strict');
const c=require('./static/js/odc-engineering.js');
const raw={v:1,name:'Synthetic rack',units:42,items:[['gpu',1],['server',9],['storage',11],['switch',15],['cdu',16],['patch',20],['ups',21],['pdu',24],['blank',26]],
 load:65,limit:30,air:15,water:24,supply:21,buffer:500,threshold:45,power:{secret:'excluded'},fault:'pump',private:'excluded'};
const token=x=>Buffer.from(JSON.stringify(x),'utf8').toString('base64url');
const url=x=>'https://odcmatrix.com/studio/rack.html#rack='+token(x)+'&tab=thermal';
const s=c.parseRackShare(url(raw)),m=c.rackMetrics(s);
assert.equal(s.tab,'thermal');assert.equal(s.source,'rack-studio-v1');
assert.equal(m.used,26);assert.ok(Math.abs(m.peak-14.65)<1e-10);assert.ok(Math.abs(m.operating-10.1)<1e-10);assert.equal(m.cdu,1);assert.equal(m.capacity,39);
assert.ok(!JSON.stringify(s).includes('secret'));assert.ok(!JSON.stringify(s).includes('private'));assert.ok(!JSON.stringify(s).includes('fault'));
assert.equal(c.parseRackShare(token(raw)).tab,null);
assert.equal(c.rackMetrics(c.parseRackShare(token({...raw,items:raw.items.map(([type,u])=>({type,u,id:'old'}))}))).used,26);
const original={...c.defaults().inputs,pue:1.8,delta_k:16};
const next=c.rackInputs(s,original);assert.equal(next.racks,1);assert.equal(next.rack_kw,14.65);assert.equal(next.pue,1.8);assert.equal(next.delta_k,16);
assert.ok(Math.abs(c.calculate(next).operating*1000-10.1)<1e-7);
const restored=c.validate({...c.defaults(),rackStudy:s});assert.deepEqual(restored.rackStudy,s);
assert.equal(c.validate({...c.defaults(),rackStudy:undefined}).rackStudy,null);
assert.equal(c.rackInputs(c.parseRackShare(token({...raw,items:[['patch',1]]})),original),null);
assert.throws(()=>c.validate({...c.defaults(),rackStudy:{...s,source:'other'}}));
for(const x of [url(raw).replace('https://odcmatrix.com','https://example.com'),url(raw).replace('https://odcmatrix.com','https://odcmatrix.com.evil'),url(raw).replace('https://','http://'),url(raw).replace('/studio/rack.html','/other'),url(raw).replace('#rack=','?x=1#rack='),url(raw).replace('https://','https://u:p@'),url(raw)+'&tab=build',url(raw)+'&extra=1',url(raw).replace('tab=thermal','tab=other'),url(raw).replace('#rack=','#study='),'A'.repeat(12001),'a^b',token('not-project')]) assert.throws(()=>c.parseRackShare(x));
for(const patch of [{v:2},{units:40},{items:[['gpu',40]]},{items:[['gpu',1],['server',2]]},{items:[['toString',1]]},{items:[['gpu',0]]},{items:[['gpu',1,2]]},{load:101},{air:-1},{water:121},{supply:9},{buffer:39},{threshold:66},{limit:0}]){
 assert.throws(()=>c.parseRackShare(token({...raw,...patch})));
}
"""
    result=subprocess.run(['node','-e',source],cwd=ROOT,capture_output=True,text=True)
    assert result.returncode==0,result.stderr

def campus_markets():
    seed = ast.parse((ROOT/'intelligence/wave4/wave4/seed.py').read_text(encoding='utf8'))
    base = next(ast.literal_eval(n.value) for n in seed.body if isinstance(n,ast.Assign) and n.targets[0].id=='METROS')
    # Same two top-60 groups and slug rules as wave5/wave5/seed.py cities().
    points = json.loads((ROOT/'data/site/points.json').read_bytes())
    cities = Counter()
    for row in points['rows']:
        site = dict(zip(points['cols'],row))
        cc, name = site['cc'], site['town']
        if cc and name and name.strip() and -90 <= site['lat'] <= 90 and -180 <= site['lon'] <= 180:
            cities[cc, (site['state'] or '') if cc=='US' else '', name] += 1
    result = [r[0] for r in base]
    for us in (True,False):
        group = (k for k in cities if (k[0]=='US')==us)
        for cc,state,name in sorted(group,key=lambda k:(-cities[k],k))[:60]:
            raw = unicodedata.normalize('NFKD',name).encode('ascii','ignore').decode().lower()
            slug = re.sub('[^a-z0-9]+','-',raw).strip('-') or hashlib.sha256(name.encode()).hexdigest()[:8]
            result.append('-'.join(filter(None,[slug,state.lower(),cc.lower()])))
    return result

def run_campus_test(source, data=None):
    result=subprocess.run(['node','-e',"""const assert=require('node:assert/strict');
const c=require('./static/js/odc-engineering.js');
const prefix='https://odcmatrix.com/tools/campus-builder?layout=';
const url=x=>prefix+encodeURIComponent(btoa(JSON.stringify(x)));
const hall=['hall',0,100,0,'dry','dry'],grid=['grid',5,200,9,'dry','dry'];
const mixed=['ashburn',60,'none',[hall,['hall',1,50,0,'air','dry'],grid]];
"""+source],input=json.dumps(data),cwd=ROOT,text=True,capture_output=True)
    assert result.returncode==0,result.stderr

def test_campus_link_codec_and_portability():
    run_campus_test(r"""
const fixture=prefix+'WyJhc2hidXJuIiw2MCwibm9uZSIsW1siaGFsbCIsMCwxMDAsMCwiZHJ5IiwiZHJ5Il0sWyJoYWxsIiwxLDUwLDAsImFpciIsImRyeSJdLFsiZ3JpZCIsNSwyMDAsOSwiZHJ5IiwiZHJ5Il1dXQ%3D%3D';
assert.equal(url(mixed),fixture);
const s=c.parseCampusShare(fixture),defaults=c.defaults();
assert.deepEqual(s,{source:'campus-builder',market:'ashburn',utilization:60,silicon:'none',blocks:mixed[3]});
const exported=c.validate({...defaults,campusStudy:{...s,private:'drop',link:fixture,supply:123}});
assert.deepEqual(exported.campusStudy,s);
assert.deepEqual(c.validate(JSON.parse(JSON.stringify(exported))),exported);
assert.deepEqual(c.validate({...defaults,campusStudy:undefined}),defaults);
assert.throws(()=>c.validate({...defaults,campusStudy:{...s,source:'unknown'}}));
assert.throws(()=>c.validate({...defaults,campusStudy:{...s,blocks:[grid,grid]}}));
const bad=x=>assert.throws(()=>c.parseCampusShare(x));
for(const x of [undefined,123,null,'',fixture.slice(prefix.length),fixture+'#',fixture+'#layout',
 fixture+'&',fixture+'&extra=1',fixture+'&layout=abc',fixture.replace('https:','http:'),
 fixture.replace('odcmatrix.com','odcmatrix.com.invalid'),fixture.replace('https://','https://user@'),
 fixture.replace('/tools/','/other/../tools/'),fixture.replace('layout=', 'x=1&layout='),
 fixture.replace('builder?', 'builder/?'),fixture.replace('builder?', 'builder.html?'),
 fixture.replace('layout=','%6cayout='),fixture.replace('%3D%3D',''),fixture.replace('XQ%', 'XR%'),
 prefix+'%zz',prefix+'%20',prefix+'%FF',prefix+'SGVsbG8%3D',prefix+'a'.repeat(5004),
 prefix+'A'.repeat(8193),prefix+'___-',prefix+'e30=',prefix+'Zg%3D%3D'])bad(x);
for(const x of [null,{},[],mixed.slice(0,3),[...mixed,1],['unknown',60,'none',[]],
 ['ashburn',60,'none',null],['ashburn','60','none',[]],['ashburn',60,'h100',[]],
 ['ashburn',60,['none'],[]],['ashburn',-1,'none',[]],['ashburn',101,'none',[]],
 ['ashburn',.5,'none',[]],['ashburn',0,'none',[hall,hall]]])bad(url(x));
for(const block of [{},null,hall.slice(0,5),[...hall,'extra'],[...hall,{}]])bad(url(['ashburn',10,'none',[block]]));
for(const [i,invalid] of [[0,['site','__proto__',['hall']]],[1,[-1,30,.5,'1']],
 [2,[0,-1,10000,1.5,'100']],[3,[-1,1001,.5,false]],[4,['hybrid','constructor',['dry']]],[5,['immersion','toString',['wet']]]]){
 for(const v of invalid){let b=hall.slice();b[i]=v;bad(url(['ashburn',100,'gb300',[b]]));}
}
const full=Array.from({length:30},(_,n)=>['hall',n,9999,1000,'immersion','wet']);
assert.equal(c.parseCampusShare(url(['dfw',0,'rubin',full])).blocks.length,30);
bad(url(['dfw',0,'rubin',[...full,hall]]));
""")

def test_campus_model_and_rack_scale():
    run_campus_test(r"""
const native=require('./intelligence/wave4/wave4/static/models.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
function compare(layout){
 const [market,u,chip,rows]=layout;
 const actual=c.campusMetrics(c.parseCampusShare(url(layout)));
 const blocks=rows.map(([kind,slot,size,acres,cool,water])=>({kind,slot,size,acres,cool,water}));
 const expected=native.campus(blocks,u/100,chip,0);
 for(const key of ['it','gross','pue','annualMWh','water','capacity','deficit','mwh'])assert.equal(actual[key],expected[key],key);
 near(actual.operating,expected.it*u/100);
 assert.equal(actual.comparison,null);
 for(const key of ['first','full','cost','total','price','runtime'])assert.ok(!(key in actual));
 return actual;
}
for(const cool of Object.keys(native.pue))for(const water of Object.keys(native.wue))
 for(const u of [0,1,60,100])for(const chip of ['none','gb300','rubin']){
  compare(['west-texas',u,chip,[['hall',0,9999,0,cool,water],grid,['gas',10,12,4,'dry','dry'],
   ['smr',11,300,16,'dry','dry'],['storage',29,9999,2,'dry','dry']]]);
 }
assert.equal(compare(['dfw',100,'none',[]]).pue,null);
assert.equal(compare(['dfw',0,'none',[grid]]).it,0);
const noSupply=compare(['dfw',0,'none',[hall,['storage',1,1000,0,'dry','dry']]]);
assert.equal(noSupply.deficit,112);assert.equal(noSupply.operating,0);assert.equal(noSupply.water,0);
assert.equal(noSupply.capacity,0);assert.equal(noSupply.mwh,1000);
const r=compare(mixed);
assert.deepEqual([r.it,r.gross,r.pue,r.operating,r.annualMWh,r.deficit],[150,183,1.22,90,788400,0]);
near(r.water,8.330933769);
const campus=c.parseCampusShare(url(mixed));
const rack={v:1,units:42,items:[['gpu',1],['server',9],['storage',11],['switch',15],['cdu',16],['ups',21],['pdu',24]],load:65,limit:30,air:15,water:24,supply:21,buffer:500,threshold:45};
const t=c.campusMetrics(campus,rack).comparison;
assert.equal(t.count,10238);near(t.peak,14.65);near(t.requested,10.1);
near(t.peakMW,149.9867);near(t.rackMW,103.4038);near(t.differenceMW,13.4038);near(t.equivalent,68.94197952);
assert.equal(c.campusMetrics(campus,{...rack,items:[]}).comparison,null);
assert.equal(c.campusMetrics({...campus,blocks:[]},rack).comparison,null);
const exact=c.campusMetrics(campus,{...rack,items:[['server',1]],load:60}).comparison;
assert.equal(exact.count,125000);assert.equal(exact.differenceMW,0);
""")

def test_campus_market_snapshot():
    markets=campus_markets()
    assert len(set(markets))==len(markets)
    run_campus_test(r"""
for(const market of JSON.parse(require('node:fs').readFileSync(0,'utf8'))){
 assert.equal(c.parseCampusShare(url([market,80,'none',[hall]])).market,market);
}
""",markets)
