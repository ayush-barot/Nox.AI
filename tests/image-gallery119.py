"""Real Chromium gallery ZIP + per-message search, no network provider requests."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 out=BytesIO();Image.new('RGB',(32,32),color).save(out,format='PNG');return out.getvalue()
red,blue,green=png('red'),png('blue'),png('green')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':posts.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'112'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Synthetic'}")
  page.goto('https://nox.devs.surf/')
  page.evaluate("""async bytes=>{
   const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0')
   chats=[[{role:'user',content:'/image generate red ceramic cube',title:'Ceramic project',chatId:'test1',project:'Design'},{role:'assistant',content:'Red',imageId:id(1)},{role:'user',content:'Change to cobalt blue',imageRefs:[id(1)]},{role:'assistant',content:'Blue',imageId:id(2)}],[{role:'user',content:'Green photo',chatId:'test2'},{role:'assistant',content:'Green',imageId:id(3)}],[{role:'user',content:'Missing photo',chatId:'test3'},{role:'assistant',content:'Missing',imageId:id(4)}]]
   persist()
   for(const [i,arr] of bytes.entries())await imagePut32(id(i+1),new Blob([new Uint8Array(arr)],{type:'image/png'}))
   buttons();openChat([])
  }""",[list(red),list(blue),list(green)])
  page.evaluate('NoxImageGallery118.open()')
  g=page.locator('#imageGallery118');expect(g).to_be_visible()
  expect(g.get_by_role('status')).to_contain_text('4 saved images')
  expect(g).to_contain_text('Change to cobalt blue');expect(g).to_contain_text('generate red ceramic cube')
  search=g.get_by_role('searchbox');search.fill('cobalt');expect(g.get_by_role('status')).to_contain_text('1 saved image');expect(g.locator('img')).to_have_count(1)
  search.fill('red ceramic');expect(g.get_by_role('status')).to_contain_text('1 saved image')
  search.fill('');g.get_by_role('button',name='Select images',exact=True).click()
  expect(g.get_by_role('checkbox')).to_have_count(3)  # missing asset cannot be selected
  z=g.get_by_role('button',name='Download selected (0) ZIP',exact=True);expect(z).to_be_disabled()
  g.get_by_role('checkbox',name='Select generated image: Change to cobalt blue').check()
  g.get_by_role('checkbox',name='Select generated image: generate red ceramic cube').check()
  with page.expect_download() as download:g.get_by_role('button',name='Download selected (2) ZIP').click()
  path=download.value.path();assert download.value.suggested_filename=='Nox-saved-images.zip'
  with ZipFile(path) as zip:
   assert zip.namelist()==['01-generated.png','02-generated.png']
   assert zip.read('01-generated.png')==blue
   assert zip.read('02-generated.png')==red
  expect(g.get_by_role('status')).to_contain_text('2 selected images exported locally. Originals unchanged.')
  # Search revokes earlier selection, not actual image data.
  search.fill('green');expect(g.get_by_role('status')).to_contain_text('1 saved image');expect(g.get_by_role('button',name='Download selected (0) ZIP')).to_be_disabled()
  g.get_by_role('checkbox',name='Select generated image: Green photo').check()
  # In a disposable fixture, simulate that this local image is no longer available.
  page.evaluate("""async()=>{const db=await imageDb32();await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').delete('00000000-0000-4000-8000-000000000003');tx.oncomplete=resolve;tx.onerror=reject});db.close()}""")
  g.get_by_role('button',name='Download selected (1) ZIP').click()
  expect(g.get_by_role('status')).to_contain_text('A selected image is no longer available. No ZIP was downloaded.')
  search.fill('');g.get_by_role('button',name='Cancel selection').click();expect(g.get_by_role('checkbox')).to_have_count(0)
  assert not posts
  expect(g.get_by_role('status')).to_contain_text('4 saved images')
  page.reload();page.evaluate('NoxImageGallery118.open()');search.fill('cobalt');expect(g.get_by_role('status')).to_contain_text('1 saved image');expect(g.locator('img')).to_have_count(1)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS per-message captions/search, missing assets unselectable, exact 2-file image ZIP, no chat text or credentials, selection reset and unavailable-file guard, persistence, zero provider sends')
  page.close()
 browser.close()
