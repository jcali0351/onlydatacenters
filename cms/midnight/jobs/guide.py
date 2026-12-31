"""Jobs-only composition using the same editorial rows and diagrams as Careers."""
import ast
import json
from pathlib import Path
import re
import runpy

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parents[2]
CLIPS = {
    'critical-facilities': ('Power meters', 'categories/metering_acoustics'),
    'high-voltage-electrician': ('Substation equipment', 'categories/transformer_substation'),
    'hvac-chiller': ('Liquid cooling', 'categories/liquid_cooling'),
    'fiber-cabling': ('Connecting fiber', 'studio/fiber'),
    'network-operations': ('Network switches', 'categories/network_switch'),
    'data-center-technician': ('Inside a rack', 'studio/rack-door'),
    'construction-trades': ('Campus layout', 'heroes/campus'),
}


def roles():
    # Read only the literal rows in the existing Careers generator.
    source = (PROJECT / 'tools/cms-learn.js').read_text(encoding='utf8')
    rows = re.findall(r'const JOBS = (\[.*?\]);', source, re.S)
    if len(rows) != 1:
        raise ValueError('Review the Careers source before building Jobs')
    articles = ''.join(
        f'<article><h3>{title}</h3><p>{what}</p><p class="path"><b>Getting in:</b> {path}</p></article>'
        for title, what, path in ast.literal_eval(rows[0])
    ).replace("'", "&#39;")
    shared = runpy.run_path(str(PROJECT / 'intelligence/conduit/career_roles.py'))
    guide = shared['_render'](articles)
    for title, (_, slug) in shared['ROLES'].items():
        if slug not in CLIPS:
            continue
        label, path = CLIPS[slug]
        start = guide.index('<h3>' + title + '</h3>')
        end = guide.index('</article>', start)
        preview = (
            f'<button class="cb-preview" type="button" hidden aria-haspopup="dialog" '
            f'data-preview="/static/media/{path}.mp4" data-poster="/static/media/{path}.webp">'
            f'<span class="cb-play-mark" aria-hidden="true"></span>'
            f'<span class="cb-sr">Play film about </span>{label}</button>')
        guide = guide[:end] + preview + guide[end:]
    guide = guide.replace('id="career-roles">The jobs', 'id="career-roles" tabindex="-1">Explore career paths')
    guide = guide.replace('href="/jobs/">View open jobs', 'href="/jobs/#job-listings">Browse openings')
    return shared['ASSETS'], guide.replace('↗</span></a>', '↑</span></a>')


# Verified employer career pages stay useful when the listings feed has expired.
BOARDS = {
    'Anthropic': ('anthropic.com', 'https://job-boards.greenhouse.io/anthropic'),
    'CoreWeave': ('coreweave.com', 'https://www.coreweave.com/careers'),
    'Crusoe': ('crusoe.ai', 'https://www.crusoe.ai/about/careers'),
    'Lambda': ('lambda.ai', 'https://lambda.com/careers'),
    'Nebius': ('nebius.com', 'https://careers.nebius.com/'),
    'Nscale': ('nscale.com', 'https://www.nscale.com/careers'),
}


def employer_links(art, key):
    data = PROJECT / 'data'
    domains = json.loads((data / 'logo_domains.json').read_bytes())
    logos = json.loads((data / 'logos/index.json').read_bytes())
    links = []
    for employer, (domain, url) in BOARDS.items():
        name = domain + '.png'
        if domains.get(employer) != domain or logos.get(employer) != name:
            raise ValueError('Review employer artwork for ' + employer)
        image = (data / 'logos' / name).read_bytes()
        if image[:8] != b'\x89PNG\r\n\x1a\n' or image[16:24] != (64).to_bytes(4, 'big') * 2:
            raise ValueError('Expected a 64px PNG for ' + employer)
        path = 'brand/jobs/logos/' + name
        art[path] = image
        links.append(f'<a data-employer="{employer}" data-logo="/{path}?v={key(image)}" '
                     f'href="{url}" rel="noreferrer">{employer} <span aria-hidden="true">↗</span></a>')
    return '\n'.join(links)
