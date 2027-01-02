"""Gallery renders bounded local thumbnails, preserving originals for all actions."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO(); Image.new('RGB',(2400,1600),'royalblue').save(buf,format='JPEG',quality=91); original=buf.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,limit in ((390,384),(1280,512)):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  posts=[]; errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    name=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if name=='api/chat':
     if r.request.method=='POST':posts.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'198'})
    f=root/name
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Synthetic'}")
  page.goto('https://nox.devs.surf/')
  page.evaluate("""async bytes=>{
   const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0')
   const photo=new Blob([new Uint8Array(bytes)],{type:'image/jpeg'})
   chats=Array.from({length:6},(_,i)=>[{role:'user',content:'Photo '+(i+1),title:'Photo '+(i+1),chatId:'fixture'+i},{role:'assistant',content:'Fixture',imageId:id(i+1)}])
   chats.push([{role:'user',content:'Corrupt photo',title:'Corrupt photo',chatId:'bad'},{role:'assistant',content:'Fixture',imageId:id(7)}])
   for(let i=1;i<=6;i++)await imagePut32(id(i),photo)
   await imagePut32(id(7),new Blob(['not a jpeg'],{type:'image/jpeg'}))
   persist();buttons();openChat([])
   window.decodePeak198=0;window.decodeLive198=0;
   const real=decodePhoto187;
   decodePhoto187=async b=>{decodeLive198++;decodePeak198=Math.max(decodePeak198,decodeLive198);try{return await real(b)}finally{decodeLive198--}}
  }""",list(original))
  page.evaluate('NoxImageGallery118.open()')
  g=page.locator('#imageGallery118');expect(g).to_be_visible()
  g.get_by_role('searchbox').fill('Photo 1');expect(g.locator('img')).to_have_count(1)
  page.wait_for_function("(limit)=>document.querySelector('#imageGallery118 img')?.naturalWidth===limit",arg=limit)
  assert page.locator('#imageGallery118 img').evaluate("i=>i.naturalHeight") in (256,341)
  g.get_by_role('button',name='View generated image').click()
  page.wait_for_function("document.querySelector('#imageGalleryView118 img').naturalWidth===2400")
  assert page.locator('#imageGalleryView118 img').evaluate("i=>i.naturalHeight")==1600
  page.get_by_role('button',name='Close preview').click()
  with page.expect_download() as d:g.get_by_role('button',name='Download',exact=True).click()
  assert d.value.suggested_filename.endswith('.jpg') and Path(d.value.path()).read_bytes()==original
  g.get_by_role('button',name='Use as reference').click();expect(g).not_to_be_visible()
  assert page.evaluate("async()=>Array.from(new Uint8Array(await imageRefs35[0].blob.arrayBuffer()))")==list(original)
  page.evaluate("resetImageRefs35();NoxImageGallery118.open()")
  g.get_by_role('searchbox').fill('Corrupt photo')
  expect(g).to_contain_text('Image preview unavailable');expect(g.get_by_role('button',name='Use as reference')).to_have_count(0)
  with page.expect_download() as d:g.get_by_role('button',name='Download original').click()
  assert Path(d.value.path()).read_bytes()==b'not a jpeg'
  g.get_by_role('searchbox').fill('Photo 2')
  expect(g.locator('img')).to_have_count(1)
  page.wait_for_function("(limit)=>document.querySelector('#imageGallery118 img')?.naturalWidth===limit",arg=limit)
  g.get_by_role('button',name='Close',exact=True).click()
  page.evaluate('NoxImageGallery118.open()');g.get_by_role('searchbox').fill('Photo 3')
  expect(g.locator('img')).to_have_count(1)
  assert page.evaluate('decodePeak198')<=2
  assert not posts and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS bounded thumbnail',limit,'original full view, exact download/reference, corrupt recovery, filter/close, no provider requests')
  page.close()
 browser.close()
