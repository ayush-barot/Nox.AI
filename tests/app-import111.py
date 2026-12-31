"""Local app import from selected source files/folder, no model or external requests."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1>Imported Demo</h1><button id="add">Add</button><output id="n">0</output><a href="pages/about.html">About</a><script src="app.js"></script></body></html>',
 'pages/about.html':'<!doctype html><html><body><h1>About Imported</h1><a href="../index.html">Home</a></body></html>',
 'styles.css':'body { background: rgb(224, 240, 255); }',
 'app.js':"document.querySelector('#add').onclick=()=>document.querySelector('#n').textContent=Number(document.querySelector('#n').textContent)+1;"
}
def payload(name,value):return {'name':name,'mimeType':'text/plain','buffer':value.encode()}
with TemporaryDirectory() as tmp, sync_playwright() as p:
 folder=Path(tmp)/'demo-app';folder.mkdir()
 for path,value in files.items():
  f=folder/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(value)
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):requests.append(body);return r.fulfill(status=400,json={'error':'unexpected model request'})
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'104'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');q.fill('/import app');q.press('Enter')
  panel=page.locator('#appImport111');expect(panel).to_be_visible()
  expect(panel.get_by_role('button',name='Add local project to new chat')).to_be_disabled()
  flat=panel.get_by_label('Choose source files')
  page.evaluate("()=>{window.reads111=0;const old=File.prototype.arrayBuffer;File.prototype.arrayBuffer=function(){reads111++;return old.call(this)}}")
  flat.set_input_files([payload('index.html',files['index.html']),payload('.env','not actually a secret')])
  expect(panel.get_by_role('status')).to_contain_text('Unsupported, duplicate or unsafe path')
  assert page.evaluate('reads111')==0
  flat.set_input_files([payload('index.html',files['index.html']),payload('INDEX.HTML','duplicate')])
  expect(panel.get_by_role('status')).to_contain_text('Unsupported, duplicate or unsafe path')
  assert page.evaluate('reads111')==0
  flat.set_input_files([payload('index.html',files['index.html']),payload('app.js','sk-'+'x'*30)])
  expect(panel.get_by_role('status')).to_contain_text('apparent credential')
  expect(panel.get_by_role('button',name='Add local project to new chat')).to_be_disabled()
  flat.set_input_files([payload('index.html',files['index.html']),payload('app.js','x'*100001)])
  expect(panel.get_by_role('status')).to_contain_text('oversized')
  # A valid flat selection is reviewed but nothing is committed until requested.
  flat.set_input_files([payload('index.html','<html><body>Flat</body></html>'),payload('app.js','const x=1;')])
  expect(panel.get_by_role('status')).to_contain_text('2 source files ready')
  assert page.evaluate('chats.length')==0
  # Valid folder preserves relative paths and previews source locally.
  panel.get_by_label('Choose source folder').set_input_files(str(folder))
  expect(panel.get_by_role('status')).to_contain_text('4 source files ready to review')
  expect(panel.get_by_label('Imported project name')).to_have_value('demo-app')
  expect(panel.get_by_text('pages/about.html ·',exact=False)).to_be_visible()
  assert not requests and page.evaluate('chats.length')==0
  # Cancel does not persist any source.
  panel.get_by_role('button',name='Cancel project import').click()
  assert page.evaluate('chats.length')==0
  # Hub entry also works; prior unsent chat draft is stashed rather than lost.
  q.fill('Unsent personal text')
  page.evaluate("window.NoxWork61.openPanel()")
  page.get_by_role('button',name='Import local app project').click()
  panel.get_by_label('Choose source folder').set_input_files(str(folder))
  expect(panel.get_by_role('status')).to_contain_text('4 source files ready to review')
  panel.get_by_label('Imported project name').fill('Source import demo')
  panel.get_by_role('button',name='Add local project to new chat').click()
  expect(panel).to_be_hidden()
  card=page.locator('#thread');expect(card).to_contain_text('Web app · 4 files')
  assert page.evaluate('active.at(-1).source')=='Imported local source · no AI'
  assert json.loads(page.evaluate('active.at(-1).content'))==files
  assert not requests
  assert page.evaluate("readDraft67('new:'+JSON.stringify(['chat','','']))")=='Unsent personal text'
  card.get_by_role('button',name='Preview app',exact=True).click()
  preview=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(frame.get_by_role('heading',name='Imported Demo')).to_be_visible()
  assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(224, 240, 255)'
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#n')).to_have_text('1')
  frame.get_by_role('link',name='About').click();expect(frame.get_by_role('heading',name='About Imported')).to_be_visible()
  preview.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert set(z.namelist())==set(files)
   for path,value in files.items():assert z.read(path).decode()==value
  # Saved import survives reload; AI edit review available but does not send.
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card).to_contain_text('Web app · 4 files')
  card.get_by_role('button',name='AI edit project').click()
  expect(page.locator('#appEdit108')).to_be_visible()
  expect(page.locator('#appEdit108 pre')).to_contain_text('Imported Demo')
  page.locator('#appEdit108').get_by_role('button',name='Cancel AI app edit').click()
  assert not requests
  # Conflicting browser storage and simulated quota failure block new imports.
  page.evaluate('NoxApp106.importOpen111()')
  panel.get_by_label('Choose source folder').set_input_files(str(folder))
  expect(panel.get_by_role('status')).to_contain_text('4 source files ready')
  page.evaluate("localStorage.setItem(ns+'nox',JSON.stringify(chats)+' ')")
  panel.get_by_role('button',name='Add local project to new chat').click()
  expect(panel.get_by_role('status')).to_contain_text('changed elsewhere')
  assert page.evaluate('chats.length')==1
  page.evaluate("localStorage.setItem(ns+'nox',JSON.stringify(chats))")
  page.evaluate("()=>{window.set111=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===ns+'nox')throw new DOMException('fixture quota','QuotaExceededError');return set111.call(this,k,v)}}")
  panel.get_by_role('button',name='Add local project to new chat').click()
  expect(panel.get_by_role('status')).to_contain_text('storage is full')
  assert page.evaluate('chats.length')==1
  page.evaluate('()=>{Storage.prototype.setItem=window.set111}')
  panel.get_by_role('button',name='Cancel project import').click()
  page.evaluate("openChat([],false,{temporary:true});NoxApp106.importOpen111()")
  expect(panel).to_be_hidden()
  expect(page.locator('#status')).to_contain_text('regular personal chat')
  assert not requests and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS local path/credential/size validation, cancel, nested import, no AI, preview/ZIP, reload, conflict/quota, temporary guard')
  page.close()
 b.close()
