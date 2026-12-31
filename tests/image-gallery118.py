"""Local Chromium integration: saved image gallery from scoped fixture references."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO();Image.new('RGB',(32,32),'#8e9baf').save(buf,format='PNG');data=list(buf.getvalue())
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
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'111'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Synthetic'}")
  page.goto('https://nox.devs.surf/')
  page.evaluate("""async bytes=>{
   const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0')
   const img=new Blob([new Uint8Array(bytes)],{type:'image/png'})
   const example=(name,fields,project='')=>[{role:'user',content:name,title:name,chatId:name,project},{role:'assistant',content:'Fixture',...fields}]
   chats=[example('Cobalt cube',{imageIds:[id(1),id(2)]},'Design'),example('Attached reference',{imageRefs:[id(1),id(3)]}),example('Cafe website',{sitePhotos75:{0:{id:id(4),source:'Upload'}}},'Cafe'),example('Missing photo',{imageId:id(5)}),...Array.from({length:12},(_,i)=>example('Extra '+i,{imageId:id(i+6)}))]
   persist();localStorage.setItem('biz.nox',JSON.stringify([example('Business only image',{imageId:id(18)})]))
   for(let i=1;i<=18;i++)if(i!==5)await imagePut32(id(i),img)
   buttons();openChat([])
  }""",data)
  # Test mobile Images shortcut as a real UI action; desktop uses sidebar entry.
  if width==390:
   page.evaluate('sidebar(true)')
   page.locator('#tabbar63').get_by_role('button',name='More',exact=True).click()
   page.locator('#more63').get_by_role('button',name='Images',exact=True).click()
  else:
   page.locator('#more21').click()
   page.locator('#fly21').get_by_role('button',name='Saved images').click()
  gallery=page.locator('#imageGallery118');expect(gallery).to_be_visible()
  expect(gallery.get_by_role('status')).to_contain_text('17 saved images · Page 1 of 2')
  assert gallery.locator('.galleryCard118').count()==12
  expect(gallery.get_by_role('button',name='Next')).to_be_enabled()
  gallery.get_by_role('button',name='Next').click();expect(gallery.get_by_role('status')).to_contain_text('Page 2 of 2');assert gallery.locator('.galleryCard118').count()==5
  search=gallery.get_by_role('searchbox');search.fill('design');expect(gallery.get_by_role('status')).to_contain_text('2 saved images');expect(gallery.locator('img')).to_have_count(2)
  expect(gallery.locator('img').first).to_be_visible();gallery.get_by_role('button',name='View generated image').first.click()
  expect(page.locator('#imageGalleryView118 img')).to_be_visible();page.get_by_role('button',name='Close preview').click()
  with page.expect_download() as downloaded:gallery.get_by_role('button',name='Download').first.click()
  assert downloaded.value.suggested_filename.endswith('.png') and Path(downloaded.value.path()).read_bytes()==bytes(data)
  search.fill('Missing photo');expect(gallery).to_contain_text('Image unavailable on this device');assert gallery.get_by_role('button',name='Download').count()==0
  search.fill('Business only');expect(gallery.get_by_role('status')).to_contain_text('No saved images')
  search.fill('');gallery.get_by_role('combobox').select_option('Reference');expect(gallery.get_by_role('status')).to_contain_text('1 saved image')
  gallery.get_by_role('combobox').select_option('Website');expect(gallery.get_by_role('status')).to_contain_text('1 saved image');expect(gallery).to_contain_text('Cafe website')
  gallery.get_by_role('button',name='Close',exact=True).click()
  q=page.locator('#q');q.fill('Keep my unsent draft')
  page.evaluate('NoxImageGallery118.open()');gallery.get_by_role('button',name='Create an image').click();expect(gallery.get_by_role('status')).to_contain_text('current draft or attachments are still open')
  gallery.get_by_role('searchbox').fill('Cobalt cube')
  gallery.get_by_role('button',name='Use as reference').first.click()
  expect(q).to_have_value('Keep my unsent draft');expect(page.locator('#imageRefs35 img')).to_have_count(1)
  page.evaluate('NoxImageGallery118.open()');gallery.get_by_role('searchbox').fill('Cafe website')
  gallery.get_by_role('button',name='Use as reference').click();expect(page.locator('#imageRefs35 img')).to_have_count(2)
  assert not posts
  # Existing attachment guard prevents silent replacement by gallery editor.
  page.evaluate('NoxImageGallery118.open()');gallery.get_by_role('searchbox').fill('Cobalt cube')
  gallery.get_by_role('button',name='Adjust copy').first.click();expect(gallery.get_by_role('status')).to_contain_text('Keep your existing attachments safe')
  gallery.get_by_role('button',name='Close',exact=True).click();page.evaluate('resetImageRefs35()')
  page.evaluate('NoxImageGallery118.open()');gallery.get_by_role('searchbox').fill('Cobalt cube')
  gallery.get_by_role('button',name='Adjust copy').first.click();expect(page.locator('#editor36')).to_be_visible()
  page.locator('#editor36').get_by_role('button',name='Cancel').click();expect(q).to_have_value('Keep my unsent draft')
  page.evaluate('NoxImageGallery118.open()');gallery.get_by_role('searchbox').fill('Cobalt cube');gallery.get_by_role('button',name='Open chat').first.click()
  expect(page.locator('#thread')).to_contain_text('Cobalt cube')
  assert not posts
  page.evaluate('openChat([])');q.fill('');page.evaluate('NoxImageGallery118.open()');gallery.get_by_role('button',name='Create an image').click();expect(q).to_have_value('Create an image of ');assert not posts
  q.fill('');page.evaluate('openChat([],false,{temporary:true});NoxImageGallery118.open()');expect(gallery).not_to_be_visible();expect(page.locator('#status')).to_contain_text('Leave temporary chat')
  # Persistent gallery renders its own photos after reload.
  page.reload();page.evaluate('NoxImageGallery118.open()');expect(gallery.get_by_role('status')).to_contain_text('17 saved images')
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS gallery access, dedup, pages, filters, missing assets, workspace isolation, preview/download, local editor, append reference, preserve draft, open chat, reload, no provider sends')
  page.close()
 b.close()
