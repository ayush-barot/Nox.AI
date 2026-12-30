"""Plugin directory and scoped token UI at mobile/desktop; mocked provider API."""
import os,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844});calls=[];errors=[];state={'connected':False}
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  def route(r):
   url=r.request.url
   if url.startswith('https://nox.devs.surf/'):
    path=url.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'75'})
    if path=='api/connector-tokens':
     b=r.request.post_data_json;calls.append(b['op'])
     if b['op']=='connect':assert b['provider']=='hubspot' and b['confirm'];state['connected']=True;return r.fulfill(json={'connected':True})
     if b['op']=='disconnect':state['connected']=False;return r.fulfill(json={'connected':False})
     if b['op']=='status':return r.fulfill(json={'providers':{'hubspot':{'connected':state['connected'],'expiresAt':int(time.time()*1000)+1800000}}})
     if b['op']=='list':return r.fulfill(json={'items':['Test base']})
     if b['op']=='browse':return r.fulfill(json={'title':'Accessible companies','choices':[{'name':'Demo company','kind':'Company','selection':'sealed-fixture'}]})
     if b['op']=='inspect':
      assert b['selection']=='sealed-fixture' and b['confirm'];return r.fulfill(json={'title':'Demo company','items':['domain: example.test']})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('pluginsBtn21').click()")
  cat=page.locator('#plugins21');cat.get_by_role('searchbox').fill('HubSpot')
  cat.get_by_role('button',name='Manage HubSpot').click()
  panel=page.locator('#tokens83');expect(panel).to_contain_text('HubSpot · Not connected')
  panel.get_by_label('HubSpot access token').fill('test_token_just_a_fixture')
  panel.get_by_role('button',name='Connect HubSpot').click()
  expect(panel).to_contain_text('HubSpot · Connected')
  panel.get_by_role('button',name='View metadata').click();expect(panel).to_contain_text('Test base')
  panel.get_by_role('button',name='Browse companies').click();expect(panel).to_contain_text('Demo company')
  panel.get_by_role('button',name='Inspect company: Demo company').click();expect(panel).to_contain_text('domain: example.test');expect(panel.get_by_role('button',name='Add selected to draft')).to_be_disabled()
  panel.get_by_role('button',name='Back to root').click();expect(panel).to_contain_text('Accessible companies')
  panel.get_by_role('button',name='Disconnect local session').click();expect(panel).to_contain_text('HubSpot · Not connected')
  assert [x for x in calls if x!='status']==['connect','list','browse','inspect','browse','disconnect'],calls
  assert calls.count('status')>=3
  assert 'test_token_just_a_fixture' not in page.evaluate('JSON.stringify(localStorage)')
  assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  assert not errors,errors
  print(width,'PASS plugin catalog, scoped token connect, explicit data read, disconnect, responsive layout')
  page.close()
 browser.close()
