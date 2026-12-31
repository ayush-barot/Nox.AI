"""Bulk attachment of saved images: exact bytes, draft preservation and safety guards."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os

root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
    stream=BytesIO()
    Image.new('RGB',(32,32),color).save(stream,format='PNG')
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
                    return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'114'})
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
        }""",[png(c) for c in ('red','blue','green','yellow','purple')])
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
        select(2);select(1)
        g.get_by_role('button',name='Attach selected (2) as references',exact=True).click()
        expect(g).not_to_be_visible()
        expect(page.locator('#q')).to_have_value('Combine these photos')
        assert ids()==['2','1']
        assert page.evaluate("async()=>Array.from(new Uint8Array(await imageRefs35[0].blob.arrayBuffer()))")==png('blue')
        # Duplicate guard, maximum four, and append to existing draft in selection order.
        open_select();select(2)
        expect(g.get_by_role('button',name='Attach selected (1) as references',exact=True)).to_be_disabled()
        expect(g).to_contain_text('already attached')
        g.get_by_role('checkbox',name='Select generated image: Photo 2',exact=True).uncheck()
        select(3);select(4);select(5)
        expect(g.get_by_role('button',name='Attach selected (3) as references',exact=True)).to_be_disabled()
        g.get_by_role('checkbox',name='Select generated image: Photo 5',exact=True).uncheck()
        g.get_by_role('button',name='Attach selected (2) as references',exact=True).click()
        expect(g).not_to_be_visible()
        assert ids()==['2','1','3','4']
        expect(page.locator('#q')).to_have_value('Combine these photos')
        # Missing asset after selection must not partially attach preceding valid photo.
        page.evaluate('resetImageRefs35()');open_select();select(1);select(5)
        page.evaluate("""async()=>{const db=await imageDb32();await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').delete('00000000-0000-4000-8000-000000000005');tx.oncomplete=resolve;tx.onerror=reject});db.close()}""")
        g.get_by_role('button',name='Attach selected (2) as references',exact=True).click()
        expect(g.get_by_role('status')).to_contain_text('No images were attached.')
        assert ids()==[]
        expect(page.locator('#q')).to_have_value('Combine these photos')
        g.get_by_role('button',name='Close',exact=True).click()
        assert not posts,posts
        assert not [e for e in errors if 'Service worker is disabled' not in e],errors
        print(width,'PASS ordered exact image bytes, append and duplicate/capacity guards, all-or-nothing missing asset, preserved draft, zero provider calls')
        page.close()
    browser.close()
