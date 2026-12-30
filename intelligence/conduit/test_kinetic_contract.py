"""Independent release checks for the shared Kinetic presentation.

Run with pytest in the candidate checkout. Set ODC_KINETIC_BASE to the assembled
loopback preview and ODC_PEERINGDB_TEST to the original engine test file, or set
ODC_PEERINGDB_SHA256 to the digest measured in place. A skipped test is not a
release sign-off. The browser only reads the preview and uses ephemeral storage.
"""
import gzip
import hashlib
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

import pytest


ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / 'static'
BRAND = '#odc-busbar .odc-brand'
SIZES = ((1440, 900), (1280, 712), (390, 844))
PAGES = ('/', '/tech/catalog', '/tech/hardware', '/tools/rack-lab', '/jobs/', '/forum')
FROZEN = '5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31'
STROKES = (
    'M2 32V3l19 15L40 3v29l-5-3V13L21 24 7 13v16Z',
    'M5 26V9l16 12.5L37 9v17', 'M10 29V19l11 8.5L32 19v10',
    'M10 3l11 9 11-9', 'M14 2l7 6 7-6', 'M13 31v-6l8 6 8-6v6',
    'M5 17h2', 'M35 17h2', 'M5 21h2', 'M35 21h2',
)
# Keep references to operators, chips and AI campuses distinct from bylines.
COPY = re.compile(r'\b(?:AI[- ](?:generated|written|authored)|AI content generation|'
                  r'(?:generated|written|authored) (?:by|with) (?:AI|ChatGPT|OpenAI))\b', re.I)


def test_artwork_is_frozen():
    # Git normalizes Windows CRLF checkouts, while comparing actual working files.
    assert len(list((STATIC / 'svg').rglob('*.svg'))) == 65
    subprocess.run(['git', 'diff', '--exit-code', '--no-ext-diff', '--stat',
                    'a8da50f', '--', 'static/svg'], cwd=ROOT, check=True)


def test_engine_filter_digest():
    path = Path(os.getenv('ODC_PEERINGDB_TEST', ROOT / 'tests/test_peeringdb_filters.py'))
    if path.is_file():
        assert hashlib.sha256(path.read_bytes()).hexdigest() == FROZEN
    elif os.getenv('ODC_PEERINGDB_SHA256'):
        assert os.environ['ODC_PEERINGDB_SHA256'].strip().lower() == FROZEN
    elif 'ODC_PEERINGDB_TEST' in os.environ:
        pytest.fail('The supplied engine test path is missing')
    else:
        pytest.skip('Measure the protected file in the deployed engine')


def test_credits_and_selectors():
    for name in ('wave3/wave3/__init__.py', 'wave4/wave4/template.html'):
        markup = (ROOT / 'intelligence' / name).read_text('utf8')
        footers = re.findall(r'<footer\b[^>]*>(.*?)</footer>', markup, re.I | re.S)
        assert len(footers) == 1
        credit = re.sub(r'<a\b[^>]*>.*?</a>', '', footers[0], flags=re.I | re.S)
        assert re.sub(r'<[^>]*>', '', credit.replace('{library}', '')).strip() == 'Tenshi Systems'
    for path in (STATIC / 'css').rglob('*.css'):
        text = re.sub(r'/\*.*?\*/', '', path.read_text('utf8'), flags=re.S)
        assert not re.search(r'\[\s*pathlength\b', text, re.I), path.name


def test_delivery_budget_and_copy():
    files = [STATIC / name for name in ('css/odc-kinetic.css', 'js/odc-kinetic.js', 'js/odc-foley.js')]
    sizes = [len(gzip.compress(path.read_bytes().replace(b'\r\n', b'\n'))) for path in files]
    assert sum(sizes[:2]) < 18 * 1024 and sum(sizes) < 20 * 1024, sizes
    for path in [*files, ROOT / 'cms/midnight/header.html']:
        text = path.read_text('utf8')
        assert not COPY.search(text), path.name
        assert not re.search(r'\bJohn\s+[A-Z][a-z]+', text), path.name


def test_exact_mark():
    header = (ROOT / 'cms/midnight/header.html').read_text('utf8')
    mark = re.search(r'<svg\b[^>]*\bodc-logo-mark\b[^>]*>.*?</svg>', header, re.S)
    assert mark, 'Missing brand SVG'
    svg = ET.fromstring(mark.group())
    assert [svg.get(k) for k in ('width', 'height', 'viewBox')] == ['38', '32', '0 0 42 36']
    paths = svg.findall('.//{*}path')
    assert tuple(p.get('d') for p in paths) == STROKES
    assert paths[0].get('stroke-width') == '1.8'
    for i, p in enumerate(paths):
        assert 'odc-lm-stroke' in p.get('class', '').split()
        assert p.get('pathLength') == '100'
        assert re.search(rf'--i\s*:\s*{i}\b', p.get('style', ''))
    nodes = svg.findall('.//{*}circle')
    assert [(n.get('cx'), n.get('cy'), n.get('r')) for n in nodes] == [
        ('2', '32', '1.5'), ('40', '32', '1.5'), ('21', '12', '1.5')]
    for i, node in enumerate(nodes):
        assert 'odc-lm-node' in node.get('class', '').split()
        assert re.search(rf'--n\s*:\s*{i}\b', node.get('style', ''))


@pytest.fixture(scope='module')
def stage():
    base = (os.getenv('ODC_KINETIC_BASE') or os.getenv('ODC_TEST_ORIGIN', '')).rstrip('/')
    if not base:
        pytest.skip('Set ODC_KINETIC_BASE to the assembled loopback preview')
    target = urlsplit(base)
    assert target.hostname in ('localhost', '127.0.0.1', '::1') and target.scheme in ('http', 'https')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        channel = os.getenv('ODC_BROWSER_CHANNEL', 'msedge' if os.name == 'nt' else '')
        browser = pw.chromium.launch(channel=channel or None, headless=True)
        yield browser, base
        browser.close()


# Listen before first paint. Fast strokes can finish before a page's load event.
PROBE = """() => {
  window.audit = {contexts:0, strokes:[], nodes:[], wipes:0};
  for (const key of ['AudioContext','webkitAudioContext']) if (window[key]) {
    window[key] = new Proxy(window[key], {construct(cls,args) {
      audit.contexts++;
      return Reflect.construct(cls,args);
    }});
  }
  document.addEventListener('animationstart', event => {
    const e=event.target;
    if (!e.closest('.odc-brand')) return;
    const animation=e.getAnimations().find(a=>a.animationName===event.animationName);
    if (!animation) return;
    const timing=animation.effect.getTiming(), frames=animation.effect.getKeyframes();
    const info={delay:timing.delay, end:timing.delay+timing.duration};
    if (e.matches('.odc-lm-stroke') && frames.some(f=>f.strokeDashoffset!=null)) {
      audit.strokes.push({...info, i:+e.style.getPropertyValue('--i'),
        from:parseFloat(frames[0].strokeDashoffset), to:parseFloat(frames.at(-1).strokeDashoffset)});
    }
    if (e.matches('.odc-lm-node')) audit.nodes.push(info);
    if (e.matches('.odc-wordmark') && frames.some(f=>f.clipPath)) audit.wipes++;
  },true);
}"""


@pytest.fixture
def visit(stage):
    browser, base = stage
    contexts = []

    def open_page(path='/', size=SIZES[0], mode='on'):
        ctx = browser.new_context(viewport=dict(width=size[0], height=size[1]),
                                  java_script_enabled=mode != 'no-js', service_workers='block',
                                  reduced_motion='reduce' if mode == 'reduce' else 'no-preference')
        contexts.append(ctx)
        ctx.route('https://www.googletagmanager.com/**',
                  lambda route: route.fulfill(body='', content_type='text/javascript'))
        ctx.add_init_script(f'({PROBE})();')
        if mode == 'still':
            ctx.add_init_script("localStorage.setItem('odcMotion','off')")
        page = ctx.new_page()
        page.set_default_timeout(7500)
        response = page.goto(base + path, wait_until='domcontentloaded', timeout=30000)
        assert response and response.status == 200
        assert not COPY.search(response.text()), 'Check public copy and metadata'
        assert page.locator(BRAND + ' .odc-lm-stroke').count() == 10
        assert page.locator(BRAND + ' .odc-lm-node').count() == 3
        return page

    yield open_page
    for ctx in contexts:
        ctx.close()


def assert_resting(page):
    assert page.locator(BRAND).evaluate("""brand => {
      const word=brand.querySelector('.odc-wordmark');
      return !brand.hasAttribute('data-logo-anim') && word && word.getBoundingClientRect().width>0 &&
        ['none','inset(0px)'].includes(getComputedStyle(word).clipPath) &&
        [...brand.querySelectorAll('.odc-lm-stroke,.odc-lm-node,.odc-wordmark,.odc-logo-mark')].every(e=>{
          const s=getComputedStyle(e);
          return s.opacity==='1' && s.visibility==='visible' && parseFloat(s.strokeDashoffset)===0 &&
            e.getBoundingClientRect().width>0;
        });
    }"""), 'Logo must be visible, completely traced and reset'


def test_first_arrival_replay_and_opt_in(visit):
    page = visit()
    page.wait_for_function("audit.strokes.length>=10 && audit.nodes.length>=3 && audit.wipes>0")
    page.wait_for_function("!document.querySelector('.odc-brand').hasAttribute('data-logo-anim')")
    observed = page.evaluate('audit')
    assert observed['contexts'] == 0
    strokes = sorted(observed['strokes'], key=lambda row: row['i'])
    assert [s['i'] for s in strokes] == list(range(10))
    assert all(s['from'] == 100 and s['to'] == 0 for s in strokes)
    assert strokes[0]['delay'] == 0 and all(a['delay'] < b['delay'] for a, b in zip(strokes, strokes[1:]))
    nodes = observed['nodes']
    assert len(nodes) == 3 and 600 <= nodes[0]['delay'] < nodes[1]['delay'] < nodes[2]['delay']
    assert max(k['end'] for k in strokes + nodes) <= 1100
    assert_resting(page)
    page.wait_for_timeout(1450)
    brand = page.locator(BRAND)
    brand.hover()
    page.wait_for_function('audit.strokes.length>10')
    page.mouse.move(0, 0)
    brand.hover()
    page.wait_for_timeout(1150)
    assert page.evaluate('audit.strokes.length') == 20
    assert_resting(page)
    assert page.evaluate('audit.contexts') == 0
    audio = page.locator('[data-audio-switch]')
    assert 'off' in audio.inner_text().lower()
    audio.click()
    page.locator('[data-lens-value=engineer]').click()
    page.wait_for_function('audit.contexts===1')
    audio.click()
    assert page.evaluate("localStorage.getItem('odcAudio')") == 'off'


# Inspect rendered boxes only. Closed disclosures and inert templates intentionally
# have no boxes. A transparent ancestor hides its descendants too.
VISUAL = """() => {
  const root=document.documentElement, bad=[], all=s=>[...document.querySelectorAll(s)];
  const box=e=>e.getBoundingClientRect(), visible=e=>box(e).width>0 && box(e).height>0;
  if (root.scrollWidth>root.clientWidth) bad.push(['overflow',root.scrollWidth-root.clientWidth]);
  const content=all('h1,main :is(h2,h3,p,article,summary,table,figure,svg,.metric,.kpi),[data-reading]').filter(visible);
  if (!content.length) bad.push('empty page');
  for (let el of content) for(let e=el; e; e=e.parentElement) {
    if (+getComputedStyle(e).opacity===0) {
      bad.push(['transparent',e.tagName,e.id,e.classList.value]);break;
    }
  }
  if (matchMedia('print').matches) return bad;
  const q=document.querySelector('.odc-search'), label=q.querySelector('span'), badge=q.querySelector('kbd');
  if (innerWidth>=1280 && !q.closest('[data-chrome=compact]')) {
    const text=document.createRange(); text.selectNodeContents(label);
    if (!visible(label) || !visible(badge) || box(badge).left-text.getBoundingClientRect().right<8)
      bad.push('crowded search label');
  }
  const modules=all('main > section,main > .odc-cinema').filter(visible);
  for (let i=1;i<modules.length;i++) {
    const a=modules[i-1], b=modules[i], r=box(a), t=box(b);
    if(a.nextElementSibling===b && r.left<t.right && r.right>t.left &&
       t.top-r.bottom+parseFloat(getComputedStyle(a).paddingBottom)+parseFloat(getComputedStyle(b).paddingTop)<=0)
      bad.push(['touching sections',a.className,b.className]);
  }
  for (const e of all('#rows8.grid8>article,#entries>.entry').filter(visible).slice(0,6)) {
    const s=getComputedStyle(e), head=e.querySelector(':scope>summary');
    const p=parseFloat(s.paddingTop)+(head?parseFloat(getComputedStyle(head).paddingTop):0);
    if (p<20) bad.push(['card padding',e.className,p]);
  }
  return bad.slice(0,8);
}"""


@pytest.mark.parametrize('size', SIZES)
@pytest.mark.parametrize('path', PAGES)
def test_reduced_and_paper(visit, path, size):
    page = visit(path, size, 'reduce')
    assert_resting(page)
    page.evaluate('document.fonts.ready')
    if path in ('/tech/hardware', '/tech/catalog'):
        page.locator('#rows8.grid8>article' if path == '/tech/hardware' else '#entries>.entry').first.wait_for()
    assert not page.evaluate(VISUAL)
    assert page.evaluate('audit') == dict(contexts=0, strokes=[], nodes=[], wipes=0)
    page.emulate_media(media='print')
    assert not page.locator('#odc-busbar').is_visible()
    assert not page.evaluate(VISUAL)


@pytest.mark.parametrize('mode', ('still', 'no-js'))
def test_static_arrival(visit, mode):
    page = visit(mode=mode)
    assert_resting(page)
    assert not page.evaluate(VISUAL)
    if mode == 'still':
        assert page.locator('html').get_attribute('data-motion') == 'off'
        page.locator(BRAND).focus()
        page.wait_for_timeout(150)
        assert page.evaluate('audit') == dict(contexts=0, strokes=[], nodes=[], wipes=0)


def test_ambient_motion_cadence(visit):
    """Flag rapid ambient loops and repeated opacity reversals, not a video flash analysis."""
    page = visit('/tech/catalog')
    page.locator('#entries details[open] svg').first.scroll_into_view_if_needed()
    page.wait_for_timeout(1100)
    offenders = page.evaluate("""() => document.getAnimations().flatMap(a=>{
      const timing=a.effect.getTiming(), frames=a.effect.getKeyframes();
      if (!Number.isFinite(timing.duration) || !timing.duration) return [];
      const opacity=frames.map(f=>f.opacity).filter(v=>v!=null).map(Number);
      const changes=opacity.slice(1).filter((v,i)=>Math.abs(v-opacity[i])>=0.1).length;
      const rapid=changes>=2 && changes/2*1000/timing.duration>3 && timing.iterations>1;
      const ambient=timing.iterations===Infinity && timing.duration<2000;
      return (rapid || ambient) ? [[a.animationName,timing.duration]] : [];
    })""")
    assert not offenders
