"""Offline WebGL rendering of three silent ODC Matrix short films."""
import argparse
import base64
import json
from pathlib import Path
import subprocess

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

SOURCE = Path(__file__).resolve().parent
WIDTH, HEIGHT, FPS, FRAMES = 1280, 560, 24, 192
THRESHOLDS = {
    'campus': (112, 110, 105, 0),
    'grid': (151, 148, 140, 0),
    'hall': (92, 94, 112, 0),
}


def matte():
    """Leave room for readable foreground copy at the left of each scene."""
    y, x = np.mgrid[0:HEIGHT, 0:WIDTH]
    fade = .99 - .32 * ((x / WIDTH - .67)**2 + 1.45 * (y / HEIGHT - .5)**2)
    fade *= .48 + .52 * np.clip(x / (WIDTH * .47), 0, 1)
    return cv2.merge([np.clip(fade, .22, 1).astype('float32')] * 3)


def composite(data_url, vignette, name):
    raw = base64.b64decode(data_url.split(',', 1)[1])
    frame = cv2.imdecode(np.frombuffer(raw, np.uint8), 1)
    light = cv2.subtract(frame, THRESHOLDS[name])
    low = cv2.resize(light, (320, 140), interpolation=cv2.INTER_AREA)
    bloom = cv2.addWeighted(cv2.GaussianBlur(low, (0, 0), 1.3), .77,
                            cv2.GaussianBlur(low, (0, 0), 5), 1.1, 0)
    frame = cv2.addWeighted(frame, 1, cv2.resize(bloom, (WIDTH, HEIGHT)), 1, 0)
    return cv2.multiply(frame, vignette, dtype=cv2.CV_8U)


def verify(path):
    probe = subprocess.check_output([
        'ffprobe', '-v', 'error', '-of', 'json', '-show_streams', str(path)
    ])
    stream, = json.loads(probe)['streams']
    assert stream['codec_name'] == 'h264' and stream['pix_fmt'] == 'yuv420p'
    assert (stream['width'], stream['height']) == (WIDTH, HEIGHT)
    assert stream['avg_frame_rate'] == '24/1' and int(stream['nb_frames']) == FRAMES
    assert float(stream['duration']) == 8
    contents = path.read_bytes()
    assert contents.index(b'moov') < contents.index(b'mdat')
    assert len(contents) <= 2_000_000
    poster = cv2.imread(str(path.with_suffix('.webp')))
    assert poster.shape == (HEIGHT, WIDTH, 3)
    video = cv2.VideoCapture(str(path))
    ok, first = video.read()
    assert ok and float(cv2.absdiff(first, poster).mean()) < 4
    video.set(cv2.CAP_PROP_POS_FRAMES, FRAMES - 1)
    ok, last = video.read()
    video.release()
    assert ok and float(cv2.absdiff(first, last).mean()) < 10
    print(f'{path.name} {len(contents):,} bytes, loop boundary difference '
          f'{cv2.absdiff(first, last).mean():.2f} of 255', flush=True)


def render(page, three, path, still):
    name = path.stem

    def offline(route):
        if route.request.url == 'https://render.invalid/three.js':
            return route.fulfill(content_type='application/javascript', path=three)
        if route.request.url == 'https://render.invalid/':
            return route.fulfill(content_type='text/html', body='<body></body>')
        return route.abort()

    page.route('**/*', offline)
    page.goto('https://render.invalid/')
    script = '\n'.join((SOURCE / js).read_text(encoding='utf-8-sig')
                       for js in ['scene.js', name + '.js'])
    page.evaluate("""async () => {
        const T = await import('/three.js');
    """ + script + """
        window.capture = t => {
            update(t * 2 * Math.PI);
            camera.setViewOffset(1280, 560, -185, 0, 1280, 560);
            renderer.render(scene, camera);
            return renderer.domElement.toDataURL('image/jpeg', .98);
        };
    }""")
    vignette = matte()

    def frame(i):
        raw = page.evaluate('t => window.capture(t)', i / FRAMES)
        return composite(raw, vignette, name)

    if still:
        for i in (0, 48, 96, 144):
            assert cv2.imwrite(str(path.parent / f'{name}-{i}.jpg'), frame(i))
        return
    command = [
        'ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-s', '1280x560',
        '-r', str(FPS), '-pixel_format', 'bgr24', '-i', 'pipe:0', '-an', '-c:v',
        'libx264', '-threads', '6', '-preset', 'medium', '-pix_fmt', 'yuv420p',
        '-crf', '18', '-maxrate', '1740k', '-bufsize', '2400k', '-g', '96',
        '-movflags', '+faststart', str(path)
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as proc:
        for i in range(FRAMES):
            proc.stdin.write(frame(i).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError(f'Encoder failed on {name}')
    video = cv2.VideoCapture(str(path))
    ok, first = video.read()
    video.release()
    assert ok and cv2.imwrite(str(path.with_suffix('.webp')), first,
                              [cv2.IMWRITE_WEBP_QUALITY, 84])
    verify(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--repo', type=Path, default=Path.cwd())
    parser.add_argument('--only', choices=THRESHOLDS, nargs='+', default=list(THRESHOLDS))
    parser.add_argument('--channel', default='msedge')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--still', action='store_true')
    mode.add_argument('--verify', action='store_true')
    args = parser.parse_args()
    paths = [args.output / (name + '.mp4') for name in args.only]
    if args.verify:
        for path in paths:
            verify(path)
        return
    three = args.repo / 'vendor/three.module.min.js'
    if not three.is_file():
        parser.error('Pass the ODC repository root as --repo')
    args.output.mkdir(parents=True, exist_ok=True)
    cv2.setNumThreads(3)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel=args.channel, headless=True,
            args=['--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling']
        )
        for path in paths:
            page = browser.new_page(viewport=dict(width=WIDTH, height=HEIGHT))
            render(page, three, path, args.still)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()
