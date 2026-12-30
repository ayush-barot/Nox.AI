"""Mobile and desktop new branch + PR review workflows against synthetic API."""
import os,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844});calls=[];errors=[];state={'connected':False}
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  def route(r):
   url=r.request.url
   if url.startswith('https://nox.devs.surf/'):
    path=url.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'78'})
    if path=='api/github-write':
     b=r.request.post_data_json;calls.append(b);op=b['op']
     if op=='connect':state['connected']=True
     if op in ('status','connect'):return r.fulfill(json={'connected':state['connected'],'login':'sample','repo':'sample/fixture','defaultBranch':'main','expiresAt':int(time.time()*1000)+1800000})
     if op=='review':
      assert b['newBranch'] and b['branch']=='feature/new' and b['baseBranch']=='main'
      return r.fulfill(json={'repo':'sample/fixture','branch':'feature/new','source':'main','expected':'1'*40,'review':'lease','files':[{'path':'index.html','kind':'Add','previous':None}]})
     if op=='commit':
      assert b['confirm'] and b['review']=='lease' and b['newBranch']
      return r.fulfill(json={'pushed':True,'repo':'sample/fixture','branch':'feature/new','sha':'2'*40,'url':'https://github.com/sample/fixture/commit/'+'2'*40})
     if op=='reviewPR':
      assert b['headBranch']=='feature/new' and b['baseBranch']=='main' and b['title']=='Review site' and b['body']=='Tested locally.'
      return r.fulfill(json={'repo':'sample/fixture','headSHA':'2'*40,'baseSHA':'1'*40,'ahead':1,'behind':0,'review':'pr-lease','comparisonURL':'https://github.com/sample/fixture/compare/'+'1'*40+'...'+'2'*40,'files':[{'path':'index.html','status':'added','additions':1,'deletions':0}]})
     if op=='createPR':
      assert b['confirm'] and b['review']=='pr-lease' and b['title']=='Review site'
      return r.fulfill(json={'created':True,'number':5,'exactHeads':True,'url':'https://github.com/sample/fixture/pull/5'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('connectedApps').showModal()")
  page.locator('#connectedApps').get_by_text('GitHub commit and push',exact=True).click()
  panel=page.locator('#githubWrite82');expect(panel).to_contain_text('Not connected')
  panel.get_by_label('Target GitHub repository').fill('sample/fixture');panel.get_by_label('GitHub fine-grained token').fill('github_pat_'+'a'*44)
  panel.get_by_role('button',name='Connect selected repository').click();expect(panel).to_contain_text('sample · sample/fixture')
  panel.get_by_label('Branch name',exact=True).fill('feature/new');panel.get_by_label('Create new branch').check();expect(panel.get_by_label('Source branch',exact=True)).to_have_value('main')
  panel.get_by_label('Commit message').fill('Update site');panel.get_by_label('File path').fill('index.html');panel.get_by_label('File content').fill('<h1>New</h1>')
  panel.get_by_role('button',name='Review changes').click();expect(panel).to_contain_text('new feature/new from main')
  panel.get_by_label('I reviewed these exact files and branch').check();panel.get_by_role('button',name='Commit & push').click()
  expect(panel.get_by_text('View GitHub commit')).to_be_visible()
  panel.get_by_role('button',name='Review an optional pull request').click()
  expect(panel.get_by_label('PR source branch')).to_have_value('feature/new');expect(panel.get_by_label('PR destination branch')).to_have_value('main')
  panel.get_by_label('PR title').fill('Review site');panel.get_by_label('PR description').fill('Tested locally.')
  panel.get_by_role('button',name='Review pull request',exact=True).click();expect(panel).to_contain_text('1 ahead / 0 behind')
  create=panel.get_by_role('button',name='Create pull request',exact=True);expect(create).to_be_disabled()
  panel.get_by_label('I reviewed this exact pull request').check();expect(create).to_be_enabled();create.click()
  expect(panel.get_by_text('Open GitHub pull request')).to_be_visible()
  assert [x['op'] for x in calls]==['status','connect','review','commit','reviewPR','createPR'],calls
  assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');assert not errors,errors
  print(width,'PASS branch creation review + optional reviewed PR workflow')
  page.close()
 browser.close()
