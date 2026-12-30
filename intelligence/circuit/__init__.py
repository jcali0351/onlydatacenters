"""Static, self-contained entry point for the browser-based Circuit studio."""
from pathlib import Path
import re


def render():
    import conduit
    path = "/studio/circuit.html"
    data = dict(HEAD=conduit.head(path), BAR=conduit.bar(path),
                URL=conduit.ORIGIN + path, CARD=conduit.CARD)
    template = Path(__file__).with_name("index.html").read_text(encoding="utf-8")
    return re.sub(r"@@([A-Z]+)@@", lambda m: data[m[1]], template).encode("utf-8")
