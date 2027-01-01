"""Local PNG/JPEG project photo attachment: metadata privacy, real pixel preview and exact ZIP."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io,zipfile,base64
root=Path(__file__).resolve().parents[1]/'dist'
def raster(fmt,color):
 out=io.BytesIO();Image.new('RGB',(40,30),color).save(out,format=fmt,quality=95);return out.getvalue()
png=raster('PNG',(230,12,18));jpg=raster('JPEG',(5,210,30))
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Photo fixture</title><link rel="stylesheet" href="css/theme.css"></head><body><h1>Photo fixture</h1><img id="photo" src="assets/real-photo.png" alt="User photo"><div id="bg"></div></body></html>',
 'css/theme.css':'#photo{width:40px;height:30px}#bg{width:40px;height:30px;background-size:cover;background-image:url(../assets/background.jpg)}'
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
     requests.append(body);q=body['messages'][-1]['content'];result=json.dumps(files) if len(requests)==1 else json.dumps([[name,value.replace('Photo fixture','Revised photo fixture') if name=='index.html' else value] for name,value in json.loads(q.split('\n',1)[1])['files']]) if q.startswith('/app revise selected project\n') else 'Photo source remains local.'
     if q.startswith('/app revise selected project\n') and 'Invalid returned files' in json.loads(q.split('\n',1)[1])['change']:result=json.dumps([['index.html','<h1>Incomplete fixture</h1>']])
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':result},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'140'})
   if path=='api/previews':previewCalls.append(r.request.post_data_json);return r.fulfill(status=400,json={'error':'Unexpected'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional photo portfolio');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 2 files',exact=True).locator('..')
  original=page.evaluate('active.at(-1).content')
  card.get_by_role('button',name='Manage local project photos').click();dialog=page.locator('#appPhotos140')
  chooser=dialog.get_by_label('Choose project photos')
  chooser.set_input_files({'name':'invalid.png','mimeType':'image/png','buffer':b'not a png'})
  expect(dialog.get_by_role('status')).to_contain_text('Invalid photo')
  expect(dialog.get_by_role('button',name='Save project photos')).to_be_disabled()
  chooser.set_input_files([{'name':'Real Photo.png','mimeType':'image/png','buffer':png},{'name':'background.jpg','mimeType':'image/jpeg','buffer':jpg}])
  expect(dialog.get_by_role('status')).to_contain_text('Photos ready')
  expect(dialog).to_contain_text('assets/real-photo.png');expect(dialog).to_contain_text('assets/background.jpg')
  assert page.evaluate('active.at(-1).appMedia140===undefined')
  dialog.get_by_role('button',name='Save project photos').click();expect(dialog).to_be_hidden()
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  media=page.evaluate('active.at(-1).appMedia140.files')
  assert base64.b64decode(media[0][1].split(',')[1])==png and base64.b64decode(media[1][1].split(',')[1])==jpg
  assert page.evaluate('active.at(-1).content')==original
  assert page.evaluate("()=>{const backup=NoxBackup.capture(localStorage,'Personal',['nox']);NoxBackup.validate(backup,'Personal');backup.data.nox[0].at(-1).appMedia140.files[0][1]='data:image/png;base64,AAAA';try{NoxBackup.validate(backup,'Personal');return false}catch{return true}}")
  card.get_by_role('button',name='Manage local project photos').click()
  chooser.set_input_files({'name':'real-photo.png','mimeType':'image/png','buffer':png})
  expect(dialog.get_by_role('status')).to_contain_text('already has this relative path')
  dialog.get_by_role('button',name='Remove photo').first.click()
  expect(dialog.get_by_role('status')).to_contain_text('removal staged')
  dialog.get_by_role('button',name='Cancel photo changes').click();expect(dialog).to_be_hidden()
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  card.get_by_role('button',name='Check app project').click();check=page.locator('#appChecks121')
  expect(check.get_by_role('status')).to_contain_text('0 issue(s)')
  check.get_by_role('button',name='Close checks').click()
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible();frame=page.frame_locator('#appPreview106 iframe')
  img=frame.locator('#photo')
  expect(img).to_be_visible();assert img.evaluate('(e)=>e.complete&&e.naturalWidth===40')
  bg=frame.locator('#bg');assert bg.evaluate('(e)=>getComputedStyle(e).backgroundImage').startswith('url("data:image/jpeg;base64,')
  for node,channel in [(img,0),(bg,1)]:
   shot=Image.open(io.BytesIO(node.screenshot())).convert('RGB');rgb=shot.getpixel((shot.width//2,shot.height//2))
   assert rgb[channel]>180 and all(c<65 for j,c in enumerate(rgb) if j!=channel),rgb
  preview.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert z.read('assets/real-photo.png')==png and z.read('assets/background.jpg')==jpg
   assert z.read('index.html').decode()==files['index.html']
  card.get_by_role('button',name='Deploy private preview').click()
  expect(page.locator('#status')).to_contain_text('Local project photos are not uploaded')
  assert not previewCalls
  page.reload();page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  assert page.evaluate("NoxBackup.appMedia140(active.at(-1).appMedia140)")
  # Explicit opt-in copies only local metadata after a validated text source revision.
  page.on('dialog',lambda d:d.accept())
  card.get_by_role('button',name='AI edit project').click();edit=page.locator('#appEdit108')
  expect(edit.get_by_label('Keep project photos in revised app')).to_be_checked()
  expect(edit).to_contain_text('Only source text is sent')
  assert 'data:image' not in edit.locator('pre').inner_text()
  edit.get_by_label('App AI edit request').fill('Rename the photo fixture heading, keep the source image paths.')
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden()
  q=page.locator('#q');draft=q.input_value();assert 'data:image' not in draft
  assert len(requests)==1
  q.press('Enter');expect(preview).to_be_visible()
  expect(page.frame_locator('#appPreview106 iframe').get_by_role('heading',name='Revised photo fixture')).to_be_visible()
  assert page.frame_locator('#appPreview106 iframe').locator('#photo').evaluate('(e)=>e.complete&&e.naturalWidth===40')
  preview.get_by_role('button',name='Close app preview').click()
  assert len(requests)==2
  assert page.evaluate('active[1].content')==original
  assert page.evaluate("JSON.stringify(active[1].appMedia140.files)===JSON.stringify(active.at(-1).appMedia140.files)")
  payload=json.dumps(requests[-1]);assert 'appMedia140' not in payload and 'data:image/png' not in payload and 'data:image/jpeg' not in payload
  cards=page.locator('#thread').get_by_text('Web app · 2 files',exact=True)
  revised=cards.last.locator('..');expect(revised.get_by_role('status')).to_contain_text('2 local project photo(s)')
  with page.expect_download() as dl2:revised.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl2.value.path()) as z:assert z.read('assets/real-photo.png')==png and z.read('assets/background.jpg')==jpg
  # Decline local copy on a second revision. Source still sends alone, original assets remain.
  revised.get_by_role('button',name='AI edit project').click();edit.get_by_label('Keep project photos in revised app').uncheck()
  edit.get_by_label('App AI edit request').fill('Keep code, no local photo copy.')
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden()
  q.press('Enter');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  assert len(requests)==3 and page.evaluate('active.at(-1).appMedia140===undefined')
  assert page.evaluate('active[1].appMedia140.files.length')==2
  # Changed composer draft does not silently copy photos from the previous reviewed prompt.
  cards.first.locator('..').get_by_role('button',name='AI edit project').click()
  edit.get_by_label('App AI edit request').fill('Reviewed original goal')
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden()
  modified=json.loads(q.input_value().split('\n',1)[1]);modified['change']='Changed after review'
  q.fill('/app revise selected project\n'+json.dumps(modified));q.press('Enter');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  assert len(requests)==4 and page.evaluate('active.at(-1).appMedia140===undefined')
  # A malformed provider result never receives local media.
  cards.first.locator('..').get_by_role('button',name='AI edit project').click()
  edit.get_by_label('App AI edit request').fill('Invalid returned files')
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden()
  q.press('Enter');expect(page.locator('#status')).to_contain_text('No project files changed')
  expect(preview).to_be_hidden()
  assert len(requests)==5 and page.evaluate('active.at(-1).appMedia140===undefined')
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(cards.nth(1).locator('..').get_by_role('status')).to_contain_text('2 local project photo(s)')
  assert page.evaluate("JSON.stringify(active[1].appMedia140.files)===JSON.stringify(active[3].appMedia140.files)")
  assert all('data:image/png' not in json.dumps(r) and 'data:image/jpeg' not in json.dumps(r) and 'appMedia140' not in json.dumps(r) for r in requests)
  assert not previewCalls and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS explicit local photo carry to exact validated AI revision, no binary model payload, revised visual/ZIP, opt-out and modified-draft no carry')
  page.close()
 browser.close()
