"""Private, byte-guarded post-render transform for two static article exports.

The shared CMS and the native cinema, photo and map controllers stay unchanged.
Pass original HTML bytes and the corresponding dedicated stylesheet bytes.
"""
from hashlib import sha256


# Original public bytes, before any discovery links. Review any newer export.
PAGES = {
    "/debate.html": (
        "d53b7ef5d2e2c0202fbabc68385bb602e4a0b22d268d89a9f4ab52cd7e6415ce",
        "/static/css/odc-debate-startup.css",
        b'<div class="ai-read">',
    ),
    "/what-runs-here.html": (
        "8b02a4cc7b0df81da9930fdc66dbe13c9d942cb983af79db764361fcce25fc95",
        "/static/css/odc-workloads-startup.css",
        b"",
    ),
}

OPENING = b'<div class="td-opening">'
KICKER = b'<p class="dc-kicker">'
END = b"</h1>"


def _once(page, old, new):
    if page.count(old) != 1:
        raise ValueError("Expected a single native opening or stylesheet slot")
    return page.replace(old, new, 1)


def _link(path, css):
    if not css or b".td-opening" not in css:
        raise ValueError("Missing startup CSS")
    token = sha256(css).hexdigest()[:10]
    return f'<link rel="stylesheet" href="{path}?v={token}">'.encode("ascii")


def apply(route, page, css):
    expected, path, column = PAGES[route]
    if sha256(page).hexdigest() != expected:
        raise ValueError("Static page changed. Recheck the native layout first.")
    # The cinema sits outside Debate's reading column when mounted. Put the
    # original title there from first paint, keeping the lead inside the column.
    page = _once(page, column + KICKER, OPENING + KICKER)
    page = _once(page, END, END + b"</div>" + column)
    return _once(page, b"</head>", _link(path, css) + b"</head>")


def undo(route, page, css):
    expected, path, column = PAGES[route]
    page = _once(page, _link(path, css) + b"</head>", b"</head>")
    page = _once(page, END + b"</div>" + column, END)
    page = _once(page, OPENING + KICKER, column + KICKER)
    if sha256(page).hexdigest() != expected:
        raise ValueError("Refusing to revert a different export")
    return page
