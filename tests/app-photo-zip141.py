"""Local PNG/JPEG project photo attachment: metadata privacy, real pixel preview and exact ZIP."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io,zipfile,base64,tempfile
root=Path(__file__).resolve().parents[1]/'dist'
def raster(fmt,color):
 out=io.BytesIO();Image.new('RGB',(40,30),color).save(out,format=fmt,quality=95);return out.getvalue()
png=raster('PNG',(230,12,18));jpg=raster('JPEG',(5,210,30))
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Photo fixture</title><link rel="stylesheet" href="css/theme.css"></head><body><h1>Photo fixture</h1><img id="photo" src="assets/real-photo.png" alt="User photo"><div id="bg"></div></body></html>',
 'css/theme.css':'#photo{width:40px;height:30px}#bg{width:40px;height:30px;background-size:cover;background-image:url(../assets/background.jpg)}'
}
def archive(entries,compression=zipfile.ZIP_STORED):
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w',compression=compression) as z:
  for path,value in entries:z.writestr(path,value)
 return out.getvalue()
asset_entries=[('assets/real-photo.png',png),('assets/background.jpg',jpg)]
nested_files={k:v.replace('assets/real-photo.png','hero.png').replace('../assets/background.jpg','../images/nested/background.jpg') for k,v in files.items()}
nested_assets=[('hero.png',png),('images/nested/background.jpg',jpg)]
invalid=[
 (archive([*files.items(),('assets/invalid.png',b'not a png')]),'Invalid photo'),
 (archive([*files.items(),('node_modules/private.png',png)]),'Unsupported or duplicate ZIP source path'),
 (archive([*files.items(),('assets/real-photo.png',png),('assets/REAL-PHOTO.PNG',png)]),'duplicate ZIP source path'),
 (archive([*files.items(),('assets/large.png',b'x'*250001)]),'photo or source file count/size limit'),
 (archive([*files.items(),*[(f'assets/photo-{n}.png',png) for n in range(5)]]),'photo or source file count/size limit'),
 (archive([*files.items(),('assets/one.jpg',b'x'*250000),('assets/two.jpg',b'x'*250000),('assets/three.jpg',b'x')]),'photo or source file count/size limit'),
 (archive([('index.html',files['index.html']),*asset_entries]),'another source file')
]
nested=archive([('demo/',''),('demo/images/',''),('demo/images/nested/',''),('demo/css/',''),*[('demo/'+k,v) for k,v in nested_files.items()],*[('demo/'+k,v) for k,v in nested_assets]],zipfile.ZIP_DEFLATED)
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
  exported=Path(dl.value.path()).read_bytes()
  with zipfile.ZipFile(io.BytesIO(exported)) as z:
   assert z.read('assets/real-photo.png')==png and z.read('assets/background.jpg')==jpg
   assert z.read('index.html').decode()==files['index.html']
  q=page.locator('#q');q.fill('/import app');q.press('Enter');d=page.locator('#appImport111');expect(d).to_be_visible()
  picker=d.get_by_label('Choose project ZIP')
  for raw,message in invalid:
   picker.set_input_files({'name':'invalid.zip','mimeType':'application/zip','buffer':raw})
   expect(d.get_by_role('status')).to_contain_text(message)
   expect(d.get_by_role('button',name='Add local project to new chat')).to_be_disabled()
   assert page.evaluate('chats.length')==1
  picker.set_input_files({'name':'nested.zip','mimeType':'application/zip','buffer':nested})
  expect(d.get_by_role('status')).to_contain_text('2 local photo(s)')
  expect(d.get_by_label('Imported project name')).to_have_value('demo')
  expect(d.get_by_text('images/nested/background.jpg ·',exact=False)).to_be_visible()
  expect(d.get_by_text('hero.png ·',exact=False)).to_be_visible()
  with tempfile.TemporaryDirectory() as tmp:
   folder=Path(tmp)/'fixture-project'
   for path,value in [*files.items(),*asset_entries]:
    f=folder/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(value.encode() if isinstance(value,str) else value)
   d.get_by_label('Choose source folder').set_input_files(str(folder))
   expect(d.get_by_role('status')).to_contain_text('2 local photo(s)')
   expect(d.get_by_text('assets/background.jpg ·',exact=False)).to_be_visible()
   assert page.evaluate('chats.length')==1
  picker.set_input_files({'name':'photo-roundtrip.zip','mimeType':'application/zip','buffer':exported})
  expect(d.get_by_role('status')).to_contain_text('2 local photo(s)')
  d.get_by_role('button',name='Add local project to new chat').click();expect(d).to_be_hidden()
  card=page.locator('#thread').get_by_text('Web app · 2 files',exact=True).locator('..')
  expect(card.get_by_role('status')).to_contain_text('2 local project photo(s)')
  assert json.loads(page.evaluate('active.at(-1).content'))==files
  imported=dict(page.evaluate('active.at(-1).appMedia140.files'))
  assert base64.b64decode(imported['assets/real-photo.png'].split(',')[1])==png and base64.b64decode(imported['assets/background.jpg'].split(',')[1])==jpg
  assert len(requests)==1
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible()
  frame=page.frame_locator('#appPreview106 iframe')
  assert frame.locator('#photo').evaluate('(e)=>e.complete&&e.naturalWidth===40')
  preview.get_by_role('button',name='Close app preview').click()
  q.fill('/import app');q.press('Enter');expect(d).to_be_visible()
  picker.set_input_files({'name':'nested.zip','mimeType':'application/zip','buffer':nested})
  expect(d.get_by_role('status')).to_contain_text('2 local photo(s)')
  d.get_by_role('button',name='Add local project to new chat').click();expect(d).to_be_hidden()
  assert json.loads(page.evaluate('active.at(-1).content'))==nested_files
  imported=dict(page.evaluate('active.at(-1).appMedia140.files'))
  assert base64.b64decode(imported['hero.png'].split(',')[1])==png and base64.b64decode(imported['images/nested/background.jpg'].split(',')[1])==jpg
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible()
  frame=page.frame_locator('#appPreview106 iframe')
  assert frame.locator('#photo').evaluate('(e)=>e.complete&&e.naturalWidth===40')
  assert frame.locator('#bg').evaluate('(e)=>getComputedStyle(e).backgroundImage').startswith('url("data:image/jpeg;base64,')
  preview.get_by_role('button',name='Close app preview').click()
  # A follow-up uses normal text-history context. Binary metadata is not a message.
  page.locator('#q').fill('Explain the project source briefly.');page.locator('#q').press('Enter')
  expect(page.locator('#thread')).to_contain_text('Photo source remains local.')
  payload=json.dumps(requests[-1]);assert 'appMedia140' not in payload and 'data:image/png' not in payload and 'data:image/jpeg' not in payload
  assert not previewCalls and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exported raster ZIP roundtrip, deflate/root strip/folder, invalid photo/case duplicate/size/count denial, exact bytes and source-only model context')
  page.close()
 browser.close()
