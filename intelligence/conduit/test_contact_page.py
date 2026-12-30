from .contact_page import enhance, nav_link, FORM, MAIN, CSS, JS, CONTACT_NAV
from . import bar
from .registry import CHANNELS

FORM_SAMPLE='<form class="tw-form" method="post" action="__form" enctype="multipart/form-data" novalidate><input type="hidden" name="_page" value="contact"><input type="hidden" name="_form" value="sample"><input name="_hp"><input name="f_your_name" required><input name="f_email" type="email" required><input name="f_phone"><input name="f_subject"><textarea name="f_message" required></textarea><p class="tw-form-error" hidden></p><button class="tw-submit">send</button><p class="tw-form-note"></p></form>'
SHELL='<html><head><link rel="canonical" href="https://odcmatrix.com/contact.html"></head><body><header>unchanged</header><main class="main"><h1>old</h1>'+FORM_SAMPLE+'</main><footer>unchanged<a href="/contact.html">Contact</a></footer><script src="widgets/contact_form/form.js" defer></script></body></html>'

def test_surgical_widget():
    output=enhance(SHELL)
    assert output!=SHELL
    assert FORM.search(output)[0]==FORM_SAMPLE
    assert output.replace(CSS+JS,"").replace(MAIN.search(output)[0], MAIN.search(SHELL)[0])==SHELL
    assert output.count(FORM_SAMPLE)==1
    assert 'We answer within' not in output and '/privacy.html' in output
    for link in ("/data.html","/methodology.html","/directory.html","/sources.html"):
        assert link in output
    assert enhance(output)==output
    assert enhance(SHELL.replace('value="contact"','value="other"'))==SHELL.replace('value="contact"','value="other"')
    assert enhance("<html><head></head><main>Other page</main></html>")=="<html><head></head><main>Other page</main></html>"

def test_nav_exact_scope():
    site='<a href="/sitemap.html" data-preview-mode="bom-stack"><span>Site Map</span></a>'
    page='<header>'+site+'</header><footer><a href="/sitemap.html">Site map</a></footer>'
    result=nav_link(page)
    assert result.replace(CONTACT_NAV,"")==page
    assert nav_link(result)==result
    assert nav_link('<footer><a href="/sitemap.html">Site map</a></footer>')=='<footer><a href="/sitemap.html">Site map</a></footer>'
    routes=[d for _,_,groups in CHANNELS for _,destinations in groups for d in destinations]
    assert [d.path for d in routes].count("/contact.html")==1
    render=bar("/contact.html")
    assert 'href="/contact.html"' in render and '>Contact Us<' in render

