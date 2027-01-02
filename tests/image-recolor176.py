"""Deterministic local color replacement with source sampling and optional region; no provider."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
img=Image.new('RGB',(120,80),'gray')
for y in range(80):
 for x in range(120):
  if y<40 and x<48:img.putpixel((x,y),(220,40,40) if y<20 else (110,20,20))
  if y<40 and x>=72:img.putpixel((x,y),(220,40,40))
  if y>=40:img.putpixel((x,y),(30,160,80))
buf=BytesIO();img.save(buf,format='PNG');original=buf.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  ctx=browser.new_context(viewport={'width':width,'height':844},has_touch=width<700,is_mobile=width<700,service_workers='block',accept_downloads=True)
  page=ctx.new_page();posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':posts.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'176'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/');page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#file').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':original});ref=page.locator('#imageRefs35 img');expect(ref).to_be_visible();ref.click()
  d=page.locator('#editor36');expect(d.locator('canvas')).to_be_visible();d.get_by_text('Replace matching hue (local)',exact=True).click()
  d.get_by_label('Target hue',exact=True).fill('#2454d8');d.get_by_role('button',name='Sample source color').click()
  cv=d.locator('canvas');cv.scroll_into_view_if_needed();rect=cv.bounding_box();x=rect['x']+rect['width']*.2;y=rect['y']+rect['height']*.12
  if width<700:page.touchscreen.tap(x,y)
  else:page.mouse.click(x,y)
  expect(d.get_by_label('Source color',exact=True)).to_have_value('#dc2828');expect(d.get_by_label('Enable hue replacement')).to_be_checked()
  d.get_by_role('button',name='Select recolor region').click();cv.scroll_into_view_if_needed();r=cv.bounding_box();x1=r['x']+r['width']*.025;y1=r['y']+r['height']*.025;x2=r['x']+r['width']*.48;y2=r['y']+r['height']*.48
  if width<700:
   cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y1}]})
   for i in range(1,6):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*i/5,'y':y1+(y2-y1)*i/5}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:page.mouse.move(x1,y1);page.mouse.down();page.mouse.move(x2,y2,steps=5);page.mouse.up()
  expect(d.get_by_text('Hue replacement on · selected rectangle · preview before saving.',exact=True)).to_be_visible()
  def download():
   with page.expect_download() as dl:d.get_by_role('button',name='Save copy').click()
   return Image.open(dl.value.path()).convert('RGB')
  out=download();a=out.getpixel((20,10));dark=out.getpixel((20,30));assert a[2]>180 and a[0]<85 and dark[2]>80 and dark[0]<60,(a,dark)
  assert out.getpixel((90,10))==img.getpixel((90,10)) and out.getpixel((60,20))==img.getpixel((60,20)) and out.getpixel((20,65))==img.getpixel((20,65))
  # Rotation transforms the same source region, not the unrelated red block.
  d.get_by_role('button',name='Rotate 90°').click();rot=download();assert rot.size==(80,120) and rot.getpixel((69,20))[2]>180 and rot.getpixel((69,90))==img.getpixel((90,10))
  d.get_by_role('button',name='Reset',exact=True).click();out=download();assert out.tobytes()==img.tobytes()
  # Explicit no-op states: red to white, gray to blue and same hue.
  target=d.get_by_label('Target hue',exact=True);source=d.get_by_label('Source color',exact=True)
  d.get_by_label('Enable hue replacement').check();target.fill('#ffffff')
  expect(d.get_by_text('No hue change: choose a saturated target hue.',exact=False)).to_be_visible();assert download().tobytes()==img.tobytes()
  target.fill('#2454d8');source.fill('#777777')
  expect(d.get_by_text('No hue change: choose a saturated source color.',exact=False)).to_be_visible();assert download().tobytes()==img.tobytes()
  source.fill('#ff0000');target.fill('#aa0000')
  expect(d.get_by_text('No hue change: source and target have the same hue.',exact=False)).to_be_visible();assert download().tobytes()==img.tobytes()
  d.get_by_role('button',name='Cancel').click();assert page.evaluate("""async()=>{const c=await bitmap35(imageRefs35[0].blob);return Array.from(c.getContext('2d').getImageData(20,10,1,1).data)}""")==[220,40,40,255]
  assert not posts and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS sample + selected region red to blue, neutral/other pixels unchanged, shading and rotation, reset/original bytes, no provider')
  ctx.close()
 browser.close()
