"""Actual browser chat entry point with synthetic open-ended NDJSON streams."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,case in ((390,'done'),(1280,'done'),(390,'truncated'),(1280,'missing'),(390,'malformed'),(1280,'empty'),(390,'timeout'),(1280,'stop')):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'94'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("""()=>{cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())}""")
  page.evaluate("""kind=>{
   const original=window.fetch,encode=new TextEncoder()
   window.fetch=(url,opts)=>{
    if(url!=='/api/chat'||opts?.method!=='POST'||opts.headers?.['x-nox-session-action'])return original(url,opts)
    window.modelRequests=(window.modelRequests||0)+1
    const stream=new ReadableStream({start(c){
     const put=e=>c.enqueue(encode.encode(JSON.stringify(e)+'\\n'))
     put({type:'provider',name:'Fixture',model:'demo'})
     if(kind!=='empty'&&kind!=='malformed')put({type:'chunk',text:'Verified fixture answer.'})
     if(kind==='done'||kind==='truncated'){put({type:'done',truncated:kind==='truncated'});put({type:'chunk',text:'TRAILING INVALID TEXT'});return}
     if(kind==='empty'){put({type:'done',truncated:true});return}
     if(kind==='missing'){c.close();return}
     if(kind==='malformed'){c.enqueue(encode.encode('bad JSON\\n'));return}
     opts.signal.addEventListener('abort',()=>{window.streamAborted=true;try{c.error(new DOMException('Aborted','AbortError'))}catch{}},{once:true})
    },cancel(){window.streamCancelled=true;return new Promise(()=>{})}})
    return Promise.resolve(new Response(stream,{headers:{'content-type':'application/x-ndjson'}}))
   }
  }""",case)
  page.clock.install()
  q=page.locator('#q');q.fill('Describe a synthetic benchmark response.');q.press('Enter')
  page.wait_for_function('window.modelRequests===1')
  if case in ('timeout','stop'):
   expect(page.locator('#thread')).to_contain_text('Verified fixture answer.')
   if case=='timeout':page.clock.fast_forward(56000)
   else:page.locator('#stop').click()
  expect(page.locator('#stop')).to_be_hidden(timeout=5000)
  assert page.evaluate('window.modelRequests')==1
  if case in ('done','truncated'):
   assert page.evaluate("active.at(-1).role==='assistant' && !active.at(-1).interrupted")
   expect(page.locator('#thread')).to_contain_text('Verified fixture answer.')
   assert 'TRAILING INVALID TEXT' not in page.locator('#thread').inner_text()
   assert page.evaluate('window.streamCancelled===true')
   if case=='truncated':expect(page.locator('#thread')).to_contain_text('Reply limit reached')
  elif case in ('missing','timeout','stop'):
   assert page.evaluate("active.at(-1).interrupted===true && active.at(-1).content==='Verified fixture answer.'")
   if case in ('timeout','stop'):assert page.evaluate('window.streamAborted===true')
  else:
   expect(q).to_have_value('Describe a synthetic benchmark response.')
   expect(page.locator('#thread')).to_contain_text('No answer generated.')
   assert page.evaluate("!active.length")
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS',case,'terminal/partial recovery')
  page.close()
 b.close()
