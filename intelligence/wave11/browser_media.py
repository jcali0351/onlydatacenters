"""Check cutaways and local-only field photo pins using the public in-memory projection.

Run from the repository root with the Playwright, Pillow, pytest and FastAPI dependencies.
Pass --films to exercise all twelve orbits and both catalog category headers instead.
All browser requests are served by the test harness without touching a running deployment.
"""
import io
import json
import mimetypes
import sqlite3
import sys
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / 'intelligence'), str(ROOT / 'intelligence/wave3')]
import wave3
from conduit import engine
from wave8.routers import foundry
from wave8.scripts import hardware_media_sync as media
from wave8.services.hardware_compat import TITLES, evaluate, report_text
from wave11 import load_foundry
from wave11.test_wave11_seed import live_catalog

ORIGIN = 'https://foundry.invalid'
SAMPLES = {
    'network_switch': 'cisco-n9k-c93180yc-ex',
    'network_optics': 'arista-osfp-800g-2xdr4',
    'liquid_cooling': 'vertiv-xdu-1350',
    'cooling_manifold': 'parker-hannifin-uqd04',
    'metering_acoustics': 'sel-sel-735',
    'power_distribution': 'ubiquiti-usp-pdu-pro',
    'power_800v_ups': 'eaton-9395xr',
    'battery_storage': 'fluence-smartstack-7-5mwh',
    'generation_backup': 'caterpillar-3516e-3000ekw',
    'transformer_substation': 'eaton-cooper-padmount-2500kva',
    'compute_rack': 'rack',
    'enclosure_floor': 'schneider-electric-ar3100b2',
}


def check_films(page, requests, errors):
    """Run the actual catalog and directory movie player, including link restoration."""
    caption = 'Studio Engineering Reference Footage — Equipment Class Overview'
    movie = page.locator('.odc-video video')
    toggle = page.locator('.odc-video .odc-play')
    picker = page.locator('.odc-video .odc-film-name')

    def poster(key):
        expect(page.locator('.odc-video')).to_have_count(1)
        expect(page.locator('.odc-film-label')).to_have_text(caption)
        expect(picker).to_have_value(key)
        assert movie.evaluate("""async(v,key)=>{
          const img = new Image(); img.src = v.poster; await img.decode();
          return v.poster.endsWith('/categories/'+key+'.webp') && img.naturalWidth===1280 &&
                 v.muted && v.loop && v.playsInline && v.preload==='none';
        }""", key)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors, errors

    def playing(key):
        poster(key)
        movie.evaluate("v=>v.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_function("""key=>{
            const v=document.querySelector('.odc-video video');
            return v.currentSrc.endsWith('/categories/'+key+'.mp4') && v.duration===8 &&
                   !v.paused && v.readyState>=2 && v.currentTime>0;
        }""", arg=key)
        expect(toggle).to_have_text('Pause')

    def fallback():
        page.wait_for_function("""()=>{
            const v=document.querySelector('.odc-video video');
            return v.paused && !v.hasAttribute('src');
        }""")
        assert not errors, errors

    for path, select in [('/tech/hardware','#category8'),('/tech/vendors','#line8')]:
        url = ORIGIN + path + '?category=liquid_cooling'
        page.goto(url)
        expect(page.locator(select)).to_have_value('liquid_cooling')
        expect(page.locator('main h1')).to_contain_text(TITLES['liquid_cooling'])
        playing('liquid_cooling')
        page.locator(select).select_option('')
        assert 'category=' not in page.url
        playing('compute_rack')
        keys = picker.locator('option').evaluate_all("options=>options.map(o=>o.value).filter(v=>!v.startsWith('tour-'))")
        assert set(keys) == set(SAMPLES) and len(keys) == 12
        for key in keys:
            picker.select_option(key)
            playing(key)
        for key, title in TITLES.items():
            page.locator(select).select_option(key)
            expect(page.locator('main h1')).to_contain_text(title)
            assert parse_qs(urlsplit(page.url).query)['category'] == [key]
            playing(key)
        page.locator(select).select_option('')
        playing('compute_rack')
        toggle.click()
        expect(toggle).to_have_text('Play')
        assert movie.evaluate('v=>v.paused')
        toggle.click()
        playing('compute_rack')
        page.evaluate("scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
        page.wait_for_function("""()=>{
            const v=document.querySelector('.odc-video video');
            return v.getBoundingClientRect().bottom<0 && v.paused;
        }""")
        playing('compute_rack')
        page.evaluate("odcPreferences.set('motion','off')")
        fallback()
        page.evaluate("odcPreferences.set('motion','on')")
        playing('compute_rack')
        page.emulate_media(media='print')
        expect(movie).to_be_hidden()
        page.emulate_media(media='screen')
        page.emulate_media(reduced_motion='reduce')
        requests.clear()
        page.goto(url)
        poster('liquid_cooling')
        fallback()
        expect(toggle).to_be_disabled()
        assert not any(p.endswith('.mp4') for p in requests)
        page.emulate_media(reduced_motion='no-preference')
        playing('liquid_cooling')
        page.evaluate("""()=>{Object.defineProperty(navigator.connection,'saveData',{value:true,configurable:true});
                         navigator.connection.dispatchEvent(new Event('change'))}""")
        fallback()
        expect(toggle).to_be_enabled()
        toggle.click()
        playing('liquid_cooling')
        assert not errors, errors
        print(page.viewport_size['width'], path, '12 orbits, 8 filters, visibility, print and motion passed', flush=True)
    page.add_init_script("Object.defineProperty(navigator.connection,'saveData',{value:true})")
    for path in ['/tech/hardware','/tech/vendors']:
        requests.clear()
        page.goto(ORIGIN+path+'?category=power_800v_ups')
        poster('power_800v_ups')
        fallback()
        assert not any(p.endswith('.mp4') for p in requests)


def main():
    db = live_catalog()
    load_foundry.load_reviewed(db)
    media.register(db)
    wave3.hardware = wave3.catalog = lambda: []

    def copy():
        view = sqlite3.connect(':memory:')
        view.row_factory = sqlite3.Row
        db.backup(view)
        return view

    foundry.connection = copy
    models = {path.stem: path for path in (ROOT / 'static/models/glb').glob('*.glb')}
    categories = sorted(p.stem for p in (ROOT/'static/media/categories').glob('*.mp4'))
    assert set(categories) == set(SAMPLES)
    tours = {p.stem: json.loads(p.read_bytes())['chapters'] for p in (ROOT/'static/media/tours').glob('*.json')}
    assert set(models) == set(SAMPLES)
    assert all(path.stat().st_size < 650000 for path in models.values())
    requests, errors = [], []

    def route(handler):
        req = handler.request
        u = urlsplit(req.url)
        path = u.path
        if u.hostname != 'foundry.invalid':
            errors.append('External request')
            return handler.abort()
        requests.append(path)
        if path.startswith('/tech/hardware/') or path in ('/tools/bom-studio','/tech/hardware','/tech/vendors'):
            slug = path.rsplit('/', 1)[1] if path.startswith('/tech/hardware/') else ''
            response = foundry.page(SimpleNamespace(url=u), sku=slug)
            html = engine(response.body.decode(), path)
            return handler.fulfill(content_type='text/html', body=html)
        if path == '/spotter':
            return handler.fulfill(content_type='text/html', body=engine(wave3.html(path), path))
        if path == '/api/v1/intelligence/pulse':
            return handler.fulfill(json={'facilities': 1})
        if path == '/static/odc-assets.json':
            return handler.fulfill(json={'models':sorted(models), 'categories':categories, 'tours':tours})
        if path == '/api/v1/foundry/search':
            if u.query != 'scope=pins':
                query = parse_qs(u.query)
                return handler.fulfill(json=foundry.lookup(q=query.get('q',[''])[0],
                    category=query.get('category',[''])[0], offset=int(query['offset'][0])))
            assert u.query == 'scope=pins' and req.method == 'GET'
            result = foundry.lookup(scope='pins')
            assert all(set(r) == {'sku_id', 'sku_name', 'vendor_name'} for r in result['items'])
            return handler.fulfill(json=result)
        if path == '/api/v1/foundry/check':
            return handler.fulfill(content_type='application/json',
                                   body=report_text(evaluate(db, **req.post_data_json)))
        if path.startswith('/static/img/hardware/'):
            target = media.DEST / Path(path).name
        elif path.startswith('/foundry-assets/'):
            target = foundry.ROOT / Path(path).name
        elif path.startswith('/wave3/'):
            target = wave3.root / Path(path).name
        else:
            target = ROOT / path.removeprefix('/studio/').lstrip('/')
        if not target.is_file():
            errors.append('Missing '+path)
            return handler.abort()
        mime = 'application/javascript' if path.endswith('.js') else mimetypes.guess_type(str(target))[0]
        return handler.fulfill(path=target, content_type=mime or 'application/octet-stream')

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', args=['--enable-gpu'])
        for width, height in [(1440, 900), (1280, 712), (390, 844)]:
            context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=width < 500)
            context.route('**/*', route)
            page = context.new_page()
            page.set_default_timeout(10000)
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.on('console', lambda msg: errors.append(msg.text[:160]) if msg.type == 'error' else None)
            page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
            if '--films' in sys.argv:
                check_films(page, requests, errors)
                context.close()
                continue
            page.goto(ORIGIN+'/tech/hardware/caterpillar-3516c-2500ekw')
            expect(page.locator('#workshop article')).to_contain_text('79 dB(A)')
            expect(page.locator('#workshop article')).to_contain_text('74 dB(A)')
            expect(page.locator('#workshop article a[href="/tools/permit-physics"]')).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for model, slug in SAMPLES.items():
                requests.clear()
                page.goto(ORIGIN+'/tech/hardware/'+slug)
                tab = page.locator('#odc-model-tab')
                expect(tab).to_be_visible()
                assert not any(path.endswith('.glb') or 'draco' in path or 'three.module' in path for path in requests)
                if model == 'network_switch':
                    assert page.locator('#lens8 img').evaluate('el=>el.naturalWidth===1200')
                    sizes = page.evaluate("""async()=> {
                        const data = JSON.parse(document.getElementById('inventory').textContent);
                        return Promise.all(data.photos.map(async p=>Promise.all(
                            [p.local_webp_thumb,p.local_webp_stage,p.local_webp_loupe].map(async src=>{
                                const img=new Image();img.src=src;await img.decode();return img.naturalWidth;
                            }))));
                    }""")
                    assert sizes and all(row == [480, 1200, 2400] for row in sizes)
                    expect(page.locator('#odc-product a').last).to_have_attribute('href','https://creativecommons.org/licenses/by-sa/4.0/')
                tab.click()
                panel = page.locator('#odc-cutaway')
                expect(panel).to_have_attribute('data-ready','true', timeout=10000)
                expect(panel).to_have_attribute('data-model', model)
                assert [path for path in requests if path.endswith('.glb')] == ['/static/models/glb/'+model+'.glb']
                expect(panel).to_contain_text('Generic 3D engineering reference model for this equipment class — not a vendor-specific photograph')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                if model == 'network_switch':
                    spin = page.locator('[data-spin]')
                    expect(spin).to_have_text('Pause orbit')
                    spin.click()
                    expect(spin).to_have_text('Start orbit')
                    page.locator('#odc-cutaway input').fill('49')
                    expect(panel.locator('output')).to_have_text('49%')
                    page.locator('[data-reset]').click()
                    expect(panel.locator('output')).to_have_text('0%')
                    spin.click()
                    page.evaluate("odcPreferences.set('motion','off')")
                    expect(spin).to_be_disabled()
                    page.evaluate("odcPreferences.set('motion','on')")
                    expect(spin).to_be_enabled()
                    page.emulate_media(reduced_motion='reduce')
                    expect(spin).to_be_disabled()
                    page.emulate_media(reduced_motion='no-preference')
                    page.emulate_media(media='print')
                    expect(panel).to_be_hidden()
                    expect(page.locator('#odc-product')).to_be_visible()
                    page.emulate_media(media='screen')
                    page.locator('#odc-photo-tab').click()
                    tab.click()
                    assert len([path for path in requests if path.endswith('.glb')]) == 1
                assert not errors, errors
            print(width, '12 models pass', flush=True)
            page.add_init_script("""const orig=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(type,...args){
                  return type==='webgl2'?null:orig.call(this,type,...args)}""")
            page.goto(ORIGIN+'/tech/hardware/'+SAMPLES['network_switch'])
            page.locator('#odc-model-tab').click()
            expect(page.locator('#odc-cutaway')).to_have_attribute('data-ready','false')
            page.locator('#odc-photo-tab').click()
            expect(page.locator('#lens8 img')).to_be_visible()
            page.goto(ORIGIN+'/spotter')
            page.wait_for_load_state('networkidle')
            requests.clear()
            buf = io.BytesIO()
            im = Image.new('RGB', (640, 480), 'white')
            exif = Image.Exif()
            exif[270] = 'private test note'
            im.save(buf, 'JPEG', exif=exif)
            upload = {'name':'private.jpg','mimeType':'image/jpeg','buffer':buf.getvalue()}
            page.locator('#file').set_input_files(upload)
            spot = page.locator('.spotter-bom')
            expect(spot).to_be_visible()
            spot.locator('input').fill('usp-pdu-pro')
            spot.locator('[data-place]').click()
            page.locator('.spotter-pins').click(position={'x':51,'y':62})
            spot.locator('[data-center]').click()
            spot.locator('input').fill('xdu 1350')
            spot.locator('[data-center]').click()
            link = spot.locator('a')
            expect(link).to_be_visible()
            assert parse_qs(urlsplit(link.get_attribute('href')).query)=={
                'bom':['ubiquiti-usp-pdu-pro:2,vertiv-xdu-1350:1']}
            spot.locator('li button').first.click()
            assert parse_qs(urlsplit(link.get_attribute('href')).query)=={
                'bom':['ubiquiti-usp-pdu-pro:1,vertiv-xdu-1350:1']}
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            spot.locator('[data-visibility]').click()
            expect(page.locator('.spotter-pins')).to_be_hidden()
            canvas = page.locator('#clean canvas')
            canvas.scroll_into_view_if_needed()
            box = canvas.bounding_box()
            page.mouse.move(box['x']+box['width']*.25, box['y']+box['height']*.25)
            page.mouse.down()
            page.mouse.move(box['x']+box['width']*.75, box['y']+box['height']*.75)
            page.mouse.up()
            expect(page.locator('#photoSave')).to_be_hidden()
            page.locator('#makeSafe').click()
            with page.expect_download() as file:
                page.locator('#photoSave').click()
            raw = Path(file.value.path()).read_bytes()
            out = Image.open(io.BytesIO(raw))
            assert not out.getexif() and b'private test note' not in raw
            assert max(out.getpixel((320,240)))<4 and min(out.getpixel((20,20)))>250
            assert not requests, requests
            with page.expect_popup() as bill:
                link.click()
            worksheet = bill.value
            expect(worksheet.locator('[data-qty]')).to_have_count(2)
            expect(worksheet.locator('#result8')).to_contain_text('$279')
            worksheet.close()
            page.locator('#file').set_input_files(upload)
            expect(page.locator('.spotter-bom a')).to_be_hidden()
            assert not errors, errors
            print(width,'3D fallback, photo privacy and unpriced BOM handoff pass', flush=True)
            context.close()
        browser.close()
    db.close()


if __name__ == '__main__':
    main()
