"""Contrast new image versus new detail and multi-source ambiguity before calls."""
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
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'171'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  def send(s):q.fill(s);q.press('Enter')
  send('Generate 3 photos of a ceramic mug')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(3);page.wait_for_function('!busy')
  for prompt in ['Make the second photo warmer and add another flower','Change the second photo to a new blue background','Give the second photo a new background']:
   req=page.evaluate('s=>imageIntent35(s)',prompt);assert req['op']=='edit' and req['referenceOrdinal']==2,req
  for prompt in ['Make the first photo and second photo warmer','Make the first and second photos warmer','Make the pehli aur dusri photo warm']:
   send(prompt);expect(page.locator('#status')).to_contain_text('More than one numbered photo requested');expect(q).to_have_value(prompt);assert len(posts)==3
  send('Make the second photo warmer and add another flower')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(4);page.wait_for_function('!busy')
  assert len(posts)==4 and len(posts[3]['references'])==1 and ref_rgb(posts[3])[1]>230 and ref_rgb(posts[3])[0]<20
  assert page.evaluate("imageIntent35('Make a new realistic photo with a blue background').op")=="create"
  send('Generate a new photo of a red mug')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(5);page.wait_for_function('!busy')
  assert len(posts)==5 and posts[4]['references']==[]
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS new detail preserves exact target; coordinated ordinals guard; true new photo excludes prior image')
  page.close()
 b.close()
