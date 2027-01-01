"""Synthetic hosted API in independent phone/desktop contexts; virtual clock tests
30-second polling cadence without external traffic or waiting real minutes."""
from pathlib import Path
import os,copy
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 state={'name':'Follow fixture','revision':1,'exp':2000000000000,'accessMode':'account-v1','items':[{'id':'note1','kind':'note','author':'Owner','time':123456789,'text':'Original note'}]}
 pages=[];events=[];revoked=False
 for width,role,acct in [(390,'owner','a'*64),(1280,'editor','b'*64)]:
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  page.clock.install()
  page.on('dialog',lambda d:d.accept())
  def route(r,req=None,*,role=role,acct=acct):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'account':acct,'version':'131'})
   if path=='api/projects':
    data=r.request.post_data_json;events.append((role,data['op']));assert data['accountBinding']==acct
    if revoked and role=='editor':return r.fulfill(status=403,json={'error':'Project unavailable or access revoked.'})
    if data['op']=='status':return r.fulfill(json={'revision':state['revision'],'role':role,'accessMode':'account-v1'})
    if data['op']=='edit':
     if data['revision']!=state['revision']:return r.fulfill(status=409,json={'error':'Stale revision'})
     state['items'][0]['text']=data['text'];state['revision']+=1
    elif data['op']!='read':raise AssertionError(data)
    out=copy.deepcopy(state);out['role']=role
    if role=='owner':out['members']=[]
    return r.fulfill(json=out)
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("(acct)=>{window.noxIdentity52={account:acct};cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())}",acct)
  page.locator('#plus').click();page.get_by_role('button',name='Shared projects',exact=True).click();d=page.locator('#projects51')
  d.get_by_label('Your project code').fill('fixture-code-'+role);d.get_by_role('button',name='Open board').click()
  expect(d).to_contain_text('revision 1')
  expect(d.get_by_label('Follow shared project changes')).not_to_be_checked()
  pages.append((page,d))
 owner,od=pages[0];editor,ed=pages[1]
 assert events==[('owner','read'),('editor','read')]
 ed.get_by_label('Follow shared project changes').check();editor.clock.run_for(10)
 expect(ed.locator('#followStatus131')).to_contain_text('Following latest revision 1')
 assert events.count(('editor','status'))==1
 owner.locator('#projects51').get_by_role('button',name='Edit note').click();od.get_by_label('Your note draft').fill('Owner edited revision 2');od.get_by_role('button',name='Save note edit').click()
 expect(od).to_contain_text('Note saved · revision 2')
 editor.clock.fast_forward(31000)
 expect(ed.get_by_text('Owner edited revision 2',exact=True)).to_be_visible()
 assert events.count(('editor','status'))==2 and events.count(('editor','read'))==2
 # Dirty edit + separate post text: receiving metadata never reads private note content until explicit review.
 ed.get_by_role('button',name='Edit note').click();ed.get_by_label('Your note draft').fill('Local unsaved edit')
 ed.get_by_label('Write a note or task').fill('Independent unsent post')
 od.get_by_role('button',name='Edit note').click();od.get_by_label('Your note draft').fill('Owner revision 3');od.get_by_role('button',name='Save note edit').click()
 expect(od).to_contain_text('Note saved · revision 3')
 before=events.count(('editor','read'))
 editor.clock.fast_forward(31000)
 expect(ed.locator('#followStatus131')).to_contain_text('Revision 3 available')
 expect(ed.get_by_label('Your note draft')).to_have_value('Local unsaved edit')
 expect(ed.get_by_label('Write a note or task')).to_have_value('Independent unsent post')
 expect(ed.get_by_role('button',name='Save note edit')).to_be_disabled()
 assert events.count(('editor','read'))==before
 ed.get_by_role('button',name='Review latest board').click()
 expect(ed.locator('#boardLatest129')).to_have_text('Owner revision 3')
 expect(ed.get_by_label('Your note draft')).to_have_value('Local unsaved edit')
 expect(ed.get_by_label('Write a note or task')).to_have_value('Independent unsent post')
 ed.get_by_role('button',name='Keep my draft').click();ed.get_by_role('button',name='Save note edit').click()
 expect(ed).to_contain_text('Note saved · revision 4')
 ed.get_by_label('Follow shared project changes').uncheck();before=len(events)
 editor.clock.fast_forward(120000)
 assert len(events)==before
 ed.get_by_label('Follow shared project changes').check();editor.clock.run_for(10)
 expect(ed.locator('#followStatus131')).to_contain_text('Following latest revision 4')
 # A hidden browser document must not make background status requests.
 editor.evaluate("window.fixtureHidden=true;Object.defineProperty(document,'hidden',{get:()=>window.fixtureHidden,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
 before=len(events);editor.clock.fast_forward(90000);assert len(events)==before
 editor.evaluate("window.fixtureHidden=false;document.dispatchEvent(new Event('visibilitychange'))")
 editor.clock.run_for(10);expect(ed.locator('#followStatus131')).to_contain_text('Following latest revision 4')
 assert len(events)==before+1
 revoked=True
 editor.clock.fast_forward(31000)
 expect(ed).to_contain_text('access revoked')
 expect(ed.get_by_label('Your project code')).to_be_visible()
 expect(ed.get_by_label('Follow shared project changes')).to_have_count(0)
 before=len(events);editor.clock.fast_forward(120000);assert len(events)==before
 for page,d in pages:
  page.close()
 browser.close()
 print('390px owner / 1280px editor: opt-in 30s cadence, metadata-only dirty detection, clean refresh, explicit rebase, pause and revocation PASS')
