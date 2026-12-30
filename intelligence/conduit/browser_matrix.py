"""Exercise the staged HTML routes with real local assets. Never post to a live service."""
from argparse import ArgumentParser
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from conduit import ORIGIN, ROUTES, ENGINE

CURRENT = {'/', *ROUTES}
SIZES = [(1440,900), (1280,712), (390,844)]
class Document(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = []
        self.footers = []
        self.meta = {}
        self.canonical = []
        self.paragraphs = []
        self.capture = None
    def handle_starttag(self,tag,attrs):
        d = dict(attrs)
        if tag in ('h1','footer','p'):
            self.capture = tag
        if tag == 'meta' and d.get('property','').startswith('og:'):
            self.meta.setdefault(d['property'],[]).append(d.get('content',''))
        if tag == 'link' and d.get('rel')=='canonical':
            self.canonical.append(d.get('href'))
    def handle_endtag(self,tag):
        if self.capture == tag:
            self.capture = None
    def handle_data(self,data):
        if self.capture and data.strip():
            {'footer':self.footers,'h1':self.h1,'p':self.paragraphs}[self.capture].append(data.strip())


def inspect_html(source, path):
    doc = Document()
    doc.feed(source)
    problems = []
    if path in ENGINE:
        if not doc.h1 or not doc.paragraphs:
            problems.append('missing heading or summary in initial HTML')
        if doc.canonical != [ORIGIN + path]:
            problems.append(['canonical',doc.canonical])
        for name in ('og:title','og:description','og:image'):
            if len(doc.meta.get(name,[])) != 1 or not all(doc.meta[name]):
                problems.append(name)
    for credit in re.findall(r'<footer\b[^>]*>(.*?)</footer>',source,flags=re.I|re.S):
        plain = re.sub(r'<[^>]*>',' ',credit)
        if re.search(r'\b\w+\s*[/·|]\s*Tenshi Systems\b',plain,re.I):
            problems.append('check personal attribution')
    if '@@BUSBAR@@' in source or source.count('id="odc-busbar"') != 1:
        problems.append('shared header')
    return problems


def audit(context, base, path, width, height, panels):
    page = context.new_page()
    page.set_default_timeout(6500)
    bad = []
    page.on('console',lambda message:bad.append(['console',message.text[:180]]) if message.type=='error' else None)
    page.on('pageerror',lambda err:bad.append(['script',(err.stack or str(err))[:225]]))
    page.on('response',lambda r:bad.append(['http',r.status,urlsplit(r.url).path]) if r.status>=400 else None)
    row = {'path':path,'width':width,'errors':bad}
    try:
        response = page.goto(base+path,wait_until='domcontentloaded',timeout=30000)
        row['status'] = response.status
        if response.status != 200: raise ValueError(response.status)
        if width == 1440:bad.extend(inspect_html(response.text(),path))
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(320)
        result = page.evaluate("""()=>{
          const nav = [...document.querySelectorAll('.odc-switchboard a[href],.odc-brand')];
          const title = document.querySelector('main h1,h1');
          const pending = [...document.querySelectorAll('h1,h2,.metric strong,[data-reading]')].filter(e=>
            e.getBoundingClientRect().width && e.getBoundingClientRect().top < innerHeight && getComputedStyle(e).opacity==='0');
          const r = document.querySelector('#odc-busbar').getBoundingClientRect();
          const active = nav.filter(a=>a.getAttribute('aria-current')==='page');
          return {overflow:document.documentElement.scrollWidth-innerWidth,title:title?.textContent?.trim().slice(0,70),
            hidden:pending.length,current:active.map(a=>a.pathname),links:nav.map(a=>a.pathname),
            header:[Math.round(r.width),Math.round(r.height)],
            popovers:document.querySelectorAll('.odc-switchboard[popover=auto] nav[aria-label]').length,
            clips:[...document.querySelectorAll('video')].filter(v=>!v.paused).length};
        }""")
        links = result.pop('links')
        row.update(result)
        if result['overflow'] > 1:bad.append(['overflow',result['overflow']])
        if result['hidden']:bad.append('hidden heading or count')
        if result['clips']:bad.append('video in reduced motion')
        if result['popovers'] != 5:bad.append('wrong popover count')
        if result['current'] != [path]:bad.append(['aria-current',result['current']])
        if set(links)!=CURRENT or len(links)!=len(CURRENT):bad.append(['wrong links',len(links),sorted(set(links)^CURRENT)])
        if panels or path in ('/', '/tech/hardware','/studio/engineer.html','/studio/arcade.html','/twin','/jobs/','/forum','/live/grid','/tools.html'):
            if width>920:
                opener = '.odc-channels .odc-channel'
            else:
                opener = '.odc-thumb .odc-channel'
            for i in range(1,6):
                button = page.locator(opener+'[data-channel="0%d"]'%i)
                button.click(timeout=2300)
                target = page.locator('#odc-bay-0%d'%i)
                target.wait_for(state='visible',timeout=1200)
                test = target.evaluate("""e=>{
                  const r=e.getBoundingClientRect(),b=document.querySelector('#odc-busbar').getBoundingClientRect();
                  return [Math.round(r.x),Math.round(r.y),Math.round(r.right),Math.round(r.bottom),
                      Math.round(e.scrollWidth-e.clientWidth),Math.round(b.bottom),e.querySelectorAll('a').length]
                }""")
                x,y,right,bottom,overflow,header,count = test
                if x < -1 or y < header-1 or right > width+1 or bottom > height+1 or overflow>1 or not count:
                    bad.append(['panel',i,test])
                page.keyboard.press('Escape')
                if target.is_visible():bad.append(['escape',i])
            page.keyboard.press('m')
            page.locator('.odc-switchboard:popover-open').wait_for(timeout=2000)
            if width>920:
                page.mouse.click(5,height-5)
            else:page.mouse.click(2,2)
            if page.locator('.odc-switchboard:popover-open').count():bad.append('light dismiss')
        if width==1440:
            page.emulate_media(media='print')
            if page.locator('#odc-busbar').is_visible():bad.append('header printed')
            page.emulate_media(media='screen')
    except Exception as err:bad.append(['exception',str(err)[:300]])
    finally:page.close()
    return row


def main():
    parser = ArgumentParser()
    parser.add_argument('base')
    parser.add_argument('output',type=Path)
    parser.add_argument('--panels', action='store_true')
    parser.add_argument('--paths',nargs='+')
    parser.add_argument('--width',type=int)
    args = parser.parse_args()
    base = args.base.rstrip('/')
    if urlsplit(base).hostname not in ('127.0.0.1','localhost','::1'):
        parser.error('Use the assembled loopback preview')
    rows = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge',headless=True)
        for width,height in SIZES:
            if args.width and width!=args.width:continue
            context = browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
            # Avoid sending development page views into the owner's analytics account.
            context.route('https://www.googletagmanager.com/**',lambda route:route.fulfill(body='',content_type='text/javascript'))
            for path in args.paths or ['/',*ROUTES]:
                row = audit(context,base,path,width,height,args.panels)
                rows.append(row)
                if row['errors']:print(width,path,row['errors'][:4],flush=True)
                args.output.write_text(json.dumps(rows,indent=2,ensure_ascii=False),encoding='utf8')
            context.close()
            print(width,'checked',sum(r['width']==width for r in rows), 'routes', flush=True)
        browser.close()
    print(len(rows),'checked',sum(bool(r['errors']) for r in rows),'failed')
    if any(row['errors'] for row in rows):raise SystemExit(1)


if __name__ == '__main__':
    main()
