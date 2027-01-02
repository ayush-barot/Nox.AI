"""Bounded local runtime observations from the isolated project page."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'''<!doctype html><html><body><h1>Runtime fixture</h1><button id="add">Add</button><output id="count">0</output><button id="broken">Broken button</button><button id="promise">Reject</button><button id="network">Try network</button><button id="flood">Flood</button><a href="about.html">About</a><script src="app.js" defer></script></body></html>''',
'about.html':'<!doctype html><html><body><h1>About page</h1><a href="index.html">Home</a></body></html>',
'app.js':'''document.querySelector('#add').onclick=()=>document.querySelector('#count').textContent=Number(document.querySelector('#count').textContent)+1;
document.querySelector('#broken').onclick=()=>{throw new ReferenceError("PRIVATE_FIXTURE_DETAIL")};
document.querySelector('#promise').onclick=()=>{Promise.reject(new Error("PRIVATE_PROMISE_DETAIL"))};
document.querySelector('#network').onclick=()=>fetch("https://private-fixture.example.invalid/private-path").catch(()=>{});
document.querySelector('#flood').onclick=()=>{for(let i=0;i<40;i++)setTimeout(()=>{throw new TypeError("PRIVATE_FLOOD_DETAIL")},0)};
'''
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];external=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if 'private-fixture.example.invalid' in u:external.append(u);return r.abort()
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(x) for x in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'180'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');q.fill('/app build a fictional multi-page web app');q.press('Enter')
  panel=page.locator('#appPreview106');runtime=panel.locator('#appRuntime180');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Runtime fixture')).to_be_visible()
  assert page.locator('#appPreview106 iframe').get_attribute('sandbox')=='allow-scripts'
  expect(runtime).to_be_visible();runtime.locator('summary').click();expect(runtime).to_contain_text('Page loaded.')
  expect(runtime).to_contain_text('No events observed')
  frame.get_by_role('button',name='Add',exact=True).click();expect(frame.locator('#count')).to_have_text('1')
  frame.get_by_role('button',name='Broken button').click();expect(runtime).to_contain_text('JavaScript ReferenceError')
  frame.get_by_role('button',name='Reject').click();expect(runtime).to_contain_text('Unhandled promise rejection')
  frame.get_by_role('button',name='Try network').click();expect(runtime).to_contain_text('Sandbox blocked a network connection')
  assert 'PRIVATE_' not in runtime.inner_text() and 'private-path' not in runtime.inner_text()
  assert not external and len(posts)==1
  # A parent-origin forgery must never affect a frame-specific report.
  text=runtime.locator('pre').inner_text()
  page.evaluate("window.postMessage({type:'nox-runtime180',token:'wrong',kind:'js-syntax',line:99},'*')")
  assert runtime.locator('pre').inner_text()==text
  frame.get_by_role('button',name='Flood').click();expect(runtime.locator('summary')).to_contain_text('24+ events')
  assert len(runtime.locator('pre').inner_text().splitlines())==24
  assert 'PRIVATE_' not in runtime.inner_text()
  # Resizing preserves the running app state and observations.
  panel.get_by_label('App preview viewport').select_option('desktop')
  expect(runtime.locator('summary')).to_contain_text('24+ events');expect(frame.locator('#count')).to_have_text('1')
  frame.get_by_role('link',name='About').click();expect(frame.get_by_role('heading',name='About page')).to_be_visible()
  expect(runtime.locator('summary')).to_contain_text('0 events');runtime.locator('summary').click();expect(runtime).to_contain_text('No events observed')
  panel.get_by_role('button',name='Back page').click();expect(frame.locator('#count')).to_have_text('0')
  frame.get_by_role('button',name='Broken button').click();expect(runtime.locator('summary')).to_contain_text('1 event')
  panel.get_by_role('button',name='Review static layout').click();expect(runtime).to_be_hidden()
  expect(panel.locator('#appLayout147')).to_contain_text('Project scripts disabled')
  panel.get_by_role('button',name='Return to interactive preview').click();expect(runtime.locator('summary')).to_contain_text('0 events')
  panel.get_by_role('button',name='Close app preview').click();expect(runtime).to_be_hidden();assert len(posts)==1 and not external
  assert not [e for e in errors if not any(t in e for t in ['PRIVATE_','Service worker is disabled'])],errors
  print(width,'PASS real local runtime errors, rejection and CSP categories, no payload leakage, event cap, resize/reload navigation, static isolation, no external/provider calls after app creation')
  page.close()
 b.close()
