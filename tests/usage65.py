"""Search filters and real device-usage controls with synthetic data only."""
import os,re
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (402,1280):
  page=browser.new_page(viewport={'width':width,'height':874},service_workers='block')
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  page.evaluate("""()=>{chats=[[{role:'user',content:'Alpha chat',pin:true,chatId:'a'},{role:'assistant',content:'Demo'}],[{role:'user',content:'Beta archived chat',archived:true,chatId:'b'},{role:'assistant',content:'Demo'}],[{role:'user',content:'Image chat',chatId:'c'},{role:'assistant',content:'Image',imageId:'test'}]];projects.push('Project Audit');shelf.push({name:'Audit file.txt',text:'demo'});persist();render()}""")
  if width<700:page.locator('#menu').click()
  page.locator('#searchToggle').click()
  filters=page.locator('#filters65');expect(filters).to_be_visible()
  filters.get_by_role('button',name='Projects',exact=True).click()
  expect(page.locator('#recent')).to_contain_text('Project Audit')
  expect(page.locator('#recent')).not_to_contain_text('Alpha chat')
  filters.get_by_role('button',name='Files',exact=True).click()
  expect(page.locator('#recent')).to_contain_text('Audit file.txt')
  filters.get_by_role('button',name='Archived',exact=True).click()
  expect(page.locator('#recent')).to_contain_text('Beta archived chat')
  filters.get_by_role('button',name='Images',exact=True).click()
  expect(page.locator('#recent')).to_contain_text('Image chat')
  filters.get_by_role('button',name='Pinned',exact=True).click()
  expect(page.locator('#pinned20')).to_contain_text('Alpha chat')
  page.locator('#searchToggle').click();expect(filters).to_be_hidden()
  page.evaluate("NoxUsage65.record('Cloud chat','complete','Groq');NoxUsage65.record('Image generation','HTTP 429','Cloudflare')")
  page.evaluate("temporary=true;NoxUsage65.record('Cloud chat','complete','Groq');temporary=false")
  saved=page.evaluate("JSON.parse(localStorage.getItem('usage65'))")
  assert len(saved)==2 and all(set(x)=={'at','kind','status','provider'} for x in saved)
  page.locator('#settings').click()
  if width>=700:
   page.locator('#settings22').click()
  page.get_by_role('button',name='Usage & limits',exact=True).filter(visible=True).click()
  d=page.locator('#usageDialog65');expect(d).to_be_visible()
  expect(d).to_contain_text('HTTP 429');expect(d).to_contain_text('not provider billing')
  expect(d).to_contain_text('not exposed to Nox')
  print(width,'PASS scoped search filters, exact device usage, no temporary usage, honest quota status')
  page.close()
 browser.close()
server.shutdown()
