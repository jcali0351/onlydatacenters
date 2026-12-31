"""Directory-only transformer contracts. No network or live listings required."""
from hashlib import sha256
from html.parser import HTMLParser
import importlib.util
from pathlib import Path
import re

import pytest

spec = importlib.util.spec_from_file_location("directory_hero_page",
    Path(__file__).with_name("directory_hero_page.py"))
hero = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hero)

FIXTURE = (
    '<!doctype html>\r\n<html><head><link rel="canonical" href="https://odcmatrix.com/directory.html">'
    '<script type="application/ld+json">{"@type":"WebPage"}</script></head><body>'
    '<main id="main"><section class="band html-block"><div class="wrap">'
    '<h1>The data center directory</h1><p>Current count &amp; search instructions</p>'
    '<div class="dc-dir"></div><section class="dc-page-guide">Guide</section></div></section>'
    '</main>\n<footer><a href="contact.html">Contact</a></footer></body></html>'
)


class Tags(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.tags = []
        self.feed(page)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


def test_inverse_and_idempotence():
    staged = hero.enhance(FIXTURE)
    assert staged == hero.enhance(staged)
    assert hero.restore(staged).encode() == FIXTURE.encode()


@pytest.mark.parametrize('tag', ('h1', 'footer', 'main', 'link rel="canonical"', 'a href=',
                                 'script type="application/ld\\+json"', 'section class="dc-page-guide"'))
def test_existing_mounts(tag):
    page = hero.enhance(FIXTURE)
    assert len(re.findall('<' + tag, page)) == len(re.findall('<' + tag, FIXTURE)) == 1
    assert hero.HOST in page and page.count('class="dc-dir"') == 1
    assert FIXTURE.split(hero.HOST)[1] in page


@pytest.mark.parametrize('before,after', (
    ('/directory.html', '/other.html'), ('<h1>', '<h1 lang="en">'),
    (hero.HOST, ''), (hero.HOST, hero.HOST * 2), ('</p>', '</p><video></video>'),
    ('</p>', '</p><span></span>'), ('</head>', ''), ('</p>', '</p><h1>Other</h1>'),
))
def test_unexpected_shell_rejected(before, after):
    with pytest.raises(ValueError):
        hero.enhance(FIXTURE.replace(before, after))


def test_asset_mismatch_rejected():
    page = hero.enhance(FIXTURE).replace('fieldwork.mp4?v=', 'fieldwork.mp4?v=stale')
    with pytest.raises(ValueError):
        hero.restore(page)


def test_one_deferred_muted_film():
    tags = Tags(hero.enhance(FIXTURE)).tags
    videos = [a for t, a in tags if t == 'video']
    assert len(videos) == 1
    attrs = videos[0]
    assert {'muted','playsinline','loop','poster','data-film'} <= attrs.keys()
    assert not {'autoplay','src'} & attrs.keys() and attrs['preload'] == 'none'
    assert not any(t == 'source' for t, _ in tags)
    assert len([a for t,a in tags if a.get('id') == 'dh-video']) == 1


@pytest.mark.parametrize('index', range(4))
def test_local_assets(index):
    name = hero.ASSETS[index]
    path = hero.ROOT / 'static' / name
    digest = sha256(path.read_bytes()).hexdigest()[:10]
    assert hero.enhance(FIXTURE).count('/static/' + name + '?v=' + digest) == 1


def test_three_distinct_visible_texts():
    page = hero.enhance(FIXTURE)
    assert len(set(p for _,_,_,p in hero.SCENES)) == len(hero.SCENES) == 3
    assert [float(x[0]) for x in hero.SCENES] == pytest.approx([0, 95/24, 194/24])
    for _,_,_,paragraph in hero.SCENES:
        assert page.count('<p>' + paragraph + '</p>') == 1
    assert 'aria-live=' not in page and 'autoplay' not in page
    assert page.count('aria-controls="dh-video"') == 5
    assert page.count('type="range"') == 1
