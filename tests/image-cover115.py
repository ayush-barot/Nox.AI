"""Opaque local photo covers, source-space transforms, undo and PNG/AI attachment safety."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
img=Image.new('RGBA',(120,80))
for y in range(80):
 for x in range(120):img.putpixel((x,y),(220,50,30,255) if x<60 and y<40 else (30,190,80,255) if x>=60 and y<40 else (25,70,220,255) if x<60 else (250,220,30,255))
buf=BytesIO();img.save(buf,format='PNG');original=buf.getvalue()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  ctx=b.new_context(viewport={'width':width,'height':844},has_touch=width<700,is_mobile=width<700,service_workers='block',accept_downloads=True)
  page=ctx.new_page();requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':requests.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'108'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#file').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':original})
  ref=page.locator('#imageRefs35 img');expect(ref).to_be_visible()
  ref.click();d=page.locator('#editor36');expect(d).to_be_visible()
  expect(d.locator('canvas')).to_be_visible()
  if width<700:
   rect=d.bounding_box();assert abs(rect['height']-844)<3 and abs(rect['width']-390)<3,rect
  d.get_by_text('Precise cover rectangle',exact=False).click()
  assert d.get_by_label('Left %',exact=True).evaluate('(e)=>getComputedStyle(e).color')=='rgb(242, 244, 250)'
  assert d.get_by_label('Left %',exact=True).evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(37, 42, 52)'
  for k,v in [('Left %','20'),('Top %','20'),('Width %','20'),('Height %','30')]:d.get_by_label(k,exact=True).fill(v)
  d.get_by_label('Width %',exact=True).fill('95');d.get_by_role('button',name='Add exact cover').click()
  expect(d.locator('small[role=status]')).to_contain_text('entirely inside')
  d.get_by_label('Width %',exact=True).fill('20');d.get_by_role('button',name='Add exact cover').click()
  expect(d.locator('small[role=status]')).to_contain_text('1 opaque cover')
  d.get_by_role('button',name='View photo').click()
  assert page.evaluate("document.activeElement.getAttribute('aria-label')")=='Adjusted photo preview'
  def download():
   with page.expect_download() as dl:d.get_by_role('button',name='Save copy').click()
   return Image.open(dl.value.path()).convert('RGBA')
  out=download();assert out.size==(120,80) and out.getpixel((30,30))==(0,0,0,255) and out.getpixel((10,10))==img.getpixel((10,10))
  # Toggle white cover and drag over lower right. Actual pointer input.
  d.get_by_label('Cover color').select_option('white');d.get_by_role('button',name='Cover area').click()
  cv=d.locator('canvas');cv.scroll_into_view_if_needed();rect=cv.bounding_box()
  x1=rect['x']+rect['width']*.65;y1=rect['y']+rect['height']*.65
  x2=rect['x']+rect['width']*.9;y2=rect['y']+rect['height']*.9
  if width<700:
   cdp=ctx.new_cdp_session(page)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y1}]})
   for i in range(1,6):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*i/5,'y':y1+(y2-y1)*i/5}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:
   page.mouse.move(x1,y1);page.mouse.down();page.mouse.move(x2,y2,steps=5);page.mouse.up()
  expect(d.locator('small[role=status]')).to_contain_text('2 opaque cover')
  out=download();assert out.getpixel((90,60))==(255,255,255,255) and out.getpixel((30,30))==(0,0,0,255)
  d.get_by_role('button',name='Undo cover').click();out=download();assert out.getpixel((90,60))==img.getpixel((90,60))
  d.get_by_label('Center crop').select_option('1');out=download();assert out.size==(80,80) and out.getpixel((10,30))==(0,0,0,255)
  d.get_by_label('Center crop').select_option('0')
  d.get_by_role('button',name='Rotate 90°').click();d.get_by_role('button',name='Flip',exact=True).click()
  out=download();assert out.size==(80,120) and out.getpixel((30,30))==(0,0,0,255)
  d.get_by_role('button',name='Reset',exact=True).click()
  out=download();assert out.tobytes()==img.tobytes()
  # Eraser remains separate and undo works.
  d.get_by_role('button',name='Erase area').click();cv.scroll_into_view_if_needed();r=cv.bounding_box()
  page.mouse.move(r['x']+r['width']*.5,r['y']+r['height']*.5);page.mouse.down();page.mouse.move(r['x']+r['width']*.58,r['y']+r['height']*.5,steps=4);page.mouse.up()
  out=download();assert out.getpixel((65,40))[3]<255
  d.get_by_role('button',name='Undo erase').click();out=download();assert out.tobytes()==img.tobytes()
  d.get_by_role('button',name='Cancel').click()
  expect(ref).to_be_visible()
  # Cancel/save copies did not overwrite original reference.
  assert page.evaluate("""async()=>{const c=await bitmap35(imageRefs35[0].blob);return Array.from(c.getContext('2d').getImageData(30,30,1,1).data)}""")==list(img.getpixel((30,30)))
  ref.click();d.get_by_text('Precise cover rectangle',exact=False).click()
  for k,v in [('Left %','20'),('Top %','20'),('Width %','20'),('Height %','30')]:d.get_by_label(k,exact=True).fill(v)
  d.get_by_role('button',name='Add exact cover').click();d.get_by_role('button',name='Use for AI edit').click()
  expect(d).to_be_hidden()
  assert page.evaluate("""async()=>{const c=await bitmap35(imageRefs35[0].blob);return Array.from(c.getContext('2d').getImageData(30,30,1,1).data)}""")==[0,0,0,255]
  assert not requests and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS cover exact/drag/undo, opaque pixels, rotate/flip, reset, erase regression, PNG export, original preserved and local AI attachment only')
  ctx.close()
 b.close()
