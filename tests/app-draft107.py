"""Project draft persistence, file management, rollback and conflicts (synthetic project)."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'<!doctype html><html><head><title>Home</title><link rel="stylesheet" href="css/style.css"><script defer src="js/app.js"></script></head><body><h1>Home</h1><button id="add">Add</button><output id="count">0</output><a href="pages/menu.html#special">Menu</a><a href="https://untrusted.example.test/" onclick="location.href=\'https://untrusted.example.test/\'">External</a><a href="missing.html">Missing</a><form action="https://untrusted.example.test/"><button>Submit</button></form><img src="assets/logo.svg" alt="Local logo"></body></html>',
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
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'100'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional multi-page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  assert len(requests)==1 and page.locator('#appPreview106 iframe').get_attribute('sandbox')=='allow-scripts'
  assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(221, 238, 255)'
  expect(frame.get_by_role('img',name='Local logo')).to_have_attribute('src',__import__('re').compile('^data:image/svg'))
  expect(frame.get_by_text('External',exact=True)).not_to_have_attribute('href',__import__('re').compile('.+'))
  expect(frame.get_by_text('Missing',exact=True)).not_to_have_attribute('href',__import__('re').compile('.+'))
  frame.get_by_text('External',exact=True).click(force=True);expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  frame.get_by_role('button',name='Submit').click()
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  frame.get_by_role('link',name='Menu').click();expect(frame.get_by_role('heading',name='Menu')).to_be_visible()
  expect(panel.get_by_label('App preview page')).to_have_value('pages/menu.html')
  assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(221, 238, 255)'
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  panel.get_by_role('button',name='Back page').click();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  expect(frame.locator('#count')).to_have_text('0')
  panel.get_by_label('App preview page').select_option('pages/menu.html')
  expect(frame.get_by_role('heading',name='Menu')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  expect(panel).to_be_hidden()
  card=page.locator('#thread')
  expect(card).to_contain_text('Web app · 5 files')
  card.get_by_label('Source file').select_option('1')
  editor=card.get_by_label('File contents');assert 'Menu' in editor.input_value()
  editor.fill(editor.input_value().replace('<h1>Menu</h1>','<h1>Edited Menu</h1>'))
  card.get_by_role('button',name='Preview app',exact=True).click()
  expect(panel).to_be_visible();panel.get_by_label('App preview page').select_option('pages/menu.html')
  expect(frame.get_by_role('heading',name='Edited Menu')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert set(z.namelist())==set(files) and 'Edited Menu' in z.read('pages/menu.html').decode()
   assert z.read('index.html').decode()==files['index.html']
  # Add a source file, reject duplicate and traversal, and persist without altering the model reply.
  original=page.evaluate('active.at(-1).content')
  page.once('dialog',lambda d:d.accept('../escape.html'))
  card.get_by_role('button',name='Add file').click()
  expect(card.get_by_role('status')).to_contain_text('unique valid')
  page.once('dialog',lambda d:d.accept('pages/about.html'))
  card.get_by_role('button',name='Add file').click()
  expect(card.get_by_label('Source file').locator('option')).to_have_count(6)
  editor.fill('<html><body><h1>About local app</h1></body></html>')
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  assert page.evaluate('active.at(-1).content')==original
  assert len(page.evaluate('active.at(-1).appDraft107.files'))==6
  page.reload()
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  card=page.locator('#thread')
  expect(card).to_contain_text('Web app · 6 files')
  expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  card.get_by_label('Source file').select_option('5')
  expect(card.get_by_label('File contents')).to_have_value('<html><body><h1>About local app</h1></body></html>')
  card.get_by_role('button',name='Preview app',exact=True).click()
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  panel.get_by_label('App preview page').select_option('pages/about.html')
  expect(frame.get_by_role('heading',name='About local app')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  # Work-panel entry respects the same saved source.
  page.evaluate("window.NoxWork61.openPanel()")
  expect(panel).to_be_visible()
  panel.get_by_label('App preview page').select_option('pages/about.html')
  expect(frame.get_by_role('heading',name='About local app')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  # Unsaved changes survive an in-tab rerender; explicit saved copy survives reload.
  card.get_by_label('Source file').select_option('5')
  card.get_by_label('File contents').fill('<html><body>Unsaved</body></html>')
  page.evaluate('render()')
  card.get_by_label('Source file').select_option('5')
  expect(card.get_by_label('File contents')).to_have_value('<html><body>Unsaved</body></html>')
  # A secret-shaped synthetic string is rejected without modifying saved draft.
  card.get_by_label('File contents').fill('sk-'+'x'*30)
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('without credentials')
  assert page.evaluate('active.at(-1).appDraft107.files[5][1]')=='<html><body><h1>About local app</h1></body></html>'
  card.get_by_label('File contents').fill('safe replacement')
  # Another tab updated storage: keep both copies, do not overwrite.
  page.evaluate("localStorage.setItem(ns+'nox',JSON.stringify(chats)+' ')")
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('changed elsewhere')
  assert page.evaluate("localStorage.getItem(ns+'nox').endsWith(' ')")
  page.evaluate("localStorage.setItem(ns+'nox',JSON.stringify(chats))")
  # Quota failure must leave previous draft and original storage unchanged.
  page.evaluate("()=>{window.realSet107=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===ns+'nox')throw new DOMException('fixture quota','QuotaExceededError');return realSet107.call(this,k,v)}}")
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('Storage is full')
  assert page.evaluate('active.at(-1).appDraft107.files[5][1]')=='<html><body><h1>About local app</h1></body></html>'
  page.evaluate('()=>{Storage.prototype.setItem=window.realSet107}')
  # Remove a draft file and confirm cancellation of restore.
  page.once('dialog',lambda d:d.accept())
  card.get_by_role('button',name='Remove file').click()
  expect(card).to_contain_text('Web app · 5 files')
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  card.get_by_label('Source file').select_option('0')
  expect(card.get_by_role('button',name='Remove file')).to_be_disabled()
  page.once('dialog',lambda d:d.dismiss())
  card.get_by_role('button',name='Restore original project').click()
  assert page.evaluate('!!active.at(-1).appDraft107')
  page.once('dialog',lambda d:d.accept())
  card.get_by_role('button',name='Restore original project').click()
  expect(card.get_by_role('status')).to_contain_text('Original generated files')
  assert page.evaluate('active.at(-1).appDraft107===undefined && active.at(-1).content===JSON.parse(localStorage[ns+"nox"])[0].at(-1).content')
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card).to_contain_text('Web app · 5 files')
  expect(card.get_by_role('status')).to_contain_text('Original generated files')
  card.get_by_label('Source file').select_option('1')
  expect(card.get_by_label('File contents')).to_have_value(files['pages/menu.html'])
  assert page.evaluate('active.at(-1).content')==original
  # Temporary chats never enable draft save or change persisted chats.
  saved=page.evaluate("localStorage.getItem(ns+'nox')")
  page.evaluate("const t107=JSON.parse(JSON.stringify(active));openChat(t107,false,{temporary:true});render()")
  expect(card.get_by_role('button',name='Save project draft')).to_be_disabled()
  card.get_by_label('File contents').fill('<html><body>Temporary edit</body></html>')
  expect(card.get_by_role('button',name='Save project draft')).to_be_disabled()
  assert page.evaluate("localStorage.getItem(ns+'nox')")==saved
  assert not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS draft save/reload, work-panel preview, file add/remove, rerender, credential/conflict guards, restore original and ZIP')
  page.close()
 b.close()
