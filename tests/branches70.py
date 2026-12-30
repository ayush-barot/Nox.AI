"""Saved branch lineage and safe comparison on mobile and desktop."""
import os
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (402,1280):
  page=browser.new_page(viewport={'width':width,'height':874},service_workers='block',accept_downloads=True)
  page.set_default_timeout(7000)
  page.goto(url)
  page.evaluate("""()=>{localStorage.nox=JSON.stringify([[{role:'user',content:'Original story',chatId:'a'},{role:'assistant',content:'Original answer'}]])}""")
  page.reload()
  if page.locator('#side').is_hidden():page.locator('#menu').click()
  page.get_by_role('button',name='Original story',exact=True).click()
  page.fill('#q','original draft')
  page.evaluate('fork(2,false,true)')
  banner=page.locator('#branchBanner70');expect(banner).to_contain_text('Branched from Original story')
  assert page.evaluate("meta(active).branchFrom70==='a' && meta(active).branchAt70===2 && meta(active).chatId!=='a'")
  # Exercise a divergent saved reply using actual on-device arithmetic.
  page.fill('#q','2+3');page.locator('#q').press('Enter')
  expect(page.locator('#thread')).to_contain_text('5')
  expect(banner).to_contain_text('Branched from Original story')
  banner.get_by_role('button',name='Compare original and branch').click()
  box=page.locator('#branches70');expect(box).to_be_visible()
  expect(box).to_contain_text('Shared text-prefix messages')
  expect(box.get_by_label('Original latest reply')).to_have_text('Original answer')
  expect(box.get_by_label('Branch latest reply')).to_contain_text('5')
  with page.expect_download() as dl:box.get_by_role('button',name='Download comparison').click()
  text=Path(dl.value.path()).read_text()
  assert 'Shared text prefix: 2 messages' in text and 'Original answer' in text and '5' in text
  box.get_by_role('button',name='Open original').click()
  expect(page.locator('#q')).to_have_value('original draft')
  expect(banner).to_contain_text('1 linked branch')
  banner.get_by_role('button',name='Open branch').click()
  expect(page.locator('#q')).to_have_value('')
  page.reload();expect(banner).to_contain_text('Branched from Original story')
  assert page.evaluate("chats.find(c=>meta(c).chatId==='a').length===2")
  # Deleting the parent in a synthetic fixture leaves the branch intact and truthful.
  page.evaluate("chats=chats.filter(c=>meta(c).chatId!=='a');persist();render()")
  expect(banner).to_contain_text('Original conversation is no longer on this device.')
  assert banner.get_by_role('button',name='Open original').count()==0
  print(width,'PASS saved branch lineage, divergent reply, local comparison, download, draft recovery, missing original')
  page.close()
 browser.close()
server.shutdown()
