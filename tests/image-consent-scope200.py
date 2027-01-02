"""Two synthetic same-origin account sessions; consent cannot cross account or later requests."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
out=BytesIO();Image.new('RGB',(16,16),'royalblue').save(out,format='PNG');png=out.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  ctx=browser.new_context(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[]
  def create(account):
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    u=r.request.url
    if u.startswith('https://nox.devs.surf/'):
     path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
     if path=='api/chat':
      if r.request.method=='POST':
       assert r.request.headers.get('x-nox-session-action')=='image'
       payload=r.request.post_data_json;posts.append((account,payload))
       if 'retry permission' in payload['prompt']:return r.fulfill(status=429,json={'error':'Busy','reason':'local-busy','retryAfter':1})
       return r.fulfill(content_type='image/png',body=png)
      return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'200'})
     f=root/path
     if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
    return r.abort()
   page.route('**/*',route)
   page.add_init_script("if(window===window.top){window.noxIdentity52={account:'"+account+"'.repeat(64),name:'Synthetic'};localStorage.setItem('nox.image.consent35','yes')}")
   page.goto('https://nox.devs.surf/')
   page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
   assert page.evaluate("imageConsentKey200")=='nox.image.consent35'
   return page
  a=create('a');b=create('b')
  qa=a.locator('#q');qb=b.locator('#q')
  for page,q in ((a,qa),(b,qb)):
   assert not page.evaluate('refreshImageConsent116()')
   q.fill('/image generate a blue mug');q.press('Enter')
   expect(page.get_by_role('button',name='Allow cloud image processing')).to_be_visible()
  assert not posts
  a.get_by_role('button',name='Allow cloud image processing').click()
  expect(a.locator('#thread').get_by_role('img',name='Image result')).to_be_visible()
  assert len(posts)==1 and posts[0][0]=='a'
  assert not b.evaluate('refreshImageConsent116()')
  b.get_by_role('button',name='Allow cloud image processing').click()
  expect(b.locator('#thread').get_by_role('img',name='Image result')).to_be_visible()
  assert len(posts)==2 and posts[1][0]=='b'
  a.evaluate('setImageConsent116(false)')
  assert not a.evaluate('refreshImageConsent116()') and b.evaluate('refreshImageConsent116()')
  # Revoke after first result returns; the following two slots must never be sent.
  b.evaluate("""()=>{const real=window.fetch;window.fetch=async (url,op)=>{const r=await real(url,op);if(op?.headers?.['x-nox-session-action']==='image')localStorage.removeItem(imageConsentKey200);return r}}""")
  qb.fill('/image generate 3 portrait photos of ceramic plates');qb.press('Enter');b.wait_for_function('!busy')
  expect(b.locator('#thread').get_by_text('1 of 3 images saved. Permission revoked; 2 not attempted.',exact=True)).to_be_visible()
  assert len(posts)==3 and posts[-1][0]=='b'
  diag=b.evaluate('active.at(-1).imageFailure172')
  assert diag['reason']=='consent-revoked' and diag['index']==2 and diag['attempts']==0,diag
  assert b.evaluate('active.at(-1).imageBatch.notAttempted')==2
  assert not b.evaluate('refreshImageConsent116()')
  # An otherwise eligible automatic retry is also blocked if revoked after its first 429.
  b.evaluate("setImageConsent116(true)")
  qb.fill('/image generate a portrait retry permission');qb.press('Enter');b.wait_for_function('!busy')
  expect(qb).to_have_value('/image generate a portrait retry permission')
  assert len(posts)==4 and posts[-1][0]=='b'
  assert b.evaluate('readLastPhotoFailure189().reason')=='consent-revoked'
  assert b.evaluate("localStorage.getItem('nox.image.consent35')") is None # account proxy never reads the unscoped global value
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS legacy consent ignored, synthetic same-origin A/B independent, batch and automatic retry blocked after revoke, only requested existing outputs saved')
  ctx.close()
 browser.close()
