"""Original exploded-view illustration system. Shapes are graphic motifs, never floorplans."""
from hashlib import sha256
from html import escape
import re


def key(name):
    label = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
    return label + '-' + sha256(name.encode()).hexdigest()[:8]


# Family, visual composition, trace and edge colours. No association with official trade dress.
FAMILIES = [
    (r'\bTPU\b', 'grid', '59dfff', 'ffc275'),
    (r'Instinct', 'islands', 'ff9364', 'ffc966'),
    (r'Radeon|GeForce', 'lanes', '58f1cd', 'a9ee7a'),
    (r'Quadro|RTX', 'ribbon', 'ada4ff', '65dbff'),
    (r'Ascend', 'split', 'ff929b', 'ffcf8c'),
    (r'MTIA|Maia', 'grid', '74a9ff', '55f2f2'),
    (r'Gaudi|Intel', 'split', '65bbff', '86f4ff'),
    (r'Trainium|Inferentia', 'islands', 'ffbf59', '62e3db'),
    (r'Groq|XPU|Kunlun', 'ribbon', 'ffac66', 'ff8e81'),
    (r'Cambricon|Siyuan|MLU', 'lanes', 'bc9aff', 'f29ad2'),
    (r'Blackwell|Rubin|GB200|B200|GH200', 'split', '64f3d0', '8ac6ff'),
    (r'Tesla|TITAN|V100|P100', 'grid', '67baff', '57e8ca'),
    (r'NVIDIA', 'lanes', '60ecbc', 'bada84'),
    (r'GPGPU|GPU', 'islands', '89bcff', 'd9a8ff'),
    (r'.', 'ribbon', '4bddec', 'c2b4ff')
]


def draw(chip):
    """Three addressable planes, in assembly order. Safe as a stand-alone image or SVG use."""
    name = chip['name']
    ink = sha256(name.encode()).digest()
    family, a, b = next((f, x, y) for p, f, x, y in FAMILIES
                        if re.search(p, name + ' ' + chip['type'], re.I))
    edge = 'PCIe' in name
    socket = bool(re.search(r'\b(SXM\d*|OAM)\b', name))
    # Larger listed memory values get a wider frame. All dimensions are unitless.
    extent = sum((chip['memory'] or 0) >= t * 1e9 for t in (16, 40, 80, 144))
    w = 272 if edge else (212 if socket else 184 + 8 * extent) + ink[0] % 6 * 4
    h = 136 if edge else (192 if socket else 164 + ink[1] % 8 * 4)
    cx, cy = w // 2, h // 2
    ox, oy = 240 - cx + .85 * cy, 161 - .34 * cx - .50 * cy
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="960" height="576" viewBox="0 0 480 288" role="img">'
           f'<title>{escape(name)} · conceptual chip illustration</title><defs>']
    add = out.append
    for label, colors in [('board', ('174461', '123146', '102735')),
                          ('rim', ('e0f6ff', '557b96', 'b7d0df')),
                          ('chip', (a, '215381', '11233e')),
                          ('metal', ('274f68', '091f36', '23415d')),
                          ('gold', ('ffdfa0', 'd28035', 'ffcc69'))]:
        add(f'<linearGradient id="{label}" x2=".8" y2="1"><stop stop-color="#{colors[0]}"/>'
            f'<stop offset=".47" stop-color="#{colors[1]}"/><stop offset="1" stop-color="#{colors[2]}"/></linearGradient>')
    add('<pattern id="vias" width="5" height="5" patternUnits="userSpaceOnUse">'
        '<circle r=".74" cx="2" cy="2" fill="#9dbdce"/></pattern>'
        '<pattern id="contacts" width="5" height="5" patternUnits="userSpaceOnUse">'
        '<path d="M0 0v5" stroke="#081931" stroke-width="2"/></pattern>')
    step = 4 + ink[2] % 5
    add(f'<pattern id="tiles" width="{step}" height="{step+2}" patternUnits="userSpaceOnUse">'
        f'<path d="M0 0V{step+2}H{step}" fill="none" stroke="#071428" stroke-width="1.8"/>'
        f'<path d="M1 1H{step-1}" fill="none" stroke="#{a}" stroke-width=".6"/></pattern></defs>')

    def plane(z):
        add(f'<g transform="matrix(1 .34 -.85 .5 {ox:g} {oy-z:g})">')

    def rect(x, y, width, height, color, stroke='none', r=0):
        add(f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{r}" fill="{color}" stroke="{stroke}"/>')

    def path(d, color, size=1):
        add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{size}"/>')

    def slab(x, y, width, height, z, depth, color, stroke, r=2):
        # Project vertical edges back into the board plane.
        f, g = round(depth * .85 / .789, 2), round(depth / .789, 2)
        plane(z)
        X, Y = x + width, y + height
        add(f'<path d="M{x} {Y}h{width}l{f} {g}h-{width}z" fill="#112941" stroke="#436582"/>'
            f'<path d="M{X} {y}v{height}l{f} {g}v-{height}z" fill="#09192c" stroke="#395c74"/>')
        rect(x, y, width, height, color, stroke, r)
        add('</g>')

    add('<g id="substrate">')
    plane(-13)
    rect(-3, -3, w+6, h+6, '#050e1f', '#1c4960', 8)
    rect(0, 0, w, h, 'url(#contacts)', r=5)
    add('</g>')
    slab(0, 0, w, h, 0, 10, 'url(#board)', '#84b3cc', 5)
    plane(0)
    rect(5, 5, w-10, h-10, 'url(#vias)', '#40637e', 3)
    # Four fan-outs with individually stepped vias and termination pads.
    for side, (left, top, turn, length) in enumerate(((0, 0, 0, w), (w, 0, 90, h),
                                                       (w, h, 180, w), (0, h, 270, h))):
        add(f'<g transform="translate({left} {top}) rotate({turn})">')
        traces = []
        for j in range(10):
            x = length // 2 - 46 + j * 10
            y = 9 + (ink[4 + side] + j * 3) % 11
            slant = (1 if j < 5 else -1) * (6 + (ink[13+side] % 10))
            traces.append(f'M{x} 6V{y}l{slant} {abs(slant)}v20')
        path(''.join(traces), '#488fa7', 1.5)
        path(traces[ink[8+side] % 10], '#'+b, 1.7)
        for k in (15, length-42):
            rect(k, 7, 27, 6, 'url(#gold)')
            rect(k, 7, 27, 6, 'url(#contacts)')
        if socket:
            add('<circle cx="10" cy="10" r="7" fill="#081622" stroke="#a3bfca" stroke-width="3"/>')
        add('</g>')
    # Main routes and pads remain visible when the drawing opens.
    rect(cx-52, cy-32, 104, 64, '#0b2036', '#4c7b91', 6)
    rect(cx-47, cy-26, 94, 52, 'url(#vias)', '#'+a, 4)
    for flip in (0, 180):
        add(f'<g transform="rotate({flip} {cx} {cy})">')
        path(''.join(f'M{cx-39+i*7} {cy-19}v8l11 11v13' for i in range(6)), '#'+a, 1.4)
        add('</g>')
    if edge:
        for start, size in ((18, 55), (78, 137)):
            rect(start, h-6, size, 17, 'url(#gold)', '#ffcc77')
            rect(start, h-6, size, 17, 'url(#contacts)')
    path('M20 25h14l-14 14z', '#'+a, 2.5)
    add('</g>')
    # Silhouette cues include a keyed edge, bright corner rails, tab arrays or mounting collars.
    if not edge and not socket:
        if family in ('grid', 'ribbon'):
            for xx in (-5, w-5):
                slab(xx, cy-52, 10, 104, 5, 6, 'url(#rim)', '#a8c9df')
                plane(6)
                rect(xx+1, cy-48, 8, 96, 'url(#contacts)')
                add('</g>')
        if family in ('islands', 'lanes'):
            plane(0)
            for yy in (-8, h):
                rect(27, yy, w-54, 8, 'url(#gold)', '#ffc274')
                rect(27, yy, w-54, 8, 'url(#contacts)')
            add('</g>')
        if family in ('split','islands'):
            for xx in (1, w-24):
                for yy in (1, h-19):
                    slab(xx, yy, 23, 18, 7, 7, 'url(#metal)', '#75a6c9')
                    plane(7)
                    rect(xx+3, yy+3, 17, 12, 'url(#contacts)', '#'+b)
                    add('</g>')
    add('</g>')

    iw = (114 if edge else 90) + ink[3] % 6 * 6
    iw = min(iw, w-76)
    ih = 62 + ink[4] % (4 if edge else 8) * 6
    x, y = cx - iw//2, cy - ih//2
    add('<g id="carrier">')
    slab(x-20, y-17, iw+40, ih+34, 8, 8, 'url(#rim)', '#def6ff')
    slab(x-16, y-13, iw+32, ih+26, 11, 3, 'url(#metal)', '#35556a')
    plane(11)
    rect(x-13, y-10, iw+26, ih+20, 'url(#vias)', '#'+a)
    rect(x+5, y+5, iw-10, ih-10, '#0d2844', '#4c779e')
    for k in range(4):
        plane_x = x + 10 + k * (iw-18)//4
        rect(plane_x, y+10, (iw-22)//4, ih-20, 'url(#tiles)', '#52849c')
    path(f'M{x} {y-7}h{iw}M{x} {y+ih+7}h{iw}', '#'+b, 2)
    add('</g>')
    # Distinct peripheral motifs for named variants. Pattern counts do not denote component counts.
    n = 2 + (extent + ink[10]) % 3
    length = (ih+28)//n - 4
    for xx in (x-35, x+iw+22):
        for i in range(n):
            yy = y - 14 + (length+4)*i
            slab(xx, yy, 13, length, 9, 9, 'url(#metal)', '#90b5c6')
            plane(9)
            rect(xx+3, yy+3, 7, length-6, 'url(#contacts)', '#'+a)
            add('</g>')
    add('</g><g id="silicon">')
    slab(x-3, y-3, iw+6, ih+6, 20, 9, 'url(#gold)', '#e3ba79')
    plane(21)
    rect(x, y, iw, ih, '#07172d', '#e7f6ff')
    cols, rows = {'split': (2, 1), 'grid': (2, 2), 'islands': (3, 2),
                  'lanes': (3 + ink[5] % 2, 1), 'ribbon': (1, 3)}[family]
    cell, band = iw // cols, ih // rows
    for i in range(cols):
        for j in range(rows):
            u, v = x+i*cell+2, y+j*band+2
            rect(u, v, cell-4, band-4, 'url(#chip)', '#'+a)
            rect(u, v, cell-4, band-4, 'url(#tiles)')
            d = ink[18+i*2+j]
            if d & 1:
                rect(u+2, v+3+(d//2 % (band-11)), cell-8, 3, '#'+b)
            else:
                rect(u+3+d % (cell-11), v+2, 3, band-8, '#'+b)
    path(f'M{x+1} {y+ih}V{y}h{iw}', '#e6feff', 1.5)
    add('</g></g></svg>')
    return ''.join(out).encode('utf-8')
