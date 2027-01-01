"""Account-bound board UI, synthetic endpoint; no real invitation or storage."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  ops=[];prompts=[];acct='a'*64;claimed=False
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
   if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'account':acct,'version':'130'})
   if path=='api/projects':
    data=r.request.post_data_json;ops.append(data);assert data['accountBinding']==acct
    if data['op']=='read':
     return r.fulfill(status=409,json={'code':'claim_required','error':'Invitation not claimed'})
    if data['op']=='claim':
     assert data['confirm'] is True and data['code']=='fictional-claim-code'
     return r.fulfill(json={'name':'Fictional bound board','role':'viewer','revision':3,'exp':2000000000000,'accessMode':'account-v1','items':[{'id':'n','kind':'note','author':'Owner','text':'Visible only after claim','time':123456789}]})
    if data['op']=='create':
     assert data['accountBound'] is True
     return r.fulfill(json={'name':data['name'],'role':'owner','revision':1,'exp':2000000000000,'code':'fictional-code','accessMode':'account-v1','items':[],'members':[]})
    raise AssertionError(data)
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("(acct)=>{window.noxIdentity52={account:acct};cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())}",acct)
  page.locator('#plus').click();page.get_by_role('button',name='Shared projects',exact=True).click();d=page.locator('#projects51')
  expect(d.get_by_label('Bind access to verified account')).to_be_checked()
  d.get_by_label('Your project code').fill('fictional-claim-code');d.get_by_role('button',name='Open board').click()
  expect(d).to_contain_text('Invitation not claimed.')
  assert [x['op'] for x in ops]==['read']
  expect(d).not_to_contain_text('Visible only after claim')
  d.get_by_role('button',name='Open board').click();expect(d).to_contain_text('Visible only after claim')
  assert [x['op'] for x in ops]==['read','read','claim']
  expect(d).to_contain_text('Account-bound access');expect(d.get_by_role('button',name='Edit note')).to_have_count(0)
  d.get_by_role('button',name='Leave board').click()
  d.get_by_label('Project name').fill('Fixture owner board');d.get_by_role('button',name='Create board').click()
  expect(d).to_contain_text('Account-bound access')
  expect(d).to_contain_text('Only your verified account can use it')
  assert d.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  print(width,'PASS default account-bound creation, explicit invite claim decline and accept, viewer access, owner copy instructions')
  page.close()
 b.close()
