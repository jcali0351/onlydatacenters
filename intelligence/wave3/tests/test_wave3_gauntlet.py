import hashlib,io,json,math,os,re,pytest
from conftest import base,home,read,data,visit,audit,routes
from PIL import Image,ExifTags,TiffImagePlugin
from playwright.sync_api import expect
from urllib.parse import urlencode,parse_qs,urlsplit
def test_01_records(points):
    test=home/'test_peeringdb_filters.py'
    if test.exists():
        assert hashlib.sha256(test.read_bytes()).hexdigest()=='5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31'
    pulse=data('pulse')
    assert len(set(x['id'] for x in points))==len(points)==pulse['facilities']>3000
    assert len(data('hardware'))==pulse['hardware']>=24
    assert len(data('catalog'))==pulse['topics']>=35
    assert sum(1 for f in points if f['mw'])==pulse['rated']>0
    assert all(set(f)<=set('id name operator lat lon town cc state status mw grid kv capacity city'.split()) and f['name'] and -90<=f['lat']<=90 and -180<=f['lon']<=180 for f in points)
    assert 'Vera Rubin' in read('/tech/hardware').decode().split('</main>')[0]
    # The engine also serves a briefing privately. Never require a public proxy for it.
    if os.getenv('ODC_BRIEFING_TEST_ORIGIN'):
        from urllib.request import urlopen
        origin=os.environ['ODC_BRIEFING_TEST_ORIGIN']
        assert urlsplit(origin).hostname in ('127.0.0.1','localhost','::1')
        with urlopen(origin+'/api/v1/intelligence/briefings/latest',timeout=12) as r:
            assert r.status==200 and json.load(r) is not None
    else:
        assert data('briefings/latest') is not None
@pytest.mark.parametrize('size',[(1440,900),(390,844)])
def test_02_pages(view,size): audit(view,routes,*size)

def number(v):return float(re.search(r'[-\d.,]+',v).group().replace(',',''))
def change(p,id,v):
    p.locator('#'+id).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
def extract(p,key):
    return number(p.locator('.metric').filter(has=p.get_by_text(key,exact=True)).locator('strong').first.inner_text())
def export(p,selector):
    with p.expect_download() as info:p.click(selector)
    return info.value.path().read_bytes()
def test_03_rack(view):
    p=view
    visit(p,'/tech/hardware')
    p.select_option('#cooling','Liquid')
    p.click('[data-pin=vr200-nvl72]')
    expect(p.locator('#pins')).to_contain_text('227 kW')
    p.click('#pins a')
    expect(p.locator('#kw')).to_have_value('227')
    assert 'vr200-nvl72' in p.url
    p.select_option('#cool','air')
    expect(p.locator('#warning')).to_contain_text('Thermal redline')
    p.select_option('#cool','dlc')
    p.select_option('#bus','800V DC')
    p.select_option('#reject','dry')
    p.click('[data-lens-value]:not([aria-pressed=true])')
    expect(p.locator('#warning')).not_to_contain_text('redline')
    change(p,'racks',4)
    assert extract(p,'Coolant flow')==pytest.approx(227*4*.8*.9*60/41.86,abs=.06)
    assert extract(p,'Copper avoided')==pytest.approx(200*.227*4*(1-54/800),abs=.06)
    assert extract(p,'Direct water')==round(227*4*.8*24*.04)
    change(p,'foot',12)
    expect(p.locator('#warning')).to_contain_text('Floor redline')
    change(p,'foot',18)
    p.select_option('#mode','MaxQ')
    expect(p.locator('#kw')).to_have_value('187')
    study=json.loads(export(p,'#json'))
    assert study['it_MW']==pytest.approx(187*4*.8/1000)
    assert b'flow_L_min,' in export(p,'#csv')
    visit(p,p.url.removeprefix(base))
    assert json.loads(export(p,'#json'))==study
def test_04_diagram_catalog(view):
    p=view
    visit(p,'/tech/stack')
    for tab,n in enumerate([9,8,7]):
        p.click('[data-tab="'+str(tab)+'"]')
        assert p.locator('#nodes button').count()==n
        for i in range(n):
            target=p.locator('#nodes button').nth(i)
            target.click()
            expect(target).to_have_attribute('aria-pressed','true')
            h=p.locator('#inspect h2').inner_text()
            assert h in target.inner_text() and h!=''
            assert p.locator('#inspect a').count()>=2
    old=p.locator('#inspect').inner_text()
    p.click('[data-lens-value]:not([aria-pressed=true])')
    assert p.locator('#inspect').inner_text()!=old
    p.click('[data-theme-switch]')
    p.click('#inspect a:first-of-type')
    p.wait_for_selector('#entries details[open]')
    expect(p.locator('html')).to_have_attribute('data-lens','engineer')
    expect(p.locator('html')).to_have_attribute('data-theme','light')
    p.fill('#filter','800V')
    expect(p.locator('#entries')).to_contain_text('800V')
    p.click('[data-theme-switch]')
    p.click('[data-lens-value]:not([aria-pressed=true])')
    expect(p.locator('html')).to_have_attribute('data-theme','dark')
    expect(p.locator('html')).to_have_attribute('data-lens','public')
def test_05_sites(view,points):
    p=view
    four=list({f['cc']:f for f in points if f['mw']}.values())[:4]
    assert len(four)==4
    visit(p,'/tools/compare?'+urlencode(dict(ids=','.join(s['id'] for s in four))))
    assert p.locator('#comparison h2').all_inner_texts()==[s['name'] for s in four]
    p.click('[data-lens-value]:not([aria-pressed=true])')
    assert not re.search(r'Networks / IXs|PeeringDB ID',p.locator('#comparison').inner_text())
    import csv
    rows=list(csv.reader(io.StringIO(export(p,'#siteCsv').decode('utf-8-sig'))))
    assert rows[0]==['site','operator','metro','region','status','operating_site_mw',
                     'full_buildout_site_mw','operating_it_mw','as_of','record']
    assert len(rows)==len(four)+1 and all(len(r)==len(rows[0]) for r in rows)
    p.click('[data-lens-value]:not([aria-pressed=true])')
    p.click('[data-drop="1"]')
    assert p.locator('#comparison article').count()==3
    a,b=four[:2]
    visit(p,'/tools/latency?'+urlencode(dict(a=a['id'],b=b['id'])))
    p.click('[data-lens-value]:not([aria-pressed=true])')
    p1,p2=map(math.radians,[a['lat'],b['lat']])
    km=6371*math.acos(math.sin(p1)*math.sin(p2)+math.cos(p1)*math.cos(p2)*math.cos(math.radians(a['lon']-b['lon'])))
    assert extract(p,'Optical floor')==pytest.approx(km/100,abs=.00051)
    assert extract(p,'Round trip')==pytest.approx(1.3*km/100+.5,abs=.00051)
    visit(p,'/tools/impact?mw=300&util=80')
    assert extract(p,'Grid peak')==354
    wet=extract(p,'Household water')
    p.select_option('#type','dry')
    assert extract(p,'Grid peak')==336
    assert extract(p,'Household water')==pytest.approx(wet/45,abs=1)
    assert p.locator('#water b').all_inner_texts()==['10,368,000 L','3,744,000 L','230,400 L']
def test_06_search(view,points):
    p=view
    visit(p,'/intel/globe')
    assert p.locator('#panel').is_hidden()
    p.click('#hud')
    assert p.locator('#panel').is_visible()
    p.click('#hud')
    f=next(s for s in points if len(s['name'])>9 and sum(r['name']==s['name'] for r in points)==1)
    for query,path in [('Rubin','/tech/hardware'),('800V','/tech/catalog'),(f['name'],'/intel/globe')]:
        p.keyboard.press('Control+k')
        p.fill('#odc-q',query)
        hit=p.locator('#odc-results a[href^="'+path+'?"]').first
        expect(hit).to_be_visible()
        hit.press('Enter')
        p.wait_for_url('**'+path+'?*')
        p.wait_for_load_state('networkidle',timeout=25000)
    expect(p.locator('#lookup h2')).to_have_text(f['name'])
    assert f"{len(points):,}" in p.locator('#odc-busbar .odc-pulse').inner_text()
    p.click('#lookup a:first-child')
    expect(p.locator('#comparison h2')).to_have_text(f['name'])
def test_07_photos_privacy(view):
    p=view
    visit(p,'/spotter')
    files=json.loads((home/'wave3/photos.json').read_text())
    for tag,caption,source in files:
        i=Image.open(io.BytesIO(read('/wave3/'+tag+'.webp')))
        assert not i.getexif() and 'xmp' not in i.info
    img=Image.open(home/'wave3'/f'{files[0][0]}.webp').resize((640,400))
    exif=Image.Exif()
    r=TiffImagePlugin.IFDRational
    exif[34853]={1:'N',2:(r(10),r(12),r(5)),3:'W',4:(r(28),r(2),r(0))}
    exif[270]='TEST_METADATA_ODC'
    buf=io.BytesIO()
    img.save(buf,format='JPEG',exif=exif)
    assert Image.open(buf).getexif().get_ifd(34853)[1]=='N'
    network=[]
    p.on('request',lambda req:network.append(req.url) if req.url.startswith('http') else None)
    p.set_input_files('#file',dict(name='gps.jpg',mimeType='image/jpeg',buffer=buf.getvalue()))
    expect(p.locator('#feedback')).to_have_text('New JPEG ready. Metadata removed.')
    out=export(p,'#clean a')
    cleaned=Image.open(io.BytesIO(out))
    assert cleaned.size==(640,400) and not cleaned.getexif() and b'Exif' not in out and b'TEST_METADATA_ODC' not in out and b'http://ns.adobe' not in out
    p.set_input_files('#file',dict(name='bad.jpg',mimeType='image/jpeg',buffer=b'<svg></svg>'))
    expect(p.locator('#feedback')).to_contain_text('Rejected')
    assert not network and p.locator('#clean a').count()==0
    for url in routes+['/wave3/app.js','/wave3/style.css']:
        body=read(url).decode()
        assert not re.search(r'\b(request a quote|postgres(?:ql)?|mysql|redis|docker|kubernetes|generated by ai|ai.generated content|celery|nginx|reactjs|next\.js|vue\.js)\b',body,re.I)
        if os.getenv('ODC_PRIVATE_NAME'):assert os.getenv('ODC_PRIVATE_NAME').lower() not in body.lower()
