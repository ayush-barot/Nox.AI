"""Two independent browser profiles; fixture project endpoint, no real cloud storage.
The shipped API handler is independently exercised in board-edit129.mjs."""
import os,copy
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 state={'name':'Fictional shared board','revision':1,'exp':2000000000000,'items':[{'id':'note1','kind':'note','author':'Owner','time':123456789,'text':'Original note','done':False},{'id':'task1','kind':'task','author':'Owner','time':123456789,'text':'Original task','done':False}]}
 pages=[];events=[];revoked=False
 for width,role,acct in [(390,'owner','a'*64),(1280,'editor','b'*64),(390,'viewer','c'*64)]:
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  page.on('dialog',lambda d:d.accept())
  errors=[];page.on('pageerror',lambda e,errors=errors:errors.append(str(e)))
  def handle(r,request=None,*,role=role,acct=acct):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'129','account':acct})
   if path=='api/projects':
    b=r.request.post_data_json;events.append((role,b.copy()))
    assert b.get('accountBinding')==acct
    if revoked and role=='editor':return r.fulfill(status=403,json={'error':'Project unavailable or access revoked.'})
    if b['op']=='read':pass
    elif b['op']=='edit':
     assert role!='viewer'
     if b['revision']!=state['revision']:return r.fulfill(status=409,json={'error':'Project changed.'})
     assert b['item']=='note1';state['items'][0].update(text=b['text'],editedBy=role.title(),editedAt=123456999);state['revision']+=1
    elif b['op']=='toggle':
     assert role!='viewer';state['items'][1]['done']=True;state['revision']+=1
    elif b['op']=='add':
     assert role!='viewer';state['items'].append({'id':'note2','kind':'note','author':role.title(),'time':123456789,'text':b['text'],'done':False});state['revision']+=1
    else:raise AssertionError(b)
    out=copy.deepcopy(state);out.update(role=role)
    if role=='owner':out['members']=[]
    return r.fulfill(json=out)
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',handle);page.goto('https://nox.devs.surf/')
  page.evaluate("(acct)=>{window.noxIdentity52={account:acct};cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())}",acct)
  page.locator('#plus').click();page.get_by_role('button',name='Shared projects',exact=True).click()
  d=page.locator('#projects51');d.get_by_label('Your project code').fill('fixture-code-'+role);d.get_by_role('button',name='Open board').click()
  expect(d).to_contain_text('revision 1')
  assert d.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  pages.append((page,d,errors))
 owner,od,_=pages[0];editor,ed,_=pages[1];viewer,vd,_=pages[2]
 expect(vd.get_by_role('button',name='Edit note')).to_have_count(0)
 od.get_by_role('button',name='Edit note').click();ed.get_by_role('button',name='Edit note').click()
 od.get_by_label('Your note draft').fill('Owner saved revision')
 ed.get_by_label('Your note draft').fill('Editor unsaved draft')
 ed.get_by_label('Write a note or task').fill('Independent new post draft')
 od.get_by_role('button',name='Save note edit').click();expect(od).to_contain_text('Note saved · revision 2')
 ed.get_by_role('button',name='Save note edit').click();expect(ed).to_contain_text('Your edit is still here')
 expect(ed.get_by_label('Your note draft')).to_have_value('Editor unsaved draft')
 expect(ed.get_by_label('Write a note or task')).to_have_value('Independent new post draft')
 expect(ed.get_by_role('button',name='Save note edit')).to_be_disabled()
 ed.get_by_role('button',name='Review latest revision').click()
 expect(ed.locator('#boardLatest129')).to_have_text('Owner saved revision')
 expect(ed.get_by_label('Your note draft')).to_have_value('Editor unsaved draft')
 ed.get_by_role('button',name='Keep my draft').click()
 expect(ed.get_by_role('button',name='Save note edit')).to_be_enabled()
 assert state['items'][0]['text']=='Owner saved revision'
 ed.get_by_role('button',name='Save note edit').click();expect(ed).to_contain_text('Note saved · revision 3')
 expect(ed.get_by_label('Write a note or task')).to_have_value('Independent new post draft')
 vd.get_by_role('button',name='Refresh').click();expect(vd).to_contain_text('Editor unsaved draft')
 expect(vd.get_by_role('button',name='Edit note')).to_have_count(0)
 od.get_by_role('button',name='Refresh').click();expect(od).to_contain_text('Editor unsaved draft')
 od.get_by_role('button',name='Mark done').click();expect(od.get_by_role('button',name='Reopen')).to_be_visible()
 assert state['items'][1]['done']
 # Explicitly choosing latest replaces only the edit draft, not the independent new post.
 ed.get_by_role('button',name='Edit note').click();ed.get_by_label('Your note draft').fill('Discarded draft')
 ed.get_by_role('button',name='Refresh').click()
 expect(ed.locator('#boardLatest129')).to_have_text('Editor unsaved draft')
 ed.get_by_role('button',name='Use latest note').click()
 expect(ed.get_by_label('Your note draft')).to_have_value('Editor unsaved draft')
 expect(ed.get_by_label('Write a note or task')).to_have_value('Independent new post draft')
 ed.get_by_label('Your note draft').fill('Revoked draft')
 revoked=True;ed.get_by_role('button',name='Save note edit').click()
 expect(ed).to_contain_text('access revoked');expect(ed.get_by_label('Your note draft')).to_have_count(0)
 expect(ed).not_to_contain_text('Editor unsaved draft')
 before=len(events)
 owner.evaluate("window.noxIdentity52={account:'f'.repeat(64)}")
 od.get_by_role('button',name='Refresh').click()
 expect(od).to_contain_text('Account changed')
 assert len(events)==before
 for page,d,errors in pages:
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  page.close()
 browser.close()
 print('390px owner / 1280px editor / 390px viewer: stale-save conflict, exact draft preservation and rebase, viewer isolation, task controls, revocation and account-switch guard PASS')
