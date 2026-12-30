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
     if b['op']=='connect':assert b['provider']=='airtable' and b['confirm'];state['connected']=True;return r.fulfill(json={'connected':True})
     if b['op']=='disconnect':state['connected']=False;return r.fulfill(json={'connected':False})
     if b['op']=='status':return r.fulfill(json={'providers':{'airtable':{'connected':state['connected'],'expiresAt':int(time.time()*1000)+1800000}}})
     if b['op']=='list':return r.fulfill(json={'items':['Test base']})
     if b['op']=='browse':return r.fulfill(json={'title':'Accessible bases','choices':[{'name':'Demo base','kind':'Base','selection':'sealed-fixture'}]})
     if b['op']=='inspect':
      assert b['selection']=='sealed-fixture' and b['confirm'];return r.fulfill(json={'title':'Demo base','items':['Projects · Title (singleLineText)']})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('pluginsBtn21').click()")
  cat=page.locator('#plugins21');cat.get_by_role('searchbox').fill('Airtable')
  cat.get_by_role('button',name='Manage Airtable').click()
  panel=page.locator('#tokens83');expect(panel).to_contain_text('Airtable · Not connected')
  panel.get_by_label('Airtable access token').fill('test_token_just_a_fixture')
  panel.get_by_role('button',name='Connect Airtable').click()
  expect(panel).to_contain_text('Airtable · Connected')
  panel.get_by_role('button',name='View metadata').click();expect(panel).to_contain_text('Test base')
  panel.get_by_role('button',name='Browse base schemas').click();expect(panel).to_contain_text('Demo base')
  panel.get_by_role('button',name='Inspect schema: Demo base').click();expect(panel).to_contain_text('Projects · Title (singleLineText)')
  panel.get_by_role('button',name='Back to root').click();expect(panel).to_contain_text('Accessible bases')
  panel.get_by_role('button',name='Disconnect local session').click();expect(panel).to_contain_text('Airtable · Not connected')
  assert [x for x in calls if x!='status']==['connect','list','browse','inspect','browse','disconnect'],calls
  assert calls.count('status')>=3
  assert 'test_token_just_a_fixture' not in page.evaluate('JSON.stringify(localStorage)')
  assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  assert not errors,errors
  print(width,'PASS plugin catalog, scoped token connect, explicit data read, disconnect, responsive layout')
  page.close()
 browser.close()
