"""Real local campaign CSV and browser-rendered silent video tests."""
import os,json,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   url=r.request.url
   if url.startswith('https://nox.devs.surf/'):
    path=url.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'76'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('pluginsBtn21').click()")
  cat=page.locator('#plugins21');cat.get_by_role('searchbox').fill('Marketing')
  cat.get_by_role('button',name='Open Marketing').click()
  dialog=page.locator('#campaign84');expect(dialog).to_be_visible()
  dialog.get_by_label('Product or service').fill('Test cafe');dialog.get_by_label('Audience').fill('Local students')
  dialog.get_by_label('Start date').fill('2027-01-01')
  dialog.get_by_role('button',name='Build calendar').click()
  expect(dialog).to_contain_text('4 draft ideas');expect(dialog).to_contain_text('2027-01-07')
  with page.expect_download() as dl:dialog.get_by_role('button',name='Download CSV').click()
  content=Path(dl.value.path()).read_text();assert 'Date,Channel' not in content and '"Date","Channel"' in content and '2027-01-07' in content
  assert dialog.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  dialog.get_by_role('button',name='Draft AI campaign').click()
  assert 'Test cafe' in page.locator('#q').input_value()
  assert 'do not publish' in page.locator('#q').input_value()
  page.locator('#q').fill('')
  page.evaluate("$('pluginsBtn21').click()")
  cat.get_by_role('searchbox').fill('Motion clip')
  cat.get_by_role('button',name='Open Motion clip studio').click()
  motion=page.locator('#motion84');expect(motion).to_be_visible()
  assert motion.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  motion.get_by_label('Title',exact=True).fill('Real silent video')
  motion.get_by_label('Video format').select_option('landscape')
  motion.get_by_label('Duration').select_option('3')
  assert motion.locator('canvas').evaluate('(e)=>e.width===720&&e.height===405')
  motion.get_by_role('button',name='Render video').click()
  expect(motion.get_by_role('button',name='Download video')).to_be_enabled(timeout=15000)
  with page.expect_download() as dl:motion.get_by_role('button',name='Download video').click()
  path=Path(dl.value.path());assert path.stat().st_size>1000
  probe=subprocess.run(['ffprobe','-v','error','-show_streams','-of','json',str(path)],capture_output=True,text=True,check=True)
  streams=json.loads(probe.stdout)['streams'];assert len(streams)==1 and streams[0]['codec_type']=='video' and streams[0]['width']==720
  assert not errors,errors
  print(width,'PASS campaign calendar+CSV+AI draft and real silent video',path.stat().st_size,'bytes')
  page.close()
 browser.close()
