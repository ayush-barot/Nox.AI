"""Synthetic browser fixtures; no network providers or user data."""
import os, json
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':810})
  errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url)
  page.set_default_timeout(5000)
  page.evaluate("""()=>{localStorage.nox=JSON.stringify([
  [{role:'user',content:'First story',chatId:'a'},{role:'assistant',content:'Answer A'}],
  [{role:'user',content:'Second story',chatId:'b'},{role:'assistant',content:'Answer B'}]
  ]);localStorage['biz.nox']=JSON.stringify([[{role:'user',content:'Business only',chatId:'a'}]])}""")
  page.reload()
  def open_title(t):
   if not page.locator('#side').is_visible():page.locator('#menu').click()
   page.get_by_role('button',name=t,exact=True).click()
  open_title('First story')
  page.fill('#q','draft alpha')
  open_title('Second story')
  expect(page.locator('#q')).to_have_value('')
  page.fill('#q','draft beta')
  page.reload()
  expect(page.locator('#q')).to_have_value('draft beta')
  open_title('First story')
  expect(page.locator('#q')).to_have_value('draft alpha')
  # Actual UI checkbox/action guard: temporary content never reaches session storage.
  page.evaluate("$('temp').onclick()")
  expect(page.locator('#q')).to_have_value('')
  page.fill('#q','temporary-secret-fixture')
  assert 'temporary-secret-fixture' not in page.evaluate('JSON.stringify(sessionStorage)')
  page.on('dialog',lambda d:d.accept())
  page.evaluate("$('temp').onclick()")
  expect(page.locator('#q')).to_have_value('')
  open_title('First story')
  expect(page.locator('#q')).to_have_value('draft alpha')
  # Branch copies the prefix with a unique ID and keeps original and draft.
  page.evaluate('fork(2,false,true)')
  assert page.evaluate("chats.length===3 && chats[0][0].chatId!=='a' && chats[0][1].content==='Answer A'")
  page.fill('#q','branch draft')
  open_title('First story')
  expect(page.locator('#q')).to_have_value('draft alpha')
  page.reload()
  expect(page.locator('#q')).to_have_value('draft alpha')
  # Attachments are not silently dropped by navigation without consent.
  page.evaluate("attachPages([{name:'test.txt',text:'fixture'}])")
  assert page.evaluate("doc.length>0")
  open_title('Second story')
  expect(page.locator('#q')).to_have_value('draft beta')
  assert page.evaluate("doc===''")
  # Deleting active chat removes only its own draft.
  page.evaluate("$('del').onclick()")
  assert page.evaluate("!chats.some(c=>meta(c).chatId==='b') && !Object.keys(sessionStorage).some(k=>k.endsWith('chat:b'))")
  open_title('First story')
  expect(page.locator('#q')).to_have_value('draft alpha')
  page.goto(url+'#business')
  page.reload()
  assert 'draft alpha' not in page.locator('#q').input_value()
  assert not errors,errors
  page.close()
  print(width,'PASS per-chat draft recovery, temporary exclusion, branch, attachment and deletion; workspace isolation')
 # Two managed-account scopes in one synthetic browser tab.
 page=browser.new_page()
 page.add_init_script("window.noxIdentity52={account:new URLSearchParams(location.search).get('account')==='B'?'b'.repeat(64):'a'.repeat(64)}")
 page.goto(url+'?account=A')
 page.evaluate("localStorage.nox=JSON.stringify([[{role:'user',content:'Account A',chatId:'same'}]])")
 page.reload();page.locator('.title23').filter(has_text='Account A').click();page.fill('#q','A private synthetic draft')
 page.goto(url+'?account=B')
 expect(page.locator('#q')).to_have_value('')
 assert page.evaluate("!JSON.stringify(localStorage).includes('Account A') && !JSON.stringify(sessionStorage).includes('A private synthetic draft')")
 page.evaluate("localStorage.nox=JSON.stringify([[{role:'user',content:'Account B',chatId:'same'}]])")
 page.reload();page.locator('.title23').filter(has_text='Account B').click();page.fill('#q','B synthetic draft')
 page.goto(url+'?account=A')
 expect(page.locator('#q')).to_have_value('A private synthetic draft')
 assert 'B synthetic draft' not in page.evaluate('JSON.stringify(sessionStorage)')
 page.close()
 print('PASS two managed accounts: same chat ID, isolated drafts')
 browser.close()
server.shutdown()
