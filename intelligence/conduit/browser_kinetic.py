"""Read-only Kinetic release sweep. Keep reports outside the checkout.

python browser_kinetic.py http://127.0.0.1:18912 report.json --shots screenshots
python browser_kinetic.py https://odcmatrix.com live.json --live --shots live-shots

The pytest contract checks exact mark geometry, unlock timing and asset hashes.
This runner checks delivered HTML, interactions, responsive media and rendering.
"""
from argparse import ArgumentParser
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import json
import os

from playwright.sync_api import sync_playwright


PAGES = {
    '/': '.mx-film video',
    '/tech/catalog': '#entries .entry[open] svg',
    '/tech/hardware': '#rows8.grid8 article',
    '/tools/rack-lab': '#results .metric',
    '/jobs/': '#cb-jobs .cb-row',
    '/forum': '.topic .discussion',
}
SIZES = {1440: 900, 1280: 712, 390: 844}
BRAND = '#odc-busbar .odc-brand'

PROBE = """() => {
  const log=window.odcAudit={audio:0, trace:[], nodes:0, mediaErrors:[], transitions:0};
  for(const key of ['AudioContext','webkitAudioContext']) if(window[key]) {
    window[key]=new Proxy(window[key],{construct(cls,args){
      log.audio++;
      return Reflect.construct(cls,args);
    }});
  }
  document.addEventListener('error',e=>{
    if (e.target.matches?.('img,video'))
      log.mediaErrors.push((e.target.currentSrc||e.target.src||e.target.tagName).split('?')[0]);
  },true);
  document.addEventListener('animationstart',e=>{
    if(e.target.matches('.odc-lm-stroke'))
      log.trace.push([+getComputedStyle(e.target).getPropertyValue('--i'),Math.round(performance.now())]);
    if(e.target.matches('.odc-lm-node')) log.nodes++;
  },true);
  document.addEventListener('animationend',e=>{
    if(e.target.matches('.odc-lm-node:last-child') && log.trace.length)
      log.drawMs=Math.round(performance.now())-log.trace[0][1];
  },true);
  if(document.startViewTransition) {
    const start=document.startViewTransition.bind(document);
    document.startViewTransition=(...args)=>{ log.transitions++; return start(...args); };
  }
}"""

MARK = """a => {
  const paths=[...a.querySelectorAll('.odc-lm-stroke')], dots=[...a.querySelectorAll('.odc-lm-node')];
  const word=a.querySelector('.odc-wordmark'), s=getComputedStyle;
  return {strokes:paths.length,nodes:dots.length,ready:!!word &&
    ['none','inset(0px)'].includes(s(word).clipPath) &&
    [a,word,...paths,...dots].every(e=>s(e).opacity==='1' && s(e).visibility==='visible'
      && e.getBoundingClientRect().width>0) &&
    paths.every(e=>parseFloat(s(e).strokeDashoffset)===0)};
}"""

LAYOUT = """() => {
  const root=document.documentElement;
  const content=[...document.querySelectorAll(
    'main :is(h1,h2,h3,article,summary,table,p,svg,.metric,.kpi,.cb-row,.catalogCount),[data-reading]')];
  const hidden=[], rendered=e=>e.getBoundingClientRect().width>0 && e.getBoundingClientRect().height>0;
  let inspected=0;
  for (const node of content) {
    if(!rendered(node)) continue;
    inspected++;
    for(let ancestor=node;ancestor;ancestor=ancestor.parentElement) {
      if(getComputedStyle(ancestor).opacity==='0') {
        hidden.push([ancestor.tagName,ancestor.id,ancestor.classList.value]);break;
      }
    }
  }
  const label=document.querySelector('.odc-search span'), badge=document.querySelector('.odc-search kbd');
  const range=new Range(); range.selectNodeContents(label);
  const gap=rendered(label)&&rendered(badge)?badge.getBoundingClientRect().left-range.getBoundingClientRect().right:null;
  const padding=s=>[...document.querySelectorAll(s)].filter(rendered).slice(0,4)
    .map(e=>parseFloat(getComputedStyle(e).paddingTop));
  return {overflow:Math.max(0,root.scrollWidth-root.clientWidth),inspected,hidden:hidden.slice(0,6),
    searchGap:gap,bandPadding:padding('main .band'),cardPadding:padding('#rows8.grid8 article,.controls.block'),
    height:root.scrollHeight};
}"""

SWEEP = """async () => {
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const root=document.documentElement;
  const count=Math.min(72, Math.ceil(root.scrollHeight/(innerHeight*.75)));
  let overflow=0;
  for(let i=0;i<=count;i++) {
    window.scrollTo({top:(root.scrollHeight-innerHeight)*i/count,behavior:'instant'});
    await frame(); await frame();
    overflow=Math.max(overflow,root.scrollWidth-root.clientWidth);
  }
  window.scrollTo({top:0,behavior:'instant'});
  return {steps:count+1,overflow};
}"""

IMAGES = """async () => {
  const images=[...document.images].filter(i=>i.currentSrc||i.getAttribute('src'));
  const bad=[];
  await Promise.all(images.map(async i=>{
    if(i.loading==='lazy'&&!i.complete) i.loading='eager';
    try { await i.decode(); } catch {}
    if(!i.complete || !i.naturalWidth) bad.push((i.currentSrc||i.src).split('?')[0].slice(0,120));
  }));
  return {count:images.length,broken:bad};
}"""


PAPER = r"""() => {
  const style=getComputedStyle;
  const rgb=s=>s.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
  const light=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
  const samples=[];
  for(const selector of ['.cb-heading h1','.cb-row strong','.odc-forum-film p','.intro p',
                         '.controls label','.definition p','.screenbar small','#workshop .figure8 small']){
    const node=document.querySelector(selector);
    if(!node || !node.getBoundingClientRect().width) continue;
    const text=rgb(style(node).color);
    let background;
    for(let e=node;e && !background;e=e.parentElement) background=rgb(style(e).backgroundColor);
    if(text && background){
      const a=light(text)+.05, b=light(background)+.05;
      samples.push({selector,contrast:Math.round(100*Math.max(a,b)/Math.min(a,b))/100});
    }
  }
  return {visible:style(document.querySelector('main')).visibility==='visible',samples};
}"""


def read_only(route, base):
    request = route.request
    # Pinning a SKU posts the public part number to a calculation-only endpoint.
    if request.method == 'POST' and request.url == base + '/api/v1/foundry/check':
        route.continue_()
    elif request.method not in ('GET', 'HEAD') or urlsplit(request.url).hostname in (
            'www.googletagmanager.com', 'www.google-analytics.com', 'static.cloudflareinsights.com'):
        route.fulfill(status=204)
    else:
        route.continue_()


def check(row, ok, message):
    if not ok:
        row['errors'].append(message)


def snapshot(page, row, args, label):
    if args.shots:
        name = row['path'].strip('/').replace('/', '-') or 'home'
        filename = f"{name}-{row['width']}-{label}.jpg"
        page.screenshot(path=args.shots / filename, type='jpeg', quality=86, timeout=12000)
        row.setdefault('shots', []).append(filename)


def layout(page, row, label):
    values = row[label] = page.evaluate(LAYOUT)
    check(row, not values['overflow'], label + ' horizontal overflow')
    check(row, values['inspected'] and not values['hidden'], label + ' content visibility')
    if values['searchGap'] is not None:
        check(row, values['searchGap'] >= 0, 'overlapping search keycap')
    if label == 'arrival' and row['js']:
        if row['path'] == '/':
            check(row, values['bandPadding'] and min(values['bandPadding']) >= 44, 'home band under 44px')
        if row['path'] in ('/tech/hardware', '/tools/rack-lab'):
            check(row, values['cardPadding'] and min(values['cardPadding']) >= 20, 'card padding under 20px')


def poll(page, js, arg=None):
    # Use direct CDP evaluation. String predicates in wait_for_function would
    # require unsafe-eval on the forum, whose actual policy must stay in force.
    for _ in range(120):
        if page.evaluate(js, arg):
            return
        page.wait_for_timeout(80)
    raise TimeoutError(js[:160])


def media(page, row):
    # Hidden theater clips wait for an explicit request. Exercise every active stage.
    clips = page.locator('video:visible')
    video = row['video'] = []
    check(row, clips.count() > 0, 'no visible film')
    for clip in clips.all():
        clip.evaluate("v=>v.scrollIntoView({block:'center',behavior:'instant'})")
        poll(page, 'v=>!!v.error || (v.readyState>=2 && !v.paused && v.currentTime>0)', clip.element_handle())
        state = clip.evaluate("""async v=>{
          const poster=new Image();
          if(v.poster){poster.src=v.poster;try {await poster.decode()} catch {}}
          return {url:v.currentSrc.split('?')[0].split('/').pop(),poster:poster.naturalWidth,
            width:v.videoWidth,height:v.videoHeight,muted:v.muted,playing:!v.paused,error:v.error?.code||0};
        }""")
        video.append(state)
        check(row, state['width'] and state['poster'] and state['muted'] and state['playing']
              and not state['error'], 'film or poster failed to decode')
    images = row['images'] = page.evaluate(IMAGES)
    check(row, not images['broken'], 'undecodable images')


def interactions(page, row):
    path = row['path']
    if path == '/':
        page.keyboard.press('Control+k')
        page.locator('#odc-console:modal').wait_for()
        page.keyboard.press('Escape')
        page.locator('#odc-console').wait_for(state='hidden')
        page.locator('.mf-scenes button').nth(1).click()
        poll(page, """()=> {
          const b=document.querySelectorAll('.mf-scenes button')[1];
          return b.matches('[aria-current=step]') && parseFloat(b.style.getPropertyValue('--progress'))>0;
        }""")
        row['action'] = 'open and dismiss search, seek closing film'
    elif path == '/tech/catalog':
        counts = page.locator('#disciplines button')
        check(row, counts.count() == 5 and page.locator('#entries details').count() == 47, 'catalog size')
        expected = int(counts.first.locator('strong').text_content())
        counts.first.click()
        poll(page, "n=>document.querySelectorAll('#entries details').length===n", expected)
        check(row, counts.first.evaluate("""b=>{
          const digit=getComputedStyle(b.querySelector('strong')), face=getComputedStyle(b);
          return digit.color===face.color && digit.color!==face.backgroundColor;
        }"""), 'active catalog count must match its readable label')
        card = page.locator('#entries details').nth(1)
        card.locator('summary').click()
        card.locator('.odc-plate svg').first.wait_for()
        row['action'] = f'filter to {expected} entries and expand diagram'
    elif path == '/tech/hardware':
        old = page.locator('#rows8 article').first.element_handle()
        page.locator('#category8').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.locator('#category8').select_option('compute_rack')
        poll(page, 'el=>!el.isConnected', old)
        pin = page.locator('#rows8 [data-workbench]').first
        pin.click()
        page.locator('#odc-dock').wait_for()
        row['action'] = 'filter to racks and pin to local dock'
    elif path == '/tools/rack-lab':
        racks = page.locator('#racks')
        start = int(racks.input_value())
        racks.press('ArrowRight')
        poll(page, "n=>document.querySelector('#rackviz').getAttribute('aria-label').startsWith(n+' racks')",
             start + 1)
        page.locator('#pin-rack').click()
        page.locator('#odc-dock').wait_for()
        row['action'] = f'update rack count from {start} and pin study'
    elif path == '/jobs/':
        page.locator('#cb-order').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.locator('#cb-order').select_option('title')
        poll(page, """()=>{
          const titles=[...document.querySelectorAll('#cb-jobs .cb-row strong')].map(e=>e.textContent);
          return titles.length>0 && titles.every((t,i)=>!i||titles[i-1].localeCompare(t)<=0);
        }""")
        row['action'] = 'sort jobs by title'
    elif path == '/forum':
        discussion = page.locator('article.topic details.discussion').first
        discussion.locator(':scope > summary').click()
        discussion.locator('.thread').wait_for()
        row['action'] = 'open public topic'
    page.wait_for_timeout(720)


def audit(browser, args, path, width, no_js=False):
    height = SIZES[width]
    ctx = browser.new_context(viewport=dict(width=width, height=height), service_workers='block',
                              reduced_motion='no-preference', java_script_enabled=not no_js)
    ctx.route('**/*', lambda route: read_only(route, args.base))
    if not no_js:
        ctx.add_init_script(f'({PROBE})();')
    page = ctx.new_page()
    page.set_default_timeout(8500)
    errors = []
    row = dict(path=path, width=width, height=height, js=not no_js, errors=errors)
    page.on('pageerror', lambda e: errors.append(['page', str(e)[:220]]))
    page.on('console', lambda m: errors.append(['console', m.text[:220]]) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(['http', r.status, urlsplit(r.url).path]) if r.status >= 400 else None)
    try:
        response = page.goto(args.base + path, wait_until='domcontentloaded', timeout=30000)
        row['status'] = response.status
        check(row, response.status == 200, 'failed navigation')
        # With scripting disabled, DOMContentLoaded can precede all external CSS.
        # A failed stylesheet must still fail this gate.
        if no_js:
            page.wait_for_load_state('load', timeout=25000)
        check(row, page.evaluate("!!getComputedStyle(document.documentElement).getPropertyValue('--odc-space-block')"),
              'missing Kinetic stylesheet')
        page.evaluate('document.fonts.ready')
        if not no_js:
            page.locator(PAGES[path]).first.wait_for(state='attached', timeout=14000)
            page.wait_for_timeout(1100)
        logo = row['mark'] = page.locator(BRAND).evaluate(MARK)
        check(row, logo == dict(strokes=10, nodes=3, ready=True), 'unfinished logo')
        layout(page, row, 'arrival')
        snapshot(page, row, args, 'static' if no_js else 'screen')
        if no_js:
            return row
        row['sweep'] = page.evaluate(SWEEP)
        check(row, not row['sweep']['overflow'], 'overflow while scrolling')
        media(page, row)
        interactions(page, row)
        layout(page, row, 'interaction')
        snapshot(page, row, args, 'interaction')
        page.emulate_media(reduced_motion='reduce')
        poll(page, "()=>document.documentElement.dataset.motion==='off' && "
             "[...document.querySelectorAll('video')].every(v=>v.paused)")
        layout(page, row, 'reduced')
        # Exercise the layout across the mobile breakpoint without reloading.
        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        other = 390 if width > 920 else 1440
        page.set_viewport_size(dict(width=other, height=SIZES[other]))
        page.wait_for_timeout(180)
        layout(page, row, 'resized')
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate("odcPreferences.set('motion','off')")
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_timeout(120)
        check(row, page.evaluate("""()=>document.documentElement.dataset.motion==='off' &&
              [...document.querySelectorAll('video')].every(v=>v.paused)"""), 'Motion Still not respected')
        layout(page, row, 'still')
        page.evaluate("odcPreferences.set('motion','on')")
        page.emulate_media(media='print', reduced_motion='no-preference')
        page.wait_for_timeout(180)
        layout(page, row, 'print')
        check(row, not page.locator('#odc-busbar').is_visible(), 'header in print')
        paper = row['paper'] = page.evaluate(PAPER)
        check(row, paper['visible'], 'main hidden in print')
        check(row, all(s['contrast'] >= 4.5 for s in paper['samples']), 'low print text contrast')
        snapshot(page, row, args, 'print')
        if width == 1440:
            pdf = page.pdf(format='A4', page_ranges='1', print_background=True)
            row['firstPageBytes'] = len(pdf)
            check(row, pdf.startswith(b'%PDF-'), 'print preview failed')
        row['events'] = log = page.evaluate('odcAudit')
        check(row, not log['audio'] and not log['mediaErrors'], 'unsolicited audio or media error')
        check(row, sorted(n for n, _ in log['trace']) == list(range(10)) and log['nodes'] == 3,
              'logo keyframes incomplete or repeated')
        check(row, 0 < log.get('drawMs', 0) <= 1100, 'logo draw did not settle within 1100ms')
    except Exception as e:
        errors.append(['exception', str(e)[:400]])
        if args.shots and not page.is_closed():
            try:
                snapshot(page, row, args, 'failure')
            except Exception as shot_error:
                errors.append(['screenshot', str(shot_error)[:140]])
    finally:
        ctx.close()
    return row


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('output', type=Path)
    parser.add_argument('--shots', type=Path)
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--widths', type=int, choices=SIZES, nargs='+', default=list(SIZES))
    parser.add_argument('--paths', choices=PAGES, nargs='+', default=list(PAGES))
    args = parser.parse_args()
    args.base = args.base.rstrip('/')
    target = urlsplit(args.base)
    if args.live:
        if args.base != 'https://odcmatrix.com':
            parser.error('Use https://odcmatrix.com for --live')
    elif target.hostname not in ('localhost', '127.0.0.1', '::1') or target.scheme not in ('http', 'https'):
        parser.error('Use a loopback preview or explicitly select --live')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    report = dict(base=args.base, started=datetime.now(timezone.utc).isoformat(), rows=[])
    with sync_playwright() as pw:
        channel = os.getenv('ODC_BROWSER_CHANNEL', 'msedge' if os.name == 'nt' else '')
        browser = pw.chromium.launch(headless=True, channel=channel or None)
        report['browser'] = browser.version
        checks = [(path, width, False) for width in args.widths for path in args.paths]
        checks += [(path, 1280 if 1280 in args.widths else args.widths[0], True) for path in args.paths]
        for path, width, no_js in checks:
            row = audit(browser, args, path, width, no_js)
            report['rows'].append(row)
            print(path, width, 'no JS' if no_js else 'screen + print', row['errors'] or 'PASS', flush=True)
            report['failed'] = sum(bool(r['errors']) for r in report['rows'])
            report['checked'] = len(report['rows'])
            args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf8')
        browser.close()
    print(report['checked'], 'checked,', report['failed'], 'failed')
    if report['failed']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
