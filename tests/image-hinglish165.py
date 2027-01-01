"""Normal Hinglish photo editing routes references correctly before provider calls."""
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
  posts=[];text_posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      body=r.request.post_data_json
      if r.request.headers.get('x-nox-session-action')!='image':
       text_posts.append(body)
       events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':'```html\n<!doctype html><html><head><title>Chai</title></head><body><h1>Chai</h1><button onclick="this.textContent=\'Done\'">Add</button></body></html>\n```'},{'type':'done'}]
       return r.fulfill(content_type='application/x-ndjson',body='\n'.join(__import__('json').dumps(e) for e in events)+'\n')
      posts.append(body);w,h=sizes[body['aspect']]
      return r.fulfill(content_type='image/png',body=png(w,h,'blue'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'164'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  # An explicit reference edit on a fresh chat must not call image generation.
  q.fill('Same photo ko warm banao');q.press('Enter')
  expect(page.locator('#thread')).to_contain_text('Attach an image or select a previous image as reference.')
  assert not posts
  page.locator('#file').set_input_files({'name':'portrait.png','mimeType':'image/png','buffer':png(360,640,'red')})
  expect(page.locator('#imageRefs35 img')).to_be_visible()
  def send(text,n):
   q.fill(text);q.press('Enter');page.wait_for_function("!busy")
   assert len(posts)==n,posts
   expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(n)
  send('Is photo ko warm banao',1)
  assert posts[0]['aspect']=='tall' and len(posts[0]['references'])==1
  assert 'Preserve the reference subject' in posts[0]['prompt']
  im=Image.open(BytesIO(base64.b64decode(posts[0]['references'][0])))
  assert im.size==(288,512)
  send('Pichli photo ko warm banao',2)
  assert posts[1]['aspect']=='tall' and len(posts[1]['references'])==1
  assert Image.open(BytesIO(base64.b64decode(posts[1]['references'][0]))).size==(90,160)
  send('Is photo ko warm banao',3)
  assert posts[2]['aspect']=='tall' and len(posts[2]['references'])==1
  send('New photo banao',4)
  assert posts[3]['aspect']=='square' and posts[3]['references']==[]
  # Site requests with photography remain website creation, not image chat.
  page.evaluate("setImageConsent116(false)")
  q.fill('Build a premium chai website with realistic photos.');q.press('Enter')
  expect(page.locator('#workSurface61')).to_be_visible()
  assert len(posts)==4 and len(text_posts)==1
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS Hinglish same/previous photo reference, fresh chat guard, explicit new photo no reference, website routing')
  page.close()
 b.close()
