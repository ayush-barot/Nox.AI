"""Offline/no-backend intent must not inject API instructions into the actual request."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={'index.html':'<!doctype html><html><meta name="viewport" content="width=device-width"><body><button id="add">Add</button><output id="count">0</output><script src="app.js"></script></body></html>','styles.css':'*{box-sizing:border-box}body{margin:0}','app.js':"document.getElementById('add').onclick=()=>document.getElementById('count').textContent=String(+document.getElementById('count').textContent+1)"}
offline=[
 '/app Build a small responsive offline storefront. Real HTML/CSS/JS, no backend, external services, frameworks or checkout.',
 '/app frontend-only app, save data locally',
 '/app build a cart without a backend',
 '/app create a dashboard; do not use backend services',
 '/app simple local app backend mat add karo',
 '/app build an offline app using browser storage',
 '/app build a demo app, no database or persistence',
 "/app make a tool; don't use a database",
 '/app create a local demo that saves data to localStorage',
 '/app build interactive app'
]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body.get('messages'):
     posts.append(body);return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'195'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  for prompt in offline:
   guide=page.evaluate('q=>Nox41.guide(q)',prompt)
   assert 'Build a self-contained local frontend' in guide and 'Do not call fetch' in guide and '/api/data' not in guide and 'Vercel Node.js' not in guide,prompt
  for prompt in ['/app build an explicit backend app','/app full-stack app with a database','/app build a backend demo with no database']:
   guide=page.evaluate('q=>Nox41.guide(q)',prompt)
   assert 'built-in Nox backend' in guide and 'fetch("/api/data")' in guide and 'safe in-memory fallback' in guide,prompt
  guide=page.evaluate("Nox41.guide('/app build a Vercel serverless backend')")
  assert 'Vercel Node.js handler' in guide and 'local preview cannot run the backend' in guide
  # Exact actual request payload through the regular composer.
  q=page.locator('#q');q.fill(offline[0]);q.press('Enter')
  panel=page.locator('#appPreview106');expect(panel).to_be_visible()
  system=posts[0]['messages'][0]['content']
  assert 'Do not call fetch, XMLHttpRequest, WebSocket' in system and '/api/data' not in system and 'Vercel Node.js handler' not in system
  assert 'box-sizing:border-box' in system and 'max-width:100%' in system and 'min-width:0' in system
  frame=page.frame_locator('#appPreview106 iframe');frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  expect(panel.locator('#appRuntime180 summary')).to_contain_text('0 events')
  panel.get_by_role('button',name='Close app preview').click()
  q.fill('/app build a Vercel serverless backend');q.press('Enter');expect(panel).to_be_visible()
  assert len(posts)==2 and 'Vercel Node.js handler' in posts[1]['messages'][0]['content']
  panel.get_by_role('button',name='Close app preview').click()
  assert not external and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS no-backend and offline wording/negative constraints, explicit backend preserved, exact system payload and local interaction fixture')
  page.close()
 b.close()
