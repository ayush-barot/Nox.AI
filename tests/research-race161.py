"""Actual research UI: edited/closed search cannot leak stale source results."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  page.on('dialog',lambda d:d.accept());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  held=[];provider_calls=[]
  def route(r):
   u=r.request.url
   if any(host in u for host in ('en.wikipedia.org/w/api.php','api.crossref.org/works','api.openalex.org/works')):
    provider_calls.append(u)
    if 'oldtopic' in u or 'closedtopic' in u:held.append(r);return
    if 'en.wikipedia.org' in u:return r.fulfill(json={'query':{'pages':{'1':{'title':'Current topic evidence','pageid':1,'extract':'Synthetic evidence for newtopic.'}}}},headers={'access-control-allow-origin':'*'})
    if 'api.crossref.org' in u:return r.fulfill(json={'message':{'items':[]}},headers={'access-control-allow-origin':'*'})
    return r.fulfill(json={'results':[]},headers={'access-control-allow-origin':'*'})
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'161'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('deepResearch').showModal()")
  topic=page.locator('#drTopic');topic.fill('oldtopic');page.locator('#drRun').click();expect(page.locator('#drStatus')).to_have_text('Searching…')
  page.wait_for_function("()=>true")
  topic.fill('newtopic');expect(page.locator('#drStatus')).to_contain_text('Search topic or year changed')
  expect(page.locator('#drBrief40')).to_be_disabled()
  page.locator('#drRun').click();expect(page.locator('#drStatus')).to_contain_text('1 sources · 1 with excerpts')
  expect(page.locator('#drList')).to_contain_text('Current topic evidence');expect(page.locator('#drBrief40')).to_be_enabled()
  # Older pending routes either aborted or, if they can still fulfill, cannot replace the new result.
  for r in held:
   try:r.fulfill(json={'query':{'pages':{'2':{'title':'STALE_OLD_SOURCE','pageid':2,'extract':'old'}}}},headers={'access-control-allow-origin':'*'})
   except:pass
  held.clear()
  expect(page.locator('#drList')).not_to_contain_text('STALE_OLD_SOURCE')
  page.evaluate("window.noxIdentity52={account:'b'.repeat(64),name:'Synthetic B'}")
  page.locator('#drBrief40').click();expect(page.locator('#drStatus')).to_contain_text('Search the current topic and year')
  assert not page.locator('#q').input_value()
  page.evaluate("window.noxIdentity52=null")
  page.locator('#drYear').fill('2024');expect(page.locator('#drBrief40')).to_be_disabled()
  expect(page.locator('#drList')).to_be_empty()
  topic.fill('closedtopic');page.locator('#drRun').click();expect(page.locator('#drStatus')).to_have_text('Searching…')
  page.locator('#deepResearch .close').click();expect(page.locator('#deepResearch')).to_be_hidden()
  page.evaluate("$('deepResearch').showModal()")
  expect(page.locator('#drBrief40')).to_be_disabled();expect(page.locator('#drList')).to_be_empty()
  expect(page.locator('#drRun')).to_be_enabled()
  assert any('newtopic' in u for u in provider_calls) and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS stale topic invalidation, current result, year edit, close/abort, no stale draft')
  for r in held:
   try:r.abort()
   except:pass
  held.clear()
  page.close()
 browser.close()
