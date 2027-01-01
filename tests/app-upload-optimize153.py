"""Opt-in local optimization for oversized upload photos with atomic staging."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io,zipfile,base64,random
root=Path(__file__).resolve().parents[1]/'dist'
def raster(fmt,color):
 out=io.BytesIO();Image.new('RGB',(40,30),color).save(out,format=fmt,quality=95);return out.getvalue()
png=raster('PNG',(230,12,18))
noise=random.Random(152).randbytes(800*800*3)
buf=io.BytesIO();Image.frombytes('RGB',(800,800),noise).save(buf,format='PNG');large=buf.getvalue()
assert len(large)>250000
buf=io.BytesIO();Image.new('RGB',(30,30),'blue').save(buf,format='GIF');gif=buf.getvalue()
ids=['00000000-0000-4000-8000-000000000151','00000000-0000-4000-8000-000000000152','00000000-0000-4000-8000-000000000153']
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Photo fixture</title><link rel="stylesheet" href="css/theme.css"></head><body><h1>Photo fixture</h1><img id="photo" src="assets/photo.png" alt="User photo"><div id="bg"></div></body></html>',
 'css/theme.css':'#photo{width:40px;height:30px}#bg{width:40px;height:30px;background-size:cover;background-image:url(../assets/large.webp)}'
}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];external=[];errors=[];previewCalls=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body and body.get('messages'):
     requests.append(body);result=json.dumps(files) if len(requests)==1 else 'Photo source remains local.'
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':result},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'140'})
   if path=='api/previews':previewCalls.append(r.request.post_data_json);return r.fulfill(status=400,json={'error':'Unexpected'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Synthetic'}");page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional photo portfolio');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 2 files',exact=True).locator('..')
  original=page.evaluate('active.at(-1).content')
  card.get_by_role('button',name='Manage local project photos').click();dialog=page.locator('#appPhotos140')
  chooser=dialog.get_by_label('Choose project photos');opt=dialog.get_by_label('Optimize larger uploaded photos locally')
  expect(opt).not_to_be_checked()
  chooser.set_input_files({'name':'Large.png','mimeType':'image/png','buffer':large})
  expect(dialog.get_by_role('status')).to_contain_text('enable local optimization')
  expect(dialog.get_by_role('button',name='Save project photos')).to_be_disabled()
  opt.check()
  chooser.set_input_files([{'name':'Photo.png','mimeType':'image/png','buffer':png},{'name':'Large.png','mimeType':'image/png','buffer':large}])
  expect(dialog.get_by_role('status')).to_contain_text('1 optimized static WebP copy/copies ready',timeout=15000)
  expect(dialog).to_contain_text('assets/photo.png');expect(dialog).to_contain_text('assets/large.webp')
  assert page.evaluate('active.at(-1).appMedia140===undefined')
  dialog.get_by_role('button',name='Cancel photo changes').click();expect(dialog).to_be_hidden()
  assert page.evaluate('active.at(-1).appMedia140===undefined')
  card.get_by_role('button',name='Manage local project photos').click()
  expect(opt).not_to_be_checked();opt.check()
  # No partial stage when the second file is invalid.
  chooser.set_input_files([{'name':'Photo.png','mimeType':'image/png','buffer':png},{'name':'Fake.jpg','mimeType':'image/jpeg','buffer':large}])
  expect(dialog.get_by_role('status')).to_contain_text('Invalid photo')
  expect(dialog.get_by_role('button',name='Save project photos')).to_be_disabled()
  chooser.set_input_files([{'name':'Photo.png','mimeType':'image/png','buffer':png},{'name':'Large.png','mimeType':'image/png','buffer':large}])
  expect(dialog.get_by_role('status')).to_contain_text('1 optimized static WebP copy/copies ready',timeout=15000)
  dialog.get_by_role('button',name='Save project photos').click();expect(dialog).to_be_hidden()
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  media=page.evaluate('active.at(-1).appMedia140.files')
  assert base64.b64decode(media[0][1].split(',')[1])==png
  optimized=base64.b64decode(media[1][1].split(',')[1]);assert 0<len(optimized)<=250000 and optimized[:4]==b'RIFF'
  assert Image.open(io.BytesIO(optimized)).format=='WEBP'
  assert page.evaluate('active.at(-1).content')==original
  card.get_by_role('button',name='Check app project').click();check=page.locator('#appChecks121')
  expect(check.get_by_role('status')).to_contain_text('0 issue(s)')
  check.get_by_role('button',name='Close checks').click()
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible();frame=page.frame_locator('#appPreview106 iframe')
  img=frame.locator('#photo')
  expect(img).to_be_visible();assert img.evaluate('(e)=>e.complete&&e.naturalWidth===40')
  bg=frame.locator('#bg');assert bg.evaluate('(e)=>getComputedStyle(e).backgroundImage').startswith('url("data:image/webp;base64,')
  for node,channel in [(img,0)]:
   shot=Image.open(io.BytesIO(node.screenshot())).convert('RGB');rgb=shot.getpixel((shot.width//2,shot.height//2))
   assert rgb[channel]>180 and all(c<65 for j,c in enumerate(rgb) if j!=channel),rgb
  preview.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert z.read('assets/photo.png')==png and z.read('assets/large.webp')==optimized
   assert z.read('index.html').decode()==files['index.html']
  card.get_by_role('button',name='Deploy private preview').click()
  expect(page.locator('#status')).to_contain_text('Local project photos are not uploaded')
  assert not previewCalls
  page.reload();page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  assert page.evaluate("NoxBackup.appMedia140(active.at(-1).appMedia140)")
  # A follow-up uses normal text-history context. Binary metadata is not a message.
  page.locator('#q').fill('Explain the project source briefly.');page.locator('#q').press('Enter')
  expect(page.locator('#thread')).to_contain_text('Photo source remains local.')
  payload=json.dumps(requests[-1]);assert 'appMedia140' not in payload and 'data:image/png' not in payload and 'data:image/webp' not in payload
  assert not previewCalls and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS opt-in oversized file optimization, exact small copy, atomic invalid batch/cancel, actual preview and ZIP, no provider bytes')
  page.close()
 browser.close()
