"""Responsive picture placement remains manual; preview/export preserve supported source selection."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io,zipfile,base64
root=Path(__file__).resolve().parents[1]/'dist'
def raster(color):
 f=io.BytesIO();Image.new('RGB',(44,32),color).save(f,format='PNG');return f.getvalue()
red=raster('red');blue=raster('blue');green=raster('lime')
long='assets/'+('long-product-photo-name-'*6)+'missing.png'
files={
 'index.html':'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Responsive fixture</title><link rel="stylesheet" href="style.css"></head><body><picture><source media="(min-width:600px)" srcset="assets/wide.png"><img id="responsive" src="assets/fallback.png" alt="Responsive"></picture><picture><source media="(min-width:600px)" srcset="assets/wide.png"><img src="assets/picture-missing.png" alt="Missing fallback"></picture><img id="ordinary" src="'+long+'" alt="Ordinary"></body></html>',
 'style.css':'img{display:block;width:44px;height:32px}'
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,height in [(390,844),(360,740),(1280,800)]:
  page=b.new_page(viewport={'width':width,'height':height},service_workers='block',accept_downloads=True)
  posts=[];external=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body.get('messages'):
     posts.append(body);return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'193'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a responsive fixture');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 2 files',exact=True).locator('..');original=page.evaluate('active.at(-1).content')
  target=page.evaluate("(src)=>NoxApp106.imageTargets143([['index.html',src]])",files['index.html'])
  assert len(target)==1 and target[0]['value']==long,target
  card.get_by_role('button',name='Manage local project photos').click();photo=page.locator('#appPhotos140')
  photo.get_by_label('Choose project photos').set_input_files([{'name':'wide.png','mimeType':'image/png','buffer':red},{'name':'fallback.png','mimeType':'image/png','buffer':blue},{'name':'ordinary.png','mimeType':'image/png','buffer':green}])
  expect(photo.get_by_role('status')).to_contain_text('Photos ready');photo.get_by_role('button',name='Save project photos').click();expect(photo).to_be_hidden()
  card.get_by_role('button',name='Check app project').click();check=page.locator('#appChecks121');check.get_by_role('button',name='Image asset review').click()
  review=page.locator('#appAssetReview145');expect(review).to_contain_text('responsive placement: review manually')
  picrow=review.locator('.appCheckResults121 section').filter(has_text='picture-missing.png')
  expect(picrow).to_be_visible();assert picrow.get_by_role('button',name='Review placing local photo').count()==0
  plain=review.locator('.appCheckResults121 section').filter(has_text='long-product-photo-name')
  plain.get_by_role('button',name='Review placing local photo').click();place=page.locator('#appPlacePhoto143');expect(place).to_be_visible()
  dims=place.evaluate('(e)=>({width:e.clientWidth,scroll:e.scrollWidth,viewport:innerWidth,height:e.getBoundingClientRect().height,vh:innerHeight})')
  assert dims['scroll']<=dims['width']+1,dims
  if width<700:assert abs(dims['width']-width)<4 and dims['height']>=height-4,dims
  assert place.get_by_label('Source image to replace').locator('option').count()==1
  place.get_by_label('Local photo to place').select_option(label='assets/ordinary.png')
  expect(place.get_by_label('Proposed image tag')).to_contain_text('assets/ordinary.png')
  place.get_by_role('button',name='Apply photo to working source').click();expect(place).to_be_hidden()
  expect(card.get_by_label('File contents')).to_have_value(files['index.html'].replace(long,'assets/ordinary.png'))
  assert page.evaluate('active.at(-1).content')==original
  card.get_by_role('button',name='Save project draft').click()
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible()
  preview.get_by_label('App preview viewport').select_option('desktop')
  readiness=preview.locator('#appPhotoReadiness190');readiness.locator('summary').click();expect(readiness).to_contain_text('Referenced local image is unavailable')
  frame=page.frame_locator('#appPreview106 iframe')
  def responsive_loaded205(color):
   img=frame.locator('#responsive');expect(img).to_be_visible()
   expected='data:image/png;base64,'+base64.b64encode(color).decode()
   # Media selection and image decoding occur asynchronously after resizing.
   # Keep the exact assertion but wait for the selected source to finish.
   for _ in range(50):
    if img.evaluate('(im)=>im.complete&&im.naturalWidth>0&&im.currentSrc')==expected:return
    page.wait_for_timeout(100)
   assert img.evaluate('(im)=>im.currentSrc')==expected
   assert img.evaluate('(im)=>im.complete&&im.naturalWidth>0')
  responsive_loaded205(red)
  preview.get_by_label('App preview viewport').select_option('phone')
  responsive_loaded205(blue)
  preview.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:export={n:z.read(n) for n in z.namelist()}
  assert export['assets/wide.png']==red and export['assets/fallback.png']==blue and export['assets/ordinary.png']==green
  assert export['index.html'].decode()==files['index.html'].replace(long,'assets/ordinary.png')
  # Ordinary browser (no Nox sandbox rewrite) loads the actual exported files from an in-memory fixture route.
  normal=b.new_page(viewport={'width':390,'height':844})
  def local(r):
   name=r.request.url.removeprefix('http://fixture.invalid/') or 'index.html'
   mime='image/png' if name.endswith('.png') else 'text/css' if name.endswith('.css') else 'text/html'
   return r.fulfill(content_type=mime,body=export[name]) if name in export else r.fulfill(status=404,body='missing fixture')
  normal.route('**/*',local);normal.goto('http://fixture.invalid/')
  normal.wait_for_function("document.querySelector('#responsive').complete&&document.querySelector('#responsive').currentSrc.endsWith('fallback.png')")
  assert normal.locator('#responsive').evaluate('(e)=>e.currentSrc').endswith('fallback.png')
  normal.set_viewport_size({'width':1280,'height':800})
  normal.wait_for_function("document.querySelector('#responsive').complete&&document.querySelector('#responsive').currentSrc.endsWith('wide.png')")
  assert Image.open(io.BytesIO(normal.locator('#responsive').screenshot())).convert('RGB').getpixel((20,15))[0]>230
  assert Image.open(io.BytesIO(normal.locator('#ordinary').screenshot())).convert('RGB').getpixel((20,15))[1]>230
  normal.close()
  assert len(posts)==1 and not external and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,height,'PASS manual-only responsive placement, responsive preview source selection, exact ordinary placement and ZIP, no overflow')
  page.close()
 b.close()
