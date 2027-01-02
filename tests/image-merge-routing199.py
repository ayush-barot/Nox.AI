"""Regression from actual mobile preview: merge composition is not a local collage."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 f=BytesIO();Image.new('RGB',(32,48),color).save(f,format='PNG');return f.getvalue()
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
      posts.append(r.request.post_data_json);return r.fulfill(content_type='image/png',body=png('purple'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'199'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q');upload=page.locator('#file')
  def attach():
   upload.set_input_files([{'name':name+'.png','mimeType':'image/png','buffer':png(color)} for name,color in [('orange','orange'),('blue','blue')]])
   expect(page.locator('#imageRefs35 img')).to_have_count(2)
  def send(prompt):
   q.fill(prompt);q.press('Enter');page.wait_for_function('!busy')
  def intent(prompt):
   return page.evaluate('s=>imageIntent35(s)',prompt)
  exact='/image merge these two photos into one realistic product photograph of both ceramic mugs side by side on a pale tabletop, one cobalt blue and one orange terracotta, soft daylight, no text. Fictional V196 QA.'
  assert intent(exact)['op']=='merge' and intent(exact)['count']==1
  attach()
  for prompt in [exact,'Merge these two photos into one scene, remove the background and replace it with a studio backdrop','Merge both images into one realistic photo, not a collage','Combine two photos into 3 variations of a side by side product scene']:
   assert intent(prompt)['op']=='merge',(prompt,intent(prompt))
  for prompt in ['Merge these two photos into a collage','Make a contact sheet','Put the two images side by side']:
   assert intent(prompt)['op']=='collage',(prompt,intent(prompt))
  send(exact);expect(page.locator('#thread').get_by_text('AI-generated · FLUX.2 Klein',exact=True)).to_be_visible()
  assert len(posts)==1 and len(posts[0]['references'])==2 and posts[0]['prompt'].startswith('Blend the reference images')
  rgb=[Image.open(BytesIO(base64.b64decode(ref))).getpixel((1,1)) for ref in posts[0]['references']]
  assert rgb[0][0]>230 and rgb[0][1]>100 and rgb[1][2]>230
  attach();send('/image merge these two photos into a collage')
  expect(page.locator('#thread').get_by_text('Local collage · no AI request',exact=True)).to_be_visible()
  assert len(posts)==1
  page.wait_for_function("document.querySelectorAll('#thread img[alt=\"Image result\"]').length===2")
  assert page.locator('#thread').get_by_role('img',name='Image result').last.evaluate('i=>i.naturalWidth')==1024
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact live-reproduced prompt routes one AI request with two refs; local collage remains local and labeled')
  page.close()
 b.close()
