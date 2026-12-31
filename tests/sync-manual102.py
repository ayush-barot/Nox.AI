"""Manual encrypted sync via actual Nox panel; synthetic two-device snapshots only."""
import os,json,base64,hashlib
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
passphrase='synthetic sync fixture only'
key=hashlib.pbkdf2_hmac('sha256',passphrase.encode(),b'Nox sync v1 Personal',600000,64)
id=key[:32].hex()
def snapshot(data):
 nonce=os.urandom(12)
 return base64.b64encode(nonce+AESGCM(key[32:]).encrypt(nonce,json.dumps({'format':'nox-workspace','version':1,'space':'Personal','data':data}).encode(),None)).decode()
short=[{'role':'user','content':'initial fixture','chatId':'test-id'},{'role':'assistant','content':'first answer'}]
long=short+[{'role':'user','content':'follow-up fixture'},{'role':'assistant','content':'second answer'}]
conflict=[{'role':'user','content':'different fixture','chatId':'test-id'},{'role':'assistant','content':'different answer'}]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,case in ((390,'conflict'),(1280,'conflict'),(390,'merge'),(1280,'save'),(390,'changed'),(1280,'missing-etag')):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  calls=[];writes=[];dialogs=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def dialog(d):
   dialogs.append(d.message);d.accept()
  page.on('dialog',dialog)
  local={'nox':[long if case=='save' else short],'projects':['local']}
  remote={'nox':[conflict if case=='conflict' else long if case=='merge' else short],'projects':['local']}
  encrypted=snapshot(remote)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.headers.get('x-nox-session-action')=='sync':
      req=r.request.post_data_json;calls.append(req);assert req['id']==id
      if req['op']=='read':return r.fulfill(json={'data':encrypted,**({} if case=='missing-etag' else {'etag':'fixture-rev1'})})
      if req['op']=='write':
       assert req['etag']=='fixture-rev1'
       raw=base64.b64decode(req['data']);writes.append(json.loads(AESGCM(key[32:]).decrypt(raw[:12],raw[12:],None)));return r.fulfill(json={'etag':'fixture-rev2'})
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'95'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("""(()=>{if(window.top!==window)return;if(!sessionStorage.getItem('syncFixtureSetup')){sessionStorage.setItem('syncFixtureSetup','yes');for(const [k,v] of Object.entries("""+json.dumps(local)+"""))localStorage.setItem(k,JSON.stringify(v))}})()""")
  page.goto('https://nox.devs.surf/')
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('sync46').showModal()")
  panel=page.locator('#sync46')
  expect(panel).to_contain_text('anyone with that passphrase')
  panel.get_by_label('Sync passphrase (16+ characters)').fill(passphrase)
  save=panel.get_by_role('button',name='Save to cloud',exact=True)
  merge=panel.get_by_role('button',name='Merge from cloud',exact=True)
  if case=='changed':
   page.evaluate("""()=>{const original=crypto.subtle.encrypt.bind(crypto.subtle);crypto.subtle.encrypt=async(...args)=>{localStorage.setItem('projects','["local","other-tab"]');return original(...args)}}""")
  save.click()
  if case=='conflict':
   expect(panel).to_contain_text('Conflicting edits in a chat')
   merge.click();expect(panel).to_contain_text('Conflicting edits in a chat')
   assert not writes and not dialogs and page.evaluate("JSON.parse(localStorage.nox)")==[short]
  elif case=='merge':
   expect(panel).to_contain_text('Merge before uploading')
   merge.click()
   expect(panel).to_be_hidden(timeout=10000)
   assert page.evaluate("JSON.parse(localStorage.nox)")==[long] and not writes
   assert any('safe chat extensions' in d for d in dialogs)
  elif case=='save':
   expect(panel).to_contain_text('Encrypted snapshot saved.')
   assert len(writes)==1 and writes[0]['data']['nox']==[long] and writes[0]['data']['projects']==['local']
  elif case=='changed':
   expect(panel).to_contain_text('Local data changed. Review sync again before uploading.')
   assert not writes and page.evaluate("JSON.parse(localStorage.projects)")==['local','other-tab']
  else:
   expect(panel).to_contain_text('Missing cloud revision')
   assert not writes and not dialogs
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS manual sync',case)
  page.close()
 b.close()
