"""Signal Desk: contact-specific, idempotent enhancement of the native widget.

The form, its action, hidden inputs and native widget script are retained, byte
for byte. Only the contact main and scoped head assets change.
"""
import re
import sys

PAGE="/contact.html"
CSS='<link rel="stylesheet" href="/static/css/odc-contact.css?v=1">'
JS='<script defer src="/static/js/odc-contact.js?v=1"></script>'
MAIN=re.compile(r'(<main\b[^>]*>)(.*?)(</main\s*>)',re.I|re.S)
FORM=re.compile(r'<form\b[^>]*class=["\'][^"\']*\btw-form\b[^"\']*["\'][^>]*>.*?</form\s*>',re.I|re.S)
CONTACT_NAV='<a href="/contact.html" data-preview-mode="optics" data-population="" data-public="Send feedback, corrections or partnership inquiries." data-engineer="Include a public source and site page for data corrections."><span>Contact Us</span><i aria-hidden="true">↗</i></a>'
SITE_NAV=re.compile(r'<a\b[^>]*href="/sitemap\.html"[^>]*data-preview-mode=[^>]*>.*?</a>',re.I|re.S)
NAV_CANDIDATE=re.compile(r'<a\b[^>]*href="/contact\.html"[^>]*data-preview-mode=[^>]*>',re.I)

DIAGRAM="""<svg class="sd-map" viewBox="0 0 430 218" role="img" aria-label="Message routing diagram: identify, compose, send" focusable="false">
<defs><linearGradient id="sd-gridglow"><stop stop-color="#1195ef" stop-opacity=".22"/><stop offset="1" stop-color="#30d2ff" stop-opacity=".05"/></linearGradient><linearGradient id="sd-panelglow" x2="1" y2="1"><stop stop-color="#153853"/><stop offset="1" stop-color="#051426"/></linearGradient><pattern id="sd-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0v20" fill="none" stroke="#28506d" stroke-opacity=".3" stroke-width=".5"/></pattern></defs>
<rect x="1" y="1" width="428" height="216" rx="16" fill="url(#sd-panelglow)" stroke="#274d69"/>
<rect x="2" y="2" width="426" height="214" rx="15" fill="url(#sd-grid)"/>
<g stroke="#367aa1" stroke-width="1" fill="none"><path d="M12 30h45l22 22h70m-87 136h31l31-31h61M244 26h45l34 34h96M270 190h38l27-14h84"/><path d="M19 94h25m338 37h29M185 13v27m59 144v21"/><circle cx="79" cy="52" r="3"/><circle cx="335" cy="176" r="3"/><circle cx="124" cy="157" r="3"/></g>
<g fill="none" stroke="#285779" stroke-width="2" stroke-linecap="round"><path d="M100 107h46l25-25h49l27 25h79"/><path d="M100 107h46l25 25h49l27-25h79" stroke-dasharray="4 7"/></g>
<path class="sd-route" d="M100 107h46l25-25h49l27 25h79" stroke="#55deff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="15 240" fill="none"/>
<g class="sd-station sd-station-one"><rect x="22" y="68" width="79" height="79" rx="13" fill="#091b2b" stroke="#5ac8ee"/><circle cx="61.5" cy="91" r="9" fill="none" stroke="#a3edff" stroke-width="2"/><path d="M41 120v-3a20 20 0 0 1 41 0v3" stroke="#a3edff" fill="none" stroke-width="2"/><circle cx="88" cy="81" r="3.5" fill="#46cfff"/></g>
<g class="sd-station sd-station-two"><rect x="170" y="58" width="82" height="101" rx="13" fill="#091b2b" stroke="#5ac8ee"/><rect x="185" y="76" width="52" height="65" rx="5" fill="#10314a" stroke="#76e0ff"/><path d="M195 90h33m-33 11h29m-29 11h33m-33 11h16" stroke="#9bdfff" stroke-width="2" stroke-linecap="round"/><circle cx="239" cy="68" r="3.5" fill="#46cfff"/></g>
<g class="sd-station sd-station-three"><rect x="327" y="68" width="79" height="79" rx="13" fill="#091b2b" stroke="#5ac8ee"/><path d="m346 98 42-15-13 43-12-17-17-11 24-5" fill="none" stroke="#a3edff" stroke-linejoin="round" stroke-width="2"/><circle cx="393" cy="81" r="3.5" fill="#46cfff"/></g>
<g fill="#b8d7e9" font-family="system-ui,sans-serif" font-size="10" text-anchor="middle"><text x="62" y="166">01 / IDENTITY</text><text x="211" y="180">02 / MESSAGE</text><text x="366" y="166">03 / SEND</text></g><text x="16" y="18" fill="#93b6ce" font-size="9" font-family="monospace">ODC / SIGNAL PATH</text>
</svg>"""
INTRO="""<section class="sd-hero" aria-labelledby="sd-title">
<div class="sd-hero-inner"><div><div class="sd-kicker"><span></span> ODC MATRIX &nbsp;/&nbsp; CONTACT US</div>
<h1 id="sd-title">Let's make<br><em>the matrix better.</em></h1>
<p class="sd-lead">Send us a note about the data center landscape, the information we publish, or a possible collaboration.</p>
<div class="sd-hero-links"><a class="sd-start" href="#sd-form-title">Write a message <span aria-hidden="true">&#8595;</span></a><a href="/directory.html">Find a facility <span aria-hidden="true">↗</span></a><a href="/methodology.html">Our methodology <span aria-hidden="true">↗</span></a></div></div>
<div class="sd-hero-visual"><div class="sd-dots" aria-hidden="true"><i></i><i></i><i></i></div><div class="sd-visual-tag">MESSAGE ROUTING &nbsp; / &nbsp; 01—03</div>"""+DIAGRAM+"""<div class="sd-visual-status"><span class="sd-status-light" aria-hidden="true"></span><span id="sd-route-status">Ready to compose</span><button type="button" class="sd-replay" hidden aria-label="Replay the signal path">↻ Replay</button></div></div></div></section>"""
ASIDE="""<aside class="sd-side" aria-label="Contact guidance"><div class="sd-side-title"><span class="sd-micro">01 / GUIDE</span><h2>Make your message count.</h2><p>Help us understand the context so we can evaluate the information.</p></div>
<div class="sd-guides"><article><span class="sd-symbol" aria-hidden="true">01</span><div><h3>Report a correction</h3><p>Found outdated or inaccurate information, or a missing data center? Include its <a href="/directory.html">directory page</a> and a public source if available.</p></div></article>
<article><span class="sd-symbol" aria-hidden="true">02</span><div><h3>Ask or give feedback</h3><p>Tell us which page, tool or feature you are writing about and what would make it more useful.</p></div></article>
<article><span class="sd-symbol" aria-hidden="true">03</span><div><h3>Explore collaboration</h3><p>For a potential partnership or sponsor inquiry, tell us who you represent and what you have in mind.</p></div></article></div>
<div class="sd-data"><span class="sd-micro">REFERENCE / DATA</span><h3>Looking for downloads or licensing?</h3><a href="/sources.html">Sources and licenses <span aria-hidden="true">↗</span></a><a href="/methodology.html">Methodology <span aria-hidden="true">↗</span></a><a href="/data.html">Open data <span aria-hidden="true">↗</span></a></div></aside>"""
FORM_HEAD="""<div class="sd-form-card"><div class="sd-form-head"><div><span class="sd-micro">02 / COMPOSE</span><h2 id="sd-form-title">Send a message</h2><p id="sd-form-intro">Use your name and email so we can follow up. Required fields are marked with an asterisk.</p></div><span class="sd-form-index" aria-hidden="true">01—03</span></div>
<div class="sd-intents" hidden><span id="sd-intent-label">What brings you here?</span><div role="group" aria-labelledby="sd-intent-label"><button type="button" data-subject="General feedback" aria-pressed="false">General feedback</button><button type="button" data-subject="Data correction" aria-pressed="false">Data correction</button><button type="button" data-subject="Missing data center" aria-pressed="false">Add a missing site</button><button type="button" data-subject="Methodology question" aria-pressed="false">Data question</button><button type="button" data-subject="Partnership or sponsor inquiry" aria-pressed="false">Partnership inquiry</button></div><p class="sd-intent-help" id="sd-intent-help">Choose a topic to suggest a subject. Your message stays editable.</p></div>
<div class="sd-readiness"><div class="sd-readiness-copy"><span id="sd-progress-label">Required details</span><span id="sd-progress-count">0 of 3 completed</span></div><progress id="sd-progress" aria-labelledby="sd-progress-label" value="0" max="3">0 of 3</progress><div class="sd-mini-route" aria-hidden="true"><span class="sd-mini-dot"></span><span id="sd-mini-status">Ready to compose</span><i></i><i></i><i></i></div></div>"""
FORM_TAIL="""<div class="sd-form-foot"><svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 2 17 5v5c0 4-3 7-7 8-4-1-7-4-7-8V5z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m7 10 2 2 4-5" stroke="currentColor" fill="none" stroke-width="1.5"/></svg><span>Only share information needed for your inquiry. <a href="/privacy.html">Privacy policy</a> · <a href="/terms.html">Terms</a></span></div></div>"""

def nav_link(markup):
    """For existing public shells with a real main-menu Site Map anchor."""
    if NAV_CANDIDATE.search(markup):
        return markup
    match=SITE_NAV.search(markup)
    if not match:
        return markup
    anchor=CONTACT_NAV
    if '<link rel="canonical" href="https://odcmatrix.com/contact.html">' in markup:
        anchor=anchor.replace('<a ', '<a aria-current="page" ', 1)
    return markup[:match.start()]+anchor+markup[match.start():]

def enhance(markup):
    if 'class="sd-hero"' in markup or '</head>' not in markup:
        return markup
    match=MAIN.search(markup)
    if not match:
        return markup
    form=FORM.search(match.group(2))
    if not form or not re.search(r'name=["\']_page["\']\s+value=["\']contact["\']',form[0]):
        return markup
    # Preserve the actual native form verbatim, including widget configuration.
    body=INTRO+'<section class="sd-content" aria-label="Contact ODC Matrix"><div class="sd-content-inner">'+ASIDE+FORM_HEAD+form[0]+FORM_TAIL+'</div></section>'
    result=markup[:match.start(2)]+body+markup[match.end(2):]
    return result.replace('</head>',CSS+JS+'</head>',1)

if __name__=="__main__":
    sys.stdout.buffer.write(nav_link(enhance(sys.stdin.buffer.read().decode("utf8"))).encode("utf8"))
