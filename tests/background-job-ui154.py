"""Shipped background job UI with synthetic cloud routes and stale account response."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  page.on('dialog',lambda d:d.accept());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  calls=[];held=[];state={'state':'empty'};hold=[False]
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'154','account':'a'*64})
   if path=='api/jobs':
    b=r.request.post_data_json;calls.append(b)
    if b['op']=='status' and hold[0]:hold[0]=False;held.append(r);return
    if b['op']=='start':
     state.update(state='running',run='fixture-run');return r.fulfill(status=202,json=state)
    if b['op']=='clear':
     state.clear();state.update(state='empty');return r.fulfill(json=state)
    return r.fulfill(json=state)
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Synthetic'}")
  page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());active=[{role:'user',content:'PRIVATE_FIXTURE_CONTEXT'}]")
  def open_job():
   page.evaluate("[...$('account').querySelectorAll('button')].find(b=>b.textContent.trim()==='Background jobs').click()")
  open_job();d=page.locator('#background48');expect(d).to_be_visible();expect(d).to_contain_text('No saved result in this session.')
  d.get_by_label('Background task').fill('Synthetic standalone task')
  d.get_by_role('button',name='Run task',exact=True).click();expect(d).to_contain_text('Running in the cloud')
  state.update(state='done',text='Synthetic answer',provider='Groq',model='fixture-model')
  d.get_by_role('button',name='Refresh result').click();expect(d).to_contain_text('Synthetic answer');expect(d).to_contain_text('Groq · fixture-model')
  d.get_by_role('button',name='Clear result').click();expect(d).to_contain_text('No saved result in this session.')
  assert all(c['accountBinding']=='a'*64 for c in calls) and 'PRIVATE_FIXTURE_CONTEXT' not in json.dumps(calls)
  assert next(c for c in calls if c['op']=='start')['prompt']=='Synthetic standalone task'
  # A status request from account A returns late after modal close/reopen with account B.
  hold[0]=True;d.get_by_role('button',name='Refresh result').click()
  page.wait_for_function("()=>true");assert held
  d.get_by_role('button',name='Close',exact=True).click();expect(d).to_be_hidden()
  page.evaluate("window.noxIdentity52={account:'b'.repeat(64),name:'Synthetic B'}")
  state.update(state='done',text='Account B fixture',provider='Fixture',model='B')
  open_job();expect(d).to_contain_text('Account B fixture')
  held[0].fulfill(json={'state':'done','text':'STALE_ACCOUNT_A_RESULT','provider':'Fixture','model':'A'})
  expect(d).not_to_contain_text('STALE_ACCOUNT_A_RESULT')
  expect(d).to_contain_text('Account B fixture')
  assert calls[-1]['accountBinding']=='b'*64 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  d.get_by_role('button',name='Close',exact=True).click()
  print(width,'PASS cloud job controls, standalone prompt, provider label, clear and late cross-account response blocked')
  page.close()
 browser.close()
