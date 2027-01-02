"""Wide hero and tall website photography use explicit composition and correct preview crop."""
import os,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
html='''<!doctype html><html><head><title>Chai fixture</title><meta name="viewport" content="width=device-width"></head><body><h1 id="home">Chai house</h1><a href="#menu">Menu</a><a href="#missing">Missing section</a><div class="hamburger" aria-label="Open menu">Menu toggle</div><div class="mobile-nav" style="display:flex"><a href="#menu">Mobile menu link</a></div><img data-nox-photo="Editorial photo of masala chai in a clay cup" data-nox-aspect="wide" alt="Chai"><img data-nox-photo="Tea leaves" data-nox-aspect="square" alt="Tea leaves"><img data-nox-photo="Warm cafe counter" data-nox-aspect="tall" alt="Cafe counter"><h2 id="menu">Menu section</h2><button onclick="this.textContent='Added'">Add</button></body></html>'''
# Generate a small valid PNG fixture with Python stdlib, not real AI output.
import zlib,struct
def chunk(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',4,4,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+b'\x8b\x55\x31'*4)*4))+chunk(b'IEND',b'')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True,service_workers='block')
  requests=[];assets=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  prompts=[];decisions={'decline':True,'fail':True}
  def dialog(d):
   prompts.append(d.message)
   if 'Generate 2 missing' in d.message and decisions['decline']:decisions['decline']=False;d.dismiss()
   else:d.accept()
  page.on('dialog',dialog)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'67','imageAvailable':True})
     if r.request.headers.get('x-nox-session-action')=='image':
      assets.append(r.request.post_data_json)
      if len(assets)==3 and decisions['fail']:
       decisions['fail']=False;return r.fulfill(status=429,json={'error':'Provider quota fixture','reason':'daily-quota','providerCode':3036,'providerStatus':400,'account':'private-website-marker'})
      return r.fulfill(body=png,content_type='image/png')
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
  expect(surface.locator('.workStatus61')).to_contain_text('1 / 3 photos ready',timeout=15000)
  old=page.evaluate("active.at(-1).sitePhotos75[0].id")
  assert len(assets)==1 and assets[0]['aspect']=='wide' and 'Wide 16:9 editorial framing' in assets[0]['prompt']
  surface.get_by_role('button',name='Photos',exact=True).click()
  expect(surface).to_contain_text('Photo crop: 16:9 wide')
  expect(surface).to_contain_text('Photo crop: 9:16 tall')
  batch=surface.get_by_role('button',name='Generate missing photos (2)')
  expect(batch).to_be_visible()
  surface.get_by_label('Photo 2 description').fill('Loose-leaf tea in a ceramic bowl')
  batch.click();assert len(assets)==1
  batch.click()
  expect(surface.locator('.workStatus61')).to_contain_text('1 of 2 missing photos generated. Provider quota fixture')
  diag=surface.locator('.photoDiagnostic172');expect(diag).to_be_visible();diag.locator('summary').click();report=diag.get_by_role('textbox',name='Sanitized photo failure details').input_value()
  assert all(x in report for x in ['Surface: website','Aspect: tall','Requested images: 2','Image in this batch: 2','Provider code: 3036','Reason: daily-quota']) and 'Warm cafe counter' not in report and 'private-website-marker' not in report,report
  page.evaluate("()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.copiedFixture=text}})}")
  diag.get_by_role('button',name='Copy failure details').click();expect(diag.get_by_role('button',name='Copied failure details')).to_be_visible();assert page.evaluate('copiedFixture')==report
  assert len(assets)==3 and 'Loose-leaf tea' in assets[1]['prompt'] and assets[1]['aspect']=='square' and assets[2]['aspect']=='tall' and 'Vertical 9:16 editorial framing' in assets[2]['prompt']
  assert page.evaluate("active.at(-1).sitePhotos75[0].id")==old
  saved=page.evaluate("active.at(-1).sitePhotos75[1].id")
  assert len(page.evaluate("Object.keys(active.at(-1).sitePhotos75)"))==2
  # Stop a pending provider request; no later slot is attempted and no metadata is added.
  page.evaluate("""() => {const original=window.fetch;window.fetch=(url,options)=>{if(options?.headers?.['x-nox-session-action']==='image'){window.batchStarted=true;return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}return original(url,options)};window.restoreBatchFetch=()=>window.fetch=original}""")
  surface.get_by_role('button',name='Generate missing photos (1)').click()
  page.wait_for_function('window.batchStarted===true')
  surface.get_by_role('button',name='Stop photo').click()
  expect(surface.locator('.workStatus61')).to_contain_text('0 of 1 missing photos generated. Stopped or timed out.')
  assert len(assets)==3 and len(page.evaluate("Object.keys(active.at(-1).sitePhotos75)"))==2
  page.evaluate('window.batchStarted=false')
  surface.get_by_role('button',name='Generate missing photos (1)').click()
  page.wait_for_function('window.batchStarted===true')
  surface.get_by_role('button',name='Back to preview').click()
  expect(surface.get_by_role('button',name='Stop photo')).to_be_hidden()
  expect(surface.locator('.workStatus61')).to_contain_text('2 / 3 photos ready')
  assert len(assets)==3 and len(page.evaluate("Object.keys(active.at(-1).sitePhotos75)"))==2
  page.evaluate('() => {restoreBatchFetch()}')
  surface.get_by_role('button',name='Photos',exact=True).click()
  surface.get_by_role('button',name='Generate missing photos (1)').click()
  expect(surface.locator('.workStatus61')).to_contain_text('1 of 1 missing photos generated.')
  assert len(assets)==4 and page.evaluate("active.at(-1).sitePhotos75[0].id")==old and page.evaluate("active.at(-1).sitePhotos75[1].id")==saved
  expect(surface.get_by_role('button',name='Generate missing photos (0)')).to_be_hidden()
  surface.get_by_role('button',name='Back to preview').click()
  expect(surface.locator('.workStatus61')).to_contain_text('3 / 3 photos ready')
  frame=page.frame_locator('#workSurface61 iframe')
  assert frame.locator('img[src^="data:image/jpeg;base64,"]').count()==3
  assert frame.locator('img').nth(0).evaluate('(e)=>getComputedStyle(e).aspectRatio')=='16 / 9'
  assert frame.locator('img').nth(2).evaluate('(e)=>getComputedStyle(e).aspectRatio')=='9 / 16'
  frame.get_by_role('button',name='Add').click();expect(frame.get_by_role('button',name='Added')).to_be_visible()
  surface.get_by_role('button',name='Close work preview').click()
  page.reload()
  # The mobile shell can reopen Home rather than the last chat. Select the
  # exact persisted demo when needed; never reconstruct missing chat state.
  if not page.get_by_role('button',name='Open preview',exact=True).is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   page.get_by_role('button',name='Build a premium chai website with AI-generated realistic photos.',exact=True).click()
  page.get_by_role('button',name='Open preview',exact=True).click()
  expect(surface.locator('.workStatus61')).to_contain_text('3 / 3 photos ready')
  assert not [e for e in errors if e!="Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag."],errors
  print(width,'PASS wide/tall crop, realistic prompts, batch stop/retry, saved photos, working preview')
  page.close()
 browser.close()
