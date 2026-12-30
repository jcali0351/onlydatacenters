"""Sitewide descriptive AI & data center content orchestration for Midnight builds (apply_theme.py)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from content_trackers import TRACKER_UPGRADES, upgrade_index, upgrade_tracker
from content_explorers import upgrade_explorer
from content_learn import LEARN_PAGES, upgrade_learn
from content_reference import upgrade_catalogue, upgrade_reference

EXPLORER_NAMES = {
    "learn-cloud.html",
    "remarkable.html",
    "near.html",
    "field-guide.html",
    "satellite.html",
    "neighbors.html",
    "campus-3d.html",
    "what-runs-here.html",
    "inside.html",
    "calculators.html",
}

REFERENCE_NAMES = {
    "about.html",
    "methodology.html",
    "sources.html",
    "data.html",
    "contact.html",
    "privacy.html",
    "terms.html",
    "careers.html",
    "glossary.html",
    "companies.html",
    "history.html",
    "debate.html",
}


def upgrade_page(name, page, archive):
    """Upgrade static HTML content across all 44 primary pages and 4,300+ generated catalogue pages."""
    if name == "index.html":
        return upgrade_index(page, archive)
    if name in TRACKER_UPGRADES:
        return upgrade_tracker(name, page)
    if name in EXPLORER_NAMES:
        return upgrade_explorer(name, page)
    if name == "ai-hub.html" or name in LEARN_PAGES:
        return upgrade_learn(name, page)
    if name in REFERENCE_NAMES:
        return upgrade_reference(name, page, archive)
    if name.startswith(("data-center-", "data-centers-in-")) or (
        name.endswith("-data-centers.html") and name != "learn-data-centers.html"
    ):
        return upgrade_catalogue(name, page)
    return page


def upgrade_js(js):
    """Keep hydrated Command Center subtitle in bundled site.js aligned with Midnight's upgraded copy."""
    old = "Every site we can find, the AI campuses being built, the power coming online and today's news, on one screen. Click anything to go deeper."
    new = "Live global data center & AI infrastructure telemetry: mapped colocation and cloud facilities, power-scaled frontier AI megacampuses, forward GW energizations, grid carbon intensity, and daily siting news on one screen."
    return js.replace(old, new)
