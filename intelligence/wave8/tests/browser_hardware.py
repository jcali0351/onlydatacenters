"""Exercise photo privacy and drawing geometry on the local stage."""
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright,expect

base='http://127.0.0.1:18809'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h in ((1440,900),(1280,712),(390,844)):
        errors=[]
        p=browser.new_page(viewport=dict(width=w,height=h))
        p.set_default_timeout(9500)
        p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
        p.goto(base+'/tech/teardown')
        p.locator('#layer6').wait_for()
        p.evaluate('document.fonts.ready')
        for n in (0,72,100):
            p.locator('#explode').fill(str(n))
            p.locator('#machine').scroll_into_view_if_needed()
            ext=p.evaluate("""()=>{const a=machine.getBoundingClientRect();return [a.height,
              [...document.querySelectorAll('.wb-layer')].filter(el=>{
                const b=el.getBoundingClientRect();
                return b.x<a.x||b.y<a.y||b.bottom>a.bottom||b.right>a.right}).map(e=>e.id)]}""")
            assert not ext[1] and ext[0]<=.7*h+1,(w,n,ext)
        for i in range(7):
            p.locator('#pick'+str(i)).click()
            expect(p.locator('#layer'+str(i))).to_have_class('wb-layer chosen')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.locator('#machine').screenshot(path=f'teardown{w}.png')
        assert len(p.pdf(format='A4'))>6000
        p.goto(base+'/spotter')
        p.wait_for_function('document.getElementById("plate")?.naturalWidth>0')
        plate=p.locator('#plate').bounding_box()
        assert abs(plate['width']/plate['height']-1.6)<.02 and plate['height']>145,(w,plate)
        p.locator('#plate').screenshot(path=f'plate{w}.png')
        for j in range(p.locator('.gallery button').count()):
            p.locator('.gallery button').nth(j).click()
            p.wait_for_function('plate.complete && plate.naturalWidth>0')
        p.wait_for_timeout(500)
        sent=[]
        p.on('request',lambda r:sent.append(r.url) if r.url.startswith('http') else None)
        data=BytesIO()
        img=Image.new('RGB',(640,480),'white')
        exif=Image.Exif()
        exif[270]='sensitive test record'
        img.save(data,format='JPEG',exif=exif)
        p.locator('#file').set_input_files(dict(name='photo.jpg',mimeType='image/jpeg',buffer=data.getvalue()))
        expect(p.locator('#photoSave')).to_be_visible()
        canvas=p.locator('#clean canvas')
        canvas.scroll_into_view_if_needed()
        b=canvas.bounding_box()
        for x,y,action in ((.3,.3,'down'),(.7,.7,'up')):
            p.mouse.move(b['x']+b['width']*x,b['y']+b['height']*y)
            getattr(p.mouse,action)()
        expect(p.locator('#photoSave')).to_be_hidden()
        p.locator('#makeSafe').click()
        with p.expect_download() as file:
            p.locator('#photoSave').click()
        raw=Path(file.value.path()).read_bytes()
        out=Image.open(BytesIO(raw))
        assert b'sensitive' not in raw and not out.getexif()
        assert max(out.getpixel((320,240)))<4 and min(out.getpixel((20,20)))>250
        p.locator('#undo').click()
        expect(p.locator('#photoSave')).to_be_hidden()
        assert not sent,sent
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        print(w,h,'7 layers fit, photo',round(plate['width']),round(plate['height']),'redaction OK, no uploads or errors')
        p.close()
    browser.close()
