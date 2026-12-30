"""Local Pages: save/reload, search, nested pages, history, export, trash, safe text."""
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
import os,json
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (402,1280):
  page=browser.new_page(viewport={'width':width,'height':874},service_workers='block',accept_downloads=True)
  page.on('dialog',lambda d:d.accept())
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  def space():
   if width<700 and page.locator('#side').is_hidden():page.locator('#menu').click()
   page.locator('#spaceBtn21').click()
   continue_button=page.get_by_role('button',name='Continue to Space')
   if continue_button.is_visible():continue_button.click()
   page.get_by_role('button',name='Pages',exact=True).click()
  space();d=page.locator('#pages66');expect(d).to_be_visible()
  d.get_by_label('Page template').select_option('Project plan')
  d.get_by_role('button',name='New page',exact=True).click()
  d.get_by_label('Page title').fill('Audit plan');d.get_by_label('Page content').fill('# First\n<script>alert(1)</script>\n- item')
  d.get_by_role('button',name='Save',exact=True).click()
  d.get_by_role('button',name='Preview',exact=True).click()
  expect(d.locator('.safePreview66')).to_contain_text('<script>alert(1)</script>');assert d.locator('.safePreview66 script').count()==0
  d.get_by_role('button',name='Edit text',exact=True).click()
  d.get_by_label('Page content').fill('Second version')
  d.get_by_role('button',name='Save',exact=True).click()
  d.get_by_text('Version history',exact=True).click()
  d.get_by_role('button',name='Restore ',exact=False).first.click()
  expect(d.get_by_label('Page content')).to_have_value(__import__('re').compile('# First'))
  d.get_by_role('button',name='Save',exact=True).click()
  with page.expect_download() as dl:d.get_by_role('button',name='Export Markdown').click()
  assert dl.value.suggested_filename=='Audit plan.md'
  d.get_by_role('button',name='New child page').click()
  d.get_by_label('Page title').fill('Child plan');d.get_by_label('Page content').fill('Child data')
  d.get_by_role('button',name='Save',exact=True).click()
  d.get_by_role('button',name='All pages').click()
  expect(d.locator('.localPageRow66')).to_have_count(2)
  d.get_by_label('Search Space pages').fill('Child');expect(d.locator('.localPageRow66')).to_have_count(1)
  d.get_by_label('Search Space pages').fill('')
  d.get_by_role('button',name='Favorite Audit plan').click()
  d.get_by_role('button',name='Favorites',exact=True).click();expect(d.locator('.localPageRow66')).to_have_count(1)
  d.get_by_role('button',name='All',exact=True).click()
  page.reload();space()
  expect(d.locator('.localPageRow66')).to_have_count(2)
  d.get_by_role('button',name='Child plan',exact=False).first.click()
  d.get_by_role('button',name='Move to Trash').click()
  d.get_by_role('button',name='Trash',exact=True).click();expect(d.locator('.localPageRow66')).to_have_count(1)
  d.get_by_role('button',name='Restore',exact=True).click();expect(d.locator('.localPageRow66')).to_have_count(0)
  d.get_by_role('button',name='All',exact=True).click();expect(d.locator('.localPageRow66')).to_have_count(2)
  d.get_by_role('button',name='Back to Space').click();expect(page.locator('#space21')).to_be_visible()
  assert page.evaluate("(()=>{const n=NoxPages66.count();temporary=true;const saved=NoxPages66.createFromReply('Should not save');temporary=false;return !saved&&NoxPages66.count()===n})()")
  # Export through the actual workspace Backup & restore panel, and import on
  # a fresh browser context (simulates a newly installed local workspace).
  saved=page.evaluate("JSON.parse(localStorage.getItem('space.pages66'))")
  page.goto(f'http://127.0.0.1:{server.server_port}/?fixture=backup#backup')
  expect(page.locator('#transfer')).to_be_visible()
  with page.expect_download() as archive:page.locator('#downloadData').click()
  backup_path=archive.value.path()
  payload=json.loads(Path(backup_path).read_text())
  assert payload['data']['space.pages66']==saved
  fresh=browser.new_page(viewport={'width':width,'height':874},service_workers='block')
  fresh.goto(f'http://127.0.0.1:{server.server_port}/?fixture=restore#backup')
  fresh.locator('#backupInput').set_input_files(str(backup_path))
  expect(fresh.locator('#importInfo')).to_contain_text('Space pages & revisions')
  fresh.locator('#mergeData').click()
  expect(fresh.locator('#transferNote')).to_contain_text('Import complete')
  assert fresh.evaluate("JSON.parse(localStorage.getItem('space.pages66'))")==saved
  fresh.close()
  print(width,'PASS Space pages JSON roundtrip: parent links, all revisions, favorite and saved content')
  print(width,'PASS editable pages, local persistence, parent, safe preview, revisions, search, pin, export, trash and return')
  page.close()
 browser.close()
server.shutdown()
