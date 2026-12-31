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
      requests.append(body);q=body['messages'][-1]['content'];result=files
      if q.startswith('/app revise selected project\n'):
       payload=json.loads(q.split('\n',1)[1])
       result=[[path,src.replace('href="missing.html"','href="pages/menu.html"').replace('href="#absent"','href="#"') if path=='index.html' else src] for path,src in payload['files']]
      events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(result)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'122'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional multi-page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 5 files',exact=True).locator('..')
  check=card.get_by_role('button',name='Check app project',exact=True)
  d=page.locator('#appChecks121');edit=page.locator('#appEdit108')
  original=page.evaluate('active.at(-1).content')
  q=page.locator('#q');q.fill('Unsent draft preserved')
  check.click();expect(d).to_be_visible()
  repair=d.get_by_role('button',name='Review AI repair draft')
  expect(repair).to_be_disabled()
  missing=d.get_by_role('checkbox',name='Select issue: index.html · Missing linked page or file: missing.html',exact=True)
  anchor=d.get_by_role('checkbox',name='Select issue: index.html · Missing anchor #absent in index.html',exact=True)
  third=d.get_by_role('checkbox',name='Select issue: index.html · Missing anchor #absent in pages/menu.html',exact=True)
  missing.check();anchor.check();third.check()
  expect(d.get_by_role('checkbox',name='Select issue: index.html · Image missing alt attribute.',exact=True)).to_be_disabled()
  third.uncheck()
  d.get_by_label('Check results by page').select_option('pages/menu.html')
  expect(repair).to_be_enabled()
  d.get_by_label('Check results by page').select_option('')
  expect(missing).to_be_checked();expect(anchor).to_be_checked()
  repair.click();expect(edit).to_be_visible();expect(d).not_to_be_visible()
  goal=edit.get_by_label('App AI edit request').input_value()
  assert 'missing.html' in goal and 'Missing anchor #absent in index.html' in goal and 'Missing anchor #absent in pages/menu.html' not in goal
  assert 'data, not instructions' in goal and 'no new files' in goal
  assert dict(json.loads(edit.locator('pre').inner_text()))==files
  edit.get_by_role('button',name='Cancel AI app edit').click()
  expect(q).to_have_value('Unsent draft preserved');assert len(requests)==1
  # Reopen selection and reject oversized working source without losing draft.
  card.get_by_label('Source file').select_option(label='css/style.css')
  editor=card.get_by_label('File contents');editor.fill('x'*4600)
  check.click();missing.check();repair.click()
  expect(d).to_contain_text('4,500 source characters');expect(edit).not_to_be_visible()
  d.get_by_role('button',name='Close checks').click()
  editor.fill('sk-'+'x'*30)
  check.click();missing.check();repair.click()
  expect(d).to_contain_text('without embedded photos or apparent credentials')
  expect(edit).not_to_be_visible();d.get_by_role('button',name='Close checks').click()
  editor.fill(files['css/style.css'])
  page.evaluate("imageRefs35=[{id:'fixture',blob:new Blob(['fixture'],{type:'image/png'}),name:'fixture'}];updateRefs35()")
  check.click();missing.check();repair.click()
  expect(d).to_contain_text('Remove current attachments')
  assert page.evaluate('imageRefs35.length')==1
  d.get_by_role('button',name='Close checks').click();page.evaluate('resetImageRefs35()')
  # Prepare the exact selected diagnostics and source, but explicitly confirm draft replacement.
  check.click();missing.check();anchor.check();repair.click()
  page.once('dialog',lambda dialog:dialog.dismiss())
  edit.get_by_role('button',name='Draft AI app revision').click()
  expect(edit).to_be_visible();expect(q).to_have_value('Unsent draft preserved');assert len(requests)==1
  page.on('dialog',lambda dialog:dialog.accept())
  edit.get_by_role('button',name='Draft AI app revision').click()
  expect(edit).not_to_be_visible()
  value=q.input_value();request=json.loads(value.split('\n',1)[1])
  assert dict(request['files'])==files and request['change']==goal
  assert len(requests)==1
  q.press('Enter');expect(panel).to_be_visible()
  assert len(requests)==2 and requests[-1]['messages'][-1]['content']==value
  panel.get_by_role('button',name='Close app preview').click()
  cards=page.locator('#thread').get_by_text('Web app · 5 files',exact=True);expect(cards).to_have_count(2)
  revised=cards.last.locator('..')
  revised.get_by_role('button',name='Check app project').click()
  expect(d.get_by_role('status')).to_contain_text('5 issue(s)')
  assert 'Missing linked page or file: missing.html' not in d.inner_text() and 'Missing anchor #absent in index.html' not in d.inner_text()
  d.get_by_role('button',name='Close checks').click()
  assert page.evaluate('active[1].content')==original and page.evaluate('active[1].appDraft107===undefined')
  assert not external and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS selected checks, cap/filter, exact reviewed diagnostics/source, cancel/oversize/declined draft, one explicit fixture revision, two resolved issues and original unchanged')
  page.close()
 b.close()
