"""Numbered single input, exact prompt budget and missing input protections."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 b=BytesIO();Image.new('RGB',(32,48),color).save(b,format='PNG');return b.getvalue()
def ref_rgb(post):return Image.open(BytesIO(base64.b64decode(post['references'][0]))).getpixel((8,8))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      return r.fulfill(content_type='image/png',body=png('blue'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'188'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  enable="cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)"
  page.evaluate(enable)
  q=page.locator('#q')
  def send(s):q.fill(s);q.press('Enter');page.wait_for_function('!busy')
  file=page.locator('#file')
  file.set_input_files({'name':'red.png','mimeType':'image/png','buffer':png('red')})
  expect(page.locator('#imageRefs35 img')).to_have_count(1)
  wrong='/image edit the second photo to warm orange';send(wrong)
  expect(page.locator('#status')).to_contain_text('That numbered image is unavailable')
  expect(q).to_have_value(wrong);expect(page.locator('#imageRefs35 img')).to_have_count(1);assert not posts
  file.set_input_files([{'name':'red.png','mimeType':'image/png','buffer':png('red')},{'name':'green.png','mimeType':'image/png','buffer':png('lime')}])
  expect(page.locator('#imageRefs35 img')).to_have_count(2)
  # Verify exact budget before sending and one selected input rather than both.
  start='Edit the second photo: ';tail=' Preserve the shape 🟦';limit=page.evaluate("imagePromptBudget179({op:'edit',aspect:'match',referenceOrdinal:2,prompt:'x'}).limit")
  raw=start+'x'*(limit-len(start)-len(tail.encode('utf-16-le'))//2)+tail
  send('/image '+raw+'x');expect(page.locator('#status')).to_contain_text('Description is too long');expect(q).to_have_value('/image '+raw+'x');assert not posts
  send('/image '+raw);expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(1)
  assert len(posts)==1 and len(posts[0]['references'])==1 and ref_rgb(posts[0])[1]>230
  assert posts[0]['prompt'].startswith('One selected reference is supplied.') and posts[0]['prompt'].endswith(raw) and len(posts[0]['prompt'].encode('utf-16-le'))//2==2048
  # A multi-photo history with one missing byte record cannot silently send a reduced set.
  page.evaluate("""()=>{const id=active.at(-1).imageId;active.at(-1).imageIds=[id,'00000000-0000-4000-8000-000000000188'];persist();render()}""")
  missing='/image create variations of the previous image';send(missing)
  expect(page.locator('#thread')).to_contain_text('A selected original photo is missing on this device')
  expect(q).to_have_value(missing);assert len(posts)==1
  # Reset with 2 explicit references, stop after one completed output, then resume only slot 3.
  file.set_input_files([{'name':'red.png','mimeType':'image/png','buffer':png('red')},{'name':'green.png','mimeType':'image/png','buffer':png('lime')}])
  expect(page.locator('#imageRefs35 img')).to_have_count(2)
  page.evaluate("""()=>{const real=window.fetch;window.fetch188=real;window.count188=0;window.fetch=(url,opts)=>{if(opts?.headers?.['x-nox-session-action']==='image'&&++window.count188===2){window.pending188=true;return new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}return real(url,opts)}}""")
  q.fill('/image edit the second photo into 3 variations');q.press('Enter');page.wait_for_function('window.pending188===true');page.locator('#stop').click()
  resume=page.get_by_role('button',name='Generate 1 unattempted image',exact=True);expect(resume).to_be_visible();page.wait_for_function('!busy')
  assert page.evaluate('active.at(-1).imageResume174.ordinalContext188===true')
  page.evaluate('()=>{window.fetch=window.fetch188;return true}');resume.click()
  page.wait_for_function("active.at(-2)?.content==='Continue 1 previously unattempted image from the stopped batch' && !busy");assert len(posts)==3 and posts[1]==posts[2] and posts[2]['prompt'].startswith('One selected reference is supplied.')
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS mismatched ordinal rejected, exact one reference budget, missing references block, identical continuation payload')
  page.close()
 b.close()
