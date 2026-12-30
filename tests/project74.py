"""Synthetic scoped project memory, library and actual cloud payload regression."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844})
  errors=[];payloads=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='GET':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'66'})
     body=r.request.post_data_json
     if body.get('messages'):
      payloads.append(body['messages'])
      return r.fulfill(body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':'Fixture answer.'},{'type':'done'}])+'\n',content_type='application/x-ndjson')
     return r.fulfill(json={})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.goto('https://nox.devs.surf/')
  page.evaluate("""()=>{
   localStorage.projects=JSON.stringify(['Alpha','Beta'])
   localStorage.nox=JSON.stringify([
    [{role:'user',content:'Alpha chat',project:'Alpha',chatId:'alpha'},{role:'assistant',content:'Alpha reply'}],
    [{role:'user',content:'Beta chat',project:'Beta',chatId:'beta'},{role:'assistant',content:'Beta reply'}],
    [{role:'user',content:'General chat',chatId:'general'},{role:'assistant',content:'General reply'}]])
   localStorage.memories=JSON.stringify([
    {id:'a',text:'fixture budget ALPHA_PRIVATE',source:'Manual',created:'2026-12-30',project:'Alpha',enabled:true},
    {id:'b',text:'fixture budget BETA_PRIVATE',source:'Manual',created:'2026-12-30',project:'Beta',enabled:true},
    {id:'g',text:'fixture budget GENERAL_PRIVATE',source:'Manual',created:'2026-12-30',enabled:true}])
   localStorage.noxShelf=JSON.stringify([{name:'Alpha file',text:'ALPHA_FILE',project:'Alpha'},{name:'Beta file',text:'BETA_FILE',project:'Beta'},{name:'General file',text:'GENERAL_FILE'}])
   localStorage.recall41='yes'
  }""")
  page.reload()
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  def show(name):
   if not page.locator('#side').is_visible():page.locator('#menu').click()
   page.get_by_role('button',name=name,exact=True).click()
  for label,own,others in [('Alpha chat','ALPHA_PRIVATE',['BETA_PRIVATE','GENERAL_PRIVATE']),('Beta chat','BETA_PRIVATE',['ALPHA_PRIVATE','GENERAL_PRIVATE']),('General chat','GENERAL_PRIVATE',['ALPHA_PRIVATE','BETA_PRIVATE'])]:
   show(label)
   page.evaluate("$('prefs').onclick()")
   expect(page.locator('#memoryList')).to_contain_text(own)
   for o in others:expect(page.locator('#memoryList')).not_to_contain_text(o)
   page.evaluate("$('box').close();$('library').onclick()")
   expect(page.locator('#saved')).to_contain_text(label.split()[0]+' file')
   for name in ['Alpha','Beta','General']:
    if not label.startswith(name):expect(page.locator('#saved')).not_to_contain_text(name+' file')
   page.evaluate("$('lib').close()")
   page.locator('#q').fill('Explain my fixture budget constraints.')
   page.locator('#q').press('Enter')
   expect(page.locator('#thread')).to_contain_text('Fixture answer.')
   assert payloads, 'No actual request was made'
   body=json.dumps(payloads[-1]);assert own in body
   assert all(o not in body for o in others),body
  # Branch an Alpha first turn from the all-chat list; it must not silently become General.
  show('Alpha chat')
  page.evaluate("fork(0,false,true)")
  assert page.evaluate("project74()==='Alpha'")
  page.evaluate("addMemory('fixture budget NEW_ALPHA','Manual')")
  all_rows=page.evaluate("JSON.parse(localStorage.memories)")
  assert next(m for m in all_rows if m['text'].endswith('NEW_ALPHA'))['project']=='Alpha'
  assert len(all_rows)==4
  page.evaluate("attachPages([{name:'Saved alpha.txt',text:'ALPHA_NEW_FILE'}]);$('library').onclick();$('stash').click();$('lib').close()")
  assert page.evaluate("scopedShelf74().some(f=>f.project==='Alpha'&&f.name.includes('Saved alpha'))")
  # Real IndexedDB knowledge records are separate by project, including backups.
  page.evaluate("async()=>{await NoxAdvanced.save('Personal',[{name:'Alpha knowledge',text:'ALPHA_KNOWLEDGE'}],null,'Alpha');await NoxAdvanced.save('Personal',[{name:'Beta knowledge',text:'BETA_KNOWLEDGE'}],null,'Beta');await NoxAdvanced.save('Personal',[{name:'General knowledge',text:'GENERAL_KNOWLEDGE'}],null)}")
  assert page.evaluate("async()=>{const a=await NoxAdvanced.list('Personal','Alpha');return a.length===1&&a[0].name==='Alpha knowledge'}")
  assert page.evaluate("async()=>{try{const a=(await NoxAdvanced.list('Personal','Alpha'))[0];await NoxAdvanced.remove('Personal',a.id,'Beta');return false}catch{return true}}")
  assert page.evaluate("async()=>{const a=await NoxAdvanced.list('Personal','Alpha'),b=NoxAdvanced.knowledgeExport('Personal',a,'Alpha');try{NoxAdvanced.validateKnowledge(b,'Personal','Beta');return false}catch{return b.project==='Alpha'}}")
  page.evaluate("openChat([],false,{temporary:true})")
  assert page.evaluate("getMemories().length===0 && scopedShelf74().length===0 && doc===''")
  assert not errors,errors
  print(width,'PASS project-scoped memory, file library, actual cloud payload, first-turn branch and temporary isolation')
  page.close()
 browser.close()
