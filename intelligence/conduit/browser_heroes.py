"""Read-only public route checks with local navigation and film assets in the browser.

From the workspace, run python -B intelligence/conduit/browser_heroes.py
or add --routes /live/grid /directory.html --widths 1440 390 --motion --shots PATH.
Use --published after release to test the public assets with no local interception.
No files are written unless --shots is given. GET and HEAD only, no external hosts.
"""
import argparse
import asyncio
import json
import re
import runpy
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

SITE = Path(__file__).resolve().parents[2]
ROUTES = ['/', *runpy.run_path(str(SITE / 'intelligence/conduit/registry.py'))['ROUTES']]
EXCLUDE = {
    # Existing film heroes and interactive, prominently placed films
    '/', '/forum', '/tools.html', '/ai-hub.html', '/ai.html', '/tech/hardware', '/tech/vendors',
    # Dedicated globe, game and mode-selection screens
    '/twin', '/intel/globe', '/manufacturing.html', '/studio/circuit.html', '/studio/', '/studio/arcade.html', '/studio/engineer.html', '/campus-3d.html',
    # Their own visual headers or task-first worksheets
    '/jobs/', '/tools/bom-studio', '/tech/hardware/compare'
}
import os
ORIGIN = os.environ.get('ODC_KINETIC_BASE', 'https://odcmatrix.com').rstrip('/')
if ORIGIN != 'https://odcmatrix.com' and urlsplit(ORIGIN).hostname not in ('localhost','127.0.0.1','::1'):
    raise ValueError('Use the public site or a loopback preview')
SIZES = {1440:900, 1280:712, 1024:768, 390:844, 320:740}
METRICS = """() => {
  const q = s=>document.querySelector(s);
  const hero=q('.odc-cinema'), h=q('main h1'), v=q('.odc-cinema__film'), b=q('.odc-cinema__toggle');
  const box=e=>e.getBoundingClientRect(), r=hero && box(hero), t=h && box(h);
  const exceeds=(a,b)=>a.left<b.left-1 || a.right>b.right+1 || a.top<b.top-1 || a.bottom>b.bottom+1;
  const overlap=(a,b)=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
  const p = hero?.querySelector(':scope > p');
  return {n:document.querySelectorAll('main h1').length,
    heroes:document.querySelectorAll('.odc-cinema').length,key:hero?.dataset.hero,
    title:!!h && !!hero?.contains(h) && !!h.innerText.trim(), overflow:document.documentElement.scrollWidth-innerWidth,
    top:r&&Math.round(r.top), height:r&&Math.round(r.height), bottom:r&&Math.round(r.bottom),
    clip:r && (!t || exceeds(t,r) || (p && exceeds(box(p),r)) || hero.scrollWidth>hero.clientWidth+1),
    conflict:r&&t&&!b.hidden && (overlap(t,box(b)) || (p && overlap(box(p),box(b)))),
    mute:v?.muted, poster:v?.poster, source:v?.getAttribute('src'), paused:v?.paused, hidden:b?.hidden,
    sticky:r && r.top<box(q('#odc-busbar')).bottom-1, console:!!q('#odc-console')};
}"""


async def wait_for_video(page, playing):
    for _ in range(65):
        if await page.evaluate("() => { const v=document.querySelector('.odc-cinema__film'); return v && !v.paused && v.currentTime>0 }") == playing:
            return
        await page.wait_for_timeout(100)
    raise ValueError('Video did not '+('play' if playing else 'pause'))


async def main(args):
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel='msedge', headless=True)
        context = await browser.new_context(reduced_motion='no-preference' if args.motion or args.save_data else 'reduce',
                                            service_workers='block', viewport=dict(width=args.widths[0],height=SIZES.get(args.widths[0],900)))
        if args.save_data:
            await context.add_init_script("Object.defineProperty(navigator.connection,'saveData',{value:true})")
        if args.theme == 'light':
            await context.add_init_script("localStorage.setItem('odcTheme','light')")
        shared = {'/static/js/odc-busbar.js','/static/css/odc-busbar.css',
                  '/static/js/odc-heroes.js','/static/css/odc-heroes.css'}
        async def intercept(route):
            req, u = route.request, urlsplit(route.request.url)
            if req.method not in {'GET','HEAD'} or u.netloc != urlsplit(ORIGIN).netloc:
                return await route.abort()
            if not args.published and u.path in shared:
                return await route.fulfill(path=SITE / u.path[1:], content_type='text/css; charset=utf-8' if u.path.endswith('.css') else 'application/javascript; charset=utf-8')
            if not args.published and re.fullmatch(r'/(static/media/heroes|brand/films)/[a-z]+\.(mp4|webp)',u.path):
                asset = SITE / (u.path[1:] if u.path.startswith('/static') else u.path[1:].replace('brand/films','cms/midnight/films'))
                if args.staged_films and not asset.is_file() and '/heroes/' in u.path:
                    asset = args.staged_films / asset.name
                if not asset.is_file():
                    return await route.fulfill(status=404)
                return await route.fulfill(path=asset, content_type='video/mp4' if u.path.endswith('.mp4') else 'image/webp')
            await route.continue_()
        await context.route('**/*',intercept)
        limit = asyncio.Semaphore(args.concurrency)
        errors, checks = [], []

        async def visit(path):
            async with limit:
                page = await context.new_page()
                page.set_default_timeout(7000)
                notes = []
                page.on('pageerror',lambda e: notes.append(str(e)[:100]))
                page.on('response',lambda r:notes.append('missing '+urlsplit(r.url).path)
                        if r.status>=400 and '/heroes/' in r.url else None)
                expected = path not in EXCLUDE
                try:
                    resp = await page.goto(ORIGIN+path,wait_until='domcontentloaded',timeout=35000)
                    if resp.status != 200:
                        raise ValueError('HTTP '+str(resp.status))
                    if expected:
                        await page.locator('.odc-cinema').wait_for(timeout=16000)
                    await page.evaluate('document.fonts.ready')
                    await page.wait_for_timeout(220)
                    if expected and args.motion and not args.save_data:
                        await wait_for_video(page,True)
                    for width in args.widths:
                        if width != page.viewport_size['width']:
                            await page.set_viewport_size(dict(width=width,height=SIZES.get(width,900)))
                            await page.wait_for_timeout(180)
                        m = await page.evaluate(METRICS)
                        bad = []
                        if m['heroes']!=int(expected): bad.append('presence')
                        if expected:
                            if not m['title'] or m['n']!=1: bad.append('heading')
                            if m['overflow']>1 or m['clip'] or m['sticky'] or m['conflict']: bad.append('layout')
                            if not m['mute'] or not m['poster']: bad.append('media missing')
                            if (not args.motion or args.save_data) and (m['source'] or not m['paused']): bad.append('autoplay')
                            if not (args.motion or args.save_data) and not m['hidden']: bad.append('motion setting')
                            if not await page.evaluate("""async () => {const i=new Image(); i.src=document.querySelector('.odc-cinema__film').poster;
                                return i.decode().then(()=>i.naturalWidth>0).catch(()=>false)}"""): bad.append('poster')
                        if args.shots:
                            name = (path.strip('/') or 'home').replace('/','-')
                            await page.screenshot(path=args.shots/f'{name}-{width}.png')
                        if bad: notes.append((width,bad,m))
                        checks.append((path,width,m.get('height')))
                    if expected and (args.motion or args.save_data):
                        toggle = page.locator('.odc-cinema__toggle')
                        video = page.locator('.odc-cinema__film')
                        if args.save_data:
                            await toggle.press('Enter')
                            await wait_for_video(page,True)
                        if await page.evaluate('document.documentElement.scrollHeight > innerHeight + 600'):
                            await page.evaluate("scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
                            # A large redraw may deliver the intersection after the first frame.
                            await wait_for_video(page,False)
                            if not await video.evaluate('v=>v.getBoundingClientRect().bottom <= 0'):
                                notes.append('scroll did not move the hero out of view')
                            await page.evaluate("scrollTo({top:0,behavior:'instant'})")
                            await wait_for_video(page,True)
                        await toggle.press('Space')
                        if not await video.evaluate('v=>v.paused'): notes.append('Space pause')
                        await toggle.press('Enter')
                        await wait_for_video(page,True)
                        await page.emulate_media(reduced_motion='reduce')
                        await wait_for_video(page,False)
                except Exception as ex:
                    notes.append(str(ex)[:240])
                finally:
                    if notes: errors.append([path,notes])
                    print(path,[h for p,w,h in checks if p==path],json.dumps(notes) if notes else 'OK',flush=True)
                    await page.close()
        await asyncio.gather(*(visit(path) for path in args.routes))
        await browser.close()
        print(len(checks),'screens;',len(errors),'routes with findings')
        return int(bool(errors))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--routes',nargs='+',choices=ROUTES,default=ROUTES)
    parser.add_argument('--widths',nargs='+',type=int,default=[1440,1280,390])
    parser.add_argument('--shots',type=Path)
    parser.add_argument('--staged-films',type=Path,help='Fallback for films still in the render directory')
    parser.add_argument('--concurrency',type=int,default=4)
    parser.add_argument('--theme',choices=('light','dark'),default='dark')
    parser.add_argument('--motion',action='store_true')
    parser.add_argument('--save-data',action='store_true')
    parser.add_argument('--published',action='store_true')
    options=parser.parse_args()
    if options.shots: options.shots.mkdir(exist_ok=True,parents=True)
    sys.exit(asyncio.run(main(options)))
