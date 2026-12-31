"""Browser-side stale account protection; synthetic account switch, no real storage."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
a,b='a'*64,'b'*64
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  requests=[];errors=[];mode='switch'
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.headers.get('x-nox-session-action')=='sync':
      req=r.request.post_data_json;requests.append(req)
      assert req['accountBinding']==a and req['scope']=='account-v3',req
      if mode=='switch':
       # Synthetic account change while the read is in flight.
       page.evaluate("(b)=>window.noxIdentity52={account:b,name:'Synthetic B'}",b)
       return r.fulfill(json={'empty':True})
      if req['op']=='read':return r.fulfill(json={'empty':True})
      if req['op']=='write':return r.fulfill(json={'etag':'fixture-version'})
      if req['op']=='probe':return r.fulfill(json={'ok':True})
      raise AssertionError(req)
     return r.fulfill(json={'authenticated':True,'cloud':True,'account':a,'version':'124'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("(()=>{if(window.top!==window)return;window.noxIdentity52={account:'"+a+"',name:'Synthetic A'};localStorage.setItem('account52:"+a+":projects',JSON.stringify(['scope fixture']))})()")
  page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('sync46').showModal()")
  panel=page.locator('#sync46')
  panel.get_by_label('Account-only encrypted sync (new separate workspace)').check()
  password=panel.get_by_label('Sync passphrase (16+ characters)')
  password.fill('synthetic workspace binding')
  panel.get_by_role('button',name='Save to cloud').click()
  expect(panel).to_contain_text('Account changed. Reopen Nox before syncing.')
  assert [r['op'] for r in requests]==['read']
  assert page.evaluate("JSON.parse(localStorage.projects)")==['scope fixture']
  page.evaluate("(a)=>window.noxIdentity52={account:a,name:'Synthetic A'}",a)
  mode='normal';password.fill('synthetic workspace binding')
  panel.get_by_role('button',name='Enable two-way sync for this tab').click()
  expect(panel).to_contain_text('Two-way sync on · checked')
  assert [r['op'] for r in requests]==['read','read','write']
  page.evaluate("(b)=>window.noxIdentity52={account:b,name:'Synthetic B'}",b)
  panel.get_by_role('button',name='Sync now').click()
  expect(panel).to_contain_text('Sync paused. Account changed.')
  assert len(requests)==3 and page.evaluate("JSON.parse(localStorage.projects)")==['scope fixture']
  # Subsequent attempt does not act while paused.
  panel.get_by_role('button',name='Sync now').click();expect(panel).to_contain_text('Enable two-way sync first.')
  assert len(requests)==3
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS manual account switch prevents write, running sync pauses before request, local data unchanged')
  page.close()
 browser.close()
