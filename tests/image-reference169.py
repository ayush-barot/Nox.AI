"""Ordinals choose exact previous image; ambiguous multi-image edit never sends."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 b=BytesIO();Image.new('RGB',(32,32),color).save(b,format='PNG');return b.getvalue()
def ref_rgb(post):return Image.open(BytesIO(base64.b64decode(post['references'][0]))).getpixel((8,8))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      assert r.request.headers.get('x-nox-session-action')=='image'
      posts.append(r.request.post_data_json)
      return r.fulfill(content_type='image/png',body=png(['red','lime','blue','yellow','purple'][min(4,len(posts)-1)]))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'169'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  def send(s):q.fill(s);q.press('Enter')
  send('Generate 3 photos of a ceramic mug')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(3)
  send('Pichli photo ko warm banao')
  expect(page.locator('#status')).to_contain_text('Multiple previous images found')
  expect(q).to_have_value('Pichli photo ko warm banao');assert len(posts)==3
  send('Fourth photo ko warm banao')
  expect(page.locator('#status')).to_contain_text('That numbered image is unavailable');assert len(posts)==3
  # Intervening text answer must not change which image set the ordinal identifies.
  page.evaluate("active.push({role:'user',content:'A separate question'},{role:'assistant',content:'A separate answer'});persist();render()")
  send('Second photo ko warm banao')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(4)
  assert len(posts)==4 and len(posts[3]['references'])==1 and ref_rgb(posts[3])[1]>230 and ref_rgb(posts[3])[0]<20
  # Picking a specific earlier image respects existing unsent composer text.
  page.wait_for_function("!busy && !reading")
  q.fill('Make the selected photo warmer')
  page.locator("#thread .imageCard37").first.hover()
  page.locator('#thread .imageCard37').get_by_role('button',name='Edit',exact=True).first.click()
  expect(page.locator('#imageRefs35 img')).to_have_count(1)
  expect(q).to_have_value('Make the selected photo warmer');assert len(posts)==4
  q.press('Enter')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(5)
  assert len(posts)==5 and len(posts[4]['references'])==1 and ref_rgb(posts[4])[0]>230 and ref_rgb(posts[4])[1]<20
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS ordinal exact source after text, ambiguous and missing selection no provider, pencil retains draft and selects red source')
  page.close()
 b.close()
