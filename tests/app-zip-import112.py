"""Safe ZIP import including Nox archive round trip, stored/deflate, rejection checks."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from io import BytesIO
import os,json,zipfile,struct
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html><body><h1>ZIP Demo</h1><button id="add">Add</button><output id="count">0</output><script src="app.js"></script><a href="pages/about.html">About</a></body></html>',
 'pages/about.html':'<!doctype html><html><body><h1>About ZIP</h1><a href="../index.html">Home</a></body></html>',
 'app.js':r'''const text="Hello, \"Nox\"!\nSecond line";document.querySelector('#add').onclick=()=>document.querySelector('#count').textContent=Number(document.querySelector('#count').textContent)+1;'''
}
def archive(entries,compression=zipfile.ZIP_STORED):
 buf=BytesIO()
 with zipfile.ZipFile(buf,'w',compression=compression) as z:
  for path,value in entries:z.writestr(path,value)
 return buf.getvalue()
def payload(data):return {'name':'demo.zip','mimeType':'application/zip','buffer':data}
stored=archive(files.items());deflated=archive([('demo/',''),('demo/pages/',''),*[('demo/'+p,v) for p,v in files.items()]],zipfile.ZIP_DEFLATED)
bad_crc=bytearray(stored);first_len=struct.unpack_from('<H',bad_crc,26)[0];bad_crc[30+first_len]^=1
bad_size=bytearray(stored);central=bad_size.rfind(b'PK\x01\x02');struct.pack_into('<I',bad_size,central+24,500001)
bomb=bytearray(archive(files.items(),zipfile.ZIP_DEFLATED));central=bomb.rfind(b'PK\x01\x02');local=struct.unpack_from('<I',bomb,central+42)[0];struct.pack_into('<I',bomb,central+24,1);struct.pack_into('<I',bomb,local+22,1)
bad_flags=bytearray(stored);central=bad_flags.rfind(b'PK\x01\x02');struct.pack_into('<H',bad_flags,central+8,1)
link=zipfile.ZipInfo('link.js');link.create_system=3;link.external_attr=0o120777<<16
invalid=[
 (archive([*files.items(),('../escape.js','x')]),'Unsafe ZIP path'),
 (archive([*files.items(),('INDEX.HTML','x')]),'duplicate ZIP source path'),
 (archive([*files.items(),('.env','x')]),'Unsafe ZIP path'),
 (archive([*files.items(),(link,'index.html')]),'non-regular'),
 (archive([*files.items(),('secret.js','sk-'+'x'*30)]),'apparent credential'),
 (bytes(bad_crc),'integrity check failed'),
 (bytes(bad_size),'Unsupported ZIP'),
 (bytes(bad_flags),'Unsupported ZIP'),
 (bytes(bomb),'exceeded declared size'),
 (b'not a zip at all'*3,'Invalid ZIP directory'),
]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):requests.append(body);return r.fulfill(status=400,json={'error':'unexpected model request'})
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'105'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');q.fill('/import app');q.press('Enter')
  d=page.locator('#appImport111');expect(d).to_be_visible();picker=d.get_by_label('Choose project ZIP')
  for data,message in invalid:
   picker.set_input_files(payload(data))
   expect(d.get_by_role('status')).to_contain_text(message)
   expect(d.get_by_role('button',name='Add local project to new chat')).to_be_disabled()
   assert page.evaluate('chats.length')==0
  picker.set_input_files(payload(deflated))
  expect(d.get_by_role('status')).to_contain_text('3 source files ready to review')
  expect(d.get_by_label('Imported project name')).to_have_value('demo')
  d.get_by_role('button',name='Cancel project import').click()
  assert page.evaluate('chats.length')==0
  q.fill('/import app');q.press('Enter')
  picker.set_input_files(payload(stored));expect(d.get_by_role('status')).to_contain_text('3 source files ready to review')
  d.get_by_role('button',name='Add local project to new chat').click()
  expect(d).to_be_hidden()
  card=page.locator('#thread');expect(card).to_contain_text('Web app · 3 files')
  expect(card.get_by_role('status')).to_contain_text('Original imported files')
  assert json.loads(page.evaluate('active.at(-1).content'))==files
  card.get_by_role('button',name='Preview app').click()
  preview=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(frame.get_by_role('heading',name='ZIP Demo')).to_be_visible()
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  frame.get_by_role('link',name='About').click();expect(frame.get_by_role('heading',name='About ZIP')).to_be_visible()
  preview.get_by_role('button',name='Close app preview').click()
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  exported=Path(dl.value.path()).read_bytes()
  with zipfile.ZipFile(BytesIO(exported)) as z:
   assert set(z.namelist())==set(files)
   for path,value in files.items():assert z.read(path).decode()==value
  # Re-import archive produced by the app itself, with no model send.
  q.fill('/import app');q.press('Enter');picker.set_input_files(payload(exported))
  expect(d.get_by_role('status')).to_contain_text('3 source files ready to review')
  d.get_by_label('Imported project name').fill('Round trip')
  d.get_by_role('button',name='Add local project to new chat').click()
  expect(card).to_contain_text('Web app · 3 files')
  assert json.loads(page.evaluate('active.at(-1).content'))==files and page.evaluate('chats.length')==2
  page.reload();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(card).to_contain_text('Web app · 3 files')
  assert json.loads(page.evaluate('active.at(-1).content'))==files
  assert not requests and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS stored/deflate, root strip, traversal/duplicate/symlink/credential/CRC/size/flag rejection, actual export/re-import, preview and reload')
  page.close()
 b.close()
