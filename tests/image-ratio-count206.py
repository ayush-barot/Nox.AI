"""Regression from live V205: numeric aspect ratio is not output count."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
out=BytesIO();Image.new('RGB',(576,1024),'green').save(out,format='PNG');png=out.getvalue()
exact='Ek nayi 9:16 portrait photo banao: realistic matte sage-green ceramic vase with three dried wheat stems on a warm white table, soft natural daylight, clean editorial product photograph, no text. Fictional V205 QA.'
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
      assert r.request.headers.get('x-nox-session-action')=='image'
      posts.append(r.request.post_data_json);return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'206'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  def intent(s):return page.evaluate('s=>imageIntent35(s)',s)
  for wording,count,aspect in [
   (exact,1,'tall'),('Generate a 16:9 landscape photo of a mountain',1,'wide'),
   ('Ek nayi 3:4 photo banao',1,'portrait'),('Generate 4:3 landscape photos',1,'landscape'),
   ('Generate 1:1 square image of a cup',1,'square'),('Make a 9 : 16 portrait photo',1,'tall'),
   ('Generate 3 9:16 portrait photos',3,'tall'),('Generate 9:16 2 portrait photos',2,'tall'),
   ('Generate 2 photos in 9:16',2,'tall'),('Generate two 16:9 photos',2,'wide'),
   ('Generate a 1920 × 1080 landscape image',1,'landscape'),('Generate 2 1024x768 landscape images',2,'landscape'),
   ('Generate 4 9:16 portrait photos',4,'tall'),('Generate a photo of 3 ceramic mugs',1,'square'),
   ('Generate 1206 x 2622 phone wallpaper',1,'portrait'),('Mujhe iPhone 17 wallpaper chahiye',1,'portrait'),('Create 2 iPhone 17 wallpapers',2,'portrait'),('Make a Google Pixel 8 wallpaper',1,'portrait')
  ]:
   r=intent(wording);assert r and r['op']=='create' and r['count']==count and r['aspect']==aspect,(wording,r)
  assert intent('Mujhe iPhone 17 wallpaper chahiye')['size']==[1206,2622]
  q.fill('Generate 4 9:16 portrait photos');q.press('Enter')
  expect(page.locator('#status')).to_contain_text('Choose 1, 2 or 3 separate images');assert not posts
  q.fill(exact);q.press('Enter')
  expect(page.locator('#thread').get_by_text('AI-generated · FLUX.2 Klein',exact=True)).to_be_visible()
  im=page.locator('#thread').get_by_role('img',name='Image result');expect(im).to_be_visible()
  page.wait_for_function("document.querySelector('#thread img[alt=\"Image result\"]').naturalHeight===1024")
  assert len(posts)==1 and posts[0]['prompt']==exact and posts[0]['aspect']=='tall' and not posts[0]['references']
  assert page.evaluate('active.at(-1).imageSizes205')==[[576,1024]]
  page.locator('#file').set_input_files([{'name':'a.png','mimeType':'image/png','buffer':png},{'name':'b.png','mimeType':'image/png','buffer':png}]);expect(page.locator('#imageRefs35 img')).to_have_count(2)
  for wording,count in [('Combine two photos into 9:16 portrait image',1),('Combine two photos into 3 9:16 variations',3)]:
   r=intent(wording);assert r['op']=='merge' and r['count']==count and r['aspect']=='tall',(wording,r)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact observed 9:16 natural prompt sends one tall provider request; ratios/dimensions not quotas, real count guard preserved, merge count correct')
  page.close()
 b.close()
