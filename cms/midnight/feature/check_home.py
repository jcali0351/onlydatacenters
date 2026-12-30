"""Read-only drift check before a later cutover. Point this at a verified copy of the published site."""
from argparse import ArgumentParser
import hashlib
from pathlib import Path

# Digest of index.html, style.css, site.js and sitemap.xml in this order.
# This matches the release check. SHA-256 below also guards each edited page and stylesheet.
HOME = '427a0610e4ed7e3f535e840d12579b1e'
CHECKS = {
    'index.html': 'dd53a4b82bf03c07044ccf016729f84d5cd43a5abbda6334a2756c06f8c306f7',
    'brand/clips.js': 'c5dc17b886d73e8eba03a5dc9a12953fc80aed2d543e9b03eadb7a25c27de66a',
    'style.css': '7793a0b007887a5c66d7850f9f29698eab9921cb15322ff6eecea3bb8fe9a759',
    'site.js': 'b487fb90528b735095f1c64834895f7489dd3f36d6a05868a7055f9bfd9cb638',
    'sitemap.xml': '25664e1b0b69681f70a9693b09ceb41c35fd76e9d53aea4b165479962e784470',
    'brand/tools/tools.css': '3a7997371de7578349b25fb2f910f5fd566c62f66435cdc0df7663f0e13ee290',
    'brand/jobs/jobs.css': '1c8e5ba7e6cf83076b58aac5413860a42f4ac1293d18061a9e7d9017a6b7b3e9',
    'brand/films/player.css': 'f80bd9f6f2a12e464d1f90323202632f4edaa7b301239b48b7c7cda050533dce',
    'pipeline.html': '550dcd0fc547a1e677f3dbdc6686f6fcb94821f2a9da2b9581aeabd629376fb1',
    'ai-hub.html': '7a0a5bb1dd09d025e308fe52901f3d8195ec699040eaab14a94a65e5e23946ce',
    'tools.html': '229b57404ede709eaa6d682c7206609a58a3cadd00fe9301003bda60d8038d5b',
    'brand/tools/tools.js': '85299a5271fea83ece24c0af6ec51dda94b96b8653018e66f5fa5613a34ff38d',
    'static/js/odc-busbar.js': 'e0085a02e19179d90e0588880c3d28c8471a2151f3a1e74b786bb1ec85908a1b',
    'static/css/odc-busbar.css': '0506bfce412c7eee31a14a36a068787c5daadd06c630739b5c624969ec106330',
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
    'static/css/odc-kinetic.css': '9667acc476a2d7a3ec8f6e824fdfacf8e80c5cc9e1c04a6606c1e969bb1b7855',
    'static/js/odc-foley.js': '508daad42bb025efa3dcd70391e8058a1676bd6819da06a5b3af80cbc0244247',
    'static/js/odc-kinetic.js': 'bde4cc61a20003781c89681077fdec02449a449de97fa34f884732f160506a30',
    'static/js/odc-model.js': '3a98beb9888e89b2a2ab2c188ceb4282ae7a9aeda63439ebf2e84a9673f708ba',
    'static/js/odc-tour-player.js': 'bb6cb204f516fe79be4eaf8a3c4ebdd4b21e9b5ece9cc192d4c28b5cd855bdc7',
    'static/css/odc-cutaway.css': 'dd7e836431669583a20bb2375b3a24caa7c145be9fc162c3c0e78c5d7acee93d',
    'static/css/odc-directory.css': '236122ce44bf374b7d38160dc31b02c0aad2182301af171494a8426356de8722',
    'static/js/odc-cutaway.js': '105707d1c5ee74de1d3b31c5957ab6ba8a5ba472cc7d4b3a092a4341dae6e24b',
    'static/js/odc-cutaway-plant.js': '226b37199b7d220a5a94b4ce4a845534c106b3cb042364820d1c8d10ca69469f',
    'static/js/odc-cutaway-links.js': 'b0c9368972aa58f8b23f8f4794711e99ca20eb53ac62680b617a6c440efec012',
    'static/js/odc-cutaway-systems.js': 'de07ab92650c3543b6cebb4f4973a818b086cf663c41fc30b8418909fbf7f5cf',
    'static/js/odc-directory.js': '34096b44aa3473734125c82b9050a139573aba7a025c3349c3123edb84154a34',
    'static/media/odc-clouds.webp': '8783aa578116104bc0cbf350124dcc705cd6003003e380755fc649dcebcbeb7d',
    'directory.html': '1ee46f98af1f9545ac38689863ddaaac9554fc767d6084b81e3ebe2895eea019',
    'field-guide.html': 'd2a7080cf56a81f8cc83fc819e251dae81ec03cfe261a05eb4406aa1533501b8',
    'inside.html': '4932dab7a38da2d0851bf02c8d1455906577a53eda57808636d03361a254623e',
    'learn-chips.html': '5cccc759b830aa37217704943a37fead3d9d41de9702eeacb0293b3ad36db377',
    'learn-cooling.html': '5f9c4dd5539cf433f8237f508a9401e9415c9cf473bae4c052122c41e2106f50',
    'manufacturing.html': '214fdfb600269e7a78f1353e9da0a20f592da803a4bde099518cbd25f67834a6',
    'sitemap-pages.xml': '64ee45c099b942701c28e3cc83afee7d7715cb994f90a99cb2428dba84b6b9f9',
    'static/css/odc-convoy.css': '8728535fa139bff6da20680f187c830fb2f1298b2422045c82f16bdd7ba35591',
    'static/js/odc-convoy-globe.js': 'b1463c5651bcb1f75e618d9020c8b8b9d995936536bf578cdd028afcfe46bdf4',
    'static/js/odc-convoy.js': '4c09e2c35eef36f8e39e6d3d3c7b3974afba1a2609b1bdcfff1dba64bb74e0bd',
    'static/circuit/anatomy.js': 'a613fc43f35e1fde0226d854ce0e4e2cb80c5e265efb2aaa2c417f48d29b322f',
    'static/circuit/campus.webp': '05ce21187a952b5d86f55cbd5e2ed87eb4100495328b5ba63e686eb5696b66ec',
    'static/circuit/equipment.js': 'db70e4b4a2174182186976913685b72185032118483c52af31bd21585acf966c',
    'static/circuit/foundry.css': '8bb5d6edf4f06a4d231e9f2ccf65c7cc33ee8783a0d2b339f09b62ab3a1db179',
    'static/circuit/foundry.js': '0b1bb7f068eb48390d9375463da4f1905901b377d72bd7dd18eb8b913edfb259',
    'static/circuit/model.js': 'a4989abb11b79739231d51c7ff4233c83a3aae0981438fd78127daddd7c673d3',
    'static/circuit/profile.css': 'ef04f3d1036ff88f158eeda3fbe771383a32dd9fc18350240730b2a3e874a070',
    'static/circuit/profile.js': 'b30f02bba133d32c08e1df20d8a901b2a28dab96cf9f58deb20a5c7fb5ff1350',
    'static/circuit/scene.js': 'c842c5d9381847e97363ba624683e60b6ab0d164d064d29eb32822cb9411a91a',
    'static/circuit/studio.css': 'd0cef9dd17b0e1a6ace1d54c963064fb30c45d7d43f34c72a21d45f7c69bb6b7',
    'static/circuit/studio.js': 'ea6aaa104c440ba8173cce3d67c740b5c52b2974475cbbe8fd0fda42427c5e37',
    'static/circuit/thermal.js': '841fe2e512c506a147d52398edcab2e666524f1e7ed7ecefe470181c22fb5158',
    'studio/circuit.html': 'f82c0cd29aaf46e0364a81be10d4031f5a887e40beb428672f2ebdff9bcb0bc9',
    'static/rack/chassis.js': 'e0db5ac0be0fe375e85960e05bfe570cf6a5953ce77bd8c7fb32692207656793',
    'static/rack/icons.js': '9b47433c708b057979c43482bf6a15a8256a781c486daef84b2bd3d8df8051ed',
    'static/rack/model.js': '4c730d451f6466d7a3133efe884f7902a3ea335822dd1ba28d32574145e87a57',
    'static/rack/power.css': '1b899684df22f7767a620f04a70121b1087548d24fe50a9405241f4f5c82f1a5',
    'static/rack/power.js': '10034edaacdf9f1744ccdc0668c0d20d2d0a5f281bfa9e9356cd8cbc062fcaf7',
    'static/rack/rack.png': '6eeb67c9554d6d9cbe2ca5f7af4b78b641a6e7e333b88970daa21e46bb1dc8d3',
    'static/rack/scene.js': 'd9f3e3e2e0e8e6b2eca6667283f20dcab057541320147446bab7f8cc58029f1e',
    'static/rack/studio.css': '6c9fa0355128e750704ee17af6eefc6d9f905cb621ab9bbf6c607d25c54744f7',
    'static/rack/studio.js': '999f3ca7865b2d6ab22ac587003665c3e04b9297e4baf2f302d3d83f3ac341d4',
    'static/rack/thermal.js': '6812f7521fc6858e4f5e28d8ed70642a5e8898c129ad3293b052a15a2acbf2f8',
    'static/rack/xray.css': 'ed437e520a2f68d98593b6766b2435a861d1b75fc877e2bbd773c2b0917f3789',
    'static/rack/xray.js': '296631319740632d8b19959857286f65ebf8ddedec67225ec5e2bd43add67d89',
    'studio/rack.html': 'ccb838bf116e320a66d226a91d12bcada7b004469eb12c35f61ad94757a2ea40',
    'static/rack/discussion.js': 'a56a4df8bb745d7743c869204b8b16919bbde1c3581b7ba80b01428fe519b64c',
    'static/rack/loop.js': '91dd0229c6ab0df3715d49b34c69693a94ddd1be323f5b188fea213ecf486287',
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
