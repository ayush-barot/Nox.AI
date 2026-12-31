"""Local multi-page preview from synthetic generated project and editable source card."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'<!doctype html><html><head><title>Home</title><link rel="stylesheet" href="css/style.css"><script defer src="js/app.js"></script><link rel="stylesheet" href="css/missing.css"><script src="js/missing.js"></script><script type="module" src="js/app.js"></script></head><body><h1>Home</h1><button id="add">Add</button><output id="count">0</output><a href="pages/menu.html#special">Menu</a><a href="https://untrusted.example.test/" onclick="location.href=\'https://untrusted.example.test/\'">External</a><a href="missing.html">Missing</a><a href="#absent">Missing anchor</a><a href="pages/menu.html#absent">Missing cross-page anchor</a><form action="https://untrusted.example.test/"><button>Submit</button></form><img src="assets/logo.svg" alt="Local logo"><img src="assets/missing.svg"></body></html>',
'pages/menu.html':'<!doctype html><html><head><title>Menu</title><link rel="stylesheet" href="../css/style.css"><script defer src="../js/app.js"></script></head><body><h1>Menu</h1><h2 id="special">Special</h2><button id="add">Add</button><output id="count">0</output><a href="../index.html">Home</a><a href="//untrusted.example.test/x">External</a></body></html>',
'css/style.css':'body { background: rgb(221, 238, 255); }',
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
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'121'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional multi-page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread');check=card.get_by_role('button',name='Check app project',exact=True)
  d=page.locator('#appChecks121');original=page.evaluate('active.at(-1).content')
  check.click();expect(d).to_be_visible()
  expect(d.get_by_role('status')).to_contain_text('2 HTML page(s)')
  expect(d.get_by_role('status')).to_contain_text('7 issue(s)')
  expect(d).to_contain_text('Missing linked page or file: missing.html')
  expect(d).to_contain_text('Missing anchor #absent in index.html')
  expect(d).to_contain_text('Missing anchor #absent in pages/menu.html')
  expect(d).to_contain_text('Image file missing: assets/missing.svg')
  expect(d).to_contain_text('Image missing alt attribute')
  expect(d).to_contain_text('External navigation is blocked')
  expect(d).to_contain_text('Form submission is blocked')
  expect(d).to_contain_text('No viewport meta in source')
  assert 'Missing anchor #special' not in d.inner_text()
  expect(d).to_contain_text('Stylesheet file missing: css/missing.css')
  expect(d).to_contain_text('Script file missing: js/missing.js')
  expect(d).to_contain_text('Script type is not supported by local preview: module')
  assert 'Stylesheet file missing: css/style.css' not in d.inner_text() and 'Script file missing: ../js/app.js' not in d.inner_text()
  d.get_by_label('Check results by page').select_option('pages/menu.html')
  expect(d).not_to_contain_text('Missing linked page or file: missing.html')
  d.get_by_role('button',name='Close checks').click()
  # Correct the exact original HTML references in the working source only.
  editor=card.get_by_label('File contents');card.get_by_label('Source file').select_option('0')
  editor.fill(editor.input_value().replace('href="missing.html"','href="pages/menu.html"').replace('href="#absent"','href="#"').replace('pages/menu.html#absent','pages/menu.html#special').replace('<img src="assets/missing.svg">','<img src="assets/logo.svg" alt="">').replace('<link rel="stylesheet" href="css/missing.css">','').replace('<script src="js/missing.js"></script>',''))
  check.click();expect(d.get_by_role('status')).to_contain_text('0 issue(s)')
  expect(d).to_contain_text('External navigation is blocked')
  d.get_by_role('button',name='Close checks').click()
  assert page.evaluate('active.at(-1).content')==original
  assert page.evaluate('active.at(-1).appDraft107===undefined')
  assert len(requests)==1 and not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS static multi-page references and anchor checks, missing photo/alt, supported nested links, external/form limitations, page filter and working-source recheck, no new provider or external requests')
  page.close()
 b.close()
