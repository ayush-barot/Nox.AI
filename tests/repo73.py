"""Exercise public repo selection and commit-pinned file analysis on desktop/mobile."""
import os,base64
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist';sha='a'*40
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844})
  errors=[];calls=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://api.github.com/repos/test/demo'):
    calls.append(u);suffix=u.removeprefix('https://api.github.com/repos/test/demo')
    if suffix=='':payload={'private':False,'default_branch':'main'}
    elif suffix=='/commits/main':payload={'sha':sha}
    elif suffix=='/contents?ref='+sha:payload=[{'name':'src','type':'dir','path':'src'},{'name':'.env','type':'file','path':'.env','size':4}]
    elif suffix=='/contents/src?ref='+sha:payload=[{'name':'main.py','path':'src/main.py','type':'file','size':10}]
    elif suffix=='/contents/src/main.py?ref='+sha:payload={'path':'src/main.py','type':'file','size':10,'encoding':'base64','content':base64.b64encode(b'print(42)\n').decode()}
    else:return r.fulfill(status=404,json={})
    return r.fulfill(json=payload,headers={'access-control-allow-origin':'*'})
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'65'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('connectedApps').showModal()")
  if width==390:
   box=page.locator('#connectedApps').bounding_box();assert box['width']>=389 and box['height']>=840,box
  page.locator('#ghRepo').fill('test/demo')
  page.locator('#repo73Open').click()
  expect(page.locator('#repo73Status')).to_contain_text('root')
  expect(page.locator('#repo73Rows')).not_to_contain_text('.env')
  page.get_by_role('button',name='Folder · src',exact=True).click()
  page.get_by_role('button',name='File · main.py',exact=True).click()
  expect(page.locator('#repo73Preview')).to_have_text('print(42)')
  expect(page.locator('#repo73Status a')).to_have_attribute('href','https://github.com/test/demo/blob/'+sha+'/src/main.py')
  page.locator('#repo73Add').click()
  expect(page.locator('#repo73Selection')).to_contain_text('1 / 4 selected')
  page.locator('#repo73Question').fill('Explain the output')
  page.locator('#repo73Draft').click()
  prompt=page.locator('#q').input_value();assert '1: print(42)' in prompt and sha in prompt and 'Explain the output' in prompt
  assert len(calls)==5 and all('.env' not in u for u in calls)
  assert not errors,errors
  print(width,'PASS pinned source explorer, secret path skip, reviewable analysis draft')
  page.close()
 browser.close()
