"""Collect actual responsive observations only in the local preview session."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'<!doctype html><html><head><title>Home</title><link rel="stylesheet" href="css/style.css"><script defer src="js/app.js"></script></head><body><h1>Home</h1><div id="wide">Wide card</div><img alt="Missing photo" src="missing.jpg" width="20" height="20"><button id="add">Add</button><output id="count">0</output><a href="pages/menu.html#special">Menu</a><a href="https://untrusted.example.test/" onclick="location.href=\'https://untrusted.example.test/\'">External</a><a href="missing.html">Missing</a><form action="https://untrusted.example.test/"><button>Submit</button></form><img src="assets/logo.svg" alt="Local logo"></body></html>',
'pages/menu.html':'<!doctype html><html><head><title>Menu</title><link rel="stylesheet" href="../css/style.css"><script defer src="../js/app.js"></script></head><body><h1>Menu</h1><h2 id="special">Special</h2><button id="add">Add</button><output id="count">0</output><a href="../index.html">Home</a><a href="//untrusted.example.test/x">External</a></body></html>',
'css/style.css':'body { background: rgb(221, 238, 255); } #wide{width:650px} @media (max-width:600px){body{background:rgb(255,221,238)}}',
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
  original=page.evaluate('active.at(-1).content')
  picker.select_option('phone')
  panel.get_by_role('button',name='Review static layout').click()
  report=panel.locator('#appLayout147');expect(report).to_be_visible()
  expect(report).to_contain_text('Static layout · 390 px')
  expect(report).to_contain_text('268 px horizontal overflow')
  expect(report).to_contain_text('1 of 2 visible HTML image(s) not loaded')
  assert frame.locator('script').count()==1
  assert frame.locator('meta[http-equiv="Content-Security-Policy"]').get_attribute('content').find("script-src 'nonce-")>=0
  assert frame.locator('[onclick]').count()==0
  expect(frame.locator('#count')).to_have_text('0')
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('0')
  for preset,px in [('tablet',768),('desktop',1280)]:
   picker.select_option(preset)
   expect(report).to_contain_text(f'Static layout · {px} px · No horizontal overflow detected')
  # On page change the old frame report must not be retained.
  panel.get_by_label('App preview page').select_option('pages/menu.html')
  expect(frame.get_by_role('heading',name='Menu')).to_be_visible()
  expect(report).to_contain_text('0 of 0 visible HTML image(s) not loaded')
  panel.get_by_label('App preview page').select_option('index.html')
  expect(report).to_contain_text('1 of 2 visible HTML image(s) not loaded')
  picker.select_option('phone');expect(report).to_contain_text('268 px horizontal overflow')
  summary=panel.get_by_text('Measured layout report · 4 observation(s)',exact=True)
  expect(summary).to_be_visible();summary.click()
  details=panel.locator('#appMeasured148');expect(details).to_contain_text('index.html · phone 390 px · 268 px overflow · 1/2 HTML image(s) not loaded')
  expect(details).to_contain_text('index.html · tablet 768 px · 0 px overflow')
  expect(details).to_contain_text('index.html · desktop 1280 px · 0 px overflow')
  expect(details).to_contain_text('pages/menu.html · desktop 1280 px · 0 px overflow')
  expect(details.get_by_role('button',name='Copy measured layout report')).to_be_enabled()
  page.context.grant_permissions(['clipboard-read','clipboard-write'],origin='https://nox.devs.surf')
  details.get_by_role('button',name='Copy measured layout report').click()
  clipboard=page.evaluate("navigator.clipboard.readText()")
  assert 'Only measured page/viewport combinations' in clipboard and 'index.html · phone 390 px · 268 px overflow' in clipboard and 'pages/menu.html · desktop 1280 px' in clipboard
  assert 'https://untrusted' not in clipboard
  details.get_by_role('button',name='Clear measurements').click()
  expect(details.get_by_text('Measured layout report · 0 observation(s)')).to_be_visible()
  expect(details.get_by_role('button',name='Copy measured layout report')).to_be_disabled()
  details.locator('summary').click()

  panel.get_by_role('button',name='Return to interactive preview').click()
  expect(report).to_be_hidden();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  assert page.evaluate('active.at(-1).content')==original and len(requests)==1
  panel.get_by_role('button',name='Close app preview').click();expect(panel).to_be_hidden()
  card=page.locator('#thread');card.get_by_role('button',name='Preview app',exact=True).click()
  expect(panel.get_by_role('button',name='Review static layout')).to_be_visible();expect(report).to_be_hidden()
  panel.get_by_role('button',name='Review static layout').click()
  expect(panel.get_by_text('Measured layout report · 1 observation(s)',exact=True)).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  assert not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS four measured combinations, exact report rows, clear, session reset and original safe')
  page.close()
 b.close()
