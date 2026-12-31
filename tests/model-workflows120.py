"""New local workflows reached directly from model presets and mobile + tools."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':posts.append(r.request.post_data_json)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'113'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());cloudMode=true;cloudAccess=true;cloudConsent=true")
  q=page.locator('#q');q.fill('Preserve this draft')
  def pick(id):
   page.locator('#pick24').click();page.locator('#choose24').click();page.locator('#picker24 button[data-id="'+id+'"]').click()
  def features():
   page.locator('#pick24').click();page.locator('#profileButton60').click();return page.locator('#profile60')
  def quick():
   page.locator('#plus').click();return page.locator('#quick45')
  pick('storm')
  d=features();expect(d.locator('[data-tool60="gallery"]')).to_be_enabled();expect(d.locator('[data-tool60="importapp"]')).to_be_enabled()
  d.locator('[data-tool60="gallery"]').click();g=page.locator('#imageGallery118');expect(g).to_be_visible();g.get_by_role('button',name='Close',exact=True).click()
  expect(q).to_have_value('Preserve this draft')
  m=quick();expect(m.locator('[data-recommended62="importapp"]')).to_be_enabled();m.locator('[data-recommended62="importapp"]').click()
  imp=page.locator('#appImport111');expect(imp).to_be_visible();expect(imp).to_contain_text('Nothing goes to AI or is deployed when you import')
  expect(imp.get_by_role('button',name='Add local project to new chat')).to_be_disabled();imp.get_by_role('button',name='Cancel project import').click()
  expect(q).to_have_value('Preserve this draft')
  pick('iron');d=features();expect(d.locator('[data-tool60="importapp"]')).to_be_enabled();d.locator('[data-tool60="importapp"]').click();expect(imp).to_be_visible();imp.get_by_role('button',name='Cancel project import').click()
  m=quick();expect(m.locator('[data-recommended62="importapp"]')).to_be_enabled();m.locator('[data-recommended62="importapp"]').click();expect(imp).to_be_visible();imp.get_by_role('button',name='Cancel project import').click()
  pick('auto');m=quick();expect(m.locator('[data-recommended62="gallery"]')).to_be_enabled();m.locator('[data-recommended62="gallery"]').click();expect(g).to_be_visible();g.get_by_role('button',name='Close',exact=True).click()
  expect(q).to_have_value('Preserve this draft')
  # Regular and temporary modes have intentionally different data access.
  page.evaluate("openChat([],false,{temporary:true});select24('storm',false)")
  d=features();expect(d.locator('[data-tool60="gallery"]')).to_be_disabled();expect(d.locator('[data-tool60="importapp"]')).to_be_disabled();d.get_by_role('button',name='Close model features').click()
  m=quick();expect(m.locator('[data-recommended62="gallery"]')).to_be_disabled();expect(m.locator('[data-recommended62="importapp"]')).to_be_disabled()
  assert not posts
  # Source import is also disabled in Business workspace by the existing guard.
  page.goto('https://nox.devs.surf/#business');page.reload();page.evaluate("select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  d=features();expect(d.locator('[data-tool60="importapp"]')).to_be_disabled()
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  assert not posts
  print(width,'PASS Auto/Storm/Iron model workflow launchers, preserved draft, local import no save or AI, gallery, temporary and Business guards, zero provider posts')
  page.close()
 b.close()
