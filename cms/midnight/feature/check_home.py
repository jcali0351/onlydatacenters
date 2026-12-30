"""Read-only drift check before a later cutover. Point this at a verified copy of the published site."""
from argparse import ArgumentParser
import hashlib
from pathlib import Path

# Digest of index.html, style.css, site.js and sitemap.xml in this order.
# This matches the release check. SHA-256 below also guards each edited page and stylesheet.
HOME = '940cfc94494a2742c1bc7db743cd0940'
CHECKS = {
    'index.html': '807259d0c8c997d6a0a98cfca02aabcb55a8bbec445c8446e8916943e78ead18',
    'style.css': '35c29561fbd540a21d30e554f13292557904fb25d74a7050b3fb65e8a36258a7',
    'site.js': '75ce48d1e7aaf6dfb7f3a1de8f6d6f4bfa4a3519a8ca66fb3ee27a2eade8c83f',
    'sitemap.xml': 'c46b9a2248eb5e6cf7203839a51c78c7bdd1e87dcd1827669138f6fd543fe806',
    'brand/tools/tools.css': '3a7997371de7578349b25fb2f910f5fd566c62f66435cdc0df7663f0e13ee290',
    'brand/jobs/jobs.css': '1c8e5ba7e6cf83076b58aac5413860a42f4ac1293d18061a9e7d9017a6b7b3e9',
    'brand/films/player.css': 'f80bd9f6f2a12e464d1f90323202632f4edaa7b301239b48b7c7cda050533dce',
    'pipeline.html': '8333e60fbf5d6058fd85fb8922060223074e655cefd4be26e7c6ee09e0488b84',
    'ai-hub.html': '4cae19725ab50708026ed30fcf614cb60228591e415473994b824d580efb1ab9',
    'tools.html': '832ad1b2825d8b8c44c9faf2c2790e848fd73ad011efd7110e5f872437347965',
}


def verify(site):
    failures = []
    for name, checksum in CHECKS.items():
        path = site / name
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
            failures.append(name)
    files = [source for source in Path(__file__).parent.iterdir() if source.suffix in {'.js', '.css', '.mp4', '.webp'}]
    if len(files) != 14:
        raise ValueError('Check that all 14 approved film files are available')
    for source in files:
        path = site / 'brand/feature' / source.name
        if not path.is_file() or path.read_bytes() != source.read_bytes():
            failures.append('brand/feature/' + source.name)
    if failures:
        raise ValueError('Review changed or missing files before release. ' + ', '.join(failures))
    digest = hashlib.md5(usedforsecurity=False)
    for name in ('index.html', 'style.css', 'site.js', 'sitemap.xml'):
        digest.update((site / name).read_bytes())
    if digest.hexdigest() != HOME:
        raise ValueError('Homepage drift detected')
    return digest.hexdigest()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    print(verify(parser.parse_args().directory))
