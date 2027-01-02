"""Attachment safety: browser-native conversion path tested with fixture, not a physical iPhone."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
def pic(size,color,fmt='PNG'):
 with BytesIO() as b:
  Image.new('RGB',size,color).save(b,format=fmt);return b.getvalue()
old=pic((20,20),'red');normal=pic((3000,2000),'green','JPEG');large=pic((8000,6000),'blue','JPEG')
assert len(large)<10000000
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':posts.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'170'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');f=page.locator('#file');status=page.locator('#status');refs=page.locator('#imageRefs35 img');q.fill('Keep this draft')
  def attach(name,mime,data):
   f.set_input_files({'name':name,'mimeType':mime,'buffer':data});page.wait_for_function('!reading')
  assert '.heic' in f.get_attribute('accept') and '.heif' in f.get_attribute('accept')
  attach('existing.png','image/png',old);expect(refs).to_have_count(1);expect(refs.first).to_have_attribute('alt','existing.png')
  attach('iphone.heic','image/heic',b'not a valid HEIF file')
  expect(status).to_contain_text('HEIC/HEIF photo. Export a JPEG or PNG copy');expect(refs.first).to_have_attribute('alt','existing.png')
  attach('48mp.jpg','image/jpeg',large)
  expect(status).to_contain_text('Photo exceeds 40 megapixels');expect(refs.first).to_have_attribute('alt','existing.png')
  # Simulate a browser with native HEIF decoding using a valid JPEG as the decoded-image fixture.
  # No claim this Chromium decodes real HEIC; the browser's successful decode path is exercised.
  page.evaluate("""()=>{const real=window.createImageBitmap;window.createImageBitmap=async(file,...args)=>real(file.type==='image/heic'?new Blob([await file.arrayBuffer()],{type:'image/jpeg'}):file,...args)}""")
  attach('camera.heic','image/heic',normal)
  expect(page.locator('#imageNotice35')).to_contain_text('converted locally to JPEG');expect(refs.first).to_have_attribute('alt','camera.jpg')
  assert page.evaluate("""async()=>{const r=imageRefs35[0];const b=await createImageBitmap(r.blob);try{return r.blob.type==='image/jpeg'&&b.width===2048&&b.height===1365}finally{b.close()}}""")
  expect(q).to_have_value('Keep this draft');assert not posts
  # Simulate a browser that can decode via an image element but not ImageBitmap.
  page.evaluate("""()=>{const real=window.createImageBitmap;window.createImageBitmap=(file,...args)=>file.name?.endsWith('.heif')?Promise.reject(new Error('Bitmap codec unavailable')):real(file,...args)}""")
  attach('fallback.heif','image/jpeg',normal);expect(refs.first).to_have_attribute('alt','fallback.jpg')
  assert page.evaluate("imageRefs35[0].blob.type==='image/jpeg'")
  attach('ordinary.jpg','image/jpeg',normal);expect(refs.first).to_have_attribute('alt','ordinary.jpg')
  assert page.evaluate('imageRefs35[0].blob.size')==len(normal)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS HEIF unavailable guidance, 48 MP refusal, simulated native conversion capped JPEG, original JPEG retained, draft and previous refs safe; no provider calls')
  page.close()
 browser.close()
