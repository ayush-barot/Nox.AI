"""Actual Connected Apps UI, synthetic scoped status and metadata-only requests."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844})
  calls=[];errors=[];state={'connected':True}
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'69'})
     if r.request.headers.get('x-nox-session-action')=='apps47':
      b=r.request.post_data_json;calls.append(b['op'])
      if b['op']=='status':
       apps={'gmail':'Setup required','drive':'Setup required','linkedin':'Connect','github':'Connected' if state['connected'] else 'Connect'}
       perms={k:{'data':'Public repository metadata only.' if k=='github' else 'Read-only metadata.','requested':[] if k=='github' else ['fixture.read'],'granted':[] if k=='github' and state['connected'] else None,'status':v,'scopeStatus':'Provider did not report scopes' if k=='github' and state['connected'] else 'Not authorized','expiresAt':1900000000000 if k=='github' and state['connected'] else None,'extraScopes':[]} for k,v in apps.items()}
       return r.fulfill(json={'apps':apps,'permissions':perms})
      if b['op']=='list':return r.fulfill(json={'items':['public/project · main']})
      if b['op']=='disconnect':state['connected']=False;return r.fulfill(json={'ok':True,'providerRevoked':False})
     return r.fulfill(json={})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('connectedApps').showModal()")
  panel=page.locator('#permissionReview77')
  expect(panel).to_contain_text('Gmail · Setup required')
  expect(panel).to_contain_text('GitHub · Connected')
  assert calls==['status'],calls
  gh=panel.locator('.permCard77').filter(has_text='GitHub · Connected')
  gh.locator('summary').click()
  expect(gh).to_contain_text('No additional OAuth scopes (public metadata only)')
  expect(gh).to_contain_text('Local session expires')
  gh.get_by_role('button',name='View metadata').click()
  expect(panel).to_contain_text('public/project · main')
  gh.get_by_role('button',name='Disconnect local session').click()
  expect(panel).to_contain_text('GitHub · Connect')
  expect(panel).not_to_contain_text('public/project · main')
  expect(panel).to_contain_text('Disconnected locally')
  assert calls==['status','list','disconnect','status'],calls
  assert not errors,errors
  print(width,'PASS truthful scopes, explicit metadata fetch, setup-required and local disconnect')
  page.close()
 browser.close()
