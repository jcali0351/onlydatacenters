"""Read-only production shell + exact native contact widget, isolated localhost fixture.

No real POST, email, service credentials or backend access; fetch is stubbed before
the native widget loads. This verifies native client acceptance handling only.
"""
from html import unescape
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlsplit,urljoin
import re,threading,sys
from .contact_page import enhance,nav_link,FORM,MAIN,CSS,JS

ROOT=Path(__file__).resolve().parents[2]
URL="https://odcmatrix.com/contact.html"
MOCK=r"""<script>
window.sdRequests=[];window.sdResponses=[];window.sdErrors=[];
addEventListener('error',e=>{if(e.message)sdErrors.push(e.message)});
addEventListener('unhandledrejection',e=>sdErrors.push(String(e.reason)));
window.fetch=(url,opts)=>{
  const u=new URL(url,location.href);
  if(u.origin!==location.origin||u.pathname!='/__form'||opts.method!=='POST')return Promise.reject(Error('Unexpected fetch'));
  sdRequests.push(Object.fromEntries(opts.body.entries()));
  return new Promise(resolve=>sdResponses.push((j,code)=>resolve({ok:code>=200&&code<300,status:code,json:()=>Promise.resolve(j)})));
};
</script>"""
TEST=r"""<script>
addEventListener('DOMContentLoaded',async()=>{
 const result=document.createElement('p');result.id='contact-proof';document.body.append(result);
 const check=(yes,msg)=>{if(!yes)throw Error(msg)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async fn=>{for(let i=0;i<110;i++){if(fn())return;await wait(45)}throw Error('timeout phase='+document.querySelector('.sd-hero').dataset.phase+' requests='+sdRequests.length+' invalid='+document.querySelectorAll('.tw-invalid').length+' errors='+sdErrors.join(',')+' note='+document.querySelector('.tw-form-note').textContent)};
 const form=document.querySelector('form.tw-form'),field=n=>form.elements.namedItem(n);
 const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))};
 const submit=()=>form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
 const section=document.querySelector('.sd-content'),hero=document.querySelector('.sd-hero'),phase=()=>hero.dataset.phase,button=form.querySelector('.tw-submit');
 try{
  check(form.getAttribute('action')==='__form'&&form.method==='post','native action');
  check(form.enctype==='multipart/form-data'&&field('_page').value==='contact','native transport');
  check(field('_form').value==='e02872b5'&&field('_hp'),'hidden inputs');
  check(!field('f_phone').required&&field('f_your_name').required&&field('f_message').required,'field requirements');
  check(!section.querySelector('.sd-intents').hidden,'intent controls');
  check(form.querySelector('label[for="'+field('f_email').id+'"]'),'email label');
  const nav=document.querySelector('#odc-bay-05 a[href="/contact.html"]');check(nav&&nav.textContent.includes('Contact Us'),'actual main nav link');
  const pop=document.querySelector('#odc-bay-05');if(pop.showPopover){pop.showPopover();await wait(60);check(nav.getBoundingClientRect().width>0,'native contact menu visible');pop.hidePopover()}
  const footer=document.querySelector('footer a[href$="contact.html"]');check(footer,'footer contact link');
  check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'horizontal overflow');
  check(button.getBoundingClientRect().height>=44,'send tap target');
  const btns=[...section.querySelectorAll('.sd-intents button')];check(btns.every(b=>b.getBoundingClientRect().height>=44),'intent tap targets');
  btns[1].click();check(field('f_subject').value==='Data correction'&&btns[1].getAttribute('aria-pressed')==='true','intent suggests subject');
  set(field('f_subject'),'Keep custom subject');btns[2].click();check(field('f_subject').value==='Keep custom subject','custom subject not overwritten');
  submit();await until(()=>phase()==='error');check(!sdRequests.length,'empty submission did not transmit');
  check(field('f_your_name')===document.activeElement,'first invalid focus');
  check(field('f_email').getAttribute('aria-invalid')==='true','accessible native error');
  check(field('f_email').getAttribute('aria-describedby').includes('sd-native-error-'),'native inline error association');
  set(field('f_your_name'),'Fixture tester');set(field('f_email'),'bad');set(field('f_message'),'A correction fixture');
  submit();await wait(90);check(!sdRequests.length&&field('f_email').getAttribute('aria-invalid')==='true','invalid email rejected');
  set(field('f_email'),'fixture@example.invalid');await until(()=>phase()==='ready');
  check(document.querySelector('#sd-progress').value===3,'readiness count');
  check(document.querySelector('#sd-message-count').textContent.includes('20 / 5,000'),'message counter');
  check(!field('f_email').hasAttribute('aria-invalid'),'fixed invalid removed');
  field('f_message').focus();await wait(250);check(document.activeElement===field('f_message')&&getComputedStyle(field('f_message')).boxShadow!=='none','focus styling '+getComputedStyle(field('f_message')).borderColor);
  if(location.search.includes('reduce'))check(getComputedStyle(hero.querySelector('.sd-route')).animationName==='none','reduced motion');
  else {document.documentElement.dataset.motion='off';await wait(50);check(getComputedStyle(hero.querySelector('.sd-route')).animationName==='none','site motion off');document.documentElement.dataset.motion='on'}
  submit();submit();await until(()=>phase()==='sending');check(sdRequests.length===1,'duplicate submission blocked');
  const request=sdRequests[0];check(request._page==='contact'&&request._form==='e02872b5'&&request._hp===''&&request.f_email==='fixture@example.invalid'&&request.f_message==='A correction fixture'&&request.f_subject==='Keep custom subject','native FormData retained');
  check(!form.classList.contains('tw-sent'),'no fake success before response');
  sdResponses.shift()({ok:false,error:'Fixture rejection',field:'f_email'},422);await until(()=>phase()==='error'&&!button.disabled);
  check(!form.querySelector('.tw-form-error').hidden&&form.querySelector('.tw-form-error').textContent==='Fixture rejection','backend failure visible');
  check(field('f_message').value==='A correction fixture'&&!form.classList.contains('tw-sent'),'failure preserves values');
  set(field('f_email'),'route@example.invalid');submit();await until(()=>sdRequests.length===2);
  sdResponses.shift()({ok:true},200);await until(()=>phase()==='sent'&&!button.disabled);
  check(form.classList.contains('tw-sent')&&form.querySelector('.tw-form-note').textContent.includes('Thank you'),'accepted success');
  check(!field('f_message').value&&form.querySelector('.tw-form-note')===document.activeElement,'native reset and focus confirmation');
  check(document.querySelector('#sd-progress').value===3&&section.querySelector('.sd-intents').hidden,'completion stays visible after reset');
  check(!sdErrors.length,'JS errors '+sdErrors.join(';'));
  result.textContent='CONTACT PASS '+innerWidth+'x'+innerHeight+' (native transport, validation, duplicate guard, reject, success, nav, responsive, motion)';
 }catch(e){result.textContent='CONTACT FAIL '+e.message}
});
</script>"""

def fetch(url):
    req=Request(url,headers={"User-Agent":"Mozilla/5.0 ODC Contact read-only QA"})
    with urlopen(req,timeout=15) as response:return response.read(),response.headers.get_content_type()

def audit_dot_dock(page, surface):
    """Run against an already loaded, isolated shell. Never submit a form or prompt."""
    previous, controls = {
        "contact": (".sd-hero-links > a:last-of-type", ".sd-hero-links a,.sd-replay,.tw-submit"),
        "home": (".hero .actions > a:last-of-type", ".hero .actions a,.mx-tour button,.mx-who-replay"),
        "twin": ("#map", "#map,#globe,#hud-toggle,#zoom button,#year,.ticks button,#layers button,#share"),
        "forum": (".feed .bar > form[role=search] button", ".feed .bar button,.feed .bar input,.join,.discussion>summary,"
                  ".discussion[open] .thread summary,.discussion[open] .thread button"),
    }[surface]
    host = page.locator(f'odc-dot[data-dock="{surface}"]')
    assert page.locator("odc-dot").count() == host.count() == 1
    launch = host.get_by_role("button", name="Ask Dot", exact=True)
    assert launch.get_attribute("aria-haspopup") == "dialog"
    assert launch.get_attribute("aria-expanded") == "false"
    assert host.locator("style,[style]").count() == 0

    def measure():
        return host.evaluate("""(host,selector)=>{
          const b=host.shadowRoot.querySelector('#launch').getBoundingClientRect();
          const rects=[...document.querySelectorAll(selector)].filter(n=>n.checkVisibility());
          const conflicts=rects.concat([...document.querySelectorAll('#totals>div,#plan')]).filter(n=>{
            const r=n.getBoundingClientRect();
            return b.left<r.right && r.left<b.right && b.top<r.bottom && r.top<b.bottom;
          });
          return {x:b.x,y:b.y,width:b.width,height:b.height,targets:rects.length,
            overlap:conflicts.map(n=>n.id||n.className),
            small:rects.filter(n=>n.offsetWidth<44||n.offsetHeight<44).map(n=>n.outerHTML.slice(0,92)),
            overflow:document.documentElement.scrollWidth-innerWidth};
        }""", controls)

    top = measure()
    assert top["targets"] and min(top["width"], top["height"]) >= 44, top
    assert not top["overlap"] and not top["small"] and top["overflow"] <= 0, top
    assert 0 <= top["x"] <= page.viewport_size["width"] - top["width"]
    page.locator(previous).focus()
    page.keyboard.press("Tab")
    assert launch.evaluate("el=>el.matches(':focus-visible')")
    page.keyboard.press("Enter")
    dialog = host.locator("dialog[open]")
    dialog.wait_for()
    assert launch.get_attribute("aria-expanded") == "true"
    assert dialog.evaluate("""d=>d.contains(d.getRootNode().activeElement) &&
      d.scrollWidth<=d.clientWidth && [...d.querySelectorAll('button,#prompt,#voiceSource,#dotConsent label')]
        .filter(n=>n.checkVisibility()).every(n=>n.offsetWidth>=44 && n.offsetHeight>=44)""")
    # Native focus restoration can precede dispatch of the queued dialog close event.
    def wait_closed():
        host.locator('#launch:focus[aria-expanded=false]').wait_for()
    page.keyboard.press("Escape")
    wait_closed()
    assert not dialog.count() and launch.get_attribute("aria-expanded") == "false"
    if page.evaluate("navigator.maxTouchPoints"):
        launch.tap()
    else:
        launch.click()
    dialog.locator("#close").click()
    wait_closed()
    assert not dialog.count() and not host.locator("style,[style]").count()
    page.evaluate("scrollTo({top:420,behavior:'instant'})")
    page.wait_for_timeout(100)
    scrolled = measure()
    assert not scrolled["overlap"] and scrolled["overflow"] <= 0, scrolled
    assert abs(top["y"] - scrolled["y"] - page.evaluate("scrollY")) <= 1, scrolled
    page.evaluate("scrollTo({top:0,behavior:'instant'})")
    return top, scrolled


def main():
    src,_=fetch(URL);source=src.decode("utf8");html=nav_link(enhance(source))
    assert html.count('class="sd-hero"')==html.count(CSS)==html.count(JS)==1
    assert FORM.search(html)[0]==FORM.search(source)[0]
    assert enhance(html)==html and nav_link(html)==html
    assert '<link rel="canonical" href="https://odcmatrix.com/contact.html">' in html
    print("Public shell: native form byte-identical; canonical untouched.",flush=True)
    assets={}
    for m in re.finditer(r'<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"',source):
        url=urljoin(URL,unescape(m[1]))
        if urlsplit(url).netloc=="odcmatrix.com":
            try:assets[urlsplit(url).path]=fetch(url)
            except Exception:pass
    assets['/static/css/odc-contact.css']=((ROOT/'static/css/odc-contact.css').read_bytes(),'text/css')
    assets['/static/js/odc-contact.js']=((ROOT/'static/js/odc-contact.js').read_bytes(),'application/javascript')
    assets['/widgets/contact_form/form.js']=fetch(urljoin(URL,'widgets/contact_form/form.js?v=4d20e61547'))
    assets['/brand/logo.svg']=fetch('https://odcmatrix.com/brand/logo.svg')
    # Remove every unrelated production script only in the fixture; block all external hosts.
    html=re.sub(r'<script\b[^>]*>.*?</script\s*>','',html,flags=re.I|re.S)
    html=html.replace('</head>',MOCK+TEST+'<script defer src="/widgets/contact_form/form.js"></script>'+JS+'</head>',1)
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            path=urlsplit(self.path).path
            if path=='/contact.html':
                data=html
                if 'visual' in self.path:data=data.replace(TEST,'')
                payload,kind=data.encode('utf8'),'text/html'
            elif path in assets:payload,kind=assets[path]
            else:payload,kind=b'','text/plain'
            self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)
        def do_POST(self):
            self.send_error(405)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    # Keep this optional browser dependency out of the application runtime.
    from playwright.sync_api import sync_playwright
    origin=f"http://127.0.0.1:{server.server_port}"
    def local_only(route):
        if route.request.url.startswith(origin+"/") and route.request.method=="GET":
            route.continue_()
        else:
            route.abort()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel="msedge",headless=True)
            for w,h,reduce in [(1440,900,False),(390,844,True),(768,900,False)]:
                page=browser.new_page(viewport={"width":w,"height":h},reduced_motion="reduce" if reduce else "no-preference",service_workers="block")
                page.route("**/*",local_only)
                page.goto(origin+'/contact.html'+('?reduce=1' if reduce else ''))
                page.wait_for_function("document.querySelector('#contact-proof')?.textContent.length>0",timeout=18000)
                status=page.locator("#contact-proof").text_content()
                print(status,flush=True)
                if " PASS " not in status:raise SystemExit(1)
                if '--shots' in sys.argv and w in (390,1440):
                    out=ROOT/'.dot-CONTACT-001-visual'
                    out.mkdir(exist_ok=True)
                    page.goto(origin+'/contact.html?visual=1')
                    page.screenshot(path=out/('desktop.png' if w==1440 else 'mobile.png'),full_page=True)
                page.close()
            browser.close()
    finally:server.shutdown();server.server_close()

if __name__=='__main__':main()
