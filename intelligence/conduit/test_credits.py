"""Organization-only bylines. Keep personal names out of both source and fixtures."""
import html
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
CREDIT = "Tenshi Systems"
LINE = f"© 2027 · Design by {CREDIT}"
LINKED = f'© 2027 · Design by <a href="https://tenshisystems.com/">{CREDIT}</a>'
TEMPLATES = (
    ROOT / "intelligence/wave3/wave3/__init__.py",
    ROOT / "intelligence/wave4/wave4/template.html",
)


def check_template(markup):
    footers = re.findall(r"<footer\b[^>]*>(.*?)</footer>", markup, re.DOTALL | re.I)
    assert len(footers) == 1, "Check the engineering footer structure"
    # Ignore destination links and the server's /tools link slot. Inspect all
    # remaining text, including nested elements and encoded separators.
    assert footers[0].count(LINKED) == 1, "Link the design credit to Tenshi Systems"
    content = re.sub(r"<a\b[^>]*>.*?</a>", "", footers[0].replace(LINKED, LINE), flags=re.DOTALL | re.I)
    content = re.sub(r"<[^>]*>", "", content.replace("{library}", ""))
    assert " ".join(html.unescape(content).split()) == LINE, "Use the organization credit alone"
    assert not re.search(r"\b(?:title|data-author|aria-label)\s*=", footers[0], re.I), "Review additional footer labels"


def test_organization_credit():
    for path in TEMPLATES:
        check_template(path.read_text(encoding="utf-8"))


def test_reject_personal_byline():
    import pytest
    for label in ("Individual / ", "<b>Individual</b> &middot; ", "Individual&nbsp;"):
        with pytest.raises(AssertionError):
            check_template(f"<footer><span>{label}{LINKED}</span></footer>")


def test_other_page_shells_carry_the_credit():
    for name in ("cms/engineer/launcher.html", "cms/engineer/index.html", "cms/midnight/studio.py",
                 "intelligence/wave9/templates/twin.html"):
        assert LINKED in (ROOT / name).read_text(encoding="utf-8"), name
    forum = (ROOT / "intelligence/forum/routers/wave8_forum.py").read_text(encoding="utf-8")
    assert f'<a href="https://tenshisystems.com">{LINE}</a>' in forum


def test_equipment_credits():
    readme = (ROOT / "tools/conduit_media/README.md").read_text(encoding="utf-8")
    assert readme.splitlines()[2].strip() == CREDIT
