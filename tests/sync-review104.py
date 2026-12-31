"""Read-only encrypted review and explicit export of separate conflicting copies."""
import os,json,base64,hashlib
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
passphrase='synthetic reviewed snapshot'
key=hashlib.pbkdf2_hmac('sha256',passphrase.encode(),b'Nox sync v1 Personal',600000,64)
id=key[:32].hex()
def pack(data):
 nonce=os.urandom(12)
 return base64.b64encode(nonce+AESGCM(key[32:]).encrypt(nonce,json.dumps({'format':'nox-workspace','version':1,'space':'Personal','data':data}).encode(),None)).decode()
def turn(text):
 return [{'role':'user','content':text,'chatId':'fixture-id'},{'role':'assistant','content':'answer'}]
local={'nox':[turn('LOCAL PRIVATE FIXTURE')],'projects':['old local']}
remote={'nox':[turn('CLOUD PRIVATE FIXTURE')],'projects':['old local','new remote']}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,case in ((390,'conflict'),(1280,'conflict'),(390,'empty')):
  page=b.new_page(viewport={'width':width,'height':844},accept_downloads=True,service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  calls=[];decisions={'decline':True}
  def dialog(d):
   assert 'unencrypted private JSON backup' in d.message,d.message
   if decisions['decline']:decisions['decline']=False;d.dismiss()
   else:d.accept()
  page.on('dialog',dialog)
  encrypted=pack(remote)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.headers.get('x-nox-session-action')=='sync':
      req=r.request.post_data_json;calls.append(req)
      assert req['id']==id and req['op']=='read'
      return r.fulfill(json={'empty':True} if case=='empty' else {'data':encrypted,'etag':'snapshot-fixture'})
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'97'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("""(()=>{if(window.top!==window)return;if(!sessionStorage.getItem('reviewFixture')){sessionStorage.setItem('reviewFixture','yes');for(const [k,v] of Object.entries("""+json.dumps(local)+"""))localStorage.setItem(k,JSON.stringify(v))}})()""")
  page.goto('https://nox.devs.surf/')
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('sync46').showModal()")
  panel=page.locator('#sync46');password=panel.get_by_label('Sync passphrase (16+ characters)')
  password.fill(passphrase)
  panel.get_by_role('button',name='Review local and cloud copies').click()
  review=panel.get_by_label('Reviewed sync copies')
  expect(review).to_be_visible()
  content=review.inner_text()
  assert 'LOCAL PRIVATE FIXTURE' not in content and 'CLOUD PRIVATE FIXTURE' not in content
  if case=='empty':
   expect(review).to_contain_text('No cloud snapshot exists')
   expect(review.get_by_role('button',name='Download reviewed cloud backup')).to_be_hidden()
  else:
   expect(review).to_contain_text('Chats: Local 1 · Cloud 1 · Conflict — keep both copies')
   expect(review).to_contain_text('Projects: Local 1 · Cloud 2 · Can merge safely')
  assert len(calls)==1 and page.evaluate("JSON.parse(localStorage.nox)")==local['nox']
  here=review.get_by_role('button',name='Download reviewed local backup')
  here.click();assert not decisions['decline'] and len(calls)==1
  with page.expect_download() as dl:here.click()
  obj=json.loads(Path(dl.value.path()).read_text());assert obj['data']==local and obj['space']=='Personal'
  if case!='empty':
   with page.expect_download() as dl:review.get_by_role('button',name='Download reviewed cloud backup').click()
   obj=json.loads(Path(dl.value.path()).read_text());assert obj['data']==remote
  assert len(calls)==1 and page.evaluate("JSON.parse(localStorage.nox)")==local['nox']
  password.fill('other synthetic passphrase')
  expect(review).to_be_hidden()
  password.fill(passphrase);panel.get_by_role('button',name='Review local and cloud copies').click();expect(review).to_be_visible()
  review.get_by_role('button',name='Clear reviewed copies').click();expect(review).to_be_hidden()
  panel.get_by_role('button',name='Review local and cloud copies').click();expect(review).to_be_visible()
  page.evaluate("$('sync46').close()")
  expect(review).to_be_hidden()
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS read-only',case,'counts, explicit export, unchanged local and cloud, clearing')
  page.close()
 b.close()
