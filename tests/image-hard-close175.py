"""Hard-close after decoded first photo and before second response; no auto-resume."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
b=BytesIO();Image.new('RGB',(32,24),'orange').save(b,format='PNG');png=b.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  context=browser.new_context(viewport={'width':width,'height':844},service_workers='block');page=context.new_page();posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      assert r.request.headers.get('x-nox-session-action')=='image';posts.append(r.request.post_data_json)
      return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'175'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  context.route('**/*',route);page.goto('https://nox.devs.surf/')
  enable="cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)"
  page.evaluate(enable)
  page.evaluate("""()=>{const real=window.fetch;window.counter175=0;window.fetch=(url,options)=>{if(options?.headers?.['x-nox-session-action']==='image'&&++window.counter175>=2){window.pending175=true;return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}return real(url,options)}}""")
  q=page.locator('#q');prompt='/image generate 3 photos of a glazed bowl';q.fill(prompt);q.press('Enter');page.wait_for_function('window.pending175===true');assert len(posts)==1
  # Second call is pending: hard-close without Stop or lifecycle callback.
  page.close();page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('https://nox.devs.surf/');page.evaluate(enable)
  result=page.locator('#thread').get_by_role('img',name='Image result')
  if not result.is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   expect(page.get_by_role('button',name=prompt,exact=True)).to_be_visible(timeout=3000)
   page.get_by_role('button',name=prompt,exact=True).click()
  expect(result).to_have_count(1)
  expect(page.locator('#thread').get_by_text('1 of 3 images saved. Batch unfinished; an in-flight request may have completed. No automatic resume.',exact=True)).to_be_visible()
  assert page.evaluate("active.at(-1).imageBatch.status")== 'running'
  assert page.evaluate("active.at(-1).imageBatch.notAttempted")==1
  assert page.evaluate("async()=>{const b=await imageGet32(active.at(-1).imageId);return b instanceof Blob&&b.size>0}")
  assert len(posts)==1 and not page.get_by_role('button',name='Generate 1 unattempted image',exact=True).is_visible()
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  # A storage write failure after a decoded result must not launch the next provider slot.
  page.evaluate("""()=>{const original=window.localStorage;const proxy=new Proxy(original,{get(t,k){const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v},set(t,k,v){if(k==='nox'&&String(v).includes('imageIds'))throw new DOMException('Fixture capacity','QuotaExceededError');return Reflect.set(t,k,v,t)}});Object.defineProperty(window,'localStorage',{configurable:true,value:proxy})}""")
  q=page.locator('#q');q.fill('/image generate 3 new photos of a small cup');q.press('Enter')
  expect(page.locator('#status')).to_contain_text('Could not save the result locally. No further requests were sent.')
  page.wait_for_function('!busy');assert len(posts)==2
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS hard close after first persisted result, reopen image/count, unknown in-flight outcome, storage failure halts new calls')
  context.close()
 browser.close()
