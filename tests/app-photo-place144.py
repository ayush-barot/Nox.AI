"""Reviewed CSS background photo placement: exact source span and real rendering."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io,zipfile,base64
root=Path(__file__).resolve().parents[1]/'dist'
def raster(fmt,color):
 out=io.BytesIO();Image.new('RGB',(40,30),color).save(out,format=fmt,quality=95);return out.getvalue()
png=raster('PNG',(230,12,18));jpg=raster('JPEG',(5,210,30))
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Photo fixture</title><link rel="stylesheet" href="css/theme.css"></head><body><h1>Photo fixture</h1><img id="photo" src="assets/placeholder.png" alt="User photo"><div id="bg"></div></body></html>',
 'pages/about.html': '''<!doctype html><html lang="en"><head><title>About</title></head><body><h1>About</h1><img alt="a > b" src='../assets/placeholder.png'></body></html>''',
 'css/theme.css':'#photo{width:40px;height:30px}#bg{width:40px;height:30px;background-size:cover;background-image:URL( "../assets/placeholder.jpg" )}'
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
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional photo portfolio');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 3 files',exact=True).locator('..')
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
  # Only standalone, plain single CSS URLs in background declarations are eligible.
  fake="""/* x{background-image:url(a.png)} */ p{content:'background-image:url(fake.png)'; background-image: url(a.png), url(b.png); background: url(a.png) no-repeat; background-image:url(keep.png); background-image:URL( 'other.png' ); --data:url(data:x;{background-image:url(bad.png)}); background-image: url(last.png)}"""
  targets=page.evaluate('(source)=>NoxApp106.cssPhotoTargets144([["css/theme.css",source]])',fake)
  assert [t['value'] for t in targets]==['keep.png','other.png','last.png'],targets
  card.get_by_role('button',name='Place local photo in source').click();place=page.locator('#appPlacePhoto143')
  place.get_by_label('Source image to replace').select_option(index=2)
  expect(place.get_by_label('Current CSS declaration')).to_contain_text('URL( "../assets/placeholder.jpg" )')
  place.get_by_label('Local photo to place').select_option(label='assets/background.jpg')
  expect(place.get_by_label('Proposed CSS declaration')).to_contain_text('URL( "../assets/background.jpg" )')
  place.get_by_role('button',name='Cancel photo placement').click();expect(place).to_be_hidden()
  assert page.evaluate('active.at(-1).content')==original
  card.get_by_role('button',name='Place local photo in source').click();place.get_by_label('Source image to replace').select_option(index=2)
  place.get_by_label('Local photo to place').select_option(label='assets/background.jpg')
  place.get_by_role('button',name='Apply photo to working source').click();expect(place).to_be_hidden()
  assert page.evaluate('active.at(-1).content')==original and page.evaluate('active.at(-1).appDraft107===undefined')
  card.get_by_role('button',name='Save project draft').click()
  changed=dict(page.evaluate('active.at(-1).appDraft107.files'))
  assert changed['css/theme.css']==files['css/theme.css'].replace('placeholder.jpg','background.jpg')
  assert changed['index.html']==files['index.html'] and changed['pages/about.html']==files['pages/about.html']
  card.get_by_role('button',name='Check app project').click();check=page.locator('#appChecks121');expect(check.get_by_role('status')).to_be_visible();check.get_by_role('button',name='Close checks').click()
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible();frame=page.frame_locator('#appPreview106 iframe')
  bg=frame.locator('#bg');expect(bg).to_be_visible()
  assert bg.evaluate('(e)=>getComputedStyle(e).backgroundImage').startswith('url("data:image/jpeg;base64,')
  shot=Image.open(io.BytesIO(bg.screenshot())).convert('RGB')
  r,g,b=shot.getpixel((20,15));assert g>180 and r<50 and b<70,(r,g,b)

  preview.get_by_role('button',name='Close app preview').click()
  assert len(requests)==1 and not previewCalls
  assert not previewCalls
  page.reload();page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  assert page.evaluate("NoxBackup.appMedia140(active.at(-1).appMedia140)")
  # A follow-up uses normal text-history context. Binary metadata is not a message.
  page.locator('#q').fill('Explain the project source briefly.');page.locator('#q').press('Enter')
  expect(page.locator('#thread')).to_contain_text('Photo source remains local.')
  payload=json.dumps(requests[-1]);assert 'appMedia140' not in payload and 'data:image/png' not in payload and 'data:image/jpeg' not in payload
  assert not previewCalls and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS background photo exact CSS span, scanner exclusions, cancellation, actual green JPEG pixels, no original mutation/provider call')
  page.close()
 browser.close()
