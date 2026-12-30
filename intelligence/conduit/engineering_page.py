"""Engineering project brief; generated separately from existing studios and shared nav."""
from html import escape
from pathlib import Path
import re
import sys
from . import ORIGIN, CARD, head, bar
from .footer_page import enhance

PAGE = "engineering.html"
PATH = "/" + PAGE
TITLE = "Engineering project brief | ODC Matrix"
DESCRIPTION = "Carry a local, validated project brief across the ODC Matrix engineering tools; plan rack loads, compare power and cooling assumptions, and track handoffs."

def render():
    template = Path(__file__).with_suffix(".html").read_text(encoding="utf8")
    values = dict(HEAD=head(PATH), BAR=bar(PATH), TITLE=escape(TITLE),
                  DESCRIPTION=escape(DESCRIPTION), CANONICAL=ORIGIN+PATH, CARD=CARD)
    return enhance(re.sub(r"@@([A-Z]+)@@", lambda m: values[m[1]], template)).encode("utf8")

if __name__ == "__main__":
    sys.stdout.buffer.write(render())
