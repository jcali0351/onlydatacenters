"""Browser checks for held pages against an in-memory study. No public HTTP traffic."""
import argparse
from contextlib import closing, contextmanager
from pathlib import Path
import sqlite3
import sys
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT), str(ROOT/'wave4')]
from wave7.scripts import seed_wave7 as seed
from wave7.routers import public_records as records, wave7_legal as legal
from wave7.services import legal_math

BASE = 'https://charter.invalid'
FIELDS = {'office': 'probe-office', 'project': 'probe-project <b>literal</b>', 'dates': 'probe-period'}


@contextmanager
def study():
    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        seed.prepare(db, study=True)

        @contextmanager
        def local():
            yield db

        with patch.object(legal, 'preview', return_value=True), patch.object(legal, 'lessons', return_value=False), \
                patch.object(legal, 'database', local):
            yield db


def fixtures():
    pages = {path: records.render(path).body.replace(b'@@BUSBAR@@', b'')
             for path in (records.LETTERS, records.FILES)}
    assets = {'/wave7/'+name: ROOT/'wave7/static'/folder/name for name, folder in legal.ASSETS.items()}
    for prefix, folder, names in (
            ('/wave3/', 'wave3/wave3', ('odc-still.png', 'inter.woff2', 'style.css')),
            ('/wave4/', 'wave4/wave4/static', ('command.css', 'models.js', 'odc-factcard.js', 'command.js'))):
        assets.update({prefix+name: ROOT/folder/name for name in names})
    return pages, assets


def cases(db):
    docs = records.documents(records.LETTERS)
    for row in docs['orders']:
        code = row['code']
        for agency in docs['offices']:
            if ((code in ('EU', 'UK')) == (agency == 'EU/UK EIR') and
                    (code == 'FED') == (agency == 'Federal EPA/USACE/FERC')):
                letter = legal_math.build_foia_request(code, agency, FIELDS['project'], db=db, study=True,
                                                       recipient=FIELDS['office'], period=FIELDS['dates'])
                yield dict(code=code, agency=agency, expected=letter['letter'])


def probe(channel):
    from playwright.sync_api import sync_playwright
    requests, errors = [], []
    with study() as db:
        pages, assets = fixtures()
        samples = list(cases(db))
        filings = records.documents(records.FILES)['rows']

    def intercept(route):
        req = route.request
        path = urlsplit(req.url).path
        if req.method == 'GET' and req.url.startswith(BASE + '/'):
            if req.url == BASE + path and path in pages:
                route.fulfill(content_type='text/html', body=pages[path])
                return
            if path in assets and req.url.split('?')[0] == BASE + path:
                route.fulfill(path=assets[path])
                return
        errors.append('unexpected network traffic')
        route.abort()

    with sync_playwright() as engine:
        browser = engine.chromium.launch(channel=channel, headless=True)
        context = browser.new_context(service_workers='block')
        context.route('**/*', intercept)
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        page.on('request', lambda req: requests.append((req.method, req.url)))
        # No clipboard writes to the operating system.
        page.add_init_script("""Object.defineProperty(navigator, 'clipboard', {
          value:{writeText:async s=>window.draftCopy=s}})""")
        for width, height in [(1440, 900), (1280, 712), (390, 844)]:
            page.set_viewport_size(dict(width=width, height=height))
            page.goto(BASE + records.FILES)
            page.evaluate('document.fonts.ready')
            assert page.locator('#links .filing-tier').count() == len(filings)
            assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
            for item in filings:
                page.locator('[data-id="'+item['slug']+'"]').click()
                assert page.locator('#case-output .filing-tier').get_attribute('data-tier') == item['confidence_tier']
                assert page.locator('#case-output .cite a').get_attribute('href') == item['source_url']
            page.goto(BASE + records.LETTERS)
            page.evaluate('document.fonts.ready')
            page.wait_for_load_state('networkidle')
            requests.clear()
            page.select_option('#code', 'VA')
            page.select_option('#agency', 'PUC')
            for field, value in FIELDS.items():
                page.fill('#'+field, value)
            page.click('#save')
            with page.expect_download() as download:
                page.click('#letterfile')
            copy = page.evaluate('window.draftCopy')
            assert all(val in copy for val in FIELDS.values()) and legal_math.NOTICE in copy
            assert download.value.path().read_text(encoding='utf-8') == copy
            assert page.locator('#letter b').count() == 0
            assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
            if width == 1440:
                result = page.evaluate("""entries=>{
                   const $=id=>document.getElementById(id);
                   for(const [i,x] of entries.entries()){
                     $('code').value=x.code;$('code').onchange();
                     $('agency').value=x.agency;$('agency').onchange();
                     $('office').value='probe-office';$('office').oninput();
                     if($('letter').textContent!==x.expected)return i;
                   }
                   return -1
                }""", samples)
                assert result == -1, f'Parity check failed for {samples[result]["code"]}'
            page.emulate_media(media='print')
            assert page.locator('#letter').is_visible() and page.locator('.notice').is_visible()
            assert not page.locator('#inputs').is_visible()
            page.emulate_media(media='screen')
            page.wait_for_timeout(300)
            assert not requests and page.url == BASE + records.LETTERS, (requests, page.url)
            assert not page.evaluate('localStorage.length + sessionStorage.length')
            assert not context.cookies()
            assert not errors, errors
        context.close()
        browser.close()
    print(f'{len(samples)} matching drafts, {len(filings)} source-linked records, 3 viewports, print, zero editing requests.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', default=None, help='Optional Chromium channel, e.g. msedge')
    probe(parser.parse_args().channel)
