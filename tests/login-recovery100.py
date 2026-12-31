"""Session startup deadline, late result isolation and retry (synthetic auth responses)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
site='https://nox.example.test'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,case in ((390,'status'),(1280,'exchange'),(390,'workspace'),(1280,'identity'),(390,'get-session'),(390,'callback'),(1280,'social')):
  ctx=b.new_context(viewport={'width':width,'height':844},service_workers='block')
  page=ctx.new_page();page.clock.install()
  c={'signed':case in ('exchange','workspace'),'stall':True}
  def route(r):
   from urllib.parse import urlparse
   path=urlparse(r.request.url).path
   if path=='/':return r.fulfill(content_type='text/html',body=(root/'login.html').read_text())
   if path=='/login52.js':return r.fulfill(content_type='application/javascript',body=(root/'login52.js').read_text())
   if path=='/identity52.js':return r.fulfill(content_type='application/javascript',body="window.noxAuthClient={getSession:async()=>({data:{}})}")
   if path=='/api/chat':return r.fulfill(json={'authenticated':c['signed'],'account':'fixture-account' if c['signed'] else None,'appleSignIn':False})
   if path=='/api/auth/exchange':
    c['signed']=True
    return r.fulfill(json={'account':'fixture-account','name':'Synthetic'})
   if path=='/api/auth/get-session':return r.fulfill(json={})
   if path=='/workspace52.txt':return r.fulfill(content_type='text/plain',body='<!doctype html><html><body><h1>Authenticated fixture</h1></body></html>')
   if path=='/api/auth/sign-in/social':return r.fulfill(json={'url':'https://identity.example.test/start'})
   if r.request.url=='https://identity.example.test/start':return r.fulfill(body='<h1>Simulated provider</h1>')
   return r.fulfill(status=404,body='')
  ctx.route('**/*',route)
  import json
  page.add_init_script("""(()=>{
   const which="""+json.dumps(case)+""";
   if(sessionStorage.getItem('retryFixture'))return
   const target={status:'/api/chat',exchange:'/api/auth/exchange',workspace:'/workspace52.txt','get-session':'/api/auth/get-session',social:'/api/auth/sign-in/social'}[which]
   const original=window.fetch
   window.fetch=(url,opts)=>{if(url!==target)return original(url,opts);window.stalled=true;return new Promise((resolve,reject)=>{if(opts?.signal?.aborted)reject(new DOMException('Aborted','AbortError'));else opts?.signal?.addEventListener('abort',()=>{window.aborted=true;reject(new DOMException('Aborted','AbortError'))},{once:true})})}
   if(which==='identity'||which==='callback'){
    const append=Element.prototype.append
    Element.prototype.append=function(...nodes){
     if(nodes.some(n=>n?.src?.endsWith('/identity52.js'))&&which==='identity'){window.stalled=true;return}
     if(nodes.some(n=>n?.src?.endsWith('/identity52.js'))&&which==='callback'){
      window.noxAuthClient={getSession:()=>{window.stalled=true;return new Promise(()=>{})}};nodes[0].dispatchEvent(new Event('load'));return
     }
     return append.apply(this,nodes)
    }
   }
  })()""")
  page.goto(site+('/?neon_auth_session_verifier=fixture' if case=='callback' else '/'),wait_until='domcontentloaded')
  if case=='social':
   expect(page.get_by_role('button',name='Continue with Google')).to_be_enabled()
   page.get_by_role('button',name='Continue with Google').click()
  page.wait_for_function('window.stalled===true')
  page.clock.fast_forward(16000)
  expect(page.locator('#status')).to_contain_text('Connection timed out')
  if case=='social':
   expect(page.get_by_role('button',name='Continue with Google')).to_be_enabled()
   assert page.url==site+'/'
   assert page.evaluate('window.aborted===true')
   # Reload with a functioning same-origin request, no automatic repeat.
   page.evaluate("sessionStorage.setItem('retryFixture','1')")
   page.reload(wait_until='domcontentloaded')
   page.get_by_role('button',name='Continue with Google').click()
   expect(page.get_by_role('heading',name='Simulated provider')).to_be_visible()
  else:
   expect(page.get_by_role('button',name='Try again')).to_be_visible()
   expect(page.locator('#panel')).to_be_hidden()
   assert not page.locator('h1').get_by_text('Authenticated fixture',exact=True).count()
   if case not in ('identity','callback'):assert page.evaluate('window.aborted===true')
   page.evaluate("sessionStorage.setItem('retryFixture','1')")
   page.get_by_role('button',name='Try again').click()
   if case in ('exchange','workspace','callback'):expect(page.get_by_role('heading',name='Authenticated fixture')).to_be_visible()
   else:expect(page.get_by_role('button',name='Continue with Google')).to_be_visible()
  print(width,'PASS bounded',case,'recovery and retry')
  ctx.close()
 b.close()
