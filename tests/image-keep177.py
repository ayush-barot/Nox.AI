"""Persist a local adjusted duplicate into its exact original chat and gallery."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO();Image.new('RGB',(40,40),'#dc2828').save(buf,format='PNG');source=buf.getvalue()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':posts.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'177'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("""async bytes=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const id='00000000-0000-4000-8000-000000000177';const img=new Blob([new Uint8Array(bytes)],{type:'image/png'});await imagePut32(id,img);const c=[{role:'user',content:'Fixture photo',chatId:'photo177',title:'Fixture photo'},{role:'assistant',content:'Fixture',imageId:id}];chats=[c];persist();openChat(c)}""",list(source))
  page.locator('#q').fill('Keep unsent draft');page.evaluate('persist()')
  def adjust():
   page.locator('.imageCard37').first.locator('button[aria-label="More image options"]').click(force=True)
   page.get_by_role('button',name='Adjust',exact=True).click()
   d=page.locator('#editor36');expect(d.locator('canvas')).to_be_visible()
   d.get_by_text('Replace matching hue (local)',exact=True).click()
   d.get_by_label('Enable hue replacement').check()
   return d
  d=adjust()
  d.get_by_role('button',name='Keep copy in chat').click()
  expect(d).not_to_be_visible();expect(page.locator('#thread')).to_contain_text('Adjusted locally · original kept · no AI request');expect(page.locator('#q')).to_have_value('Keep unsent draft')
  assert page.evaluate("active.length")==4
  assert page.evaluate("""async()=>{const out=await imageGet32(active[3].imageId),c=await bitmap35(out),a=c.getContext('2d').getImageData(1,1,1,1).data;return out.type==='image/png'&&a[2]>180&&a[0]<80}""")
  assert page.evaluate("""async()=>Array.from(new Uint8Array(await (await imageGet32(active[1].imageId)).arrayBuffer()))""")==list(source)
  page.evaluate('NoxImageGallery118.open()');gallery=page.locator('#imageGallery118')
  gallery.get_by_role('combobox').select_option('Adjusted');expect(gallery.get_by_role('status')).to_contain_text('1 saved image');expect(gallery.get_by_role('button',name='View adjusted image')).to_be_visible()
  gallery.get_by_role('button',name='Close',exact=True).click()
  page.reload();expect(page.locator('#thread')).to_contain_text('Adjusted locally · original kept · no AI request')
  assert page.evaluate('active.length')==4
  result=page.locator('.imageCard37').last
  result.locator('button[aria-label="More image options"]').click(force=True)
  page.get_by_role('button',name='Compare with input').click()
  cmp=page.locator('#imageGalleryCompare117');expect(cmp).to_be_visible()
  expect(cmp).to_contain_text('Input reference');expect(cmp).to_contain_text('Local adjusted copy')
  page.wait_for_function("Array.from(document.querySelectorAll('.galleryCompareGrid117 img')).every(x=>x.naturalWidth===40)")
  assert page.evaluate("Math.abs(document.querySelectorAll('.galleryCompareGrid117 img')[0].getBoundingClientRect().top-document.querySelectorAll('.galleryCompareGrid117 img')[1].getBoundingClientRect().top)")<1
  cmp.get_by_role('button',name='Before / after slider').click();expect(cmp.locator('.galleryWipe117')).to_be_visible()
  cmp.get_by_role('button',name='Close comparison').click()
  # Original unreferenced generation must not offer direct comparison.
  page.locator('.imageCard37').first.locator('button[aria-label="More image options"]').click(force=True)
  assert page.get_by_role('button',name='Compare with input').count()==0
  page.locator('.imageCard37').first.locator('button[aria-label="More image options"]').click(force=True)
  # Multiple distinct inputs never guess an original.
  page.evaluate("active[2].imageRefs.push('00000000-0000-4000-8000-000000000178');render()")
  page.locator('.imageCard37').last.locator('button[aria-label="More image options"]').click(force=True)
  assert page.get_by_role('button',name='Compare with input').count()==0
  page.evaluate("active[2].imageRefs.pop();persist();render()")
  d=adjust();page.evaluate("localStorage[ns+'nox']=localStorage[ns+'nox']+' '")
  d.get_by_role('button',name='Keep copy in chat').click();expect(d).to_contain_text('Saved chats changed in another tab');assert page.evaluate('active.length')==4
  d.get_by_role('button',name='Cancel').click();page.evaluate('persist();openChat([],false,{temporary:true})');page.locator('#file').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':source})
  page.locator('#imageRefs35 img').click();expect(page.locator('#editor36')).to_be_visible();assert page.get_by_role('button',name='Keep copy in chat').count()==0
  assert not posts and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS separate saved PNG + original bytes + draft + Adjusted gallery filter + reload + changed-chat guard + no temporary persistence/provider')
  page.close()
 b.close()
