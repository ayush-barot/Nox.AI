"""Optional mobile multiline Return preference; default and desktop unchanged."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,402):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  reqs=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      reqs.append(body);events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':'Test response'},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'107'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');expect(q).to_have_attribute('enterkeyhint','send')
  q.fill('Default return fixture');q.press('Enter')
  expect(page.locator('#thread')).to_contain_text('Test response');assert len(reqs)==1
  def settings():
   page.locator('#menu').click();page.locator('#settings').click()
   page.locator('#settings57').get_by_role('button',name='Personalization',exact=True).click()
  settings();sw=page.get_by_role('switch',name='Return key adds new line');expect(sw).not_to_be_checked()
  sw.check();expect(q).to_have_attribute('enterkeyhint','enter');page.get_by_role('button',name='Close Settings').click()
  q.fill('Line one');q.press('End');q.press('Enter');q.type('Line two')
  expect(q).to_have_value('Line one\nLine two');assert len(reqs)==1
  q.press('Control+Enter');expect(page.locator('#thread').get_by_text('Test response',exact=True)).to_have_count(2);assert len(reqs)==2
  page.reload();page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(q).to_have_attribute('enterkeyhint','enter')
  settings();expect(sw).to_be_checked();page.get_by_role('button',name='Close Settings').click()
  # Desktop retains original send behavior even when phone preference is on.
  page.set_viewport_size({'width':1280,'height':844});expect(q).to_have_attribute('enterkeyhint','send')
  q.fill('Desktop return fixture');q.press('Enter')
  expect(page.locator('#thread').get_by_text('Test response',exact=True)).to_have_count(3);assert len(reqs)==3
  page.set_viewport_size({'width':width,'height':844});expect(q).to_have_attribute('enterkeyhint','enter')
  settings();sw.uncheck();expect(q).to_have_attribute('enterkeyhint','send');page.get_by_role('button',name='Close Settings').click()
  q.fill('Restored return fixture');q.press('Enter')
  expect(page.locator('#thread').get_by_text('Test response',exact=True)).to_have_count(4);assert len(reqs)==4
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS default send, optional newline, Ctrl+Enter, persistence, desktop unaffected, restore')
  page.close()
 b.close()
