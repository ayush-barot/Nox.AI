"""Credential-shaped fixture content stays local rather than entering review or model draft."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,time
root=Path(__file__).resolve().parents[1]/'dist'
secrets=['sk-proj-'+'Q'*34,'gsk_'+'R'*40,'AKIA'+'Z'*16,'AIza'+'T'*35,'xoxb-'+'W'*28,'CLOUDFLARE_API_TOKEN="'+'N'*32+'"']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');calls=[];model=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST' and r.request.post_data_json.get('messages'):model.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'197'})
    if path=='api/github-write':
     data=r.request.post_data_json;calls.append(data)
     if data['op'] in ('status','connect'):return r.fulfill(json={'connected':True,'login':'sample','repo':'sample/fixture','defaultBranch':'main','expiresAt':int(time.time()*1000)+1800000})
     if data['op']=='review':return r.fulfill(json={'repo':'sample/fixture','branch':'main','expected':'1'*40,'review':'fixture-lease','files':[{'path':'index.js','kind':'Add','previous':None}]})
     return r.fulfill(status=400,json={'error':'unexpected'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('connectedApps').showModal()")
  page.locator('#connectedApps').get_by_text('GitHub commit and push',exact=True).click();panel=page.locator('#githubWrite82')
  expect(panel).to_contain_text('sample · sample/fixture')
  panel.get_by_label('Commit message').fill('Update code');panel.get_by_label('File path').fill('index.js')
  for secret in secrets:
   assert page.evaluate('s=>NoxBackup.appSecret107(s)',secret)
   panel.get_by_label('File content').fill('// '+secret)
   panel.get_by_role('button',name='Review changes').click();expect(panel).to_contain_text('Potential credential');assert [x['op'] for x in calls]==['status']
  panel.get_by_text('AI-assisted source edit',exact=True).click();panel.get_by_label('AI source edit request').fill('Improve the code')
  panel.get_by_role('button',name='Draft AI edit request').click();expect(panel).to_contain_text('remove secrets');assert not model
  panel.get_by_label('File content').fill('const key=process.env.OPENAI_API_KEY')
  panel.get_by_label('Commit message').fill(secrets[0]);panel.get_by_role('button',name='Review changes').click();expect(panel).to_contain_text('Potential credential');assert len(calls)==1
  panel.get_by_label('Commit message').fill('Safe change');panel.get_by_label('File path').fill(secrets[1]+'.js');panel.get_by_role('button',name='Review changes').click();expect(panel).to_contain_text('Potential credential');assert len(calls)==1
  panel.get_by_label('File path').fill('index.js')
  panel.get_by_role('button',name='Review changes').click();expect(panel).to_contain_text('Review before push')
  assert [x['op'] for x in calls]==['status','review'] and not model and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS local review and AI source preflight blocked additional provider keys, safe env reference reviewed, no write/model request')
  page.close()
 b.close()
