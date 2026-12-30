"""Responsive GitHub writer UI; synthetic API responses, no external write."""
import os,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844})
  calls=[];errors=[];model_calls=[];connected=False
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   global connected
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      b=r.request.post_data_json
      if b.get('messages'):
       model_calls.append(b)
       text='```html\n<h1>New</h1>\n```'
       return r.fulfill(body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':text},{'type':'done'}])+'\n',content_type='application/x-ndjson')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'88'})
    if path=='api/github-write':
     b=r.request.post_data_json;calls.append(b);op=b['op']
     if op=='connect':connected=True;assert b['repo']=='sample/fixture'
     if op=='disconnect':connected=False
     if op in ('status','connect','disconnect'):return r.fulfill(json={'connected':connected,'login':'sample','repo':'sample/fixture','defaultBranch':'main','expiresAt':int(time.time()*1000)+1800000})
     if op=='browseFiles':
      assert b['branch']=='main' and b['filter']=='index' and b['confirm']
      return r.fulfill(json={'repo':'sample/fixture','branch':'main','expected':'1'*40,'files':[{'path':'index.html','size':3,'selection':'fixture-file'}]})
     if op=='readFile':
      assert b['branch']=='main' and b['selection']=='fixture-file' and b['confirm']
      return r.fulfill(json={'path':'index.html','content':'old','expected':'1'*40,'sha':'3'*40})
     if op=='review':return r.fulfill(json={'repo':'sample/fixture','branch':'main','expected':'1'*40,'review':'fixture-lease','files':[{'path':'index.html','kind':'Replace','previous':'old'}]})
     if op=='commit':
      assert b['confirm'] and b['review']=='fixture-lease' and b['files']==[{'path':'index.html','content':'<h1>New</h1>'}]
      return r.fulfill(json={'pushed':True,'sha':'2'*40,'repo':'sample/fixture','branch':'main','url':'https://github.com/sample/fixture/commit/'+'2'*40})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('connectedApps').showModal()")
  page.locator('#connectedApps').get_by_text('GitHub commit and push',exact=True).click()
  panel=page.locator('#githubWrite82')
  expect(panel).to_be_visible();expect(panel).to_contain_text('Not connected')
  panel.get_by_label('Target GitHub repository').fill('sample/fixture')
  panel.get_by_label('GitHub fine-grained token').fill('github_pat_'+'a'*44)
  panel.get_by_role('button',name='Connect selected repository').click()
  expect(panel).to_contain_text('sample · sample/fixture')
  expect(panel.get_by_label('GitHub fine-grained token')).to_have_value('')
  panel.get_by_label('Commit message').fill('Update site')
  panel.get_by_text('Browse connected repository source files',exact=True).click()
  panel.get_by_label('Filter repository paths').fill('index')
  panel.get_by_role('button',name='Browse branch files').click()
  panel.get_by_role('button',name='Load index.html').click()
  expect(panel.get_by_label('File path')).to_have_value('index.html')
  expect(panel.get_by_label('File content')).to_have_value('old')
  panel.get_by_text('AI-assisted source edit',exact=True).click()
  panel.get_by_label('AI source edit request').fill('Replace the heading')
  panel.get_by_role('button',name='Draft AI edit request').click()
  expect(page.locator('#q')).to_have_value(__import__('re').compile('^Only give code'))
  assert 'Replace the heading' in page.locator('#q').input_value() and not model_calls
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false)")
  page.locator('#q').press('Enter')
  expect(page.locator('#thread')).to_contain_text('<h1>New</h1>')
  assert len(model_calls)==1 and 'Replace the heading' in model_calls[0]['messages'][-1]['content']
  page.evaluate("$('connectedApps').showModal()")
  page.locator('#connectedApps').get_by_text('GitHub commit and push',exact=True).click()
  expect(panel.get_by_role('button',name='Stage returned AI code')).to_be_visible()
  panel.get_by_role('button',name='Stage returned AI code').click()
  expect(panel.get_by_label('File path')).to_have_value('index.html')
  expect(panel.get_by_label('File content')).to_have_value('<h1>New</h1>')
  assert all(c['op']!='commit' for c in calls)

  panel.get_by_role('button',name='Review changes').click()
  expect(panel).to_contain_text('Before (current branch)')
  expect(panel).to_contain_text('<h1>New</h1>')
  push=panel.get_by_role('button',name='Commit & push')
  expect(push).to_be_disabled()
  panel.get_by_label('I reviewed these exact files and branch').check()
  expect(push).to_be_enabled();push.click()
  expect(panel.get_by_text('View GitHub commit')).to_be_visible()
  assert [x['op'] for x in calls]==['status','connect','browseFiles','readFile','status','review','commit'],calls
  assert not page.evaluate("JSON.stringify(localStorage)").find('github_pat_')>=0
  assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  assert not errors,errors
  print(width,'PASS explicit AI edit draft, exact matching response staging, reviewed push')
  page.close()
 browser.close()
