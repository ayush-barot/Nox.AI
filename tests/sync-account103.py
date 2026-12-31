"""Account-only sync UI across separate simulated accounts/devices. No real data."""
import os,json,hashlib,base64
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
password='synthetic scoped workspace'
accounts=['a'*64,'b'*64]
def derive(account):
 return hashlib.pbkdf2_hmac('sha256',password.encode(),('Nox sync v3 account '+account+' text Personal').encode(),600000,64)
blobs={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,account,initial,action in ((390,accounts[0],['account A fixture'],'save'),(1280,accounts[1],['account B fixture'],'isolate'),(390,accounts[0],[],'merge')):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  calls=[];key=derive(account)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.headers.get('x-nox-session-action')=='sync':
      req=r.request.post_data_json;calls.append(req)
      assert req['scope']=='account-v3' and req['accountBinding']==account and req['id']==key[:32].hex() and 'account' not in req
      tag=(account,req['id']);old=blobs.get(tag)
      if req['op']=='read':return r.fulfill(json=old or {'empty':True})
      if req['op']=='write':
       assert req['etag']==(old['etag'] if old else '')
       raw=base64.b64decode(req['data']);content=json.loads(AESGCM(key[32:]).decrypt(raw[:12],raw[12:],None))
       assert content['data']['projects']==initial
       blobs[tag]={'etag':'rev-'+account[0],'data':req['data']}
       return r.fulfill(json={'etag':'rev-'+account[0]})
     return r.fulfill(json={'authenticated':True,'cloud':True,'account':account,'version':'96'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("""(()=>{if(window.top!==window)return;const account="""+json.dumps(account)+""";window.noxIdentity52={account,name:'Synthetic'};if(!sessionStorage.getItem('scopedFixtureSetup')){sessionStorage.setItem('scopedFixtureSetup','yes');localStorage.setItem('account52:'+account+':projects',JSON.stringify("""+json.dumps(initial)+"""))}})()""")
  page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('sync46').showModal()")
  panel=page.locator('#sync46');opt=panel.get_by_label('Account-only encrypted sync (new separate workspace)')
  expect(opt).not_to_be_checked();opt.check()
  panel.get_by_label('Sync passphrase (16+ characters)').fill(password)
  if action=='isolate':
   panel.get_by_role('button',name='Merge from cloud',exact=True).click();expect(panel).to_contain_text('No snapshot found for this passphrase.')
   assert len(blobs)==1
  if action in ('save','isolate'):
   panel.get_by_role('button',name='Save to cloud').click();expect(panel).to_contain_text('Encrypted snapshot saved.')
  else:
   panel.get_by_role('button',name='Merge from cloud',exact=True).click();expect(panel).to_be_hidden(timeout=10000)
   assert page.evaluate("JSON.parse(localStorage.projects)")==['account A fixture']
   page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);$('sync46').showModal()")
   panel.get_by_label('Account-only encrypted sync (new separate workspace)').check()
   panel.get_by_label('Sync passphrase (16+ characters)').fill(password)
   panel.get_by_role('button',name='Enable two-way sync for this tab').click()
   expect(panel).to_contain_text('Two-way sync on · checked')
   panel.get_by_label('Account-only encrypted sync (new separate workspace)').click()
   expect(panel.get_by_label('Account-only encrypted sync (new separate workspace)')).to_be_checked()
   panel.get_by_role('button',name='Stop two-way sync').click()
  assert calls and all(req['scope']=='account-v3' for req in calls)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS account-only',action,'scope and encrypted state')
  page.close()
 assert len(blobs)==2 and derive(accounts[0])!=derive(accounts[1])
 b.close()
