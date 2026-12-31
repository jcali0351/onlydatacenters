"""Use the same channel registry, verified source data and assets in each site export."""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'intelligence'))
import conduit
import circuit
import rack
from wave13 import atlas
from conduit import sitemap_page, footer_page, glossary_page, contact_page, engineering_page, decision_page, glossary_schema, studio_hub, guide_media, home_fiber


def lines(code):
    return [x.strip() for x in (ROOT / 'i18n' / (code + '.txt')).read_text(encoding='utf8').splitlines()
            if x.strip() and not x.startswith('//')]


def translations(code, data):
    english, localized = lines('en'), lines(code)
    if len(english) != len(localized) or any(a.count('#') != b.count('#') for a, b in zip(english, localized)):
        raise ValueError("Translation lines differ in " + code)
    payload = json.loads(data)
    payload["t"].update(dict(zip(english, localized)))
    return json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode()


def replace_between(text, start, end, replacement):
    i = text.index(start)
    j = text.index(end, i + len(start))
    return text[:i] + replacement + text[j:]


def footprint_format(js):
    """Keep the summary, KPI tile and specifications consistent in older CMS bundles."""
    dc = (ROOT / 'cms/dc.js').read_text(encoding='utf8')
    start, end = '  const area = (m2) =>', '  const mw = (v) =>'
    return replace_between(js, start, end, dc[dc.index(start):dc.index(end, dc.index(start))])


def scripts(js):
    js = footprint_format(js)
    # Refresh this one renderer even if the transferred CMS JS predates the chip audit.
    a = '  function chipsPage(host)'
    b = '  // ------------------------------------------------------------------ who owns the compute'
    chips = (ROOT / 'cms/ai.js').read_text(encoding='utf8')
    js = replace_between(js, a, b, chips[chips.index(a):chips.index(b)])
    js = replace_between(js, '  // numbers stay legible', '  // what the catalogue',
                         '  function countUp() {} // The figures are already final.\n')
    js = js.replace('const host = document.querySelector("header .top-in") || document.querySelector("header");',
                    'const host = document.querySelector(".odc-language");')
    js = js.replace('document.querySelector(".top .top-in")', 'document.querySelector(".odc-rail .odc-row")')
    js = js.replace('document.querySelector("header.top, .tc-header")', 'document.getElementById("odc-busbar")')
    js = js.replace('    quickSearch();\n', '').replace('    wirePopoverSync();\n', '')
    js = js.replace('    normalizeHeader();\n', '').replace('    submenus();\n', '')
    # The embedded globe permits only the two site origins. Other builds keep a direct link.
    js = js.replace('        f.src = GLOBE; f.title = ', """        const origins = ['https://odcmatrix.com','https://onlydatacenters.tenshisystems.com','https://tenshisystems.com'];
        const fallback = () => {
          const link = document.createElement('a');
          link.href = '/twin';
          link.className = 'odc-atlas-link';
          link.textContent = 'Explore the Capacity Atlas ↗';
          box.replaceChildren(link);
        };
        const sync = () => {
          if (window.odcMotion?.matches || navigator.connection?.saveData || !origins.includes(location.origin)) {
            fallback();
          } else if (!box.contains(f)) {
            box.replaceChildren(f);
          }
        };
        if (!origins.includes(location.origin)) {fallback();return;}
        f.src = GLOBE; f.title = """)
    js = js.replace('        box.prepend(f);', """        sync();
        window.odcMotion?.addEventListener('change',sync);
        navigator.connection?.addEventListener?.('change',sync);""")
    # Do not split the navigation labels into glossary definitions.
    js = js.replace('if (SKIP_TAGS.has(p.tagName)', 'if (p.closest(".odc-ui") || SKIP_TAGS.has(p.tagName)')
    return js


def static_page(page, name):
    path = '/' + name
    if path.endswith('/index.html'):
        path = path[:-10]
    page, n = re.subn(r'<header class="top tc-header">.*?</header>',
                      lambda m: conduit.bar(path, localized=True), page, count=1, flags=re.S)
    if n != 1:
        raise ValueError('Unexpected masthead on ' + name)
    page = footer_page.enhance(sitemap_page.footer_link(page.replace('</head>', conduit.head(path) + '</head>', 1)))
    if name == 'contact.html':
        return contact_page.enhance(page)
    if name == 'glossary.html':
        return glossary_schema.enhance_glossary_schema(glossary_page.enhance_glossary(page))
    if name == 'index.html':
        return home_fiber.enhance(page)
    return guide_media.enhance(page, name)


def studio(art):
    for filename in ('index.html', 'arcade.html', 'engineer.html'):
        key = 'studio/' + filename
        page = art[key].decode()
        path = '/studio/' + (filename if filename != 'index.html' else '')
        if filename == 'index.html':
            page = re.sub(r'<header class="odc-mast">.*?</header>', '', page, count=1, flags=re.S)
            page = page.replace('https://odcmatrix.com/studio/index.html', 'https://odcmatrix.com/studio/')
        elif filename == 'arcade.html':
            page = re.sub(r'(<div id="arcade-nav">)<a.*?</a>', r'\1', page, count=1, flags=re.S)
        else:
            page = re.sub(r'(<div class="brand">)<a.*?</a>', r'\1', page, count=1, flags=re.S)
        page = page.replace('</head>', conduit.head(path) + '</head>', 1)
        page = re.sub(r'<body[^>]*>', lambda m: m[0] + conduit.bar(path), page, count=1)
        if filename == 'index.html':
            page = studio_hub.enhance(sitemap_page.footer_link(page))
            # The usual static asset filter omits PNGs on fresh exports.
            image = 'static/rack/rack.png'
            art.setdefault(image, (ROOT / image).read_bytes())
            art[key] = page.encode()
        else:
            art[key] = footer_page.enhance(sitemap_page.footer_link(page)).encode()


def collect(art, source):
    art['studio/circuit.html'] = sitemap_page.footer_link(circuit.render().decode('utf8')).encode('utf8')
    art['studio/rack.html'] = sitemap_page.footer_link(rack.render().decode('utf8')).encode('utf8')
    art[atlas.PAGE] = footer_page.enhance(sitemap_page.footer_link(atlas.render().decode('utf8'))).encode('utf8')
    art[sitemap_page.PAGE] = footer_page.enhance(sitemap_page.render().decode('utf8')).encode('utf8')
    art[engineering_page.PAGE] = engineering_page.render()
    art[decision_page.PAGE] = decision_page.render()
    # Retain new export rows while applying audited fields to the known devices.
    original = json.loads(source.read('dc/ai/chips.json'))
    audited = json.loads((ROOT / 'data/site/ai/chips.json').read_bytes())
    if original["cols"] != audited["cols"]:
        raise ValueError('Review the chip import columns')
    reference = {r[0]: r for r in audited['rows']}
    for row in original['rows']:
        row[0] = row[0].replace('PCle', 'PCIe')
        if 'PCle' in row[14]:
            row[14] = row[14].partition('#:~:text=')[0]
        if row[0] in ('Meta MTIA v1 (MTIA 100)', 'Meta MTIA v2 (MTIA 200)'):
            canonical = reference[row[0]]
            row[8:10] = canonical[8:10]
            row[14] = canonical[14]
    art['dc/ai/chips.json'] = json.dumps(original, ensure_ascii=False, separators=(',', ':')).encode()
    for asset in sorted((ROOT / 'static').rglob('*')):
        if asset.is_file() and asset.suffix in {'.js', '.css', '.svg', '.glb', '.mp4', '.webp', '.json', '.txt'}:
            art[asset.relative_to(ROOT).as_posix()] = asset.read_bytes()
    manifest = dict(tours={}, categories=[], models=[], catalog={}, supplemental=[], previews=[])
    supplied = json.loads(art.get('static/svg/manifest.json', b'{}')).get('items', [])
    maps = {x['file']: x.get('catalog_id') for x in supplied if x['category'] == 'catalog'}
    for key in list(art):
        if key.startswith('static/svg/catalog/') and key.endswith('.svg') and art[key]:
            slug = maps.get(key, Path(key).stem)
            if slug:
                if slug in manifest['catalog']:
                    raise ValueError('Duplicate catalog diagram for ' + slug)
                manifest['catalog'][slug] = Path(key).stem
            else:
                manifest['supplemental'].append(Path(key).stem)
        if key.startswith('static/media/categories/') and key.endswith('.mp4') and art[key]:
            if art.get(key[:-4] + '.webp') and re.fullmatch('[a-z0-9_-]+', Path(key).stem):
                manifest['categories'].append(Path(key).stem)
        if key.startswith('static/media/tours/') and key.endswith('.json'):
            tour = Path(key).stem
            if not re.fullmatch(r'[a-z0-9-]+', tour):
                raise ValueError(key)
            if all(art.get(key[:-5] + '-' + size + ext)
                   for size in ('wide', 'tall') for ext in ('.webp', '.mp4')):
                chapters = json.loads(art[key])["chapters"]
                if len(chapters) != 3 or not all(c.get("title") and c.get("note") for c in chapters):
                    raise ValueError('Expected three named chapters in ' + key)
                manifest['tours'][tour] = chapters
        for kind, prefix, suffix in [('models', 'static/models/glb/', '.glb'),
                                      ('previews', 'static/svg/switchboard/', '.svg')]:
            if key.startswith(prefix) and key.endswith(suffix) and art[key]:
                manifest[kind].append(Path(key).stem)
    art['static/odc-assets.json'] = json.dumps(manifest, separators=(',', ':')).encode()
    art['sitemap-intelligence.xml'] = conduit.sitemap()
    for filename in ('sitemap.xml', 'sitemap-index.xml'):
        if filename in source.namelist():
            index = source.read(filename).decode()
            if '</sitemapindex>' in index:
                link = '<sitemap><loc>https://odcmatrix.com/sitemap-intelligence.xml</loc></sitemap>\n'
                art[filename] = index.replace('</sitemapindex>', link + '</sitemapindex>').encode()
