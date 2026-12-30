"""Exercise the virtual authenticator on localhost staging only. Never submits to production."""
from playwright.sync_api import sync_playwright,expect
import json,time

BASE='http://localhost:18819'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--host-resolver-rules=MAP localhost 127.0.0.1'])
    page=browser.new_page(viewport=dict(width=390,height=844))
    def assets(p):
        base=__import__('pathlib').Path(__file__).resolve().parents[2]/'wave3/wave3'
        brand=base.parents[2]/'cms/midnight'
        p.route('**/brand/hall-wide.jpg',lambda r:r.fulfill(path=brand/'hall-wide.jpg'))
        p.route('**/brand/grid.svg',lambda r:r.fulfill(path=brand/'art/grid.svg'))
        p.route('**/wave3/odc-still.png',lambda r:r.fulfill(path=base/'odc-still.png'))
        p.route('**/fonts/inter.woff2',lambda r:r.fulfill(path=base/'inter.woff2'))
    assets(page)
    session=page.context.new_cdp_session(page)
    session.send('WebAuthn.enable')
    auth=session.send('WebAuthn.addVirtualAuthenticator',dict(options=dict(protocol='ctap2',transport='internal',
        hasResidentKey=True,hasUserVerification=True,isUserVerified=True,automaticPresenceSimulation=True)))
    errors=[]
    sent=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:sent.append(r.post_data_json) if r.url.endswith('/forum/post') else None)
    page.set_default_timeout(17000)
    page.goto(BASE+'/forum/grid-silicon')
    assert page.locator('article').count()==2
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#join').click()
    expect(page.locator('#join')).to_be_enabled(timeout=17000)
    label=page.locator('#member').inner_text()
    assert label.startswith('Registered'),(label,errors)
    topic=page.locator('#sag')
    if not topic.locator('.discussion[open]').count():
        topic.locator('.discussion>summary').click()
    topic.get_by_text('Write a response',exact=True).click()
    note='Private preview verification '+str(int(time.time())%1000000)+' for the grid transfer example.'
    topic.locator('textarea').fill(note)
    topic.locator('[data-save]').click()
    page.reload()
    if not topic.locator('.discussion[open]').count():
        topic.locator('.discussion>summary').click()
    topic.get_by_text('Write a response',exact=True).click()
    assert topic.locator('textarea').input_value()==note
    topic.locator('[data-post]').click()
    expect(topic.locator('[data-post]')).to_be_enabled(timeout=60000)
    msg=topic.locator('output').inner_text()
    assert 'Awaiting moderation' in msg,(msg,errors)
    def post(path,data,origin=BASE):
        return page.request.post(BASE+'/api/v1/forum/'+path,data=data,headers={'Origin':origin})
    assert note not in page.request.get(BASE+'/forum').text()
    assert note not in page.request.get(BASE+'/api/v1/forum/topics').text()
    assert post('post',sent[0]).status==403
    assert post('options',dict(mode='register'),'https://example.org').status==403
    req=dict(mode='reply',topic='sag',body=note)
    row=post('options',req).json()
    assert post('post',dict(**req,token=row['token'],credential={},nonce=-1)).status==403
    assert post('options',dict(mode='reply',topic='sag',body='<script>var x=1</script>')).status==422
    page.locator('#moderation>summary').click()
    page.locator('#review').click()
    expect(page.locator('#review-note')).to_contain_text('belongs to a reader',timeout=12000)
    admin=browser.new_page(viewport=dict(width=1440,height=900))
    assets(admin)
    admin.on('pageerror',lambda e:errors.append(str(e)))
    cd=admin.context.new_cdp_session(admin)
    cd.send('WebAuthn.enable')
    cd.send('WebAuthn.addVirtualAuthenticator',dict(options=dict(protocol='ctap2',transport='internal',
        hasResidentKey=True,hasUserVerification=True,isUserVerified=True,automaticPresenceSimulation=True)))
    admin.goto(BASE+'/forum#moderation')
    admin.locator('#moderation details summary').click()
    admin.locator('#invite').set_input_files(dict(name='test.txt',mimeType='text/plain',buffer=b'isolated-preview-only'))
    admin.locator('#enroll').click()
    expect(admin.locator('#enroll')).to_be_enabled(timeout=14000)
    assert 'Moderator enrolled' in admin.locator('#review-note').inner_text(),admin.locator('#review-note').inner_text()
    admin.locator('#review').click()
    expect(admin.locator('#queue')).to_contain_text(note,timeout=14000)
    admin.get_by_role('button',name='Approve',exact=True).click()
    expect(admin.locator('#review-note')).to_contain_text('Reply published',timeout=14000)
    assert note in page.request.get(BASE+'/forum').text()
    assert note in page.request.get(BASE+'/api/v1/forum/topics?q=verification').text()
    admin.locator('#review').click()
    admin.get_by_role('button',name='Withdraw',exact=True).click()
    expect(admin.locator('#review-note')).to_contain_text('Reply withdrawn',timeout=14000)
    assert note not in page.request.get(BASE+'/forum').text()
    assert note not in page.request.get(BASE+'/api/v1/forum/topics?q=verification').text()
    print('PASS moderator passkey, denial for regular member, approval, search visibility and withdrawal')
    for p,w in ((page,390),(admin,1440)):
        p.goto(BASE+'/forum')
        p.wait_for_timeout(840)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert p.locator('.sample').count()==8
        p.screenshot(path='forum-'+str(w)+'.png')
        for fmt in ('A4','Letter'):
            assert len(p.pdf(format=fmt))>6000
    if errors:print(errors)
    assert not errors,errors
    print('PASS virtual passkey registration, user verification, draft persistence, signed submission, moderation isolation, replay, origin, invalid work token and markup rejection.')
    browser.close()
