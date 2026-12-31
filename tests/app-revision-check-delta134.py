"""Selected-source app revision with synthetic provider, exact paths and no automatic writes."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1>Demo Home</h1><a href="#missing">Missing</a><a href="#missing">Duplicate missing</a><a href="#stable-missing">Stable</a><a href="pages/menu.html">Menu</a><button id="plus">Add</button><output id="count">0</output><script src="app.js"></script></body></html>',
 'pages/menu.html':'<!doctype html><html><body><h1>Demo Menu</h1><a href="../index.html">Home</a></body></html>',
 'styles.css':'body {background: white}',
 'app.js':"document.querySelector('#plus').onclick=()=>document.querySelector('#count').textContent=Number(document.querySelector('#count').textContent)+1;"
}
prefix='/app revise selected project\n'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,invalid in ((390,None),(1280,None)):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      requests.append(body);q=body['messages'][-1]['content']
      result=files
      if q.startswith(prefix):
       request=json.loads(q[len(prefix):])
       result=[[name,value.replace('Demo Home','Revised Home').replace('Saved Menu','Revised Menu').replace('href="#missing">Missing','href="#count">Missing').replace('href="../index.html">Home','href="../index.html#new-missing">Home')+('\n' if name=='styles.css' else '')] for name,value in request['files']]
       if invalid=='missing':result.pop()
       if invalid=='duplicate':result[-1]=result[0]
       if invalid=='extra':result[-1]=['unexpected.html','<h1>Other</h1>']
       if invalid=='secret':result[-1][1]='sk-'+'x'*30
      events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(result)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'123'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional two page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');expect(panel).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 4 files',exact=True).locator('..')
  expect(card).to_be_visible()
  card.get_by_label('Source file').select_option('1')
  editor=card.get_by_label('File contents')
  editor.fill(editor.input_value().replace('Demo Menu','Saved Menu'))
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  saved=page.evaluate('JSON.stringify(active[1])')
  # Draft dialog exact source review; cancel does not send.
  card.get_by_role('button',name='AI edit project').click()
  edit=page.locator('#appEdit108');expect(edit).to_be_visible()
  expect(edit.locator('pre')).to_contain_text('Saved Menu')
  edit.get_by_role('button',name='Cancel AI app edit').click()
  assert len(requests)==1
  # Invalid revision command is retained in composer and never sent.
  page.locator('#q').fill(prefix+'{}');page.locator('#q').press('Enter')
  expect(page.locator('#status')).to_contain_text('2–8 source files')
  assert len(requests)==1
  page.locator('#q').fill('')
  # Explicit confirmed draft uses exact saved working files and does not send.
  card.get_by_role('button',name='AI edit project').click()
  edit.get_by_label('App AI edit request').fill('Rename home and menu headings, keep all behavior.')
  page.once('dialog',lambda d:d.accept())
  edit.get_by_role('button',name='Draft AI app revision').click()
  expect(edit).to_be_hidden()
  text=page.locator('#q').input_value();assert text.startswith(prefix)
  request=json.loads(text[len(prefix):]);assert dict(request['files'])['pages/menu.html']==editor.input_value()
  assert len(requests)==1
  page.locator('#q').press('Enter')
  expect(page.locator('#send')).to_be_enabled(timeout=15000)
  assert len(requests)==2 and requests[-1]['messages'][-1]['content']==text
  assert 'each supplied path exactly once' in requests[-1]['messages'][0]['content']
  assert page.evaluate('JSON.stringify(active[1])')==saved
  if invalid:
   expect(panel).to_be_hidden()
   expect(page.locator('#thread').get_by_text('Web app · 4 files',exact=True)).to_have_count(1)
   expect(page.locator('#status')).to_contain_text('No project files changed')
  else:
   expect(panel).to_be_visible()
   frame=page.frame_locator('#appPreview106 iframe')
   expect(frame.get_by_role('heading',name='Revised Home')).to_be_visible()
   frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
   frame.get_by_role('link',name='Menu').click();expect(frame.get_by_role('heading',name='Revised Menu')).to_be_visible()
   panel.get_by_role('button',name='Close app preview').click()
   cards=page.locator('#thread').get_by_text('Web app · 4 files',exact=True)
   expect(cards).to_have_count(2)
   revised=cards.last.locator('..')
   expect(cards.first.locator('..').get_by_role('button',name='Compare AI revision')).to_have_count(0)
   revised.get_by_role('button',name='Compare AI revision').click()
   review=page.get_by_role('dialog',name='Compare AI revision')
   expect(review.get_by_role('status')).to_contain_text('0 added · 3 modified · 0 removed · 1 unchanged')
   expect(review.get_by_role('status')).to_contain_text('1 modified only in trailing whitespace')
   review.get_by_role('button',name='Compare static checks').click()
   checks=review.get_by_role('region',name='Static check comparison')
   expect(checks.get_by_role('status')).to_contain_text('Sent: 5 issue(s), 2 note(s)')
   expect(checks.get_by_role('status')).to_contain_text('Returned: 5 issue(s), 2 note(s)')
   groups=checks.locator('details')
   expect(groups.nth(0).locator('summary')).to_have_text('No longer listed · 1 issue(s) · 0 note(s)')
   expect(groups.nth(0)).to_contain_text('Missing anchor #missing')
   expect(groups.nth(1).locator('summary')).to_have_text('Still listed · 4 issue(s) · 2 note(s)')
   expect(groups.nth(2).locator('summary')).to_have_text('Newly listed · 1 issue(s) · 0 note(s)')
   expect(groups.nth(2)).to_contain_text('Missing anchor #new-missing')
   assert len(requests)==2
   # Verify actual scanner truncation and no misleading classification.
   page.evaluate("()=>{window.__realInspect=NoxAppChecks121.inspect; NoxAppChecks121.inspect=entries=>__realInspect(entries.map(([name,v])=>[name,name==='index.html'?v+'<img>'.repeat(125):v]))}")
   review.get_by_role('button',name='Compare static checks').click()
   expect(checks).to_contain_text('No individual changes classified.')
   expect(checks.locator('details')).to_have_count(0)
   page.evaluate("NoxAppChecks121.inspect=window.__realInspect;delete window.__realInspect")
   review.get_by_role('button',name='Compare static checks').click()
   expect(groups.nth(0).locator('summary')).to_have_text('No longer listed · 1 issue(s) · 0 note(s)')
   pick=review.get_by_label('Changed project file')
   pick.select_option(label='Modified · pages/menu.html')
   review.get_by_text('View exact sent and returned file',exact=True).click()
   assert 'Saved Menu' in review.get_by_role('textbox',name='Sent source').input_value()
   assert 'Revised Menu' in review.get_by_role('textbox',name='Returned source').input_value()
   pick.select_option(label='Modified · styles.css')
   expect(review.locator('#appDiffNote120')).to_contain_text('Trailing whitespace only')
   review.get_by_role('button',name='Close review').click()
   # Subsequent unsaved working edits do not change the exact sent/returned comparison.
   revised.get_by_label('Source file').select_option(label='pages/menu.html')
   rEditor=revised.get_by_label('File contents')
   returned=rEditor.input_value();rEditor.fill(returned.replace('Revised Menu','Later working draft'))
   revised.get_by_role('button',name='Compare AI revision').click()
   review.get_by_label('Changed project file').select_option(label='Modified · pages/menu.html');review.get_by_text('View exact sent and returned file',exact=True).click()
   assert review.get_by_role('textbox',name='Returned source').input_value()==returned
   review.get_by_role('button',name='Compare static checks').click()
   expect(checks.locator('details').nth(2).locator('summary')).to_have_text('Newly listed · 1 issue(s) · 0 note(s)')
   review.get_by_role('button',name='Close review').click()
   expect(rEditor).to_have_value(returned.replace('Revised Menu','Later working draft'))
   rEditor.fill(returned)
   with page.expect_download() as dl:revised.get_by_role('button',name='Download project ZIP').click()
   with zipfile.ZipFile(dl.value.path()) as z:
    assert set(z.namelist())==set(files) and 'Revised Menu' in z.read('pages/menu.html').decode()
   page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
   expect(cards).to_have_count(2)
   revised.get_by_role('button',name='Compare AI revision').click()
   expect(review.get_by_role('status')).to_contain_text('3 modified')
   review.get_by_label('Changed project file').select_option(label='Modified · pages/menu.html')
   review.get_by_text('View exact sent and returned file',exact=True).click()
   assert 'Saved Menu' in review.get_by_role('textbox',name='Sent source').input_value()
   assert 'Revised Menu' in review.get_by_role('textbox',name='Returned source').input_value()
   review.get_by_role('button',name='Close review').click()
   revised.get_by_role('button',name='Preview app').click()
   expect(frame.get_by_role('heading',name='Revised Home')).to_be_visible()
   panel.get_by_role('button',name='Close app preview').click()
   assert page.evaluate('JSON.stringify(active[1])')==saved
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,invalid or 'valid','PASS exact sent/returned static issue deltas, duplicate counts, omitted guard, later working draft preserved, original artifact unchanged, preview and ZIP')
  page.close()
 b.close()
