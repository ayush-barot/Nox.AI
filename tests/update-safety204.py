"""Current build indicator, stale image module guard and unsaved project update protection."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,re
root=Path(__file__).resolve().parents[1]/'dist'
current=re.search(r"const build='(\d+)',account=",(root/'index.html').read_text()).group(1);future=str(int(current)+1)
files={'index.html':'<!doctype html><html><head><title>Update fixture</title></head><body><h1>Original</h1></body></html>','style.css':'body{color:#333}'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[]
  api_version=[current];mismatch=[False];loads=[0]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('framenavigated',lambda f:loads.__setitem__(0,loads[0]+1) if f==page.main_frame else None)
  def route(r):
   url=r.request.url
   if url.startswith('https://nox.devs.surf/'):
    path=url.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(x) for x in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'version':api_version[0]})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):
     if path=='images-v35.js' and mismatch[0]:
      return r.fulfill(content_type='application/javascript',body=f.read_text().replace('window.NoxImageBuild204=imageBuild172','window.NoxImageBuild204="older"'))
     return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("version=>{cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true);window.dispatchEvent(new CustomEvent('nox:server',{detail:{version,authenticated:true}}))}",current)
  expect(page.locator('#update44')).to_be_hidden();assert ('Nox '+current+' · Up to date') in page.locator('#account').inner_text()
  q=page.locator('#q');q.fill('/app build a local update fixture');q.press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  editor=page.locator('#thread').get_by_label('File contents');new=files['index.html'].replace('Original','Unsaved local edit')
  editor.fill(new);assert page.evaluate('NoxApp106.unsavedWorking204()')
  api_version[0]=future
  page.evaluate("version=>window.dispatchEvent(new CustomEvent('nox:server',{detail:{version,authenticated:true}}))",future)
  update=page.locator('#update44');expect(update).to_be_visible();before=loads[0];update.click()
  expect(page.locator('#status')).to_contain_text('Save or restore unsaved app project edits')
  expect(editor).to_have_value(new);assert loads[0]==before and len(posts)==1
  page.locator('#thread').get_by_role('button',name='Save project draft').click();assert not page.evaluate('NoxApp106.unsavedWorking204()')
  with page.expect_navigation():update.click()
  expect(page.locator('#thread').get_by_label('File contents')).to_have_value(new)
  assert len(posts)==1
  # Simulate an older/mismatched image module served with a current HTML shell.
  api_version[0]=current;mismatch[0]=True;page.reload()
  page.evaluate("version=>{cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true);window.dispatchEvent(new CustomEvent('nox:server',{detail:{version,authenticated:true}}))}",current)
  expect(page.locator('#update44')).to_be_visible();assert 'Image tools need an update' in page.locator('#account').inner_text()
  q.fill('/image generate a red cube');q.press('Enter');expect(page.locator('#status')).to_contain_text('Image tools are not loaded from this release')
  expect(q).to_have_value('/image generate a red cube');assert len(posts)==1
  # Direct request helper is guarded too (website photo routes call it).
  assert 'Image tools are not loaded' in page.evaluate("async()=>{try{await requestImage167({prompt:'fixture',references:[],aspect:'square'},new AbortController().signal)}catch(e){return e.message}}")
  assert len(posts)==1
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS current build banner, blocked unsaved-app update, saved draft reload, stale photo module and direct request guarded, zero unintended sends')
  page.close()
 b.close()
