"""Input photo quantities do not accidentally become output batch counts."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 f=BytesIO();Image.new('RGB',(32,48),color).save(f,format='PNG');return f.getvalue()
def channel(ref):
 return Image.open(BytesIO(base64.b64decode(ref))).getpixel((1,1))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json);return r.fulfill(content_type='image/png',body=png('purple'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'196'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q');upload=page.locator('#file')
  def send(prompt):
   q.fill(prompt);q.press('Enter');page.wait_for_function('!busy')
  def attach(n):
   upload.set_input_files([{'name':name+'.png','mimeType':'image/png','buffer':png(color)} for name,color in [('red','red'),('green','lime'),('blue','blue')][:n]])
   expect(page.locator('#imageRefs35 img')).to_have_count(n)
  assert page.evaluate("imageIntent35('/image Generate 3 images with a blend of warm colors').op")=="create"
  send('/image merge two photos');expect(page.locator('#status')).to_contain_text('Attach at least two exact photos');expect(q).to_have_value('/image merge two photos');assert not posts
  attach(2)
  for wording,count in [('Merge these two photos',1),('In dono photos ko merge krdo',1),('Combine 2 photos into 3 variations',3),('Generate 2 merged photos from these references',2),('Merge two photos into 4 outputs',4)]:
   intent=page.evaluate('s=>imageIntent35(s)',wording);assert intent['op']=='merge' and intent['count']==count,(wording,intent)
  send('/image merge these two photos into 4 outputs')
  expect(page.locator('#status')).to_contain_text('Choose 1, 2 or 3 separate images');expect(page.locator('#imageRefs35 img')).to_have_count(2);assert not posts
  send('/image merge these two photos')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(1)
  assert len(posts)==1 and len(posts[0]['references'])==2 and posts[0]['prompt'].startswith('Blend the reference images')
  assert channel(posts[0]['references'][0])[0]>230 and channel(posts[0]['references'][1])[1]>230
  attach(2);send('/image combine two photos into 3 variations')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(4)
  assert len(posts)==4 and posts[1]==posts[2]==posts[3] and len(posts[1]['references'])==2 and posts[1]['prompt'].startswith('Blend the reference images')
  attach(3);ambiguous='/image merge first and second photos';send(ambiguous)
  expect(page.locator('#status')).to_contain_text('Select exactly the photos to merge')
  expect(page.locator('#imageRefs35 img')).to_have_count(3);expect(q).to_have_value(ambiguous);assert len(posts)==4
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact merge inputs, bare input count means one output, explicit output count means three, ordinal ambiguity and quota protection')
  page.close()
 b.close()
