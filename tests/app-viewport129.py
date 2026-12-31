"""Local multi-page preview from synthetic generated project and editable source card."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'<!doctype html><html><head><title>Home</title><link rel="stylesheet" href="css/style.css"><script defer src="js/app.js"></script></head><body><h1>Home</h1><button id="add">Add</button><output id="count">0</output><a href="pages/menu.html#special">Menu</a><a href="https://untrusted.example.test/" onclick="location.href=\'https://untrusted.example.test/\'">External</a><a href="missing.html">Missing</a><form action="https://untrusted.example.test/"><button>Submit</button></form><img src="assets/logo.svg" alt="Local logo"></body></html>',
'pages/menu.html':'<!doctype html><html><head><title>Menu</title><link rel="stylesheet" href="../css/style.css"><script defer src="../js/app.js"></script></head><body><h1>Menu</h1><h2 id="special">Special</h2><button id="add">Add</button><output id="count">0</output><a href="../index.html">Home</a><a href="//untrusted.example.test/x">External</a></body></html>',
'css/style.css':'body { background: rgb(221, 238, 255); } @media (max-width:600px){body{background:rgb(255,221,238)}}',
'js/app.js':"document.querySelector('#add').onclick=()=>document.querySelector('#count').textContent=Number(document.querySelector('#count').textContent)+1;fetch('https://untrusted.example.test/').catch(()=>{});",
'assets/logo.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>'
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if 'untrusted.example.test' in u:external.append(u);return r.abort()
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      requests.append(body);events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'119'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional multi-page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  assert len(requests)==1 and page.locator('#appPreview106 iframe').get_attribute('sandbox')=='allow-scripts'
  assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')==('rgb(255, 221, 238)' if width==390 else 'rgb(221, 238, 255)')
  expect(frame.get_by_role('img',name='Local logo')).to_have_attribute('src',__import__('re').compile('^data:image/svg'))
  expect(frame.get_by_text('External',exact=True)).not_to_have_attribute('href',__import__('re').compile('.+'))
  expect(frame.get_by_text('Missing',exact=True)).not_to_have_attribute('href',__import__('re').compile('.+'))
  frame.get_by_text('External',exact=True).click(force=True);expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  frame.get_by_role('button',name='Submit').click()
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  picker=panel.get_by_label('App preview viewport')
  def dimensions():
   return frame.locator('body').evaluate('(e)=>[e.ownerDocument.defaultView.innerWidth,e.ownerDocument.defaultView.innerHeight]')
  for preset,wh,bg in [('desktop',[1280,800],'rgb(221, 238, 255)'),('phone',[390,844],'rgb(255, 221, 238)'),('tablet',[768,1024],'rgb(221, 238, 255)')]:
   picker.select_option(preset)
   assert dimensions()==wh,(width,preset,dimensions())
   assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')==bg
   expect(frame.locator('#count')).to_have_text('1')
   expect(panel.get_by_role('status')).to_contain_text(f'{wh[0]} × {wh[1]} px')
   bounds=page.locator('#appPreview106 iframe').bounding_box()
   host=page.locator('#appPreview106 iframe').locator('..').bounding_box()
   assert bounds['width']<=host['width']+1 and bounds['height']<=host['height']+1
  picker.select_option('phone')
  frame.get_by_role('link',name='Menu').click();expect(frame.get_by_role('heading',name='Menu')).to_be_visible()
  expect(panel.get_by_label('App preview page')).to_have_value('pages/menu.html')
  expect(picker).to_have_value('phone');assert dimensions()==[390,844]
  expect(frame.locator('#count')).to_have_text('0')
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  panel.get_by_role('button',name='Back page').click();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  assert dimensions()==[390,844];expect(frame.locator('#count')).to_have_text('0')
  picker.select_option('fit')
  assert dimensions()[0]==int(page.locator('#appPreview106 iframe').locator('..').evaluate('(e)=>e.clientWidth'))
  panel.get_by_role('button',name='Close app preview').click()
  expect(panel).to_be_hidden()
  card=page.locator('#thread')
  expect(card).to_contain_text('Web app · 5 files')
  card.get_by_label('Source file').select_option('1')
  editor=card.get_by_label('File contents');assert 'Menu' in editor.input_value()
  editor.fill(editor.input_value().replace('<h1>Menu</h1>','<h1>Edited Menu</h1>'))
  card.get_by_role('button',name='Preview app',exact=True).click()
  expect(panel).to_be_visible();expect(picker).to_have_value('fit');panel.get_by_label('App preview page').select_option('pages/menu.html')
  expect(frame.get_by_role('heading',name='Edited Menu')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert set(z.namelist())==set(files) and 'Edited Menu' in z.read('pages/menu.html').decode()
   assert z.read('index.html').decode()==files['index.html']
  assert not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact phone/tablet/desktop iframe dimensions and CSS, no state reset on resize, scaled bounds, retained page preset, reset on reopen, source and sandbox unchanged')
  page.close()
 b.close()
