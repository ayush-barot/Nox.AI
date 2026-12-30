"""Test modern nav on touch viewport, existing route interoperability, desktop untouched."""
from pathlib import Path
import os
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':402,'height':874},is_mobile=True,has_touch=True,service_workers='block')
 page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 nav=page.locator('#tabbar63');more=page.locator('#more63')
 expect(nav).to_be_visible()
 expect(nav.get_by_role('button',name='Home',exact=True)).to_be_visible()
 expect(nav.get_by_role('button',name='Dot',exact=True)).to_be_visible()
 expect(nav.get_by_role('button',name='Projects',exact=True)).to_be_visible()
 q=page.locator('#q');q.fill('Unsent audit draft')
 nav.get_by_role('button',name='More',exact=True).click()
 expect(more).to_be_visible();assert more.bounding_box()['height']>=870
 more.get_by_role('button',name='Pin Space',exact=True).click()
 more.get_by_role('button',name='Pin Plugins',exact=True).click()
 more.get_by_role('button',name='Replace Projects with Plugins',exact=True).click()
 more.get_by_role('button',name='Close More').click()
 expect(q).to_have_value('Unsent audit draft')
 expect(nav.get_by_role('button',name='Space',exact=True)).to_be_visible()
 expect(nav.get_by_role('button',name='Plugins',exact=True)).to_be_visible()
 expect(nav.get_by_role('button',name='Projects',exact=True)).to_have_count(0)
 nav.get_by_role('button',name='Plugins',exact=True).click()
 expect(page.locator('#plugins21')).to_be_visible();expect(page.locator('#plugins21').get_by_role('heading',name='Plugins')).to_be_visible()
 page.locator('#plugins21').get_by_role('button',name='Close screen').click()
 expect(nav).to_be_visible();expect(q).to_have_value('Unsent audit draft')
 nav.get_by_role('button',name='More',exact=True).click()
 more.get_by_role('button',name='Unpin Plugins',exact=True).click()
 more.get_by_role('button',name='Close More').click()
 expect(nav.get_by_role('button',name='Plugins',exact=True)).to_have_count(0)
 q.fill('');page.reload()
 expect(nav.get_by_role('button',name='Space',exact=True)).to_be_visible()
 nav.get_by_role('button',name='Dot',exact=True).click()
 expect(page.locator('main')).to_have_class(__import__('re').compile('dot25'))
 nav.get_by_role('button',name='Home',exact=True).click()
 expect(page.locator('main')).not_to_have_class(__import__('re').compile('dot25'))
 nav.get_by_role('button',name='More',exact=True).click()
 more.get_by_role('button',name='Switch to classic navigation').click()
 expect(nav).to_be_hidden();page.locator('#menu').click()
 expect(page.locator('#modern63')).to_be_visible();page.locator('#modern63').click();expect(nav).to_be_visible()
 page.set_viewport_size({'width':1280,'height':820});expect(nav).to_be_hidden()
 assert not [e for e in errors if 'Service worker is disabled' not in e],errors
 print('PASS modern mobile navigation, two pins, replace/unpin, draft safe, plugin, Dot/Home, classic restore, desktop')
 browser.close()
server.shutdown()
