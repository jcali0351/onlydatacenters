"""Offline, opt-in discovery pilot for four pinned public landing captures.

Render the five independent builds from unmodified inputs first. Never feed an
augmented landing back into its shell renderer. This module registers no route.
"""
from hashlib import sha256


# Manifest digests include both the native pages and the ten page-local assets.
HUBS = {'/grant-writing-library.html': '47c3e93cdeb11c53d2a8cb044fa65773fb7c85ca3d3776b5027665eb6524d4bc',
 '/grants.html': 'f7753044f6d6e09fe7a2a667e8c4aae0bb3e12ad30e30f5b96d00b05ffad2769',
 '/legal/library.html': '97ca9e8171a9a1192e9459417a96684d242bdea650f3d1126149ee73af8a0de8',
 '/quantum.html': '1ab8b96dd2b8dd4ad0bf5d546a99993b710badfc77c68b3324dc6b530ff45695',
 '/static/css/odc-architecture.css': 'b8019d3ad4af9106a75b27c1bf682fdee7b1e1f23a49024ac4a398f74803a781',
 '/static/css/odc-grants.css': '8f2c3ff0f3dada04d3a90836fbaec17dab3b53eb35a64dc0a491cdb7d3332382',
 '/static/css/odc-legal-library.css': '0b4f2d28d885bef5cb72c54fe1021dc1e200cb8225cce81a7b2fd499129725c5',
 '/static/css/odc-quantum.css': '055eeeb805b40817d289e15ff0ebc71c2c9014f0485cb07209d02ee76f0c8ea2',
 '/static/css/odc-students.css': 'fa78b90e0fbb3387d241caf80cdfd11ce88f17a11339230108cf1b3e665a00bd',
 '/static/js/odc-architecture.js': '32c8ece4614889f5de604425f67dffd3bc79051a2a89fdc4a6f31a88c8b01c5c',
 '/static/js/odc-grants.js': '6dbd0cfdbfdcafd10823294ed0b9ca96d167c1f8e74cf38071ce99ea050ce40c',
 '/static/js/odc-legal-library.js': '324a344b4ebf671a012db999fa787c8aaf110f27633b51e2575e91a06e65b07e',
 '/static/js/odc-quantum.js': 'c60640309f372872140f77fdef371dc6e2b2729b6ae5b6d980959e280769cffa',
 '/static/js/odc-students.js': '12854fd1549763cc9b16eb409011911878acf5c155c4d78a23faf3da94e76e44',
 '/students.html': '5d558b68de74a6a7fde752f54ce53116edee1b3f93bbdda88f26e973a1e466fe',
 '/studio/architecture.html': 'bf64686cbc2074011b69bc07dd69a7e77470345cea22f7050b3aabf203db8276'}
LANDINGS = {'/careers.html': 'f88a6e3645ef400bbd80af85e361b00f520ce5caa5712adfced570ac7f7d6dcb',
 '/debate.html': 'd53b7ef5d2e2c0202fbabc68385bb602e4a0b22d268d89a9f4ab52cd7e6415ce',
 '/studio/': 'c444b237c42d82f5a9849d70ad6677d65bd3efad3f13402981bd25f45446ca12',
 '/what-runs-here.html': '8b02a4cc7b0df81da9930fdc66dbe13c9d942cb983af79db764361fcce25fc95'}

# These fragments belong exclusively to the page bodies. Use native link styles.
# The Studio template places $practice just after the five mode choices.
INSERTIONS = {
    '/studio/': (
        b'</nav>\n  <section class="sh-practice">',
        b'<div class="study-links"><strong>Architecture Studio</strong>'
        b'<a href="/studio/architecture.html">Compare four building designs</a></div>\n  ',
    ),
    # tools/cms-learn.js, careers. Keep the Jobs role explorer independent.
    '/careers.html': (
        b'as many now run data center technician programs with the operators.</p>',
        b'<div class="ai-next"><a href="/students.html"><small>Student Hub</small>'
        b'Compare training programs and explore funding</a></div>',
    ),
    # tools/cms-debate.js, after the evidence note and before the citations.
    '/debate.html': (
        b'news page</a> follows votes, approvals and pauses.</p>',
        b'<div class="ai-next"><a href="/legal/library.html"><small>Legal library</small>'
        b'Find laws by jurisdiction</a><a href="/grants.html"><small>Grants</small>'
        b'Explore funding opportunities</a><a href="/grant-writing-library.html">'
        b'<small>Grant writing</small>Plan a proposal</a></div>',
    ),
    # tools/cms-learn.js, what-runs-here. Keep the existing table and map.
    '/what-runs-here.html': (
        b'the latency calculator</a> shows why inference stays near people.</p>',
        b'<div class="ai-next"><a href="/quantum.html"><small>Quantum computing</small>'
        b'Explore how quantum and classical computers share a task</a></div>',
    ),
}


def _check(expected, files):
    if files.keys() != expected.keys():
        raise ValueError('Check the exact preview file set')
    for path, checksum in expected.items():
        if sha256(files[path]).hexdigest() != checksum:
            raise ValueError(f'Review changed bytes at {path}')


def _insert(path, page, reverse):
    marker, addition = INSERTIONS[path]
    if path == '/studio/':
        left, right = marker.split(b'<section', 1)
        changed = left + addition + b'<section' + right
    else:
        changed = marker + addition
    original, replacement = (changed, marker) if reverse else (marker, changed)
    if page.count(original) != 1 or (page.count(addition) != int(reverse)):
        raise ValueError(f'Ambiguous insertion on {path}')
    start = page.index(original)
    if not page.index(b'<main ') < start < page.index(b'</main>'):
        raise ValueError('Link outside the native main content')
    return page.replace(original, replacement, 1)


def preview(landings, hubs):
    """Return just the four private captures after checking every destination."""
    _check(HUBS, hubs)
    _check(LANDINGS, landings)
    return {path: _insert(path, page, False) for path, page in landings.items()}


def restore(landings):
    """Reject partial, repeated and unrelated changes during recovery."""
    restored = {path: _insert(path, page, True) for path, page in landings.items()}
    _check(LANDINGS, restored)
    return restored
