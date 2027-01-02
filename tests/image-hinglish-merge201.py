"""Explicit shared-scene Hinglish requests require exactly selected source photos."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 f=BytesIO();Image.new('RGB',(32,48),color).save(f,format='PNG');return f.getvalue()
prompts=[
 'In dono photos ko side by side ek hi photo mein bana do',
 'Dono photos ko ek real photo mein mila do',
 'In dono images ko ek realistic photo me jod do, same light rakho',
 'Dono photo ko same frame mein laga do, collage mat banao',
 'Put both photos together into one realistic scene, side by side',
 'दोनों फोटो को एक ही फोटो में मिला दो'
]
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
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'201'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q');upload=page.locator('#file')
  def intent(s):
   return page.evaluate('s=>imageIntent35(s)',s)
  def send(s):
   q.fill(s);q.press('Enter');page.wait_for_function('!busy')
  def attach(n=2):
   upload.set_input_files([{'name':name+'.png','mimeType':'image/png','buffer':png(color)} for name,color in [('orange','orange'),('blue','blue')][:n]])
   expect(page.locator('#imageRefs35 img')).to_have_count(n)
  for wording in prompts:
   req=intent(wording);assert req and req['op']=='merge' and req['count']==1,(wording,req)
  for wording in ['Generate two photos of one scene','Make a realistic photo of two mugs side by side','Create one realistic image with two people','Do alag photos banao']:
   req=intent(wording);assert req and req['op']=='create',(wording,req)
  assert intent('Explain how to merge two photos into one scene') is None
  send(prompts[0]);expect(page.locator('#status')).to_contain_text('Attach at least two exact photos');expect(q).to_have_value(prompts[0]);assert not posts
  attach(1);send(prompts[1]);expect(page.locator('#status')).to_contain_text('Attach at least two exact photos');expect(q).to_have_value(prompts[1]);assert not posts
  page.evaluate("resetImageRefs35()");attach()
  for wording in prompts:
   req=intent(wording);assert req and req['op']=='merge' and req['count']==1,(wording,req)
  assert intent('Dono photos ko ek collage mein bana do')['op']=='collage'
  assert intent('Dono photos ko blue kar do')['op']=='edit'
  send(prompts[0]);expect(page.locator('#thread').get_by_text('AI-generated · FLUX.2 Klein')).to_be_visible()
  assert len(posts)==1 and len(posts[0]['references'])==2 and posts[0]['prompt'].startswith('Blend the reference images')
  colors=[Image.open(BytesIO(base64.b64decode(x))).getpixel((0,0)) for x in posts[0]['references']]
  assert colors[0][0]>230 and colors[0][1]>100 and colors[1][2]>230
  attach();send(prompts[1]);expect(page.locator('#thread').get_by_text('AI-generated · FLUX.2 Klein')).to_have_count(2)
  assert len(posts)==2 and posts[0]['references']==posts[1]['references']
  attach();send('Dono photos ko ek collage mein bana do');expect(page.locator('#thread').get_by_text('Local collage · no AI request')).to_be_visible();assert len(posts)==2
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS Hinglish both-photo/single-scene wording routes exact two refs to one AI output; missing ref guard, no accidental create; explicit collage remains local')
  page.close()
 b.close()
