"""Compare the staged archive, server-sent event and interactive map."""
import json,os,io,time
from pathlib import Path
from urllib.request import urlopen,Request
from pypdf import PdfReader
from playwright.sync_api import sync_playwright,expect

base='http://127.0.0.1:18809'
proof=Path('proof')
proof.mkdir(exist_ok=True)

with urlopen(base+'/api/v1/twin/observations',timeout=12) as f:sample=json.load(f)
with urlopen(base+'/api/v1/stream',timeout=12) as f:
    assert f.headers.get_content_type()=='text/event-stream'
    for _ in range(8):
        line=f.readline().decode().strip()
        if line.startswith('id: '):ident=line.split(' ',1)[1]
        if line.startswith('data: '):
            assert json.loads(line[6:])['batch']==sample['batch']
            break
    else:raise AssertionError('No initial event')
with urlopen(Request(base+'/api/v1/stream',headers={'Last-Event-ID':ident}),timeout=12) as f:
    assert b'keep-alive' in b''.join(f.readline() for _ in range(3))
assert not {'pdb','nets','ix','verified_specs'}.intersection(str(k) for e in sample['streams']['seismic']['items'] for k in e)

def check(b,w):
    p=b.new_page(viewport=dict(width=w,height=900 if w>450 else 844),
        reduced_motion='reduce' if w<450 else 'no-preference')
    p.set_default_timeout(8500)
    p.add_init_script("""window.subscriptions=[];
       window.EventSource=class extends EventSource{
       constructor(...args){super(...args);subscriptions.push(this)}
       }""")
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:280]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e.stack)[:400]))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    e=lambda x:p.locator('#'+x)
    try:
        p.goto(base+'/live/nerve')
        expect(e('connection')).to_contain_text('Listening')
        data=sample['streams']
        entries=data['seismic']['items']
        expect(e('events').locator('button')).to_have_count(len(entries))
        expect(e('kp').locator('svg rect')).to_have_count(len(data['kp']['items']))
        if data['tropical']['status']!='recent':expect(e('nhc')).to_contain_text('No current storm count')
        assert not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth')<=w
        p.wait_for_timeout(1100)
        p.screenshot(path=proof/('nerve-'+str(w)+'.png'),full_page=True)
        if w>500:
            for fmt in ('Letter','A4'):
                raw=p.pdf(format=fmt,print_background=True)
                (proof/('nerve-'+fmt+'.pdf')).write_bytes(raw)
                doc=PdfReader(io.BytesIO(raw))
                assert len(doc.pages)==1,fmt
                assert 'USGS summary' in doc.pages[0].extract_text()
        e('watch').click()
        assert p.evaluate('subscriptions.at(-1).readyState')==2
        e('watch').click()
        expect(e('connection')).to_contain_text('Listening')
        assert p.evaluate('subscriptions.length')>=2
        e('distance').select_option('2')
        e('mag').select_option('4.5')
        large=[q for q in entries if q['mag']>=4.5]
        expect(e('events').locator('button')).to_have_count(len(large))
        if large:
            e('events').locator('button').last.click()
            expect(e('picked')).to_contain_text(large[-1]['place'])
            assert '/eventpage/'+large[-1]['id'] in e('picked').locator('a').get_attribute('href')
            assert int(e('picked').locator('[data-end]').get_attribute('data-end'))==large[-1]['counts'][2]
        e('theme').click()
        e('lens').click()
        assert p.evaluate('document.documentElement.scrollWidth')<=w
        assert not errors,errors
        print(w,len(entries),len(large),'passed',flush=True)
    finally:
        if errors:print(errors,flush=True)
        p.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.getenv('ODC_BROWSER','msedge'),headless=True)
    for w in (1440,390):check(b,w)
    b.close()
