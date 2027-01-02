"""Diagnostic expansion must not swallow the running mobile preview."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html><head><title>Diagnostic fixture</title></head><body><button id="add">Add</button><output id="count">0</output><img src="missing.png" alt="Missing photo"><script src="app.js"></script></body></html>',
 'app.js':"document.querySelector('#add').onclick=()=>{const c=document.querySelector('#count');c.textContent=String(+c.textContent+1);throw new ReferenceError('fixture')}"
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,height in [(390,844),(360,740),(1280,800)]:
  page=b.new_page(viewport={'width':width,'height':height},service_workers='block')
  posts=[];external=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body.get('messages'):
     posts.append(body);return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'192'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a diagnostic fixture');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');expect(panel).to_be_visible()
  frame=page.frame_locator('#appPreview106 iframe');actual=panel.locator('iframe');host=panel.locator('#appPreviewHost184')
  runtime=panel.locator('#appRuntime180');photos=panel.locator('#appPhotoReadiness190')
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  expect(runtime.locator('summary')).to_contain_text('1 event')
  initial=host.evaluate('(e)=>e.clientHeight');html=actual.get_attribute('srcdoc')
  runtime.locator('summary').click();page.wait_for_function("document.querySelector('#appRuntime180').open")
  diag=runtime.evaluate('(e)=>({height:e.clientHeight,scroll:e.scrollHeight})');after=host.evaluate('(e)=>e.clientHeight')
  assert diag['height']<=220 and diag['scroll']>=diag['height'] and after>=max(140,initial-230),(width,initial,after,diag)
  # Even scrolled to the bottom, the diagnostic controls remain accessible; app state unchanged.
  runtime.get_by_role('button',name='Review AI runtime repair').scroll_into_view_if_needed()
  assert actual.get_attribute('srcdoc')==html;expect(frame.locator('#count')).to_have_text('1')
  photos.locator('summary').click();page.wait_for_function("document.querySelector('#appPhotoReadiness190').open&&!document.querySelector('#appRuntime180').open")
  assert host.evaluate('(e)=>e.clientHeight')>=max(140,initial-230)
  runtime.locator('summary').click();page.wait_for_function("document.querySelector('#appRuntime180').open&&!document.querySelector('#appPhotoReadiness190').open")
  panel.get_by_role('button',name='Full app view').click();expect(runtime).not_to_be_visible()
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('2')
  panel.get_by_role('button',name='Exit full view').click();expect(runtime).to_be_visible();assert actual.get_attribute('srcdoc')==html
  expect(frame.locator('#count')).to_have_text('2')
  assert len(posts)==1 and not external
  print(width,height,'PASS host initial',initial,'runtime open',after,'panel height',diag['height'],'content height',diag['scroll'],'exclusive panels and full view preserved')
  page.close()
 b.close()
