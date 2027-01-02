"""Explicit source-based AI revision preserves the previous generated reply and draft."""
import os,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
html='''<!doctype html><html><head><title>Chai fixture</title><meta name="viewport" content="width=device-width"></head><body><h1 id="home">Chai house</h1><a href="#menu">Menu</a><a href="#missing">Missing section</a><div class="hamburger" aria-label="Open menu">Menu toggle</div><div class="mobile-nav" style="display:flex"><a href="#menu">Mobile menu link</a></div><img data-nox-photo="Editorial photo of masala chai in a clay cup" data-nox-aspect="landscape" alt="Chai" style="width:100%;height:180px"><img src="https://example.invalid/broken.jpg" alt="Tea leaves"><h2 id="menu">Menu section</h2><button onclick="this.textContent='Added'">Add</button></body></html>'''
# Generate a small valid PNG fixture with Python stdlib, not real AI output.
import zlib,struct
def chunk(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',4,4,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+b'\x8b\x55\x31'*4)*4))+chunk(b'IEND',b'')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,case in ((390,"exact"),(1280,"exact"),(390,"modified")):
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
      latest=body['messages'][-1]['content']
      if latest.startswith('/website revise the selected local source'):
       source=json.loads(latest.split('Selected complete HTML (JSON):\n',1)[1])
       assert 'Edited chai house' in source and 'Draft clicked' in source
       revised=source.replace('Edited chai house','AI revised chai house').replace('</body>','<img data-nox-photo="New photo slot" alt="New photo"></body>')
       text='```html\n'+revised+'\n```'
      else:text='```html\n'+html+'\n```'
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
  expect(surface.locator('.workStatus61')).to_contain_text('1 / 2 photos ready',timeout=15000)
  assert len(assets)==1 and 'masala chai' in assets[0]['prompt'] and assets[0]['references']==[]
  assert 'data-nox-photo' in requests[0]['messages'][0]['content'] and 'Premium design' in requests[0]['messages'][0]['content']
  frame=page.frame_locator('#workSurface61 iframe')
  expect(frame.locator('img').first).to_have_attribute('src',__import__('re').compile('^data:image/jpeg;base64,'))
  expect(frame.locator('img').nth(1)).to_have_attribute('src',__import__('re').compile('^data:image/svg'))
  expect(frame.locator('.mobile-nav')).to_be_hidden();frame.get_by_role('button',name='Open menu').click();expect(frame.locator('.mobile-nav')).to_be_visible();frame.get_by_role('button',name='Open menu').click();expect(frame.locator('.mobile-nav')).to_be_hidden()
  surface.get_by_role('button',name='Checks',exact=True).click();expect(surface).to_contain_text('Missing section');surface.get_by_role('button',name='Back to preview').click()
  frame.get_by_role('link',name='Menu',exact=True).click();expect(frame.get_by_role('heading',name='Menu section')).to_be_visible();assert page.locator('#workSurface61 iframe').get_attribute('srcdoc') is not None
  assert page.evaluate("document.querySelector('#workSurface61 iframe').getAttribute('sandbox')==='allow-scripts'")
  surface.get_by_role('button',name='Full view',exact=True).click();expect(surface.get_by_role('button',name='Exit full view')).to_be_visible();expect(frame.get_by_role('heading',name='Chai house')).to_be_visible()
  surface.get_by_role('button',name='Exit full view').click()
  frame.get_by_role('button',name='Add').click();expect(frame.get_by_role('button',name='Added')).to_be_visible()
  surface.get_by_role('button',name='Photos',exact=True).click()
  expect(surface).to_contain_text('Realistic website imagery')
  surface.get_by_label('Upload photo 2').set_input_files({'name':'tea.png','mimeType':'image/png','buffer':png})
  expect(surface).to_contain_text('Uploaded and saved')
  surface.get_by_role('button',name='Back to preview').click()
  expect(surface.locator('.workStatus61')).to_contain_text('2 / 2 photos ready')
  with page.expect_download() as dl:surface.get_by_role('button',name='Download HTML').click()
  result=Path(dl.value.path()).read_text();assert result.count('data:image/jpeg;base64,')==2 and 'example.invalid' not in result
  assert page.evaluate("Object.keys(active.at(-1).sitePhotos75).length===2")
  before=page.evaluate("JSON.stringify(active.at(-1))");sent=len(requests);photos=len(assets)
  surface.get_by_role('button',name='Code',exact=True).click();surface.get_by_role('button',name='Edit source').click()
  editor=surface.get_by_label('Website source editor')
  original=editor.input_value();editor.fill('<html>incomplete')
  surface.get_by_role('button',name='Apply edited source').click()
  expect(surface.locator('.workStatus61')).to_contain_text('complete HTML document')
  editor.fill(original.replace('Chai house','Edited chai house').replace("this.textContent='Added'","this.textContent='Draft clicked'"))
  surface.get_by_role('button',name='Apply edited source').click()
  expect(surface.locator('.workStatus61')).to_contain_text('Edited local draft')
  expect(frame.get_by_role('heading',name='Edited chai house')).to_be_visible()
  expect(frame.locator('img').first).to_have_attribute('src',__import__('re').compile('^data:image/jpeg;base64,'))
  frame.get_by_role('button',name='Add').click();expect(frame.get_by_role('button',name='Draft clicked')).to_be_visible()
  assert page.evaluate("JSON.stringify(active.at(-1))")==before and len(requests)==sent and len(assets)==photos
  with page.expect_download() as edit_dl:surface.get_by_role('button',name='Download HTML').click()
  assert 'Edited chai house' in Path(edit_dl.value.path()).read_text()
  surface.get_by_role('button',name='Close work preview').click()
  page.get_by_role('button',name='Open preview',exact=True).click()
  expect(frame.get_by_role('heading',name='Edited chai house')).to_be_visible()
  surface.get_by_role('button',name='Code',exact=True).click();surface.get_by_role('button',name='Save local draft').click()
  expect(surface.locator('.workStatus61')).to_contain_text('Draft saved')
  assert page.evaluate("active.at(-1).siteDraft90.code.includes('Edited chai house')")
  assert page.evaluate("JSON.stringify({...active.at(-1),siteDraft90:undefined})")==before
  assert page.evaluate("NoxSite75.ids(active.at(-1)).length===4")
  surface.get_by_role('button',name='Close work preview').click()
  page.reload();page.get_by_role('button',name='Open preview',exact=True).click()
  expect(surface.locator('.workStatus61')).to_contain_text('Saved local draft')
  expect(frame.get_by_role('heading',name='Edited chai house')).to_be_visible()
  expect(frame.locator('img').first).to_have_attribute('src',__import__('re').compile('^data:image/jpeg;base64,'))
  if width==390 and case=='exact':
   surface.get_by_role('button',name='Code',exact=True).click();surface.get_by_role('button',name='Edit source').click()
   editor=surface.get_by_label('Website source editor')
   editor.fill(editor.input_value().replace('</body>','<!-- github_pat_'+'a'*44+' --></body>'))
   surface.get_by_role('button',name='Apply edited source').click()
   surface.get_by_role('button',name='Code',exact=True).click();surface.get_by_role('button',name='AI edit this source').click()
   expect(surface.locator('.workStatus61')).to_contain_text('without embedded photos or apparent secrets')
   assert len(requests)==sent and not page.locator('#q').input_value()
   surface.get_by_role('button',name='Close work preview').click()
   page.reload();page.get_by_role('button',name='Open preview',exact=True).click()
   expect(surface.locator('.workStatus61')).to_contain_text('Saved local draft')
  old=page.evaluate("JSON.stringify(active.at(-1))")
  oldPhotos=page.evaluate("active.at(-1).siteDraft90.photos")
  surface.get_by_role('button',name='Code',exact=True).click()
  surface.get_by_role('button',name='AI edit this source').click()
  expect(surface).to_contain_text('Edited chai house')
  surface.get_by_label('Website AI edit request').fill('Improve heading and add one photographic slot but preserve the layout.')
  surface.get_by_role('button',name='Draft AI website edit').click()
  q=page.locator('#q')
  expect(q).to_have_value(__import__('re').compile('^/website revise the selected local source'))
  assert 'Edited chai house' in q.input_value() and 'Draft clicked' in q.input_value()
  assert 'data:image' not in q.input_value()
  assert len(requests)==sent and len(assets)==photos
  assert page.evaluate("JSON.stringify(active.at(-1))")==old
  if case=='modified':q.fill(q.input_value().replace('Improve heading','Change heading'))
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;imageConsent35=true;select24('storm',false)")
  q.press('Enter')
  expect(surface).to_be_visible()
  expect(surface.locator('.workStatus61')).to_contain_text(('2' if case=='exact' else '0')+' / 3 photos ready')
  expect(frame.get_by_role('heading',name='AI revised chai house')).to_be_visible()
  assert len(requests)==sent+1 and len(assets)==photos
  assert page.evaluate("JSON.stringify(active.at(-3))")==old
  if case=='exact':assert page.evaluate("active.at(-1).sitePhotos75")==oldPhotos
  else:assert page.evaluate("!active.at(-1).sitePhotos75")
  frame.get_by_role('button',name='Add').click();expect(frame.get_by_role('button',name='Draft clicked')).to_be_visible()
  expect(frame.locator('img').nth(2)).to_have_attribute('src',__import__('re').compile('^data:image/svg'))
  surface.get_by_role('button',name='Close work preview').click()
  page.reload()
  previews=page.get_by_role('button',name='Open preview',exact=True)
  expect(previews).to_have_count(2)
  previews.first.click()
  expect(frame.get_by_role('heading',name='Edited chai house')).to_be_visible()
  surface.get_by_role('button',name='Close work preview').click()
  previews.last.click()
  expect(frame.get_by_role('heading',name='AI revised chai house')).to_be_visible()
  expect(surface.locator('.workStatus61')).to_contain_text(('2' if case=='exact' else '0')+' / 3 photos ready')
  assert not errors,errors
  print(width,'PASS',case,'selected saved source AI draft/send, preserved original, exact-only photo handoff, no automatic new photo, reload')
  page.close()
 browser.close()
