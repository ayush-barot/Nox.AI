"""Only known short capacity/busy rejections retry; no retry for quota or 3030."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO();Image.new('RGB',(16,16),'blue').save(buf,format='PNG');png=buf.getvalue()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json);n=len(posts)
      if n==1:return r.fulfill(status=429,json={'reason':'temporary-capacity','providerCode':3040,'retryAfter':1,'error':'Capacity busy.'})
      if n==3:return r.fulfill(status=429,json={'reason':'daily-quota','providerCode':3036,'error':'Free daily quota exhausted.'})
      if n==4:return r.fulfill(status=400,json={'reason':'model-input','providerCode':3030,'error':'Model input not accepted.'})
      if n==5:return r.fulfill(status=429,json={'reason':'local-busy','retryAfter':5,'error':'Busy.'})
      return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'167'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  def send(s):
   q.fill(s);q.press('Enter')
  send('/image create a new blue square photo')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_be_visible(timeout=10000)
  assert len(posts)==2 and posts[0]==posts[1]
  send('/image create a new red photo')
  expect(page.locator('#thread')).to_contain_text('Free daily quota exhausted.')
  expect(q).to_have_value('/image create a new red photo')
  assert len(posts)==3
  send('/image create a new yellow photo')
  expect(page.locator('#thread')).to_contain_text('Model input not accepted.')
  expect(q).to_have_value('/image create a new yellow photo')
  assert len(posts)==4
  send('/image create a new green photo')
  expect(page.locator('#status')).to_contain_text('retrying once in 5 seconds')
  page.locator('#stop').click()
  expect(q).to_have_value('/image create a new green photo')
  page.wait_for_timeout(5500)
  assert len(posts)==5 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS one same-payload capacity retry; daily and 3030 no retry; stop cancels short wait')
  page.close()
 b.close()
