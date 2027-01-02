"""Photo slots, original AI provider request, local asset persistence and self-contained export."""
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
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True)
  requests=[];assets=[];external=[];errors=[];git_calls=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/github-write':
     b=r.request.post_data_json;git_calls.append(b)
     if b['op']=='status':return r.fulfill(json={'connected':True,'login':'sample','repo':'sample/fixture','defaultBranch':'main','expiresAt':9999999999999})
     if b['op']=='review':
      assert len(b['files'])==2 and b['files'][0]['path']=='index.html' and 'assets/photo-01.jpg' in b['files'][0]['content']
      image=b['files'][1];assert image['encoding']=='base64' and base64.b64decode(image['content']).startswith(b'\xff\xd8')
      return r.fulfill(json={'repo':'sample/fixture','branch':'main','expected':'1'*40,'review':'lease','files':[{'path':'index.html','kind':'Add','previous':None},{'path':image['path'],'kind':'Add','previous':None,'encoding':'base64','bytes':len(base64.b64decode(image['content'])),'newSHA':'2'*40}]})
     if b['op']=='commit':raise AssertionError('No commit without explicit review confirmation')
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
  surface.get_by_role('button',name='GitHub push',exact=True).click()
  panel=page.locator('#githubWrite82');expect(panel).to_contain_text('Website and 1 separate photo asset(s) staged')
  expect(panel.get_by_label('File path').nth(0)).to_have_value('index.html')
  expect(panel.get_by_label('File path').nth(1)).to_have_value('assets/photo-01.jpg')
  expect(panel.get_by_alt_text('Staged website photo')).to_be_visible()
  panel.get_by_role('button',name='Review changes').click()
  expect(panel).to_contain_text('Review before push')
  panel.get_by_text('Add · assets/photo-01.jpg',exact=True).click()
  expect(panel.get_by_alt_text('Proposed image')).to_be_visible()
  expect(panel.get_by_role('button',name='Commit & push')).to_be_disabled()
  assert [x['op'] for x in git_calls]==['status','review']
  panel.get_by_role('button',name='Close',exact=True).click()
  page.get_by_role('button',name='Open preview',exact=True).click()
  expect(surface.locator('.workStatus61')).to_contain_text('1 / 2 photos ready')
  surface.get_by_role('button',name='Photos',exact=True).click()
  expect(surface).to_contain_text('Realistic website imagery')
  surface.get_by_label('Upload photo 2').set_input_files({'name':'tea.png','mimeType':'image/png','buffer':png})
  expect(surface).to_contain_text('Uploaded and saved')
  surface.get_by_role('button',name='Back to preview').click()
  expect(surface.locator('.workStatus61')).to_contain_text('2 / 2 photos ready')
  with page.expect_download() as dl:surface.get_by_role('button',name='Download HTML').click()
  result=Path(dl.value.path()).read_text();assert result.count('data:image/jpeg;base64,')==2 and 'example.invalid' not in result
  assert page.evaluate("Object.keys(active.at(-1).sitePhotos75).length===2")
  surface.get_by_role('button',name='Close work preview').click()
  page.reload()
  page.get_by_role('button',name='Open preview',exact=True).click()
  expect(surface.locator('.workStatus61')).to_contain_text('2 / 2 photos ready')
  surface.get_by_role('button',name='Polish design').click()
  expect(page.locator('#q')).to_have_value(__import__('re').compile('^Polish the website design'))
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false)")
  page.locator('#q').press('Enter')
  expect(surface.locator('.workStatus61')).to_contain_text('2 / 2 photos ready')
  assert page.evaluate("Object.keys(active.at(-1).sitePhotos75).length===2") and len(assets)==1
  surface.get_by_label('Website viewport').select_option('1280')
  expect(surface.locator('.workStatus61')).to_contain_text('1280px viewport')
  assert page.locator('#workSurface61 iframe').evaluate('(f)=>f.clientWidth')==1280
  frame.get_by_role('button',name='Add').click();expect(frame.get_by_role('button',name='Added')).to_be_visible()
  surface.get_by_label('Website viewport').select_option('390')
  assert page.locator('#workSurface61 iframe').evaluate('(f)=>f.clientWidth')==390
  expect(frame.get_by_role('button',name='Added')).to_be_visible()
  surface.get_by_role('button',name='Design studio',exact=True).click()
  expect(surface).to_contain_text('design briefs, not generated websites')
  surface.get_by_role('button',name='Editorial craft',exact=True).click()
  if os.environ.get('NOX_QA_SCREEN'):page.screenshot(path='/tmp/nox68-studio-'+str(width)+'.png')
  surface.get_by_label('Design requirements').fill('Use the original green palette')
  surface.get_by_role('button',name='Draft visual revision').click()
  expect(page.locator('#q')).to_have_value(__import__('re').compile('^Refine the existing website design using Editorial craft'))
  assert 'Use the original green palette' in page.locator('#q').input_value()
  page.locator('#q').press('Enter')
  expect(surface.locator('.workStatus61')).to_contain_text('2 / 2 photos ready')
  assert 'Asymmetric photo-led hero' in requests[-1]['messages'][-1]['content']
  surface.get_by_role('button',name='Close work preview').click()
  page.locator('#q').fill('/design');page.locator('#q').press('Enter')
  expect(surface).to_contain_text('Choose an art direction')
  surface.get_by_label('Website brief').fill('A fictional creative studio')
  surface.get_by_role('button',name='Bold launch').click()
  surface.get_by_role('button',name='Draft website brief').click()
  assert 'Bold launch art direction' in page.locator('#q').input_value()
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false)")
  page.locator('#q').fill('Humanize this text: We provide innovative outcomes.');page.locator('#q').press('Enter')
  expect(page.locator('#thread')).to_contain_text('Natural fixture rewrite')
  assert 'natural human voice' in requests[-1]['messages'][0]['content']
  assert not [u for u in external if 'example.invalid' in u],external
  assert not errors,errors
  print(width,'PASS website GitHub photo staging, exact review, no unapproved push')
  page.close()
 browser.close()
