"""Exercise all eight Nox presets in desktop and phone-sized browsers.
Uses a hosted-origin fixture and fake streamed chat, never a live provider.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,re
root=Path(__file__).resolve().parents[1]/'dist'
origin='https://nox.devs.surf/'
profiles={
 'auto':('Adaptive','write','auto'),
 'storm':('Advanced work','preview','deep'),
 'hammer':('Quick everyday chat','translate','fast'),
 'iron':('Engineering & development','debug','deep'),
 'strange':('Reasoning & research','compare','deep'),
 'cap':('Planning & productivity','tasks','auto'),
 'widow':('Brief & focused','summary','fast'),
 'hawk':('File evidence','knowledge','none')
}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w,h in [(402,874),(1280,820)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},service_workers='block')
  page=ctx.new_page();page.set_default_timeout(6000);errors=[];requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(r):
   req=r.request;path=req.url.split('?',1)[0].removeprefix(origin)
   if path=='api/chat':
    if req.method=='POST':
     requests.append(req.post_data_json)
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(v) for v in [{'type':'provider','name':'Fixture'},{'type':'chunk','text':'Verified test reply.'},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'54.1','imageAvailable':True})
   if not req.url.startswith(origin):return r.abort()
   f=root/(path or 'index.html')
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.fulfill(status=404,body='')
  page.route('**/*',serve)
  page.goto(origin)
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  expect(page.locator('#profileButton60')).to_have_count(1)
  def pick(id):
   page.locator('#pick24').click()
   page.locator('#choose24').click()
   page.locator('#picker24 button[data-id="'+id+'"]').click()
  def features():
   page.locator('#pick24').click();page.locator('#profileButton60').click();expect(page.locator('#profile60')).to_be_visible()
   return page.locator('#profile60')
  for id,(title,tool,route) in profiles.items():
   pick(id);d=features()
   expect(d).to_contain_text(title);expect(d.locator('[data-tool60="'+tool+'"]')).to_be_visible()
   assert page.evaluate(f"NoxModeProfiles60.route('{id}')")==route
   if w<700:
    box=d.bounding_box();assert box['width']>=400 and box['height']>=870,box
   d.get_by_role('button',name='Close model features').click()
  pick('storm');page.locator('#plus').click();expect(page.locator('#quick45')).to_contain_text('Recommended for Stormbreaker');expect(page.locator('#quick45 [data-recommended62="website"]')).to_be_visible();page.locator('#quick45 [data-recommended62="website"]').click();expect(page.locator('#q')).to_have_value(re.compile('Build a responsive interactive website'));page.locator('#q').fill('');d=features();d.locator('[data-tool60="preview"]').click();expect(page.locator('#preview49')).to_be_visible();page.locator('#preview49 button').first.click()
  pick('iron');d=features();d.locator('[data-tool60="debug"]').click();expect(page.locator('#q')).to_have_value(re.compile('Investigate this bug'))
  pick('hammer');d=features();d.locator('[data-tool60="translate"]').click();expect(page.locator('#q')).to_have_value(re.compile('Investigate this bug'))
  page.locator('#q').fill('Explain the architectural trade-offs of API pagination in detail.')
  page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('Verified test reply')
  assert requests[-1]['deep'] is False,requests
  pick('storm');page.locator('#q').fill('Review the API design and propose a test.');page.locator('#send').click()
  expect(page.locator('#thread')).to_contain_text('Verified test reply');expect(page.locator('#send')).to_be_enabled()
  assert requests[-1]['deep'] is True,requests
  d=features();d.get_by_role('combobox',name='Cloud response route').select_option('fast');expect(d).to_contain_text('Advanced work');d.get_by_role('button',name='Close model features').click()
  page.locator('#q').fill('Give a practical architecture recommendation.');page.locator('#send').click();expect(page.locator('#send')).to_be_enabled()
  assert requests[-1]['deep'] is False,requests
  pick('hawk');d=features();expect(d).to_contain_text('No generative model');assert not d.get_by_role('combobox',name='Cloud response route').count()
  d.locator('[data-tool60="knowledge"]').click();expect(page.locator('#knowledge')).to_be_visible();page.locator('#knowledge .close').click()
  pick('storm')
  expect(page.locator('#status')).not_to_contain_text('512 MB')
  expect(page.locator('#status')).not_to_contain_text('Stormbreaker')
  q=page.locator('#q');expect(q).to_have_attribute('enterkeyhint','send')
  previous=len(requests)
  q.fill('A mobile keyboard regression check.')
  q.press('End');q.press('Shift+Enter');expect(q).to_have_value('A mobile keyboard regression check.\n')
  assert len(requests)==previous
  q.press('Enter')
  expect(q).to_have_value('')
  expect(page.locator('#send')).to_be_enabled()
  assert len(requests)==previous+1,requests
  q.press('Enter');assert len(requests)==previous+1
  print(w,'PASS Enter sends once, Shift+Enter adds line, no model banner',flush=True)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(w,'PASS all eight preset menus, deep/fast routing, preserved draft, preview and file evidence',flush=True)
  ctx.close()
 browser.close()
