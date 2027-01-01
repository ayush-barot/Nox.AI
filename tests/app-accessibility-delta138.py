"""Compare exact sent and returned app accessibility findings, using synthetic provider."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html><head><title>Demo</title></head><body><h1>Demo Home</h1><h3>Details</h3><input placeholder="One"><input placeholder="Two"><button id="stable"></button><a href="menu.html">Menu</a></body></html>',
 'menu.html':'<!doctype html><html lang="en"><head><title>Demo Menu</title></head><body><h1>Demo Menu</h1><button id="back">Back</button><a href="index.html">Home</a></body></html>'
}
prefix='/app revise selected project\n'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  requests=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      requests.append(body);q=body['messages'][-1]['content'];result=files
      if q.startswith(prefix):
       req=json.loads(q[len(prefix):])
       result=[[name,value.replace('<html>','<html lang="en">').replace('<input placeholder="One">','<input placeholder="One" aria-label="First">').replace('<h3>Details</h3>','<h2>Details</h2>') if name=='index.html' else value.replace('id="back"','id="back" aria-describedby="missing" tabindex="2"')] for name,value in req['files']]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(result)},{'type':'done'}])+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'138'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional accessibility comparison app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');expect(panel).to_be_visible();panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 2 files',exact=True).locator('..')
  card.get_by_label('Source file').select_option('1')
  editor=card.get_by_label('File contents');editor.fill(editor.input_value().replace('Demo Menu','Saved Menu'))
  card.get_by_role('button',name='Save project draft').click();expect(card.get_by_role('status')).to_contain_text('Saved local draft')
  original=page.evaluate('JSON.stringify(active[1])')
  card.get_by_role('button',name='AI edit project').click();edit=page.locator('#appEdit108')
  edit.get_by_label('App AI edit request').fill('Improve selected source accessibility and preserve layout.')
  page.once('dialog',lambda d:d.accept());edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden()
  text=page.locator('#q').input_value();assert text.startswith(prefix) and 'Saved Menu' in text;assert len(requests)==1
  page.locator('#q').press('Enter');expect(panel).to_be_visible();panel.get_by_role('button',name='Close app preview').click()
  assert len(requests)==2 and requests[-1]['messages'][-1]['content']==text
  cards=page.locator('#thread').get_by_text('Web app · 2 files',exact=True);expect(cards).to_have_count(2);revised=cards.last.locator('..')
  revised.get_by_role('button',name='Compare AI revision').click()
  review=page.get_by_role('dialog',name='Compare AI revision');review.get_by_role('button',name='Compare accessibility checks').click()
  checks=review.get_by_role('region',name='Accessibility check comparison')
  expect(checks.get_by_role('status')).to_contain_text('Sent: 4 issue(s), 1 review note(s)')
  expect(checks.get_by_role('status')).to_contain_text('Returned: 3 issue(s), 1 review note(s)')
  groups=checks.locator('details')
  expect(groups.nth(0).locator('summary')).to_have_text('No longer listed · 2 issue(s) · 1 review note(s)')
  expect(groups.nth(1).locator('summary')).to_have_text('Still listed · 2 issue(s) · 0 review note(s)')
  expect(groups.nth(2).locator('summary')).to_have_text('Newly listed · 1 issue(s) · 1 review note(s)')
  generic='input has no detectable associated label'
  expect(groups.nth(0).get_by_text(generic,exact=False)).to_have_count(1)
  expect(groups.nth(1).get_by_text(generic,exact=False)).to_have_count(1)
  expect(groups.nth(2)).to_contain_text('aria-describedby #back points to a missing ID #missing.')
  # Both check panels can be switched without mixed result labels.
  review.get_by_role('button',name='Compare static checks').click()
  expect(review.get_by_role('region',name='Static check comparison')).to_be_visible()
  review.get_by_role('button',name='Compare accessibility checks').click()
  expect(checks).to_be_visible()
  # Actual bounded scanner truncation disables individual classification.
  page.evaluate("()=>{window.__realAccess=NoxAppChecks121.inspectAccessibility;NoxAppChecks121.inspectAccessibility=entries=>__realAccess(entries.map(([n,v])=>[n,n==='index.html'?v+'<input>'.repeat(125):v]))}")
  review.get_by_role('button',name='Compare accessibility checks').click()
  expect(checks).to_contain_text('No individual changes classified.')
  expect(checks.locator('details')).to_have_count(0)
  page.evaluate("NoxAppChecks121.inspectAccessibility=window.__realAccess;delete window.__realAccess")
  review.get_by_role('button',name='Compare accessibility checks').click();expect(groups.nth(0).locator('summary')).to_have_text('No longer listed · 2 issue(s) · 1 review note(s)')
  review.get_by_role('button',name='Close review').click()
  # Later working edits must not retroactively hide issue in returned code.
  revised.get_by_label('Source file').select_option(label='index.html')
  ed=revised.get_by_label('File contents');returned=ed.input_value()
  ed.fill(returned.replace('id="stable"','id="stable" aria-label="Later fixed"'))
  revised.get_by_role('button',name='Compare AI revision').click()
  review.get_by_role('button',name='Compare accessibility checks').click()
  expect(checks.get_by_role('status')).to_contain_text('Returned: 3 issue(s), 1 review note(s)')
  review.get_by_role('button',name='Close review').click()
  expect(ed).to_have_value(returned.replace('id="stable"','id="stable" aria-label="Later fixed"'))
  assert len(requests)==2 and page.evaluate('JSON.stringify(active[1])')==original
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact sent/returned accessibility deltas, duplicate counts, new review notes, omitted guard, switch panels and independent working source')
  page.close()
 b.close()
