"""Reference-style Nox Space and plugin directory using synthetic local data."""
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
import os,re
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w,h in [(402,874),(1280,820)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},service_workers='block')
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  def side():
   if page.locator('#side').is_hidden():page.locator('#menu').click()
  def click_tab(id):side();page.locator('#'+id).click()
  click_tab('spaceBtn21')
  space=page.locator('#space21')
  expect(space.get_by_role('heading',name='Welcome to Nox Space')).to_be_visible()
  expect(space.locator('canvas.stars62')).to_be_visible()
  bounds=space.bounding_box()
  if w<700:assert bounds['width']>=400 and bounds['height']>=870,bounds
  else:assert 270<bounds['x']<330 and bounds['width']>900,bounds
  space.get_by_role('button',name='Continue to Space').click()
  expect(space.get_by_role('heading',name='Workspace tools')).to_be_visible()
  expect(space.get_by_role('button',name='Library',exact=True)).to_be_visible()
  space.get_by_role('button',name='Library',exact=True).click()
  expect(page.locator('#lib')).to_be_visible()
  if w<700:page.locator('#lib .nav59 button[aria-label="Back"]').click();expect(space).to_be_visible();space.locator('.nav59 [aria-label="Back"]').click()
  else:page.locator('#lib button.close').click()
  click_tab('spaceBtn21');expect(space.get_by_role('heading',name='Workspace tools')).to_be_visible();expect(space.get_by_role('button',name='Continue to Space')).to_have_count(0)
  if w<700:space.locator('.nav59 [aria-label="Back"]').click()
  click_tab('pluginsBtn21')
  catalog=page.locator('#plugins21');expect(catalog.get_by_role('heading',name='Popular')).to_be_visible();expect(catalog.get_by_role('heading',name='Nox built-in tools')).to_be_visible()
  search=catalog.get_by_role('searchbox',name='Search plugins and skills')
  search.fill('Google Calendar');expect(catalog.get_by_role('button',name='Google Calendar unavailable')).to_be_disabled();expect(catalog.get_by_text('Gmail',exact=True)).to_have_count(0)
  search.fill('Gmail');expect(catalog.get_by_role('button',name='Manage Gmail')).to_be_visible()
  search.fill('Website builder');expect(catalog.get_by_role('button',name='Add Website builder to My tools')).to_be_visible()
  catalog.get_by_role('button',name='Add Website builder to My tools').click()
  expect(catalog.get_by_role('button',name='Remove Website builder from My tools')).to_be_visible()
  catalog.get_by_role('button',name='Manage',exact=True).click();expect(catalog.get_by_role('heading',name='My tools')).to_be_visible();expect(catalog.get_by_role('button',name='Open Website builder')).to_be_visible()
  catalog.get_by_role('button',name='Show all').click();catalog.get_by_role('button',name='Skills',exact=True).click();expect(catalog.get_by_role('button',name='Create custom skill')).to_be_visible()
  catalog.get_by_role('button',name='Create custom skill').click();expect(page.locator('#agents')).to_be_visible()
  if w<700:page.locator('#agents .nav59 [aria-label="Back"]').click();expect(catalog).to_be_visible();catalog.locator('.nav59 [aria-label="Back"]').click()
  else:page.locator('#agents button.close').click()
  click_tab('pluginsBtn21');expect(catalog.get_by_role('searchbox')).to_be_visible()
  catalog.get_by_role('button',name='Manage',exact=True).click();expect(catalog.get_by_role('button',name='Open Website builder')).to_be_visible()
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(w,'PASS Space welcome, dashboard, real Library, plugin search, unavailable connector, favorites, skills and back navigation',flush=True)
  ctx.close()
 browser.close()
server.shutdown()
