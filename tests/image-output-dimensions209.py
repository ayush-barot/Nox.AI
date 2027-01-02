"""Display actual image dimensions and a truthful mismatch note, never auto-resize provider output."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
def raster(w,h,color):
 out=BytesIO();Image.new('RGB',(w,h),color).save(out,format='PNG');return out.getvalue()
portrait=raster(768,1024,'green');square=raster(512,512,'blue');tall=raster(576,1024,'red');landscape=raster(1024,768,'orange')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True);posts=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      assert r.request.headers.get('x-nox-session-action')=='image'
      posts.append(r.request.post_data_json);response=[portrait,square,tall,landscape][len(posts)-1]
      return r.fulfill(content_type='image/png',body=response)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'209'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  def send(s):
   q.fill(s);q.press('Enter');page.wait_for_function('!busy')
  send('/image Generate a 9:16 photo of a vase')
  dims=page.locator('#thread .imageDetails209')
  expect(dims.last).to_have_text('768 × 1024 · 3:4 · Requested 9:16; returned aspect kept.')
  assert len(posts)==1 and posts[0]['aspect']=='tall'
  # Verify original provider bytes retained, not silently cropped or regenerated.
  actual=page.evaluate("async()=>Array.from(new Uint8Array(await (await imageGet32(active.at(-1).imageId)).arrayBuffer()))")
  assert actual==list(portrait)
  send('/image Generate a 1:1 square photo of a bowl');expect(dims.last).to_have_text('512 × 512 · 1:1');assert len(posts)==2
  send('/image Generate 2 separate 9:16 photos of two cups')
  expect(dims.nth(2)).to_have_text('576 × 1024 · 9:16');expect(dims.nth(3)).to_have_text('1024 × 768 · 4:3 · Requested 9:16; returned aspect kept.')
  assert len(posts)==4
  assert page.evaluate('active.at(-1).imageRequestedAspect209')=='tall'
  page.reload();expect(dims.nth(3)).to_have_text('1024 × 768 · 4:3 · Requested 9:16; returned aspect kept.')
  assert len(posts)==4
  # Older saved output still shows actual file dimensions with no unsupported requested-size claim.
  page.evaluate("async bytes=>{const id='00000000-0000-4000-8000-000000000209';await imagePut32(id,new Blob([new Uint8Array(bytes)],{type:'image/png'}));active.push({role:'user',content:'Legacy fixture'},{role:'assistant',content:'Earlier result',imageId:id});persist();render()}",list(square))
  expect(dims.last).to_have_text('512 × 512 · 1:1')
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS actual requested vs returned aspect, mixed batch, original bytes retained, reload, legacy actual dimensions, no automatic retries')
  page.close()
 b.close()
