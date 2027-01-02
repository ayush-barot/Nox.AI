"""Stopping a batch preserves only already completed outputs and never retries."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
b=BytesIO();Image.new('RGB',(20,20),'red').save(b,format='PNG');png=b.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      assert r.request.headers.get('x-nox-session-action')=='image';posts.append(r.request.post_data_json)
      return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'173'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  # Mock a pending second request. Only the first reaches the fixture server.
  page.evaluate("""()=>{const real=window.fetch;window.stopCounter173=0;window.fetch=(url,options)=>{if(options?.headers?.['x-nox-session-action']==='image'&&++window.stopCounter173>=2){window.stopPending173=true;return new Promise((resolve,reject)=>{options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true})})}return real(url,options)};window.restore173=()=>window.fetch=real}""")
  q=page.locator('#q');q.fill('/image generate 3 portrait photos of a mug');q.press('Enter')
  page.wait_for_function('window.stopPending173===true');page.locator('#stop').click()
  label=page.locator('#thread').get_by_text('1 of 3 images saved. Stopped; 1 not attempted.',exact=True);expect(label).to_be_visible()
  page.wait_for_function('!busy');expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(1)
  assert len(posts)==1 and page.evaluate('stopCounter173')==2
  assert page.evaluate('active.at(-1).imageBatch')=={'requested':3,'saved':1,'notAttempted':1,'status':'stopped'}
  expect(q).to_have_value('')
  page.reload();label=page.locator('#thread').get_by_text('1 of 3 images saved. Stopped; 1 not attempted.',exact=True)
  if not label.is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   page.get_by_role('button',name='/image generate 3 portrait photos of a mug',exact=True).click()
  expect(label).to_be_visible();expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(1);assert len(posts)==1
  # Stop the first request of a new prompt: no new output, original draft stays.
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);setImageConsent116(true)")
  page.evaluate("""()=>{const real=window.fetch;window.fetch=(url,options)=>{if(options?.headers?.['x-nox-session-action']==='image'){window.stopFirst173=true;return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}return real(url,options)}}""")
  q.fill('/image generate a new photo of a spoon');q.press('Enter');page.wait_for_function('window.stopFirst173===true');page.locator('#stop').click()
  expect(q).to_have_value('/image generate a new photo of a spoon');page.wait_for_function('!busy');expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(1)
  assert len(posts)==1 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS stop second of three preserves first + counts on reload; stop first keeps draft; no automatic third request')
  page.close()
 browser.close()
