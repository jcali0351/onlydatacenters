"""Read-only drift check before a later cutover. Point this at a verified copy of the published site."""
from argparse import ArgumentParser
import hashlib
from pathlib import Path

# Digest of index.html, style.css, site.js and sitemap.xml in this order.
# This matches the release check. SHA-256 below also guards each edited page and stylesheet.
HOME = '8e10ad91691b163078b99e1b23d9ab06'
CHECKS = {
    'index.html': 'd43db17aa73a5e46801c08296eea24630601d551f1610204bdf056b07182bdae',
    'brand/clips.js': 'c5dc17b886d73e8eba03a5dc9a12953fc80aed2d543e9b03eadb7a25c27de66a',
    'style.css': '7793a0b007887a5c66d7850f9f29698eab9921cb15322ff6eecea3bb8fe9a759',
    'site.js': '54fb592beb2088c3766bb0ef669952ddff4dff0a15d4a49dac2485e9b961fc8e',
    'sitemap.xml': '25664e1b0b69681f70a9693b09ceb41c35fd76e9d53aea4b165479962e784470',
    'brand/tools/tools.css': '3a7997371de7578349b25fb2f910f5fd566c62f66435cdc0df7663f0e13ee290',
    'brand/jobs/jobs.css': '1c8e5ba7e6cf83076b58aac5413860a42f4ac1293d18061a9e7d9017a6b7b3e9',
    'brand/films/player.css': 'f80bd9f6f2a12e464d1f90323202632f4edaa7b301239b48b7c7cda050533dce',
    'pipeline.html': '03eaa7255ca00aa41df53e82bee42585cbbe75780ed0582ba004be74d2db54e8',
    'ai-hub.html': '418c8ebfdb0976ecef81b4a33a7f3e772db952d6a450068c6bb7252f011fbd0b',
    'tools.html': 'e61258091839a53830a72c569ded37620cc183950e5d74bec7ad75e21d0e241f',
    'brand/tools/tools.js': '85299a5271fea83ece24c0af6ec51dda94b96b8653018e66f5fa5613a34ff38d',
    'static/js/odc-busbar.js': '6792de359431c90aeb87f569e2ddb9022f1f18a942df79b89f88551d2884d00f',
    'static/css/odc-busbar.css': 'cd47dcd03f6afcea591350a86e0b3387c878895c749376a477cb554532abe258',
    'static/js/odc-workbench.js': 'a85bbd7f5d1884705c11843f76180168027f069fd73b2bfb027c504e33cd8490',
    'static/js/odc-preferences.js': '94d5c1dc81a030eea82efac39dbd174666a211a40cb23c2339fafb7b7b1ab0f8',
    'static/odc-assets.json': '90a15ef4b5c4884e4ef5da142af989bbc03d780c047a13d68196818338c4e192',
    'sitemap-intelligence.xml': 'd8e9a0887a2b731db43a41d8edef5ecdce486bca2be4590d3b09f6e1d70bd39d',
    'static/media/heroes/grid.webp': 'b4bd6cd444eb425bc7c10b2fe23b8e35d7de57ee2de99c367e98c38cf4392dfb',
    'static/media/heroes/grid.mp4': 'd657c565515cb95980b90f0e58da0b5c62dafa53c3d822a1d63e226ff278a3d3',
    'static/media/heroes/campus.webp': '775036150af4fa998adb2e993712b2d623877d536faac6a78aa48b641c1080c9',
    'static/media/heroes/campus.mp4': '93879510ceee873215a731c3766ccaae5edd4f4f0589ac198323537d5a980deb',
    'static/media/heroes/hall.webp': '2b1df4fa4c9177babb8696f994da8ca5af25f357148133a58cc3b02e1e91e6bf',
    'static/media/heroes/hall.mp4': '57a9119994e683789314caee5f3967f338cfbf204a9e1c3800190b9ca90f9bb6',
    'static/css/odc-heroes.css': 'd8929ef71406893f7368ceb43f6b0d80c0fdf36927258af9840c1d550ad9ac22',
    'static/js/odc-heroes.js': '159aa604e6d5c155875bc5d67be2b7cd01fdc508b22014631bd68148e999cff9',
    'brand/jobs/jobs.js': '816939c281073d90671529b8395bf4924de3ac8554bbbb735120c1cab673e622',
    'static/css/odc-kinetic.css': 'ae7f235e8adbddb2071a1b919674ff97bc83c9244db86145e1294938044a83a6',
    'static/js/odc-foley.js': '508daad42bb025efa3dcd70391e8058a1676bd6819da06a5b3af80cbc0244247',
    'static/js/odc-kinetic.js': 'bde4cc61a20003781c89681077fdec02449a449de97fa34f884732f160506a30',
    'static/js/odc-model.js': '3a98beb9888e89b2a2ab2c188ceb4282ae7a9aeda63439ebf2e84a9673f708ba',
    'static/js/odc-tour-player.js': 'bb6cb204f516fe79be4eaf8a3c4ebdd4b21e9b5ece9cc192d4c28b5cd855bdc7',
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
