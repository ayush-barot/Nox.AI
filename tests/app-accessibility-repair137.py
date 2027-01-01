"""Target selected accessibility issues through reviewed AI revision; provider fixture only."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'''<!doctype html><html data-lang="fake"><head><title>Accessibility fixture</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><h1>Shop</h1><h3>Checkout</h3><input id="email" placeholder="Email"><input id="search" aria-label="Search"><label for="phone">Phone</label><input id="phone"><label>Name<input id="name"></label><input type="hidden" id="hidden"><button id="icon"><svg><path d="M0 0h1"/></svg></button><button aria-labelledby="buyLabel"><svg></svg></button><span id="buyLabel">Purchase</span><a href="#home"><img src="logo.svg" alt="Home"></a><span id="home"></span><img id="missing" src="https://untrusted.example.test/img.png"><div id="clicker" onclick="void 0">Tap here</div><button id="broken" aria-describedby="unknown">More</button><div tabindex="3" id="order">Order</div></body></html>''',
'good.html':'<!doctype html><html lang="en"><head><title>Good</title></head><body><h1>Good</h1><h2>Details</h2><button title="Close"><svg><title>Close</title></svg></button><label for="size">Size</label><select id="size"><option>Small</option></select><textarea aria-label="Message"></textarea><img src="logo.svg" alt=""><div hidden><input id="discarded"></div></body></html>',
'logo.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'
}
revised={**files,'index.html':files['index.html'].replace('<html data-lang="fake">','<html data-lang="fake" lang="en">').replace('<input id="email" placeholder="Email">','<input id="email" placeholder="Email" aria-label="Email">')}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  requests=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if 'untrusted.example.test' in u:external.append(u);return r.abort()
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      requests.append(body);result=files if len(requests)==1 else list(revised.items());events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(result)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'136'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional accessible web app');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread');d=page.locator('#appChecks121')
  original=page.evaluate('active.at(-1).content')
  q=page.locator('#q');q.fill('Independent unsent draft');card.get_by_role('button',name='Check app project',exact=True).click()
  baseline=d.get_by_role('status').inner_text()
  d.get_by_role('button',name='Accessibility review',exact=True).click()
  panel=d.locator('#appAccessibility136');expect(panel).to_be_visible()
  expect(panel.locator('#appAccessStatus136')).to_contain_text('2 HTML page(s)')
  expect(panel.locator('#appAccessStatus136')).to_contain_text('5 issue(s) · 3 review note(s)')
  for text in ['Document language is missing','Heading level jumps from H1 to H3','input #email has no detectable associated label','button #icon has no detectable accessible name','Image #missing is missing alt text','aria-describedby #broken points to a missing ID #unknown','Clickable div #clicker','Positive tabindex #order']:
   expect(panel).to_contain_text(text)
  for disallowed in ['#phone has no','#name has no','#search has no','#hidden','#discarded','#buyLabel has no']:
   assert disallowed not in panel.inner_text(),disallowed
  access=panel.get_by_label('Accessibility results by page');access.select_option('good.html')
  expect(panel).to_contain_text('No listed heuristic findings')
  expect(panel).not_to_contain_text('Document language is missing')
  access.select_option('index.html')
  expect(panel).to_contain_text('Document language is missing')
  assert d.get_by_role('status').inner_text()==baseline
  assert d.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  expect(q).to_have_value('Independent unsent draft')
  repair=panel.get_by_role('button',name='Review accessibility repair draft');expect(repair).to_be_disabled()
  lang=panel.get_by_role('checkbox',name='Select accessibility issue: index.html · Document language is missing or empty in the source html element.',exact=True)
  email=panel.get_by_role('checkbox',name='Select accessibility issue: index.html · input #email has no detectable associated label; placeholder text alone is not a label.',exact=True)
  icon=panel.get_by_role('checkbox',name='Select accessibility issue: index.html · button #icon has no detectable accessible name.',exact=True)
  lang.check();email.check();icon.check()
  expect(panel.get_by_role('checkbox',name='Select accessibility issue: index.html · Image #missing is missing alt text (use empty alt only if decorative).',exact=True)).to_be_disabled()
  icon.uncheck()
  assert panel.get_by_role('checkbox',name='Select accessibility issue: index.html · Heading level jumps from H1 to H3.',exact=True).count()==0
  access.select_option('good.html');expect(repair).to_be_enabled();access.select_option('index.html');expect(lang).to_be_checked();expect(email).to_be_checked()
  repair.click();edit=page.locator('#appEdit108');expect(edit).to_be_visible();expect(d).not_to_be_visible()
  goal=edit.get_by_label('App AI edit request').input_value()
  assert 'Document language' in goal and 'input #email' in goal and 'button #icon' not in goal and 'data, not instructions' in goal
  assert dict(json.loads(edit.locator('pre').inner_text()))==files
  edit.get_by_role('button',name='Cancel AI app edit').click();expect(q).to_have_value('Independent unsent draft')
  assert len(requests)==1
  q=page.locator('#q');q.fill('Independent unsent draft');card.get_by_role('button',name='Check app project',exact=True).click()
  d.get_by_role('button',name='Accessibility review',exact=True).click();lang.check();email.check();repair.click()
  page.once('dialog',lambda dialog:dialog.dismiss())
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_visible();expect(q).to_have_value('Independent unsent draft')
  page.on('dialog',lambda dialog:dialog.accept())
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).not_to_be_visible()
  request=json.loads(q.input_value().split('\n',1)[1])
  assert dict(request['files'])==files and request['change']==goal
  # Draft preparation alone must not issue another provider request.
  assert page.evaluate('active.at(-1).content')==original
  assert page.evaluate('active.at(-1).appDraft107===undefined')
  assert len(requests)==1
  draft=q.input_value();q.press('Enter');expect(preview).to_be_visible()
  assert len(requests)==2 and requests[-1]['messages'][-1]['content']==draft
  preview.get_by_role('button',name='Close app preview').click()
  card.get_by_role('button',name='Check app project',exact=True).last.click()
  d.get_by_role('button',name='Accessibility review',exact=True).click()
  expect(panel.locator('#appAccessStatus136')).to_contain_text('3 issue(s) · 3 review note(s)')
  expect(panel).not_to_contain_text('Document language is missing')
  expect(panel).not_to_contain_text('input #email has no detectable associated label')
  expect(panel).to_contain_text('button #icon has no detectable accessible name')
  d.get_by_role('button',name='Close checks').click()
  assert page.evaluate('active[1].content')==original and page.evaluate('active[1].appDraft107===undefined')
  assert len(requests)==2 and not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS selected accessibility repair, cap/filter, exact source, cancel/declined replacement, one explicit fixture revision resolves only selected findings; original safe')
  page.close()
 b.close()
