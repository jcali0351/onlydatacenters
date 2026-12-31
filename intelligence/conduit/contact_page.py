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

DIAGRAM="""<svg class="sd-map sd-precision-fabric" viewBox="0 0 430 218" role="img" aria-label="Illustrative message routing: add contact details, compose your message, then send" focusable="false">
<defs>
 <linearGradient id="sdpf-base" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#071320"/><stop offset=".48" stop-color="#0B1D2C"/><stop offset="1" stop-color="#06121E"/></linearGradient>
 <linearGradient id="sdpf-face" x1="0" y1="0" x2=".78" y2="1"><stop stop-color="#24475B"/><stop offset=".42" stop-color="#15374A"/><stop offset="1" stop-color="#081A29"/></linearGradient>
 <linearGradient id="sdpf-core" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#24546A"/><stop offset=".53" stop-color="#102B3C"/><stop offset="1" stop-color="#0A1B29"/></linearGradient>
 <radialGradient id="sdpf-halo"><stop stop-color="#00C7F6" stop-opacity=".15"/><stop offset=".55" stop-color="#00C7F6" stop-opacity=".045"/><stop offset="1" stop-color="#00C7F6" stop-opacity="0"/></radialGradient>
 <pattern id="sdpf-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke="#45687A" stroke-opacity=".20" stroke-width=".5"/><circle cx="0" cy="0" r=".8" fill="#527889" opacity=".28"/></pattern>
 <pattern id="sdpf-fine" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 5 0" stroke="#638398" stroke-opacity=".12" stroke-width=".65"/></pattern>
 <clipPath id="sdpf-boardclip"><path d="M16 28 28 16H402l12 12v151l-12 12H28l-12-12Z"/></clipPath>
 <filter id="sdpf-glow" x="-35%" y="-65%" width="170%" height="230%"><feGaussianBlur stdDeviation="2.3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect x="1" y="1" width="428" height="216" rx="13" fill="url(#sdpf-base)" stroke="#203A4B"/>
<g clip-path="url(#sdpf-boardclip)">
 <rect x="16" y="16" width="398" height="175" fill="url(#sdpf-grid)"/>
 <ellipse cx="212" cy="107" rx="154" ry="106" fill="url(#sdpf-halo)"/>
 <g fill="none" stroke="#315267" stroke-width=".85" stroke-linejoin="round" opacity=".62">
  <path d="M16 37h74l29 29h38m-141-17h68l25 25h33M16 151h68l29-29h26M16 163h79l22-22h40M273 54h43l15-15h83M273 66h49l18-15h74M275 150h40l17 17h82M274 162h34l19 19h87"/>
  <path d="M64 18v18m-8-18v11M145 18v23l13 13M155 18v17l12 12M269 18v23l-14 14M281 18v16l-12 12M82 173v18m285-18v18M194 174v17M235 174v17"/>
  <path d="M105 89h26l27-27m-53 65h26l27 27M268 62l27 27h26m-53 65 27-27h26"/>
 </g>
 <g fill="#0D2331" stroke="#557280" stroke-width=".7">
  <circle cx="104" cy="38" r="2"/><circle cx="118" cy="55" r="2"/><circle cx="96" cy="154" r="2"/><circle cx="125" cy="153" r="2"/>
  <circle cx="314" cy="40" r="2"/><circle cx="332" cy="58" r="2"/><circle cx="320" cy="155" r="2"/><circle cx="336" cy="166" r="2"/>
  <circle cx="145" cy="41" r="2"/><circle cx="281" cy="34" r="2"/><circle cx="194" cy="174" r="2"/><circle cx="235" cy="174" r="2"/>
 </g>
</g>
<path d="M16 28 28 16H402l12 12v151l-12 12H28l-12-12Z" fill="none" stroke="#385766" stroke-width=".85"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="M100 104h44l25-25h52l28 25h77M100 110h44l25 25h52l28-25h77" stroke="#294B5D" stroke-width="1"/>
 <path class="sdpf-route-main" d="M100 107h46l25-25h49l27 25h79" stroke="#00C7F6" stroke-width="1.6" stroke-opacity=".94"/>
 <path class="sdpf-route-alt" d="M100 107h46l25 25h49l27-25h79" stroke="#00C7F6" stroke-width="1" stroke-opacity=".66"/>
 <path d="M100 101h38l27-27h43m-108 39h38l27 27h43M250 74l27 27h49m-76 39 27-27h49" stroke="#466273" stroke-width=".7" stroke-opacity=".65"/>
</g>
<path class="sd-route" d="M100 107h46l25-25h49l27 25h79" stroke="#00C7F6" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="15 240" fill="none"/>
<g class="sd-station sd-station-one">
 <path d="M30 72 36 66h53l11 8v72l-7 8H39l-9-6Z" fill="#020A12" stroke="#27414F"/>
 <path d="M27 65 36 56h52l12 12v75l-8 7H35l-8-8Z" fill="url(#sdpf-face)" stroke="#496777" stroke-width="1"/>
 <path d="M31 66 39 59h47l10 9M31 140l6 6h53" fill="none" stroke="#648392" stroke-width=".8" opacity=".7"/>
 <path d="M36 77h52v53H36z" fill="#091824" stroke="#293E4A"/>
 <rect x="40" y="81" width="44" height="10" rx="2" fill="#0D2331" stroke="#446573"/>
 <rect x="40" y="98" width="44" height="10" rx="2" fill="#0D2331" stroke="#446573"/>
 <rect x="40" y="115" width="44" height="10" rx="2" fill="#0D2331" stroke="#446573"/>
 <g stroke="#86A0A8" stroke-width=".8"><path d="M44 84h16m-16 3h16m-16 14h16m-16 3h16m-16 14h16m-16 3h16"/></g>
 <g stroke="#1F5668" stroke-width="1"><path d="M74 86h5m-5 17h5m-5 17h5"/></g>
 <rect x="91" y="101" width="9" height="12" fill="#102B3B" stroke="#6A939E"/><path d="M96 104v6" stroke="#00C7F6" stroke-width="1.6"/>
 <circle cx="39" cy="65" r="1.8" fill="#688B98"/><circle cx="88" cy="140" r="1.8" fill="#688B98"/>
 <circle class="sdpf-led" cx="88" cy="66" r="2.1" fill="#00C7F6"/>
</g>
<g class="sd-station sd-station-two">
 <path d="M164 65 173 54h77l11 12v91l-11 11h-80l-8-12Z" fill="#020B13" stroke="#294858"/>
 <path d="M161 59 171 48h78l11 11v91l-11 11h-78l-10-11Z" fill="url(#sdpf-core)" stroke="#658292" stroke-width="1"/>
 <path d="M165 60l8-8h74l9 9M165 149l8 8h74l9-9" fill="none" stroke="#95AEB6" stroke-opacity=".55" stroke-width=".8"/>
 <rect x="177" y="64" width="67" height="83" rx="2" fill="#081C28" stroke="#425F70"/>
 <rect x="181" y="68" width="59" height="75" fill="url(#sdpf-fine)" opacity=".73"/>
 <g fill="none" stroke="#3F7586" stroke-width="1">
  <path d="M172 82h13l7 7h36l7-7h12M172 132h13l7-7h36l7 7h12M172 92h10l7 7h43l7-7h8M172 122h10l7-7h43l7 7h8"/>
  <path d="M197 70v9l7 7m18-16v9l-7 7M197 141v-8l7-7m18 15v-8l-7-7"/>
 </g>
 <path d="M185 101 192 94h38l7 7v13l-7 7h-38l-7-7Z" fill="#1C4A59" stroke="#82A3AC" stroke-width=".85"/>
 <path d="M192 104h38m-38 4h38m-38 4h38" stroke="#00C7F6" stroke-width=".75" stroke-opacity=".8"/>
 <g fill="#0C2030" stroke="#7696A1" stroke-width=".65">
  <rect x="160" y="75" width="7" height="4"/><rect x="160" y="83" width="7" height="4"/><rect x="160" y="91" width="7" height="4"/><rect x="160" y="123" width="7" height="4"/><rect x="160" y="131" width="7" height="4"/>
  <rect x="254" y="75" width="7" height="4"/><rect x="254" y="83" width="7" height="4"/><rect x="254" y="91" width="7" height="4"/><rect x="254" y="123" width="7" height="4"/><rect x="254" y="131" width="7" height="4"/>
 </g>
 <circle cx="173" cy="60" r="1.8" fill="#80A0AD"/><circle cx="248" cy="149" r="1.8" fill="#80A0AD"/>
 <circle class="sdpf-led" cx="248" cy="60" r="2.1" fill="#00C7F6"/>
</g>
<g class="sd-station sd-station-three">
 <path d="M326 74 337 66h52l11 9v73l-8 6h-57l-9-7Z" fill="#020A12" stroke="#27414F"/>
 <path d="M326 68 337 56h51l11 12v75l-8 7h-56l-9-8Z" fill="url(#sdpf-face)" stroke="#496777" stroke-width="1"/>
 <path d="M330 69 339 59h47l9 10M330 140l7 6h52" fill="none" stroke="#648392" stroke-width=".8" opacity=".7"/>
 <rect x="339" y="78" width="46" height="53" rx="3" fill="#081923" stroke="#415F6E"/>
 <path d="M342 94h39m-39 25h39" stroke="#416478" stroke-width=".7"/>
 <g fill="#183A4B" stroke="#7395A0" stroke-width=".65"><rect x="344" y="98" width="7" height="16" rx="1"/><rect x="354" y="98" width="7" height="16" rx="1"/><rect x="364" y="98" width="7" height="16" rx="1"/><rect x="374" y="98" width="7" height="16" rx="1"/></g>
 <g stroke="#00C7F6" stroke-width="1"><path d="M347.5 101v10m10-10v10m10-10v10m10-10v10"/></g>
 <rect x="326" y="101" width="9" height="12" fill="#102B3B" stroke="#6A939E"/><path d="M330 104v6" stroke="#00C7F6" stroke-width="1.6"/>
 <circle cx="337" cy="65" r="1.8" fill="#688B98"/><circle cx="390" cy="140" r="1.8" fill="#688B98"/>
 <circle class="sdpf-led" cx="390" cy="66" r="2.1" fill="#00C7F6"/>
</g>
<g font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="9.5" text-anchor="middle" letter-spacing=".5">
 <text x="63" y="175" fill="#B5D4E0">01 · DETAILS</text><text x="211" y="175" fill="#B5D4E0">02 · COMPOSE</text><text x="363" y="175" fill="#B5D4E0">03 · SEND</text>
</g>
<path d="M26 199h149m80 0h149" stroke="#2A4657" stroke-width=".65"/><circle cx="215" cy="199" r="1.75" fill="#00C7F6" opacity=".7"/>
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
<div class="sd-intents" hidden><span id="sd-intent-label">What brings you here?</span><div role="group" aria-labelledby="sd-intent-label"><button type="button" data-subject="General feedback" aria-pressed="false">General feedback</button><button type="button" data-subject="Data correction" aria-pressed="false">Data correction</button><button type="button" data-subject="Missing data center" aria-pressed="false">Add a missing site</button><button type="button" data-subject="Methodology question" aria-pressed="false">Data question</button><button type="button" data-subject="Partnership or sponsor inquiry" aria-pressed="false">Partnership inquiry</button><button type="button" data-subject="Advertising inquiry" aria-pressed="false">I want to advertise on ODC Matrix</button></div><p class="sd-intent-help" id="sd-intent-help">Choose a topic to suggest a subject. Your message stays editable.</p></div>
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
