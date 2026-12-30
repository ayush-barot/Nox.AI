"""Local reminders: edit, pause/resume, repeat occurrence, reload and isolation."""
import os,json,datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},timezone_id='Asia/Kolkata')
  page.on('dialog',lambda d:d.accept())
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'70'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());[...$('options').querySelectorAll('button')].find(b=>b.textContent.trim()==='Tasks & prompt queue').click()")
  box=page.locator('#tasksDesk');expect(box).to_be_visible()
  page.locator('#taskTitle').fill('Review local demo')
  due=page.evaluate("(()=>{const d=new Date(Date.now()-60000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})()")
  page.locator('#taskAt').fill(due);page.locator('#taskRepeat').select_option('daily');page.locator('#taskAdd').click()
  row=box.locator('.taskRow78');expect(row).to_contain_text('Due');expect(row).to_contain_text('Daily')
  row.get_by_role('button',name='Pause',exact=True).click();expect(row).to_contain_text('Paused')
  assert page.evaluate("NoxAdvanced.due(JSON.parse(localStorage['v11.tasks'])).length===0")
  page.locator('#taskFilter').select_option('due');expect(box).to_contain_text('No tasks in this view.')
  page.locator('#taskFilter').select_option('paused');row.get_by_role('button',name='Resume').click()
  page.locator('#taskFilter').select_option('all');expect(row).to_contain_text('Due')
  row.get_by_role('button',name='Edit').click();expect(page.locator('#taskTitle')).to_have_value('Review local demo')
  page.locator('#taskTitle').fill('Review updated demo');page.locator('#taskRepeat').select_option('weekly');page.locator('#taskAdd').click()
  expect(row).to_contain_text('Review updated demo');expect(row).to_contain_text('Weekly')
  before=page.evaluate("JSON.parse(localStorage['v11.tasks'])[0]")
  row.get_by_role('button',name='Complete occurrence').click()
  expect(row).to_contain_text('Upcoming')
  after=page.evaluate("JSON.parse(localStorage['v11.tasks'])[0]")
  assert before['id']==after['id'] and after['at']>before['at'] and after['at']>page.evaluate('Date.now()') and not after['done']
  page.reload()
  page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());[...$('options').querySelectorAll('button')].find(b=>b.textContent.trim()==='Tasks & prompt queue').click()")
  expect(page.locator('#taskList')).to_contain_text('Review updated demo')
  assert page.evaluate("JSON.parse(localStorage['v11.tasks'])[0].at")==after['at']
  assert not errors,errors
  print(width,'PASS reminder edit, pause/resume, filters, recurring completion and persistence')
  page.close()
 browser.close()
