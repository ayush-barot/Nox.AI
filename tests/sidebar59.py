"""Mobile navigation checks using a local fixture; no provider calls or real account data."""
from pathlib import Path
import os,re
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0), partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':402,'height':874},is_mobile=True,has_touch=True, service_workers='block')
 page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 def side():
  if page.locator('#side').is_hidden():page.locator('#menu').click()
 def check(id):
  d=page.locator('#'+id)
  expect(d).to_be_visible();expect(d).to_have_class(re.compile('sidePage59'))
  rect=d.bounding_box();assert rect['width']>=400 and rect['height']>=870,(id,rect)
  expect(d.locator('.nav59 [aria-label="Back"]')).to_be_visible()
  if id=='space21':
   welcome=d.get_by_role('button',name='Continue to Space')
   if welcome.is_visible():welcome.click()
  print('PASS fullscreen',id,flush=True)
  return d
 def back(d):d.locator('.nav59 [aria-label="Back"]').click()
 def close(d):d.locator('.nav59 [aria-label="Close screen"]').click()
 for button,did in [('brand','hub'),('spaceBtn21','space21'),('pluginsBtn21','plugins21'),('projects','organize'),('more21','moreMobile59')]:
  side();page.locator('#'+button).click();d=check(did);back(d);expect(page.locator('#side')).to_be_visible()
 side();page.locator('#spaceBtn21').click();d=check('space21');d.get_by_role('button',name='Library',exact=True).click();child=check('lib');back(child);d=check('space21');close(d);expect(page.locator('#side')).to_be_hidden()
 side();page.locator('#pluginsBtn21').click();d=check('plugins21');d.get_by_role('button',name='Open Explore GPTs',exact=True).click();child=check('agents');back(child);d=check('plugins21');close(d)
 side();page.locator('#more21').click();d=check('moreMobile59');d.get_by_role('button',name='Maps',exact=True).click();child=check('map21');back(child);d=check('moreMobile59');d.get_by_role('button',name='Customize sidebar').click();child=check('custom21');back(child);d=check('moreMobile59');close(d)
 side();page.locator('#searchToggle').click();expect(page.locator('#find')).to_be_visible();page.locator('#searchToggle').click()
 # Enumerate remaining navigation affordances by their displayed labels;
 # no form submission or real connector call.
 for root_id,root_button,names in [
   ('space21','spaceBtn21',['Projects','Ask your files','Knowledge collections','Canvas files & revisions','Canvas']),
   ('plugins21','pluginsBtn21',['All tools','Connected apps','Model routing','OAuth account connections','Scheduled model prompts','AI agent planner']),
   ('moreMobile59','more21',['Sites','Scheduled','Deep research'])]:
  for name in names:
   side();page.locator('#'+root_button).click();root_dialog=check(root_id)
   target=('Details '+name if name in ['OAuth account connections','Scheduled model prompts','AI agent planner'] else 'Open '+name) if root_id=='plugins21' else name
   root_dialog.get_by_role('button',name=target,exact=True).click()
   opened=page.locator('dialog[open]').evaluate_all('(ds)=>ds.map(d=>({id:d.id,cls:d.className}))')
   print('ROUTE',name,opened,flush=True)
   assert opened,name
   child=opened[-1]['id']
   if child!=root_id:
    d=check(child);close(d)
   else:close(root_dialog)
 side();page.locator('#dot20').click();expect(page.locator('main')).to_have_class(re.compile('dot25'))
 side();page.locator('#fresh').click();page.locator('#q').fill('What is 2 + 2?');page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('2 + 2 = 4')
 side();page.locator('.dots23').first.click()
 expect(page.locator('#actions23')).to_be_visible();assert page.locator('#actions23').bounding_box()['width']>=400
 page.locator('#actions23').get_by_role('button',name='Rename',exact=False).click()
 d=check('renameBox23');back(d);expect(page.locator('#side')).to_be_visible()
 print('PASS mobile saved-chat actions and rename navigation',flush=True)
 side();page.locator('#settings').click();expect(page.locator('#settings57')).to_be_visible();expect(page.locator('#account')).not_to_have_class(re.compile('sidePage59'));page.get_by_role('button',name='Cloud & Storage',exact=True).click();page.get_by_role('button',name='Private cloud sync',exact=True).click()
 expect(page.locator('#sync46')).to_be_visible();option=page.get_by_role('checkbox',name='Include saved Space Pages (separate encrypted v2 workspace)')
 expect(option).not_to_be_checked();option.check();expect(option).to_be_checked();option.uncheck()
 page.locator('#sync46').evaluate('(d)=>d.close()')
 print('PASS opt-in Pages sync profile control')

 print('PASS settings hierarchy unaffected',flush=True)
 page.set_viewport_size({'width':1280,'height':800});page.reload();page.locator('#spaceBtn21').click();expect(page.locator('#space21')).to_be_visible();assert 'sidePage59' not in (page.locator('#space21').get_attribute('class') or '');print('PASS desktop unchanged')
 assert not [e for e in errors if 'Service worker is disabled' not in e],errors
 browser.close()
server.shutdown()
