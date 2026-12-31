"""Synthetic multi-case evaluation: request bounds, actual route, exact scoring, partial stop."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True)
  calls=[];errors=[];fail={'on':False}
  page.on('dialog',lambda d:d.accept());page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'73'})
     b=r.request.post_data_json
     if b.get('messages'):
      calls.append(b)
      if fail['on']:return r.fulfill(status=429,json={'error':'free limit'})
      prompt=b['messages'][-1]['content']
      if '46 * 17' in prompt:answer='782'
      elif 'fictional group' in prompt:answer='Blue' if b['deep'] else 'red'
      elif 'raw JSON' in prompt:answer='{"count":3,"status":"ready"}'
      else:raise AssertionError('unscheduled test')
      events=[{'type':'provider','name':'Groq','model':'fixture-deep' if b['deep'] else 'fixture-fast'},{'type':'chunk','text':answer},{'type':'done'}]
      return r.fulfill(body='\n'.join(json.dumps(x) for x in events)+'\n',content_type='application/x-ndjson')
     return r.fulfill(json={})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());active=[{role:'user',content:'PRIVATE_CHAT_FIXTURE'},{role:'assistant',content:'SECRET_ANSWER'}]")
  page.locator('#q').fill('/quality test');page.locator('#q').press('Enter')
  box=page.locator('#quality81');expect(box).to_be_visible()
  assert box.evaluate('(d)=>d.scrollWidth<=d.clientWidth+1'), 'Quality dialog overflows horizontally'
  for label in box.locator('.qualityPick81 label').all():
   assert label.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
   assert label.locator('input').evaluate('(e)=>e.clientWidth<=20')
  box.get_by_label('Quality test route').select_option('both')
  expect(box).to_contain_text('6 planned model requests')
  box.get_by_label('Code reasoning').check()
  expect(box.get_by_role('button',name='Start quality check')).to_be_disabled()
  box.get_by_label('Code reasoning').uncheck()
  box.get_by_role('button',name='Start quality check').click()
  expect(box).to_contain_text('Quality check finished')
  assert len(calls)==6 and all(len(c['messages'])==2 and c['maxTokens']==1024 for c in calls)
  assert 'PRIVATE_CHAT_FIXTURE' not in json.dumps(calls) and 'SECRET_ANSWER' not in json.dumps(calls)
  expect(box).to_contain_text('2 exact matches / 3 completed')
  expect(box).to_contain_text('3 exact matches / 3 completed')
  with page.expect_download() as dl:box.get_by_role('button',name='Download report').click()
  data=json.loads(Path(dl.value.path()).read_text())
  assert [s['matched'] for s in data['summary']]==[2,3]
  assert all(r['provider']=='Groq' and r['model'].startswith('fixture-') for r in data['results'])
  fail['on']=True
  box.get_by_role('button',name='Start quality check').click()
  expect(box).to_contain_text('Remaining requests were not sent.')
  assert len(calls)==7
  expect(box).to_contain_text('1 attempted / 3 planned')
  box.get_by_role('button',name='Close').click();expect(box).to_be_hidden()
  assert not errors,errors
  print(width,'PASS bounded real-entry quality run, score/report, local keys, rate-limit stop')
  page.close()
 browser.close()
