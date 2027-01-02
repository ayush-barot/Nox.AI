"""Supported explicit image quantities and durable partial results; no provider calls."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO();Image.new('RGB',(16,16),'green').save(buf,format='PNG');png=buf.getvalue()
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
      assert r.request.headers.get('x-nox-session-action')=='image'
      posts.append(r.request.post_data_json)
      if len(posts)==5:return r.fulfill(status=400,json={'reason':'model-input','providerCode':3030,'error':'Model input not accepted.'})
      return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'168'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  def send(s):
   q.fill(s);q.press('Enter')
  send('Generate 4 portrait photos of a ceramic mug')
  expect(page.locator('#status')).to_contain_text('Choose 1, 2 or 3 separate images')
  expect(q).to_have_value('Generate 4 portrait photos of a ceramic mug')
  assert not posts
  # Number words and Hinglish counts work; the imperative “bana do” is not 2.
  assert page.evaluate("imageIntent35('3 portrait tasveer banao ceramic mug ki').count")==3
  assert page.evaluate("imageIntent35('Mujhe bana do photo').count")==1
  send('Generate three portrait photos of a ceramic mug')
  expect(page.locator('#thread').get_by_text('3 of 3 images saved',exact=True)).to_be_visible()
  assert len(posts)==3
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(3)
  send('Generate 3 portrait photos of a bicycle')
  expect(page.locator('#thread').get_by_text('1 of 3 images saved. Next image did not complete; 1 not attempted.',exact=True)).to_be_visible()
  assert len(posts)==5
  expect(page.get_by_role('button',name='Generate 1 unattempted image',exact=True)).to_have_count(0)
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(4)
  page.reload()
  partial=page.locator('#thread').get_by_text('1 of 3 images saved. Next image did not complete; 1 not attempted.',exact=True)
  if not partial.is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   page.get_by_role('button',name='Generate three portrait photos of a ceramic mug',exact=True).click()
  expect(partial).to_be_visible()
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(4)
  assert len(posts)==5 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS explicit word/numeric counts, unsupported count retains draft, partial batch persists on reload without rerunning saved image')
  page.close()
 b.close()
