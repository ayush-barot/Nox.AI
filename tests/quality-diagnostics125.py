"""Deterministic reasoning/grounding diagnostics; provider calls intercepted with fixtures."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True)
  calls=[]; errors=[]
  page.on('dialog',lambda d:d.accept());page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   url=r.request.url
   if not url.startswith('https://nox.devs.surf/'):return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=url.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'124'})
    req=r.request.post_data_json
    if not req.get('messages'):return r.fulfill(json={})
    calls.append(req)
    prompt=req['messages'][-1]['content']
    if 'len([2, 4, 6]' in prompt:answer='2'
    elif 'Trace this Python' in prompt:answer='{"snapshot":[2,"3"],"original":[5,2,3]}' # wrong type and length
    elif 'define f(n)' in prompt:answer='{"zero":0,"negative":0,"positive":8}'
    elif 'latest dated record' in prompt:answer='{"status":"paused","source":"B","extra":true}' # extra field
    elif 'retention period' in prompt:answer='{"period":45}' # missing support, wrong type
    elif 'equal authority' in prompt:answer='{"resolved":null,"conflicting":true}'
    else:raise AssertionError("Unexpected model request")
    events=[{'type':'provider','name':'Fixture','model':'scenario-fixture'},{'type':'chunk','text':answer},{'type':'done'}]
    return r.fulfill(body='\n'.join(map(json.dumps,events))+'\n',content_type='application/x-ndjson')
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());active=[{role:'user',content:'PRIVATE_CHAT_FIXTURE'}]")
  if width==390:
   page.get_by_role('button',name='More',exact=True).click()
   page.locator('#more63').get_by_role('button',name='Settings',exact=False).filter(has_text='Account and preferences').click()
   page.get_by_role('button',name='Advanced',exact=True).click()
   page.get_by_role('button',name='Model quality check',exact=True).click()
   expect(page.locator('#quality81')).to_be_visible()
   page.locator('#quality81').get_by_role('button',name='Close',exact=True).click()
   assert not calls
  page.locator('#q').fill('/quality test');page.locator('#q').press('Enter')
  box=page.locator('#quality81');expect(box).to_be_visible()
  preset=box.get_by_label('Quality scenario preset')
  preset.select_option('coding')
  expect(box.get_by_label('Code state trace')).to_be_checked()
  expect(box.get_by_label('Code branch results')).to_be_checked()
  expect(box.get_by_label('Arithmetic')).not_to_be_checked()
  expect(box).to_contain_text('3 planned model requests')
  assert box.evaluate('(d)=>d.scrollWidth<=d.clientWidth+1')
  box.get_by_role('button',name='Start quality check').click()
  expect(box).to_contain_text('Quality check finished')
  expect(box).to_contain_text('2 exact matches / 3 completed')
  trace=box.locator('.qualityResult81').filter(has_text='Code state trace')
  trace.locator('summary').click()
  expect(trace).to_contain_text('✗ $.snapshot array length is 3')
  expect(trace).to_contain_text('✗ $.snapshot[1] type is number')
  # Selecting a preset does not issue a request or send a user draft.
  assert len(calls)==3
  preset.select_option('evidence')
  expect(box.get_by_label('Conflicting evidence')).to_be_checked()
  expect(box.get_by_label('Code state trace')).not_to_be_checked()
  assert len(calls)==3
  box.get_by_role('button',name='Start quality check').click()
  expect(box).to_contain_text('Quality check finished')
  expect(box).to_contain_text('1 exact matches / 3 completed')
  gap=box.locator('.qualityResult81').filter(has_text='Missing evidence')
  gap.locator('summary').click()
  expect(gap).to_contain_text('✗ $.period type is string')
  expect(gap).to_contain_text('✗ $.supported present')
  with page.expect_download() as dl:box.get_by_role('button',name='Download report').click()
  report=json.loads(Path(dl.value.path()).read_text())
  assert report['suite']=='nox-quality-smoke-v2' and report['maxCompletionTokens']==1024 and report['summary'][0]['matched']==1
  assert report['results'][2]['match'] and report['results'][2]['checks']
  assert 'browser cannot prove a route is not mocked' in report['note']
  assert len(calls)==6 and all(len(c['messages'])==2 and c['maxTokens']==1024 for c in calls)
  assert 'PRIVATE_CHAT_FIXTURE' not in json.dumps(calls)
  assert all('diagnostic checks' not in c['messages'][-1]['content'] for c in calls)
  # Validate malformed JSON, recursive order-independent key comparison and strict values.
  assert page.evaluate("""()=>{
    const t={kind:'json',expected:'{"a":{"b":[1,2]},"c":true}'},f=NoxQuality81.assess;
    return f(t,'{"c":true,"a":{"b":[1,2]}}').match &&
           !f(t,'{"c":true,"a":{"b":[2,1]}}').match &&
           !f(t,'{"c":1,"a":{"b":[1,2]}}').match &&
           f(t,'not JSON').checks[0].pass===false &&
           !f(t,'{"c":false,"c":true,"a":{"b":[1,2]}}').match &&
           !f(t,'{"c":true,"a":{"b":[0,0],"b":[1,2]}}').match &&
           !f(t,'{"c":false,"'+String.fromCharCode(92)+'u0063":true,"a":{"b":[1,2]}}').match &&
           f({kind:'json',expected:'{"a":{"x":1},"b":{"x":2}}'},'{"a":{"x":1},"b":{"x":2}}').match
  }""")
  # Manual adjustments reset to Custom and preset use is always explicit.
  box.get_by_label('Conflicting evidence').uncheck()
  expect(preset).to_have_value('custom')
  expect(box).to_contain_text('2 planned model requests')
  box.get_by_role('button',name='Close').click()
  expect(box).to_be_hidden()
  assert not errors,errors
  print(width,'PASS preset cases, true structural diagnostics, local keys, synthetic response labels, report and bounds')
  page.close()
 browser.close()
