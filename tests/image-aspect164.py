"""Real client entry point: photo editing keeps references and requested shape."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(w,h,color):
 stream=BytesIO();Image.new('RGB',(w,h),color).save(stream,format='PNG');return stream.getvalue()
sizes={'square':(128,128),'portrait':(96,128),'landscape':(128,96),'wide':(160,90),'tall':(90,160)}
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
      body=r.request.post_data_json;posts.append(body);w,h=sizes[body['aspect']]
      return r.fulfill(content_type='image/png',body=png(w,h,'blue'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'164'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  # An explicit reference edit on a fresh chat must not call image generation.
  q.fill('/image edit previous photo to blue');q.press('Enter')
  expect(page.locator('#thread')).to_contain_text('Attach an image or select a previous image as reference.')
  assert not posts
  page.locator('#file').set_input_files({'name':'portrait.png','mimeType':'image/png','buffer':png(360,640,'red')})
  expect(page.locator('#imageRefs35 img')).to_be_visible()
  def send(text,n):
   q.fill(text);q.press('Enter');page.wait_for_function("!busy")
   assert len(posts)==n,posts
   expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(n)
  send('/image edit this photo background to blue',1)
  assert posts[0]['aspect']=='tall' and len(posts[0]['references'])==1
  assert 'Preserve the reference subject' in posts[0]['prompt']
  im=Image.open(BytesIO(base64.b64decode(posts[0]['references'][0])))
  assert im.size==(288,512)
  send('/image edit previous photo to green',2)
  assert posts[1]['aspect']=='tall' and len(posts[1]['references'])==1
  assert Image.open(BytesIO(base64.b64decode(posts[1]['references'][0]))).size==(90,160)
  send('/image edit previous photo 16:9 landscape',3)
  assert posts[2]['aspect']=='wide' and len(posts[2]['references'])==1
  send('/image create a new 9:16 sunrise photo',4)
  assert posts[3]['aspect']=='tall' and posts[3]['references']==[]
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS no-photo edit blocked, explicit latest-reference editing, portrait matching, 16:9 and 9:16, new photo no prior reference')
  page.close()
 b.close()
