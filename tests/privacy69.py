"""Privacy overview: count-only report, workspace separation and explicit draft clearing."""
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (402,1280):
  page=browser.new_page(viewport={'width':width,'height':874},service_workers='block',accept_downloads=True)
  page.goto(url)
  page.set_default_timeout(6000)
  page.evaluate("""()=>{localStorage.nox=JSON.stringify([[{role:'user',content:'PERSONAL_SECRET_FIXTURE',chatId:'a'},{role:'assistant',content:'Answer'}]]);
    localStorage['biz.nox']=JSON.stringify([[{role:'user',content:'BUSINESS_SECRET_FIXTURE',chatId:'b'}]]);
    localStorage['space.pages66']=JSON.stringify([{id:'p',title:'PAGE_SECRET_FIXTURE',content:'text',parent:null,trash:false,favorite:false,updated:1,versions:[]}]);
    localStorage['account.token.fixture']='TOKEN_SECRET_FIXTURE';sessionStorage['nox.draft67.chat:a']='DRAFT_SECRET_FIXTURE';sessionStorage['biz.nox.draft67.chat:b']='BIZ_DRAFT_SECRET_FIXTURE'}""")
  page.reload()
  # Preserve a regular draft in the current composer and its per-chat slot.
  page.fill('#q','CURRENT_DRAFT_SECRET')
  page.get_by_role('button',name='Open sidebar').click() if page.locator('#side').is_hidden() else None
  page.locator('#settings').click()
  if width<700:
   page.get_by_role('button',name='Privacy & Data Controls',exact=True).click()
   page.get_by_role('button',name='Local data overview',exact=True).click()
  else:
   page.locator('#settings22').click();page.locator('#privacy69').click()
  panel=page.locator('#privacyDialog69')
  expect(panel).to_be_visible()
  expect(panel).to_contain_text('Personal workspace')
  expect(panel).to_contain_text('Space pages & revisions')
  with page.expect_download() as dl:panel.get_by_role('button',name='Download metadata report').click()
  data=json.loads(Path(dl.value.path()).read_text())
  assert data['workspace']=='Personal'
  payload=json.dumps(data)
  assert all(secret not in payload for secret in ('PERSONAL_SECRET_FIXTURE','BUSINESS_SECRET_FIXTURE','PAGE_SECRET_FIXTURE','TOKEN_SECRET_FIXTURE','DRAFT_SECRET_FIXTURE','CURRENT_DRAFT_SECRET'))
  assert next(v for v in data['categories'] if v['name']=='Space pages & revisions')['count']==1
  assert data['drafts']['count']==2
  # Cancel first; no deletion. Then confirm and prove only regular current workspace drafts are removed.
  page.once('dialog',lambda d:d.dismiss())
  panel.get_by_role('button',name='Clear regular drafts in this tab').click()
  assert page.evaluate("NoxPrivacy69.collect().drafts.count")==2
  page.once('dialog',lambda d:d.accept())
  panel.get_by_role('button',name='Clear regular drafts in this tab').click()
  expect(panel.get_by_role('status')).to_contain_text('Regular drafts cleared')
  assert page.evaluate("NoxPrivacy69.collect().drafts.count")==0
  assert page.locator('#q').input_value()==''
  assert page.evaluate("sessionStorage['biz.nox.draft67.chat:b']")=='BIZ_DRAFT_SECRET_FIXTURE'
  assert page.evaluate("JSON.parse(localStorage.nox)[0][0].content")=='PERSONAL_SECRET_FIXTURE'
  assert page.evaluate("JSON.parse(localStorage['space.pages66']).length")==1
  print(width,'PASS Privacy overview, count-only export, cancel/confirm scoped draft clear; chats and pages unchanged')
  page.close()
 browser.close()
server.shutdown()
