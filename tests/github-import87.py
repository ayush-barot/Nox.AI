"""Responsive GitHub writer UI; synthetic API responses, no external write."""
import os,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844})
  calls=[];errors=[];connected=False
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   global connected
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'74'})
    if path=='api/github-write':
     b=r.request.post_data_json;calls.append(b);op=b['op']
     if op=='connect':connected=True;assert b['repo']=='sample/fixture'
     if op=='disconnect':connected=False
     if op in ('status','connect','disconnect'):return r.fulfill(json={'connected':connected,'login':'sample','repo':'sample/fixture','defaultBranch':'main','expiresAt':int(time.time()*1000)+1800000})
     if op=='review':return r.fulfill(json={'repo':'sample/fixture','branch':'main','expected':'1'*40,'review':'fixture-lease','files':[{'path':'index.html','kind':'Replace','previous':'old'}]})
     if op=='commit':
      assert b['confirm'] and b['review']=='fixture-lease' and b['files']==[{'path':'index.html','content':'<h1>New</h1>'}]
      return r.fulfill(json={'pushed':True,'sha':'2'*40,'repo':'sample/fixture','branch':'main','url':'https://github.com/sample/fixture/commit/'+'2'*40})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('connectedApps').showModal()")
  page.locator('#connectedApps').get_by_text('GitHub commit and push',exact=True).click()
  panel=page.locator('#githubWrite82')
  expect(panel).to_be_visible();expect(panel).to_contain_text('Not connected')
  panel.get_by_label('Target GitHub repository').fill('sample/fixture')
  panel.get_by_label('GitHub fine-grained token').fill('github_pat_'+'a'*44)
  panel.get_by_role('button',name='Connect selected repository').click()
  expect(panel).to_contain_text('sample · sample/fixture')
  expect(panel.get_by_label('GitHub fine-grained token')).to_have_value('')
  panel.get_by_label('Commit message').fill('Update site')
  importer=panel.get_by_label('Import local text files')
  importer.set_input_files({'name':'secret.txt','mimeType':'text/plain','buffer':b'github_pat_'+b'x'*40})
  expect(panel).to_contain_text('No files imported')
  importer.set_input_files({'name':'binary.js','mimeType':'application/javascript','buffer':b'\xff\x00'})
  expect(panel).to_contain_text('Not valid UTF-8 text')
  importer.set_input_files({'name':'index.html','mimeType':'text/html','buffer':b'<h1>New</h1>'})
  expect(panel.get_by_label('File path')).to_have_value('index.html')
  expect(panel.get_by_label('File content')).to_have_value('<h1>New</h1>')
  importer.set_input_files({'name':'index.html','mimeType':'text/html','buffer':b'other'})
  expect(panel).to_contain_text('Duplicate destination path')
  expect(panel.get_by_label('File content')).to_have_value('<h1>New</h1>')
  assert [x['op'] for x in calls]==['status','connect']
  importer.set_input_files([{'name':'style.css','mimeType':'text/css','buffer':b'body{}'}, {'name':'broken.js','mimeType':'application/javascript','buffer':b'\x00'}])
  expect(panel).to_contain_text('Binary content or potential secret')
  assert panel.get_by_label('File path').count()==1
  importer.set_input_files([{'name':'style.css','mimeType':'text/css','buffer':b'body{}\r\n'}, {'name':'main.js','mimeType':'application/javascript','buffer':b'let x=1;'}])
  expect(panel.get_by_label('File path').nth(1)).to_have_value('style.css')
  expect(panel.get_by_label('File content').nth(1)).to_have_value('body{}\n')
  expect(panel.get_by_label('File path').nth(2)).to_have_value('main.js')
  panel.get_by_role('button',name='Remove file').nth(2).click()
  panel.get_by_role('button',name='Remove file').nth(1).click()
  assert [x['op'] for x in calls]==['status','connect']
  panel.get_by_role('button',name='Review changes').click()
  expect(panel).to_contain_text('Before (current branch)')
  expect(panel.get_by_label('Changed line region')).to_contain_text('1 old / 1 new lines')
  expect(panel.get_by_label('Changed line region')).to_contain_text('− old')
  expect(panel.get_by_label('Changed line region')).to_contain_text('+ <h1>New</h1>')
  expect(panel).to_contain_text('<h1>New</h1>')
  push=panel.get_by_role('button',name='Commit & push')
  expect(push).to_be_disabled()
  panel.get_by_label('I reviewed these exact files and branch').check()
  expect(push).to_be_enabled();push.click()
  expect(panel.get_by_text('View GitHub commit')).to_be_visible()
  assert [x['op'] for x in calls]==['status','connect','review','commit'],calls
  assert not page.evaluate("JSON.stringify(localStorage)").find('github_pat_')>=0
  assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  assert not errors,errors
  print(width,'PASS local file import, binary/secret/duplicate rejection and reviewed GitHub push')
  page.close()
 browser.close()
