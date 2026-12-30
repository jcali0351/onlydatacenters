"""Read-only drift check before a later cutover. Point this at a verified copy of the published site."""
from argparse import ArgumentParser
import hashlib
from pathlib import Path

# Digest of index.html, style.css, site.js and sitemap.xml in this order.
# This matches the release check. SHA-256 below also guards each edited page and stylesheet.
HOME = 'ea34a3552c48676feeb23c78878e11e7'
CHECKS = {
    'index.html': 'cf488174361d1c31d545898966b0ba53aafbd05814de6e4cc37c548bb233915d',
    'brand/clips.js': 'c5dc17b886d73e8eba03a5dc9a12953fc80aed2d543e9b03eadb7a25c27de66a',
    'style.css': '7793a0b007887a5c66d7850f9f29698eab9921cb15322ff6eecea3bb8fe9a759',
    'site.js': '0775dfa48f1970ed249e34bca85909bae9d5027c839d27f18f82fb697a9a1b65',
    'sitemap.xml': '25664e1b0b69681f70a9693b09ceb41c35fd76e9d53aea4b165479962e784470',
    'brand/tools/tools.css': '3a7997371de7578349b25fb2f910f5fd566c62f66435cdc0df7663f0e13ee290',
    'brand/jobs/jobs.css': '1c8e5ba7e6cf83076b58aac5413860a42f4ac1293d18061a9e7d9017a6b7b3e9',
    'brand/films/player.css': 'f80bd9f6f2a12e464d1f90323202632f4edaa7b301239b48b7c7cda050533dce',
    'pipeline.html': 'c754a441706cab70fea465f65f33fbdc872e292c78e200eb55be57c0ca213260',
    'ai-hub.html': '9d21b678b8f1d401eae81edd23d8478e1ec665f4a525e68d7e40e2afc7d9b97b',
    'tools.html': '1dfdb1fee7ba491fe0ef7e15f7e51646efe4ff42c1d6c49574ee59ccde21a8bf',
    'brand/tools/tools.js': '85299a5271fea83ece24c0af6ec51dda94b96b8653018e66f5fa5613a34ff38d',
    'static/js/odc-busbar.js': '91e08bd8486ec8924102a869f83a447a20dce81b41039095851ef2d4a14ec8ec',
    'static/css/odc-busbar.css': '37149d1e3053846686aa004b1e6bc14f64c88d7f110061051bd069d6687534f6',
    'static/js/odc-workbench.js': 'df78a4fda118126c54c8cae94ab9ed4ef7f5374d370ad14c99dcdf2340cc62d2',
    'static/js/odc-preferences.js': '74a4a48715b56082af5d70ac9d5b13028eabdb74ca0ba58f3ca88070a14c919a',
    'static/odc-assets.json': '90a15ef4b5c4884e4ef5da142af989bbc03d780c047a13d68196818338c4e192',
    'sitemap-intelligence.xml': 'd8e9a0887a2b731db43a41d8edef5ecdce486bca2be4590d3b09f6e1d70bd39d',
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
