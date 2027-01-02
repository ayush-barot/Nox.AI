"""Bounded local responsive sources show correct phone/desktop art direction without network."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io,base64,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
def raster(color,size=(32,24)):
 f=io.BytesIO();Image.new('RGB',size,color).save(f,format='PNG');return f.getvalue()
red=raster('red');blue=raster('blue');green=raster('lime',(128,96))
files={
 'index.html':'''<!doctype html><html><head><title>Responsive local photos</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>img{display:block;width:32px;height:24px}</style></head><body><picture><source media="(min-width:600px)" srcset="assets/desktop.png"><img id="art" src="assets/phone.png" alt="Art direction"></picture><img id="density" src="assets/phone.png" srcset="assets/desktop.png 1x, assets/large.png 2x"><img id="width" src="assets/phone.png" srcset="assets/phone.png 100w, assets/large.png 800w" sizes="(max-width:500px) 100px, 800px"><picture><source media="(min-width:600px)" srcset="https://private-fixture.example.invalid/secret.png"><img id="external" src="assets/phone.png"></picture><img id="mixed" src="assets/phone.png" srcset="assets/desktop.png 1x, https://private-fixture.example.invalid/marker.jpg 2x"><img id="missing" src="assets/phone.png" srcset="assets/desktop.png 1x, assets/missing.png 2x"><img id="invalid" src="assets/phone.png" srcset="assets/desktop.png 1x, assets/large.png 800w"><picture><source srcset="https://private-fixture.example.invalid/orphan.jpg"></picture><button id="add">Add</button><output id="count">0</output><script>document.getElementById('add').onclick=()=>document.getElementById('count').textContent=String(+document.getElementById('count').textContent+1)</script></body></html>''',
 'style.css':'/* local test stylesheet */'
}
def data(x):return 'data:image/png;base64,'+base64.b64encode(x).decode()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True,device_scale_factor=1)
  posts=[];external=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    payload=r.request.post_data_json if r.request.method=='POST' else {}
    if payload.get('messages'):
     posts.append(payload);return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'202'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a local responsive photo fixture');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  page.locator('#thread').get_by_role('button',name='Manage local project photos',exact=True).click();photo=page.locator('#appPhotos140')
  photo.get_by_label('Choose project photos').set_input_files([{'name':'desktop.png','mimeType':'image/png','buffer':red},{'name':'phone.png','mimeType':'image/png','buffer':blue},{'name':'large.png','mimeType':'image/png','buffer':green}])
  expect(photo.get_by_role('status')).to_contain_text('Photos ready');photo.get_by_role('button',name='Save project photos').click();expect(photo).to_be_hidden()
  original=page.evaluate('active.at(-1).content')
  page.locator('#thread').get_by_role('button',name='Preview app',exact=True).click();expect(preview).to_be_visible()
  frame=page.frame_locator('#appPreview106 iframe')
  viewport=preview.get_by_label('App preview viewport')
  viewport.select_option('phone')
  def src(id):return frame.locator('#'+id).evaluate('im=>im.currentSrc')
  def await_src(id,expected):
   loc=frame.locator('#'+id)
   expect(loc).to_be_visible()
   # Browser chooses a responsive candidate asynchronously after resize.
   for _ in range(30):
    if src(id)==expected and loc.evaluate('im=>im.complete&&im.naturalWidth>0'):return
    page.wait_for_timeout(100)
   raise AssertionError((id,src(id),expected))
  await_src('art',data(blue))
  # Browser density/width selection may favor a cached higher-resolution
  # candidate; verify the exact local candidates/descriptors stay available.
  expect(frame.locator('#density')).to_be_visible();expect(frame.locator('#width')).to_be_visible()
  assert frame.locator('#density').get_attribute('srcset')==data(red)+' 1x, '+data(green)+' 2x'
  assert frame.locator('#width').get_attribute('srcset')==data(blue)+' 100w, '+data(green)+' 800w'
  assert frame.locator('#width').get_attribute('sizes')=='(max-width:500px) 100px, 800px'
  assert src('density') in (data(red),data(green)) and src('width') in (data(blue),data(green))
  for id in ('external','mixed','missing','invalid'):await_src(id,data(blue))
  assert frame.locator('picture>source').count()==1 # only valid picture source retained; orphan removed
  assert frame.locator('#mixed').get_attribute('srcset') is None and frame.locator('#invalid').get_attribute('srcset') is None
  frame.get_by_role('button',name='Add',exact=True).click();expect(frame.locator('#count')).to_have_text('1')
  viewport.select_option('desktop');await_src('art',data(red));await_src('width',data(green));expect(frame.locator('#count')).to_have_text('1')
  viewport.select_option('phone');await_src('art',data(blue));expect(frame.locator('#count')).to_have_text('1')
  readiness=preview.locator('#appPhotoReadiness190');expect(readiness.locator('summary')).to_contain_text('4 HTML source note(s)')
  readiness.locator('summary').click();text=readiness.inner_text();assert 'Responsive picture source ignored' in text and 'Responsive srcset ignored' in text and 'private-fixture' not in text
  preview.get_by_role('button',name='Review static layout').click();await_src('art',data(blue));expect(preview.locator('#appLayout147')).to_contain_text('0 of 7 visible HTML image(s) not loaded')
  preview.get_by_role('button',name='Close app preview').click()
  page.locator('#thread').get_by_role('button',name='Check app project').click()
  check=page.locator('#appChecks121');check.get_by_role('button',name='Image asset review').click();assets=check.locator('#appAssetReview145')
  expect(assets).to_contain_text('HTML picture source candidate 1x → assets/desktop.png')
  expect(assets).to_contain_text('HTML responsive img candidate 800w → assets/large.png')
  expect(assets).to_contain_text('HTML responsive img candidate 2x → assets/missing.png')
  responsive=assets.locator('.appCheckResults121 section').filter(has_text='HTML responsive img candidate 2x → assets/missing.png')
  assert responsive.get_by_role('button',name='Review placing local photo').count()==0
  assert 'private-fixture' not in assets.inner_text() and '0 local photo(s) not referenced' in assets.inner_text()
  check.get_by_role('button',name='Close checks').click()
  with page.expect_download() as dl:page.locator('#thread').get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert z.read('index.html').decode()==files['index.html'] and z.read('assets/desktop.png')==red and z.read('assets/phone.png')==blue and z.read('assets/large.png')==green
  assert page.evaluate('active.at(-1).content')==original and len(posts)==1 and not external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS actual local phone/desktop picture and width selection, density set, invalid/external fallback, state preserved, explicit static review, ZIP unchanged and zero external')
  page.close()
 b.close()
