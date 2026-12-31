"""Engineering Decision Lab: compare three data center designs in the browser."""
from html import escape
from pathlib import Path
import re
import sys
from . import ORIGIN, CARD, head, bar
from .footer_page import enhance

PAGE = "decision-lab.html"
PATH = "/" + PAGE
TITLE = "Engineering Decision Lab | ODC Matrix"
DESCRIPTION = "Compare three data center designs on power, water and cost. See which one costs least, what would change that, and save a PDF dossier."

def render():
    template = Path(__file__).with_suffix(".html").read_text(encoding="utf8")
    values = dict(HEAD=head(PATH), BAR=bar(PATH), TITLE=escape(TITLE),
                  DESCRIPTION=escape(DESCRIPTION), CANONICAL=ORIGIN+PATH, CARD=CARD)
    return enhance(re.sub(r"@@([A-Z]+)@@", lambda m: values[m[1]], template)).encode("utf8")

if __name__ == "__main__":
    sys.stdout.buffer.write(render())
