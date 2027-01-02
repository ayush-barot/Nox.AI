"""Missing local photo bytes, exact total count, explicit recovery without overwriting saved references."""
import os,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
html='''<!doctype html><html><head><title>Chai fixture</title><meta name="viewport" content="width=device-width"></head><body><h1 id="home">Chai house</h1><a href="#menu">Menu</a><a href="#missing">Missing section</a><div class="hamburger" aria-label="Open menu">Menu toggle</div><div class="mobile-nav" style="display:flex"><a href="#menu">Mobile menu link</a></div><img data-nox-photo="Editorial photo of masala chai in a clay cup" data-nox-aspect="landscape" alt="Chai" style="width:100%;height:180px"><img data-nox-photo="Tea leaves" data-nox-aspect="square" alt="Tea leaves"><img data-nox-photo="Photo 3" alt="Extra photo 3"><img data-nox-photo="Photo 4" alt="Extra photo 4"><img data-nox-photo="Photo 5" alt="Extra photo 5"><img data-nox-photo="Photo 6" alt="Extra photo 6"><img data-nox-photo="Photo 7" alt="Extra photo 7"><h2 id="menu">Menu section</h2><button onclick="this.textContent='Added'">Add</button></body></html>'''
# Generate a small valid PNG fixture with Python stdlib, not real AI output.
import zlib,struct
def chunk(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',4,4,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+b'\x8b\x55\x31'*4)*4))+chunk(b'IEND',b'')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True)
  requests=[];assets=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'67','imageAvailable':True})
     if r.request.headers.get('x-nox-session-action')=='image':
      assets.append(r.request.post_data_json);return r.fulfill(body=png,content_type='image/png')
     body=r.request.post_data_json
     if body.get('messages'):
      requests.append(body)
      text='Natural fixture rewrite' if 'Humanize' in body['messages'][-1]['content'] else '```html\n'+html+'\n```'
      return r.fulfill(body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':text},{'type':'done'}])+'\n',content_type='application/x-ndjson')
     return r.fulfill(json={})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   external.append(u);return r.abort()
  page.route('**/*',route)
  page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;imageConsent35=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('Build a premium chai website with AI-generated realistic photos.');page.locator('#q').press('Enter')
  surface=page.locator('#workSurface61');expect(surface).to_be_visible()
  expect(surface.locator('.workStatus61')).to_contain_text('1 / 7 photos ready',timeout=15000)
  original=page.evaluate("active.at(-1).sitePhotos75[0].id")
  assert len(assets)==1
  # Simulate a restored chat whose local image file is missing/invalid.
  missing="12345678-aaaa-bbbb-cccc-123456789012"
  invalid="12345678-aaaa-bbbb-cccc-123456789013"
  page.evaluate("""async ([missing,invalid])=>{active.at(-1).sitePhotos75[1]={id:missing,source:'Upload'};active.at(-1).sitePhotos75[2]={id:invalid,source:'Upload'};await imagePut32(invalid,new Blob(['not JPEG'],{type:'image/jpeg'}));persist()}""",[missing,invalid])
  surface.get_by_role('button',name='Photos',exact=True).click()
  expect(surface).to_contain_text('Only the first 6 of 7 photo slots are editable')
  expect(surface.locator('.sitePhotoCard75').nth(0)).to_contain_text('Saved photo available')
  expect(surface.locator('.sitePhotoCard75').nth(1)).to_contain_text('photo file unavailable on this device')
  expect(surface.locator('.sitePhotoCard75').nth(2)).to_contain_text('photo file unavailable on this device')
  assert page.evaluate("active.at(-1).sitePhotos75[1].id")==missing and page.evaluate("active.at(-1).sitePhotos75[2].id")==invalid
  page.evaluate("""id=>{const original=imageGet32;imageGet32=async key=>{if(key===id)throw Error('storage fixture');return original(key)};window.restoreImageGetter=()=>{imageGet32=original}}""",invalid)
  surface.get_by_role('button',name='Photos',exact=True).click()
  expect(surface.locator('.sitePhotoCard75').nth(2)).to_contain_text('Could not read the saved photo')
  assert page.evaluate("active.at(-1).sitePhotos75[2].id")==invalid
  page.evaluate('restoreImageGetter()')
  surface.get_by_role('button',name='Photos',exact=True).click()
  expect(surface.locator('.sitePhotoCard75').nth(2)).to_contain_text('photo file unavailable on this device')
  # Replacing a restored reference requires a dedicated individual action.
  surface.locator('.sitePhotoCard75').nth(1).get_by_role('button',name='Generate realistic photo').click()
  expect(surface.locator('.sitePhotoCard75').nth(1)).to_contain_text('AI-generated photo saved')
  assert len(assets)==2 and 'Tea leaves' in assets[-1]['prompt']
  assert page.evaluate("active.at(-1).sitePhotos75[0].id")==original
  assert page.evaluate("active.at(-1).sitePhotos75[1].id")!=missing
  assert page.evaluate("active.at(-1).sitePhotos75[2].id")==invalid
  # Batch only includes empty references, never unavailable existing references.
  expect(surface.get_by_role('button',name='Generate missing photos (3)')).to_be_visible()
  surface.get_by_role('button',name='Generate missing photos (3)').click()
  expect(surface.locator('.workStatus61')).to_contain_text('3 of 3 missing photos generated.')
  assert len(assets)==5 and page.evaluate("active.at(-1).sitePhotos75[2].id")==invalid
  surface.get_by_role('button',name='Back to preview').click()
  expect(surface.locator('.workStatus61')).to_contain_text('5 / 7 photos ready')
  frame=page.frame_locator('#workSurface61 iframe')
  expect(frame.locator('img[src^="data:image/jpeg;base64,"]')).to_have_count(5)
  expect(frame.locator('img[src^="data:image/svg"]')).to_have_count(2)
  frame.get_by_role('button',name='Add').click();expect(frame.get_by_role('button',name='Added')).to_be_visible()
  with page.expect_download() as dl:surface.get_by_role('button',name='Download HTML').click()
  text=Path(dl.value.path()).read_text();assert text.count('data:image/jpeg;base64,')==5 and text.count('data:image/svg+xml,')==2
  surface.get_by_role('button',name='Close work preview').click()
  page.reload();page.get_by_role('button',name='Open preview',exact=True).click()
  expect(surface.locator('.workStatus61')).to_contain_text('5 / 7 photos ready')
  assert not errors,errors
  print(width,'PASS stale references, corrupted JPEG signature, explicit replacement, batch exclusion, exact totals and reload')
  page.close()
 browser.close()
