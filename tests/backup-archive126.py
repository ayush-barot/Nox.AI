"""Two independent browser profiles of a fictional same-account workspace.
No production data, no provider call. Exercise actual export and restore UI."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os,json

root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
    stream=BytesIO();Image.new('RGB',(32,32),color).save(stream,format='PNG');return stream.getvalue()
photo=png('orange');other=png('blue')
image_id='00000000-0000-4000-8000-000000000125'
other_id='00000000-0000-4000-8000-000000000126'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    posts=[];errors=[]
    def start(width):
        pg=browser.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
        pg.on('pageerror',lambda e:errors.append(str(e)))
        def route(r):
            u=r.request.url
            if u.startswith('https://nox.devs.surf/'):
                path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
                if path=='api/chat':
                    if r.request.method=='POST':posts.append(r.request.post_data_json)
                    return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'116'})
                f=root/path
                if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
            return r.abort()
        pg.route('**/*',route)
        pg.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Fictional device'}")
        pg.goto('https://nox.devs.surf/')
        return pg
    src=start(1280);dst=start(390)
    def seed(pg,name,ident,raw):
        pg.evaluate("""async ([name,id,bytes])=>{
            chats=[[{role:'user',content:name,title:name,chatId:name,project:'Demo project'},{role:'assistant',content:'Ready',imageId:id}]]
            projects=['Demo project'];localStorage[ns+'projects']=JSON.stringify(projects)
            persist();await imagePut32(id,new Blob([new Uint8Array(bytes)],{type:'image/png'}));buttons();openChat([])
        }""",[name,ident,list(raw)])
    seed(src,'Transfer fixture',image_id,photo)
    seed(dst,'Existing fixture',other_id,other)
    assert dst.evaluate("async id=>await imageGet32(id)===undefined",image_id)
    src.on('dialog',lambda d:d.accept())
    src.evaluate("$('transferButton').click()")
    src.locator('#transfer').get_by_role('button',name='Export chats with images',exact=True).click()
    with src.expect_download() as dl:
        src.locator('#organize').get_by_role('button',name='Export chats and images (.zip)',exact=True).click()
    with ZipFile(dl.value.path()) as z:
        restore=z.read('restore.json');image=z.read('images/'+image_id+'.png')
        assert image==photo
        manifest=json.loads(z.read('images.json'));assert manifest=={image_id:'images/'+image_id+'.png'}
        obj=json.loads(restore);assert obj['space']=='Personal' and obj['data']['nox'][0][1]['imageId']==image_id
    # Original archive stays intact; no unzip step. Preview can be canceled.
    archive_bytes=Path(dl.value.path()).read_bytes()
    dst.evaluate("$('transferButton').click()")
    transfer=dst.locator('#transfer')
    inp=transfer.locator('input[accept=".zip,application/zip"]')
    bad=bytearray(archive_bytes);bad[50]^=1
    inp.set_input_files({'name':'bad.zip','mimeType':'application/zip','buffer':bytes(bad)})
    expect(transfer.get_by_role('status')).to_contain_text('integrity check failed')
    expect(transfer.get_by_role('button',name='Merge selected data')).to_be_disabled()
    assert dst.evaluate('chats.length')==1
    inp.set_input_files({'name':'Nox-chats.zip','mimeType':'application/zip','buffer':archive_bytes})
    expect(transfer.locator('#importInfo')).to_contain_text('Chats · 1 new')
    expect(transfer.get_by_role('button',name='Restore missing ZIP photos')).to_be_disabled()
    assert dst.evaluate("async id=>await imageGet32(id)===undefined",image_id)
    transfer.get_by_role('button',name='Close',exact=True).click()
    assert dst.evaluate('chats.length')==1
    dst.evaluate("$('transferButton').click()")
    inp.set_input_files({'name':'Nox-chats.zip','mimeType':'application/zip','buffer':archive_bytes})
    # Simulate a delayed close event from the previous open after fast reopening.
    dst.evaluate("$('transfer').dispatchEvent(new Event('close'))")
    expect(transfer.locator('#importInfo')).to_contain_text('Chats · 1 new')
    transfer.get_by_role('button',name='Merge selected data').click()
    expect(transfer.get_by_role('status')).to_contain_text('Import complete')
    assert dst.evaluate("async id=>await imageGet32(id)===undefined",image_id)
    expect(transfer.get_by_role('button',name='Restore missing ZIP photos')).to_be_enabled()
    transfer.get_by_role('button',name='Restore missing ZIP photos').click()
    expect(transfer.get_by_role('status')).to_contain_text('1 ZIP photos restored · 0 skipped')
    # Repeating restore preserves originals, no overwrite.
    transfer.get_by_role('button',name='Restore missing ZIP photos').click()
    expect(transfer.get_by_role('status')).to_contain_text('0 ZIP photos restored · 1 skipped')
    def read(id):
        return dst.evaluate("async id=>Array.from(new Uint8Array(await (await imageGet32(id)).arrayBuffer()))",id)
    assert read(image_id)==list(photo) and read(other_id)==list(other)
    transfer.get_by_role('button',name='Close',exact=True).click()
    dst.reload();dst.evaluate("NoxImageGallery118.open()")
    gallery=dst.locator('#imageGallery118')
    expect(gallery.locator('img')).to_have_count(2)
    expect(gallery.locator('.galleryRecovery118')).to_be_hidden()
    gallery.locator('.galleryCard118').filter(has_text='Transfer fixture').get_by_role('button',name='Open chat').click()
    expect(gallery).not_to_be_visible()
    assert dst.evaluate("active[0].content")=='Transfer fixture'
    expect(dst.locator('article').get_by_text('Transfer fixture',exact=True)).to_be_visible()
    expect(dst.get_by_role('img',name='Image result')).to_be_visible()
    dst.wait_for_function("""document.querySelector('article img[alt="Image result"]')?.naturalWidth===32""")
    assert read(image_id)==list(photo) and read(other_id)==list(other)
    assert not posts,posts
    assert not [e for e in errors if 'Service worker is disabled' not in e],errors
    print('PASS actual desktop ZIP / fresh mobile direct preview / bad CRC rejection / cancel / explicit metadata merge and missing PNG restore / no overwrite / reload / zero provider calls')
    src.close();dst.close();browser.close()
