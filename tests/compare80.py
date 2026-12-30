"""Actual comparison entry point and streamed response fixtures; no provider charges."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844})
  calls=[];errors=[]
  page.on('dialog',lambda d:d.accept());page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'72'})
     b=r.request.post_data_json
     if b.get('messages'):
      calls.append(b)
      events=[{'type':'provider','name':'Groq','model':'fixture-deep' if b['deep'] else 'fixture-fast'},{'type':'chunk','text':'42' if b['deep'] else '41'},{'type':'done'}]
      return r.fulfill(body='\n'.join(json.dumps(x) for x in events)+'\n',content_type='application/x-ndjson')
     return r.fulfill(json={})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());active=[{role:'user',content:'SECRET_HISTORY_FIXTURE'},{role:'assistant',content:'PRIVATE_REPLY'}]")
  page.locator('#q').fill('/compare models');page.locator('#q').press('Enter')
  box=page.locator('#compare80');expect(box).to_be_visible()
  box.get_by_label('Comparison prompt').fill('Return the integer 6 * 7.')
  box.get_by_label('Expected answer').fill('42')
  box.get_by_role('button',name='Run Fast + Deep').click()
  expect(box).to_contain_text('Both routes completed.')
  assert len(calls)==2 and [c['deep'] for c in calls]==[False,True]
  assert all(len(c['messages'])==2 and c['messages'][-1]['content']=='Return the integer 6 * 7.' for c in calls)
  assert 'SECRET_HISTORY_FIXTURE' not in json.dumps(calls) and 'PRIVATE_REPLY' not in json.dumps(calls) and '"42"' not in json.dumps(calls)
  expect(box).to_contain_text('Groq · fixture-fast');expect(box).to_contain_text('Groq · fixture-deep')
  expect(box).to_contain_text('Exact match to your expected answer');expect(box).to_contain_text('Does not exactly match')
  expect(box).to_contain_text('First text')
  box.locator('.compareCard80').filter(has_text='Deep').get_by_role('button',name='Insert in chat draft').click()
  expect(page.locator('#q')).to_have_value('42');expect(box).to_be_hidden()
  assert not errors,errors
  print(width,'PASS explicit standalone cloud comparison, actual reported model, timing and local-only answer key')
  page.close()
 browser.close()
