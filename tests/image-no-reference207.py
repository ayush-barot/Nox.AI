"""Explicit no-reference / no-upload wording cannot silently send source images."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
out=BytesIO();Image.new('RGB',(32,48),'red').save(out,format='PNG');png=out.getvalue()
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
      posts.append(r.request.post_data_json);return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'207'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q');upload=page.locator('#file')
  def attach(n=1):
   upload.set_input_files([{'name':str(i)+'.png','mimeType':'image/png','buffer':png} for i in range(n)])
   expect(page.locator('#imageRefs35 img')).to_have_count(n)
  def send(s):
   q.fill(s);q.press('Enter');page.wait_for_function('!busy')
  def blocked(prompt,n):
   before=len(posts);send(prompt);expect(page.locator('#status')).to_contain_text('Nothing was sent')
   expect(q).to_have_value(prompt);expect(page.locator('#imageRefs35 img')).to_have_count(n);assert len(posts)==before
  attach()
  blocked('/image Generate a new realistic photo of a garden without using the attached photo',1)
  blocked('Edit this photo but do not upload it',1)
  blocked('/vision Describe the photo but don\'t send it',1)
  blocked('Pichli photo use mat karo, ek nayi photo banao',1)
  blocked('Remove background but do not use the attached photo',1)
  page.locator('#imageRefs35').get_by_role('button',name='Remove image 1').click()
  send('/image Generate a new realistic photo of a garden without using the attached photo')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(1)
  assert len(posts)==1 and posts[0]['references']==[]
  # Existing recent photo must not be reintroduced when new creation excludes it.
  send('Generate a new realistic photo of a lake, do not use the previous image')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(2)
  assert len(posts)==2 and posts[1]['references']==[]
  attach(2);blocked('Merge these two photos but do not send the attached photos',2)
  page.evaluate('resetImageRefs35()');attach()
  # Explicit local processing stays local if the instruction only prohibits upload.
  send('Remove background without uploading the attached photo')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(3)
  assert len(posts)==2
  # Ordinary positive edit still works and sends the deliberately selected reference.
  attach();assert not page.evaluate("imageIntent35('Change this photo to blue, no references to logo brands').noReference207")
  send('Change this photo to blue')
  assert len(posts)==3 and len(posts[2]['references'])==1
  send('Generate 4 separate photos')
  expect(page.locator('#status')).to_contain_text('Nox read this as 4 outputs');assert len(posts)==3
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS explicit no-use/no-upload guard, draft preserved, new generation no refs, local operation stays local, normal positive edit unchanged')
  page.close()
 b.close()
