"""Separate recorded cloud results from local processing and unclassified legacy outputs."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
def raster(color):
 out=BytesIO();Image.new('RGB',(32,48),color).save(out,format='PNG');return out.getvalue()
png=raster('purple')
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
      posts.append(r.request.post_data_json);return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'208'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q');q.fill('/image generate a cloud fixture photo');q.press('Enter')
  expect(page.locator('#thread').get_by_text('AI-generated · FLUX.2 Klein')).to_be_visible()
  assert page.evaluate('active.at(-1).imageOrigin208')=='cloud' and len(posts)==1
  page.locator('#file').set_input_files([{'name':'red.png','mimeType':'image/png','buffer':raster('red')},{'name':'blue.png','mimeType':'image/png','buffer':raster('blue')}])
  expect(page.locator('#imageRefs35 img')).to_have_count(2)
  q.fill('Make a local collage of these photos');q.press('Enter')
  expect(page.locator('#thread').get_by_text('Local collage · no AI request')).to_be_visible()
  assert page.evaluate('active.at(-1).imageOrigin208')=='local' and len(posts)==1
  # Legacy data is inspected, not mutated; only recognizable recorded labels classify.
  page.evaluate("""async bytes=>{
   const blob=new Blob([new Uint8Array(bytes)],{type:'image/png'});
   const legacy=[
    ['Older known local collage','Combined photos · collage',null],
    ['Older known cloud photo','AI-generated image · FLUX.2 Klein',null],
    ['Earlier unidentified output',null,null],
    ['Adjusted stored copy','Local adjustment',true]
   ];
   for(const [i,[title,label,adjusted]] of legacy.entries()){
    const id='00000000-0000-4000-8000-'+String(300+i).padStart(12,'0');
    await imagePut32(id,blob);const m={role:'assistant',content:'Saved fixture',imageId:id};
    if(label)m.imageLabel=label;if(adjusted)m.imageLocalEdit177=true;
    chats.push([{role:'user',content:title,title,chatId:'legacy'+i},m])
   }
   persist();buttons()
  }""",list(png))
  page.evaluate('NoxImageGallery118.open()');g=page.locator('#imageGallery118');expect(g).to_be_visible()
  source=g.get_by_label('Image source')
  source.select_option('Cloud');expect(g.get_by_role('status')).to_contain_text('2 saved images')
  expect(g).to_contain_text('cloud fixture photo');expect(g).to_contain_text('Older known cloud photo');expect(g).not_to_contain_text('Earlier unidentified output');expect(g).not_to_contain_text('Older known local collage')
  source.select_option('Local');expect(g.get_by_role('status')).to_contain_text('2 saved images')
  expect(g).to_contain_text('Make a local collage');expect(g).to_contain_text('Older known local collage');expect(g).not_to_contain_text('cloud fixture photo')
  g.get_by_role('button',name='View local image',exact=True).last.click();expect(page.locator('#imageGalleryView118')).to_be_visible()
  assert page.locator('#imageGalleryView118 img').evaluate('e=>e.naturalHeight')==48
  page.get_by_role('button',name='Close preview').click()
  with page.expect_download() as d:g.get_by_role('button',name='Download',exact=True).last.click()
  assert Path(d.value.path()).read_bytes()==png
  source.select_option('Generated');expect(g.get_by_role('status')).to_contain_text('3 saved images')
  expect(g).to_contain_text('Earlier output · origin not recorded');expect(g).to_contain_text('Earlier unidentified output')
  source.select_option('Adjusted');expect(g.get_by_role('status')).to_contain_text('1 saved image');expect(g).to_contain_text('Adjusted stored copy')
  assert page.evaluate("chats.find(c=>c[0].content==='Earlier unidentified output')[1].imageOrigin208===undefined")
  assert len(posts)==1 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS recorded cloud/local provenance, older known labels, unknown explicit, source filters, exact unchanged download, no local provider calls')
  page.close()
 b.close()
