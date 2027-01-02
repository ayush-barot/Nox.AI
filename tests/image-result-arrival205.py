"""Saved photo placeholders reserve space and new result follows only when reader is pinned."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
out=BytesIO();Image.new('RGB',(576,1024),'royalblue').save(out,format='PNG');png=out.getvalue()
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
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'205'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  # Long synthetic history gives the reader a genuine earlier scroll position.
  page.evaluate("""()=>{active=Array.from({length:12},(_,i)=>[{role:'user',content:'Earlier message '+i},{role:'assistant',content:('Fictional history text '+i+' ').repeat(15)}]).flat();chats=[active];persist();render();const get=imageGet32;window.delayedImageGets205=[];imageGet32=async id=>{await new Promise(resolve=>{delayedImageGets205.push(resolve)});return get(id)} }""")
  q=page.locator('#q');pane=page.locator('article')
  q.fill('/image generate a tall portrait of a blue bicycle');q.press('Enter')
  page.wait_for_function('!busy&&delayedImageGets205.length>0')
  placeholder=page.locator('#thread .imageLoading205').last
  expect(placeholder).to_be_visible();assert placeholder.evaluate("e=>e.style.aspectRatio")=='576 / 1024'
  placeholder_height=placeholder.evaluate('e=>e.getBoundingClientRect().height')
  page.evaluate("while(delayedImageGets205.length)delayedImageGets205.shift()()")
  im=page.locator('#thread').get_by_role('img',name='Image result').last;expect(im).to_be_visible()
  page.wait_for_function("document.querySelector('#thread .img32-result')?.complete&&document.querySelector('#thread .img32-result')?.naturalHeight===1024")
  page.wait_for_function("(()=>{const p=document.querySelector('article');return p.scrollHeight-p.scrollTop-p.clientHeight<=4})()")
  assert im.evaluate('e=>e.naturalWidth')==576
  actual_height=im.evaluate('e=>e.clientHeight')
  assert abs(actual_height-placeholder_height)<=2,(actual_height,placeholder_height)
  assert actual_height<=(480 if width==390 else 640)
  assert page.evaluate('active.at(-1).imageSizes205')==[[576,1024]]
  # Full photo resolution is still available in the full screen viewer.
  im.click();expect(page.get_by_role('dialog',name='Full screen image')).to_be_visible()
  viewer=page.locator('#viewer38').get_by_role('img',name='Image result')
  assert viewer.evaluate('e=>e.naturalHeight')==1024
  page.get_by_role('button',name='Close image',exact=True).click()
  # Delay the second request so the reader moves up before completion.
  page.evaluate("""()=>{const real=window.fetch;window.fetch=(url,op)=>{if(op?.headers?.['x-nox-session-action']==='image'){window.waitingImage205=true;return new Promise(resolve=>window.releaseImage205=()=>resolve(real(url,op)))}return real(url,op)}}""")
  q.fill('/image generate a new tall photo of a mug');q.press('Enter');page.wait_for_function('window.waitingImage205===true')
  pane.evaluate("e=>{e.scrollTop=0;e.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true}))}")
  page.evaluate('releaseImage205()');page.wait_for_function('!busy&&delayedImageGets205.length>0')
  # Release old and new queued image bytes; no new arrival should force scroll.
  page.evaluate("while(delayedImageGets205.length)delayedImageGets205.shift()()")
  page.wait_for_function('delayedImageGets205.length===0')
  expect(page.locator('#thread .img32-result')).to_have_count(2)
  page.wait_for_function("Array.from(document.querySelectorAll('#thread .img32-result')).every(i=>i.complete&&i.naturalHeight===1024)")
  assert pane.evaluate('e=>e.scrollTop')<30
  assert len(posts)==2
  page.reload();page.wait_for_function("Array.from(document.querySelectorAll('#thread .img32-result')).length===2")
  assert page.evaluate('active.at(-1).imageSizes205')==[[576,1024]]
  # Corrupt existing bytes are not silently deleted or mislabeled as provider
  # failure. A local recovery/download action remains available.
  page.evaluate("""async()=>{const id='00000000-0000-4000-8000-000000000205';await imagePut32(id,new Blob(['broken fixture'],{type:'image/jpeg'}));active.push({role:'user',content:'Saved corrupt fixture'},{role:'assistant',content:'Saved fixture',imageId:id});persist();render()}""")
  expect(page.locator('#thread')).to_contain_text('Saved photo could not be decoded here. Download original if needed.')
  assert page.locator('#thread .imageCard37').last.get_by_role('button',name='Download',exact=True).count()==1
  assert page.evaluate("async()=>await (await imageGet32('00000000-0000-4000-8000-000000000205')).text()")=='broken fixture'
  assert len(posts)==2 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS immediate exact-size saved-photo placeholders, stable complete portrait previews, full-size viewer, follow fresh latest only, respect scrolled-up reader, reload')
  page.close()
 b.close()
