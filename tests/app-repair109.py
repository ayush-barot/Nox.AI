"""Real-shaped double-escaped generated source; browser fixture and reversible repair."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
clean={
 'index.html':'<!DOCTYPE html>\n<html lang="en">\n<head>\n<title>Nox Demo Counter</title>\n<link rel="stylesheet" href="styles.css">\n</head>\n<body>\n<h1>Nox Demo Counter</h1>\n<div id="counter">0</div>\n<button id="addBtn">Add</button>\n<p><a href="about.html">About</a></p>\n<script src="app.js"></script>\n</body>\n</html>',
 'about.html':'<!DOCTYPE html>\n<html lang="en">\n<head>\n<title>About Demo</title>\n<link rel="stylesheet" href="styles.css">\n</head>\n<body>\n<h1>About Demo</h1>\n<p><a href="index.html">Back</a></p>\n</body>\n</html>',
 'styles.css':'body {background: rgb(221, 238, 255);}\n#counter {font-size: 2rem;}\nbutton {padding: .5rem;}',
 'app.js':"""const counterEl = document.getElementById("counter");
const btn = document.getElementById('addBtn');
const text = 'hello\\nworld';
let count = 0;
btn.addEventListener('click', () => {
 count++;
 counterEl.textContent = count;
});"""
}
double={k:json.dumps(v,ensure_ascii=False)[1:-1] for k,v in clean.items()}
# This real, legitimate JS source has literal escape sequences inside strings
# and regex. It must not be changed even in a project with malformed HTML.
legit=r"const text='hello\nworld';const pattern=/;\nconst/g;const x='a;\nconst b';"
double['literal.js']=legit
with sync_playwright() as p:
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
     if body and body.get('messages'):
      requests.append(body);events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(double)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'102'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a tiny fictional two page counter');page.locator('#q').press('Enter')
  repair=page.locator('#appRepair109');panel=page.locator('#appPreview106')
  expect(repair).to_be_visible();expect(panel).to_be_hidden()
  expect(repair.get_by_role('status')).to_have_text('4 possible repairs · nothing changed')
  expect(repair.get_by_label('Repair literal.js')).to_have_count(0)
  assert len(requests)==1 and 'exactly once' in requests[0]['messages'][0]['content']
  before=page.evaluate('active.at(-1).content')
  assert json.loads(before)==double
  # Cancellation follows through to the card with no changes.
  repair.get_by_role('button',name='Cancel source repair').click()
  card=page.locator('#thread')
  expect(card.get_by_role('status')).to_contain_text('Possible double-encoded source in 4')
  expect(card.get_by_label('File contents')).to_have_value(double['index.html'])
  card.get_by_role('button',name='Preview app',exact=True).click()
  expect(repair).to_be_visible()
  repair.get_by_role('button',name='Preview unmodified source').click()
  expect(panel).to_be_visible();expect(panel.get_by_role('status')).to_contain_text('0 linked local resource')
  panel.get_by_role('button',name='Close app preview').click()
  card.get_by_role('button',name='Preview app',exact=True).click()
  repair.get_by_text('Compare original and decoded index.html',exact=True).click()
  expect(repair.locator('pre').first).to_have_text(double['index.html'])
  # Apply changes explicitly, then verify original bytes and no save or new AI request.
  repair.get_by_role('button',name='Apply selected repairs').click()
  expect(panel).to_be_visible()
  assert page.evaluate('active.at(-1).content')==before and page.evaluate('active.at(-1).appDraft107===undefined')
  assert len(requests)==1
  frame=page.frame_locator('#appPreview106 iframe')
  expect(frame.get_by_role('heading',name='Nox Demo Counter')).to_be_visible()
  expect(panel.get_by_role('status')).to_contain_text('2 linked local resource')
  assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(221, 238, 255)'
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#counter')).to_have_text('1')
  frame.get_by_role('link',name='About').click();expect(frame.get_by_role('heading',name='About Demo')).to_be_visible()
  frame.get_by_role('link',name='Back').click();expect(frame.get_by_role('heading',name='Nox Demo Counter')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  expect(card.get_by_role('status')).to_contain_text('Unsaved project edits')
  expect(card.get_by_role('button',name='Review source repair')).to_be_hidden()
  card.get_by_role('button',name='Save project draft').click()
  expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  with zipfile.ZipFile(dl.value.path()) as z:
   for path,value in {**clean,'literal.js':legit}.items():assert z.read(path).decode()==value,(path,z.read(path))
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  assert page.evaluate('active.at(-1).content')==before
  card.get_by_role('button',name='Preview app',exact=True).click()
  expect(panel).to_be_visible();expect(repair).to_be_hidden()
  expect(frame.get_by_role('heading',name='Nox Demo Counter')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  # Conservative detector: clean HTML and legitimate escaping must not be touched.
  assert page.evaluate("entries=>NoxApp106.repairCandidates109(entries).length",list({**clean,'literal.js':legit}.items()))==0
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS detection, review/cancel/raw preview, one-layer exact repair, original preserved, quote/string/regex, ZIP and saved reload')
  page.close()
 b.close()
