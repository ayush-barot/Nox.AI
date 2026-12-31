"""Bulk attachment of saved images: exact bytes, draft preservation and safety guards."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os

root=Path(__file__).resolve().parents[1]/'dist'
def png(color,size=(32,32)):
    stream=BytesIO()
    Image.new('RGB',size,color).save(stream,format='PNG')
    return list(stream.getvalue())
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    for width in (390,1280):
        page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
        posts=[];errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def route(r):
            u=r.request.url
            if u.startswith('https://nox.devs.surf/'):
                path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
                if path=='api/chat':
                    if r.request.method=='POST':posts.append(r.request.post_data_json)
                    return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'117'})
                f=root/path
                if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
            return r.abort()
        page.route('**/*',route)
        page.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Synthetic'}")
        page.goto('https://nox.devs.surf/')
        page.evaluate("""async bytes=>{
            const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0')
            chats=bytes.map((_,i)=>[{role:'user',content:'Photo '+(i+1),chatId:'test'+i},{role:'assistant',content:'Done',imageId:id(i+1)}])
            persist()
            for(const [i,arr] of bytes.entries())await imagePut32(id(i+1),new Blob([new Uint8Array(arr)],{type:'image/png'}))
            buttons();openChat([]);draft('Combine these photos')
        }""",[png(c,(64,32) if c=='green' else (32,32)) for c in ('red','blue','green','yellow','purple')])
        page.evaluate('NoxImageGallery118.open()')
        g=page.locator('#imageGallery118')
        def select(n):
            g.get_by_role('checkbox',name=f'Select generated image: Photo {n}',exact=True).check()
        def open_select():
            page.evaluate('NoxImageGallery118.open()')
            g.get_by_role('button',name='Select images',exact=True).click()
            expect(g.get_by_role('checkbox')).to_have_count(5)
        def ids():
            return page.evaluate("imageRefs35.map(r=>r.id.slice(-1))")
        g.get_by_role('button',name='Select images',exact=True).click()
        expect(g.get_by_role('checkbox')).to_have_count(5)
        cmp=g.get_by_role('button',name='Compare two images',exact=True)
        expect(cmp).to_be_disabled()
        select(1);expect(cmp).to_be_disabled();select(2);expect(cmp).to_be_enabled()
        cmp.click();d=page.locator('#imageGalleryCompare117');expect(d).to_be_visible()
        expect(d.locator('.galleryCompareGrid117')).to_be_visible()
        expect(d.locator('.galleryCompareGrid117 section').nth(0)).to_contain_text('Photo 1')
        expect(d.locator('.galleryCompareGrid117 section').nth(1)).to_contain_text('Photo 2')
        page.wait_for_function("Array.from(document.querySelectorAll('.galleryCompareGrid117 img')).every(x=>x.naturalWidth===32)")
        d.get_by_role('button',name='Before / after slider').click();expect(d.locator('.galleryWipe117')).to_be_visible()
        bar=d.get_by_role('slider',name='Reveal image B');bar.fill('75')
        assert page.evaluate("document.querySelector('.galleryWipe117 img:last-child').style.clipPath")=='inset(0px 25% 0px 0px)'
        d.get_by_role('button',name='Swap A and B').click()
        d.get_by_role('button',name='Side by side').click()
        expect(d.locator('.galleryCompareGrid117 section').nth(0)).to_contain_text('Photo 2')
        d.get_by_role('button',name='Close comparison').click();expect(d).not_to_be_visible()
        expect(g).to_be_visible();expect(g.get_by_role('checkbox',name='Select generated image: Photo 1')).to_be_checked()
        # Dialog close dispatches cleanup asynchronously; wait for the actual DOM cleanup.
        page.wait_for_function("Array.from(document.querySelectorAll('#imageGalleryCompare117 img')).every(x=>!x.hasAttribute('src'))",timeout=3000)
        g.get_by_role('checkbox',name='Select generated image: Photo 1').uncheck();select(3)
        cmp.click();expect(d).to_be_visible();expect(d.get_by_role('button',name='Before / after slider')).to_be_disabled()
        expect(d).to_contain_text('Different dimensions')
        d.get_by_role('button',name='Close comparison').click()
        page.evaluate("""async()=>{const db=await imageDb32();await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').delete('00000000-0000-4000-8000-000000000003');tx.oncomplete=resolve;tx.onerror=reject});db.close()}""")
        cmp.click();expect(g.get_by_role('status')).to_contain_text('One image is missing')
        expect(d).not_to_be_visible()
        g.get_by_role('button',name='Cancel selection').click()
        expect(g.get_by_role('checkbox')).to_have_count(0)
        g.get_by_role('button',name='Close',exact=True).click()
        expect(page.locator('#q')).to_have_value('Combine these photos')
        assert ids()==[] and not posts
        assert not [e for e in errors if 'Service worker is disabled' not in e],errors
        print(width,'PASS local two-image compare, same dimensions reveal slider, swap, different dimensions full image, missing asset guard, selection/draft unchanged, URL cleanup and zero provider posts')
        page.close()
    browser.close()
