"""Keep Home, Contact and the language picker in every rendered menu."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "intelligence"))
import conduit
from conduit.registry import LINKS, ROUTES

PAGES = ("/", "/contact.html", "/directory.html", "/twin", "/legal/covenants", "/forum", "/studio/arcade.html")


def menus(markup):
    desktop = re.search(r'<nav[^>]*class="[^"]*odc-channels[^"]*".*?</nav>', markup, re.S)
    phone = re.search(r'<nav[^>]*class="[^"]*odc-thumb[^"]*".*?</nav>', markup, re.S)
    assert desktop and phone
    return desktop[0], phone[0]


def test_home_first_and_contact_last():
    assert LINKS == {"/": "Home", "/contact.html": "Contact"}
    assert not set(LINKS) & set(ROUTES)
    for page in PAGES:
        for menu in menus(conduit.bar(page)):
            items = re.findall(r'<(a|button)\b[^>]*class="odc-channel\b[^>]*>', menu)
            links = re.findall(r'<a\b[^>]*class="odc-channel odc-direct"[^>]*href="([^"]+)"', menu)
            assert items[0] == items[-1] == "a" and len(items) == 7, page
            assert links == ["/", "/contact.html"], page


def test_current_page_is_marked_once():
    for page in LINKS:
        for menu in menus(conduit.bar(page)):
            assert menu.count("aria-current") == 1
            assert "data-active" not in menu


def test_language_picker_everywhere():
    for page in PAGES:
        assert conduit.bar(page).count('class="odc-language"') == 1
    assert "odc-language.js" in conduit.head("/twin")
    assert "odc-language.js" not in conduit.head("/directory.html", localized=True)


def test_retired_source_is_not_named_in_page_sources():
    name = "peering" + "db"
    for path in ("tools/cms-methodology.js", "static/js/odc-busbar.js", "static/js/odc-language.js"):
        assert name not in (ROOT / path).read_text(encoding="utf-8").lower(), path
