"""Shipped cloud job discard with honest provider limitation and cooldown."""
import os,json,time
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
    if b['op']=='discard':
     state.update(state='discarded',blockedUntil=int(time.time()*1000)+70000,text='Result discarded. The already-started provider request may continue; no late answer will replace this state.');return r.fulfill(json=state)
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
  d.get_by_role('button',name='Discard running result').click()
  expect(d).to_contain_text('Result discarded.')
  expect(d).to_contain_text('provider request may continue')
  expect(d.get_by_role('button',name='Run task',exact=True)).to_be_disabled()
  expect(d.get_by_role('button',name='Clear result')).to_be_hidden()
  state['blockedUntil']=int(time.time()*1000)-1
  d.get_by_role('button',name='Refresh result').click();expect(d.get_by_role('button',name='Run task',exact=True)).to_be_enabled()
  d.get_by_role('button',name='Clear result').click();expect(d).to_contain_text('No saved result')
  assert next(c for c in calls if c['op']=='discard')['previous']=='fixture-run'
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  d.get_by_role('button',name='Close',exact=True).click()
  print(width,'PASS discard result action, cooldown and honest limitation; clear after expiry')
  page.close()
 browser.close()
