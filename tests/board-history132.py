"""Shipped board UI, synthetic history endpoint; no production data."""
import os,copy
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  ops=[];prompts=[];acct='a'*64;revoked=False;role='editor'
  state={'name':'History fixture','revision':3,'exp':2000000000000,'accessMode':'account-v1','items':[{'id':'note1','kind':'note','author':'Owner','time':123456789,'text':'Current text','hasHistory':True}]}
  history=[{'id':'v2','text':'Previous text','by':'Owner','at':123456789,'revision':2}]
  def confirm(d):
   prompts.append(d.message)
   if len(prompts)==1:d.dismiss()
   else:d.accept()
  page.on('dialog',confirm)
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'account':acct,'version':'132'})
   if path=='api/projects':
    data=r.request.post_data_json;ops.append(data);assert data['accountBinding']==acct
    if revoked:return r.fulfill(status=403,json={'error':'Project access revoked'})
    if data['op']=='history':
     assert role=='editor'
     return r.fulfill(json={'item':'note1','revision':state['revision'],'current':{'text':state['items'][0]['text'],'by':'Owner','at':123456789},'versions':history})
    if data['op']=='restore':
     assert data['confirm'] is True
     if data['revision']!=state['revision']:return r.fulfill(status=409,json={'error':'Stale revision'})
     assert data['version']=='v2'
     old=state['items'][0]['text'];state['items'][0].update(text='Previous text',restoredFrom=2,editedBy='Editor',editedAt=123456999)
     history.insert(0,{'id':'v4','text':old,'by':'Owner','at':123456999,'revision':state['revision']})
     state['revision']+=1
    elif data['op']!='read':raise AssertionError(data)
    out=copy.deepcopy(state);out.update(role=role)
    return r.fulfill(json=out)
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("(acct)=>{window.noxIdentity52={account:acct};cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())}",acct)
  def open_board():
   page.locator('#plus').click();page.get_by_role('button',name='Shared projects',exact=True).click();d=page.locator('#projects51')
   d.get_by_label('Your project code').fill('fixture-code');d.get_by_role('button',name='Open board').click();return d
  d=open_board();expect(d).to_contain_text('revision 3')
  d.get_by_label('Write a note or task').fill('Independent post draft')
  d.get_by_role('button',name='Version history').click()
  expect(d.locator('#historyCurrent132')).to_have_text('Current text')
  d.get_by_role('button',name='Revision 2 · Owner').click()
  expect(d.locator('#historyPrior132')).to_have_text('Previous text')
  assert state['items'][0]['text']=='Current text'
  d.get_by_role('button',name='Restore as new revision').click()
  assert not [x for x in ops if x['op']=='restore']
  # Another participant writes before the restore; retain selected history and block stale retry.
  state['items'][0]['text']='Another user current text';state['revision']=4
  d.get_by_role('button',name='Restore as new revision').click()
  expect(d).to_contain_text('Reload note history before restoring.')
  expect(d.get_by_role('button',name='Restore as new revision')).to_be_disabled()
  expect(d.get_by_label('Write a note or task')).to_have_value('Independent post draft')
  d.get_by_role('button',name='Reload history').click()
  expect(d.locator('#historyCurrent132')).to_have_text('Another user current text')
  d.get_by_role('button',name='Revision 2 · Owner').click();d.get_by_role('button',name='Restore as new revision').click()
  expect(d).to_contain_text('Version restored as new revision 5')
  expect(d).to_contain_text('Restored from revision 2')
  expect(d.get_by_label('Write a note or task')).to_have_value('Independent post draft')
  assert state['items'][0]['text']=='Previous text'
  d.get_by_role('button',name='Version history').click();expect(d.locator('#historyCurrent132')).to_have_text('Previous text')
  expect(d.get_by_role('button',name='Revision 4 · Owner')).to_be_visible()
  d.get_by_label('Write a note or task').fill('')
  d.get_by_role('button',name='Close history').click();d.get_by_role('button',name='Close',exact=True).click()
  role='viewer';d=open_board();expect(d).to_contain_text('viewer')
  expect(d.get_by_role('button',name='Version history')).to_have_count(0)
  expect(d.get_by_text('Previous text',exact=True)).to_be_visible()
  assert d.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  print(width,'PASS exact old/current review, cancel, stale restore, explicit restore, new-post draft preservation and viewer denial')
  page.close()
 browser.close()
