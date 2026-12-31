"""ENGINEER-001 source and deterministic math/validation contract tests."""
import subprocess
from pathlib import Path
from .engineering_page import render, PATH
ROOT=Path(__file__).resolve().parents[2]

def test_real_renderer_links_and_assets():
    page=render().decode('utf8')
    assert PATH=='/engineering.html'
    assert '@@' not in page
    assert 'rel="canonical" href="https://odcmatrix.com/engineering.html"' in page
    for url in ['/studio/rack.html','/tools/rack-lab','/tools/campus-builder','/campus-3d.html','/tech/hardware/compare','/tools/bom-studio','/tools/fiscal-ledger','/tools/permit-physics','/legal/global-compliance','/static/js/odc-engineering.js?v=2','/static/css/odc-engineering.css?v=2']:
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
