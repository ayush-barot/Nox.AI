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
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'120'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional multi-page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread');editor=card.get_by_label('File contents')
  button=card.get_by_role('button',name='Review project changes',exact=True)
  review=page.locator('#appReview120')
  button.click();expect(review).to_be_visible()
  expect(review.get_by_role('status')).to_contain_text('0 added · 0 modified · 0 removed · 5 unchanged')
  review.get_by_role('button',name='Close review').click()
  original=page.evaluate('active.at(-1).content')
  # Modify a source file, add a file and remove a separate original.
  card.get_by_label('Source file').select_option('2');editor.fill('body { background: red; }')
  page.once('dialog',lambda d:d.accept('notes.md'));card.get_by_role('button',name='Add file').click();editor.fill('New source notes')
  card.get_by_label('Source file').select_option('4');page.once('dialog',lambda d:d.accept());card.get_by_role('button',name='Remove file').click()
  button.click();expect(review.get_by_role('status')).to_contain_text('1 added · 1 modified · 1 removed · 3 unchanged')
  picker=review.get_by_label('Changed project file')
  picker.select_option(label='Modified · css/style.css')
  expect(review.locator('#appDiffNote120')).to_contain_text('1 added / 1 removed')
  expect(review.locator('.appDiffDel120')).to_contain_text('body { background: rgb(221, 238, 255); }')
  expect(review.locator('.appDiffAdd120')).to_contain_text('body { background: red; }')
  review.locator('summary').click()
  expect(review.get_by_role('textbox',name='Original file')).to_have_value(files['css/style.css'])
  expect(review.get_by_role('textbox',name='Working file')).to_have_value('body { background: red; }')
  picker.select_option(label='Added · notes.md');expect(review.get_by_role('textbox',name='Original file')).to_have_value('')
  expect(review.get_by_role('textbox',name='Working file')).to_have_value('New source notes')
  picker.select_option(label='Removed · assets/logo.svg');expect(review.get_by_role('textbox',name='Original file')).to_have_value(files['assets/logo.svg'])
  expect(review.get_by_role('textbox',name='Working file')).to_have_value('')
  review.get_by_role('button',name='Close review').click()
  assert page.evaluate('active.at(-1).content')==original and page.evaluate('active.at(-1).appDraft107===undefined')
  # Explicit save, reopen from saved working draft, and verify comparison again.
  card.get_by_role('button',name='Save project draft').click();expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  button.click();expect(review.get_by_role('status')).to_contain_text('1 added · 1 modified · 1 removed · 3 unchanged')
  review.get_by_role('button',name='Close review').click()
  # Large line diff falls back to original/working without a misleading count.
  card.get_by_label('Source file').select_option(label='css/style.css');editor.fill('a\n'*1300)
  button.click();picker.select_option(label='Modified · css/style.css')
  expect(review.locator('#appDiffNote120')).to_contain_text('Large or compact source')
  expect(review.get_by_role('textbox',name='Working file')).to_have_value('a\n'*1300)
  review.get_by_role('button',name='Close review').click()
  assert page.evaluate('active.at(-1).content')==original
  assert len(requests)==1 and not external and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS original/working changes, added/removed/modified/unchanged, bounded line diff, large-file fallback, persisted baseline and no new provider calls')
  page.close()
 b.close()
