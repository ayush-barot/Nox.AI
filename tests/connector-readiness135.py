"""Connection checklist and consent-bound provider check, synthetic responses."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  ops=[]; errors=[]; approvals=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  def dialog(d):
   approvals.append(d.message)
   if len(approvals)==1:d.dismiss()
   else:d.accept()
  page.on('dialog',dialog)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat' and r.request.method=='GET':
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'124'})
    if path in ['api/chat','api/connector-tokens','api/github-write'] and r.request.method=='POST':
     b=r.request.post_data_json;ops.append((path,b))
     if b.get('op')=='status':
      if path=='api/chat':
       ids=['calendar','gmail','drive','outlookcal','outlook','teams','linkedin','github']
       return r.fulfill(json={'apps':{i:'Connected' if i=='calendar' else 'Setup required' for i in ids}})
      if path=='api/connector-tokens':
       return r.fulfill(json={'providers':{i:{'connected':i=='airtable'} for i in ['airtable','dropbox','hubspot','survey']}})
      if path=='api/github-write':return r.fulfill(json={'connected':True})
     if b.get('op')=='verify':
      assert b.get('confirm') is True
      if path=='api/chat':
       assert b['name']=='calendar'
       # Ignore unexpected response content; only a true verification flag is shown.
       return r.fulfill(json={'verified':True,'items':['fixture must not display']})
      if path=='api/connector-tokens':
       assert b['provider']=='airtable'
       return r.fulfill(status=403,json={'error':'private fixture must not display'})
      return r.fulfill(json={'verified':True})
     raise AssertionError('Unexpected API operation: '+str(b))
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('pluginsBtn21').click()")
  catalog=page.locator('#plugins21')
  expect(catalog.locator('.pluginOverview85')).to_contain_text('3 / 13 account connections active · 7 need app setup')
  catalog.get_by_role('button',name='Connection readiness').click()
  panel=page.get_by_role('dialog',name='Connection readiness')
  expect(panel).to_be_visible()
  expect(panel.get_by_role('status')).to_contain_text('3 of 13 local sessions present · 7 need developer setup')
  expect(panel.locator('.readinessCard125')).to_have_count(13)
  assert all(b.get('op')=='status' for _,b in ops)
  assert not page.locator('#q').input_value()
  row=panel.locator('.readinessCard125').filter(has=page.get_by_role('heading',name='Google Calendar',exact=True))
  expect(row).to_contain_text('Not checked in this view')
  button=row.get_by_role('button',name='Check Google Calendar access')
  button.click() # declined
  assert not [b for _,b in ops if b.get('op')=='verify']
  button.click()
  expect(row).to_contain_text('Supported metadata access verified just now.')
  airtable=panel.locator('.readinessCard125').filter(has=page.get_by_role('heading',name='Airtable',exact=True))
  airtable.get_by_role('button',name='Check Airtable access').click()
  expect(airtable).to_contain_text('Verification failed or unavailable')
  git=panel.locator('.readinessCard125').filter(has=page.get_by_role('heading',name='GitHub commit and push',exact=True))
  git.get_by_role('button',name='Check GitHub commit and push access').click()
  expect(git).to_contain_text('No write tested.')
  assert [b.get('op') for _,b in ops if b.get('op')!='status']==['verify','verify','verify']
  assert not page.locator('#q').input_value()
  assert not 'fixture must not display' in panel.inner_text()
  assert not 'fixture must not display' in page.evaluate('JSON.stringify(localStorage)')
  assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  panel.get_by_role('button',name='Refresh readiness').click()
  expect(row).to_contain_text('Not checked in this view')
  assert [b.get('op') for _,b in ops if b.get('op')!='status']==['verify','verify','verify']
  panel.get_by_role('button',name='Close readiness').click()
  expect(panel).not_to_be_visible()
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS local session checklist, consent decline, selected verification, failure/no-write labels, no metadata display/storage, refresh resets verification, no overflow')
  page.close()
 browser.close()
