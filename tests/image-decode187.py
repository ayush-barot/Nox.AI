"""Browser-native image fallback when ImageBitmap is missing; no real provider calls."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,base64
root=Path(__file__).resolve().parents[1]/'dist'
def png(w,h,color):
 with BytesIO() as f:
  Image.new('RGB',(w,h),color).save(f,format='PNG')
  return f.getvalue()
source=png(360,640,'red');result=png(90,160,'blue')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      if len(posts)==2:return r.fulfill(content_type='image/png',body=b'not an image')
      return r.fulfill(content_type='image/png',body=result)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'187'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true);window.createImageBitmap=undefined")
  # Direct fallback cleanup for valid and corrupt bytes.
  cleanup=page.evaluate("""async bytes=>{const originalCreate=URL.createObjectURL,originalRevoke=URL.revokeObjectURL,created=[],revoked=[];URL.createObjectURL=b=>{const url=originalCreate.call(URL,b);created.push(url);return url};URL.revokeObjectURL=u=>{revoked.push(u);return originalRevoke.call(URL,u)};try{const pic=await decodePhoto187(new Blob([new Uint8Array(bytes)],{type:'image/png'}));const dim=[pic.width,pic.height];pic.close();let invalid=false;try{await decodePhoto187(new Blob(['invalid'],{type:'image/png'}))}catch{invalid=true}return {dim,invalid,created:created.length,all:created.every(u=>revoked.includes(u))}}finally{URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke}}""",list(source))
  assert cleanup=={'dim':[360,640],'invalid':True,'created':2,'all':True},cleanup
  q=page.locator('#q');q.fill('Keep draft')
  page.locator('#file').set_input_files({'name':'reference.png','mimeType':'image/png','buffer':source})
  expect(page.locator('#imageRefs35 img')).to_be_visible()
  assert page.evaluate("imageRefs35[0].blob.size")==len(source)
  expect(q).to_have_value('Keep draft')
  q.fill('/image edit this photo background to blue');q.press('Enter')
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_be_visible();page.wait_for_function('!busy')
  assert len(posts)==1 and posts[0]['aspect']=='tall' and len(posts[0]['references'])==1
  assert Image.open(BytesIO(base64.b64decode(posts[0]['references'][0]))).size==(279,496)
  assert page.evaluate("""async bytes=>Array.from(new Uint8Array(await (await imageGet32(active.at(-1).imageId)).arrayBuffer())).every((v,i)=>v===bytes[i])""",list(result))
  page.locator('.imageCard37').last.locator('button[aria-label="More image options"]').click(force=True)
  page.get_by_role('button',name='Compare with input').click()
  cmp=page.locator('#imageGalleryCompare117');expect(cmp).to_be_visible();expect(cmp).to_contain_text('Input reference');expect(cmp).to_contain_text('Returned image')
  cmp.get_by_role('button',name='Close comparison').click()
  q.fill('/image generate a new photo of a red cup');q.press('Enter')
  page.wait_for_function('!busy');expect(q).to_have_value('/image generate a new photo of a red cup')
  diag=page.locator('#thread .photoDiagnostic172').last;expect(diag).to_be_visible();diag.locator('summary').click()
  assert 'Reason: invalid-output' in diag.get_by_role('textbox').input_value()
  assert len(posts)==2 and page.evaluate('active.filter(m=>m.role==="assistant"&&m.imageId).length')==1
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS no ImageBitmap: attach, exact edit bytes/ratio, output validation, gallery comparison, invalid result not saved, local URL cleanup')
  page.close()
 b.close()
