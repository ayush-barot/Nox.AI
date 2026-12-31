"""Compact quote-only model revision and preservation of intentional JS escapes."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1>Demo Home</h1><pre id="quote"></pre><a href="pages/menu.html">Menu</a><button id="add">Add</button><output id="count">0</output><script src="app.js"></script></body></html>',
 'pages/menu.html':'<!doctype html><html><head><link rel="stylesheet" href="../styles.css"></head><body><h1>Demo Menu</h1><a href="../index.html">Home</a></body></html>',
 'styles.css':'body {background: white}',
 'app.js':r'''document.querySelector('#quote').textContent="Hello, \"Nox\"!\nSecond line";let n=0;document.querySelector('#add').onclick=()=>document.querySelector('#count').textContent=++n;''',
 'literal.js':r"const legitimate='x=\"y\";\nnext';const regex=/\n/g;"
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
       result=[]
       for name,value in request['files']:
        if name=='index.html':value=value.replace('<output','<button id="reset">Reset</button><output')
        if name=='app.js':value+="document.querySelector('#reset').onclick=()=>{n=0;document.querySelector('#count').textContent=n;};"
        if name.endswith(('.html','.css')) or name=='app.js':value=json.dumps(value,ensure_ascii=False)[1:-1]
        result.append([name,value])
      events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(result)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'103'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional two page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');expect(panel).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 5 files',exact=True).locator('..')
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
  edit.get_by_label('App AI edit request').fill('Add Reset only; preserve quoted text and links.')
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
  repair=page.locator('#appRepair109');expect(repair).to_be_visible()
  expect(repair.get_by_role('status')).to_have_text('3 possible repairs · nothing changed')
  expect(repair.get_by_label('Repair literal.js')).to_have_count(0)
  expect(repair.get_by_label('Repair styles.css')).to_have_count(0)
  repair.get_by_role('button',name='Apply selected repairs').click()
  expect(panel).to_be_visible()
  frame=page.frame_locator('#appPreview106 iframe')
  expect(frame.get_by_role('heading',name='Demo Home')).to_be_visible()
  assert frame.locator('#quote').text_content()=='Hello, "Nox"!\nSecond line'
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  frame.get_by_role('button',name='Reset').click();expect(frame.locator('#count')).to_have_text('0')
  frame.get_by_role('link',name='Menu').click();expect(frame.get_by_role('heading',name='Saved Menu')).to_be_visible()
  frame.get_by_role('link',name='Home').click();expect(frame.get_by_role('heading',name='Demo Home')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  cards=page.locator('#thread').get_by_text('Web app · 5 files',exact=True)
  expect(cards).to_have_count(2)
  revised=cards.last.locator('..')
  revised.get_by_role('button',name='Save project draft').click()
  expect(revised.get_by_role('status')).to_contain_text('Saved local draft')
  with page.expect_download() as dl:revised.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   assert set(z.namelist())==set(files)
   assert z.read('app.js').decode()==files['app.js']+"document.querySelector('#reset').onclick=()=>{n=0;document.querySelector('#count').textContent=n;};"
   assert z.read('literal.js').decode()==files['literal.js'] and z.read('styles.css').decode()==files['styles.css']
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(cards).to_have_count(2)
  revised.get_by_role('button',name='Preview app').click()
  expect(frame.get_by_role('button',name='Reset')).to_be_visible()
  assert frame.locator('#quote').text_content()=='Hello, "Nox"!\nSecond line'
  panel.get_by_role('button',name='Close app preview').click()
  assert page.evaluate('JSON.stringify(active[1])')==saved
  assert page.evaluate("entries=>NoxApp106.repairCandidates109(entries).length",list(files.items()))==0
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS compact quote repair, preserved legitimate JS escapes, Reset, navigation, ZIP and reload')
  page.close()
 b.close()
