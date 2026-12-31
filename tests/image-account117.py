"""Same browser, simulated identities. No real accounts, assets or network providers."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os, json
root=Path(__file__).resolve().parents[1]/'dist'
ids={k:f'00000000-0000-4000-8000-{i:012d}' for i,k in enumerate(['a','b','shared','site','draft','legacy','unknown','new'],1)}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='seed':return r.fulfill(content_type='text/html',body='<html></html>')
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'110'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("""(()=>{const a=new URLSearchParams(location.search).get('account');if(a)window.noxIdentity52={account:a==='legacy'?a:a.repeat(64),name:'Synthetic account'}})()""")
  page.goto('https://nox.devs.surf/seed')
  page.evaluate("""async ids=>{
   const chat=(title,extra)=>[[{role:'user',content:title},{role:'assistant',content:'Fixture',...extra}]]
   localStorage.setItem('account52:'+'a'.repeat(64)+':nox',JSON.stringify(chat('A',{imageIds:[ids.a,ids.shared],sitePhotos75:{0:{id:ids.site,source:'Upload'}}})))
   localStorage.setItem('account52:'+'a'.repeat(64)+':biz.nox',JSON.stringify(chat('A business',{siteDraft90:{code:'<html></html>',photos:{0:{id:ids.draft,source:'Upload'}},updated:1}})))
   localStorage.setItem('account52:'+'b'.repeat(64)+':nox',JSON.stringify(chat('B',{imageRefs:[ids.b,ids.shared]})))
   localStorage.setItem('nox',JSON.stringify(chat('Legacy',{imageId:ids.legacy})))
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('nox-generated-images-v32',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
   await new Promise((resolve,reject)=>{const t=db.transaction('images','readwrite'),s=t.objectStore('images');for(const [k,id] of Object.entries(ids))if(k!=='new')s.put(new Blob([k],{type:'image/png'}),id);s.put({name:'Photo',photo:new Blob(['unassigned wallpaper'],{type:'image/png'}),level:20},'nox.home43');t.oncomplete=resolve;t.onerror=reject});db.close()
  }""",ids)
  def goto(a):
   page.goto('https://nox.devs.surf/?account='+a)
   page.wait_for_function("typeof imageGet32==='function'")
  def read(k):
   return page.evaluate("async id=>{const x=await imageGet32(id);return x instanceof Blob?x.text():x??null}",ids.get(k,k))
  goto('a')
  assert read('a')=='a' and read('site')=='site' and read('draft')=='draft'
  for k in ['b','shared','legacy','unknown','nox.home43']:assert read(k) is None,k
  assert page.evaluate("imageStore110.endsWith('.'+'a'.repeat(64))")
  page.evaluate("async id=>{await imagePut32(id,new Blob(['A new']));await imagePut32('nox.home43',{name:'Default',level:21})}",ids['new'])
  goto('b')
  assert read('b')=='b'
  for k in ['a','site','draft','shared','legacy','unknown','new','nox.home43']:assert read(k) is None,k
  # A late backup importing someone else's old UUID cannot mint a legacy claim.
  page.evaluate("id=>{chats.push([{role:'user',content:'Late backup'},{role:'assistant',content:'Fixture',imageId:id}]);persist()}",ids['a'])
  page.reload()
  assert read('a') is None
  page.evaluate("async id=>{await imagePut32(id,new Blob(['B new']));await imagePut32('nox.home43',{name:'Default',level:55})}",ids['new'])
  goto('a')
  assert read('new')=='A new' and read('a')=='a' and read('nox.home43')['level']==21
  goto('b')
  assert read('new')=='B new' and read('nox.home43')['level']==55
  goto('legacy')
  assert read('legacy')=='legacy' and read('a') is None and read('nox.home43') is None
  # Verify old bytes were not deleted and ambiguous IDs were not claimed.
  assert page.evaluate("""async id=>{const v=await readImage110(await openImageDb110('nox-generated-images-v32'),id);return v instanceof Blob&&await v.text()==='shared'}""",ids['shared'])
  # New unauthenticated/fixture storage cannot read the legacy source.
  page.goto('https://nox.devs.surf/')
  assert read('legacy') is None
  # Snapshot fails closed if corrupt: no attempt to reconstruct later claims.
  page.goto('https://nox.devs.surf/seed')
  page.evaluate("localStorage.setItem('nox.image.legacyOwners110','corrupt')")
  goto('c')
  assert read('unknown') is None
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS legacy migration of unique saved references, duplicate/unowned withheld, late import blocked, new bytes/background separate, reload, legacy and corrupt snapshot')
  page.close()
 browser.close()
